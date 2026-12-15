export const host = '127.0.0.1'
export const port = 4182
export const defaultName = 'office'
export const localAddress = (name, boundPort = port) => name + '.localhost:' + boundPort
export const workDirectory = new URL('../work/', import.meta.url)
export const backgroundFile = new URL('background', workDirectory)

export function localhostName(input = '') {
  const name = (input.trim().toLowerCase() || defaultName).replace(/\.localhost$/, '')
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name)) {
    throw new Error('Use a localhost name of 1–63 letters, digits or internal hyphens.')
  }
  return name
}

export function backgroundMode(answer) {
  const choice = answer.trim().toLowerCase()
  if (['background', 'yes', 'y'].includes(choice)) return true
  if (['foreground', 'no', 'n', ''].includes(choice)) return false
  throw new Error('Choose foreground or background.')
}

export function options(label, answer) {
  return { name: localhostName(label), background: backgroundMode(answer) }
}
