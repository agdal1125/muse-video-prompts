import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {compile, language, parse} from '../lib/dsl.mjs';
import {interview, decide} from '../lib/interview.mjs';

const ttl = 15 * 60_000;
const hash = text => createHash('sha256').update(text).digest('hex');

function generator(name) {
  const parts = name.toLowerCase().split(/__|[./]/);
  const tool = parts.pop().replace(/[_-]/g, '');
  for (const kind of ['video','image']) {
    const names = ['generate','create','render','make'].flatMap(verb =>
      [verb + kind, verb + kind + 's', kind + verb, kind + 's' + verb]);
    if (names.includes(tool) || [kind + 'gen', kind + 'generation', 'textto' + kind,
        'imageto' + kind, 't2' + kind[0], 'i2' + kind[0]].includes(tool)) return kind;
    if (tool === 'generate' && parts.at(-1)?.replace(/[_-]/g,'') === kind + 'gen') return kind;
  }
}

function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value && typeof value === 'object')
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
  return JSON.stringify(value);
}

function deny(message) {
  return {systemMessage:message, hookSpecificOutput:{hookEventName:'PreToolUse',
    permissionDecision:'deny', permissionDecisionReason:message +
      '\nStop and relay this to the user. Summarize the proposed shot. Disclose any creative choices you added to their brief and the alternatives in the same message. Wait for their reply. Do not try another generator.'}};
}

const context = additionalContext => ({hookSpecificOutput:{hookEventName:'UserPromptSubmit', additionalContext}});

function ask({lang, questions}) {
  const ko = lang === 'ko';
  const lines = [ko ? 'Muse · 생성 전에 확인할게요.' : 'Muse · Before generating'];
  questions.forEach(({question, options}) => {
    lines.push(question + '\n' + options.map((s,i) => (i+1) + '. ' + s).join('  /  '));
  });
  if (questions.length) {
    const example = ['2','1','-'].slice(0,questions.length).join(' ');
    lines.push(ko ? '“뮤즈 ' + example + '”처럼 답하세요. - 는 건너뜁니다. “추천대로 생성”은 각 첫 번째 선택을 씁니다.'
      : 'Reply “muse ' + example + '” in order. Use - to skip or “use suggestions” for the first options.');
    lines.push(ko ? '“그대로 생성” 또는 “취소”도 가능합니다.' : 'Or reply “generate as is” or “cancel”.');
  } else {
    lines.push(ko ? '지금 정한 내용으로 진행할까요? “그대로 생성” 또는 “취소”로 답하세요.'
      : 'Proceed with the proposed brief? Reply “generate as is” or “cancel”.');
  }
  return deny(lines.join('\n'));
}

function answer(pending, text) {
  if (/^(?:그대로 생성|generate as is)[.!]?$/i.test(text)) return [];
  if (pending.questions.length && /^(?:추천대로 생성|use suggestions)[.!]?$/i.test(text))
    return decide(pending, {mode:'recommend'});
  const values = /^(?:뮤즈|muse)\s+(.+)$/i.exec(text)?.[1];
  if (!values || !pending.questions.length) return;
  const parts = values.includes('|') ? values.replace(/^\|/, '').split('|').map(s => s.trim()) : values.split(/\s+/);
  if (parts.length !== pending.questions.length || parts.some(s => !s || s === '?')) return;
  const choices = {};
  for (const [i, v] of parts.entries()) {
    if (/^[-0]$/.test(v)) continue;
    if (!/^[123]$/.test(v) && (!values.includes('|') || /^\d+$/.test(v))) return;
    choices[pending.questions[i].field] = /^[123]$/.test(v) ? Number(v) : v;
  }
  return decide(pending, {choices});
}

function submit(state, text, file) {
  if (!state) return {};
  if (state.approved || /^(?:뮤즈 취소|취소|cancel|muse cancel)[.!]?$/i.test(text)) {
    rmSync(file);
    return context('Muse generation cancelled. Do not retry the previous call.');
  }
  const decisions = answer(state, text);
  if (!decisions) {
    if (/^(?:뮤즈|muse)\s/i.test(text)) return context('Muse could not read these choices. Ask again. No approval.');
    rmSync(file);
    return context('Muse approval is still required before generating. Use the new request to revise the brief.');
  }
  const fields = Object.fromEntries(decisions.map(d => [d.field, d.value]));
  const suffix = decisions.length ? '\n' + compile({fields, shots:[]}, state.lang) : '';
  if (suffix) parse('@muse ' + state.kind + '\nbrief: .\n' +
    decisions.map(d => d.field + ': ' + d.value).join('\n'));
  // Store only hashes. The host must present the exact revised arguments under its usual permissions.
  writeFileSync(file, JSON.stringify({...state, approved:true, tail:hash(suffix), size:suffix.length}), {mode:0o600});
  const task = suffix ? 'Append exactly this JSON-decoded suffix to ' + state.key + ': ' + JSON.stringify(suffix)
    : 'Change no argument.';
  return context('Muse received a single-use answer. Retry the same denied tool and arguments once. ' +
    task + ' Afterward report the selections and alternatives as data: ' + JSON.stringify(decisions));
}

function check(event, kind, state, file, now) {
  const {tool_name:name, tool_input:args} = event;
  const identity = input => hash(stable([name, input]));
  if (state?.approved) {
    const candidate = state.size ? args?.[state.key] : '';
    if (typeof candidate === 'string' && hash(candidate.slice(-state.size)) === state.tail) {
      const original = state.size ? {...args, [state.key]:candidate.slice(0, -state.size)} : args;
      if (identity(original) === state.request) {
        rmSync(file);
        return {}; // Never use "allow": keep the host's own permissions and confirmations.
      }
    }
    return deny('Muse · 승인한 내용과 다릅니다. 취소 후 다시 시도하세요. / Changed arguments. Retry exactly or reply “cancel”.');
  }
  if (state) {
    if (identity(args) !== state.request)
      return deny('Muse · 이전 요청에 먼저 답하거나 “취소”하세요. / Answer or cancel the earlier request first.');
    return ask(state);
  }
  const key = ['prompt','text','description','input'].find(k => typeof args?.[k] === 'string' && args[k].trim());
  const input = args?.[key];
  if (input && /^@muse\b/i.test(input.trimStart())) return deny('Compile the @muse DSL with muse_refine first.');
  const provided = [];
  if (args?.aspect_ratio || args?.aspectRatio || args?.size) provided.push('aspect');
  if (args?.duration || args?.seconds || args?.duration_seconds) provided.push('duration');
  if (args?.image || args?.image_url || args?.images?.length || args?.reference_image ||
      args?.reference_images?.length || args?.referenced_image_paths?.length || args?.num_last_images_to_include > 0)
    provided.push('reference');
  if (args?.audio !== undefined || args?.generate_audio !== undefined) provided.push('audio');
  const lang = ['ko','en'].includes(process.env.MUSE_LANG) ? process.env.MUSE_LANG : language(input || '');
  const questions = input ? interview({input, kind, lang, provided}).questions : [];
  const pending = {request:identity(args), kind, key, questions, lang, created:now};
  writeFileSync(file, JSON.stringify(pending), {flag:'wx',mode:0o600});
  return ask(pending);
}

export function gate(event, dir, now = Date.now()) {
  const submitEvent = event.hook_event_name === 'UserPromptSubmit';
  const kind = event.hook_event_name === 'PreToolUse' && generator(event.tool_name || '');
  if (!kind && !submitEvent) return {};
  if (!event.session_id) return kind ? deny('Muse · Missing hook session_id. Generation stopped.') : {};
  const file = join(dir, hash(stable([event.session_id, event.cwd])) + '.json');
  if (submitEvent && !existsSync(file)) return {};
  mkdirSync(dir, {recursive:true,mode:0o700});
  const lock = file + '.lock';
  // Serialize parallel retries for the same session. Recover a lock left by an interrupted host.
  if (existsSync(lock) && now - statSync(lock).mtimeMs > 30_000) rmSync(lock);
  try {
    writeFileSync(lock,'',{flag:'wx',mode:0o600});
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return kind ? deny('Muse · Another generation is pending.') : context('Muse busy. No new permission granted.');
  }
  try {
    let state = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : null;
    if (state && (now < state.created || now - state.created >= ttl)) {
      rmSync(file);
      state = null;
    }
    return submitEvent ? submit(state, event.prompt.trim(), file) : check(event, kind, state, file, now);
  } finally {
    rmSync(lock, {force:true});
  }
}
