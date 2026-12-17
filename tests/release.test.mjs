import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { availableRelease } from '../src/release.mjs'

for (const branch of ['main', 'master']) {
  test(`offers only fast-forward updates from origin/${branch}`, async (t) => {
    const root = mkdtempSync(join(tmpdir(), 'tiny-release-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const local = join(root, 'local')
    const remote = join(root, 'remote')
    const git = (cwd, ...args) =>
      execFileSync(
        'git',
        ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'commit.gpgsign=false', ...args],
        { cwd, encoding: 'utf8' },
      ).trim()
    const commit = (cwd, message) => git(cwd, 'commit', '--allow-empty', '-m', message)
    git(root, 'init', '-q', '-b', branch, remote)
    commit(remote, 'initial')
    git(root, 'clone', '-q', remote, local)
    const head = git(local, 'rev-parse', 'HEAD')
    assert.equal(await availableRelease(local), null)
    commit(remote, 'release')
    assert.equal(await availableRelease(local), branch)
    assert.equal(git(local, 'rev-parse', 'HEAD'), head)
    git(local, 'pull', '-q', 'origin', branch, '--ff-only')
    assert.equal(await availableRelease(local), null)
    commit(local, 'local work')
    assert.equal(await availableRelease(local), null)
    commit(remote, 'divergent')
    assert.equal(await availableRelease(local), null)
    git(local, 'remote', 'remove', 'origin')
    assert.equal(await availableRelease(local), null)
  })
}
