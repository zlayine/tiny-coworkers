import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { describe, recentActivity } from './labels.mjs'

// Allow only short, self-contained technical result clauses. Never quote arbitrary prose.
const vocabulary = new Set(
  (
    'a an the and for on in of to from with by at when after before new previous existing only all ' +
    'agent agents office agent sidebar dashboard mobile desktop tablet screen panel button buttons menu navigation keyboard accessibility layout spacing header footer labels label status notification notifications title titles cards card row rows list page pages view views filters filter price sorting sort search badge cart results result checkout product order orders items quantity wallet token tokens collection collections loading load error errors crash redirect redirects links link image images thumbnail thumbnails preview previews media video upload uploads cache caching requests request duplicate data fetch fetching API response query queries database worker retry retries timeout validation form fields field tests test coverage documentation docs branch project changes code patch build release README configuration config dependencies styles colors colour text copy design animation animations support fallback handling empty state dialog bug issue flow sync performance rendering responsive focus price range input inputs controls login session permissions settings site website app report reports analysis review checks monitoring tracking route routes local server hostname proxy update updates'
  )
    .toLowerCase()
    .split(' '),
)
function fact(line) {
  const text = line
    .replace(/^[-•] +/, '')
    .replaceAll('**', '')
    .replace(/[.!]$/, '')
    .trim()
  if (
    /^(?:(?:all )?\d{1,5} )?(?:tests?|checks?|unit tests|browser tests|integration tests|build|lint|type checks?|validation) (?:passed|failed|skipped|not run)$/i.test(
      text,
    )
  )
    return text + '.'
  if (
    /^(?:not (?:deployed|pushed|published|merged|tested)|no changes (?:made|pushed)|(?:tests|deployment|review|verification|browser verification|manual testing|production verification|staging verification) (?:pending|blocked|not run|not verified|still pending))$/i.test(
      text,
    )
  )
    return text + '.'
  const result =
    /^(?:I |We )?((?:Fixed|Added|Updated|Removed|Reduced|Verified|Tested|Reviewed|Implemented|Improved|Resolved|Replaced|Created|Completed|Checked|Built|Refactored|Restored|Corrected|Enabled|Disabled|Investigated|Prepared|Simplified) ([a-z ]{3,85}))$/i.exec(
      text,
    )
  if (
    !result ||
    !result[2]
      .toLowerCase()
      .split(' ')
      .every((word) => vocabulary.has(word))
  )
    return null
  return result[1][0].toUpperCase() + result[1].slice(1) + '.'
}
const topics = [
  'readability',
  'hierarchy',
  'regressions',
  'navigation',
  'layout',
  'contrast',
  'typography',
  'spacing',
  'accessibility',
  'checkout',
  'search',
  'filters',
  'performance',
  'tests',
  'mobile',
  'desktop',
  'header',
  'buttons',
  'rendering',
  'deployment',
  'pricing',
]
function mentioned(text) {
  return topics.filter((word) => new RegExp('\\b' + word + '\\b', 'i').test(text)).slice(0, 3)
}
function review(text) {
  const first = text.indexOf('{'),
    last = text.lastIndexOf('}')
  if (first >= 0 && last > first) {
    try {
      const parsed = JSON.parse(text.slice(first, last + 1))
      const score = parsed.scores?.overall
      const rated =
        Number.isFinite(score) && score >= 0 && score <= 100 && Array.isArray(parsed.findings)
      const items = rated ? parsed.findings : parsed.regressions
      if (Array.isArray(items)) {
        const count = items.length
        const focus = mentioned(JSON.stringify(items))
        const highest = ['critical', 'high', 'medium', 'low'].find((level) =>
          items.some((item) => item?.severity === level),
        )
        const lead = rated
          ? 'Overall score ' + score + ' · ' + count + ' finding'
          : 'Review lists ' + count + ' regression'
        return (
          lead +
          (count === 1 ? '.' : 's.') +
          (highest ? ' Highest severity · ' + highest + '.' : '') +
          (focus.length ? ' Topics include ' + focus.join(', ') + '.' : '')
        )
      }
    } catch {
      /* Ignore unstructured output. */
    }
  }
  const focus = mentioned(text)
  if (
    focus.length >= 2 &&
    /\b(review|reviewed|findings|desktop|mobile|recommendations)\b/i.test(text)
  ) {
    const ratings = [...new Set(text.match(/(?<![\w/.])(?:[0-9](?:\.\d)?|10)\/10(?![\w/])/g) ?? [])]
    return (
      (ratings.length ? 'Reported rating · ' + ratings.slice(0, 2).join(', ') + '. ' : '') +
      'Final report covers ' +
      focus.join(', ') +
      '.'
    )
  }
  return null
}

export function preview(text) {
  if (!text) return null
  const lines = text.split(/(?:^|\n)\s*(?:```|~~~)/)[0].split(/\n|(?<=[.!])\s+/)
  const facts = lines.map((line) => fact(line.trim())).filter(Boolean)
  const unique = [...new Set(facts)]
  const limitation = unique.find((s) => /failed|not |pending|blocked|skipped|no changes/i.test(s))
  return (
    [...unique.filter((s) => s !== limitation).slice(0, limitation ? 2 : 3), limitation]
      .filter(Boolean)
      .join(' ') || review(text)
  )
}

function finalAnswer(history) {
  return history.prepare(
    "SELECT substr(json_extract(item_json,'$.text'),1,6000) AS answer FROM thread_items WHERE thread_id=? AND turn_id=? AND item_id=? AND item_type='agentMessage'",
  )
}
export function completions(started) {
  const baseline = Math.floor(started / 1000)
  let since = baseline - 1
  let initial = true
  const seen = new Map()
  return (history, lookup, now, pending) => {
    const rows = history
      .prepare(
        `SELECT thread_id,turn_id,status,completed_at,final_agent_item_id
     FROM thread_turns WHERE completed_at>? AND status IN ('completed','failed') ORDER BY completed_at`,
      )
      .all(since)
    const getResult = finalAnswer(history)
    const activity = recentActivity(history)
    const finished = []
    for (const row of rows) {
      const key = row.thread_id + '/' + row.turn_id
      if (initial && row.completed_at === baseline) seen.set(key, row.completed_at * 1000)
      if (seen.has(key)) continue
      const info = lookup.get(row.thread_id)
      if (!info || info.archived || info.internal) continue
      const failed = row.status === 'failed'
      const result = failed
        ? null
        : getResult.get(row.thread_id, row.turn_id, row.final_agent_item_id)
      if (!failed && !result && now - row.completed_at * 1000 < 6000) {
        pending?.add(key)
        continue
      }
      const { name, nickname, project } = describe(info)
      finished.push({
        key,
        at: row.completed_at * 1000,
        role: info.role,
        name,
        nickname,
        project,
        outcome: failed ? 'Failed' : 'Completed',
        summary: preview(result?.answer),
        activityHistory: activity(row).activityHistory,
      })
    }
    for (const item of finished) seen.set(item.key, item.at)
    initial = false
    since = Math.max(baseline - 1, Math.floor(now / 1000) - 90)
    for (const [key, at] of seen) if (at <= since * 1000) seen.delete(key)
    return finished
  }
}

const reportId = (key) => createHash('sha256').update(key).digest('hex').slice(0, 32)

// Refresh previews only for unread turns already known to this inbox.
export function inbox(file) {
  let items = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
  function save(next) {
    writeFileSync(file + '.tmp', JSON.stringify(next), { mode: 0o600 })
    renameSync(file + '.tmp', file)
    items = next
  }
  return {
    list: () => items,
    recover(history) {
      if (!items.length) return
      const turns = history.prepare(
        'SELECT thread_id,turn_id,final_agent_item_id FROM thread_turns WHERE completed_at=? AND status=?',
      )
      const result = finalAnswer(history)
      const activity = recentActivity(history)
      let changed = false
      for (const item of items) {
        const failed = item.outcome === 'Failed'
        const turn = turns
          .all(item.at / 1000, failed ? 'failed' : 'completed')
          .find((t) => reportId(t.thread_id + '/' + t.turn_id) === item.id)
        if (!turn) continue
        if (!item.activityHistory) {
          item.activityHistory = activity(turn).activityHistory
          changed = true
        }
        if (failed) continue
        const summary = preview(
          result.get(turn.thread_id, turn.turn_id, turn.final_agent_item_id)?.answer,
        )
        if (summary && summary !== item.summary) {
          item.summary = summary
          changed = true
        }
      }
      if (changed) save(items)
    },
    add(reports) {
      if (!reports.length) return
      const additions = reports
        .map(
          ({
            key,
            at,
            avatar,
            name,
            nickname,
            workspace,
            role,
            summary,
            outcome,
            parentTitle,
            activityHistory,
          }) => ({
            id: reportId(key),
            at,
            avatar,
            name,
            nickname,
            workspace,
            role,
            summary,
            outcome,
            parentTitle,
            activityHistory,
          }),
        )
        .filter((item) => !items.some((previous) => previous.id === item.id))
      if (additions.length) save([...additions.reverse(), ...items])
    },
    ack(target) {
      // New arrivals are prepended. Never include them in an earlier click.
      const through = target.startsWith('through:')
      const id = through ? target.slice('through:'.length) : target
      const index = items.findIndex((item) => item.id === id)
      if (index === -1) return !through
      save(through ? items.slice(0, index) : items.filter((item) => item.id !== id))
      return true
    },
  }
}
