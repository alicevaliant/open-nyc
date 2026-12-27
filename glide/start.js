import './style.css'

const launch = document.querySelector('#launch')
const presets = launch.querySelector('fieldset')
const start = document.querySelector('#launch-game')
const status = document.querySelector('#launch-status')
const street = presets.querySelector('[value="street"]')
const roof = presets.querySelector('[value="roof"]')

function syncStart() {
  const active = location.hash === '#street' ? street : roof
  active.checked = true
}
syncStart()
addEventListener('hashchange', syncStart)

// Let the native restart button handle Space instead of the global jump shortcut.
document.querySelector('#reset').addEventListener('keydown', (event) => {
  if (event.key === ' ') event.stopPropagation()
})

start.onclick = async () => {
  start.disabled = presets.disabled = true
  status.textContent = 'Loading the 3D city…'
  try {
    const url = new URL(location.href)
    if (street.checked) url.hash = '#street'
    else if (url.hash === '#street') url.hash = ''
    if (url.href !== location.href) history.replaceState(history.state, '', url)
    await import('./main.js')
    removeEventListener('hashchange', syncStart)
    launch.remove()
    document.querySelector('#world').focus()
  } catch (error) {
    status.textContent = 'Could not start 3D.'
    console.error(error)
  }
}
