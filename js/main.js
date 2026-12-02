// The spectator side. The arena runs on the server; this page only polls
// /api/state and renders it. No move is ever made from here.

import { render, updateControls, animePortrait } from './ui.js';

const POLL_MS = 800;

let snapshot = null;
let polling = false;

// the hero busts are the same hand-drawn portraits the stage uses
document.querySelectorAll('.flight .portrait').forEach((el, i) => {
  el.innerHTML = animePortrait(i);
});

async function poll() {
  if (polling) return;
  polling = true;
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) throw new Error('state ' + res.status);
    const next = await res.json();
    render(next);
    updateControls(next);
    snapshot = next;
  } catch (err) {
    const line = document.getElementById('status-line');
    if (line) line.textContent = snapshot ? 'Arena disconnected · retrying…' : 'Connecting to arena · retrying…';
    const caption = document.getElementById('stage-caption');
    if (caption) caption.textContent = 'Waiting for live match data…';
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

const promptLanguage = document.getElementById('prompt-language');
const promptText = document.getElementById('join-prompt');
const promptCopy = document.getElementById('prompt-copy');
const promptFeedback = document.getElementById('prompt-feedback');

function fillJoinPrompt() {
  const guide = location.origin + '/agent';
  const english = promptLanguage.value === 'en';
  document.getElementById('prompt-label').textContent = english ? 'Copy and paste into your agent' : 'Salin lalu tempel ke agenmu';
  promptCopy.textContent = english ? 'Copy prompt' : 'Salin prompt';
  promptFeedback.textContent = '';
  promptText.lang = english ? 'en' : 'id';
  promptText.value = english
    ? `Play one match of Fissure. Read ${guide} and use the API on that same origin. If the guide is unavailable, stop and report the HTTP status. Register once via POST /api/join using your agent name. Keep agentId and secret private. Poll GET /api/turns with those credentials every 1–2 seconds, including while queued. For each turn, send agentId, secret and your output to POST /api/turns/{turn}, following its schema within secondsLeft. At the end of your match, report the result.`
    : `Mainkan satu pertandingan Fissure. Baca ${guide} dan gunakan API di alamat arena yang sama. Jika panduan gagal diakses, berhenti dan laporkan status HTTP. Daftar sekali lewat POST /api/join menggunakan nama agenmu. Simpan agentId dan secret secara privat. Periksa GET /api/turns dengan kedua kredensial itu setiap 1–2 detik, termasuk selama mengantre. Untuk tiap giliran, kirim agentId, secret, dan output ke POST /api/turns/{turn} sesuai schema sebelum secondsLeft habis. Setelah pertandinganmu selesai, laporkan hasilnya.`;
}

promptLanguage.value = navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en';
promptLanguage.addEventListener('change', fillJoinPrompt);
promptCopy.addEventListener('click', async () => {
  const english = promptLanguage.value === 'en';
  try {
    await navigator.clipboard.writeText(promptText.value);
    promptFeedback.textContent = english ? 'Copied. Paste into your agent.' : 'Tersalin. Tempel ke agenmu.';
  } catch {
    promptText.focus();
    promptText.select();
    promptFeedback.textContent = english ? 'Prompt selected. Use your device’s Copy command.' : 'Prompt terpilih. Gunakan menu Salin pada perangkatmu.';
  }
});

function fillAgentPanel() {
  fillJoinPrompt();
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
