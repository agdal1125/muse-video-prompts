import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile, format, parse, videoOnly} from '../plugin/lib/dsl.mjs';
import {templates} from '../plugin/lib/templates.mjs';
import {interview, refine} from '../plugin/lib/interview.mjs';
import {timeline} from '../plugin/lib/time.mjs';

test('video and image templates in both languages round trip and drop open fields', () => {
  for (const [kind, source] of Object.values(templates).flatMap(Object.entries)) {
    const plan = parse(source);
    assert.equal(plan.kind, kind);
    assert.deepEqual(parse(format(plan)), plan);
    const prompt = compile(plan);
    assert.doesNotMatch(prompt, /@muse|\?/);
  }
});

test('Korean syntax, multiline values, comments, numbers and fractional shots', () => {
  const input = '@muse 영상\r\n# example\n요청: one\n  two: three\n배경: 도시\n길이: 3초\n' +
    '프레임률: 23.976fps\n장면 0~1.5: 달린다\n장면 1.5-3: 멈춘다';
  const plan = parse(input);
  assert.equal(plan.fields.brief,'one\ntwo: three');
  assert.equal(plan.fields.duration,'3s');
  assert.equal(plan.shots[1].start,1.5);
  assert.equal(parse('@muse video\nsubject: climber\naspect: 2.39:1').fields.aspect,'2.39:1');
  assert.ok(interview({input:'A climber in a storm, 2.39:1'}).covered.includes('aspect'));
  assert.match(compile(plan,'en'),/1\.5–3s 멈춘다/);
  assert.deepEqual(parse(format(plan)), plan);
});

test('DSL rejects unsafe ambiguity and video-only fields on images', () => {
  for (const value of ['@muse text\nbrief: no','@muse image\nshot 0-2: hello',
      '@muse image\nsubject: cat\naudio: on','@muse video\nsubject: \ncamera: x',
      '@muse video\naspect: 16:0\nbrief: boat','@muse video\nbrief: a\n요청: b',
      '@muse video\nshot 3-2: stop','@muse video\nshot 0-2: go\nshot 1-3: wait',
      '@muse video\nduration: 2s\nshot 0-2.2: go','@muse video\nsubject: cup\nfps: -5',
      '@muse video\nsubject: cup\nlength: 10','@muse video\nsubject: ?','   '])
    assert.throws(() => parse(value));
  assert.throws(() => parse(templates.ko.image,'video'));
});

test('three or fewer questions, no repeated decisions, no implied changes', () => {
  const input = '  비 오는 서울역의 고양이\n음악 없이, 9:16.  ';
  const report = interview({input});
  assert.equal(report.lang,'ko');
  for (const k of ['subject','scene','audio','aspect']) assert.ok(report.covered.includes(k));
  assert.deepEqual(report.questions.map(q => q.field),['action','camera','light']);
  const original = refine({input,mode:'as_is'});
  assert.equal(original.prompt,input);
  assert.deepEqual(original.decisions,[]);
  const selected = refine({input,choices:{action:0, camera:'무릎 높이에서 따라간다'}});
  assert.equal(selected.decisions.length,1);
  assert.equal(selected.decisions[0].alternatives.length,3);
  assert.ok(selected.prompt.startsWith(input));
  assert.match(selected.prompt,/무릎 높이/);
  assert.throws(() => refine({input,choices:{aspect:3}}));
  assert.throws(() => refine({input,choices:{camera:4}}));
  assert.throws(() => refine({input,choices:{camera:'?'}}));
  assert.throws(() => refine({input,choices:{camera:'fixed\navoid: text'}}));
  assert.throws(() => refine({input,mode:'as_is',choices:{camera:2}}));
});

test('overriding a suggestion preserves credit and alternatives for the other choices', () => {
  const input = '비 오는 서울역의 고양이';
  const {decisions} = refine({input,mode:'recommend',choices:{camera:2,light:0}});
  assert.deepEqual(decisions.map(d => [d.field,d.by]), [['action','delegated'],['camera','user']]);
  assert.equal(decisions[1].alternatives[0], interview({input}).questions[1].options[0]);
});

test('lookalike words and explicit omissions do not create spurious decisions', () => {
  const cat = interview({input:'A cute cat in a studio, one take, 4:5'});
  assert.ok(cat.missing.includes('action') && cat.covered.includes('aspect'));
  assert.ok(interview({input:'A cute cat'}).missing.includes('cut'));
  const robot = interview({input:'가로등 아래를 가로질러 걷는 로봇'});
  assert.ok(robot.missing.includes('aspect'));
  assert.deepEqual(robot.questions.map(q => q.field),['camera','style','aspect']);
  assert.ok(interview({input:'창가에서 눈을 깜박이는 강아지'}).covered.includes('action'));
  for (const input of ['레퍼런스 없이 고양이 춤, 노래 없이', 'Dance without music. Do not use a reference.',
      '@muse video\nreference: none\nsubject: dancer in a studio\naudio: silence'])
    assert.ok(interview({input}).questions.every(q => !['tempo','lock'].includes(q.field)),input);
});

test('questions follow the subject and respect explicit choices inside DSL fields', () => {
  const ask = (input, kind) => interview({input,kind}).questions;
  const video = '@muse video\nsubject: 카페에서 춤추는 고양이';
  assert.deepEqual(ask(video).map(q => q.field),['camera','tempo','light']);
  assert.deepEqual(ask(video + '\naudio: 무음').map(q => q.field),['camera','light','style']);
  assert.equal(ask('사진 속 인물이 웃는다. 카메라 고정.')[0].field,'lock');
  assert.match(ask('스튜디오에서 찍은 텀블러 제품 사진','image')[0].question,/제품/);
  assert.match(ask('A quiet landscape in the mountains')[0].question,/landscape/);
  assert.ok(ask('Waves breaking on a cliff').every(q => q.field !== 'action'));
});

test('images ask about framing, reference prompts prioritize continuity, detailed prompts finish', () => {
  const input = 'A green vase from this photo';
  const result = refine({kind:'image',input,mode:'recommend'});
  assert.equal(result.decisions[0].field,'lock');
  assert.ok(!result.open.some(k => videoOnly.has(k)));
  assert.ok(result.decisions.every(d => d.by === 'delegated' && d.alternatives.length === 2));
  assert.match(result.prompt,/Eye-level/);
  assert.equal(interview({input:'A cat walking on a beach. Fixed camera, diffused light, film grain, silent, 8s, 16:9.'}).questions.length,0);
  assert.equal(interview({input:'이미지 만들어 줘',kind:'image'}).questions[0].field,'subject');
  assert.equal(interview({input:'A cat',provided:['camera']}).questions.some(q => q.field === 'camera'),false);
});

test('range extraction treats source stamps as cues, ignoring lenses, frame numbers and BPM', () => {
  for (const s of ['0~2.5초: 일출\n2.5–10초: 이동', '0s to 2.5s: rain\n2.5-10 seconds: sun',
      '0초부터 2.5초까지 눈을 뜬다. 2.5초에서 10초 사이에 움직인다.',
      '0〜2.5秒：写真\n2.5–10秒：手を振る','[00:00–00:02.5] A\n[00:02.5–00:10] B'])
    assert.deepEqual(timeline(s).map(c => [c.start,c.end]),[[0,2.5],[2.5,10]]);
  assert.deepEqual(timeline('9:16, 20–50mm, 0–60 frames, 80-100 BPM, 1–2 seconds of silence'),[]);
  assert.deepEqual(timeline('5–10s, rain'),[]);
  const retimed = timeline('0.00–0.70（原0.00–0.80）：蹲下\n0.70–1.22（原0.80–1.40）：抬头');
  assert.deepEqual(retimed.map(c => [c.start,c.end,c.text]),[[0,.7,'蹲下'],[.7,1.22,'抬头']]);
  assert.equal(timeline('SHOT 1 — 0.00–1.55 s: A\nSHOT 2 — 1.55–2.00 s: B').length,2);
  const raw = '🎥 SHOT 1 — 0.00–1.55 s (original 0–1.4s): A\r\nSHOT 2 — 1.55–2.00 s: B';
  assert.deepEqual(timeline(raw).map(c => raw.slice(...c.span)), ['0.00–1.55 s','1.55–2.00 s']);
  assert.deepEqual(timeline('00.00—00.27　얼굴\n00.27—00.64　팔').map(c => c.text),['얼굴','팔']);
});
