import { station, decorate, standing, setLight, walker } from './art.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('#task')
const capacity = 12
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const report = $('#report')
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
  $('#result-time').textContent = update.outcome + ' · ' + new Date(update.at).toLocaleString()
  $('#result-name').textContent = update.name
  $('#result-parent').textContent = update.parentTitle
    ? 'Parent thread · ' + update.parentTitle
    : ''
  $('#result-body').textContent = summary(update)
  report.showModal()
}
function card(update) {
  const button = document.createElement('button')
  button.className = 'arrival'
  button.innerHTML =
    '<span class="speech"><span class="who"></span><b></b><span class="excerpt"></span></span>'
  button.prepend(standing(update.avatar))
  button.querySelector('.who').textContent = update.nickname || update.workspace || update.role
  const time = new Date(update.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  button.querySelector('b').textContent =
    update.name === 'Task title unavailable' && !update.parentTitle
      ? update.outcome + ' · ' + time
      : subject(update)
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
  if (!updates.length) $('#all-error').textContent = ''
  showSidebar()
  updatePosition()
}
const lamp = $('#lamp')
let collapsed = false
try {
  const style = localStorage.getItem('office.lamp')
  if ([...lamp.options].some((option) => option.value === style)) lamp.value = style
  collapsed = localStorage.getItem('office.finished.closed') === 'true'
} catch {
  // Storage is optional in private browsing.
}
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
function toggleSidebar(close) {
  collapsed = close
  remember('office.finished.closed', String(close))
  showSidebar()
  $(close ? '#reopen' : '#hide-finished').focus()
}
$('#hide-finished').onclick = () => toggleSidebar(true)
$('#reopen').onclick = () => toggleSidebar(false)
$('#dismiss').onclick = () => report.close()
report.onclose = () => {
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
    const response = await fetch('/ack', {
      method: 'POST',
      headers: { 'X-Office-Ack': all ? 'through:' + id : id },
      signal: AbortSignal.timeout(4000),
    })
    if (response.status !== 204) throw new Error()
    confirming = false
    lastAcknowledged++
    renderUpdates(all ? [] : unread.filter((item) => item.id !== id))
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
function showHistory(agent) {
  const events = agent.activityHistory?.length
    ? agent.activityHistory
    : [{ label: recent(agent), at: agent.activityAt }]
  const signature = JSON.stringify(events)
  if (signature === displayedHistory) {
    // Refresh ages on the normal poll without resetting the scroll position.
    historyList.querySelectorAll('time').forEach((time, i) => updateActivityTime(time, events[i].at))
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
  $('#lighting').hidden = selectedId !== undefined
  if (selectedId === undefined) {
    $('#kicker').textContent = 'Coverage'
    $('#title').textContent = snapshot ? 'Local Codex activity' : 'Local status unavailable'
    const checked = lastCheck
      ? 'Last checked at ' + new Date(lastCheck).toLocaleTimeString() + '. '
      : ''
    const missing =
      snapshot && (snapshot.stale || snapshot.unavailable)
        ? snapshot.stale + ' stale, ' + snapshot.unavailable + ' unavailable. '
        : ''
    $('#details').textContent =
      checked +
      missing +
      'Tiny Coworkers checks local Codex turns every 2 seconds, including standalone tasks and recorded subagents. Cloud-only ChatGPT agents are not visible. Turns without an update for 10 minutes are excluded. Names describe the thread. Agent updates are short, filtered sentences from this turn. When none are available, the timeline shows recognized actions. A branch can cover other work. Finished turns leave filtered local previews until you mark them read. Select a cat to send it for a walk.'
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
function nextLight() {
  return lamp.options[(lamp.selectedIndex + 1) % lamp.options.length]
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
  light.onclick = () => {
    lamp.value = nextLight().value
    applyLamp()
  }
  $('section').append(el)
  return { el, sprite, scene, light }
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
  if (reduced.matches || document.hidden || $('main').classList.contains('list')) return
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
  if (!desk.entry && desk.agent && snapshot.sky?.altitude < 0) {
    if (!desk.light.isConnected) desk.scene.append(desk.light)
  } else desk.light.remove()
  desk.sprite.draw(desk.entry ? null : desk.agent, frame)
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
let lastSky
function updateSky(sky) {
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
  const signature = [sky.phase, sky.progress, sky.altitude, lamp.value].join()
  if (lastSky === signature) return
  lastSky = signature
  setLight(sky, lamp.value)
  for (const desk of desks) {
    paintDesk(desk)
    desk.light.title = 'Switch all desks to ' + nextLight().text
    desk.light.setAttribute(
      'aria-label',
      'Change night light for all desks · ' + lamp.selectedOptions[0].text,
    )
  }
  decorate()
}
lamp.onchange = applyLamp
function applyLamp() {
  remember('office.lamp', lamp.value)
  updateSky(snapshot?.sky)
}
function render(previous) {
  if (!snapshot) departures.replaceChildren()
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
  if (snapshot) renderUpdates(snapshot.updates ?? [])
  const uncertain = snapshot && snapshot.stale + snapshot.unavailable
  const active = agents().length
  const count = snapshot && (active || !uncertain) ? String(active) : '–'
  if ($('#count').textContent !== count) $('#count').textContent = count
  const status = !snapshot ? 'Offline' : uncertain ? 'Partial' : 'Live'
  $('#live span').textContent = status
  $('#live').setAttribute('aria-label', status + ' · View coverage and lighting')
  $('header').classList.toggle('warning', status !== 'Live')
  $('#empty').hidden = active > 0
  $('#empty').textContent = !snapshot
    ? 'Status unavailable'
    : uncertain
      ? 'No confirmed activity'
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
async function poll() {
  if (pending) return
  pending = true
  const previous = snapshot
  const epoch = lastAcknowledged
  try {
    const response = await fetch('/status', { signal: AbortSignal.timeout(4000) })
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
    if (epoch !== lastAcknowledged) data.updates = unread
    snapshot = data
    lastCheck = data.now
  } catch {
    snapshot = undefined
  }
  pending = false
  render(previous)
}
for (const id of ['floor', 'list']) {
  $('#' + id).onclick = () => {
    if (id === 'list') departures.replaceChildren()
    $('main').classList.toggle('list', id === 'list')
    for (const button of document.querySelectorAll('.switch button'))
      button.setAttribute('aria-pressed', button.id === id)
    if (id === 'floor') decorate()
  }
}
$('#extra').onclick = () => {
  $('#list').click()
  $('#overflow button')?.focus()
}
setInterval(() => {
  if (reduced.matches || document.hidden || $('main').classList.contains('list')) return
  frame++
  for (const desk of desks) if (desk.agent && !desk.entry) desk.sprite.draw(desk.agent, frame)
}, 240)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return
  if (snapshot && Date.now() - lastCheck > 10000) {
    snapshot = undefined
    render()
  }
  poll()
})
poll()
setInterval(poll, 2000)
new ResizeObserver(decorate).observe($('section'))
setInterval(decorate, 30000)
