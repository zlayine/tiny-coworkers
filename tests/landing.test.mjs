import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)

test('the Pages bundle stays separate from the private dashboard and works at a project subpath', () => {
  const dir = new URL('./docs/', root)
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

test('copy provides only the install request and the packaged skill URL', () => {
  const html = readFileSync(new URL('./docs/index.html', root), 'utf8')
  const prompt = html.match(/<textarea\b[^>]*>([^<]*)<\/textarea>/)?.[1]
  const path = 'skills/tiny-coworkers/SKILL.md'
  assert.equal(prompt, 'Install this skill https://raw.githubusercontent.com/zlayine/tiny-coworkers/main/' + path)
  assert.ok(readFileSync(new URL(path, root), 'utf8').startsWith('---\n'))
})

test('the landing page keeps runtime requirements out of the copy instructions', () => {
  const html = readFileSync(new URL('./docs/index.html', root), 'utf8')
  assert.doesNotMatch(html, /Node\.js/i)
  assert.match(html, />Paste into Codex or Claude</)
})
