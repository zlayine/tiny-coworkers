import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { options } from '../src/settings.mjs'

test('setup accepts a single localhost label and requires explicit background consent', () => {
  assert.deepEqual(options('', ''), { name: 'office', background: false })
  assert.deepEqual(options('Studio-7.localhost', 'Yes'), { name: 'studio-7', background: true })
  assert.deepEqual(options('  my-desk  ', 'n'), { name: 'my-desk', background: false })
  assert.equal(options('a'.repeat(63), 'Y').background, true)
  assert.equal(options('x', 'no').background, false)
  assert.equal(options('office', ' Foreground ').background, false)
  assert.equal(options('studio', 'Background').background, true)
  assert.throws(() => options('studio', 'maybe'), /foreground or background/)
})

test('setup rejects arbitrary domains, ports and unsafe names', () => {
  for (const value of [
    '.localhost',
    'one.two',
    'my desk',
    'foo.localhost:4182',
    'https://a.localhost',
    'foo.localhost.example',
    '-office',
    'office-',
    'a'.repeat(64),
    'a/b',
    'a;exit',
  ])
    assert.throws(() => options(value, 'yes'), /localhost name/)
})

test('interactive setup asks only about the address until a valid name is supplied', () => {
  const result = spawnSync(process.execPath, ['src/setup.mjs'], {
    input: 'outside.example\n',
    encoding: 'utf8',
    timeout: 3000,
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /office\.localhost.*studio\.localhost/is)
  assert.doesNotMatch(result.stdout, /foreground|background/i)
  assert.match(result.stderr, /localhost name/)
})

test('interactive setup asks exactly twice and refuses an invalid answer before launch', () => {
  const result = spawnSync(process.execPath, ['src/setup.mjs'], {
    input: 'studio\nmaybe\n',
    encoding: 'utf8',
    timeout: 3000,
  })
  assert.equal(result.status, 1)
  assert.equal(result.stdout.split('?').length - 1, 2)
  assert.match(result.stdout, /office.*studio.*foreground.*background/is)
  assert.match(result.stdout, /recommended/i)
  assert.match(result.stderr, /foreground or background/)
})

test('the skill can supply both choices without another prompt', () => {
  const result = spawnSync(process.execPath, ['src/setup.mjs', 'outside.example', 'no'], {
    encoding: 'utf8',
    timeout: 3000,
  })
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /localhost name/)
})
