import {mkdirSync, readFileSync, writeFileSync, cpSync, readdirSync, renameSync} from 'node:fs';
import {build} from 'esbuild';
import {render} from './html.mjs';
import {readTexts} from './texts.mjs';

const publicIndex = process.argv.includes('--public');
const texts = publicIndex ? {} : readTexts(new URL('../',import.meta.url));
const dist = 'plugin/dist';
const {metafile} = await build({
  entryPoints:['mcp.mjs'], platform:'node', target:'node22', format:'esm',
  bundle:true, outfile:dist + '/mcp.mjs', minify:true, metafile:true,
  banner:{js:"import{createRequire}from'node:module';const require=createRequire(import.meta.url);"},
});

const packages = new Set(Object.keys(metafile.inputs).map(path =>
  path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]).filter(Boolean));
const notices = ['NOTICE.md','LICENSE','licenses/apimodels-CC-BY-4.0.txt','licenses/museaigen-MIT.txt'];
for (const pkg of [...packages].sort()) {
  const licenses = readdirSync(pkg).filter(f => /^(licen[cs]e|notice)(\..+)?$/i.test(f));
  if (!licenses.length) throw new Error('Check distribution license for ' + pkg);
  for (const file of licenses) notices.push(pkg + '/' + file);
}
writeFileSync(dist + '/NOTICES.txt', notices.map(f => f + '\n\n' + readFileSync(f,'utf8')).join('\n\n'));

mkdirSync('local', {recursive:true});
const file = publicIndex ? 'local/Muse-public.html' : 'local/Muse.html';
writeFileSync(file + '.tmp', await render({publicIndex,texts}));
renameSync(file + '.tmp',file);
console.log('Built ' + file + ' and the public plugin bundle');
if (Object.keys(texts).length) {
  const local = 'local/muse-local/';
  for (const path of ['plugin','.agents/plugins/marketplace.json','.claude-plugin/marketplace.json'])
    cpSync(path,local + path,{recursive:true});
  writeFileSync(local + 'plugin/dist/prompts.json',JSON.stringify(texts));
  console.log('Built local/muse-local with private prompt texts. Keep this directory local.');
}
