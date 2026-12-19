import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

export async function availableRelease(cwd = new URL('../', import.meta.url)) {
  async function git(...args) {
    const { stdout } = await run('git', ['--git-dir=.git', ...args], {
      cwd,
      timeout: 15000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' },
    })
    return stdout.trim()
  }

  try {
    const branch = await git('branch', '--show-current')
    if (branch !== 'main' && branch !== 'master') return null
    const remote = 'refs/remotes/origin/' + branch
    await git(
      'fetch',
      '--no-tags',
      '--no-write-fetch-head',
      '--no-recurse-submodules',
      'origin',
      '+refs/heads/' + branch + ':' + remote,
    )
    const counts = await git('rev-list', '--left-right', '--count', 'HEAD...' + remote)
    return /^0\s+[1-9]\d*$/.test(counts) ? branch : null
  } catch {
    // Offline, missing Git or a non-Git installation should never interrupt the office.
    return null
  }
}
