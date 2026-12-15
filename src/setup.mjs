import { fork } from 'node:child_process'
import { unlinkSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { options, backgroundFile, backgroundMode, defaultName, localhostName } from './settings.mjs'

async function prompt() {
  const lines = createInterface({ input: process.stdin, output: process.stdout })
  let name
  process.stdout.write(
    `Which local address would you like? [${defaultName}.localhost]\n` +
      'Press Enter for the default, or type studio.localhost or a custom name.\n> ',
  )
  for await (const line of lines) {
    if (name) return { name, background: backgroundMode(line) }
    name = localhostName(line)
    process.stdout.write(
      'Run in the foreground or background? [foreground]\n' +
        'Background keeps collecting reports after you close the terminal (recommended).\n> ',
    )
  }
  throw new Error('Setup cancelled.')
}

function startBackground(name) {
  const child = fork(new URL('./server.mjs', import.meta.url), ['--background'], {
    env: { ...process.env, TINY_COWORKERS_NAME: name },
    detached: true,
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  })
  function failed() {
    console.error('Tiny Coworkers could not start. Run npm start to see the error.')
    process.exitCode = 1
  }
  child.once('exit', failed)
  child.once('message', (message) => {
    child.off('exit', failed)
    child.disconnect()
    child.unref()
    console.log(message)
  })
}

async function main(args) {
  if (args.length === 1 && args[0] === '--stop') return stopBackground()
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 24 && !(major === 22 && minor >= 15))
    throw new Error('Use Node.js 22 (22.15 or later in that line) or Node.js 24 or newer.')
  if (args.length !== 0 && args.length !== 2)
    throw new Error('Expected a localhost name and a mode (foreground or background).')
  const { name, background } = args.length ? options(...args) : await prompt()
  if (background) return startBackground(name)
  process.env.TINY_COWORKERS_NAME = name
  await import('./server.mjs')
}

function stopBackground() {
  try {
    unlinkSync(backgroundFile)
    console.log('Requested background shutdown.')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    console.log('No background server for this checkout.')
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
