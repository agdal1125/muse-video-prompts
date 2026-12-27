import cards from '../data/catalog.json' with {type:'json'};
import captions from '../data/captions.json' with {type:'json'};
import moments from '../data/moments.json' with {type:'json'};
import {categories, topics} from './topics.mjs';
import {script} from './script.mjs';

export {categories, cards};
const featured = [
  'MV138', 'MV001', 'MV152', 'MV169',
  'hong-kong-night-market-step-printed-escape', 'MV190', 'MV012', 'MV135',
  'MV176', 'retro-ferry-porthole-pink-hair-breeze-cinematic', 'blue-hour-white-suit-snowboarder-carve-jump', 'MV166',
  'MV127', '1996-dusk-corner-grocery-store', 'MV157', 'MV173',
  'MV002', 'MV034', 'MV195', 'MV100', 'MV131', 'MV044', 'MV154', 'MV149',
];

function normalize(s) {
  return s.normalize('NFKC').toLowerCase().replaceAll('é','e')
    .replace(/\bclose[ -]?ups?\b/g,'closeup').replace(/\bcats\b/g,'cat')
    .replace(/(트래킹|클로즈업|와이드|핸드헬드) *[숏샷]/g,'$1')
    .replace(/검정색?|검은색/g,'검은').replace(/바닷가/g,'바다')
    .replace(/비가? *(?:오는|내리는)/g,'비오는').replace(/눈이? *(?:오는|내리는)/g,'설경')
    .replace(/여자/g,'여성').replace(/남자/g,'남성').replace(/(?<![가-힣])사람/g,'인물')
    .replace(/[^\p{L}\p{N}:]+/gu, ' ').replace(/ +/g, ' ').trim();
}

function index(parts) {
  const words = normalize(parts.flat(Infinity).filter(Boolean).join(' '));
  const compact = words.replace(/(?<=[가-힣]) +(?=[가-힣])/g, '');
  return ' ' + words + ' ' + (compact === words ? '' : compact + ' ');
}

function tokens(query = '') {
  const words = normalize(query.slice(0, 256)).split(' ').filter(Boolean).map(w => w
    .replace(/^(손|밤|춤)(?:으로|에|을|추는)$/,'$1')
    .replace(/([가-힣]{2})(에서|으로|하는|하고|가|를|을|에|와|과)$/,'$1')
    .replace(/^걷는$/,'걷기').replace(/^달리는$/,'달리기'));
  const terms = words.filter(w => !/^(a|an|the|in|of|with|video|scene|영상|장면|프롬프트|있는|나오는)$/.test(w));
  return [...new Set(terms.length ? terms : words)].slice(0, 16);
}

function match(s, t) {
  if (/^[a-z]{1,3}$/.test(t)) return s.includes(' ' + t + ' ') || s.includes(' ' + t + 's ');
  return s.includes(/^[a-z\d]/.test(t) ? ' ' + t : t);
}

function names(keys) {
  return keys.map(k => topics[k].slice(0,2));
}

export function previewVersion(card, version = card.versions[0]) {
  return version.media ? version : card.versions.find(v => v.media && !v.media.related);
}

export function bestCue(cues, seconds) {
  let best;
  for (const c of cues) {
    if (c.start < seconds && c.hits > (best?.hits ?? 0)) best = c;
  }
  return best;
}

export function library(texts = {}) {
  const lookup = new Map();
  const rows = cards.map((card, order) => {
    const title = index([card.id, Object.values(card.title)]);
    const summary = index([Object.values(card.brief), categories[card.category], card.category]);
    const variants = card.versions.map(v => {
      lookup.set(v.id.toLowerCase(), {card, version:v});
      const layer = texts[v.id] || {};
      const alias = index([v.id, v.title, v.zh, v.author, v.tags, v.reposts, v.ratio, v.note?.ko, v.note?.en,
        moments[v.id].cues.map(([start,end]) => captions[card.id][start + '-' + end]),
        v.seconds && [v.seconds + '초', v.seconds + 's'], names(moments[v.id].tags)]);
      const body = index([layer.ko, layer.en, layer.original, layer.sourceEn]);
      return {v, alias, body};
    });
    const featuredIndex = featured.indexOf(card.id);
    const priority = featuredIndex < 0 ? featured.length + order : featuredIndex;
    const media = previewVersion(card)?.media;
    return {card, title, summary, variants, priority, direct: !!media && !media.related,
      timed: card.versions.some(v => moments[v.id].cues.length)};
  });

  function search({query, kind = 'video', category, ratio, seconds, reference, previewOnly, timedOnly} = {}) {
    const terms = tokens(query);
    const results = [];
    for (const {card, title, summary, variants, priority, direct, timed} of rows) {
      if (kind !== 'all' && kind !== card.kind || category && category !== card.category ||
          seconds && card.seconds !== seconds || reference != null && reference !== card.reference ||
          previewOnly && !direct || timedOnly && !timed) continue;
      let score = 0, version = variants[0].v, best = -1;
      for (const {v, alias, body} of variants) {
        if (ratio && v.ratio !== ratio || timedOnly && !moments[v.id].cues.length) continue;
        let relevance = 0;
        for (const t of terms) {
          if (t === v.id.toLowerCase()) relevance += 40;
          else if (match(alias,t)) relevance += 4;
          else if (match(body,t)) relevance++;
        }
        if (relevance > best) { best = relevance; version = v; }
      }
      if (best < 0) continue;
      for (const t of terms) {
        if (match(title,t)) score += 20;
        else if (match(summary,t)) score += 9;
        else if (variants.some(r => match(r.alias,t))) score += 4;
        else if (variants.some(r => match(r.body,t))) score++;
        else { score = -1; break; }
      }
      if (score >= 0) results.push({card, version, score: score + best, direct, timed, priority});
    }
    return results.sort((a,b) => b.score - a.score || b.direct - a.direct || a.priority - b.priority);
  }

  function cues(id, lang = 'ko', query = '') {
    const ranges = moments[id]?.cues || [];
    if (!ranges.length) return [];
    const terms = tokens(query);
    const layers = texts[id] || {};
    const headings = captions[lookup.get(id.toLowerCase()).card.id];
    const timed = Object.fromEntries(['ko','en','original','sourceEn'].map(k =>
      [k, new Map(script(id,layers[k]).map(c => [c.start + '-' + c.end, c]))]));
    return ranges.map(([start, end, tags]) => {
      const key = start + '-' + end;
      const pair = headings[key];
      const label = pair[lang === 'ko' ? 0 : 1];
      const primary = timed[lang]?.get(key);
      let line = primary;
      if (terms.length && primary?.also) {
        let best = -1;
        for (const part of [primary, ...primary.also]) {
          const words = index([part.text]);
          const score = terms.filter(t => match(words,t)).length;
          if (score > best) { line = part; best = score; }
        }
      }
      const corpus = index([pair, names(tags), ...Object.values(timed).map(m => {
        const cue = m.get(key);
        return [cue?.text, cue?.also?.map(part => part.text)];
      })]);
      const hits = terms.filter(t => match(corpus,t)).length;
      return {start, end, label, text:line?.text || label, span:line?.span, hits};
    });
  }

  return {search, cues, get: id => lookup.get(id.toLowerCase()), texts};
}
