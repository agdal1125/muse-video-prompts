import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cards, categories, library, bestCue} from '../lib/search.mjs';
import moments from '../data/moments.json' with {type:'json'};
import merges from '../data/merges.json' with {type:'json'};
import totals from '../data/analysis.json' with {type:'json'};
import {readTexts} from '../scripts/texts.mjs';
import {inspect} from '../plugin/lib/analyze.mjs';
import {script} from '../lib/script.mjs';
import {clock} from '../plugin/lib/time.mjs';

const versions = cards.flatMap(c => c.versions);
const lib = library();

test('every pinned input appears in exactly one bilingual group', () => {
  assert.equal(cards.length,305);
  assert.equal(versions.length,339);
  assert.equal(new Set(versions.map(v => v.id)).size,339);
  assert.equal(Object.keys(merges).length,30);
  const links = ['post','gallery','source'];
  for (const c of cards) {
    assert.ok(categories[c.category]);
    assert.match(c.title.ko + c.brief.ko,/[가-힣]/);
    assert.match(c.title.en + c.brief.en,/[A-Za-z]/);
    assert.deepEqual(c.versions.map(v => v.id),[c.id,...merges[c.id] || []]);
    for (const v of c.versions) {
      assert.equal(v.kind,c.kind);
      assert.ok(v.source && moments[v.id]);
      if (v.note) {
        assert.match(v.note.ko,/[가-힣]/);
        assert.match(v.note.en,/[a-z]/i);
      }
      for (const k of links) if (v[k]) assert.equal(new URL(v[k]).protocol,'https:');
      assert.ok(!('original' in v || 'text' in v || 'promptEn' in v));
    }
  }
  assert.equal(totals.all.cues,Object.values(moments).reduce((n,m) => n + m.cues.length,0));
});

test('reference filters distinguish input assets from negation and cover frames', () => {
  for (const id of ['MV067','MV086','MV102','MV190','MV202'])
    assert.equal(lib.search({query:id,reference:true})[0].card.id,id);
  for (const id of ['MV113','MV127','MV128','MV131','MV149'])
    assert.equal(lib.search({query:id,reference:true}).length,0);
  assert.match(lib.get('MV106').version.note.en,/first 10s/);
  const partial = 'black-top-girl-window-phone-selfie-one-take';
  assert.match(lib.get(partial).version.note.ko,/3\.98초/);
  assert.equal(lib.cues(partial,'ko').at(-1).end,3.98);
  assert.equal(lib.search({query:'MV086 미소를 줄이고'})[0].card.id,'MV086');
});

test('usable examples, distinct links and uncertain media are separate counts', () => {
  const clips = versions.filter(v => v.kind === 'video' && v.media).map(v => v.media);
  assert.equal(clips.length,230);
  assert.equal(new Set(clips.map(c => c.url)).size,229);
  assert.equal(new Set(clips.map(c => c.moov)).size,211);
  assert.ok(clips.every(c => c.width > 0 && c.height > 0 && c.seconds > 0 && c.poster));
  assert.equal(lib.search().length,293);
  assert.equal(lib.search({previewOnly:true}).length,202);
  assert.equal(lib.search({previewOnly:true, timedOnly:true}).length,118);
  assert.equal(lib.search({kind:'image',previewOnly:true}).length,12);
  for (const query of ['MV170','MV205']) assert.equal(lib.search({query,previewOnly:true}).length,0);
});

test('search handles Korean spacing, source aliases, combined filters and script matches', () => {
  for (const query of ['검은 고양이','검은고양이','BLACK CAT','@beizhi606 black cat','검은 cat'])
    assert.equal(lib.search({query})[0].card.id,'MV001');
  assert.equal(lib.search({query:'mv006'})[0].card.id,'MV003');
  assert.equal(lib.get('mv006').version.id,'MV006');
  const pine = lib.get('windblown-hair-pine-three-gazes');
  assert.equal(pine.card.id,'forest-breeze-two-glances');
  assert.equal(lib.cues(pine.version.id,'ko').length,33);
  assert.notEqual(pine.version.media.url,pine.card.versions[0].media.url);
  assert.equal(lib.search({query:'MV055',ratio:'16:9'}).length,0);
  assert.equal(lib.search({query:'MV120',ratio:'16:9'})[0].version.ratio,'16:9');
  assert.equal(lib.search({query:'MV049',ratio:'9:16'})[0].version.ratio,'9:16');
  assert.equal(lib.search({query:'고양이',seconds:10,ratio:'16:9',reference:true})[0].card.id,'MV001');
  assert.equal(lib.search({kind:'image',timedOnly:true}).length,0);
  assert.equal(lib.cues('MV001','ko','윙크').find(c => c.hits).start,1.5);
  assert.equal(lib.cues('MV001','en','wink').find(c => c.hits).end,4.3);
  const wink = lib.cues('MV001','en','wink');
  assert.equal(bestCue(wink,10).start,1.5);
  assert.equal(bestCue(wink,1.5),undefined);
  assert.equal(bestCue([{start:1,hits:1},{start:2,hits:2},{start:4,hits:3}],4).start,2);
  assert.equal(lib.search({query:'마카롱 원형 테이블'})[0].card.id,'MV009');
  assert.equal(lib.cues('MV009','ko','마카롱').find(c => c.hits).label,'분홍 마카롱 집기');
  assert.equal(lib.search({query:'zzzzqqqq_no_result'}).length,0);
  assert.equal(lib.get('constructor'),undefined);
});

test('aspect filters prefer explicit wording and record measured fallbacks', () => {
  const measured = versions.filter(v => v.ratioSource === 'preview');
  assert.equal(measured.length,32);
  assert.equal(lib.search({ratio:'2.39:1'})[0].card.id,'MV168');
  assert.equal(versions.filter(v => v.ratioSource === 'prompt' && v.listedRatio === '16:9').length,5);
  for (const v of measured) {
    const [w,h] = v.ratio.split(':').map(Number);
    assert.equal(v.media.width*h,v.media.height*w,v.id);
    assert.ok(!v.media.related);
  }
});

test('natural queries find the same scenes and precise gestures as short keywords', () => {
  const cases = [
    ['검은색 고양이와 윙크하는 장면','MV001',1.5], ['a wink with black cats','MV001',1.5],
    ['여자가 손으로 하트','MV123',4.7], ['물소를 몰고 가는 소녀','MV166'],
    ['비 오는 거리','MV038'], ['바닷가에서 걷는 사람','MV171'],
  ];
  for (const [query,id,start] of cases) {
    assert.equal(lib.search({query})[0]?.card.id,id,query);
    if (start) assert.equal(bestCue(lib.cues(id,'ko',query),10)?.start,start,query);
  }
  for (const [a,b] of [['closeup','close-up'],['트래킹샷','트래킹'],['검정고양이','검은고양이']])
    assert.deepEqual(lib.search({query:a}),lib.search({query:b}));
  assert.ok(!lib.search({query:'비 오는'}).some(r => r.card.id.startsWith('night-snow-')));
});

test('every cue has a searchable label in both languages, including alternate versions', () => {
  let count = 0;
  for (const {id} of versions) {
    const ko = lib.cues(id,'ko'), en = lib.cues(id,'en');
    assert.equal(ko.length,moments[id].cues.length);
    for (const [i,cue] of ko.entries()) {
      assert.match(cue.label,/[가-힣]/,id);
      assert.match(en[i].label,/[a-z]/i,id);
    }
    count += ko.length;
  }
  assert.equal(count,1739);
  assert.equal(totals.primary.cues,1550);
  assert.equal(clock(1.5),'0:01.5');
  assert.equal(clock(70.112),'1:10.112');
});

test('repeated times point to the shot by default and to its sound direction on search', () => {
  const id = 'nine-tailed-white-fox-red-clad-swordswoman';
  const ko = '풍속은 7–9초에 최고다.\n\n4–7초 접근\n7–9초 얼굴이 보인다.\n9–10초 멈춤\n\n' +
    '7–9초 합창과 금관\n9–10초 긴 종소리';
  const local = library({[id]:{ko}});
  const cues = local.cues(id);
  assert.equal(cues.length,5);
  assert.equal(cues[3].span[0],ko.indexOf('7–9초 얼굴'));
  const match = bestCue(local.cues(id,'ko','금관'),10);
  assert.equal(match.start,7);
  assert.equal(match.span[0],ko.indexOf('7–9초 합창'));
  assert.match(match.text,/금관/);
  const reset = library({MV183:{ko:'0–2초 출발\n2–4초 이동\n0–2초 별도클립\n2–4초 종료'}});
  assert.equal(reset.cues('MV183','ko','별도클립')[0].hits,0);
});

test('clip clocks are rebased and unrelated durations do not become scene jumps', () => {
  for (const [id,n,end] of [['MV114',8,15], ['MV133',9,20], ['MV183',25,60], ['MV184',14,29], ['MV185',8,30],
    ['gallery-milk-tea-face-lock-selfie',6,15], ['boyfriend-pov-amusement-park-campus-date',8,17]]) {
    const cues = lib.cues(id);
    assert.equal(cues.length,n,id);
    assert.equal(cues.at(-1).end,end,id);
    if (!id.startsWith('MV')) assert.ok(cues.some(c => c.start === 8),id);
    assert.ok(cues.every((cue,i) => cue.start >= (cues[i-1]?.end ?? 0)),id);
  }
  assert.ok(!lib.cues('MV121').some(c => c.start === .5));
  assert.ok(!lib.cues('MV186').some(c => c.start === 5));
  assert.equal(lib.cues('MV018').length,24);
  assert.ok(lib.cues('MV019').every(c => c.end <= 10));
});

const texts = readTexts(new URL('../',import.meta.url));
test('local texts cover the full snapshot and match the analyzed cues', {skip:!Object.keys(texts).length}, () => {
  const full = !!texts.MV001.ko;
  assert.equal(Object.keys(texts).length,339);
  let cues = 0;
  for (const v of versions) {
    const row = texts[v.id];
    if (full) {
      assert.match(row.ko,/[가-힣]/,v.id);
      assert.match(row.en,/[a-z]/i,v.id);
    }
    const plan = inspect(row.original,v.kind);
    const expected = v.kind === 'video' ? script(v.id,row.original) : [];
    assert.equal(plan.covered.includes('shot'),!!expected.length,v.id);
    assert.equal(expected.length,moments[v.id].cues.length,v.id);
    for (const cue of expected) assert.match(row.original.slice(...cue.span),/^\d+.*\d/s,v.id);
    if (full && expected.length) {
      for (const lang of ['ko','en']) {
        const spans = new Map(script(v.id,row[lang]).map(c => [c.start + '-' + c.end,c.span]));
        for (const {start,end} of expected) {
          const key = start + '-' + end;
          assert.ok(spans.has(key),v.id + ' ' + lang + ' missing cue ' + key);
          assert.match(row[lang].slice(...spans.get(key)),/^\d+.*\d/s,v.id);
        }
      }
    }
    cues += expected.length;
  }
  assert.equal(cues,totals.all.cues);
  assert.ok(texts.MV092.raw.length > texts.MV092.original.length);
  assert.ok(!texts.MV205.original.includes(texts.MV137.original));
});
