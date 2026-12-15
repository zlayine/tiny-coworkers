import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

test('the Pages bundle stays separate from the private dashboard and works at a project subpath', () => {
  const dir = new URL('./docs/', import.meta.url)
  const files = readdirSync(dir, { withFileTypes: true })
  assert.ok(
    files.every((file) => file.isFile() && /\.(html|js|png|svg|css|nojekyll|gif)$/.test(file.name)),
  )
  const html = readFileSync(new URL('index.html', dir), 'utf8')
  for (const [, asset] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(!asset.startsWith('/') && files.some((f) => f.name === asset), asset)
  }
  for (const f of files.filter((f) => !/\.(png|gif)$/.test(f.name))) {
    const text = readFileSync(new URL(f.name, dir), 'utf8')
    assert.doesNotMatch(
      text,
      /\/status\b|\/ack\b|\/Users\/|\.sqlite\b|127\.0\.0\.1|office\.localhost/,
    )
  }
})
