export const host = '127.0.0.1'
export const port = 4182
export const defaultName = 'office'
export const localAddress = (name, boundPort = port) => name + '.localhost:' + boundPort
export const backgroundFile = new URL('./work/background', import.meta.url)

export function localhostName(input = '') {
  const name = (input.trim().toLowerCase() || defaultName).replace(/\.localhost$/, '')
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name)) {
    throw new Error('Use a localhost name of 1–63 letters, digits or internal hyphens.')
  }
  return name
}

export function options(label, answer) {
  const name = localhostName(label)
  const choice = answer.trim().toLowerCase()
  if (!['', 'y', 'yes', 'n', 'no'].includes(choice)) throw new Error('Please answer yes or no.')
  return { name, background: choice.startsWith('y') }
}
