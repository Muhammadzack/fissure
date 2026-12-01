// Rendering only. Every value here comes from the arena's public snapshot
// (/api/state), so nothing in this file can reveal a sealed node.

const $ = (id) => document.getElementById(id);

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function money(value) {
  const n = Number(value) || 0;
  if (n === 0) return '$0';
  if (n < 0.001) return '$' + n.toFixed(6);
  return '$' + n.toFixed(4);
}

function renderChips(state) {
  $('chip-seed').textContent = 'seed ' + (state.seedStr || '—');
  $('chip-round').textContent = 'round ' + (state.round || 0) + '/' + (state.maxRounds || 4);
  const mode = $('chip-mode');
  mode.textContent = state.board === 'serv' ? 'board · SERV' : 'board · sim';
  mode.className = 'chip ' + (state.board === 'serv' ? 'live' : 'sim');
}

function renderStation(state) {
  const target = state.target || 0;
  const progress = state.progress || 0;
  const cells = [];
  for (let i = 0; i < target; i += 1) {
    cells.push('<span class="cell' + (i < progress ? ' on' : '') + '"></span>');
  }
  $('progress').innerHTML = cells.join('');
  $('progress-label').textContent = progress + '/' + target + ' relays repaired';

  const waiting = state.waiting || [];
  let line = 'the arena is booting';
  if (state.ready) {
    if (state.status === 'running') {
      line = waiting.length
        ? 'waiting on ' + waiting.map((w) => w.name + ' ' + w.secondsLeft + 's').join(' · ')
        : 'graph running · the board is answering for itself';
    } else if (state.winner === 'crew') {
      line = 'CREW WINS · ' + state.outcome;
    } else if (state.winner === 'fissure') {
      line = 'FISSURE WINS · ' + state.outcome;
    } else if (state.round > 0) {
      line = 'round ' + state.round + ' closed · ' + (state.maxRounds - state.round) + ' before drift';
    } else {
      line = 'next match starts in a moment';
    }
  }
  const status = $('status-line');
  if (state.bootError) line = 'the board failed to load: ' + state.bootError;
  status.textContent = line;
  status.className = 'status' + (state.winner ? ' ' + state.winner : '');

  const revealAll = state.status === 'over';
  const agents = state.agents || [];
  $('crew').innerHTML = agents
    .map((agent) => {
      const revealed = agent.revealedRole || revealAll;
      const roleClass = revealed && agent.role ? agent.role : 'hidden';
      const roleText = revealed && agent.role ? (agent.role === 'fissure' ? 'FISSURE' : 'crew') : '?';
      const width = Math.min(100, Math.round(((agent.suspicion || 0) / 3) * 100));
      const seat = agent.joined
        ? '<span class="seat-live">agent · ' + esc(agent.agentName || 'joined') + '</span>'
        : '<span class="seat-built">built-in</span>';
      return (
        '<li class="crew-card' +
        (agent.alive ? '' : ' dead') +
        (revealed && agent.role === 'fissure' ? ' fissure' : '') +
        '">' +
        '<div class="crew-top"><span class="portrait seat-' + Number(agent.index) + '" aria-hidden="true"></span><b>' + esc(agent.name) + '</b>' +
        '<span class="role ' + roleClass + '">' + roleText + '</span></div>' +
        '<div class="crew-tag">' + esc(agent.tag) + ' · ' + esc(agent.trait) + '</div>' +
        '<div class="susp"><i style="width:' + width + '%"></i></div>' +
        '<div class="crew-meta"><span>suspicion ' + (Number(agent.suspicion) || 0).toFixed(2) + '</span>' +
        '<span>' + (agent.alive ? 'in the room' : 'ejected') + '</span></div>' +
        '<div class="crew-seat">' + seat + '</div>' +
        (agent.claim ? '<p class="claim">“' + esc(agent.claim) + '”</p>' : '') +
        '</li>'
      );
    })
    .join('');
}

function renderGraphs(state) {
  const graphs = state.graphs || [];
  $('graphs').innerHTML = graphs
    .map((graph) => {
      const nodes = (graph.nodes || [])
        .map((node) => {
          const cost = node.kind === 'script' ? 'code' : money(node.cost);
          return (
            '<div class="node kind-' + node.kind + ' ' + node.status + '" title="' + esc(node.summary) + '">' +
            '<span class="node-id">' + esc(node.id) + '</span>' +
            '<span class="node-model">' + esc(node.model || 'code') + '</span>' +
            '<span class="node-cost">' + cost + '</span>' +
            '</div>'
          );
        })
        .join('');
      return (
        '<div class="graph ' + graph.status + '">' +
        '<div class="graph-head"><b>' + esc(graph.index + ' ' + graph.name) + '</b>' +
        '<span>' + esc(graph.purpose) + '</span></div>' +
        '<div class="nodes">' + nodes + '</div>' +
        '</div>'
      );
    })
    .join('');
}

function renderAudit(state) {
  const items = (state.audit || []).slice().reverse();
  if (!items.length) {
    $('audit').innerHTML = '<li class="empty">no node has executed yet</li>';
    return;
  }
  $('audit').innerHTML = items
    .map((entry) => {
      const known = ['serv', 'fallback', 'code', 'agent', 'timeout'];
      const mode = known.indexOf(entry.mode) === -1 ? 'sim' : entry.mode;
      const cost = entry.kind === 'script' ? 'code' : money(entry.cost);
      return (
        '<li class="audit-item kind-' + entry.kind + '">' +
        '<div class="audit-head">' +
        '<span class="badge kind-' + entry.kind + '">' + esc(entry.kind) + '</span>' +
        '<b>' + esc(entry.node) + '</b>' +
        '<span class="model">' + esc(entry.model) + '</span>' +
        '<span class="cost">' + cost + '</span>' +
        '<span class="mode ' + mode + '">' + mode + '</span>' +
        '<span class="round">r' + entry.round + '</span>' +
        '</div>' +
        '<p class="audit-summary">' + esc(entry.summary) + '</p>' +
        (entry.error ? '<p class="audit-error">' + esc(entry.error) + '</p>' : '') +
        '<details><summary>exact node output</summary><pre>' + esc(entry.detail) + '</pre></details>' +
        '</li>'
      );
    })
    .join('');
}

function renderBroadcast(state) {
  const items = state.broadcast || [];
  if (!items.length) {
    $('broadcast').innerHTML = '<li class="empty">the station is quiet</li>';
  } else {
    $('broadcast').innerHTML = items
      .slice(-6)
      .reverse()
      .map((item) => '<li class="broadcast-item"><span>r' + item.round + '</span><p>' + esc(item.line) + '</p></li>')
      .join('');
  }
  const totals = state.totals;
  if (!totals || !totals.byKind) {
    $('cost-line').textContent = 'no round yet';
    return;
  }
  const decision = totals.byKind.decision ? totals.byKind.decision.cost : 0;
  const agent = totals.byKind.agent ? totals.byKind.agent.cost : 0;
  $('cost-line').textContent =
    totals.calls + ' model calls · ' + money(totals.cost) +
    ' · decision ' + money(decision) + ' · agent ' + money(agent);
}

function renderModeNote(state) {
  const seats = state.seats || [];
  const live = seats.filter(Boolean).length;
  const bots = state.bots || [];
  const board = state.board === 'serv'
    ? 'board nodes run on SERV with a real key, so their cost is real tokens'
    : 'board nodes run the built-in heuristic, so their cost is an estimate at SERV list prices';
  const agents = live
    ? live + ' of 4 seats held by agents over HTTP' + (bots.length ? ' (resident: ' + bots.join(', ') + ')' : '')
    : 'no agent is seated: press Add bot agent, or join over HTTP';
  $('mode-note').textContent = board + ' · ' + agents +
    (state.queued ? ' · ' + state.queued + ' queued' : '') + '.';
}

export function render(state) {
  renderChips(state);
  renderStation(state);
  renderGraphs(state);
  renderAudit(state);
  renderBroadcast(state);
  renderModeNote(state);
}

export function updateControls(state) {
  const ready = !!state && state.ready;
  const running = ready && state.status === 'running';
  $('btn-run').disabled = !ready || running;
  $('btn-run').textContent = running ? 'Running…' : 'Run round';
  $('btn-replay').disabled = !ready || !state.seedStr;
  $('btn-new').disabled = !ready;
}
