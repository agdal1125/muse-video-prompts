import {existsSync, readFileSync} from 'node:fs';
import {cards} from '../lib/search.mjs';

export function readTexts(root) {
  const path = process.env.MUSE_TEXTS || ['local/prompts.json','local/originals.json','prompts.json']
    .map(p => new URL(p, root)).find(p => existsSync(p));
  if (!path) return {};
  const records = JSON.parse(readFileSync(path, 'utf8'));
  const allowed = new Set(['original','ko','en','sourceEn','raw']);
  if (!records || Object.keys(records).length !== cards.reduce((n,c) => n + c.versions.length,0))
    throw new Error('Unexpected local prompt count');
  for (const {versions} of cards) {
    for (const {id} of versions) {
      const row = records[id];
      if (!row?.original || Object.keys(row).some(k =>
        !allowed.has(k) || typeof row[k] !== 'string' || !row[k].trim()))
        throw new Error('Missing or malformed local prompt ' + id);
    }
  }
  return records;
}
