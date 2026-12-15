import { host, port, defaultName, localAddress } from './settings.mjs'

const assets = new Map([
  ['/', 'text/html; charset=utf-8'],
  ['/office.svg', 'image/svg+xml'],
  ['/office.css', 'text/css; charset=utf-8'],
  ['/office.js', 'text/javascript; charset=utf-8'],
  ['/art.js', 'text/javascript; charset=utf-8'],
])

export function route({ url, method, headers }, name = defaultName, boundPort = port) {
  const allowed = headers.host === host + ':' + boundPort || headers.host === localAddress(name, boundPort)
  if (url === '/ack' && method === 'POST') {
    const id = headers['x-office-ack']
    if (
      allowed &&
      headers.origin === 'http://' + headers.host &&
      headers['sec-fetch-site'] === 'same-origin' &&
      /^(?:through:)?[a-f0-9]{32}$/.test(id)
    )
      return { status: 204, ack: id }
    return { status: 403 }
  }
  const visit = url === '/' && headers['sec-fetch-mode'] === 'navigate'
  const site = headers['sec-fetch-site']
  const external = site === 'cross-site' || site === 'same-site'
  if (
    method !== 'GET' ||
    !allowed ||
    (!visit && (external || (headers.origin && headers.origin !== 'http://' + headers.host)))
  )
    return { status: 403 }
  if (url === '/favicon.ico') return { status: 204 }
  if (url === '/status') return { status: 200, type: 'application/json' }
  const type = assets.get(url)
  return type
    ? {
        status: 200,
        type,
        path: './public' + (url === '/' ? '/index.html' : url),
      }
    : { status: 404 }
}
