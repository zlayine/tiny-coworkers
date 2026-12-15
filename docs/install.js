const button = document.querySelector('#copy')
const label = button.querySelector('span')
const install = document.querySelector('textarea')
button.onclick = async () => {
  try {
    await navigator.clipboard.writeText(install.value)
    install.hidden = true
    label.textContent = 'Link copied!'
  } catch {
    install.hidden = false
    install.focus()
    install.select()
    label.textContent = 'Copy skill link'
  }
}
