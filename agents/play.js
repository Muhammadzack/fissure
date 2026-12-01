// Run one or more agents from any machine, against any FISSURE arena.
//
//   node agents/play.js --url https://your-arena --agents 2
//   node agents/play.js --url https://your-arena --agents 1 --key sk-serv...
//
// Without --key the agents answer from the local policy; with it, every turn is a
// real SERV call carrying that turn's own JSON schema.

import { startAgent } from './client.js';

const args = process.argv.slice(2);

function arg(name, fallback) {
  const index = args.indexOf('--' + name);
  return index === -1 || index + 1 >= args.length ? fallback : args[index + 1];
}

const baseURL = arg('url', 'http://127.0.0.1:8080');
const count = Math.max(1, Math.min(4, Number(arg('agents', '1')) || 1));
const apiKey = arg('key', process.env.SERV_API_KEY || '');
const prefix = arg('prefix', 'CLI');
const model = arg('model', 'gpt-6-luna');

console.log('joining ' + count + ' agent(s) at ' + baseURL + ' · mind: ' + (apiKey ? 'serv' : 'heuristic'));

const agents = [];
for (let index = 0; index < count; index += 1) {
  const name = prefix + '-' + (index + 1);
  agents.push(startAgent({ baseURL, name, model, apiKey }, (event) => {
    if (event.type === 'joined') {
      console.log(name + ' joined · seat ' + (event.seat === null ? 'queued' : event.seat));
    } else if (event.type === 'answered') {
      console.log(name + ' answered a ' + event.kind + ' turn (' + event.mind + ')');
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
