import { progress } from './progress.mjs'
import { commandEvent, fileAction } from './activity.mjs'

// Only the dedicated name field is eligible. Codex's "title" may contain the prompt.
const sensitive =
  /(?:[\\/@=:`<>\n\r]|\b(?:secret|private|password|passphrase|credentials?|bearer|apikey|api[ _-]?key|address|phone|email|personal|patient|salary|passport|customer|contact|ssn|seed phrase)\b|\b(?:sk|ghp|github_pat|xox[baprs]|pk)[_-]|[\w-]{32,}|(?:\d[. ()+-]*){8}|\b[\w.-]+\.(?:com|org|net|io|dev|app)\b)/i
const person = /\b[A-Z][a-z]{2,} [A-Z][a-z]{2,}\b/
const technical =
  /\b(?:Tiny Coworkers|Office|Codex|Agent|Agents|Review|Build|Check|Update|Fix|Implement|Voice|Chat|Design|Setup|Dashboard|Search|Testing|Deploy|Add|Create|Improve|Test|Configure|Mobile|Web|App|Project|GitHub|Chrome|Local|Development|Frontend|Backend|Linear|React|Next|Server|Explore|Cart|Payment|Wallet|Collection|Token|Filter|Page|Site|Navigation|Desktop|Browser|Checkout|Settings|Management)\b/g

function safeName(value) {
  if (!value || sensitive.test(value) || person.test(value.replace(technical, ' '))) return null
  const text = value.trim().replace(/\s+/g, ' ')
  if (!text || /^(?:new (?:thread|chat)|untitled|subagent|agent)$/i.test(text)) return null
  return text.length > 96 ? text.slice(0, 95).trimEnd() + '…' : text
}
function safeSlug(value) {
  return /^[a-zA-Z][a-zA-Z0-9_.-]{1,35}$/.test(value ?? '') && !sensitive.test(value) ? value : null
}
function safeBranch(value) {
  if (
    !value ||
    value.length > 68 ||
    !/^(?:feat(?:ure)?|bugfix|fix|chore|refactor|task|hotfix|codex|test|docs)\//i.test(value)
  )
    return null
  return value.split('/').every(safeSlug) ? value : null
}
function ticketKey(text) {
  const refs = text.match(/\b[A-Z][A-Z0-9]{1,8}-[1-9]\d{0,6}\b/g) ?? []
  const keys = new Set(
    refs.filter((ref) => !/^(GPT|ISO|CVE|RFC|HTTP|UTF|SHA|AES|TLS|PCI|SOC|COVID|ISBN)-/.test(ref)),
  )
  return keys.size === 1 ? [...keys][0] : null
}

export function describe(info) {
  const name = safeName(info.label)
  const nickname =
    info.role === 'Subagent' && /^[A-Za-z][A-Za-z-]{1,20}$/.test(info.nickname ?? '')
      ? safeSlug(info.nickname)
      : null
  const repo = info.git_branch && info.workspace ? safeSlug(info.repo?.split('/').at(-1)) : null
  const project = safeSlug(info.project) ?? repo
  const branch = safeBranch(info.git_branch)
  return {
    name: name ?? 'Task title unavailable',
    nickname,
    project,
    branch,
    ticket: ticketKey(name ?? ''),
  }
}

const actions = new Map([
  ['commandExecution', []],
  ['fileChange', ['Editing files', 'Edited files']],
  ['agentMessage', []],
  ['mcpToolCall', []],
  ['webSearch', ['Searching the web', 'Searched the web']],
  ['imageView', ['Viewing an image', 'Viewed an image']],
  ['subAgentActivity', ['Coordinating subagents', 'Coordinated subagents']],
  ['plan', ['Updating the plan', 'Updated the plan']],
])
const fileCommands = new Map([
  ['read', ['Reading files', 'Read files']],
  ['search', ['Searching files', 'Searched files']],
  ['listFiles', ['Listing files', 'Listed files']],
])
const tools = new Map([
  ['query-docs', ['Checking documentation', 'Checked documentation']],
  ['resolve-library-id', ['Looking up a library', 'Looked up a library']],
  ['wait_threads', ['Waiting for agents', 'Checked agent progress']],
  ['list_threads', ['Checking threads', 'Checked threads']],
  ['read_thread', ['Reading a thread', 'Read a thread']],
  ['send_message_to_thread', ['Coordinating work', 'Sent a thread update']],
  ['capture_screen_context', ['Checking the screen', 'Checked the screen']],
])
function activityEvent(item) {
  const done = item.completed_at_ms != null
  const at = item.completed_at_ms ?? item.started_at_ms
  const index = Number(done)
  const fallback = actions.get(item.item_type)[index]
  if (item.item_type === 'agentMessage') {
    const label = done && progress(item.commentary)
    return label ? { label, update: true, at } : null
  }
  if (item.item_type === 'commandExecution') {
    const event = commandEvent(item, done, fileCommands.get(item.action)?.[index])
    return event && { ...event, at }
  }
  if (item.item_type === 'fileChange') return { label: fileAction(item, done) ?? fallback, at }
  const label = tools.get(item.action)?.[index] ?? fallback
  return label ? { label, at } : null
}
function story(events) {
  // A progress note describes the work. Attach the most recent observed
  // action since that note, without inferring why a command was issued.
  const notes = []
  let action
  for (const event of events) {
    if (!event.update) {
      action ??= event
      continue
    }
    if (event.label !== notes.at(-1)?.label) notes.push(action ? { ...event, action } : event)
    action = undefined
  }
  if (notes.length) return notes.slice(0, 20)
  return events
    .filter((event, i) => {
      const last = events[i - 1]
      return (
        event.label !== last?.label || event.tool !== last.tool || event.exitCode !== last.exitCode
      )
    })
    .slice(0, 20)
}
export function recentActivity(history) {
  const lookup = history.prepare(`SELECT item_type,started_at_ms,completed_at_ms,
 CASE WHEN item_type='agentMessage' AND json_extract(data,'$.phase')='commentary'
 THEN substr(json_extract(data,'$.text'),1,1000) END AS commentary,
 CASE item_type WHEN 'commandExecution' THEN json_extract(data,'$.commandActions[0].type')
 WHEN 'mcpToolCall' THEN json_extract(data,'$.tool') END AS action,
 CASE WHEN item_type='commandExecution' THEN substr(coalesce(json_extract(data,'$.commandActions[0].command'),json_extract(data,'$.command')),1,512) END AS command,
 CASE item_type WHEN 'commandExecution' THEN substr(json_extract(data,'$.commandActions[0].name'),1,128)
 WHEN 'fileChange' THEN substr(json_extract(data,'$.changes[0].path'),-128) END AS path,
 json_extract(data,'$.durationMs') AS duration, json_extract(data,'$.exitCode') AS code,
 json_array_length(data,'$.changes') AS total, json_extract(data,'$.changes[0].kind.type') AS kind
 FROM (SELECT item_type,started_at_ms,completed_at_ms,
 CASE WHEN item_type IN ('commandExecution','fileChange','mcpToolCall','agentMessage') AND json_valid(item_json) THEN item_json END AS data
 FROM thread_items WHERE thread_id=? AND turn_id=?
 AND item_type IN (${Array(actions.size).fill('?').join(',')})
 ORDER BY rollout_ordinal DESC LIMIT 60)`)
  return (turn) => {
    const events = lookup
      .all(turn.thread_id, turn.turn_id, ...actions.keys())
      .map(activityEvent)
      .filter(Boolean)
    const activityHistory = story(events)
    const latest = activityHistory[0]
    return {
      activity: latest?.label ?? null,
      activityAt: latest?.at,
      activityHistory,
    }
  }
}
