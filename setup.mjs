import { fork } from 'node:child_process'
import { unlinkSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { options, backgroundFile, port, defaultName } from './settings.mjs'

async function prompt() {
  const lines = createInterface({ input: process.stdin, output: process.stdout })
  const answers = []
  process.stdout.write('What localhost name would you like? [' + defaultName + '] ')
  for await (const line of lines) {
    answers.push(line)
    if (answers.length === 2) return options(...answers)
    process.stdout.write('Keep Tiny Coworkers running after you close the terminal? [y/N] ')
  }
  throw new Error('Setup cancelled.')
}

function startBackground(name) {
  const child = fork(new URL('./server.mjs', import.meta.url), ['--background'], {
    env: { ...process.env, TINY_COWORKERS_NAME: name },
    detached: true,
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  })
  child.once('exit', () => {
    console.error('Tiny Coworkers could not start. Check whether port ' + port + ' is in use.')
    process.exitCode = 1
  })
  child.once('message', (url) => {
    child.disconnect()
    child.unref()
    console.log(url + ' is running in the background. Run npm stop to stop it.')
  })
}

async function main(args) {
  if (args.length === 1 && args[0] === '--stop') return stopBackground()
  if (args.length !== 0 && args.length !== 2)
    throw new Error('Expected a localhost name and yes or no.')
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
