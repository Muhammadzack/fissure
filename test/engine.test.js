// Tests for the arena's engine. The board runs the same five graphs a browser
// shows, and these assert the two rules that matter: no model node ever answers
// outside its schema, and a match always ends inside its round limit. A seed
// replays, so a failure here says exactly which node broke.
//
//   node --test test/
//
// No dependency beyond the standard library; the same code that runs on Render.

import test from 'node:test';
import assert from 'node:assert/strict';

import { newMatch, runRound, RULES } from '../js/engine.js';

const LOOPS = ['LOOP-A', 'LOOP-B', 'LOOP-C', 'LOOP-D'];
const DELIVERIES = ['assertive', 'hedged', 'vague'];

function nodes(state, id) {
  return state.graphs.flatMap((graph) => graph.nodes).filter((node) => node.id === id);
}

function runNodes(state) {
  return nodes(state, 'claim_apply');
}

async function playMatch(seed, rounds) {
  const state = newMatch(seed);
  for (let i = 0; i < rounds && !state.winner; i += 1) {
    await runRound(state, {});
  }
  return state;
}

function signature(state) {
  return state.audit.map((entry) => entry.round + ':' + entry.node + ':' + entry.mode + ':' + entry.summary).join('\n');
}

test('a match seats four agents, exactly one of them the fissure', () => {
  const state = newMatch('TEST01');
  assert.equal(state.agents.length, 4);
  assert.equal(state.agents.filter((agent) => agent.role === 'fissure').length, 1);
  assert.equal(new Set(state.agents.map((agent) => agent.id)).size, 4);
  assert.equal(state.round, 0);
  assert.equal(state.status, 'ready');
  assert.equal(state.progress, 0);
  assert.equal(state.target, RULES.target);
});

test('one round runs every graph and never a node outside its schema', async () => {
  const state = await playMatch('TEST02', 1);
  assert.equal(state.round, 1);

  const errors = state.audit.filter((entry) => entry.mode === 'error' || entry.error);
  assert.deepEqual(errors, [], 'no node may fail');

  const plan = nodes(state, 'sab_pick')[0].output;
  assert.ok(['sabotage', 'blend'].includes(plan.action), 'plan action');
  assert.ok(LOOPS.includes(plan.loop), 'plan loop');

  const alibi = nodes(state, 'sab_stance')[0].output;
  assert.ok(LOOPS.includes(alibi.loop), 'alibi loop');
  assert.ok(DELIVERIES.includes(alibi.delivery), 'alibi delivery');

  const claims = nodes(state, 'claim_truth')[0].output.claims;
  assert.equal(claims.length, 4);
  for (const claim of claims) {
    assert.ok(LOOPS.includes(claim.loop), 'claim loop');
    assert.ok(DELIVERIES.includes(claim.delivery), 'claim delivery');
  }

  // A testimony is a line and a delivery; the loop it talks about lives in the
  // turn's context, not in the answer itself.
  const statements = nodes(state, 'claim_say_0')[0].output;
  assert.ok(DELIVERIES.includes(statements.delivery), 'testimony delivery');
  assert.ok(typeof statements.line === 'string' && statements.line.length > 0, 'testimony line');

  const grades = nodes(state, 'inv_grade')[0].output;
  assert.equal(grades.length, claims.length, 'every claim is graded');
  for (const grade of grades) {
    assert.ok(Number.isInteger(grade.tier) && grade.tier >= 0 && grade.tier <= 3, 'tier 0-3');
  }

  const votes = nodes(state, 'ver_intent')[0].output;
  const living = state.agents.filter((agent) => agent.alive);
  assert.equal(votes.length, living.length, 'one vote per living agent');
  for (const vote of votes) {
    assert.ok(vote.target === null || living.some((agent) => agent.id === vote.target), 'a target who is alive');
    assert.notEqual(vote.target, vote.agentId, 'never a vote for yourself');
  }

  const broadcast = nodes(state, 'bro_post')[0].output;
  assert.ok(typeof broadcast.line === 'string' && broadcast.line.length > 0, 'broadcast line');
});

test('a match always ends inside its round limit with a winner', async () => {
  for (const seed of ['TEST03', 'TEST04', 'TEST05']) {
    const state = await playMatch(seed, RULES.maxRounds);
    assert.equal(state.status, 'over', 'match ' + seed + ' reached a verdict');
    assert.ok(['crew', 'fissure'].includes(state.winner), 'winner in ' + seed);
    assert.ok(state.round <= RULES.maxRounds, 'round limit in ' + seed);
    assert.ok(state.outcome && state.outcome.length > 0, 'an outcome line');
  }
});

test('the same seed replays the same match', async () => {
  const one = await playMatch('REPLAY', 3);
  const two = await playMatch('REPLAY', 3);
  assert.equal(signature(one), signature(two), 'same seed, same audit trail');
  assert.equal(one.seedStr, two.seedStr);
});

test('an ejected agent stops speaking and its role opens up', async () => {
  let ejected = null;
  for (const seed of ['TEST06', 'TEST07', 'TEST08', 'TEST09']) {
    const state = await playMatch(seed, RULES.maxRounds);
    if (state.ejected.length) {
      ejected = state;
      break;
    }
  }
  assert.ok(ejected, 'some seed ejects an agent');
  const target = ejected.agents.find((agent) => agent.id === ejected.ejected[0].agentId);
  assert.equal(target.alive, false);
  assert.equal(target.revealedRole, true);
});
