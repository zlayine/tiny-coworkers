const install = [
  'Please install Tiny Coworkers locally from https://github.com/zlayine/tiny-coworkers.git.',
  'Use a new checkout or reuse a verified existing one without overwriting my work.',
  'Check for Node.js 24, review the setup code and skills/tiny-coworkers/SKILL.md, then install that skill for my user in this local agent’s skills directory without replacing an existing skill.',
  'Follow the skill now to ask for the localhost name and background preference together, start the dashboard and verify it.',
  'Keep all Codex data local. Tell me the local URL and how to stop and restart it.',
].join(' ')

const button = document.querySelector('#copy')
const hint = document.querySelector('#hint')
const area = document.querySelector('textarea')
button.onclick = async () => {
  try {
    await navigator.clipboard.writeText(install)
    area.hidden = true
    button.querySelector('span').textContent = 'Prompt copied!'
    hint.textContent = 'Paste in Codex or Claude Code and send'
  } catch {
    area.hidden = false
    area.value = install
    area.focus()
    area.select()
    hint.textContent = 'Copy this text into Codex or Claude Code'
  }
}
