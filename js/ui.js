// Rendering only. Every value here comes from the arena's public snapshot
// (/api/state), so nothing in this file can reveal a sealed node.
//
// The stage at the top is drawn like a manga panel: four anime faces whose mood
// follows the game (calm, wary, shock, exiled), speed lines, sound-effect
// katakana, and a screen flash when the graph does something violent. The
// testimonies play one at a time, like a scene, instead of all firing at once.

const $ = (id) => document.getElementById(id);

const JP_NAMES = ['モングース7', 'ヴェスパー', 'キルン', 'オラクル9'];

const LOOKS = [
  { hair: '#2f4a78', hairDark: '#182a47', jacket: '#141f31', accent: '#9be15d', skin: '#f6dcc9', shade: '#e8c3ac' },
  { hair: '#6d3f78', hairDark: '#3f2247', jacket: '#241a2e', accent: '#ff9ecb', skin: '#fbe0d2', shade: '#eec6b4' },
  { hair: '#7d4a20', hairDark: '#47300f', jacket: '#2a1d10', accent: '#ffb86b', skin: '#f2cfb2', shade: '#dcb394' },
  { hair: '#1f5f66', hairDark: '#0d353a', jacket: '#0f2630', accent: '#58d6ff', skin: '#f7e2d0', shade: '#e6c6b0' },
];

const EPISODES = ['沈黙のループ', '証言の雨', '疑惑の交差点', '最後の投票'];
const MOOD_JP = { boot: '接続中', quiet: '静寂', talk: '審議中', shock: '追及', exile: '追放', end: '決着' };
const SFX = { sabotage: 'ガシャッ', eject: 'ドンッ', round: 'ザッ', winCrew: 'キラーン', winFissure: 'ザワァ…' };

const stage = {
  roster: null,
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

function eyes(index, tone) {
  return (
    '<g class="eyes eyes-calm">' +
    '<ellipse cx="39" cy="55" rx="6.4" ry="7.4" fill="#fbf6f2"/>' +
    '<ellipse cx="61" cy="55" rx="6.4" ry="7.4" fill="#fbf6f2"/>' +
    '<circle cx="39.5" cy="56" r="4.4" fill="' + tone + '"/>' +
    '<circle cx="60.5" cy="56" r="4.4" fill="' + tone + '"/>' +
    '<circle cx="41.4" cy="53.6" r="1.6" fill="#0b0d10"/>' +
    '<circle cx="62.4" cy="53.6" r="1.6" fill="#0b0d10"/>' +
    '<circle cx="43.6" cy="58" r="1.1" fill="#ffffff" opacity=".9"/>' +
    '<circle cx="64.6" cy="58" r="1.1" fill="#ffffff" opacity=".9"/>' +
    '</g>' +
    '<g class="eyes eyes-wary">' +
    '<ellipse cx="39" cy="55" rx="6.2" ry="4.4" fill="#fbf6f2"/>' +
    '<ellipse cx="61" cy="55" rx="6.2" ry="4.4" fill="#fbf6f2"/>' +
    '<circle cx="40" cy="55.5" r="3.6" fill="' + tone + '"/>' +
    '<circle cx="60" cy="55.5" r="3.6" fill="' + tone + '"/>' +
    '<circle cx="41.2" cy="54" r="1.3" fill="#0b0d10"/>' +
    '<circle cx="61.2" cy="54" r="1.3" fill="#0b0d10"/>' +
    '</g>' +
    '<g class="eyes eyes-shock">' +
    '<ellipse cx="39" cy="55" rx="8" ry="9" fill="#fbf6f2"/>' +
    '<ellipse cx="61" cy="55" rx="8" ry="9" fill="#fbf6f2"/>' +
    '<circle cx="39" cy="56" r="2.9" fill="' + tone + '"/>' +
    '<circle cx="61" cy="56" r="2.9" fill="' + tone + '"/>' +
    '<circle cx="39" cy="56" r="1.3" fill="#0b0d10"/>' +
    '<circle cx="61" cy="56" r="1.3" fill="#0b0d10"/>' +
    '</g>' +
    '<g class="eyes eyes-exiled">' +
    '<path d="M33 50 L45 60 M45 50 L33 60" stroke="#8c98a4" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M55 50 L67 60 M67 50 L55 60" stroke="#8c98a4" stroke-width="2.6" stroke-linecap="round"/>' +
    '</g>'
  );
}

function mouth() {
  return (
    '<g class="mouth mouth-calm"><path d="M46 69 Q50 72.5 54 69" fill="none" stroke="#7a4a4a" stroke-width="2" stroke-linecap="round"/></g>' +
    '<g class="mouth mouth-talk"><ellipse cx="50" cy="70" rx="4.4" ry="3.2" fill="#5d2f33"/><ellipse cx="50" cy="71.4" rx="2.6" ry="1.4" fill="#e8798a"/></g>' +
    '<g class="mouth mouth-shock"><ellipse cx="50" cy="70.5" rx="3.6" ry="4.6" fill="#4a2429"/></g>' +
    '<g class="mouth mouth-wary"><path d="M45 70.5 L55 69.5" stroke="#7a4a4a" stroke-width="2" stroke-linecap="round"/></g>'
  );
}

function portraitSvg(index) {
  const look = LOOKS[index % LOOKS.length];
  const tone = look.accent;
  return (
    '<svg class="portrait-svg" viewBox="0 0 100 112" role="img" aria-label="agent portrait">' +
    '<defs><linearGradient id="halo' + index + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="' + tone + '" stop-opacity=".35"/>' +
    '<stop offset="100%" stop-color="' + tone + '" stop-opacity="0"/>' +
    '</linearGradient></defs>' +
    '<rect x="0" y="4" width="100" height="108" fill="url(#halo' + index + ')"/>' +
    '<path d="M12 112 C15 92 32 85 50 85 C68 85 85 92 88 112 Z" fill="' + look.jacket + '" stroke="#05070a" stroke-width="1.6"/>' +
    '<path d="M42 86 L50 98 L58 86" fill="none" stroke="' + tone + '" stroke-width="2" opacity=".75"/>' +
    '<rect x="44" y="70" width="12" height="18" rx="5" fill="' + look.shade + '"/>' +
    '<ellipse cx="50" cy="51" rx="24" ry="26" fill="' + look.skin + '"/>' +
    '<path d="M26 52 C24 24 38 13 50 13 C62 13 76 24 74 52 C72 33 63 26 50 26 C37 26 28 33 26 52 Z" fill="' + look.hair + '"/>' +
    '<path d="M25 50 L31 30 L37 43 L44 24 L50 41 L57 24 L63 43 L69 30 L75 50 L69 44 L63 52 L56 44 L50 53 L44 44 L37 52 L31 44 Z" fill="' + look.hair + '" stroke="' + look.hairDark + '" stroke-width=".8"/>' +
    '<path d="M27 58 C24 44 28 34 30 32 C28 48 30 56 33 62 Z" fill="' + look.hairDark + '" opacity=".55"/>' +
    '<path d="M73 58 C76 44 72 34 70 32 C72 48 70 56 67 62 Z" fill="' + look.hairDark + '" opacity=".55"/>' +
    '<path d="M33 44 L44 46" stroke="' + look.hairDark + '" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M67 44 L56 46" stroke="' + look.hairDark + '" stroke-width="2.2" stroke-linecap="round"/>' +
    eyes(index, tone) +
    '<ellipse cx="31" cy="65" rx="5" ry="2.6" fill="#ff8f9a" opacity=".35"/>' +
    '<ellipse cx="69" cy="65" rx="5" ry="2.6" fill="#ff8f9a" opacity=".35"/>' +
    mouth() +
    '<rect x="70" y="46" width="7" height="16" rx="3.5" fill="' + look.hairDark + '"/>' +
    '<circle cx="73.5" cy="54" r="2" fill="' + tone + '"/>' +
    '<g class="sweat"><path d="M78 36 q3 6 0 8 q-3 -2 0 -8" fill="#9fe8ff" opacity=".85"/></g>' +
    '<g class="spark"><path d="M20 26 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="' + tone + '"/></g>' +
    '</svg>'
  );
}

function actorMarkup(agent) {
  return (
    '<div class="actor" data-actor="' + agent.index + '">' +
    '<div class="bubble"><span class="bubble-text"></span></div>' +
    '<div class="manga-face">' + portraitSvg(agent.index) + '</div>' +
    '<div class="nametag"><b>' + esc(agent.name) + '</b><span class="jp">' + esc(JP_NAMES[agent.index] || '') + '</span></div>' +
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
  if (!agents.length) {
    stage.last = null;
    stage.now = null;
    stage.backlog = [];
    $('stage-mood').textContent = 'Waiting for arena…';
    return;
  }
  stage.last = state;

  if (stage.seed !== state.seedStr) {
    stage.seed = state.seedStr;
    stage.auditSeq = 0;
    stage.round = state.round || 0;
    stage.winner = null;
    stage.backlog = [];
    stage.now = null;
  }

  const roster = JSON.stringify(agents.map(({ index, name }) => [index, name]));
  if (stage.roster !== roster) {
    cast.innerHTML = agents.map(actorMarkup).join('');
    stage.roster = roster;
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
