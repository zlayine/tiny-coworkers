import { DatabaseSync } from 'node:sqlite'
import { statSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

import { describe, recentActivity } from './labels.mjs'

export function discover(history, state, now, collect) {
  const open = history
    .prepare(
      `
 SELECT thread_id,turn_id,started_at
 FROM thread_turns t
 WHERE status='inProgress' AND completed_at IS NULL
 AND rollout_ordinal=(SELECT max(rollout_ordinal) FROM thread_turns WHERE thread_id=t.thread_id)
 ORDER BY started_at,thread_id`,
    )
    .all()
  const activity = recentActivity(history)
  const lookup = state.prepare(`
 SELECT archived,updated_at,source='{"subagent":{"other":"guardian"}}' AS internal,substr(name,1,160) AS label,agent_nickname AS nickname,git_branch,
 CASE WHEN git_branch IS NOT NULL THEN cwd END AS repo,
 (SELECT name FROM projects WHERE projects.id=threads.project_id) AS project,
 CASE WHEN json_valid(source) THEN json_extract(source, '$.subagent.thread_spawn.parent_thread_id') END AS parent,
 CASE WHEN source LIKE '%subagent%' THEN 'Subagent'
 WHEN source='{"custom":"chatgpt"}' THEN 'Local ChatGPT'
 ELSE 'Agent' END AS role,
 CASE WHEN project_id IS NOT NULL THEN project_id
 WHEN cwd NOT LIKE '%/Documents/Codex/%' THEN cwd END AS workspace
 FROM threads WHERE id=?`)
  const agents = []
  let stale = 0,
    unavailable = 0
  for (const turn of open) {
    const info = lookup.get(turn.thread_id)
    if (!info) {
      unavailable++
      continue
    }
    if (info.archived || info.internal) continue
    const at = Math.max(info.updated_at, turn.started_at) * 1000
    if (!at || at > now + 60000) {
      unavailable++
      continue
    }
    if (now - at > 600000) {
      stale++
      continue
    }
    agents.push({
      parent: info.parent,
      thread: turn.thread_id,
      key: turn.thread_id + '/' + turn.turn_id,
      at,
      group: info.workspace,
      role: info.role,
      ...describe(info),
      ...activity(turn),
    })
  }
  const names = new Map(agents.map((agent) => [agent.thread, agent.name]))
  for (const agent of agents) {
    const parent = names.get(agent.parent)
    if (parent && parent !== 'Task title unavailable') agent.parentTitle = parent
    delete agent.thread
    delete agent.parent
  }
  const pending = new Set()
  const finished = collect?.(history, lookup, now, pending) ?? []
  return { agents, stale, unavailable, finished, pending }
}

// Open short-lived, read-only handles so a failed or replaced store can recover.
export function localActivity(now, root = join(homedir(), '.codex'), collect) {
  let history, state
  try {
    state = new DatabaseSync(join(root, 'state_5.sqlite'), { readOnly: true })
    const path = join(root, 'thread_history_1.sqlite')
    // A new profile can have state before Codex writes its first turn.
    if (!statSync(path, { throwIfNoEntry: false }) && !state.prepare('SELECT id FROM threads LIMIT 1').get())
      return { agents: [], stale: 0, unavailable: 0, waitingForTask: true }
    history = new DatabaseSync(path, { readOnly: true })
    history.exec('BEGIN')
    const data = discover(history, state, now, collect)
    if (!data.agents.length && !history.prepare('SELECT 1 FROM thread_turns LIMIT 1').get())
      data.waitingForTask = true
    return data
  } finally {
    history?.close()
    state?.close()
  }
}
