import { host, port, route } from './routes.mjs'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync } from 'node:fs'
import { localActivity } from './status.mjs'
import { sunlight } from './solar.mjs'
import { office } from './seating.mjs'
import { completions, inbox } from './updates.mjs'
import { fileURLToPath } from 'node:url'
const local = (name) => readFileSync(new URL(name, import.meta.url))
const allocate = office()
const revision = Date.now().toString(36)
const collectNew = completions(Date.now())
let restored = false
function collect(history, lookup, now) {
  if (!restored) {
    updates.recover(history)
    restored = true
  }
  return collectNew(history, lookup, now)
}
mkdirSync(new URL('./work/', import.meta.url), { recursive: true, mode: 0o700 })
const updates = inbox(fileURLToPath(new URL('./work/office-updates.json', import.meta.url)))
let current
let unsaved = []
function refresh() {
  try {
    const now = Date.now()
    const { finished, ...data } = allocate(localActivity(now, undefined, collect), now)
    unsaved.push(...finished)
    updates.add(unsaved)
    unsaved = []
    current = { ...data, sky: sunlight(new Date(now)) }
  } catch {
    current = undefined
  }
}
refresh()
setInterval(refresh, 2500)
createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  )
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  const { status, type, path, ack } = route(req)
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
  if (!current || Date.now() - current.now > 1000) refresh()
  if (!current) return res.writeHead(503).end()
  res
    .writeHead(status, { 'Content-Type': type })
    .end(JSON.stringify({ ...current, updates: updates.list() }))
}).listen(port, host, () => console.log('http://' + host + ':' + port))
