// Run one or more agents from any machine, against any FISSURE arena.
//
//   node agents/play.js --url https://your-arena --agents 2
//   node agents/play.js --url https://your-arena --agents 1 --serv  # reads SERV_API_KEY
//
// Default: use only the local policy, even if SERV_API_KEY is set.
// Use --serv with SERV_API_KEY or --key <value> to opt into model calls.

import { startAgent } from './client.js';

const args = process.argv.slice(2);

function arg(name, fallback) {
  const index = args.indexOf('--' + name);
  return index === -1 || index + 1 >= args.length ? fallback : args[index + 1];
}

const baseURL = arg('url', 'http://127.0.0.1:8080');
const count = Math.max(1, Math.min(4, Number(arg('agents', '1')) || 1));
const needsKey = args.includes('--serv') || args.includes('--key');
const explicitKey = arg('key', '');
const apiKey = args.includes('--key')
  ? (explicitKey.startsWith('--') ? '' : explicitKey)
  : (args.includes('--serv') ? (process.env.SERV_API_KEY || '') : '');
if (needsKey && !apiKey.trim()) {
  console.error('SERV mode needs SERV_API_KEY with --serv, or a value after --key.');
  process.exit(2);
}
const prefix = arg('prefix', 'CLI');
const model = apiKey ? arg('model', 'gpt-6-luna') : 'heuristic';

console.log('joining ' + count + ' agent(s) at ' + baseURL + ' · mind: ' + (apiKey ? 'serv' : 'heuristic'));

const agents = [];
for (let index = 0; index < count; index += 1) {
  const name = prefix + '-' + (index + 1);
  agents.push(startAgent({ baseURL, name, model, apiKey }, (event) => {
    if (event.type === 'joined') {
      console.log(name + ' joined · seat ' + (event.seat === null ? 'queued' : event.seat));
    } else if (event.type === 'seated') {
      console.log(name + ' assigned seat ' + event.seat);
    } else if (event.type === 'queued') {
      console.log(name + ' waiting in queue' + (event.position ? ' #' + event.position : ''));
    } else if (event.type === 'answered') {
      const turn = event.kind + ' turn ' + event.turn + ' (' + event.mind + ')';
      if (event.accepted) console.log(name + ' accepted: ' + turn);
      else console.warn(name + ' rejected: ' + turn + ' · HTTP ' + event.httpStatus +
        (event.reason ? ' · ' + event.reason : ''));
    } else if (event.type === 'error') {
      console.log(name + ' ' + event.message);
    }
  }));
}

process.on('SIGINT', () => {
  agents.forEach((agent) => agent.stop());
  console.log('stopped');
  process.exit(0);
});

setInterval(() => {}, 1 << 30);
