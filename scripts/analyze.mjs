import {readFileSync, writeFileSync} from 'node:fs';
import {inspect} from '../plugin/lib/analyze.mjs';
import {labels, videoOnly} from '../plugin/lib/dsl.mjs';
import {script} from '../lib/script.mjs';
import {topics} from '../lib/topics.mjs';
import cards from '../data/catalog.json' with {type: 'json'};

const originals = JSON.parse(readFileSync(new URL('../local/originals.json', import.meta.url)));
const tag = text => Object.keys(topics).filter(key => topics[key][2].test(text));
const moments = {}, fields = {};
for (const {kind, versions} of cards) {
  for (const {id} of versions) {
    const {original} = originals[id];
    fields[id] = inspect(original, kind).covered;
    const ranges = kind === 'video' ? script(id, original) : [];
    moments[id] = {tags: tag(original), cues: ranges.map(({start,end,text,also = []}) =>
      [start, end, tag([text, ...also.map(part => part.text)].join(' '))])};
  }
}

function count(rows, image = false) {
  const keys = Object.keys(labels).filter(k => k !== 'brief' && !(image && videoOnly.has(k)));
  return {
    total: rows.length,
    cues: rows.reduce((n, r) => n + moments[r.id].cues.length, 0),
    fields: Object.fromEntries(keys.map(k => [k, rows.filter(r => fields[r.id].includes(k)).length])),
  };
}

const all = cards.flatMap(c => c.versions);
if (all.length !== Object.keys(originals).length) throw new Error('Source and catalog counts differ');
const result = {
  all: count(all), primary: count(cards),
  video: count(cards.filter(c => c.kind === 'video')),
  image: count(cards.filter(c => c.kind === 'image'), true),
  byCategory: Object.fromEntries([...new Set(cards.map(c => c.category))].map(category =>
    [category, count(cards.filter(c => c.category === category))])),
};
for (const [name, data] of Object.entries({analysis:result, moments})) {
  writeFileSync(new URL('../data/' + name + '.json', import.meta.url),
    JSON.stringify(data, null, name === 'analysis' ? 2 : 0) + '\n');
}
console.log(result.all, result.primary);
