import { station, decorate, standing, setLight, walker, resetCatActivities } from './art.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('#task')
const capacity = 12
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const report = $('#report')
const resultHistory = $('#result-history')
const cards = new Map()
let lastAcknowledged = 0
let chosen,
  unread = [],
  confirming = false
function summary(update) {
  return (
    update.summary ||
    (update.outcome === 'Failed'
      ? 'Turn failed. No safe error detail available.'
      : 'Turn ended. No safe result preview available.')
  )
}
function owner(update) {
  return [...new Set([update.nickname, update.role, update.workspace])].filter(Boolean).join(' · ')
}
function openReport(update) {
  chosen = update.id
  $('#read-error').textContent = ''
  $('#portrait').replaceChildren(standing(update.avatar))
  $('#result-owner').textContent = owner(update)
  const completed = document.createElement('time')
  updateActivityTime(completed, update.at)
  $('#result-time').replaceChildren(update.outcome + ' · ', completed)
  $('#result-name').textContent = update.name
  $('#result-parent').textContent = update.parentTitle
    ? 'Parent thread · ' + update.parentTitle
    : ''
  $('#result-body').textContent = summary(update)
  const events = update.activityHistory ?? []
  $('#result-activity').hidden = privacy.checked
  $('#result-scope').textContent = events.length ? 'This turn · Newest first' : 'No recorded activity for this turn'
  resultHistory.hidden = !events.length
  resultHistory.replaceChildren(...events.map(activityRow))
  report.showModal()
  report.scrollTop = resultHistory.scrollTop = 0
}
function card(update) {
  const button = document.createElement('button')
  button.className = 'arrival'
  button.innerHTML = `
    <span class="speech">
      <span class="finished-meta"><time></time><span class="who"></span></span>
      <b></b><span class="excerpt"></span>
    </span>`
  button.prepend(standing(update.avatar))
  button.querySelector('.who').textContent = update.nickname || update.workspace || update.role
  updateActivityTime(button.querySelector('time'), update.at)
  button.querySelector('b').textContent =
    update.name === 'Task title unavailable' && !update.parentTitle ? update.outcome : subject(update)
  button.querySelector('.excerpt').textContent = summary(update)
  button.onclick = () => openReport(update)
  return button
}
const reports = $('#reports')
const compactReports = matchMedia('(max-width: 680px)')
function reportIndex() {
  if (!compactReports.matches || !reports.clientWidth) return 0
  return Math.max(0, Math.round(reports.scrollLeft / reports.clientWidth))
}
function updatePosition() {
  const total = unread.length
  const paged = compactReports.matches && total > 1
  $('#previous').hidden = $('#next').hidden = !paged
  const position = Math.min(total, reportIndex() + 1)
  const count = paged ? position + ' / ' + total : String(total)
  const badge = $('#unread')
  if (badge.textContent === count) return
  badge.textContent = count
  badge.setAttribute(
    'aria-label',
    paged ? 'Result ' + position + ' of ' + total + ' unread' : total + ' unread',
  )
  $('#previous').setAttribute('aria-disabled', String(position <= 1))
  $('#next').setAttribute('aria-disabled', String(position >= total))
}
function moveResult(step) {
  const index = reportIndex() + step
  if (reports.children[index]) reports.scrollLeft = index * reports.clientWidth
}
$('#previous').onclick = () => moveResult(-1)
$('#next').onclick = () => moveResult(1)
reports.onscroll = () => {
  if (compactReports.matches) updatePosition()
}
compactReports.onchange = updatePosition
function renderUpdates(updates) {
  if (confirming) return
  unread = updates
  if (report.open) refreshAges(report)
  refreshAges(reports)
  for (const [id, button] of cards) {
    if (!updates.some((item) => item.id === id)) {
      button.remove()
      cards.delete(id)
      if (chosen === id && report.open) report.close()
    }
  }
  for (const update of [...updates].reverse()) {
    if (cards.has(update.id)) continue
    const button = card(update)
    cards.set(update.id, button)
    reports.prepend(button)
  }
  if (!updates.length) {
    $('#all-error').textContent = ''
    if (!autoFinished.checked) collapsed = true
  }
  showSidebar()
  updatePosition()
}
const lamp = $('#lamp')
const daylight = $('#daylight')
const privacy = $('#privacy')
const defaultView = $('#default-view')
const autoFinished = $('#auto-finished')
const motion = $('#agent-motion')
const excluded = new Set()
let source,
  results = []
const firstManual = 14 // Leave room for the clock at the start of the track.
let collapsed = false
try {
  privacy.checked = localStorage.getItem('office.privacy') === 'true'
  defaultView.value = localStorage.getItem('office.view') === 'list' ? 'list' : 'floor'
  autoFinished.checked = localStorage.getItem('office.finished.auto') !== 'false'
  motion.checked = localStorage.getItem('office.motion') !== 'false'
  const style = localStorage.getItem('office.lamp')
  if ([...lamp.options].some((option) => option.value === style)) lamp.value = style
  collapsed = localStorage.getItem('office.finished.closed') === 'true'
  const level = Number(localStorage.getItem('office.daylight'))
  if (Number.isInteger(level) && level >= firstManual && level <= 100) daylight.value = level
  const projects = JSON.parse(localStorage.getItem('office.excluded') || '[]')
  if (Array.isArray(projects))
    for (const name of projects) if (typeof name === 'string') excluded.add(name)
} catch {
  // Storage is optional in private browsing.
}
if (!autoFinished.checked) collapsed = true
function showSidebar() {
  const open = unread.length > 0 && !collapsed
  $('#waiting').hidden = !unread.length
  $('#waiting').inert = !open
  $('.room').classList.toggle('waiting', !!unread.length)
  $('.room').classList.toggle('closed', collapsed)
  const reopen = $('#reopen')
  reopen.hidden = !unread.length || open
  reopen.setAttribute('aria-label', 'Show finished agents, ' + unread.length + ' unread')
  reopen.querySelector('span').textContent = unread.length
}
function remember(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Keep the preference for this page only.
  }
}
function setCollapsed(close) {
  collapsed = close
  remember('office.finished.closed', String(close))
  showSidebar()
}
function toggleSidebar(close) {
  setCollapsed(close)
  $(close ? '#reopen' : '#hide-finished').focus()
}
$('#hide-finished').onclick = () => toggleSidebar(true)
$('#reopen').onclick = () => toggleSidebar(false)
$('#dismiss').onclick = () => report.close()
report.onclose = () => {
  if (report.open) return
  resultHistory.replaceChildren()
  $('#result-activity').hidden = true
  chosen = undefined
  $('#portrait').replaceChildren()
  for (const field of report.querySelectorAll('p,strong,h2')) field.textContent = ''
}
$('#ack').onclick = () => acknowledge(false)
$('#ack-all').onclick = () => acknowledge(true)
async function acknowledge(all) {
  const id = all ? unread[0]?.id : chosen
  if (!id || confirming) return
  const error = $(all ? '#all-error' : '#read-error')
  error.textContent = ''
  confirming = true
  $('#ack').disabled = $('#ack-all').disabled = true
  reports.inert = true
  try {
    // A queue-wide acknowledgement would also consume filtered projects.
    const read = new Set(all ? unread.map((item) => item.id) : [id])
    const targets = all && !excluded.size ? ['through:' + id] : read
    for (const target of targets) {
      const response = await fetch('/ack', {
        method: 'POST',
        headers: { 'X-Office-Ack': target },
        signal: AbortSignal.timeout(4000),
      })
      if (response.status !== 204) throw new Error()
    }
    confirming = false
    lastAcknowledged++
    results = results.filter((item) => !read.has(item.id))
    renderUpdates(visibleResults())
    reports.inert = false
    if (!report.open) {
      const target = reports.children[reportIndex()] ?? $('#live')
      target.focus()
    }
  } catch {
    if (all || chosen === id) error.textContent = 'Could not mark as read. Please try again.'
  } finally {
    confirming = false
    reports.inert = false
    $('#ack').disabled = $('#ack-all').disabled = false
    if (all) poll()
  }
}

let revision,
  selectedId,
  snapshot,
  lastCheck,
  frame = 0,
  pending = false
const agents = () => (snapshot ? [...snapshot.seats.filter(Boolean), ...snapshot.overflow] : [])

const historyList = $('#history')
let displayedHistory
const calendar = new Intl.DateTimeFormat([], { dateStyle: 'full', timeStyle: 'medium' })
const relative = new Intl.RelativeTimeFormat('en')
function activityAge(at) {
  const minutes = Math.floor((Date.now() - at) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), 'hour')
  return relative.format(-Math.floor(minutes / 1440), 'day')
}
function updateActivityTime(time, at) {
  if (!Number.isFinite(at) || !Number.isFinite(new Date(at).getTime())) {
    time.removeAttribute('datetime')
    time.removeAttribute('title')
    time.textContent = ''
    return
  }
  const stamp = new Date(at).toISOString()
  if (time.dateTime !== stamp) {
    time.dateTime = stamp
    time.title = calendar.format(at)
  }
  const age = activityAge(at)
  if (time.textContent !== age) time.textContent = age
}
function activityRow({ label, at }) {
  const row = document.createElement('li')
  const description = document.createElement('span')
  description.textContent = label
  const time = document.createElement('time')
  updateActivityTime(time, at)
  row.append(description, time)
  return row
}
function refreshAges(list) {
  for (const time of list.querySelectorAll('time[datetime]'))
    updateActivityTime(time, Date.parse(time.dateTime))
}
function showHistory(agent) {
  const events = agent.activityHistory?.length
    ? agent.activityHistory
    : [{ label: recent(agent), at: agent.activityAt }]
  const signature = JSON.stringify(events)
  if (signature === displayedHistory) {
    // Refresh ages on the normal poll without resetting the scroll position.
    refreshAges(historyList)
    return
  }
  displayedHistory = signature
  $('#activity').hidden = false
  $('#history-title').textContent = events[0]?.update ? 'Agent updates' : 'Activity history'
  $('#history-scope').textContent = 'This turn · Newest first'
  historyList.replaceChildren(...events.map(activityRow))
}
function clearDetails() {
  selectedId = undefined
  displayedHistory = undefined
  $('#activity').hidden = true
  historyList.replaceChildren()
  historyList.scrollTop = 0
  for (const selector of ['#kicker', '#title', '#details']) $(selector).textContent = ''
}
function updateDetails() {
  $('#coverage').hidden = selectedId !== undefined
  if (selectedId === undefined) {
    $('#kicker').textContent = lastCheck
      ? 'Last synced · ' + new Date(lastCheck).toLocaleTimeString()
      : 'Coverage'
    $('#title').textContent = snapshot ? 'Local Codex activity' : 'Local status unavailable'
    $('#sync-warning').textContent = !snapshot
      ? 'Waiting to reconnect to the local service.'
      : snapshot.stale || snapshot.unavailable
        ? 'Excluded from the count · ' + snapshot.stale + ' stale, ' + snapshot.unavailable + ' unavailable'
        : ''
    if (snapshot?.waitingForTask)
      $('#sync-warning').textContent = 'Start a task in local Codex. A coworker will appear here automatically.'
    return
  }
  const agent = agents().find((a) => a.id === selectedId)
  if (!agent) {
    dialog.close()
    clearDetails()
    return
  }

  $('#kicker').textContent = ['Thread', agent.nickname, agent.role, agent.workspace]
    .filter(Boolean)
    .join(' · ')
  $('#title').textContent = agent.name
  $('#details').textContent = [
    agent.parentTitle && 'Parent thread · ' + agent.parentTitle,
    agent.ticket && 'Ticket · ' + agent.ticket,
    agent.branch && 'Branch · ' + agent.branch,
  ]
    .filter(Boolean)
    .join('\n')
  showHistory(agent)
}
function subject(agent) {
  if (agent.name === 'Task title unavailable' && agent.parentTitle)
    return 'Parent · ' + agent.parentTitle
  return agent.name
}
function recent(agent) {
  return agent.activity || 'Started working'
}
function inspect(id) {
  selectedId = id
  updateDetails()
  dialog.showModal()
}
dialog.onclose = () => {
  if (!dialog.open) clearDetails()
}
$('#live').onclick = () => inspect()
$('#close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog && !dialog.matches(':hover')) dialog.close()
}

function label(container, agent) {
  let button = container.querySelector('.label')
  if (!button) {
    button = document.createElement('button')
    button.className = 'label'
    button.innerHTML = `
      <span class="meta"><strong></strong> <span class="project"></span> <span class="ticket"></span></span>
      <b></b>
      <span class="progress"><i></i><span class="recent"></span></span>
      <span class="full"><span></span><time></time></span>`
    container.append(button)
  }
  button.onclick = () => inspect(agent.id)
  button.querySelector('strong').textContent = agent.nickname ?? ''
  button.querySelector('.project').textContent = agent.workspace
  button.querySelector('.ticket').textContent = agent.ticket ?? ''
  button.querySelector('b').textContent = subject(agent)
  button.querySelector('.recent').textContent = recent(agent)
  const time = button.querySelector('.full time')
  updateActivityTime(time, agent.activityAt)
  button.querySelector('.full span').textContent = [
    agent.role === 'Subagent' && !agent.nickname
      ? 'Subagent name unavailable'
      : agent.role !== 'Agent' && agent.role,
    agent.parentTitle && agent.name !== 'Task title unavailable' && 'Parent · ' + agent.parentTitle,
    agent.branch && 'Branch · ' + agent.branch,
    recent(agent) + (time.textContent ? ' · ' : ''),
  ]
    .filter(Boolean)
    .join('\n')
}
const agentLights = new Map()
function currentLight(desk) {
  return agentLights.get(desk.agent?.id) ?? lamp.selectedOptions[0]
}
function nextLight(desk) {
  return lamp.options[(currentLight(desk).index + 1) % lamp.options.length]
}
function drawDesk(desk) {
  desk.sprite.draw(desk.entry ? null : desk.agent, frame, currentLight(desk).value)
}
function deskElement() {
  const el = document.createElement('div')
  el.className = 'desk'
  return el
}
const desks = Array.from({ length: capacity }, (_, index) => {
  const el = deskElement()
  const sprite = station(index)
  sprite.draw(null, 0)
  const scene = document.createElement('div')
  scene.className = 'station'
  scene.append(sprite.el)
  el.append(scene)
  const light = document.createElement('button')
  light.className = 'light-switch'
  const desk = { el, sprite, scene, light, number: index + 1 }
  light.onclick = () => {
    if (!desk.agent) return
    agentLights.set(desk.agent.id, nextLight(desk))
    syncLamp(desk)
    drawDesk(desk)
  }
  $('section').append(el)
  return desk
})
const departures = $('#departures')
function arrivalDelay(seat, room, arrivals) {
  // Let coworkers walking farther into the same aisle pass first.
  const center = room.left + room.width / 2
  const offset = seat.left + seat.width / 2 - center
  return arrivals.filter((other) => {
    const next = other.left + other.width / 2 - center
    return other.top === seat.top && next * offset > 0 && Math.abs(next) < Math.abs(offset)
  }).length * 420
}
function walk(desk, agent, arrivals) {
  const entering = Boolean(arrivals)
  if (!motion.checked || reduced.matches || document.hidden || $('main').classList.contains('list'))
    return
  const { el, draw } = walker(agent.avatar)
  if (entering) desk.entry = el
  const seat = desk.el.getBoundingClientRect()
  const room = departures.getBoundingClientRect()
  const direction = seat.left + seat.width / 2 < room.left + room.width / 2 ? -1 : 1
  const start = performance.now() + (entering ? arrivalDelay(seat, room, arrivals) : 0)
  departures.append(el)
  function finish() {
    el.remove()
    if (desk.entry !== el) return
    desk.entry = null
    paintDesk(desk)
  }
  function step(now) {
    const sprite = desk.sprite.el.getBoundingClientRect()
    if (!sprite.width || reduced.matches || document.hidden || !el.isConnected) return finish()
    const bounds = departures.getBoundingClientRect()
    const scale = sprite.width / 110
    const origin = sprite.left - bounds.left + 34 * scale
    const edge = direction < 0 ? -30 * scale : bounds.width + 30 * scale
    const duration = Math.min(2200, Math.max(900, Math.abs(edge - origin) * 4))
    // Reverse the same path for arrivals, then settle into the chair.
    const age = Math.max(0, now - start)
    const elapsed = entering ? duration + 460 - age : age
    if (elapsed < 0 || elapsed > duration + 460) return finish()
    const rise = Math.min(1, Math.max(0, (elapsed - 60) / 310))
    const progress = Math.max(0, (elapsed - 460) / duration)
    // Step back into the aisle before crossing behind the other stations.
    const back = Math.min(1, Math.max(0, (elapsed - 310) / 300))
    const size = scale * (1 - 0.12 * back)
    const x = origin + (edge - origin) * progress - 27 * size
    const y = sprite.bottom - bounds.top - (4 + 15 * back) * scale - 74 * size
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${size})`
    const facing = entering ? -direction : direction
    draw(rise, rise < 1 ? 1 : facing, progress * duration * (entering ? -0.015 : 0.015))
    requestAnimationFrame(step)
  }
  step(start)
}
function paintDesk(desk) {
  syncLamp(desk)
  drawDesk(desk)
}
function seat(desk, agent, arrivals) {
  const old = desk.agent
  const changed = old?.id !== agent?.id
  if (!changed && !agent) return false
  if (changed) {
    if (desk.entry) {
      desk.entry.remove()
      desk.entry = null
    } else if (old && snapshot?.departures?.includes(old.id)) walk(desk, old)
    desk.el.querySelector('.label')?.remove()
    if (arrivals) walk(desk, agent, arrivals)
  }
  desk.agent = agent
  if (agent) {
    desk.el.dataset.state = 'working'
    label(desk.el, agent)
  } else delete desk.el.dataset.state
  if (changed) paintDesk(desk)
  return changed
}
const extraRows = new Map()
function showOverflow(overflow) {
  const extra = $('#extra')
  extra.hidden = !overflow.length
  extra.textContent = '+' + overflow.length + ' in list'
  for (const [id, row] of extraRows)
    if (!overflow.some((a) => a.id === id)) {
      row.remove()
      extraRows.delete(id)
    }
  for (const agent of overflow) {
    if (!extraRows.has(agent.id)) {
      const row = deskElement()
      row.dataset.state = 'working'
      $('#overflow').append(row)
      extraRows.set(agent.id, row)
    }
    label(extraRows.get(agent.id), agent)
  }
}
function updateClock(sky) {
  if (!sky) return
  const now = new Date(snapshot.now)
  const clock = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const day = now.toLocaleDateString([], { month: 'short', day: 'numeric' })
  $('#local-time').textContent = day + ' · ' + clock
  $('#local-time').dateTime = now.toISOString()
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const origin = sky.approximate ? 'UTC offset estimate' : 'Time zone reference city'
  $('#sun-info').textContent =
    day +
    ' · ' +
    clock +
    ' · ' +
    zone +
    '\n' +
    sky.phase[0].toUpperCase() +
    sky.phase.slice(1) +
    ' · Sun ' +
    sky.altitude +
    '° · ' +
    origin
}

const skies = [
  { phase: 'day', progress: 55, altitude: 50 },
  { phase: 'evening', progress: 66, altitude: 10 },
  { phase: 'dusk', progress: 74, altitude: 1 },
  { phase: 'night', progress: 90, altitude: -25 },
]
let position, target, automatic, animation, lampsOn
function syncLamp(desk) {
  if (!desk.entry && desk.agent && lampsOn) {
    desk.light.title = 'Switch this light to ' + nextLight(desk).text
    desk.light.setAttribute(
      'aria-label',
      'Desk ' + desk.number + ' · ' + currentLight(desk).text + ' · ' + desk.light.title,
    )
    if (!desk.light.isConnected) desk.scene.append(desk.light)
  } else desk.light.remove()
}
function paintSky() {
  const i = Math.floor(position)
  const palette = (index) =>
    !daylight.valueAsNumber && index === target ? automatic : skies[index]
  lampsOn = setLight(palette(i), palette(i + 1), position - i)
  for (const desk of desks) {
    drawDesk(desk)
    syncLamp(desk)
  }
  decorate()
}

function selectSky(animate) {
  const value = daylight.valueAsNumber
  const manual = ((value - firstManual) * 3) / (100 - firstManual)
  const mode = !value ? 'Automatic' : manual < 1 ? 'Light' : manual < 2.5 ? 'Sunset' : 'Dark'
  daylight.setAttribute('aria-valuetext', mode)
  $('#sky-mode').textContent = mode
  if (!value && !automatic) {
    cancelAnimationFrame(animation)
    animation = undefined
    return
  }
  target = value
    ? manual
    : automatic.altitude < 0
      ? 3
      : { day: 0, morning: 1, evening: 1, dusk: 2, dawn: 2 }[automatic.phase]
  if (!animate || reduced.matches || position === undefined || position === target) {
    cancelAnimationFrame(animation)
    animation = undefined
    position = target
    paintSky()
    return
  }
  if (animation) return
  let previous = performance.now()
  function step(now) {
    const delta = target - position
    const elapsed = Math.min(42, Math.max(0, now - previous))
    previous = now
    const distance = Math.min(0.004, Math.abs(delta) / 70) * elapsed
    position = Math.abs(delta) < 0.008 ? target : position + Math.sign(delta) * distance
    paintSky()
    animation = position !== target ? requestAnimationFrame(step) : undefined
  }
  animation = requestAnimationFrame(step)
}
daylight.oninput = () => {
  // Skip the width of the clock box with a single keyboard step.
  if (daylight.valueAsNumber < firstManual) daylight.value = 0
  remember('office.daylight', daylight.value)
  selectSky(true)
}
daylight.onkeydown = (event) => {
  if (!daylight.valueAsNumber && ['ArrowRight', 'ArrowUp'].includes(event.key)) {
    event.preventDefault()
    daylight.value = firstManual
    daylight.oninput()
  }
}
function updateSky(sky) {
  updateClock(sky)
  const changed =
    sky &&
    (sky.phase !== automatic?.phase ||
      sky.progress !== automatic?.progress ||
      sky.altitude !== automatic?.altitude)
  if (sky) automatic = sky
  if (position === undefined || (!daylight.valueAsNumber && changed && !animation)) selectSky(false)
}
lamp.onchange = applyLamp
function applyLamp() {
  remember('office.lamp', lamp.value)
  if (position !== undefined) paintSky()
}
const included = (item) => !excluded.has(item.workspace)
function visibleResults() {
  const visible = results.filter(included)
  if (!privacy.checked) return visible
  return visible.map(({ id, avatar, outcome, at }) => ({
    id,
    avatar,
    outcome,
    at,
    workspace: 'Private',
    name: 'Private task',
    summary: 'Result hidden in privacy mode.',
  }))
}
function visibleOffice() {
  if (!source) return
  const seats = source.seats.map((item) => (item && included(item) ? item : null))
  const overflow = source.overflow.filter(included)
  // Use vacant seats for matching overflow agents before leaving anyone in the list.
  for (let i = 0; i < seats.length && overflow.length; i++)
    if (!seats[i]) seats[i] = overflow.shift()
  function display(agent) {
    if (!privacy.checked || !agent) return agent
    const { id, avatar, at, role } = agent
    return {
      id,
      avatar,
      at,
      role,
      workspace: 'Private',
      name: role + ' ' + id,
      activity: 'Working',
    }
  }
  return { ...source, seats: seats.map(display), overflow: overflow.map(display) }
}
let projectSignature
function projectOptions() {
  const options = $('#project-options')
  const people = [...(source?.seats ?? []), ...(source?.overflow ?? []), ...results]
  const names = privacy.checked
    ? []
    : [...new Set(people.map((item) => item?.workspace).filter(Boolean))].sort()
  const signature = JSON.stringify([privacy.checked, names])
  if (signature !== projectSignature) {
    projectSignature = signature
    options.replaceChildren()
    if (!names.length)
      options.textContent = privacy.checked
        ? 'Project names are hidden in privacy mode.'
        : 'Projects appear here when agents work or finish.'
    for (const name of names) {
      const label = document.createElement('label')
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.value = name
      input.onchange = () => {
        if (input.checked) excluded.delete(name)
        else excluded.add(name)
        applyFilters()
      }
      label.append(input, name)
      options.append(label)
    }
  }
  for (const input of options.querySelectorAll('input')) input.checked = !excluded.has(input.value)
  $('#filter-status').textContent = excluded.size ? excluded.size + ' hidden' : 'All'
  $('#show-all').hidden = !excluded.size
  $('#settings').classList.toggle('filtered', !!excluded.size)
  const settingsLabel = excluded.size ? 'Office settings · Project filters on' : 'Office settings'
  $('#settings').title = settingsLabel
  $('#settings').setAttribute('aria-label', settingsLabel)
  const subtitle = excluded.size ? 'Projects filtered' : 'Local Codex only'
  $('.subtitle').textContent = privacy.checked ? 'Privacy mode' : subtitle
}
function refreshPreferences() {
  if (report.open) report.close()
  cards.clear()
  reports.replaceChildren()
  snapshot = visibleOffice()
  render()
}
function applyFilters() {
  // Numbered aliases can refer to a different project after a service restart.
  remember(
    'office.excluded',
    JSON.stringify([...excluded].filter((name) => !/^Project \d+$/.test(name))),
  )
  refreshPreferences()
}
$('#show-all').onclick = () => {
  excluded.clear()
  applyFilters()
}
privacy.onchange = () => {
  remember('office.privacy', String(privacy.checked))
  refreshPreferences()
}
defaultView.onchange = () => {
  remember('office.view', defaultView.value)
  setView(defaultView.value)
}
autoFinished.onchange = () => {
  remember('office.finished.auto', String(autoFinished.checked))
  setCollapsed(!autoFinished.checked)
}
motion.onchange = () => {
  remember('office.motion', String(motion.checked))
  if (!motion.checked) departures.replaceChildren()
}
function resetPrompt(show) {
  $('#reset-warning').hidden = !show
  $('#reset-settings').hidden = show
}
function resetSettings() {
  resetPrompt(false)
  privacy.checked = false
  autoFinished.checked = motion.checked = true
  defaultView.value = 'floor'
  lamp.value = 'halo'
  daylight.value = 0
  agentLights.clear()
  excluded.clear()
  $('#projects').open = false
  remember('office.privacy', 'false')
  defaultView.onchange()
  autoFinished.onchange()
  motion.onchange()
  daylight.oninput()
  applyLamp()
  applyFilters()
  $('#settings-status').textContent = 'Defaults restored'
  $('#reset-settings').focus()
}
$('#reset-settings').onclick = () => {
  if (!privacy.checked) return resetSettings()
  resetPrompt(true)
  $('#cancel-reset').focus()
}
$('#confirm-reset').onclick = resetSettings
$('#cancel-reset').onclick = () => {
  resetPrompt(false)
  $('#reset-settings').focus()
}
$('#sky-panel').ontoggle = $('#sky-panel').onchange = (event) => {
  if (event.newState === 'open') $('#sky-panel').scrollTop = 0
  resetPrompt(false)
  $('#settings-status').textContent = ''
}
function render(previous) {
  projectOptions()
  if (!snapshot) departures.replaceChildren()
  if (snapshot && agentLights.size) {
    const present = new Set(agents().map((agent) => agent.id))
    for (const id of agentLights.keys()) if (!present.has(id)) agentLights.delete(id)
  }
  updateSky(snapshot?.sky)
  if (!snapshot) {
    $('#local-time').textContent = ''
    $('#sun-info').textContent = 'Local lighting unavailable'
  }
  if (dialog.open) updateDetails()
  const present = new Set(previous ? [...previous.seats, ...previous.overflow].map((a) => a?.id) : [])
  const arrivals = desks.map((desk, i) => {
    const agent = snapshot?.seats[i]
    if (previous && agent && !present.has(agent.id)) return desk.el.getBoundingClientRect()
  })
  const aisle = arrivals.filter(Boolean)
  const changes = desks.map((desk, i) => seat(desk, snapshot?.seats[i], arrivals[i] && aisle))
  if (changes.includes(true)) decorate()
  showOverflow(snapshot?.overflow ?? [])
  renderUpdates(visibleResults())
  const uncertain = snapshot && snapshot.stale + snapshot.unavailable
  const active = agents().length
  const count = snapshot && (active || !uncertain) ? String(active) : '–'
  if ($('#count').textContent !== count) $('#count').textContent = count
  const waiting = !!snapshot?.waitingForTask
  const status = !snapshot ? 'Offline' : waiting ? 'Waiting' : uncertain ? 'Partial' : 'Live'
  $('#live span').textContent = status
  $('#live').setAttribute('aria-label', status + ' · View activity coverage')
  $('header').classList.toggle('warning', status === 'Offline' || status === 'Partial')
  $('#empty').hidden = active > 0
  $('#empty').classList.toggle('first-task', waiting)
  if (waiting) {
    $('#empty').textContent = 'Waiting for your first Codex task'
    return
  }
  $('#empty').textContent = !snapshot
    ? 'Status unavailable'
    : uncertain
      ? 'No confirmed activity'
      : excluded.size
        ? 'No active agents in the selected projects'
        : 'No one is working right now'
}
function validAgent(agent) {
  return (
    agent &&
    Number.isInteger(agent.id) &&
    Number.isInteger(agent.avatar) &&
    agent.avatar >= 0 &&
    agent.avatar < capacity &&
    Number.isFinite(agent.at) &&
    typeof agent.name === 'string' &&
    typeof agent.workspace === 'string' &&
    typeof agent.role === 'string'
  )
}
const update = $('#update')
let updateBranch
let copyTimer
update.onclick = async () => {
  const prompt = `Update my existing Tiny Coworkers installation. Verify the checkout is clean and on ${updateBranch}, then run git pull origin ${updateBranch} --ff-only. Stop if there are local changes or conflicts. Restart Tiny Coworkers with my existing settings and verify the dashboard loads.`
  try {
    await navigator.clipboard.writeText(prompt)
    update.textContent = 'Copied!'
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (update.textContent = 'Update'), 2500)
  } catch {
    window.prompt('Copy this prompt and paste it into your agent', prompt)
  }
}

async function poll() {
  if (pending) return
  pending = true
  const epoch = lastAcknowledged
  try {
    const response = await fetch('/status', { signal: AbortSignal.timeout(4000) })
    updateBranch = response.headers.get('X-Office-Update')
    update.hidden = updateBranch !== 'main' && updateBranch !== 'master'
    if (!response.ok) throw new Error()
    const current = response.headers.get('X-Office-Revision')
    if (revision && current && revision !== current) {
      location.reload()
      return
    }
    if (current) revision = current
    const data = await response.json()
    if (
      data.seats.length !== capacity ||
      !data.seats.every((a) => a === null || validAgent(a)) ||
      !data.overflow.every(validAgent) ||
      !Number.isInteger(data.stale) ||
      !Number.isInteger(data.unavailable)
    )
      throw new Error()
    const { updates: incoming = [], ...office } = data
    if (epoch === lastAcknowledged) {
      if (lastCheck && autoFinished.checked && collapsed) {
        const known = new Set(results.map((item) => item.id))
        if (incoming.some((item) => included(item) && !known.has(item.id))) setCollapsed(false)
      }
      results = incoming
    }
    source = office
    lastCheck = data.now
  } catch {
    source = undefined
  }
  pending = false
  const previous = snapshot
  snapshot = visibleOffice()
  render(previous)
}
function setView(id) {
  if (id === 'list') {
    departures.replaceChildren()
    resetCatActivities()
  }
  $('main').classList.toggle('list', id === 'list')
  for (const button of document.querySelectorAll('.switch button'))
    button.setAttribute('aria-pressed', button.id === id)
  if (id === 'floor') decorate()
}
for (const id of ['floor', 'list']) {
  $('#' + id).onclick = () => setView(id)
}
setView(defaultView.value)
$('#extra').onclick = () => {
  $('#list').click()
  $('#overflow button')?.focus()
}
setInterval(() => {
  if (reduced.matches || document.hidden || $('main').classList.contains('list')) return
  frame++
  for (const desk of desks) if (desk.agent) drawDesk(desk)
}, 240)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return
  if (snapshot && Date.now() - lastCheck > 10000) {
    source = undefined
    snapshot = undefined
    render()
  }
  poll()
})
poll()
setInterval(poll, 2000)
new ResizeObserver(decorate).observe($('section'))
setInterval(decorate, 30000)
