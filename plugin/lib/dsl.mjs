// @muse is the local library's editable format. The provider receives plain text.
export const labels = {
  brief: ['요청', 'Brief'], subject: ['피사체', 'Subject'], reference: ['참조', 'Reference'],
  lock: ['유지', 'Continuity'], props: ['소품', 'Props'], scene: ['배경', 'Setting'],
  action: ['동작', 'Action'], camera: ['카메라', 'Camera'], light: ['조명', 'Lighting'],
  style: ['스타일', 'Style'], aspect: ['화면비', 'Aspect ratio'], duration: ['길이', 'Duration'],
  fps: ['프레임률', 'FPS'], tempo: ['박자', 'Tempo'], cut: ['편집', 'Editing'],
  shot: ['장면', 'Shot'], dialogue: ['대사', 'Dialogue'], audio: ['소리', 'Audio'],
  avoid: ['제외', 'Avoid'],
};
export const videoOnly = new Set(['duration','fps','tempo','cut','shot','dialogue','audio']);

export function language(text) {
  return /[가-힣]/.test(text) ? 'ko' : 'en';
}

export function label(key, lang) {
  return labels[key][lang === 'ko' ? 0 : 1];
}

function validate(key, value, line) {
  if (key === 'aspect' && !/^[1-9]\d{0,3}(?:\.\d{1,4})?:[1-9]\d{0,3}(?:\.\d{1,4})?$/.test(value))
    throw new Error('Line ' + line + ' · aspect requires W:H (9:16)');
  if (key === 'duration' && (!/^\d{1,5}(?:\.\d+)?s$/.test(value) || !(parseFloat(value) > 0)))
    throw new Error('Line ' + line + ' · duration requires positive seconds (10s)');
  if (key === 'fps' && (!/^\d{1,4}(?:\.\d+)?$/.test(value) || !(Number(value) > 0)))
    throw new Error('Line ' + line + ' · fps requires a positive number (24)');
}

export function parse(input, kind) {
  if (kind && !['video', 'image'].includes(kind)) throw new Error('Expected video or image');
  if (typeof input !== 'string' || !input.trim()) throw new Error('프롬프트를 입력하세요 / Empty prompt');
  if (input.length > 100000) throw new Error('Prompt exceeds 100,000 characters');
  if (!/^@muse\b/i.test(input.trimStart()))
    return {kind: kind || 'video', fields: {brief: input}, shots: []};

  const [header, ...lines] = input.trim().split(/\r?\n/);
  const type = /^@muse\s+(video|image|영상|이미지)\s*$/i.exec(header)?.[1].toLowerCase();
  if (!type) throw new Error('Line 1 · @muse video / @muse image');
  const media = type === 'video' || type === '영상' ? 'video' : 'image';
  if (kind && media !== kind) throw new Error('Kind conflicts with @muse ' + media);
  const fields = {}, shots = [], used = new Set();
  for (let i = 0; i < lines.length; i++) {
    const line = i + 2;
    if (!lines[i].trim() || lines[i].startsWith('#')) continue;
    const match = /^([a-zA-Z가-힣]+)(?:\s+(\d+(?:\.\d+)?)\s*[-–~]\s*(\d+(?:\.\d+)?))?\s*[:：](.*)$/.exec(lines[i]);
    if (!match) throw new Error('Line ' + line + ' · expected field: value');
    const [, name, from, to, first] = match;
    const key = Object.keys(labels).find(k => k === name.toLowerCase() || labels[k][0] === name);
    if (!key || (media === 'image' && videoOnly.has(key)))
      throw new Error('Line ' + line + ' · invalid ' + media + ' field ' + name);
    let value = first.trimStart();
    while (/^(?:  |\t)/.test(lines[i + 1] ?? '')) value += '\n' + lines[++i].replace(/^(?:  |\t)/, '');
    value = value.trim();
    if (!value) throw new Error('Line ' + line + ' · empty ' + key + ' (use ? to leave open)');
    if (key === 'shot') {
      const start = Number(from), end = Number(to);
      if (!(start < end) || !Number.isFinite(end) || start < (shots.at(-1)?.end ?? 0) || value === '?')
        throw new Error('Line ' + line + ' · expected ordered, non-overlapping shot 0-2: action');
      shots.push({start, end, text: value});
    } else {
      if (from || used.has(key)) throw new Error('Line ' + line + ' · unexpected range or duplicate ' + key);
      used.add(key);
      if (value === '?') continue;
      if (key === 'duration') value = value.replace(/\s*초$/, 's');
      if (key === 'fps') value = value.replace(/\s*fps$/i, '');
      validate(key, value, line);
      fields[key] = value;
    }
  }
  if (fields.duration && shots.at(-1)?.end > parseFloat(fields.duration))
    throw new Error('Last shot exceeds duration');
  if (!shots.length && !Object.keys(fields).some(k => !['duration','fps','aspect','avoid','tempo'].includes(k)))
    throw new Error('장면을 적어 주세요 / Describe a subject or scene');
  return {kind: media, fields, shots};
}

function indent(value) {
  return value.replace(/\r?\n/g, '\n  ');
}

export function format({kind, fields, shots}) {
  const lines = ['@muse ' + kind];
  for (const key in labels) {
    if (key === 'shot') {
      for (const {start, end, text} of shots) lines.push('shot ' + start + '-' + end + ': ' + indent(text));
    } else if (fields[key]) lines.push(key + ': ' + indent(fields[key]));
  }
  return lines.join('\n');
}

export function compile({fields, shots}, lang = 'ko') {
  const lines = [];
  for (const key in labels) {
    if (key === 'shot') {
      for (const {start, end, text} of shots) lines.push(start + '–' + end + (lang === 'ko' ? '초 ' : 's ') + text);
    } else if (fields[key]) {
      lines.push(key === 'brief' ? fields[key] : label(key, lang) + ' · ' + fields[key]);
    }
  }
  return lines.join('\n');
}
