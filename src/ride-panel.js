import { clock, departures, ridePose } from './ride.js'
import { rideView } from './ride-view.js'
import { rideSound } from './ride-sound.js'
import { canonicalRoute } from './metro-routes.js'

const $ = (id) => document.getElementById(id)
export function ridePanel(view, graph, platform, invalidate, exit) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sound = rideSound()
  const slider = $('ride-time'),
    play = $('ride-play'),
    volume = $('ride-volume')
  let choices,
    seat,
    trip,
    elapsed,
    playing = false,
    last,
    muted = false
  function label(element, text) {
    if (element.textContent !== text) element.textContent = text
  }
  function refresh() {
    const arrived = elapsed === trip.seconds
    slider.value = elapsed
    const time = clock(elapsed) + ' / ' + clock(trip.seconds)
    if (slider.getAttribute('aria-valuetext') !== time) {
      slider.setAttribute('aria-valuetext', time)
      $('ride-clock').textContent = time
    }
    label($('ride-exit'), arrived ? 'Get off' : 'Return')
    label(play, arrived ? 'Replay' : playing ? 'Pause' : 'Play')
    invalidate()
  }
  function pause() {
    playing = false
    sound.stop()
    refresh()
  }
  function audio() {
    if (muted) sound.stop()
    else if (playing && !sound.start()) {
      volume.disabled = true
      volume.textContent = 'No audio'
      muted = true
      return
    }
    volume.textContent = muted ? 'Unmute' : 'Mute'
  }
  volume.onclick = () => {
    muted = !muted
    audio()
  }
  play.onclick = () => {
    if (playing) return pause()
    if (elapsed === trip.seconds) elapsed = 0
    playing = true
    last = performance.now()
    audio()
    refresh()
  }
  slider.oninput = () => {
    elapsed = slider.valueAsNumber
    pause()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) pause()
  })
  $('ride-exit').onclick = () => exit(elapsed === trip.seconds ? trip.to : trip.from)
  $('ride-board').onclick = () => board(choices[$('ride-next').selectedIndex])
  function prepare(id, key) {
    choices = departures(graph, id)
    $('ride-next').replaceChildren(
      ...choices.map(({ route, to, seconds }) => {
        const line = canonicalRoute(route) + (route.endsWith('X') ? ' express' : '')
        return new Option(`${line} → ${to.name} · ${clock(seconds)}`)
      }),
    )
    $('ride-board').disabled = !choices.length
    const linked = key && choices.find((t) => t.key === key)
    if (linked) board(linked)
  }
  function board(next) {
    seat ??= rideView(view.scene, view.cityMaterial.uniforms)
    trip = next
    seat.enter(trip)
    platform.show(false)
    elapsed = 0
    slider.max = trip.seconds
    $('ride-title').textContent = `${canonicalRoute(trip.route)} · ${trip.from.name} → ${trip.to.name}`
    document.body.classList.add('riding')
    document.body.classList.toggle(
      'open-air',
      [trip.from, trip.to].some((stop) => stop.structure !== 'Subway'),
    )
    refresh()
    play.focus({ preventScroll: true })
  }
  function leave() {
    if (!trip) return
    playing = false
    sound.close()
    seat.hide()
    platform.show(true)
    trip = null
    document.body.classList.remove('riding')
  }
  function draw(aspect) {
    if (playing) {
      const now = performance.now()
      elapsed = Math.min(trip.seconds, elapsed + ((now - last) / 1000) * Number($('ride-speed').value))
      last = now
      if (elapsed === trip.seconds) pause()
      else refresh()
    }
    const pose = ridePose(trip, elapsed, reduced.matches)
    sound.update(pose.velocity, trip.seconds - elapsed)
    return seat.draw(aspect, pose)
  }
  return {
    prepare,
    leave,
    draw,
    get active() {
      return !!trip
    },
    get controls() {
      return trip ? seat : platform
    },
  }
}
