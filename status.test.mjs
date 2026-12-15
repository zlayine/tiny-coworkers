import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { discover, localActivity } from './status.mjs'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

function fixture(t) {
  const history = new DatabaseSync(':memory:'),
    state = new DatabaseSync(':memory:')
  t.after(() => {
    state.close()
    history.close()
  })
  history.exec(
    'CREATE TABLE thread_turns(thread_id TEXT,turn_id TEXT,rollout_ordinal INTEGER,status TEXT,started_at INTEGER,completed_at INTEGER)',
  )
  state.exec(
    'CREATE TABLE threads(id TEXT,name TEXT,updated_at INTEGER,source TEXT,archived INTEGER,cwd TEXT,project_id TEXT)',
  )
  history.exec(
    'CREATE TABLE thread_items(thread_id TEXT,turn_id TEXT,rollout_ordinal INTEGER,item_type TEXT,started_at_ms INTEGER,completed_at_ms INTEGER,item_json TEXT)',
  )
  state.exec(
    'ALTER TABLE threads ADD COLUMN agent_nickname TEXT; ALTER TABLE threads ADD COLUMN git_branch TEXT;CREATE TABLE projects(id TEXT,name TEXT)',
  )
  function add(id, source, project, task, at = 1000) {
    state
      .prepare(
        'INSERT INTO threads(id,name,updated_at,source,archived,cwd,project_id) VALUES(?,?,?,?,0,?,?)',
      )
      .run(id, task, at, source, '/private/' + project, project)
    history
      .prepare("INSERT INTO thread_turns VALUES(?,?,1,'inProgress',?,NULL)")
      .run(id, id + '-turn', at)
  }
  return { history, state, add, read: () => discover(history, state, 1000000) }
}
test('discovers concurrent work across projects, standalone tasks and subagents with no message fields', (t) => {
  const { add, read, history, state } = fixture(t)
  add('private-1', 'vscode', 'alpha', 'Build dashboard DEV-345')
  add('private-2', 'cli', 'beta', 'Review code for customer@example.org')
  add('private-3', '{"subagent":{"thread_spawn":{}}}', null, null)
  add('private-4', '{"custom":"chatgpt"}', null, 'https://private.example.org/@secret')
  const { agents } = read()
  assert.equal(agents.length, 4)
  assert.equal(agents[0].ticket, 'DEV-345')
  assert.equal(agents[1].ticket, null)
  assert.notEqual(agents[0].group, agents[1].group)
  assert.equal(agents[2].role, 'Subagent')
  assert.equal(agents[3].role, 'Local ChatGPT')
  assert.doesNotMatch(
    JSON.stringify(agents.map(({ key, group, ...label }) => label)),
    /secret|private|customer|example|alpha|beta/,
  )
  state.exec("UPDATE threads SET archived=1 WHERE id='private-1'")
  history.exec(
    "UPDATE thread_turns SET status='completed' WHERE thread_id='private-2'; INSERT INTO thread_turns VALUES('private-3','new',2,'interrupted',999,999)",
  )
  assert.equal(read().agents.length, 1)
})
test('excludes stale and unavailable assignments and recovers on fresh activity', (t) => {
  const { add, read, state } = fixture(t)
  add('t', 'cli', null, 'General', 100)
  assert.equal(read().stale, 1)
  assert.equal(read().agents.length, 0)
  state.exec('UPDATE threads SET updated_at=999')
  assert.equal(read().agents.length, 1)
  state.exec('DELETE FROM threads')
  assert.equal(read().unavailable, 1)
})

test('ticket references must be unambiguous and independent of paths or model names', (t) => {
  const { add, read } = fixture(t)
  add('a', 'cli', null, 'Compare GPT-5 builds')
  add('b', 'cli', null, 'Review /docs/ABC-456')
  add('c', 'cli', null, 'Tasks ONE-1 and TWO-2')
  add('d', 'cli', null, 'Build app [OPS-71]')
  assert.deepEqual(
    read().agents.map((a) => a.ticket),
    [null, null, null, 'OPS-71'],
  )
})

test('missing stores are not created and the next read can recover', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'office-'))
  t.after(() => rmSync(root, { recursive: true }))
  assert.throws(() => localActivity(1000000, root))
  assert.deepEqual(readdirSync(root), [])
  const { history, state, add } = fixture(t)
  add('test-id', 'vscode', 'project', 'Testing', 1000)
  add('future', 'vscode', null, null, 2000)
  history.prepare('VACUUM INTO ?').run(join(root, 'thread_history_1.sqlite'))
  state.prepare('VACUUM INTO ?').run(join(root, 'state_5.sqlite'))
  const result = localActivity(1000000, root)
  assert.equal(result.agents.length, 1)
  assert.equal(result.unavailable, 1)
})

test('returns specific titles, recorded nicknames and activity types without payloads', (t) => {
  const { add, state, history, read } = fixture(t)
  add('work', 'cli', null, 'Fix checkout quantity stepper')
  add('child', '{"subagent":{"thread_spawn":{}}}', null, 'Check desktop navigation')
  state.exec(
    "UPDATE threads SET cwd='/private/repos/shop-web',git_branch='fix/cart-totals'; UPDATE threads SET agent_nickname='Maple' WHERE id='child'",
  )
  history.exec(
    "INSERT INTO thread_items VALUES('work','work-turn',1,'commandExecution',990000,999000,NULL)",
  )
  const [b, a] = read().agents
  assert.equal(a.name, 'Fix checkout quantity stepper')
  assert.equal(a.project, 'shop-web')
  assert.equal(a.branch, 'fix/cart-totals')
  assert.equal(b.nickname, 'Maple')
  assert.equal(b.name, 'Check desktop navigation')
  assert.equal(b.activity, null)
  assert.match(a.activity, /command/i)
})
test('withholds unsafe metadata and bounds long titles', (t) => {
  const { add, state, read } = fixture(t)
  for (const [i, name] of [
    'Email Alex Smith at customer@example.org',
    'Inspect /Users/private/config',
    'Use sk-abcde-example',
    'Call +1 555 123 4567',
    'Review John Smith',
    'Check password: private',
    'Fix application configuration '.repeat(6),
  ].entries())
    add('id' + i, 'cli', null, name)
  state.exec("UPDATE threads SET git_branch='fix/user@example.org', agent_nickname='John Smith'")
  const { agents } = read()
  assert.ok(agents.every((a) => a.name.length <= 96))
  assert.ok(agents.at(-1).name.endsWith('…'))
  assert.doesNotMatch(
    JSON.stringify(agents.map(({ group, key, ...out }) => out)),
    /Smith|example|private|abcde|555|password|Users/,
  )
})
test('projects allowlisted activity labels without passing tool arguments, output or commands', (t) => {
  const { add, read, history } = fixture(t)
  add('a', 'vscode', null, 'Review search')
  history.prepare('INSERT INTO thread_items VALUES(?,?,?,?,?,?,?)').run(
    'a',
    'a-turn',
    1,
    'mcpToolCall',
    900000,
    910000,
    JSON.stringify({
      tool: 'query-docs',
      arguments: 'private argument',
      result: 'private output',
    }),
  )
  const agent = read().agents[0]
  assert.equal(agent.activity, 'Checked documentation')
  assert.doesNotMatch(JSON.stringify(agent.activity), /private|query-docs/)
})

test('parent context follows only an active parent without becoming the subagent assignment', (t) => {
  const { add, read, history } = fixture(t)
  add('p', 'cli', null, 'Improve the checkout flow')
  add('z', '{"subagent":{"thread_spawn":{"parent_thread_id":"p"}}}', null, null)
  const sub = read().agents[1]
  assert.equal(sub.name, 'Task title unavailable')
  assert.equal(sub.parentTitle, 'Improve the checkout flow')
  history.exec("UPDATE thread_turns SET status='completed' WHERE thread_id='p'")
  assert.equal(read().agents[0].parentTitle, undefined)
})

test('recognizes the project name while filtering personal names', (t) => {
  const { add, read } = fixture(t)
  add('a', 'cli', null, 'Update Tiny Coworkers')
  add('b', 'cli', null, 'Update Tiny Coworkers for Alex Smith')
  assert.deepEqual(read().agents.map(({ name }) => name), [
    'Update Tiny Coworkers',
    'Task title unavailable',
  ])
})
