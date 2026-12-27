// Match explicit time ranges only. Bare numbers are often frame counts, beats or lens sizes.
const range = /(?<![\d.]|\d:)((?:\d{1,2}:)?\d{1,3}(?:\.\d+)?)(?:\s*(?:초|秒|s(?:ec(?:ond)?s?)?))?\s*(?:[-–—~〜～→至到]|부터|에서|to\b)\s*((?:\d{1,2}:)?\d{1,3}(?:\.\d+)?)(?!\d)(?:\s*(초(?:까지)?|秒|s(?:ec(?:ond)?s?)?\b))?/giu;

function seconds(value) {
  const [s, m = 0] = value.split(':').reverse().map(Number);
  return value.includes(':') && s >= 60 ? NaN : m * 60 + s;
}

export function timeline(text = '', secondClipAt = 0) {
  // Preserve offsets so a cue can select its exact timestamp in the unmodified source.
  const clean = text.replaceAll('：', ':').replace(/\r\n?/g, m => '\n'.padStart(m.length))
    .replace(/\s*[(（](?:原|원래|기존|원본|original(?:ly)?)\s*\d+\.?\d*\s*[-–—]\s*\d+\.?\d*\s*(?:초|秒|s(?:econds?)?)?[)）]/giu, m => ' '.repeat(m.length))
    .replace(/((?:shot|숏|镜头)\s*\d+)\s*[-–—]\s*(?=\d+(?:\.\d+)?\s*[-–—])/giu, (m, n) => (n + ':').padEnd(m.length));
  const ranges = [];
  let offset = 0;
  for (const match of clean.matchAll(range)) {
    if (match[1].includes(':') !== match[2].includes(':')) continue;
    const after = match.index + match[0].length;
    if (!match[3] && !match[1].includes(':') &&
        !(match[1].includes('.') && /^\s*[:|｜\]]/.test(clean.slice(after))) &&
        !(/\.\d\d/.test(match[1]) && /\.\d\d/.test(match[2]) && /^[\t\p{Zs}]*[,，]?[\t\p{Zs}]*\p{L}/u.test(clean.slice(after)))) continue;
    const start = seconds(match[1]), end = seconds(match[2]);
    if (!(end > start) || end > 3600) continue;
    if (secondClipAt && start === 0 && ranges.length) offset = secondClipAt;
    ranges.push({start:start + offset, end:end + offset, index:match.index, after});
  }
  if (ranges.length < 2 || !ranges.some(r => r.start === 0) &&
      !ranges.some((r, i) => ranges[i + 1]?.start === r.end)) return [];
  const cues = new Map();
  const heading = index => /^[\s•*·\-【[(（]*(?:(?:(?:장면|숏|구간|단락|shot|segment|镜头|段落)\s*\d+|\d+(?:구간|단락))\s*[｜|:(（]?)?$/iu
    .test(clean.slice(Math.max(0,index - 32,clean.lastIndexOf('\n',index) + 1),index));
  for (const [i, {start, end, index, after}] of ranges.entries()) {
    const key = start + '-' + end;
    const text = clean.slice(after, ranges[i + 1]?.index)
      .replace(/^[\s[\])）*:，,。.｜|—–\-]+/u, '').trim().split(/\n\s*\n/)[0]
      .replace(/\s+/g, ' ').replace(/\s+\d+\.$/u, '').trim();
    if (/[\p{L}\p{N}]/u.test(text)) {
      const part = {text, span:[index, after]};
      const cue = cues.get(key);
      if (!cue) cues.set(key, {start, end, ...part});
      else {
        // A storyboard and its sound directions can use the same clock.
        const also = cue.also ??= [];
        if (heading(index) && !heading(cue.span[0])) {
          also.push({text:cue.text, span:cue.span});
          Object.assign(cue,part);
        } else also.push(part);
      }
    }
  }
  return [...cues.values()].sort((a, b) => a.start - b.start || a.end - b.end);
}

export function clock(t) {
  const seconds = t % 60;
  return Math.floor(t / 60) + ':' + (seconds < 10 ? '0' : '') + Number(seconds.toFixed(3));
}
