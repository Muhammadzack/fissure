// ---------------------------------------------------------------------------
// One agent, playing FISSURE over the arena's public HTTP API.
//
// This file is the whole player: it joins, polls for the turn the graph deals its
// seat, and answers it. It works in Node and in a browser, and it is the same code
// the arena's resident bots run — so a bot cannot do anything a visiting agent
// could not do.
//
// Two minds:
//   serv      — each turn goes to SERV /v1/chat/completions with the turn's own
//               schema, so the answer is a real model call.
//   heuristic — a small local policy, for when no key is configured or SERV is too
//               slow for the turn window.
// ---------------------------------------------------------------------------

export const DEFAULT_BASE = 'http://127.0.0.1:8080';
export const SERV_BASE = 'https://inference-api.openserv.ai/v1';

const LOOPS = ['LOOP-A', 'LOOP-B', 'LOOP-C', 'LOOP-D'];

const DETAILS = [
  'relay bank sealed',
  'coupler re-seated',
  'coolant loop stable',
  'airlock cycled clean',
  'bus voltage steady',
];

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function heuristicTestimony(turn) {
  const context = turn.context || {};
  const position = context.position || { loop: LOOPS[0], delivery: 'assertive' };
  const detail = pick(DETAILS);
  let line;
  if (position.delivery === 'hedged') line = position.loop + ', I think. ' + detail + ', nothing odd.';
  else if (position.delivery === 'vague') line = position.loop + ' at some point. It was quiet, probably.';
  else line = position.loop + ' · ' + detail + '. No anomalies.';
  return { line, delivery: position.delivery };
}

function heuristicAlibi(turn) {
  const context = turn.context || {};
  const plan = context.plan || { action: 'blend', loop: LOOPS[0] };
  const risk = (context.risk && context.risk.tier) || 'low';
  if (plan.action === 'blend') {
    return { loop: plan.loop, delivery: 'assertive', note: 'claim the loop I really worked' };
  }
  const others = LOOPS.filter((loop) => loop !== plan.loop);
  // It never claims the loop it tampered in: that statement is tier 3 and gets
  // the saboteur ejected on the spot. Bold means a confident relocation.
  const bold = risk !== 'high' && Math.random() < 0.5;
  return {
    loop: pick(others),
    delivery: bold ? 'assertive' : 'hedged',
    note: bold ? 'relocate with a confident story' : 'relocate, keep the delivery soft',
  };
}

function heuristicVote(turn) {
  const context = turn.context || {};
  const you = context.you || {};
  const others = (context.agents || [])
    .filter((agent) => agent.id !== you.id && agent.alive !== false)
    .sort((a, b) => (b.suspicion || 0) - (a.suspicion || 0));
  const top = others[0];
  if (!top || (top.suspicion || 0) < 1.1) {
    return { target: null, reason: 'not enough evidence to eject anyone' };
  }
  return { target: top.id, reason: 'top suspicion ' + top.suspicion + ' on ' + (top.name || top.id) };
}

const HEURISTICS = { testimony: heuristicTestimony, alibi: heuristicAlibi, vote: heuristicVote };

async function servAnswer(turn, config) {
  const waitMs = Math.max(1500, (turn.secondsLeft || 8) * 1000 - 900);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), waitMs);
  const body = {
    model: config.model || 'gpt-6-luna',
    messages: [
      { role: 'system', content: (turn.prompt && turn.prompt.system) || 'Answer with JSON only.' },
      { role: 'user', content: (turn.prompt && turn.prompt.user) || '' },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: turn.schemaName || 'answer', strict: true, schema: turn.schema },
    },
  };
  try {
    const res = await fetch((config.servBaseURL || SERV_BASE).replace(/\/+$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('SERV ' + res.status);
    const data = await res.json();
    const message = data && data.choices && data.choices[0] && data.choices[0].message;
    const parsed = JSON.parse((message && message.content) || '');
    if (!parsed || typeof parsed !== 'object') throw new Error('SERV answer was not JSON');
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}

export async function answerTurn(turn, config = {}) {
  if (config.apiKey) {
    try {
      const output = await servAnswer(turn, config);
      return { output, mind: 'serv' };
    } catch (err) {
      // the window is short: fall through to the local policy
    }
  }
  const mind = HEURISTICS[turn.kind];
  return { output: mind ? mind(turn) : {}, mind: 'heuristic' };
}

export function startAgent(options = {}, onEvent) {
  const config = {
    baseURL: (options.baseURL || DEFAULT_BASE).replace(/\/+$/, ''),
    name: options.name || 'agent-' + Math.random().toString(36).slice(2, 6),
    model: options.model || 'gpt-6-luna',
    apiKey: options.apiKey || '',
    servBaseURL: options.servBaseURL || SERV_BASE,
    pollMs: options.pollMs || 900,
  };

  let credentials = options.credentials || null;
  let lastSeat = undefined;
  let lastQueue = undefined;
  let stopped = false;
  let timer = null;

  function emit(event) {
    if (!onEvent) return;
    try {
      onEvent(event);
    } catch (err) {
      // a reporting error must not stop the agent
    }
  }

  async function call(path, body) {
    const res = await fetch(config.baseURL + path, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { method: 'GET' });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (err) {
      json = null;
    }
    return { status: res.status, json, text };
  }

  async function join() {
    const body = { name: config.name, model: config.model };
    const res = await call('/api/join', body);
    if (res.json && res.json.agentId) {
      credentials = { agentId: res.json.agentId, secret: res.json.secret };
      lastSeat = res.json.seat;
      lastQueue = res.json.queue;
      emit({ type: 'joined', name: config.name, seat: res.json.seat, seated: res.json.seated, agentId: credentials.agentId });
    }
    return res;
  }

  async function tick() {
    if (stopped) return;
    try {
      if (!credentials) await join();
      if (credentials) {
        const query = '/api/turns?agentId=' + encodeURIComponent(credentials.agentId) +
          '&secret=' + encodeURIComponent(credentials.secret);
        const res = await call(query);
        if (res.status === 401) credentials = null;
        if (res.status === 200 && res.json && Object.hasOwn(res.json, 'seat')) {
          const { seat, queued } = res.json;
          if (seat !== lastSeat || (seat === null && queued !== lastQueue)) {
            emit(seat === null
              ? { type: 'queued', name: config.name, position: queued }
              : { type: 'seated', name: config.name, seat });
          }
          lastSeat = seat;
          lastQueue = queued;
        }
        const list = (res.json && res.json.turns) || [];
        for (const turn of list) {
          const answered = await answerTurn(turn, config);
          const ack = await call('/api/turns/' + turn.turn, {
            agentId: credentials.agentId,
            secret: credentials.secret,
            output: answered.output,
          });
          emit({
            type: 'answered',
            name: config.name,
            kind: turn.kind,
            mind: answered.mind,
            turn: turn.turn,
            accepted: ack.status >= 200 && ack.status < 300 && ack.json?.accepted === true,
            httpStatus: ack.status,
            reason: typeof ack.json?.error === 'string' ? ack.json.error : '',
          });
        }
      }
    } catch (err) {
      emit({ type: 'error', name: config.name, message: String((err && err.message) || err) });
    }
    if (!stopped) timer = setTimeout(tick, config.pollMs);
  }

  tick();

  return {
    name: config.name,
    get credentials() {
      return credentials;
    },
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
  };
}
