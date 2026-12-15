import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { discover, localActivity } from '../src/status.mjs'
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
  assert.equal(a.activity, null)
  assert.equal(a.activityAt, 1000000)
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
  assert.deepEqual(
    read().agents.map(({ name }) => name),
    ['Update Tiny Coworkers', 'Task title unavailable'],
  )
})

test('activity history is newest first, limited to this turn and excludes raw content', (t) => {
  const { add, read, history } = fixture(t)
  add('a', 'cli', null, 'Improve the catalog')
  const insert = history.prepare('INSERT INTO thread_items VALUES(?,?,?,?,?,?,?)')
  const data = JSON.stringify({ commandActions: [{ type: 'read' }], command: 'private command' })
  insert.run('b', 'a-turn', 9, 'fileChange', 22, 26, null)
  insert.run('a', 'old-turn', 8, 'imageView', 20, 25, null)
  insert.run('a', 'a-turn', 1, 'commandExecution', 10, 11, data)
  insert.run('a', 'a-turn', 2, 'userMessage', 12, 13, '{"text":"private prompt"}')
  insert.run('a', 'a-turn', 3, 'mcpToolCall', 14, 15, '{"tool":"private tool"}')
  insert.run('a', 'a-turn', 4, 'fileChange', 16, null, '{"changes":"private file"}')
  const agent = read().agents[0]
  assert.deepEqual(agent.activityHistory, [
    { label: 'Editing files', at: 16 },
    { label: 'Read files', at: 11 },
  ])
  assert.equal(agent.activityHistory[0].label, agent.activity)
  assert.equal(agent.activityHistory[0].at, agent.activityAt)
  history.exec("UPDATE thread_items SET completed_at_ms=19 WHERE item_type='fileChange'")
  assert.deepEqual(read().agents[0].activityHistory[0], { label: 'Edited files', at: 19 })
  history.exec("UPDATE thread_items SET item_json='malformed' WHERE item_type='commandExecution'")
  assert.deepEqual(read().agents[0].activityHistory, [{ label: 'Edited files', at: 19 }])
})

test('an empty turn has no invented history and a busy turn returns its last 20 recognized actions', (t) => {
  const { add, read, history } = fixture(t)
  add('a', 'cli', null, 'Update settings')
  assert.deepEqual(read().agents[0].activityHistory, [])
  const insert = history.prepare("INSERT INTO thread_items VALUES('a','a-turn',?,?,?,?,NULL)")
  for (let i = 1; i <= 25; i++) insert.run(i, i % 2 ? 'webSearch' : 'imageView', i, i + 1)
  const events = read().agents[0].activityHistory
  assert.equal(events.length, 20)
  assert.equal(events[0].at, 26)
  assert.equal(events.at(-1).at, 7)
})

function timeline(t, items) {
  const { add, read, history } = fixture(t)
  add('a', 'cli', null, 'Improve search')
  const insert = history.prepare("INSERT INTO thread_items VALUES('a','a-turn',?,?,1000,?,?)")
  for (const [i, { type = 'commandExecution', running, ...data }] of items.entries())
    insert.run(items.length - i, type, running ? null : 2200, JSON.stringify(data))
  return read().agents[0]
}

test('shows the work behind shell wrappers, with only a label and date for each command', (t) => {
  const agent = timeline(t, [
    {
      commandActions: [{ type: 'unknown', command: 'cd /Users/private && CI=1 npm run test:e2e' }],
      running: true,
    },
    { command: "/bin/zsh -lc 'git -C /Users/private diff --stat'" },
    { command: 'node --test tests/status.test.mjs | tail -10', durationMs: 1234, exitCode: 1 },
    { command: 'pnpm run build', durationMs: 820, exitCode: 0 },
    { command: 'npx playwright test' },
    { command: 'rg -n secret .' },
    { command: 'git status -sb' },
  ])
  assert.equal(agent.activity, 'Running end-to-end tests')
  assert.deepEqual(
    agent.activityHistory.map((e) => e.label),
    [
      agent.activity,
      'Reviewed code changes',
      'Ran tests',
      'Ran a project build',
      'Ran browser tests',
      'Searched code',
      'Checked Git status',
    ],
  )
  assert.ok(agent.activityHistory.every((e) => Object.keys(e).sort().join(',') === 'at,label'))
  assert.doesNotMatch(JSON.stringify(agent.activityHistory), /private|secret|tail -10|passed/)
})

test('adds file context from a fixed vocabulary and never copies arbitrary filenames', (t) => {
  const { activityHistory: events } = timeline(t, [
    { commandActions: [{ type: 'read', name: 'office.js', path: '/Users/private/office.js' }] },
    { type: 'fileChange', changes: [{ path: 'src/CustomerName.tsx', kind: { type: 'add' } }] },
    { type: 'fileChange', changes: [{ path: './.env' }, { path: 'private.key' }], running: true },
    { type: 'fileChange', changes: [{ path: '/private/office.css', kind: { type: 'update' } }] },
  ])
  assert.equal(events[0].label, 'Read office.js')
  assert.equal(events[1].label, 'Created a TypeScript file')
  assert.equal(events[2].label, 'Editing 2 files')
  assert.equal(events[3].label, 'Edited office.css')
  assert.doesNotMatch(JSON.stringify(events), /CustomerName|private|env|key|Users/)
})

test('never interprets quoted text, output or arbitrary script names as activities', (t) => {
  const { activityHistory: events } = timeline(t, [
    { command: 'echo "secret; npm test"', aggregatedOutput: 'git diff' },
    { command: 'node /Users/private/secret.js --password=123' },
    { command: 'npm run secret-command', exitCode: 'secret', durationMs: -1 },
    { command: 'curl -H "Authorization: Bearer secret" https://private.test' },
    { command: 'cat <<EOF\ngit push\nEOF' },
    { commandActions: [{ type: 'query-docs', command: { secret: true } }] },
  ])
  assert.deepEqual(
    events.map((e) => e.label),
    ['Sent an HTTP request'],
  )
  assert.doesNotMatch(
    JSON.stringify(events),
    /secret|private|password|Users|Bearer|push|documentation|tests|changes|123/,
  )
})

test('distinguishes shell writes, reads, searches and scripts without guessing from their contents', (t) => {
  const { activityHistory: events } = timeline(t, [
    { command: 'cat >> /Users/private/cart.test.ts <<EOF\nnpm run build\nEOF' },
    { command: "sed -i '' 's/old/new/' private" },
    { command: 'cat ./src/public/office.js' },
    { command: 'grep -r secret src' },
    { command: 'test -d public' },
    { command: 'node --version' },
    { command: 'git diff --check' },
    { command: "/bin/zsh -lc 'cd repo && npm run lint'" },
    { command: 'echo cat > /private/office.js' },
    { command: 'cat <<EOF\nnode --test\nEOF' },
  ])
  assert.deepEqual(
    events.map((e) => e.label),
    [
      'Appended to a TypeScript test file',
      'Edited files',
      'Read office.js',
      'Searched code',
      'Checked a shell condition',
      'Checked the Node.js version',
      'Checked diff formatting',
      'Ran the linter',
    ],
  )
  assert.doesNotMatch(JSON.stringify(events), /private|secret|cart/)
})

test('recognizes Git searches and command batches with simple shell setup', (t) => {
  const { activityHistory } = timeline(t, [
    { command: 'git -C /private/repo grep -n secret' },
    { command: 'set -e\nREPO=/private/repo\ngit -C "$REPO" apply ui.patch' },
    { command: 'cp -r secret private' },
    { command: 'git -C /private/repo fetch' },
    { command: 'bash -lc "node --test"' },
  ])
  assert.deepEqual(
    activityHistory.map((e) => e.label),
    ['Searched code', 'Ran Git apply', 'Copied files', 'Fetched Git references', 'Ran tests'],
  )
  assert.doesNotMatch(JSON.stringify(activityHistory), /private|secret|REPO|ui.patch/)
})

test('a brief progress story keeps the agent’s finding, change and plan between noisy commands', (t) => {
  const update = (text) => ({ type: 'agentMessage', phase: 'commentary', text })
  const { activityHistory, activity } = timeline(t, [
    { command: 'unknown --token=secret' },
    { command: 'node temp.js' },
    update('The mobile layout now keeps both buttons on one line. I’ll check the keyboard next.'),
    { command: 'git status' },
    { command: 'git status' },
    update('I found that closing the menu moved focus back to the wrong button.'),
    { command: 'rg private' },
    update('I’m checking why the menu loses keyboard focus.'),
  ])
  assert.equal(activity, 'The mobile layout now keeps both buttons on one line.')
  assert.deepEqual(
    activityHistory.filter((e) => e.update).map((e) => e.label),
    [
      activity,
      'I found that closing the menu moved focus back to the wrong button.',
      'I’m checking why the menu loses keyboard focus.',
    ],
  )
  assert.ok(activityHistory.every((e) => !('action' in e)))
  assert.equal(activityHistory.length, 3)
  assert.doesNotMatch(JSON.stringify(activityHistory), /secret|command|script|Posted an update/)
})
test('never shows prompts, logs, private data, unfinished or non-commentary messages as progress', (t) => {
  const update = (text, phase = 'commentary') => ({ type: 'agentMessage', phase, text })
  const { activityHistory } = timeline(t, [
    { type: 'userMessage', text: 'I fixed the login page.' },
    update('I changed the mobile layout.', 'final_answer'),
    update('I checked the login page for Jane Smith.'),
    update('I checked the code in /Users/private.'),
    update('I found a secret key sk-test.'),
    update('I fixed the login page at user@example.com.'),
    update('I tested the login page with 23456789.'),
    update('Run npm test.'),
    update('~~~\nI fixed the menu.\n~~~'),
    update('I fixed the menu but'),
    update('I’m checking the mobile layout.\n\n`secret`'),
  ])
  assert.deepEqual(activityHistory, [
    { label: 'I’m checking the mobile layout.', update: true, at: 2200 },
  ])
})

test('adjacent identical activity titles appear once regardless of exit code', (t) => {
  const { activityHistory } = timeline(t, [
    { command: 'npm test', exitCode: 0 },
    { command: 'npm test', exitCode: 0 },
    { command: 'npm test', exitCode: 1 },
    { command: 'git diff' },
    { command: 'git diff' },
  ])
  assert.deepEqual(activityHistory, [
    { label: 'Ran tests', at: 2200 },
    { label: 'Reviewed code changes', at: 2200 },
  ])
})

test('a new profile waits for its first task without creating history or masking incompatible data', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'office-'))
  t.after(() => rmSync(root, { recursive: true }))
  const { history, state, add } = fixture(t)
  state.prepare('VACUUM INTO ?').run(join(root, 'state_5.sqlite'))
  const read = () => localActivity(1000000, root)
  assert.equal(read().waitingForTask, true)
  assert.deepEqual(readdirSync(root), ['state_5.sqlite'])
  const path = join(root, 'thread_history_1.sqlite')
  new DatabaseSync(path).close()
  assert.throws(read)
  rmSync(path)
  history.prepare('VACUUM INTO ?').run(path)
  assert.equal(read().waitingForTask, true)
  rmSync(path)
  add('one', 'cli', null, 'Test first task')
  history.exec("UPDATE thread_turns SET status='completed',completed_at=1000")
  history.prepare('VACUUM INTO ?').run(path)
  assert.ok(!read().waitingForTask)
})
