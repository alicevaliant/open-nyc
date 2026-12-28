import './phone.css'

// Keep a single set of controls, handlers and state across rotation and resizing.
export function phoneControls({ instruments, closeSearch, start, stop }) {
  const byId = (id) => document.getElementById(id)
  const compact = matchMedia('(max-width: 745px), (pointer: coarse) and (max-height: 540px)')
  const controls = byId('controls')
  const desktopTargets = controls.getAttribute('aria-controls')
  const groups = {
    dock: ['browse', 'walk', 'open-plan', 'controls'],
    shortcuts: ['subway', 'open-atlas', 'labels', 'help'],
    'phone-tools': ['map'],
    'flight-pad': ['altitude'],
    readouts: ['north', 'deck', 'speeds'],
  }
  const homes = new Map()
  function layout() {
    const phone = compact.matches
    document.body.classList.toggle('phone', phone)
    controls.setAttribute('aria-controls', phone ? 'phone-tools' : desktopTargets)
    if (phone) {
      for (const [group, ids] of Object.entries(groups)) {
        for (const id of ids) {
          const button = byId(id)
          const slot = document.createComment(id)
          button.before(slot)
          homes.set(button, slot)
          byId(group).append(button)
        }
      }
    } else {
      for (const [button, slot] of homes) slot.replaceWith(button)
      homes.clear()
    }
    if (document.body.classList.contains('instruments')) instruments(false)
  }
  compact.addEventListener('change', layout)
  if (compact.matches) layout()

  const search = byId('query')
  byId('cancel-search').onclick = () => {
    closeSearch()
    search.blur()
    byId('city').focus({ preventScroll: true })
  }
  function keyboardHeight() {
    const height = window.visualViewport?.height ?? innerHeight
    byId('places').style.setProperty('--visible', `${height}px`)
  }
  window.visualViewport?.addEventListener('resize', keyboardHeight)
  keyboardHeight()

  let held
  function release() {
    if (held) stop(held.id)
    held = null
  }
  for (const id of ['forward', 'backward']) {
    const button = byId(id)
    button.onpointerdown = (event) => {
      if (event.button || held) return
      button.setPointerCapture(event.pointerId)
      held = { id, pointer: event.pointerId }
      start(id)
    }
    button.onlostpointercapture = button.onpointercancel = button.onpointerup = (event) => {
      if (held?.pointer === event.pointerId) release()
    }
    // Keyboard and assistive technology activation take one step.
    button.onclick = (event) => {
      if (!event.detail && !held) {
        start(id)
        stop(id)
      }
    }
    button.oncontextmenu = (event) => event.preventDefault()
  }
  function dismiss() {
    if (compact.matches && document.body.classList.contains('instruments')) instruments(false)
  }
  document.addEventListener('pointerdown', (event) => {
    if (!compact.matches || event.target.closest('#phone-tools, #controls')) return
    if (event.target === byId('city') && document.body.classList.contains('instruments')) {
      if (held) return // Steer while flying.
      event.stopPropagation() // Dismissing the panel shouldn't also start a glide.
    }
    dismiss()
  }, true)
  for (const id of ['subway', 'open-atlas', 'help', 'open-city', 'overview', 'labels', 'reset'])
    byId(id).addEventListener('click', dismiss)
  return release
}
