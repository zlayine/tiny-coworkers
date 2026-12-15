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
  ['commandExecution', ['Running a command', 'Ran a command']],
  ['fileChange', ['Editing files', 'Edited files']],
  ['agentMessage', ['Writing a response', 'Posted an update']],
  ['mcpToolCall', ['Using a connected tool', 'Used a connected tool']],
  ['webSearch', ['Searching the web', 'Searched the web']],
  ['imageView', ['Viewing an image', 'Viewed an image']],
  ['subAgentActivity', ['Coordinating subagents', 'Coordinated subagents']],
  ['plan', ['Updating the plan', 'Updated the plan']],
])
const details = new Map([
  ['read', ['Reading files', 'Read files']],
  ['search', ['Searching files', 'Searched files']],
  ['listFiles', ['Listing files', 'Listed files']],
  ['query-docs', ['Checking documentation', 'Checked documentation']],
  ['resolve-library-id', ['Looking up a library', 'Looked up a library']],
  ['wait_threads', ['Waiting for agents', 'Checked agent progress']],
  ['list_threads', ['Checking threads', 'Checked threads']],
  ['read_thread', ['Reading a thread', 'Read a thread']],
  ['send_message_to_thread', ['Coordinating work', 'Sent a thread update']],
  ['capture_screen_context', ['Checking the screen', 'Checked the screen']],
])
function activityEvent(item) {
  const labels = details.get(item.action) ?? actions.get(item.item_type)
  return {
    label: labels[item.completed_at_ms == null ? 0 : 1],
    at: item.completed_at_ms ?? item.started_at_ms,
  }
}
export function recentActivity(history) {
  const lookup = history.prepare(`SELECT item_type,started_at_ms,completed_at_ms,
 CASE
 WHEN item_type='commandExecution' AND json_valid(item_json) THEN json_extract(item_json,'$.commandActions[0].type')
 WHEN item_type='mcpToolCall' AND json_valid(item_json) THEN json_extract(item_json,'$.tool')
 END AS action
 FROM thread_items WHERE thread_id=? AND turn_id=?
 AND item_type IN (${Array(actions.size).fill('?').join(',')})
 ORDER BY rollout_ordinal DESC LIMIT 20`)
  return (turn) => {
    const activityHistory = lookup
      .all(turn.thread_id, turn.turn_id, ...actions.keys())
      .map(activityEvent)
    const latest = activityHistory[0]
    return {
      activity: latest?.label ?? null,
      activityAt: latest?.at,
      activityHistory,
    }
  }
}
