// Rendering only. Every value here comes from the arena's public snapshot
// (/api/state), so nothing in this file can reveal a sealed node.
//
// The stage at the top is drawn like a manga panel: four anime faces whose mood
// follows the game (calm, wary, shock, exiled), speed lines, sound-effect
// katakana, and a screen flash when the graph does something violent. The
// testimonies play one at a time, like a scene, instead of all firing at once.

const $ = (id) => document.getElementById(id);

const JP_NAMES = ['モングース7', 'ヴェスパー', 'キルン', 'オラクル9'];

// One mascot per seat, cut from the single sprite sheet /crew.png (2x2):
// the lynx, the moth-owl, the astronaut, the oracle. The stage and the crew
// cards use the same sheet, so a seat looks the same everywhere on the page.
const GLOW = ['#b8f45c', '#d9a0ff', '#ffb86b', '#58d6ff'];

const EPISODES = ['沈黙のループ', '証言の雨', '疑惑の交差点', '最後の投票'];
const MOOD_JP = { boot: '接続中', quiet: '静寂', talk: '審議中', shock: '追及', exile: '追放', end: '決着' };

// The sprite art never changes, so what each agent is going through is written
// next to its name as well, in the same words the face is drawn with.
const MOOD_LABEL = {
  calm: { jp: '平静', en: 'settled' },
  wary: { jp: '疑惑', en: 'watching' },
  shock: { jp: '追及', en: 'accused' },
  exiled: { jp: '追放', en: 'ejected' },
  fissure: { jp: '亀裂', en: 'the fissure' },
};
const SFX = { sabotage: 'ガシャッ', eject: 'ドンッ', round: 'ザッ', winCrew: 'キラーン', winFissure: 'ザワァ…' };

const stage = {
  seed: null,
  auditSeq: 0,
  round: 0,
  winner: null,
  last: null,
  backlog: [],
  now: null,
};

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

// --- the manga stage -------------------------------------------------------

// The mascot is the sprite; the mood is drawn around it (sweat, "!", spark, X,
// talk dots) so the art never changes, only what the character is going through.
function mascotMarkup(index) {
  const seat = ((Number(index) || 0) % 4 + 4) % 4;
  return (
    '<div class="mascot seat-' + seat + '" style="--glow:' + GLOW[seat] + '" role="img" aria-label="agent portrait">' +
    '<i class="m-img"></i>' +
    '<i class="m-sweat"></i>' +
    '<i class="m-bang">!</i>' +
    '<i class="m-spark"></i>' +
    '<i class="m-x">&#10005;</i>' +
    '<i class="m-talk"><s></s><s></s><s></s></i>' +
    '</div>'
  );
}

function actorMarkup(agent) {
  return (
    '<div class="actor" data-actor="' + agent.index + '">' +
    '<div class="bubble"><span class="bubble-text"></span></div>' +
    '<div class="portrait">' + mascotMarkup(agent.index) + '</div>' +
    '<div class="nametag"><b>' + esc(agent.name) + '</b><span class="jp">' + esc(JP_NAMES[agent.index] || '') + '</span>' +
    '<span class="mood-tag"></span></div>' +
    '<div class="meter"><i></i></div>' +
    '</div>'
  );
}

function fireFx(kind) {
  const layer = $('fx-layer');
  const sfx = $('stage-sfx');
  if (layer) {
    layer.className = 'fx-layer';
    void layer.offsetWidth;
    layer.classList.add('fx-' + kind);
    setTimeout(() => layer.classList.remove('fx-' + kind), 1000);
  }
  if (sfx) {
    sfx.textContent = SFX[kind] || '';
    sfx.className = 'stage-sfx show';
    setTimeout(() => {
      sfx.className = 'stage-sfx';
    }, 1100);
  }
  if (kind !== 'round') {
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 420);
  }
}

// The scene plays one testimony at a time, like a cut in an episode.
function advanceStage() {
  if (!stage.last) return;
  if (!stage.now && stage.backlog.length) {
    const index = stage.backlog.shift();
    const agent = (stage.last.agents || [])[index];
    if (agent && agent.alive && agent.claim) {
      stage.now = { index, text: String(agent.claim).slice(0, 104), startedAt: Date.now() };
    }
  } else if (stage.now && Date.now() - stage.now.startedAt > 2900) {
    stage.now = null;
  }
  paintStage();
}

function paintStage() {
  const state = stage.last;
  const cast = $('stage-cast');
  if (!state || !cast) return;
  const agents = state.agents || [];
  const now = stage.now;
  const accusation = state.accusation || null;
  const revealAll = state.status === 'over';

  agents.forEach((agent) => {
    const el = cast.querySelector('[data-actor="' + agent.index + '"]');
    if (!el) return;

    let mood = 'calm';
    if (!agent.alive) mood = 'exiled';
    else if (revealAll && agent.role === 'fissure') mood = 'fissure';
    else if (accusation && accusation.accusedId === agent.id) mood = 'shock';
    else if ((agent.suspicion || 0) >= 1.2) mood = 'wary';

    const speaking = !!now && now.index === agent.index && agent.alive;
    const next = 'actor mood-' + mood + (speaking ? ' is-speaking is-talking' : '') + (agent.alive ? '' : ' is-exiled');
    if (el.className !== next) el.className = next;

    const moodTag = el.querySelector('.mood-tag');
    if (moodTag) {
      const label = MOOD_LABEL[mood] || MOOD_LABEL.calm;
      const text = label.jp + ' ' + label.en;
      if (moodTag.textContent !== text) moodTag.textContent = text;
    }

    const meter = el.querySelector('.meter i');
    if (meter) {
      const width = Math.min(100, Math.round(((agent.suspicion || 0) / 3) * 100)) + '%';
      if (meter.style.width !== width) meter.style.width = width;
    }

    const text = el.querySelector('.bubble-text');
    if (text) {
      if (speaking) {
        const elapsed = Date.now() - now.startedAt;
        const chars = Math.max(2, Math.min(now.text.length, Math.floor(elapsed / 24)));
        const target = now.text.slice(0, chars);
        if (text.textContent !== target) text.textContent = target;
      } else if (text.textContent) {
        text.textContent = '';
      }
    }
  });

  const mood = $('stage-mood');
  if (mood) {
    let label = MOOD_JP.quiet;
    if (!state.ready) label = MOOD_JP.boot;
    else if (state.status === 'over') label = MOOD_JP.end;
    else if (state.status === 'running') label = accusation ? MOOD_JP.shock : MOOD_JP.talk;
    if (mood.textContent !== label) mood.textContent = label;
  }

  const caption = $('stage-caption');
  if (caption) {
    const round = Math.max(1, Math.min(state.round || 1, EPISODES.length));
    const waiting = (state.waiting || []).length;
    const line = '第' + round + '話 · ' + EPISODES[round - 1] + (waiting ? ' · 待機中' : '');
    if (caption.textContent !== line) caption.textContent = line;
  }
}

// The stage reads the snapshot; its diff decides what it plays next.
function renderStage(state) {
  const cast = $('stage-cast');
  if (!cast) return;
  const agents = state.agents || [];
  stage.last = state;

  if (stage.seed !== state.seedStr) {
    stage.seed = state.seedStr;
    stage.auditSeq = 0;
    stage.round = state.round || 0;
    stage.winner = null;
    stage.backlog = [];
    stage.now = null;
    cast.innerHTML = agents.map(actorMarkup).join('');
  }

  const audit = state.audit || [];
  const seq = Number(state.auditSeq) || audit.length;
  if (seq > stage.auditSeq && stage.auditSeq > 0) {
    const fresh = audit.slice(-Math.min(audit.length, seq - stage.auditSeq));
    fresh.forEach((entry) => {
      const match = /^claim_say_(\d)$/.exec(entry.node);
      if (!match || (entry.round || 0) !== state.round) return;
      stage.backlog.push(Number(match[1]));
    });
    if (stage.backlog.length > 8) stage.backlog = stage.backlog.slice(-8);
    if (fresh.some((entry) => entry.node === 'ver_tally' && /ejected/.test(entry.summary || ''))) {
      fireFx('eject');
    } else if (fresh.some((entry) => entry.node === 'claim_apply' && /tamper in/.test(entry.summary || ''))) {
      fireFx('sabotage');
    }
  }
  stage.auditSeq = seq;

  if (state.winner && state.winner !== stage.winner) {
    fireFx(state.winner === 'crew' ? 'winCrew' : 'winFissure');
  }
  stage.winner = state.winner;

  if ((state.round || 0) !== stage.round) {
    if (stage.round > 0) fireFx('round');
    stage.round = state.round || 0;
    stage.now = null;
    stage.backlog = [];
  }

  if (state.status !== 'running') {
    stage.now = null;
    stage.backlog = [];
  }

  paintStage();
}

if (typeof setInterval === 'function') {
  setInterval(advanceStage, 260);
}

// --- panels ----------------------------------------------------------------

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
        '<div class="crew-top"><span class="face seat-' + (((Number(agent.index) || 0) % 4 + 4) % 4) + '"><i></i></span>' +
        '<b>' + esc(agent.name) + '</b>' +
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
  renderStage(state);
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
