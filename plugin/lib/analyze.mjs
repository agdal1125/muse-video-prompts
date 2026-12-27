import {labels, parse, videoOnly} from './dsl.mjs';
import {timeline} from './time.mjs';

// Surface cues, not a claim that a brief contains every detail of a field.
const cues = {
  subject: /\b(?:subject|character|person|man|woman|girl|boy|cats?|dogs?|apple|flower|boat|bird|penguin|panda|rabbit|fish|fox|horse|tree|mountain|waves?|people|hero|products?|bottle|cup|mug|robot|vase|model|animal|couple|child|soldier|dancer|face|figure|car|girl(?:friend)?|she|he|i|you)\b|텀블러|커피잔|머그잔|로봇|화장품|피사체|인물|주인공|사람|여자|남자|여성|남성|소녀|소년|고양이|강아지|자동차|제품|아이(?!폰|패드)|친구|선수|나무|꽃|토끼|여우|앵무새|새끼|파도|비행기|종이배|사과|人物|角色|主体|主角|女人|男人|女孩|男孩|女性|男性|少女|女子|老人|产品|猫|狗|彼女|主人公/iu,
  action: /\b(?:action|motion|mov(?:e|es|ing)|turn\w*|walk\w*|rid(?:e|es|ing)|run\w*|jump\w*|danc(?:e|es|ed|ing)|pos(?:es|ing)|break(?:s|ing)?|crash\w*|roll\w*|sway\w*|smil\w*|drift\w*|sits?|sitting|stand\w*|blink\w*|rais\w*|swim\w*|holds?|falls?|falling|look\w*|spea\w*|fly\w*|sleep\w*|wink\w*|takes? (?:a )?(?:step|drink|seat|bow|sip|bite|breath)|still(?! (?:camera|image|photo|frame|life|shot))|motionless|static subject|no movement)\b|동작|움직|달리|달려|달린|뛰|걸어|걷|날아|돌아|흔들|흩날|웃|바라|마시|깜[빡박]|윙크|자고|잠든|잠을 자|앉|춤|부서지|밀려오|떠다|쏟아|번지|날리|돌리|빛나|가만히|멈[춘춰]|정지|서 있는|내리|내린|흐르|动作|运动|站在|走|跑|飞|笑|转身|跳|摆动|抬|挥|不动|静止|演技|動作|微笑|歩く|動き|振る/iu,
  scene: /\b(?:scene|setting|background|location|interior|exterior|cliffs?|stages?|shore|field|street|garden|beach|market|bedroom|room|kitchen|cafe|café|house|mountain|road|forest|coast|park|city|ocean|sea|lake|desert|river|station|town|bridge|alley|train|sky|snow|rain|studio|seoul|busan|paris|london|tokyo|new york|san francisco|noon|indoor\w*|outdoor\w*|night|dusk|dawn|sunrise|sunset)\b|배경|장소|서울|부산|도쿄|제주|도심|한강|야경|골목|어딘가|건물|공간|지붕|풍경|식당|벤치|실내|야외|바닷|해변|바다|산속|숲|거실|주방|침실|침대|방 안|마을|거리|가로등|창가|도시|해질|노을|밤|한밤중|새벽|카페|지하철|기차|공원|학교|길가|사막|옥상|강변|정원|설원|들판|하늘|해안|절벽|초원|무대|스튜디오|눈이|비가|비[가 ]*오|눈[이 ]*오|비 내리|눈 내리|[가-힣]{2,16}에서|场景|背景|环境|室内|室外|街|海边|公园|天空|客厅|卧室|夜晚|黄昏|山谷|房间|庭院|森林|沙漠|窗边|場所|屋内|屋外|シーン|部屋/iu,
  props: /\b(?:props?|outfit|clothing|accessories|costume|wears?|wearing|shirt|dress|suit|coat|jacket|glasses|clothes)\b|소품|의상|옷차림|입은|착용|안경|服装|衣服|道具|饰品|穿着|上衣|配饰|小物|衣装/iu,
  camera: /\b(?:camera|framing|angle|composition|lens|pov|selfie|handheld|tripod|gimbal|dolly|macro|telephoto|wide[- ](?:angle|shot)|close[- ]?up|medium[- ]shot|aerial|tracking|track(?:s)?|orbit|zoom\w*|pan(?:s|ning)?|push[- ]?in|tilt\w*|overhead|rack focus|first.person)\b|\d\s*mm\b|카메라|구도|시점|앵글|상공|항공|핸드헬드|셀카|와이드|근접|클로즈업|원경|탑뷰|버드아이|줌|패닝|고정[된 ]*(?:숏|샷|화면)|트래킹|드론|렌즈|机位|运镜|视角|镜头|摄影机|手持|自拍|特写|全景|近景|中景|构图|焦段|跟拍|俯拍|カメラ|自撮り|構図/iu,
  light: /\b(?:light(?:ing|s)?|lit|backlit|backlight|sunlight|shadows?|glow\w*|illuminat\w*|exposure|daybreak|golden hour|blue hour|neon|candlelit|sunset|sunrise|moonlight|daylight|dark|silhouette)\b|조명|촛불|가로등|(?<!눈)빛|햇살|햇볕|채광|그림자|노출|네온|역광|형광등|노을|석양|황혼|골든아워|어두운|일몰|일출|자연광|광원|光|阴影|霓虹|烛火|日落|夕阳|照明|夕暮/iu,
  style: /\b(?:style|tone|mood|aesthetic|real\w*|photoreal\w*|cinematic|film|documentary|anime|animat\w*|cartoon|retro|vintage|dreamy|noir|texture|grain|vlog|vhs|watercolou?r|illustration|3d|2d|palette|minimal(?:ist)?|pastel|monochrome|black and white|pixel art)\b|스타일|분위기|감성|질감|미니멀|실사|사실적|자연스러운|영화|시네마|필름|레트로|브이로그|흑백|다큐|만화|일러스트|수채화|애니|유화|파스텔|风格|写实|真实|电影|质感|氛围|色调|胶片|复古|动画|画风|纪实|アニメ|実写|映画/iu,
  reference: /\b(?:references?|source image|first frame|input image|from (?:this|the) (?:photo|image)|attached|uploaded|image.to.video)\b|참조|레퍼런스|이 사진|이 이미지|(?:사진|이미지)\s*(?:속|기반)|첨부|첫 프레임|원본 사진|참고 (?:이미지|사진)|参考图|参考照|原图|图片[0-9]|首帧图|上传|図像|参照|リファレンス|写真[1１]/iu,
  lock: /\b(?:consisten\w*|continuity|identical|unchanged|remain\w*|same (?:face|person|character|outfit|woman)|lock\w*|preserve)\b|유지|그대로|일관|같은 (?:얼굴|인물)|바꾸지|동일|一致|保持|统一|不变|固定|锁定|同一|維持|変えない/iu,
  aspect: /(?:^|[^\d:])(?:9\s*[:∶/x]\s*16|16\s*[:∶/x]\s*9|3\s*[:∶/x]\s*4|4\s*[:∶/x]\s*3|1\s*[:∶/x]\s*1|2[:∶]3|3[:∶]2|21[:∶]9|[12]\.\d{1,4}[:∶]1|4\s*[:∶/x대]\s*5|5\s*[:∶/x대]\s*4)(?!\d|\.\d)|\b(?:vertical|horizontal|portrait orientation|landscape format|square format|aspect ratio)\b|세로|가로(?!등|지르|지른|질|막|수|채)|정사각|화면\s*비|竖屏|横屏|竖版|横版|縦長|横長/iu,
  duration: /\d(?:\.\d+)?\s*[- ]?(?:s\b|sec(?:ond)?s?\b|min(?:ute)?s?\b|秒|分钟|分間|초|분(?:짜리|간| 길이))|\b(?:ten|five|eight|six|fifteen|twenty)[ -]seconds?\b/iu,
  fps: /\d+(?:\.\d+)?\s*(?:fps|frames per second|帧\/秒|프레임\/초)|帧率|프레임률|초당\s*\d+\s*프레임|フレームレート/iu,
  tempo: /\bbpm\b|\d+bpm|\brhythm|on (?:the )?beat|beat[- ]sync|downbeat|tempo|박자|비트|리듬|卡点|节拍|节奏|鼓点|リズム/iu,
  cut: /\b(?:cut(?:s|ting)?|edit\w*|transition\w*|single take|continuous (?:take|shot)|one[- ]take|montage)\b|편집|원테이크|컷|전환|롱테이크|剪辑|切镜|转场|一镜到底|分镜|长镜头|カット|ワンテイク/iu,
  dialogue: /\b(?:dialogue|speech|say\w*|speaks?|whisper\w*|narrat\w*|voice[- ]?over)\b|대사|말한다|말하며|내레이션|나레이션|속삭|台词|对白|旁白|说[：:]|对话|セリフ|台詞/iu,
  audio: /\b(?:sounds?|audio|silent|silence|mute\w*|foley|voice\w*|music|bgm|sfx|ambien\w*|breath\w*|soundtrack|footsteps|whisper\w*|asmr)\b|소리|음악|노래|음향|오디오|음성|무음|배경음|효과음|현장음|사운드|고요|音频|声音|无声|静音|声响|音乐|环境音|音效|声は|音声|音楽|無音|効果音/iu,
  avoid: /\b(?:avoid|negative|exclude|without|no|never|do not|don't|must not|forbid\w*)\b|금지|제외|넣지|없(?:이|다|는)|않[는고기]|하지 마|네거티브|负面|不要|避免|禁止|不允许|无字幕|无水印|入れない|ネガティブ|禁止/iu,
};

export function analyze(plan, provided = []) {
  const {kind, fields, shots} = plan;
  const source = [fields.brief, fields.subject, fields.scene, fields.action, ...shots.map(s => s.text)].filter(Boolean).join('\n');
  const text = source.normalize('NFKC');
  const present = new Set([...Object.keys(fields), ...provided]);
  for (const [field, re] of Object.entries(cues)) {
    if (re.test(text)) present.add(field);
  }
  if (shots.length || (kind === 'video' && timeline(source).length)) {
    for (const field of ['shot', 'action', 'duration']) present.add(field);
  }
  if (present.has('dialogue')) present.add('audio');
  const applicable = Object.keys(labels).filter(k => k !== 'brief' && (kind === 'video' || !videoOnly.has(k)));
  return {
    covered: applicable.filter(k => present.has(k)),
    missing: applicable.filter(k => !present.has(k)),
  };
}

export function inspect(input, kind, provided) {
  const plan = parse(input, kind);
  return {plan, ...analyze(plan, provided)};
}
