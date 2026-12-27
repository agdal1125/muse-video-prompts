import {timeline} from '../plugin/lib/time.mjs';

// Reviewed ranges that describe optional trims, beat lengths, captions or audio editing.
const exclude = {
  MV004:['0-6.13'], MV008:['0-8.1','3-3.6'], MV121:['0.5-1.3'],
  MV185:['28-30','45-49'], MV186:['5-10'], MV187:['2-4'],
};

// These prompts reset the clock for each generated clip. Each row is one clip, in order.
const clips = {
  MV114:[['0-3','3-6','6-9','9-10'], ['0-1','1-2','2-4','4-5']],
  MV133:[['0-1.5','1.5-3.5','3.5-4.5','4.5-6','6-10'], ['0-2.5','2.5-5','5-7.5','7.5-10']],
  MV184:[['0-2.8','3-3.8','4.7-6','6-8.8','8.8-10'],
    ['0-1.5','1.7-2.5','2.9-4.4','4.4-7.4','7.4-9','9-10'], ['0-4.8','5-8.2','8.2-9']],
};

export function script(id, text) {
  // These two eight-second openers share time ranges with the following clip.
  const reset = id === 'boyfriend-pov-amusement-park-campus-date' || id === 'gallery-milk-tea-face-lock-selfie';
  const cues = timeline(text, reset ? 8 : 0);
  const key = c => c.start + '-' + c.end;
  if (clips[id]) {
    const byTime = new Map(cues.map(c => [key(c), c]));
    return clips[id].flatMap((row, i) => row.map(k => byTime.get(k)).filter(Boolean)
      .map(c => ({...c, start:c.start + 10*i, end:c.end + 10*i})));
  }
  // MV183 includes a global storyboard followed by six local 0–10s shot lists.
  if (id === 'MV183') return cues.filter(c => c.start < 10 ?
    ['0-2','2-4','4-6','6-8','8-10'].includes(key(c)) : c.end - c.start < 10)
    .map(({also, ...cue}) => cue);
  return exclude[id] ? cues.filter(c => !exclude[id].includes(key(c))) : cues;
}
