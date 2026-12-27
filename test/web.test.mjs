import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {render} from '../scripts/html.mjs';

test('public exports contain credits, no prompt layer and no embedded covers', async () => {
  const html = await render({publicIndex:true,texts:{MV001:{original:'PRIVATE_TEST_MARKER'}}});
  const data = JSON.parse(html.match(/id="payload">([\s\S]+?)<\/script>/)[1]);
  assert.deepEqual(data.texts,{});
  assert.deepEqual(data.posters,{});
  assert.ok(!html.includes('PRIVATE_TEST_MARKER'));
  assert.match(data.licenses,/museaigen-MIT/);
  assert.match(data.licenses,/apimodels-CC-BY-4.0/);
});

test('the local server exposes only the library at its own loopback origin', {timeout:30000}, async t => {
  const child = spawn(process.execPath,['scripts/serve.mjs'],{
    env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit'],
  });
  t.after(() => child.kill());
  const [line] = await once(child.stdout,'data');
  const url = line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
  assert.ok(url);
  const head = await fetch(url,{method:'HEAD'});
  assert.equal(head.status,200);
  assert.equal(head.headers.get('cache-control'),'private, no-store');
  assert.equal(head.headers.get('x-frame-options'),'DENY');
  assert.equal((await fetch(url + 'local/prompts.json')).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,404);
  for (const headers of [{host:'example.invalid'}, {'sec-fetch-site':'cross-site','sec-fetch-mode':'cors'}]) {
    const [res] = await once(get(url,{headers}), 'response');
    res.resume();
    assert.equal(res.statusCode,404);
  }
});
