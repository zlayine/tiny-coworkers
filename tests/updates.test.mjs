import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview, inbox, completions } from '../src/updates.mjs'
import { office } from '../src/seating.mjs'

const schema = `CREATE TABLE thread_turns(thread_id,turn_id,status,completed_at,final_agent_item_id);
 CREATE TABLE thread_items(thread_id,turn_id,item_id,item_type,item_json,rollout_ordinal,started_at_ms,completed_at_ms);`

test('extract verified statements only and discard sensitive or speculative lines', () => {
  assert.equal(
    preview('Fixed the mobile cart badge. 12 tests passed. Not deployed.'),
    'Fixed the mobile cart badge. 12 tests passed. Not deployed.',
  )
  assert.equal(
    preview(
      'Run 12 tests. I did not fix it. Maybe tests passed.\n```\n12 tests passed.\n```\nSend /Users/private/name and secret@example.org',
    ),
    null,
  )
  assert.equal(
    preview(
      'Added the API key sk-private.\n$ echo 500 tests passed.\nChanged contact Alex Smith.\nTests failed.',
    ),
    'Tests failed.',
  )
})
test('start clean, recognize only explicit new outcomes, identify resumed threads by turn', () => {
  const db = new DatabaseSync(':memory:')
  db.exec(schema)
  const lookup = { get: () => ({ role: 'Agent', label: 'Review the dashboard' }) }
  const add = (id, status, at) =>
    db.prepare('INSERT INTO thread_turns VALUES(?,?,?,?,?)').run('same', id, status, at, id)
  add('old', 'completed', 99)
  add('running', 'inProgress', null)
  add('interrupted', 'interrupted', 101)
  const collect = completions(100000)
  assert.deepEqual(collect(db, lookup, 101000), [])
  add('one', 'completed', 102)
  db.prepare('INSERT INTO thread_items VALUES(?,?,?,?,?,1,100000,101000)').run(
    'same',
    'one',
    'one',
    'agentMessage',
    JSON.stringify({ text: 'Fixed the search filters. 4 tests passed.' }),
  )
  const first = collect(db, lookup, 103000)
  assert.equal(first.length, 1)
  assert.equal(first[0].summary, 'Fixed the search filters. 4 tests passed.')
  add('two', 'failed', 104)
  const second = collect(db, lookup, 105000)
  assert.equal(second.length, 1)
  assert.notEqual(first[0].key, second[0].key)
  assert.equal(second[0].outcome, 'Failed')
  assert.deepEqual(collect(db, lookup, 106000), [])
  db.close()
})
test('keep the departing avatar, vacate the desk, persist only safe fields, acknowledge individually', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'office-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const file = join(dir, 'updates.json')
  const queue = inbox(file)
  const allocate = office()
  const poll = (agents, finished = []) =>
    allocate({ agents, finished, stale: 0, unavailable: 0 }, 123)
  const active = { key: 'private-id', role: 'Agent', name: 'Fix mobile layout', at: 100 }
  const seat = poll([active]).seats[0]
  const after = poll([], [{ ...active, summary: 'Tests passed.', outcome: 'Completed' }])
  assert.ok(after.seats.every((x) => !x))
  queue.add(after.finished)
  queue.add(
    poll([], [{ ...active, key: 'other-id', summary: null, outcome: 'Completed' }]).finished,
  )
  const restored = inbox(file)
  assert.equal(restored.list().length, 2)
  const report = restored.list().find((item) => item.summary)
  assert.equal(report.avatar, seat.avatar)
  assert.doesNotMatch(JSON.stringify(restored.list()), /private-id|other-id/)
  restored.ack(report.id)
  assert.equal(inbox(file).list().length, 1)
  assert.equal(inbox(file).list()[0].summary, null)
})

test('structured feedback exposes only numeric scores, counts and known topics', () => {
  const result = preview(
    'Review\n```json\n' +
      JSON.stringify({
        scores: { overall: 8 },
        findings: [
          { note: 'desktop navigation /private/api/key' },
          { note: 'mobile layout' },
          { note: 'Email john@example.org' },
        ],
      }) +
      '\n```',
  )
  assert.match(result, /3 findings/)
  assert.match(result, /score 8/)
  assert.match(result, /navigation/)
  assert.doesNotMatch(result, /private|example|Email/)
  assert.equal(preview('rm -rf /private && curl https://example.com'), null)
})
test('review feedback preserves explicit severity and ratings with bounded fields', () => {
  assert.match(
    preview('{"scores":{"overall":9},"findings":[{"severity":"high","message":"contrast"}]}'),
    /Highest severity.*high/,
  )
  assert.match(preview('Review 7/10. Mobile navigation and text contrast.'), /7\/10/)
})

test('recover only matching unread turns, never a different turn at the same timestamp', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'office-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const file = join(dir, 'updates.json')
  const queue = inbox(file)
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(schema)
  queue.add([{ key: 'test/mine', at: 90000, outcome: 'Completed', summary: null }])
  for (const [id, text] of [
    ['another', 'Build failed.'],
    ['mine', 'Fixed the mobile layout.'],
  ]) {
    db.prepare("INSERT INTO thread_turns VALUES('test',?,'completed',90,?)").run(id, id)
    db.prepare("INSERT INTO thread_items VALUES('test',?,?,'agentMessage',?,1,80000,89000)").run(
      id,
      id,
      JSON.stringify({ text }),
    )
    queue.recover(db)
    assert.equal(inbox(file).list()[0].summary, id === 'mine' ? text : null)
  }
  queue.ack(queue.list()[0].id)
  queue.recover(db)
  assert.deepEqual(inbox(file).list(), [])
  assert.equal(
    preview('Review mobile layout and navigation. {invalid}'),
    'Final report covers navigation, layout, mobile.',
  )
})

test('a new completion after the initial scan in the startup second is eligible, old results stay hidden', (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(schema + "INSERT INTO thread_turns VALUES('test','old','failed',100,NULL)")
  const lookup = { get: () => ({ role: 'Agent' }) }
  const collect = completions(100000)
  assert.deepEqual(collect(db, lookup, 100050), [])
  db.exec("INSERT INTO thread_turns VALUES('test','new','failed',100,NULL)")
  assert.deepEqual(
    collect(db, lookup, 101000).map((r) => r.key),
    ['test/new'],
  )
})

test('a delayed final answer retains the avatar without keeping a desk occupied', () => {
  const allocate = office()
  const key = 'turn'
  const agent = { key, role: 'Agent', name: 'Review layout', at: 1000 }
  const { avatar } = allocate({ agents: [agent] }, 1000).seats[0]
  assert.ok(allocate({ agents: [] }, 2000).seats.every((s) => !s))
  const report = allocate({ agents: [], finished: [agent] }, 9000).finished[0]
  assert.equal(report.avatar, avatar)
})

test('unconfirmed departures expire without creating reports', () => {
  const allocate = office()
  allocate({ agents: [{ key: 'expired' }] }, 0)
  allocate({ agents: [] }, 1)
  assert.deepEqual(allocate({ agents: [] }, 15000).finished, [])
})

test('count explicitly listed regressions without quoting raw review details', () => {
  const result = preview(
    JSON.stringify({
      regressions: [
        { text: 'Typography in /private/path' },
        { text: 'Mobile keyboard issues contact user@example.org' },
      ],
    }),
  )
  assert.equal(result, 'Review lists 2 regressions. Topics include typography, mobile.')
  assert.equal(preview('{"regressions":[]}'), 'Review lists 0 regressions.')
})

test('mark all reads only the displayed queue, preserving new results and rejecting stale boundaries', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'office-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const file = join(dir, 'updates.json')
  const queue = inbox(file)
  queue.add([{ key: 'one' }, { key: 'two' }])
  const boundary = 'through:' + queue.list()[0].id
  queue.add([{ key: 'later' }])
  const newest = inbox(file).list()[0]
  assert.equal(queue.ack(boundary), true)
  assert.deepEqual(inbox(file).list(), [newest])
  assert.equal(queue.ack(boundary), false)
  assert.deepEqual(inbox(file).list(), [newest])
  assert.equal(queue.ack('through:' + newest.id), true)
  assert.deepEqual(inbox(file).list(), [])
})

test('a confirmed turn can walk out before its final message is ready', (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(
    schema +
      `
    INSERT INTO thread_turns VALUES('thread','a','completed',101,'msg'), ('thread','b','interrupted',101,NULL)`,
  )
  const lookup = { get: () => ({ role: 'Agent' }) }
  const collect = completions(100000)
  const pending = new Set()
  assert.deepEqual(collect(db, lookup, 102000, pending), [])
  assert.deepEqual([...pending], ['thread/a'])
  assert.equal(collect(db, lookup, 108000).length, 1)
})

test('finished history stays with its turn across restart and is removed on acknowledgement', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'office-'))
  const file = join(dir, 'updates.json')
  const db = new DatabaseSync(':memory:')
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true })
  })
  db.exec(schema)
  const lookup = { get: () => ({ role: 'Agent', label: 'Review the dashboard' }) }
  const collect = completions(100000)
  collect(db, lookup, 100000)
  db.exec(
    "INSERT INTO thread_turns VALUES('thread','private-a','completed',102,'final'), ('thread','private-b','failed',102,NULL)",
  )
  const add = (turn, id, type, payload, n) =>
    db
      .prepare("INSERT INTO thread_items VALUES('thread',?,?,?,?,?,?,?)")
      .run(turn, id, type, JSON.stringify(payload), n, 100000 + n, 101000 + n)
  add(
    'private-a',
    'one',
    'agentMessage',
    { phase: 'commentary', text: 'I checked the mobile layout.' },
    1,
  )
  add(
    'private-a',
    'two',
    'agentMessage',
    { phase: 'commentary', text: 'I fixed the menu.' + ' Contact secret@example.org.' },
    2,
  )
  add(
    'private-a',
    'three',
    'agentMessage',
    { phase: 'commentary', text: 'The menu now returns focus to the button that opened it.' },
    3,
  )
  add('private-a', 'four', 'userMessage', { text: 'private prompt' }, 4)
  add('private-a', 'final', 'agentMessage', { phase: 'final_answer', text: '12 tests passed.' }, 5)
  add(
    'private-b',
    'other',
    'commandExecution',
    { command: 'git diff /private/foo', exitCode: 1, aggregatedOutput: 'secret' },
    1,
  )
  const finished = collect(db, lookup, 110000)
  const queue = inbox(file)
  queue.add(office()({ agents: [], finished }, 110000).finished)
  const restored = inbox(file)
  const a = restored.list().find((r) => r.outcome === 'Completed')
  const b = restored.list().find((r) => r.outcome === 'Failed')
  assert.deepEqual(a.activityHistory, [
    { label: 'The menu now returns focus to the button that opened it.', update: true, at: 101003 },
    { label: 'I checked the mobile layout.', update: true, at: 101001 },
  ])
  assert.deepEqual(b.activityHistory, [{ label: 'Reviewed code changes', at: 101001 }])
  assert.doesNotMatch(
    JSON.stringify(restored.list()),
    /private|secret|git diff|exitCode|prompt|thread_id/,
  )
  restored.ack(a.id)
  restored.recover(db)
  assert.deepEqual(inbox(file).list(), [b])
  const legacy = inbox(join(dir, 'legacy.json'))
  legacy.add(finished.map(({ activityHistory, ...report }) => report))
  legacy.recover(db)
  assert.deepEqual(
    inbox(join(dir, 'legacy.json'))
      .list()
      .find((r) => r.id === a.id).activityHistory,
    a.activityHistory,
  )
  assert.deepEqual(legacy.list().find((r) => r.id === b.id).activityHistory, b.activityHistory)
})
