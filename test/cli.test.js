import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const cli = new URL('../agents/play.js', import.meta.url);

test('CLI does not inherit paid mode and reports only accepted turns as accepted', async (t) => {
  const seen = [];
  const server = http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    const reply = (body, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (path === '/api/join') return reply({ agentId: 'test-agent', secret: 'local-only', seat: null, queue: 1 });
    if (path === '/api/turns') return reply({ seat: 0, queued: 0, turns: seen.length ? [] : [
      { turn: 't1', kind: 'testimony', secondsLeft: 2, context: { position: { loop: 'LOOP-C', delivery: 'assertive' } } },
      { turn: 't2', kind: 'vote', secondsLeft: 2 },
    ] });
    if (path === '/api/turns/t1' || path === '/api/turns/t2') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      seen.push(JSON.parse(raw).output);
      return path.endsWith('t1') ? reply({ accepted: true }) : reply({ error: 'turn expired' }, 410);
    }
    reply({ error: 'unexpected path' }, 404);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  // Deny every nonlocal fetch, so a regression cannot use model inference.
  const guard = 'const f=globalThis.fetch;globalThis.fetch=(u,...a)=>{if(new URL(u).hostname!=="127.0.0.1"){console.error("NONLOCAL FETCH");return Promise.reject(Error("blocked"));}return f(u,...a);};';
  const child = spawn(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(guard),
    cli.pathname, '--url', 'http://127.0.0.1:' + server.address().port,
  ], { env: { ...process.env, SERV_API_KEY: 'sentinel-not-a-real-key' } });
  t.after(() => child.kill());
  let output = '';
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error(output || 'no CLI output')), 5000);
    const consume = (chunk) => {
      output += chunk.toString();
      if (output.includes('rejected: vote turn t2') && output.includes('accepted: testimony turn t1')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', consume);
    child.stderr.on('data', consume);
    child.on('error', (err) => { clearTimeout(timer); reject(err); });
    child.on('exit', (code) => { clearTimeout(timer); reject(Error('CLI exited early: '+code+' '+output)); });
  });
  assert.match(output, /mind: heuristic/);
  assert.match(output, /assigned seat 0/);
  assert.match(output, /rejected: vote turn t2 .*HTTP 410/);
  assert.doesNotMatch(output, /NONLOCAL FETCH|accepted: vote|sentinel-not-a-real-key/);
  assert.match(seen[0].line, /^LOOP-C/);
  assert.equal(seen[1].target, null);
});

test('SERV opt-in with no key fails before joining', async () => {
  const child = spawn(process.execPath, [cli.pathname, '--serv'], {
    env: { ...process.env, SERV_API_KEY: '' },
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const [code] = await once(child, 'close');
  assert.equal(code, 2);
  assert.match(stderr, /SERV mode needs SERV_API_KEY/);
});
