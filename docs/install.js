const button = document.querySelector('#copy')
const hint = document.querySelector('#hint')
const link = document.querySelector('textarea')
const instructions = hint.textContent
button.onclick = async () => {
  try {
    await navigator.clipboard.writeText(link.value)
    link.hidden = true
    button.querySelector('span').textContent = 'Link copied!'
    hint.textContent = instructions
  } catch {
    link.hidden = false
    link.focus()
    link.select()
    button.querySelector('span').textContent = 'Copy skill link'
    hint.textContent = 'Copy the selected link and paste it into Codex'
  }
}
