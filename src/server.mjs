import { availableRelease } from './release.mjs'
import { route } from './routes.mjs'
import { host, port, localhostName, workDirectory, backgroundFile, localAddress } from './settings.mjs'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { localActivity } from './status.mjs'
import { sunlight } from './solar.mjs'
import { office } from './seating.mjs'
import { completions, inbox } from './updates.mjs'
import { fileURLToPath } from 'node:url'
const name = localhostName(process.env.TINY_COWORKERS_NAME)
const local = (name) => readFileSync(new URL(name, import.meta.url))
const allocate = office()
const revision = Date.now().toString(36)
const collectNew = completions(Date.now())
let restored = false
let hasHistory = false
function collect(history, lookup, now, pending) {
  if (!restored) {
    updates.recover(history)
    restored = true
  }
  return collectNew(history, lookup, now, pending)
}
mkdirSync(workDirectory, { recursive: true, mode: 0o700 })
const updates = inbox(fileURLToPath(new URL('office-updates.json', workDirectory)))
let release
async function checkRelease() {
  release = await availableRelease()
  setTimeout(checkRelease, 15 * 60 * 1000).unref()
}
let current
let unsaved = []
function refresh() {
  try {
    const now = Date.now()
    const activity = localActivity(now, undefined, collect)
    if (activity.waitingForTask && hasHistory) {
      current = undefined
      return
    }
    if (!activity.waitingForTask) hasHistory = true
    const { finished, ...data } = allocate(activity, now)
    unsaved.push(...finished)
    updates.add(unsaved)
    unsaved = []
    current = { ...data, waitingForTask: activity.waitingForTask, sky: sunlight(new Date(now)) }
  } catch {
    current = undefined
  }
}
const server = createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  )
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  const { status, type, path, ack } = route(req, name, req.socket.localPort)
  if (ack) {
    try {
      if (!updates.ack(ack)) return res.writeHead(409).end()
    } catch {
      return res.writeHead(503).end()
    }
  }
  if (status !== 200) return res.writeHead(status).end()
  if (path) {
    try {
      const data = local(path)
      return res.writeHead(status, { 'Content-Type': type }).end(data)
    } catch {
      return res.writeHead(404).end()
    }
  }
  res.setHeader('X-Office-Revision', revision)
  if (release) res.setHeader('X-Office-Update', release)
  if (!current || Date.now() - current.now > 1000) refresh()
  if (!current) return res.writeHead(503).end()
  res
    .writeHead(status, { 'Content-Type': type })
    .end(JSON.stringify({ ...current, updates: updates.list() }))
})

const background = process.argv[2] === '--background' && !!process.send
function announce(message) {
  if (background) process.send(message)
  else console.log(message)
}

// Keep one inbox writer per checkout even when 4182 is taken by another app.
// The OS releases this SQLite lock automatically if the server exits or crashes.
function claimOffice() {
  const lock = new DatabaseSync(new URL('instance.sqlite', workDirectory))
  try {
    lock.exec('BEGIN IMMEDIATE')
    process.on('exit', () => lock.close())
    return true
  } catch (error) {
    lock.close()
    if (error.errcode !== 5) throw error
    const url = existsSync(backgroundFile) && readFileSync(backgroundFile, 'utf8')
    announce('Tiny Coworkers is already running from this folder. ' + (url || 'Check its terminal for the URL.'))
    return false
  }
}

function ready() {
  checkRelease()
  refresh()
  setInterval(refresh, 2500)
  const bound = server.address().port
  const url = 'http://' + localAddress(name, bound) + '/'
  const notice = bound === port ? '' : 'Port ' + port + ' is busy. Using ' + bound + ' instead. '
  if (background) {
    writeFileSync(backgroundFile, url, { mode: 0o600 })
    setInterval(() => {
      if (!existsSync(backgroundFile)) process.exit(0)
    }, 500)
  }
  const stop = background ? ' Running in the background. Run npm stop to stop it.' : ''
  announce(notice + url + ' or http://' + host + ':' + bound + '/' + stop)
}

if (claimOffice()) {
  function retry(error) {
    if (error.code !== 'EADDRINUSE') throw error
    server.listen(0, host)
  }
  server.once('error', retry)
  server.once('listening', () => {
    server.off('error', retry)
    ready()
  })
  server.listen(port, host)
}
