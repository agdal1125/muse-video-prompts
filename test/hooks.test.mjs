import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {gate} from '../plugin/hooks/gate.mjs';
import {refine} from '../plugin/lib/interview.mjs';
import config from '../plugin/hooks/hooks.json' with {type:'json'};

const tool = (prompt = '비 오는 서울역의 고양이', name = 'mcp__demo__generate_video') => ({
  hook_event_name:'PreToolUse',tool_name:name,session_id:'local-test',cwd:'here',
  tool_input:{prompt,seed:41,other:{width:720,height:1280}},
});
const submit = prompt => ({hook_event_name:'UserPromptSubmit',prompt,session_id:'local-test',cwd:'here'});
function temp(t) {
  const root = mkdtempSync(join(tmpdir(),'muse-hook-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  return root;
}
const blocked = result => assert.equal(result.hookSpecificOutput?.permissionDecision,'deny');

test('matched tools pause before generation, previews, status and searches are untouched', t => {
  const root = temp(t);
  const matcher = new RegExp(config.hooks.PreToolUse[0].matcher);
  for (const name of ['mcp__fal__text_to_image','image_gen__imagegen','mcp__demo__create-video',
      'mcp__demo__image_to_video','t2v','mcp__vendor__generateImages','mcp__imagegen__generate']) {
    assert.ok(matcher.test(name));
    blocked(gate(tool('green boat',name),root));
    gate(submit('cancel'),root);
  }
  for (const name of ['Bash','mcp__muse__muse_search','mcp__foo__list_images',
      'mcp__video__get_video_status','mcp__muse__muse_refine','mcp__generator__preview_video'])
    assert.deepEqual(gate(tool('x',name),root),{});
  blocked(gate({...tool(),session_id:''},root));
});

test('one answer binds session, tool and every argument, retaining normal host permissions', t => {
  const root = temp(t), req = tool();
  const first = gate(req,root);
  blocked(first);
  assert.match(first.systemMessage,/뮤즈 2 1 -/);
  assert.doesNotMatch(first.systemMessage,/어디에서/);
  const file = join(root,readdirSync(root)[0]);
  assert.ok(!readFileSync(file,'utf8').includes(req.tool_input.prompt));
  assert.deepEqual(gate({...submit('그대로 생성'),session_id:'other'},root),{});
  blocked(gate(req,root));
  const reply = gate(submit('뮤즈 2 1 -'),root);
  assert.match(reply.hookSpecificOutput.additionalContext,/alternatives/);
  const enhanced = refine({input:req.tool_input.prompt,choices:{action:2,camera:1}}).prompt;
  assert.ok(!readFileSync(file,'utf8').includes(enhanced));
  blocked(gate(req,root));
  const retry = tool(enhanced);
  blocked(gate({...retry,tool_input:{...retry.tool_input, seed:40}},root));
  blocked(gate({...retry,tool_name:'create_image'},root));
  const reversed = Object.fromEntries(Object.entries(retry.tool_input).reverse());
  assert.deepEqual(gate({...retry,tool_input:reversed},root),{});
  blocked(gate(retry,root));
});

test('a complete brief still pauses for a summary and confirmation in one round', t => {
  const root = temp(t);
  const req = tool('A cat walking on a beach. Fixed camera, diffused light, film grain, 8s, 16:9, silent.');
  const result = gate(req,root);
  blocked(result);
  assert.match(result.systemMessage,/Proceed with the proposed brief/);
  assert.doesNotMatch(result.systemMessage,/suggestions/);
  assert.match(result.hookSpecificOutput.permissionDecisionReason,/alternatives in the same message/);
  gate(submit('generate as is'),root);
  assert.deepEqual(gate(req,root),{});
});

test('references provided as tool arguments trigger a continuity question', t => {
  const root = temp(t);
  for (const args of [{reference_image:'photo'}, {reference_images:['photo']}, {num_last_images_to_include:1}]) {
    const request = tool('A cat','create_image');
    Object.assign(request.tool_input,args);
    assert.match(gate(request,root).systemMessage,/same as the reference/);
    gate(submit('cancel'),root);
  }
});

test('a single question accepts a custom phrase with a leading separator', t => {
  const root = temp(t);
  const input = 'A cat walking on a beach. Fixed camera, diffused light, film grain, 8s, 16:9.';
  const first = gate(tool(input),root);
  assert.match(first.systemMessage,/What should we hear/);
  gate(submit('muse |'),root);
  blocked(gate(tool(input),root));
  const audio = 'waves breaking on the shore';
  gate(submit('muse | ' + audio),root);
  const {prompt} = refine({input,choices:{audio}});
  assert.deepEqual(gate(tool(prompt),root),{});
});

test('expiry, unrelated user text and cancellation revoke a pending retry', t => {
  const root = temp(t), req = tool('A cat','generate_image');
  const now = Date.now();
  blocked(gate(req,root,now));
  gate(submit('generate as is'),root,now);
  blocked(gate(req,root,now + 15 * 60000));
  gate(submit('cancel'),root,now + 15 * 60000);
  blocked(gate(req,root));
  gate(submit('muse 1 7 -'),root);
  blocked(gate(req,root));
  gate(submit('use suggestions'),root);
  gate(submit('I changed my mind'),root);
  blocked(gate(req,root));
  gate(submit('generate as is'),root);
  assert.deepEqual(gate(req,root),{});
  blocked(gate(req,root));
});

test('packaged hook command runs on stdin in each host, including paths with spaces', t => {
  const root = temp(t);
  for (const key of ['PLUGIN','CLAUDE_PLUGIN']) {
    const run = event => {
      const entry = config.hooks[event.hook_event_name][0].hooks[0].command;
      const script = entry.match(/^node -e "(.+)"$/)[1];
      const r = spawnSync(process.execPath,['-e',script],{encoding:'utf8',input:JSON.stringify(event),
        env:{...process.env, PLUGIN_ROOT:'', PLUGIN_DATA:'', [key + '_ROOT']:resolve('plugin'),
          [key + '_DATA']:join(root,key + ' data')}});
      assert.equal(r.status,0,r.stderr);
      return JSON.parse(r.stdout);
    };
    blocked(run(tool()));
    run(submit('그대로 생성'));
    assert.deepEqual(run(tool()),{});
    blocked(run(tool()));
  }
});
