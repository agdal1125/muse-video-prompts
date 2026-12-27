import {readFileSync, existsSync} from 'node:fs';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readTexts} from './texts.mjs';
import {cards} from '../lib/search.mjs';

const path = p => new URL('../' + p,import.meta.url);
const read = p => readFileSync(path(p), 'utf8').replaceAll('\r\n','\n');
const embed = (file, type) => 'data:' + type + ';base64,' + readFileSync(path(file)).toString('base64');

export async function render({publicIndex = false, texts} = {}) {
  texts = publicIndex ? {} : texts ?? readTexts(path(''));
  const posters = {};
  for (const card of publicIndex ? [] : cards) {
    for (const {id,media} of card.versions) {
      if (!media) continue;
      const ext = media.poster.endsWith('.webp') ? 'webp' : 'jpg';
      const file = 'local/posters/' + id + '.' + ext;
      if (existsSync(path(file))) posters[id] = embed(file, ext === 'webp' ? 'image/webp' : 'image/jpeg');
    }
  }
  const {outputFiles} = await build({
    entryPoints:['web/app.mjs'], target:'es2022', minify:true, format:'iife', bundle:true, write:false,
  });
  const app = outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const digest = createHash('sha256').update(app).digest('base64');
  const css = read('web/style.css').replace('PretendardVariable.woff2',
    embed('web/PretendardVariable.woff2','font/woff2'));
  const licenses = ['LICENSE','licenses/Pretendard-OFL.txt','licenses/apimodels-CC-BY-4.0.txt',
    'licenses/museaigen-MIT.txt'].map(p => p + '\n\n' + read(p)).join('\n\n');
  const data = JSON.stringify({texts,posters,licenses}).replaceAll('<','\\u003c');
  return read('web/index.html').replace('SCRIPT_HASH',digest)
    .replaceAll('MARK_URL',embed('plugin/assets/mark.svg','image/svg+xml'))
    .replace('/*STYLE*/',() => css).replace('/*APP*/',() => app)
    .replace('<!--DATA-->',() => data);
}
