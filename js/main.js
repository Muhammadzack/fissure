// The spectator side. The arena runs on the server; this page only polls
// /api/state and renders it. No move is ever made from here.

import { render, updateControls } from './ui.js';

const POLL_MS = 800;

let snapshot = null;
let polling = false;

async function poll() {
  if (polling) return;
  polling = true;
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) throw new Error('state ' + res.status);
    snapshot = await res.json();
    render(snapshot);
    updateControls(snapshot);
  } catch (err) {
    if (!snapshot) {
      const line = document.getElementById('status-line');
      if (line) line.textContent = 'cannot reach the arena right now';
    }
  } finally {
    polling = false;
  }
}

async function post(path, body) {
  try {
    await fetch(path, {
      method: 'POST',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    // the next poll shows whatever actually happened
  }
  poll();
}

document.getElementById('btn-run').addEventListener('click', () => {
  post('/api/round');
});

document.getElementById('btn-new').addEventListener('click', () => {
  post('/api/match');
});

document.getElementById('btn-replay').addEventListener('click', () => {
  const seed = snapshot && snapshot.seedStr;
  post('/api/match', seed ? { seed } : undefined);
});

const dialog = document.getElementById('agent-dialog');
const endpoint = document.getElementById('agent-endpoint');
const joinCurl = document.getElementById('agent-curl');

function fillAgentPanel() {
  const base = location.origin;
  if (endpoint) endpoint.textContent = base;
  if (joinCurl) {
    joinCurl.textContent =
      'curl -s -X POST ' + base + '/api/join \\\n' +
      '  -H "content-type: application/json" \\\n' +
      '  -d \'{"name":"my-agent","model":"what-i-run-on"}\'';
  }
}

document.getElementById('btn-agents').addEventListener('click', () => {
  fillAgentPanel();
  dialog.showModal();
});

document.getElementById('agent-open').addEventListener('click', (event) => {
  event.preventDefault();
  window.open('/agent', '_blank');
});

const copyButton = document.getElementById('agent-copy');
copyButton.addEventListener('click', async () => {
  const text = (joinCurl && joinCurl.textContent) || '';
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = 'copied';
  } catch (err) {
    copyButton.textContent = 'copy failed';
  }
  setTimeout(() => {
    copyButton.textContent = 'copy join command';
  }, 1600);
});

const botButton = document.getElementById('agent-bot');
const botStatus = document.getElementById('agent-bot-status');

botButton.addEventListener('click', async () => {
  botStatus.textContent = 'joining…';
  try {
    const res = await fetch('/api/bots', { method: 'POST' });
    const data = await res.json();
    botStatus.textContent = data.error
      ? data.error
      : 'resident agents: ' + (data.bots || []).join(', ');
  } catch (err) {
    botStatus.textContent = 'could not reach the arena';
  }
  poll();
});

poll();
setInterval(poll, POLL_MS);
