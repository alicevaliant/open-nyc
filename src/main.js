import './style.css'
import './finder.css'
import { phoneControls } from './phone.js'
import { placeBrowser } from './ui/place-browser.js'
import { flyby } from './flyby.js'
import { motionKeys, motion } from './keyboard.js'
import { remember, remembered } from './grades.js'
import { filename, print } from './picture.js'
import { frameReadout } from './frame-readout.js'
import { frameLoop } from './budget.js'
import { atlas } from './atlas.js'
import { Vector3 } from 'three'
import { eye, glide } from './walk.js'
import { pedestrian } from './pedestrian.js'
import { pilot } from './pilot.js'
import { viewport } from './viewport.js'
import { dolly, magnify, wheelDelta, wheelZoom } from './zoom.js'
import { icon } from './icons.js'
import { places, unlisted, move, interpolate, constrain, rad } from './geo.js'
import { localRoute, frameAddress, orbit } from './address.js'
import { buildingSelection, streetInspection } from './ui/building-info.js'
import { pickBuilding, streetReach } from './pick.js'
import { placeLabels } from './ui/labels.js'
import { search } from './search.js'
import shops from 'virtual:shops'
import './park-guide.css'
import { home, linkedPlace, placeLink, mapLink, namedStop, subwayLink } from './ui/links.js'
import { minimap } from './map.js'
import './linework.css'

const $ = (selector) => document.querySelector(selector)
const canvas = $('#city'),
  message = $('#message'),
  guide = $('#guide')
const initial = localRoute(location.hash),
  localOnly = !!initial
let selected = linkedPlace(location.hash, localOnly) || places[0]
const p = initial && !initial.error ? frameAddress(initial) : { ...selected.view },
  keys = new Set()
let travel = null,
  speed = Number($('[data-speed][aria-pressed="true"]').dataset.speed),
  boosted = false,
  mode = 'day'
let requested = false,
  last = 0,
  retry = false
const schedule = frameLoop(canvas, frame, () => view.gl)
const readout = frameReadout($('#frame-readout'), $('#show-frames'), invalidate)
function invalidate() {
  requested = true
  schedule()
}
let view, rail, loadingRail
try {
  view = viewport(canvas, invalidate, localOnly, {
    beforeRender: (point, roads) => rail?.update(point, roads),
  })
} catch (error) {
  message.textContent = 'This view needs WebGL 2. Try a browser with hardware acceleration enabled.'
  throw error
}
let locked = false,
  request,
  routeError = initial?.error
const walker = pedestrian(view, p)
let openingStreet, openingTimer,
  walking = false,
  dropTarget = null,
  flight = null,
  walkNotice,
  noticeTimer
const drawMap = minimap(p, () => openPlan(), view.tileAt)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const wheel = wheelZoom()
let wheelX, wheelY, wheelTime
function unlock() {
  locked = false
  $('#up').ariaLabel = 'Ascend'
  $('#down').ariaLabel = 'Descend'
  $('#up').title = 'Ascend (E)'
  $('#down').title = 'Descend (Q)'
}
function clearSelection() {
  tour.stop()
  leaveWalk()
  request?.abort()
  unlock()
  routeError = null
  selection.clear()
  invalidate()
}
function recenter() {
  leaveWalk()
  const focus = selection.target
  if (!focus) return
  $('#up').ariaLabel = $('#up').title = 'Zoom in'
  $('#down').ariaLabel = $('#down').title = 'Zoom out'
  locked = true
  jump(frameAddress(focus))
}
function turn(yaw, pitch, zoom = 1) {
  travel = null
  const focus = selection.target
  const distance = Math.hypot(p.x - focus.x, p.z - focus.z) / Math.max(0.02, Math.cos(p.pitch))
  Object.assign(p, orbit(focus, yaw, pitch, distance * zoom))
  invalidate()
}
const selection = buildingSelection(view, localOnly, recenter)
async function select(r) {
  closeSubway()
  wheel.stop()
  clearSelection()
  closeMenus()
  travel = null
  request = new AbortController()
  return selection.select(r, request.signal)
}
$('#center').onclick = recenter
$('#dismiss').onclick = clearSelection
$('#oti').textContent = localOnly ? 'Local model · NYC OTI' : 'NYC OTI · 2024 textures'
addEventListener('hashchange', () => {
  const next = localRoute(location.hash)
  if (localOnly !== !!next) {
    location.reload()
    return
  }
  if (plan.open) plan.close()
  if (!next) {
    const map = mapLink(location.hash)
    if (map) return openPlan(map)
    const station = subwayLink(location.hash)
    if (station) return showSubway(station.id, station.platform, station.ride)
    visit(linkedPlace(location.hash, localOnly) || places[0])
    if (selected.walk) toggleWalk()
    return
  }
  if (next.error) {
    closeSubway()
    clearSelection()
    routeError = next.error
    return
  }
  select(next)
})

function flightSpeed() {
  return speed * (boosted ? 3 : 1)
}
function setBoost(on) {
  boosted = on
  $('#speed span').textContent = `${flightSpeed()}×`
  $('#speed').classList.toggle('boosted', boosted)
}
function releaseControls() {
  releaseFlight()
  cancelGlide()
  tap = null
  wheel.stop()
  keys.clear()
  setBoost(false)
}
function jump(to) {
  tour.stop()
  wheel.stop()
  const distance = Math.hypot(to.x - p.x, to.z - p.z)
  const duration = reducedMotion.matches ? 0 : Math.min(3600, 750 + distance * 0.26)
  travel = { from: { ...p }, to, start: performance.now(), duration }
  invalidate()
}
function visit(place) {
  closeSubway()
  closeMenus()
  selected = place
  clearSelection()
  if (place.tour) {
    releaseControls()
    travel = null
    canvas.focus()
    tour.start(place.tour)
  } else jump(place.view)
}
$('#home').onclick = () => destination(home)
$('#reset').onclick = () => {
  if (rail?.below) {
    releaseControls()
    rail.reset()
    return invalidate()
  }
  if (!walking) return selection.target ? recenter() : visit(selected)
  releaseControls()
  inspection.close()
  Object.assign(p, flight.start)
  magnify(view.camera, view.camera.zoom)
  invalidate()
}
$('#north').onclick = () => {
  if (walking) {
    cancelGlide()
    p.yaw = 0
    invalidate()
  } else if (locked) turn(0, p.pitch)
  else jump({ ...p, yaw: 0 })
}
function rise(amount) {
  tour.stop()
  if (walking || dropTarget) return
  wheel.stop()
  if (locked) {
    turn(p.yaw, p.pitch, amount > 0 ? 0.8 : 1.25)
    return
  }
  travel = null
  p.y += amount
  constrain(p)
  invalidate()
}
$('#up').onclick = () => rise(50)
$('#down').onclick = () => rise(-50)
$('#labels').onclick = (e) => {
  const hidden = ($('#markers').hidden = !$('#markers').hidden)
  e.currentTarget.setAttribute('aria-pressed', String(!hidden))
  invalidate()
}
$('#help').onclick = () => {
  releaseControls()
  guide.showModal()
}

function destination(place) {
  const hash = !localOnly && placeLink(place)
  if (hash && location.hash !== hash) location.hash = hash
  else {
    visit(place)
    if (place.walk) toggleWalk()
  }
}
const tour = flyby($('#tour'), p, invalidate, destination)
placeBrowser(
  p,
  localOnly,
  destination,
  () => {
    releaseControls()
    closeMenus()
  },
  (point) => openPlan('streets', point),
)
const closeSearch = search({
  input: $('#query'),
  popup: $('#places'),
  list: $('#destinations'),
  shops,
  eye: () => p,
  locate(row) {
    if (row.type === 'station') return showSubway(row.id)
    visit(namedStop(row))
    toggleWalk()
  },
  play() {
    location.assign('./roof.html')
  },
  walkShop(hash) {
    if (location.hash === hash) {
      visit(linkedPlace(location.hash, localOnly))
      toggleWalk()
    } else location.hash = hash
  },
  localOnly,
  onOpen() {
    releaseControls()
  },
  visit: destination,
  select,
})
function closeMenus() {
  closeSearch()
  for (const el of document.querySelectorAll('[data-menu]')) {
    $('#' + el.dataset.menu).hidden = true
    el.setAttribute('aria-expanded', 'false')
  }
}
const styles = $('#styles')
function setStyle(style) {
  const illustrated = style === 'illustrated'
  if (inspection.open && !inspection.target?.ring) inspection.close()
  for (const button of styles.children)
    button.setAttribute('aria-pressed', String(button.dataset.style === style))
  view.setIllustrated(illustrated)
  closeMenus()
}
for (const button of styles.children) button.onclick = () => setStyle(button.dataset.style)
closeMenus()
for (const el of document.querySelectorAll('[data-menu]')) {
  el.onclick = () => {
    const menu = $('#' + el.dataset.menu),
      open = menu.hidden
    closeMenus()
    if (open) {
      el.setAttribute('aria-expanded', 'true')
      menu.hidden = false
    }
  }
}
document.addEventListener('pointerdown', (e) => {
  cancelGlide()
  if (!e.target.closest('.menu,[data-menu],#searchbox')) closeMenus()
})
for (const item of document.querySelectorAll('[data-mode],[data-speed]')) {
  item.onclick = () => {
    for (const other of item.parentElement.querySelectorAll('[data-mode],[data-speed]'))
      other.setAttribute('aria-pressed', String(other === item))
    if (item.dataset.mode) {
      mode = item.dataset.mode
      setStyle('illustrated')
      icon($('#light i'), mode)
      $('#light span').textContent = item.textContent
    } else {
      speed = Number(item.dataset.speed)
      setBoost(boosted)
    }
    closeMenus()
    invalidate()
  }
}

// High and Photoreal move like Standard. Stand still and the picture develops in place.
const picture = $('#picture')
let quality = 'standard',
  settling
function setGrade(name) {
  if (name === quality) return
  quality = name
  for (const button of $('#grades').children)
    button.setAttribute('aria-pressed', String(button.dataset.grade === name))
  picture.hidden = true
  view.setGrade(name)
  remember(name, () => localStorage)
}
for (const button of $('#grades').children)
  button.onclick = () => {
    setGrade(button.dataset.grade)
    closeMenus()
  }
function developing(done) {
  picture.hidden = false
  picture.disabled = done !== 1
  if (done == null) {
    $('#picture span').textContent = 'Still unavailable'
    return
  }
  $('#picture span').textContent = done < 1 ? Math.floor(100 * done) + '%' : 'Save picture'
}
picture.onclick = () => {
  const source = view.print()
  const place = (walking && $('#street-name').textContent) || selected.name
  if (source)
    print(source, $('#credits').textContent.replace(/\s+/g, ' ').trim(), filename(place, mode, quality))
}
setGrade(remembered(() => localStorage))

const canInspect = () => !dropTarget && !restoring && !selection.pending && !rail?.below
const inspection = streetInspection(canInspect, view)
let tap
// Only preview once the mouse settles. This uses the cheap indexed floors,
// never a triangle cast against every building on pointermove.
const targetRing = $('#landing-ring')
let gliding, previewTimer, targetPoint
function clearPreview() {
  clearTimeout(previewTimer)
  targetRing.hidden = true
}
function cancelGlide() {
  gliding = targetPoint = null
  clearPreview()
}
function groundPath(ndc) {
  const camera = view.camera
  return walker.path(new Vector3(ndc.x, ndc.y, 0).unproject(camera).sub(camera.position))
}
function showTarget({ x, y, z }) {
  const point = new Vector3(x, y - eye, z).project(view.camera)
  targetRing.style.left = `${(1 + point.x) * 50}%`
  targetRing.style.top = `${(1 - point.y) * 50}%`
  targetRing.hidden = false
}
const screenPoint = (x, y) => ({ x: (2 * x) / innerWidth - 1, y: 1 - (2 * y) / innerHeight })
canvas.onpointerleave = clearPreview
addEventListener('resize', clearPreview)
function preview(e) {
  clearPreview()
  if (!walking || e.pointerType !== 'mouse' || pointers.size || gliding || keys.size || wheel.active)
    return
  previewTimer = setTimeout(() => {
    const path = groundPath(screenPoint(e.x, e.y))
    if (path) showTarget(path.at(-1))
  }, 55)
}
async function inspectBuilding(x, y, allowMove = false) {
  if (!canInspect()) return
  tour.stop()
  travel = null
  wheel.stop()
  cancelGlide()
  const ndc = screenPoint(x, y)
  const station = walking && rail?.pick(ndc)
  if (station) return showSubway(station, true)
  const reach = walking ? streetReach : Infinity
  const hit = pickBuilding(view.camera, ndc, view.nearbyBuildings(reach), reach)
  if (!hit) {
    inspection.close()
    if (!walking || !allowMove || keys.size) return
    const path = groundPath(ndc)
    if (!path) return
    targetPoint = path.at(-1)
    gliding = glide(p, path, performance.now())
    invalidate()
    return
  }
  return inspection.show(hit)
}
const pointers = new Map()
function zoom(x, y, scale) {
  if (rail?.below) return rail.zoom(scale)
  if (walking) return magnify(view.camera, scale)
  dolly(p, view.camera, view.ground, (2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight, scale)
}
function separation() {
  const [a, b] = pointers.values()
  return Math.max(8, Math.hypot(a.x - b.x, a.y - b.y))
}
canvas.onpointerdown = (e) => {
  tour.stop()
  wheel.stop()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  tap = canInspect() && pointers.size === 1 && e.button === 0 ? e : null
  travel = null
}
canvas.onpointerup = (e) => {
  if (tap?.pointerId === e.pointerId && Math.hypot(tap.x - e.x, tap.y - e.y) < 6)
    inspectBuilding(e.x, e.y, true)
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (tap?.pointerId === e.pointerId) tap = null
  pointers.delete(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (dropTarget) return
  const prev = pointers.get(e.pointerId)
  if (!prev) return preview(e)
  if (tap) {
    // Don't nudge the view on a slightly unsteady tap.
    if (Math.hypot(tap.x - e.x, tap.y - e.y) < 6) return
    tap = null
  }
  const pinch = pointers.size === 2 ? separation() : 0
  pointers.set(e.pointerId, e)
  if (pinch) {
    const scale = pinch / separation()
    if (locked) return turn(p.yaw, p.pitch, scale)
    const [a, b] = pointers.values()
    zoom((a.x + b.x) / 2, (a.y + b.y) / 2, scale)
  } else if (locked) {
    const scale = 2.8 / innerHeight
    return turn(p.yaw - (e.x - prev.x) * scale, p.pitch - (e.y - prev.y) * scale)
  } else {
    const sensitivity = (view.camera.getEffectiveFOV() * rad) / innerHeight
    // A portrait swipe should turn a corner, not require a dozen drags.
    const horizontal =
      e.pointerType === 'touch'
        ? Math.max(sensitivity, 1.9 / (innerWidth * view.camera.zoom))
        : sensitivity
    if (rail?.below) {
      rail.move(0, 0, (prev.x - e.x) * horizontal, (prev.y - e.y) * sensitivity)
      return invalidate()
    }
    p.yaw -= (e.x - prev.x) * horizontal
    p.pitch -= (e.y - prev.y) * sensitivity
    if (walking) walker.look()
    else constrain(p)
  }
  invalidate()
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    const delta = wheelDelta(e)
    if (!delta || dropTarget) return
    cancelGlide()
    if (locked) {
      turn(p.yaw, p.pitch, Math.exp(delta))
      return
    }
    tour.stop()
    travel = null
    wheelX = e.clientX
    wheelY = e.clientY
    if (!wheel.active) wheelTime = performance.now()
    wheel.add(delta)
    invalidate()
  },
  { passive: false },
)
function flyAbove({ x, z }) {
  closeSubway()
  clearSelection()
  jump(constrain({ x, z: z + 145, y: 230, yaw: 0, pitch: Math.atan2(230 - view.ground(x, z), 145) }))
}
const plan = $('#plan')
let mapSession = 0
let disposeMap
function cleanMap() {
  mapSession++
  disposeMap?.()
  disposeMap = undefined
}
plan.onclose = () => {
  if (!plan.open) cleanMap()
}
$('#plan-close').onclick = () => plan.close()
async function openPlan(year, point) {
  if (plan.open) return
  cleanMap()
  const session = mapSession
  const start = point ?? (walking ? { ...p } : aimPoint())
  releaseControls()
  cancelGlide()
  closeMenus()
  plan.showModal()
  $('#plan-status').textContent = 'Opening map…'
  try {
    const { openMap } = await import('./plan.js')
    if (plan.open && session === mapSession)
      disposeMap = openMap(plan, start, localOnly, year, flyAbove, (id) => showSubway(id))
  } catch (error) {
    console.warn(error)
    $('#plan-status').textContent = 'Map unavailable. Close and reopen to retry.'
  }
}
const showAtlas = atlas(view, select, flyAbove)
function openAtlas() {
  releaseControls()
  closeMenus()
  closeSubway()
  const record = inspection.target
  if (record?.bin && record.ring) showAtlas(record.point, record)
  else showAtlas(walking ? p : aimPoint())
}
function aimPoint() {
  const point = travel?.to || p
  const at = (view) => Math.hypot(point.x - view.x, point.z - view.z) < 1
  const atStop = at(selected.view) || (selected.returnView && at(selected.returnView))
  let range = Math.min(1500, point.y / Math.max(0.01, Math.tan(point.pitch)))
  const aim = () => ({
    x: point.x + Math.sin(point.yaw) * range,
    z: point.z - Math.cos(point.yaw) * range,
  })
  for (let i = 0; i < 3; i++) {
    const { x, z } = aim()
    range = Math.min(
      1500,
      Math.max(0, point.y - view.ground(x, z)) / Math.max(0.01, Math.tan(point.pitch)),
    )
  }
  const focus = selection.target
  return locked && focus ? focus : atStop ? selected : aim()
}
function walkUI() {
  document.body.classList.toggle('walking', walking)
  $('#walk').setAttribute('aria-pressed', String(walking))
  $('#walk span').textContent = walking ? 'Ascend' : dropTarget ? 'Cancel' : 'Descend'
  $('#walk').title = walking
    ? 'Ascend to flight (Space)'
    : dropTarget
      ? 'Cancel landing (Space)'
      : 'Descend to the street (Space)'
  $('#street-name').hidden = !walking
  $('#height').hidden = walking
  releaseControls()
  invalidate()
}
function leaveWalk() {
  restoring = null
  inspection.close()
  walkNotice = null
  clearTimeout(noticeTimer)
  if (!flight) return
  Object.assign(p, flight.camera)
  locked = flight.locked
  flight = dropTarget = null
  walking = false
  view.setWalking(false)
  walkUI()
}
function toggleWalk() {
  tour.stop()
  closeSubway()
  closeMenus()
  canvas.focus()
  if (flight) return leaveWalk()
  if (selection.pending || routeError) return
  inspection.close()
  walkNotice = null
  const target = aimPoint()
  const { x, z, streetView } = target.landing ?? target
  const camera = { ...(target.returnView ?? travel?.to ?? p) }
  flight = { camera, locked }
  travel = null
  dropTarget = { x, z, y: 1, yaw: camera.yaw, pitch: 0.025, streetView, lookAt: target.lookAt }
  walkUI()
}
function onFoot() {
  flight.start = { ...p }
  walking = true
  loadSubway().catch((error) => console.warn('Subway stairs unavailable', error))
  locked = false
  dropTarget = null
  walkUI()
}
let restoring = null,
  streetsReady = false
const hand = pilot({
  p,
  canvas,
  walker,
  walking: () => walking && !travel && !dropTarget,
  ready: () => streetsReady && !travel && !dropTarget && !restoring && !routeError && !selection.pending,
  wake: invalidate,
  async land() {
    if (!flight) toggleWalk()
    const late = performance.now() + 20000
    while (flight && !walking && performance.now() < late) await hand.frame()
  },
  async come(q) {
    const camera = constrain({ x: q.x, y: 60, z: q.z, yaw: q.yaw, pitch: 0.9 })
    if (camera.x !== q.x || camera.z !== q.z || routeError || restoring) return false
    if (selection.pending) return false
    // Prioritize the saved block like a landing. Don't move the camera until
    // the pavement is there and we know the saved height still matches.
    restoring = q
    try {
      const late = performance.now() + 20000
      while (restoring === q && performance.now() < late) {
        const stood = walker.restore(q)
        if (stood === undefined) {
          await hand.frame()
          continue
        }
        if (!stood) return false
        tour.stop()
        closeSubway()
        inspection.close()
        travel = null
        flight = { camera, locked: false, hint }
        onFoot()
        restoring = null
        await hand.frame()
        return true
      }
      return false
    } finally {
      if (restoring === q) restoring = null
      invalidate()
    }
  },
})
globalThis.pilot = hand.api
function tryLanding(pending) {
  if (walker.drop(dropTarget)) {
    if (dropTarget.entrance) {
      const e = dropTarget.entrance
      p.yaw = Math.atan2(e.x - p.x, p.z - e.z)
      p.pitch = 0.065
    }
    if (dropTarget.streetView) {
      const { yaw, pitch } = dropTarget.streetView
      Object.assign(p, { yaw, pitch })
    }
    const at = dropTarget.lookAt
    if (at) {
      p.yaw = Math.atan2(at.x - p.x, p.z - at.z)
      p.pitch = -0.1
    }
    onFoot()
  } else if (!pending) {
    leaveWalk()
    walkNotice = 'No clear sidewalk nearby. Try another block.'
    noticeTimer = setTimeout(() => {
      walkNotice = null
      invalidate()
    }, 3800)
  }
}
$('#walk').onclick = toggleWalk
function streetReadout() {
  const landing = selected.landing ?? selected
  $('#street-name').textContent =
    landing.walk && Math.hypot(p.x - landing.x, p.z - landing.z) < 18
      ? landing.name
      : Math.hypot(p.x - 545, p.z + 1878) < 60
        ? 'Washington Square Park'
        : walker.label() ||
          (Math.hypot(p.x - 1164, p.z + 2472) < 45 ? 'Union Square Park' : 'Street level')
}
function startMotion(k) {
  cancelGlide()
  tour.stop()
  if (dropTarget || (walking && (k === 'q' || k === 'e'))) return
  wheel.stop()
  if (!walking) unlock()
  travel = null
  if (!keys.has(k)) {
    keys.add(k)
    // A tap can begin and end before the next animation frame.
    if (!requested || k === 'forward' || k === 'backward') {
      advance(0.035)
      last = performance.now()
    }
  }
  invalidate()
}
addEventListener('keydown', (e) => {
  if (
    $('#finder').open ||
    guide.open ||
    $('#boroughs').open ||
    $('#atlas').open ||
    plan.open ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey
  )
    return
  const k = e.key.toLowerCase()
  if (rail?.below && [' ', 'b', 'e', 'q'].includes(k)) return
  if (k === 'escape') {
    if (document.querySelector('.menu:not([hidden])')) return closeMenus()
    if (tour.active) {
      closeMenus()
      return tour.stop()
    }
    if (rail?.below) {
      releaseControls()
      return rail.surface()
    }
    if (!$('#rail-panel').hidden) return closeSubway()
    if (inspection.open) return inspection.close()
    if (flight) leaveWalk()
    wheel.stop()
    closeMenus()
    travel = null
    return
  }
  if (
    e.defaultPrevented ||
    e.target.matches('input[type=search],select') ||
    (k === ' ' && e.target.closest('button, a, input, summary, [role=button], [contenteditable]'))
  )
    return
  if (rail?.below && ['+', '=', '-'].includes(k)) {
    e.preventDefault()
    rail.zoom(k === '-' ? 1.25 : 0.8)
    return invalidate()
  }
  if (k === '/' || k === 'x') {
    e.preventDefault()
    if (!e.repeat) {
      if (k === '/') {
        $('#query').focus()
        $('#query').click()
      } else $('#browse').click()
    }
    return
  }
  if (e.target.matches('input[type=range]') && k.startsWith('arrow')) return
  if (k === 'shift' || e.shiftKey) setBoost(true)
  if (motionKeys.includes(k)) {
    startMotion(k)
  } else if (k === 'i') {
    if (!e.repeat) inspectBuilding(innerWidth / 2, innerHeight / 2)
  } else if (k === 'g' || k === ' ') {
    if (!e.repeat) toggleWalk()
  } else if (k === 'v') {
    if (!e.repeat) setStyle(styles.querySelector('[aria-pressed=false]').dataset.style)
  } else if (k === 't') {
    if (!e.repeat) $('#subway').click()
  } else if (k === 'b' && !e.repeat) openAtlas()
  else if (k === 'p' && !e.repeat) readout.toggle()
  else if (k === 'r') $('#reset').click()
  else if (k === '+' || k === '=') rise(50)
  else if (k === '-') rise(-50)
  else if (k === 'm' && !e.repeat) openPlan()
  else if (k === '?') $('#help').click()
  else return
  e.preventDefault()
})
addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase())
  if (e.key === 'Shift') setBoost(e.shiftKey)
})
addEventListener('blur', releaseControls)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    releaseControls()
  }
})

$('#park-label').onclick = () => {
  if (selected.entranceWalk) location.hash = 'walk=' + selected.entranceWalk
}
const showLabels = placeLabels(visit)
function advance(dt) {
  const { forward, climb, turn, tilt } = motion(keys, dt)
  if (rail?.below) return rail.move(forward * dt * (boosted ? 4 : 1.95), 0, turn, tilt)
  const lens = walking ? view.camera.zoom : 1
  p.yaw += turn / lens
  p.pitch += tilt / lens
  if (walking) return walker.move(forward, 0, dt, boosted)
  const step = dt * flightSpeed()
  p.y += climb * step * 125
  const amount = step * (55 + p.y * 0.14)
  move(p, amount * forward, 0)
}
function frame(t, spent) {
  clearTimeout(settling)
  picture.hidden = true
  requested = false
  if (openingStreet && openingStreet === dropTarget) {
    // A worker reply (including failure) wakes the next frame. A successful
    // landing or cancellation invalidates the view with its actual camera.
    message.textContent = 'Finding a sidewalk…'
    tryLanding(view.prepareStreet(dropTarget))
    return
  }
  if (openingStreet) {
    clearTimeout(openingTimer)
    openingStreet = null
  }
  const dt = Math.min(0.12, (t - last) / 1000)
  last = t
  if (travel) {
    const progress = travel.duration ? Math.max(0, Math.min(1, (t - travel.start) / travel.duration)) : 1
    Object.assign(p, interpolate(travel.from, travel.to, progress))
    if (progress === 1) travel = null
  } else if (gliding) {
    if (!gliding(reducedMotion.matches ? Infinity : t)) cancelGlide()
  } else if (keys.size) {
    advance(Math.max(0, dt))
  }
  if (wheel.active) {
    const elapsed = reducedMotion.matches ? Infinity : Math.max(0.004, (t - wheelTime) / 1000)
    wheelTime = t
    zoom(wheelX, wheelY, wheel.step(elapsed))
  }
  const moving = !!gliding || keys.size > 0 || wheel.active
  const status = view.draw(p, t, restoring || dropTarget || travel?.to, mode, moving || !!travel, spent)
  const record = readout.begin(view.renderInfo, !!status.finish)
  if (gliding) showTarget(targetPoint)
  if (dropTarget) tryLanding(status.pending)
  // Missing optional photo textures don't keep scripts from walking the loaded map.
  streetsReady = !status.pending && !status.missing && !status.failed && !status.outside
  const failed = status.failed || status.photos.failed
  retry = failed && !status.workerFailed
  message.hidden =
    !walkNotice &&
    !dropTarget &&
    !routeError &&
    !status.outside &&
    !failed &&
    !status.studiesMissing &&
    (!status.missing || !!travel || moving)
  message.classList.toggle('warning', !!(failed || status.studiesMissing))
  message.classList.toggle('streaming', walking && !!status.missing && !walkNotice && !routeError)
  message.textContent =
    (status.workerFailed && 'Map engine unavailable. Reload to try again.') ||
    walkNotice ||
    (dropTarget && 'Finding a sidewalk…') ||
    routeError ||
    (status.studiesMissing &&
      !failed &&
      'Some building studies are unavailable. Reload to try again.') ||
    (status.outside
      ? 'Outside local map coverage'
      : status.photos.failed && !status.failed
        ? 'Some city textures unavailable'
        : failed
          ? 'Some map tiles are unavailable. Retrying…'
          : walking ? 'Loading nearby streets…' : 'Loading New York…')
  if (walking) streetReadout()
  else $('#height span').textContent = Math.round(p.y) + ' m'
  $('#north b').style.transform = `rotate(${-p.yaw}rad)`
  if (!tour.active) {
    if (!rail?.below) drawMap()
    if (!walking) showLabels(view.camera, p, selected, inspection.open ? null : selection.target, locked)
  }
  if (travel || moving) invalidate()
  // Arm the idle timer only once the city is on screen (both passes after rain).
  function drawn() {
    record?.(performance.now(), view.renderInfo, canvas)
    hand.drawn(status)
    if (status.develop && !moving && hand.api.ready() && !requested) {
      settling = setTimeout(() => {
        if (requested) return
        const step = status.develop(developing)
        if (step) schedule.whenIdle(step)
        else developing(null)
      }, 250)
    }
  }
  if (!status.finish) return drawn()
  return () => {
    status.finish()
    drawn()
  }
}
setInterval(() => {
  if (retry) invalidate()
}, 5000)
function goToStation(to) {
  clearSelection()
  releaseControls()
  travel = null
  Object.assign(p, to)
  canvas.focus()
}
function stationWalk(point, id) {
  closeSubway()
  clearSelection()
  travel = null
  toggleWalk()
  const exit = { J31: 'kosciuszko', A31: 'ace-14', L01: 'ace-14', 133: 'sheridan' }[id]
  if (exit && dropTarget) {
    const { x, z, streetView } = [...places, ...unlisted].find((place) => place.walk === exit)
    Object.assign(dropTarget, { x, z, streetView })
    return
  }
  if (dropTarget)
    Object.assign(dropTarget, {
      x: point.x + 5.25,
      z: point.z + 2.91,
      yaw: -1.06,
      entrance: point,
      streetView: null,
    })
}
async function loadSubway() {
  loadingRail ??= import('./subway.js')
    .then((m) => m.subway(view, localOnly, invalidate, goToStation, stationWalk))
    .then((result) => {
      rail = result
      invalidate()
      return rail
    })
    .catch((error) => {
      loadingRail = null
      throw error
    })
  return loadingRail
}
let railRequest = 0
function closeSubway() {
  if ($('#rail-panel').hidden) return
  railRequest++
  $('#rail-panel').hidden = true
  $('#subway').setAttribute('aria-pressed', 'false')
  rail?.close()
  releaseControls()
}
async function showSubway(id, platform = false, ride) {
  const point = walking ? { ...p } : aimPoint(),
    request = ++railRequest
  closeMenus()
  clearSelection()
  releaseControls()
  $('#rail-status').textContent = 'Loading subway…'
  $('#rail-panel').hidden = false
  $('#subway').setAttribute('aria-pressed', 'true')
  try {
    const layer = await loadSubway()
    if (request === railRequest) {
      layer.open(point, id)
      if (platform || ride) layer.enter(ride)
    }
  } catch (error) {
    console.warn(error)
    $('#rail-status').textContent = 'Subway unavailable. Toggle to retry.'
  }
}
$('#rail-close').onclick = closeSubway
$('#subway').onclick = () => ($('#rail-panel').hidden ? showSubway() : closeSubway())
const releaseFlight = phoneControls({
  closeSearch,
  start: startMotion,
  stop: (key) => keys.delete(key),
})
const initialStation = subwayLink(location.hash)
const initialMap = mapLink(location.hash)
if (initialMap) openPlan(initialMap)
else if (initialStation) showSubway(initialStation.id, initialStation.platform, initialStation.ride)
else if (initial && !initial.error) select(initial)
else if (!initial && selected.tour) tour.start(selected.tour)
else if (!initial && selected.walk) {
  toggleWalk()
  if (selected === home && dropTarget) {
    openingStreet = dropTarget
    // On a slow connection show the regular aerial approach while we wait.
    openingTimer = setTimeout(() => {
      openingStreet = null
      invalidate()
    }, 1800)
  }
}
invalidate()
