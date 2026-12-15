import test from 'node:test'
import assert from 'node:assert/strict'
import { route } from '../src/routes.mjs'

function get(url, headers = {}, method = 'GET') {
  return route({ url, method, headers: { host: '127.0.0.1:4182', ...headers } })
}
test('direct and linked visits may open the office', () => {
  assert.equal(get('/').status, 200)
  assert.equal(
    get('/', { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate' }).status,
    200,
  )
  assert.equal(get('/status').status, 200)
})
test('only same-site reads, fixed host and exact public resources are allowed', () => {
  assert.equal(get('/status', { 'sec-fetch-site': 'cross-site' }).status, 403)
  assert.equal(get('/status', { host: 'other.example:4182' }).status, 403)
  assert.equal(get('/status', {}, 'POST').status, 403)
  for (const path of [
    '/sessions.local.json',
    '/.git/config',
    '/server.mjs',
    '/src/server.mjs',
    '/src/public/index.html',
    '/tests/routes.test.mjs',
    '/tasks.js',
    '/public/tasks.js',
    '/seating.mjs',
    '/work/check.json',
    '/status?thread=other',
    '/../status.mjs',
    '/outputs/office.png',
  ])
    assert.equal(get(path).status, 404)
})
test('office alias only, preserving same-origin status reads', () => {
  const host = 'office.localhost:4182'
  for (const url of ['/', '/office.js', '/status']) assert.equal(get(url, { host }).status, 200)
  for (const bad of [
    'office.localhost',
    'office.localhost:4183',
    'a.office.localhost:4182',
    'office.localhost.example:4182',
  ])
    assert.equal(get('/status', { host: bad }).status, 403)
  assert.equal(get('/status', { host, 'sec-fetch-site': 'same-site' }).status, 403)
  assert.equal(get('/status', { host, origin: 'http://127.0.0.1:4182' }).status, 403)
  assert.equal(get('/status', { host, origin: 'http://' + host }).status, 200)
})
test('acknowledgements require exact origin, POST and one opaque update ID', () => {
  const headers = {
    'x-office-ack': 'a'.repeat(32),
    origin: 'http://127.0.0.1:4182',
    'sec-fetch-site': 'same-origin',
  }
  assert.equal(get('/ack', headers, 'POST').status, 204)
  assert.equal(get('/ack', headers).status, 404)
  for (const part of [
    { origin: undefined },
    { origin: 'http://example.com' },
    { 'x-office-ack': 'invalid' },
    { 'sec-fetch-site': 'cross-site' },
  ])
    assert.equal(get('/ack', { ...headers, ...part }, 'POST').status, 403)
})
test('the Tiny Coworkers favicon is a same-origin image on both hosts', () => {
  for (const host of ['127.0.0.1:4182', 'office.localhost:4182']) {
    const icon = get('/office.svg', { host })
    assert.equal(icon.status, 200)
    assert.equal(icon.type, 'image/svg+xml')
    assert.equal(get('/office.svg', { host, 'sec-fetch-site': 'cross-site' }).status, 403)
  }
})
test('bulk acknowledgement requires a specific unread boundary and the same origin', () => {
  const ack = 'through:' + 'f'.repeat(32)
  const headers = {
    'x-office-ack': ack,
    origin: 'http://127.0.0.1:4182',
    'sec-fetch-site': 'same-origin',
  }
  assert.deepEqual(get('/ack', headers, 'POST'), { status: 204, ack })
  for (const value of ['all', 'through:', ack + 'f', 'through:missing']) {
    assert.equal(get('/ack', { ...headers, 'x-office-ack': value }, 'POST').status, 403)
  }
  assert.equal(get('/ack', { ...headers, origin: 'http://other.example' }, 'POST').status, 403)
})

test('a chosen localhost name replaces the default alias and preserves origin checks', () => {
  const host = 'studio-7.localhost:4182'
  const allowed = (headers, method = 'GET') =>
    route({ url: method === 'GET' ? '/status' : '/ack', method, headers }, 'studio-7').status
  assert.equal(allowed({ host }), 200)
  assert.equal(allowed({ host: '127.0.0.1:4182' }), 200)
  for (const other of ['office.localhost:4182', 'other.localhost:4182', host + '.example']) {
    assert.equal(allowed({ host: other }), 403)
  }
  const headers = {
    host,
    origin: 'http://' + host,
    'sec-fetch-site': 'same-origin',
    'x-office-ack': 'a'.repeat(32),
  }
  assert.equal(allowed(headers, 'POST'), 204)
  assert.equal(allowed({ ...headers, origin: 'http://office.localhost:4182' }, 'POST'), 403)
})

test('only the bound port works after a conflict, including for acknowledgements', () => {
  const request = (host, origin) => route({
    url: origin ? '/ack' : '/status',
    method: origin ? 'POST' : 'GET',
    headers: { host, origin, 'sec-fetch-site': 'same-origin', 'x-office-ack': 'a'.repeat(32) },
  }, 'studio', 54321).status
  assert.equal(request('studio.localhost:54321'), 200)
  assert.equal(request('127.0.0.1:54321'), 200)
  assert.equal(request('studio.localhost:4182'), 403)
  assert.equal(request('127.0.0.1:4182'), 403)
  assert.equal(request('studio.localhost:54321', 'http://studio.localhost:4182'), 403)
  assert.equal(request('studio.localhost:54321', 'http://studio.localhost:54321'), 204)
})
