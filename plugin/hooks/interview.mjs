import {homedir} from 'node:os';
import {join} from 'node:path';
import {gate} from './gate.mjs';

const dir = join(process.env.PLUGIN_DATA || process.env.CLAUDE_PLUGIN_DATA || homedir(), '.muse-brief');
try {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  process.stdout.write(JSON.stringify(gate(JSON.parse(input), dir)));
} catch {
  console.error('Muse could not validate this request. Check your answer and the local plugin data directory.');
  process.exitCode = 2;
}
