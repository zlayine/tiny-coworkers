import { test } from 'node:test'
import assert from 'node:assert/strict'
import { office } from '../src/seating.mjs'
function fixture() {
  const allocate = office()
  return (...keys) =>
    allocate(
      {
        agents: keys.map((key) => ({
          key,
          group: 'path-' + (key % 2),
          role: 'Agent',
          name: 'Task ' + key,
          at: 100,
          ticket: null,
        })),
        stale: 0,
        unavailable: 0,
      },
      100,
    )
}
test('shared seats stay stable, use anonymous keys and clear to zero', () => {
  const poll = fixture()
  const first = poll(1, 2)
  const second = poll(2, 3)
  assert.deepEqual(first.seats[1], second.seats[1])
  assert.notEqual(first.seats[0].id, second.seats[0].id)
  assert.equal(second.seats[0].name, 'Task 3')
  assert.equal(second.seats.length, 12)
  assert.doesNotMatch(JSON.stringify(first), /path-|key|group/)
  assert.equal(poll().seats.filter(Boolean).length, 0)
})
test('overflow remains visible and takes freed seats before newcomers', () => {
  const poll = fixture()
  const keys = Array.from({ length: 15 }, (_, i) => i + 1)
  const first = poll(...keys)
  assert.equal(first.overflow.length, 3)
  const next = poll(16, ...keys.slice(1).reverse())
  assert.deepEqual(next.seats[0], first.overflow[0])
  assert.deepEqual(next.seats.slice(1), first.seats.slice(1))
  assert.equal(next.overflow.at(-1).name, 'Task 16')
})

test('history follows an overflow agent to its desk and clears on departure', () => {
  const allocate = office()
  const activityHistory = [{ label: 'Read files', at: 123 }]
  const agents = Array.from({ length: 13 }, (_, key) => ({
    key,
    activityHistory: key === 12 ? activityHistory : [],
  }))
  const poll = () => allocate({ agents, stale: 0, unavailable: 0 }, 1000)
  assert.deepEqual(poll().overflow[0].activityHistory, activityHistory)
  agents.shift()
  assert.deepEqual(poll().seats[0].activityHistory, activityHistory)
  agents.pop()
  agents.push({ key: 13, activityHistory: [] })
  assert.deepEqual(poll().seats[0].activityHistory, [])
})

test('only confirmed exits of seated turns reach the browser, briefly and without private keys', () => {
  const poll = office()
  const agents = Array.from({ length: 14 }, (_, i) => ({ key: 'private-turn-' + i }))
  const before = poll({ agents }, 100)
  const after = poll(
    {
      agents: agents.slice(3, 13),
      finished: [agents[1], agents[13]],
      pending: new Set([agents[2].key]),
      stale: 1,
    },
    200,
  )
  assert.deepEqual(after.departures, [before.seats[1].id, before.seats[2].id])
  assert.equal(after.seats[0].id, before.overflow[0].id)
  assert.equal(after.seats[1], null)
  assert.ok(after.departures.every(Number.isInteger))
  // A background refresh can occur between two browser polls.
  assert.deepEqual(poll({ agents: [] }, 3100).departures, after.departures)
  assert.deepEqual(poll({ agents: [] }, 13000).departures, [])
})
