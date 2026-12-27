import test from 'node:test';
import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {pathToFileURL} from 'node:url';
import {parse} from '../plugin/lib/dsl.mjs';
import {readTexts} from '../scripts/texts.mjs';

const entry = process.env.MUSE_SERVER || 'mcp.mjs';
const texts = readTexts(pathToFileURL(entry));
for (const modern of [false,true]) {
  test('MCP over stdio · ' + (modern ? '2026' : '2025'), {timeout:30000}, async t => {
    const client = new Client({name:'muse-check',version:'1'}, {
      capabilities:{elicitation:{form:{}}},
      versionNegotiation:{mode:modern ? {pin:'2026-07-28'} : 'legacy'},
    });
    let answer = 'accept', count = 0;
    client.setRequestHandler('elicitation/create', req => {
      count++;
      const {properties} = req.params.requestedSchema;
      assert.ok(Object.keys(properties).length <= 3);
      return answer === 'accept' ? {action:'accept',content:{camera:properties.camera.enum[2]}} : {action:'cancel'};
    });
    const transport = new StdioClientTransport({command:process.execPath,args:[entry]});
    t.after(() => client.close());
    await client.connect(transport);
    const call = async (name, args) => {
      const result = await client.callTool({name,arguments:args});
      assert.equal(!!result.isError,false,result.content[0].text.slice(0,300));
      return result.structuredContent;
    };
    assert.deepEqual((await client.listTools()).tools.map(t => t.name).sort(),
      ['muse_get','muse_interview','muse_refine','muse_search']);
    const results = await call('muse_search',{query:'검은 고양이',previewOnly:true});
    assert.equal(results.results[0].id,'MV001');
    assert.equal((await call('muse_search',{kind:'image'})).total,12);
    const item = await call('muse_get',{id:'MV006',lang:'ko'});
    assert.equal(item.id,'MV003');
    assert.equal(item.version,'MV006');
    assert.equal(item.versions.length,2);
    assert.equal(item.fullText,texts.MV006?.ko ?? null);
    assert.deepEqual(item.available,['ko','en','original'].filter(k => texts.MV006?.[k]));
    assert.ok(item.scriptCues.length);
    assert.match(item.scriptCues[0].label,/[가-힣]/);
    assert.match((await call('muse_get',{id:'MV106'})).note.en,/first 10s/);
    const retro = await call('muse_get',{id:'1996-dusk-corner-grocery-store'});
    assert.deepEqual([retro.aspect,retro.listedAspect,retro.aspectSource],['9:16','16:9','prompt']);
    assert.ok(retro.preview.width > retro.preview.height);
    const photo = {input:'A ceramic mug',kind:'image',provided:['reference','aspect']};
    const attached = await call('muse_interview',{...photo,interactive:false});
    assert.equal(attached.questions[0].field,'lock');
    assert.ok(!attached.missing.includes('aspect'));
    const locked = await call('muse_refine',{...photo,choices:{lock:2}});
    assert.match(locked.prompt,/Background and framing/);
    const input = 'A cat walking through the park';
    const questions = await call('muse_interview',{input,interactive:false});
    assert.equal(questions.status,'ask_user');
    const result = await call('muse_refine',{input,choices:{camera:2}});
    assert.match(result.prompt,/push toward/);
    assert.equal(result.decisions.length,1);
    assert.equal((await call('muse_interview',{input})).prompt, result.prompt);
    answer = 'cancel';
    assert.equal((await call('muse_interview',{input})).status,'cancelled');
    assert.equal(count,2);
    const resources = (await client.listResources()).resources;
    assert.equal(resources.length,4);
    for (const {uri} of resources) {
      const plan = parse((await client.readResource({uri})).contents[0].text);
      assert.ok(uri.endsWith(plan.kind));
    }
    assert.equal((await client.callTool({name:'muse_get',arguments:{id:'not-present'}})).isError,true);
  });
}
