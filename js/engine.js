// The runner. It walks the five graphs node by node, which means the game itself
// is a Graph Sharding workflow: code where the work is deterministic, one small
// classifier where a judgment is cheap, one agent where language is the point.
//
// Sim mode executes every decision/agent node with a local heuristic and labels it
// as such. Live mode sends the same node to SERV and falls back to the heuristic
// for that node if the call fails, so a match can never stall.

import { GRAPHS, MODELS, declareWin } from './nodes.js';
import { callSERV, DEFAULT_BASE } from './serv.js';
import { hashSeed, mulberry32 } from './rng.js';

const PERSONAS = [
  { name: 'MONGOOSE-7', tag: 'analyst', trait: 'trusts the instrument log', conform: 0.8 },
  { name: 'VESPER', tag: 'diplomat', trait: 'keeps the room talking', conform: 0.9 },
  { name: 'KILN', tag: 'engineer', trait: 'calls names early', conform: 0.35 },
  { name: 'ORACLE-9', tag: 'statistician', trait: 'distrusts every report', conform: 0.5 },
];

// Five rounds: a saboteur that keeps cooperating with the cover of a partial
// instrument log still has to survive a longer hunt.
export const RULES = { target: 8, maxRounds: 5 };

const PRICES = Object.keys(MODELS).reduce((acc, key) => {
  acc[MODELS[key].id] = { in: MODELS[key].in, out: MODELS[key].out };
  return acc;
}, {});

function emptyRound() {
  return {
    plan: null,
    risk: null,
    alibi: null,
    truth: {},
    claims: [],
    tamper: null,
    delta: 0,
    packet: null,
    grades: [],
    votes: [],
    tally: null,
    accusation: null,
    facts: null,
  };
}

function cloneGraphs() {
  return GRAPHS.map((graph) => ({
    id: graph.id,
    index: graph.index,
    name: graph.name,
    purpose: graph.purpose,
    status: 'idle',
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      kind: node.kind,
      label: node.label,
      describe: node.describe,
      model: node.model || null,
      modelName: node.model ? MODELS[node.model].name : 'code',
      status: 'idle',
      output: null,
      summary: '',
      cost: 0,
      mode: null,
      def: node,
    })),
  }));
}

export function newMatch(seedStr) {
  const seed = hashSeed(seedStr);
  const rng = mulberry32(seed);
  const fissureIndex = Math.floor(rng() * PERSONAS.length);

  const agents = PERSONAS.map((persona, index) => ({
    id: 'a' + index,
    index,
    name: persona.name,
    tag: persona.tag,
    trait: persona.trait,
    conform: persona.conform,
    role: index === fissureIndex ? 'fissure' : 'crew',
    alive: true,
    revealedRole: false,
    suspicion: 0,
    lastTier: null,
  }));

  return {
    seed,
    seedStr,
    rng,
    env: { apiKey: '', baseURL: DEFAULT_BASE },
    mode: 'sim',
    resolver: null,
    round: 0,
    maxRounds: RULES.maxRounds,
    progress: 0,
    target: RULES.target,
    status: 'ready',
    winner: null,
    outcome: null,
    agents,
    ejected: [],
    graphs: cloneGraphs(),
    roundData: emptyRound(),
    audit: [],
    broadcast: [],
    totals: {
      calls: 0,
      cost: 0,
      byKind: {
        decision: { calls: 0, cost: 0 },
        agent: { calls: 0, cost: 0 },
        script: { calls: 0, cost: 0 },
      },
    },
  };
}

function resetNodes(state) {
  state.graphs.forEach((graph) => {
    graph.status = 'idle';
    graph.nodes.forEach((node) => {
      node.status = 'idle';
      node.output = null;
      node.summary = '';
      node.cost = 0;
      node.mode = null;
    });
  });
}

function estimateCost(def) {
  if (!def.model) return 0;
  const price = MODELS[def.model];
  const est = def.est || { in: 300, out: 90 };
  return (est.in / 1e6) * price.in + (est.out / 1e6) * price.out;
}

// The board's own resolve: SERV when a key is configured, the local heuristic
// otherwise. It never mutates the game state; execNode applies the result once.
export async function localResolve(state, def) {
  if (state.mode === 'serv' && state.env && state.env.apiKey) {
    try {
      const spec = def.call(state);
      const res = await callSERV({
        modelId: MODELS[def.model].id,
        spec,
        tools: def.tools,
        env: state.env,
        prices: PRICES,
      });
      let out = def.normalize ? def.normalize(state, res.json) : res.json;
      if (out == null) out = def.sim(state);
      return {
        out,
        meta: {
          mode: 'serv',
          calls: 1,
          cost: res.cost,
          model: MODELS[def.model].name,
          latency: res.latency,
          usage: res.usage,
        },
      };
    } catch (err) {
      return {
        out: def.sim(state),
        meta: {
          mode: 'fallback',
          calls: 0,
          cost: 0,
          model: MODELS[def.model].name,
          error: String(err.message || err),
        },
      };
    }
  }

  return {
    out: def.sim(state),
    meta: { mode: 'sim', calls: 1, cost: estimateCost(def), model: MODELS[def.model].name, latency: 0 },
  };
}

// One node. A script node is code and nothing else. Every other node first asks
// the injected resolver — in the public arena, the agent that holds that seat —
// and falls back to the board's own resolve, so a round always finishes.
async function execNode(state, def) {
  if (def.kind === 'script') {
    try {
      const out = def.script(state);
      return { out, meta: { mode: 'code', calls: 0, cost: 0, model: 'code' } };
    } catch (err) {
      return { out: null, meta: { mode: 'error', calls: 0, cost: 0, model: 'code', error: String(err.message || err) } };
    }
  }

  let result = null;
  if (state.resolver) {
    try {
      result = await state.resolver(state, def);
    } catch (err) {
      result = null;
    }
  }
  if (!result || result.out === undefined || result.out === null) {
    result = await localResolve(state, def);
  }
  if (def.apply && result.out != null) def.apply(state, result.out);
  return result;
}

function safeSummary(def, out, state) {
  if (!def.summary) return '';
  try {
    const text = def.summary(out, state);
    return text == null ? '' : String(text).slice(0, 240);
  } catch (err) {
    return '';
  }
}

function recordTotals(state, kind, meta) {
  const bucket = state.totals.byKind[kind] || state.totals.byKind.script;
  bucket.calls += meta.calls || 0;
  bucket.cost += meta.cost || 0;
  state.totals.calls += meta.calls || 0;
  state.totals.cost += meta.cost || 0;
}

function safeJson(value) {
  try {
    const text = JSON.stringify(value, null, 2);
    return text.length > 1400 ? text.slice(0, 1400) + '\n…' : text;
  } catch (err) {
    return String(value);
  }
}

function pushAudit(state, graph, node, result) {
  state.audit.push({
    id: state.audit.length + 1,
    round: state.round,
    graph: graph.index + ' · ' + graph.name,
    node: node.id,
    label: node.label,
    kind: node.kind,
    model: result.meta.model || 'code',
    mode: result.meta.mode,
    cost: result.meta.cost || 0,
    calls: result.meta.calls || 0,
    latency: result.meta.latency || 0,
    error: result.meta.error || null,
    summary: node.summary,
    detail: safeJson(result.out),
  });
}

function finalize(state) {
  if (!state.winner) {
    const fissureAlive = state.agents.some((agent) => agent.role === 'fissure' && agent.alive);
    const crewAlive = state.agents.filter((agent) => agent.role === 'crew' && agent.alive).length;
    if (!fissureAlive) declareWin(state, 'crew', 'the fissure was ejected');
    else if (crewAlive <= 1) declareWin(state, 'fissure', 'not enough crew left to hold the station');
    else if (state.round >= state.maxRounds) declareWin(state, 'fissure', 'the station drifted out of range before repairs finished');
  }
  state.status = state.winner ? 'over' : 'ready';
  if (state.winner) {
    state.agents.forEach((agent) => {
      agent.revealedRole = true;
    });
  }
}

export async function runRound(state, hooks = {}) {
  if (state.status === 'running' || state.status === 'over') return state;

  state.status = 'running';
  state.round += 1;
  state.roundData = emptyRound();
  resetNodes(state);

  for (const graph of state.graphs) {
    if (state.winner && graph.id !== 'broadcast') {
      graph.status = 'skipped';
      continue;
    }
    graph.status = 'running';
    if (hooks.onGraphStart) await hooks.onGraphStart(graph);

    for (const node of graph.nodes) {
      const def = node.def;
      if (def.skipWhen && def.skipWhen(state)) {
        node.status = 'skipped';
        node.summary = 'agent not present';
        if (hooks.onNodeDone) await hooks.onNodeDone(node, graph, null, { mode: 'skip', calls: 0, cost: 0 });
        continue;
      }
      node.status = 'running';
      node.summary = 'running…';
      if (hooks.onNodeStart) await hooks.onNodeStart(node, graph);

      const result = await execNode(state, def);
      node.status = result.meta.mode === 'error' ? 'error' : 'done';
      node.output = result.out;
      node.summary = safeSummary(def, result.out, state);
      node.cost = result.meta.cost || 0;
      node.mode = result.meta.mode;
      recordTotals(state, node.kind, result.meta);
      pushAudit(state, graph, node, result);
      if (hooks.onNodeDone) await hooks.onNodeDone(node, graph, result.out, result.meta);
    }

    graph.status = 'done';
    if (hooks.onGraphDone) await hooks.onGraphDone(graph);
  }

  finalize(state);
  if (hooks.onRoundDone) await hooks.onRoundDone(state);
  return state;
}
