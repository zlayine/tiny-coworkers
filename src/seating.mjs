// Browser IDs are local sequence numbers, never thread or turn IDs.
export function office() {
  let serial = 0,
    project = 0
  const projects = new Map()
  const people = new Map()
  // A final message may be recorded a few seconds after a desk clears.
  const departing = new Map()
  let seats = Array(12).fill(null)
  return ({ agents, stale, unavailable, finished = [], pending }, now) => {
    for (const [key, item] of departing) if (now >= item.expires) departing.delete(key)
    const reports = finished.map((report) => {
      const agent = people.get(report.key)
      return {
        ...report,
        avatar: agent?.avatar ?? departing.get(report.key)?.avatar ?? serial++ % 12,
        parentTitle: agent?.parentTitle,
        workspace: agent?.workspace ?? report.project ?? report.role,
      }
    })
    const incoming = new Set(agents.map((a) => a.key))
    const groups = new Set(agents.map((a) => a.group))
    for (const [key, person] of people) {
      if (incoming.has(key)) continue
      const ended = pending?.has(key) || finished.some((item) => item.key === key)
      const exit = ended && seats.includes(key) ? person.id : null
      departing.set(key, { avatar: person.avatar, exit, expires: now + 12000 })
      people.delete(key)
    }
    for (const group of projects.keys()) if (!groups.has(group)) projects.delete(group)
    for (const {
      key,
      group,
      at,
      name,
      ticket,
      role,
      project: projectName,
      nickname,
      branch,
      activity,
      activityAt,
      activityHistory,
      parentTitle,
    } of agents) {
      if (group && !projects.has(group)) projects.set(group, ++project)
      const id = people.get(key)?.id ?? ++serial
      const workspace = projectName ?? (group ? 'Project ' + projects.get(group) : 'Standalone')
      people.set(key, {
        id,
        avatar: (id - 1) % 12,
        at,
        workspace,
        name,
        ticket,
        role,
        nickname,
        branch,
        activity,
        activityAt,
        activityHistory,
        parentTitle,
      })
    }
    // Map order gives earlier arrivals priority without moving seated agents.
    seats = seats.map((key) => (people.has(key) ? key : null))
    const waiting = [...people.keys()].filter((key) => !seats.includes(key))
    seats = seats.map((key) => key ?? waiting.shift() ?? null)
    return {
      now,
      stale,
      unavailable,
      finished: reports,
      departures: [...departing.values()].map((item) => item.exit).filter(Boolean),
      seats: seats.map((key) => people.get(key) ?? null),
      overflow: waiting.map((key) => people.get(key)),
    }
  }
}
