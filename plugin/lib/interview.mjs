import {inspect} from './analyze.mjs';
import {compile, format, label, language, parse} from './dsl.mjs';

const prompts = {
  subject: [
    ['무엇을 중심에 둘까요?', 'What should be the focus?'],
    ['한 사람의 표정', 'A single facial expression'],
    ['사물의 모양과 재질', 'The shape and texture of an object'],
    ['공간 전체의 분위기', 'The atmosphere of the whole place'],
  ],
  lock: [
    ['참조에서 무엇을 그대로 유지할까요?', 'What should stay the same as the reference?'],
    ['피사체의 외형과 색', 'Subject appearance and colors'],
    ['배경과 화면 구도', 'Background and framing'],
    ['외형, 배경, 구도 모두', 'Appearance, background and framing'],
  ],
  action: [
    ['장면에서 어떤 변화가 일어날까요?', 'What changes during the shot?'],
    ['작은 동작 하나를 끝까지 보여 준다', 'Show one small movement from start to finish'],
    ['피사체는 고정하고 주변만 움직인다', 'Keep the subject still and let the surroundings move'],
    ['천천히 시작해 점차 속도를 높인다', 'Start slowly and gradually accelerate'],
  ],
  scenery: [
    ['풍경에서 어느 부분이 움직일까요?', 'What moves in the landscape?'],
    ['고정된 풍경 위로 빛과 그림자가 천천히 흐른다', 'Let light and shadow drift across the still landscape'],
    ['가까운 물체만 바람에 가볍게 흔들린다', 'Let a breeze stir only the foreground'],
    ['아주 작은 움직임만 남겨 정적을 살린다', 'Keep the scene quiet with barely perceptible motion'],
  ],
  tempo: [
    ['춤의 박자를 어떻게 살릴까요?', 'How should the choreography land on the beat?'],
    ['첫 박에 큰 동작을 맞추고 그 사이를 부드럽게 잇는다', 'Land the main movement on the downbeat and flow between accents'],
    ['두 박자마다 자세를 바꾸고 잠시 멈춘다', 'Change pose every two beats and hold briefly'],
    ['천천히 시작해 마지막 박에 동작을 멈춘다', 'Start slowly and freeze on the last beat'],
  ],
  scene: [
    ['어디에서 찍을까요?', 'Where is the scene set?'],
    ['피사체가 돋보이는 단순한 배경', 'A simple background that draws attention to the subject'],
    ['생활감이 느껴지는 실내', 'A lived-in interior'],
    ['사람이 드문 야외', 'A quiet outdoor location'],
  ],
  camera: [
    ['카메라를 어떻게 움직일까요?', 'How should the camera move?'],
    ['눈높이에서 고정', 'Lock the camera at eye level'],
    ['천천히 피사체로 다가가기', 'Slowly push toward the subject'],
    ['옆에서 함께 움직이며 따라가기', 'Track alongside the subject'],
  ],
  framing: [
    ['어떤 구도로 담을까요?', 'How should the image be framed?'],
    ['눈높이에서 배경까지 넉넉하게', 'Eye-level with room for context'],
    ['표면이 보이는 클로즈업', 'Close-up revealing the surface texture'],
    ['위에서 수직으로 내려다본 구도', 'Directly overhead'],
  ],
  product: [
    ['제품에서 무엇이 잘 보여야 하나요?', 'What should stand out in the product shot?'],
    ['정면에서 제품 전체와 윤곽을 또렷하게', 'Show the whole product straight on with a clear outline'],
    ['사선에서 두께와 입체감이 드러나게', 'Use a three-quarter view to reveal depth'],
    ['가까이 다가가 표면의 질감과 마감을 강조', 'Move in tight on the material and finish'],
  ],
  light: [
    ['빛은 어떤 느낌이면 좋을까요?', 'How should the light feel?'],
    ['부드럽게 퍼지는 빛과 옅은 그림자', 'Soft diffused light with subtle shadows'],
    ['윤곽을 따라 번지는 역광', 'Backlighting that outlines the subject'],
    ['뚜렷한 명암을 만드는 옆빛', 'Side light with strong contrast'],
  ],
  style: [
    ['어떤 질감을 원하세요?', 'Which visual texture fits?'],
    ['색 보정을 절제한 사실적인 질감', 'Realistic textures with restrained color grading'],
    ['입자가 고운 아날로그 필름', 'Fine-grained analog film'],
    ['붓 자국을 살린 일러스트', 'Illustration with visible brushstrokes'],
  ],
  aspect: [
    ['어떤 화면에 맞출까요?', 'Which aspect ratio fits the screen?'],
    ['16:9', '16:9'], ['9:16', '9:16'], ['1:1', '1:1'],
  ],
  duration: [
    ['몇 초 동안 보여 줄까요?', 'How long should it run?'],
    ['10s', '10s'], ['5s', '5s'], ['15s', '15s'],
  ],
  audio: [
    ['어떤 소리를 남길까요?', 'What should we hear?'],
    ['장소의 자연스러운 환경음만', 'Only natural ambience from the location'],
    ['동작에 맞춘 가까운 효과음', 'Close-up sound effects synchronized to the action'],
    ['무음', 'Silence'],
  ],
};

export function interview({input, kind, lang = language(input), provided = []}) {
  const {plan, covered, missing} = inspect(input, kind, provided);
  const video = plan.kind === 'video';
  const bare = !plan.shots.length && !Object.keys(plan.fields).some(k => k !== 'brief') &&
    !plan.fields.brief?.replace(/(?:please|create|make|generate|an?|me|image|photo|video|clip|of|the)\b|이미지|영상|사진|비디오|하나|좀|만들어|생성|그려|줘|해|주세요|[\s.!?]/giu, '');
  const ref = covered.includes('reference') && !/(?:no|without|not using) (?:a )?reference|do(?: not|n't) use (?:a )?reference|(?:참조|레퍼런스)(?: 이미지| 사진)?\s*(?:없|불필요|하지)|(?:reference|참조)\s*[:：]\s*(?:none|없음)|无需参考/iu.test(input);
  const description = [plan.fields.brief, plan.fields.subject, plan.fields.scene, plan.fields.action].join(' ');
  const dance = video && /\b(?:danc\w+|choreograph\w+)|춤|댄스|안무|舞蹈/iu.test(description) &&
    !/(?:no|without) (?:music|danc|audio)|silent|silence|무음|(?:음악|노래|소리|춤|bgm)\s*없|무반주/i.test(input);
  const scenery = /풍경|산맥|설산|들판|바다|숲|landscape|seascape|mountains?|meadow|forest|coastline/iu.test(description) &&
    !/사람|인물|남자|여자|고양이|강아지|\b(?:man|woman|girl|boy|person|cat|dog)\b/iu.test(description);
  const product = /제품|상품|상세\s*페이지|\b(?:product|packshot|e-?commerce)\b/iu.test(description);
  // Ask only one short round. A free-text subject may be unfamiliar to the cue list.
  const order = [bare && 'subject', ref && 'lock', video && 'action', 'camera', dance && 'tempo', 'scene', 'light',
                 'style', 'aspect', video && 'duration', video && 'audio'];
  const questions = order.filter(k => k && missing.includes(k)).slice(0, 3).map(field => {
    const id = field === 'camera' && !video ? product ? 'product' : 'framing' :
      field === 'action' && scenery ? 'scenery' : field;
    const [question, ...options] = prompts[id].map(pair => pair[lang === 'ko' ? 0 : 1]);
    return {field, question, options};
  });
  return {kind: plan.kind, lang, covered, missing, questions};
}

export function decide({lang, questions}, {choices = {}, mode = 'custom'}) {
  if (!['custom','as_is','recommend'].includes(mode)) throw new Error('Invalid response mode');
  const decisions = [];
  for (const key of Object.keys(choices)) {
    if (mode === 'as_is' || !questions.some(q => q.field === key))
      throw new Error('Unexpected choice ' + key);
  }
  for (const {field, options} of questions) {
    const delegated = mode === 'recommend' && !Object.hasOwn(choices,field);
    const choice = delegated ? 1 : choices[field];
    if (choice == null || choice === 0 || choice === '') continue;
    const value = typeof choice === 'number' ? options[choice - 1] :
      typeof choice === 'string' ? choice.trim() : null;
    if (!value || value === '?' || value.length > 1000 || /[\r\n]/.test(value))
      throw new Error('Invalid answer for ' + field);
    decisions.push({field, label: label(field, lang), value,
      by: delegated ? 'delegated' : 'user', alternatives: options.filter(v => v !== value)});
  }
  return decisions;
}

export function refine(args) {
  const {input, kind} = args;
  const report = interview(args);
  const {lang} = report;
  const plan = parse(input, kind);
  const decisions = decide(report, args);
  for (const d of decisions) plan.fields[d.field] = d.value;
  const dsl = format(plan);
  parse(dsl, plan.kind);
  return {kind: plan.kind, lang, prompt: compile(plan, lang), dsl, decisions,
    open: report.missing.filter(k => !decisions.some(d => d.field === k))};
}
