import './style.css'
import './finder.css'
import { phoneControls } from './phone.js'
import { fitted as storefronts } from './storefronts.js'
import { finder } from './finder.js'
import { flyby, tours } from './flyby.js'
import { motionKeys, motion } from './keyboard.js'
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
import { localRoute, profile, frameAddress, orbit } from './address.js'
import { lotUses, lotLabels } from './uses.js'
import { buildingRecord, localRecord } from './records.js'
import { pickBuilding } from './pick.js'
import { exteriors, exteriorFacts } from './exteriors.js'
import { search } from './search.js'
import shops from 'virtual:shops'
import { surveyed } from './canopy.js'
import { streetTrees } from './trees.js'
import { survey, outline } from './block.js'
import './park-guide.css'
import { parkGuide } from './park-guide.js'
import { neighborhood, directory } from './neighborhoods.js'
import { property } from './park-directory.js'
import { rideLink } from './ride.js'
import { minimap } from './map.js'

const $ = (selector) => document.querySelector(selector)
const canvas = $('#city'),
  message = $('#message'),
  guide = $('#guide')
const base = new URL('.', document.baseURI).href
const initial = localRoute(location.hash),
  localOnly = !!initial
function linkedPlace() {
  if (location.hash.startsWith('#tour=')) return tours.find((t) => t.tour === location.hash.slice(6))
  const shop = storefronts.find((s) => s.hash === location.hash)
  if (shop) return shop.stop
  if (!localOnly && location.hash.startsWith('#area=')) return neighborhood(location.hash.slice(6))
  if (!localOnly && location.hash.startsWith('#park=')) return property(location.hash.slice(6))
  // A shop link carries just the fitted wall frame, never contributor text.
  const match =
    /^#walk=shop:(-?\d{1,5}(?:\.\d{1,2})?),(-?\d{1,5}(?:\.\d{1,2})?),(-?\d(?:\.\d{1,4})?)$/.exec(
      location.hash,
    )
  if (match) {
    const [x, z, angle] = match.slice(1).map(Number)
    const yaw = angle + Math.PI,
      dx = Math.sin(yaw),
      dz = -Math.cos(yaw)
    const entry = constrain({ x: x - 5.6 * dx, z: z - 5.6 * dz, y: 1, yaw, pitch: -0.12 })
    return {
      walk: 'shop',
      x: entry.x,
      z: entry.z,
      streetView: { yaw, pitch: -0.12, entry: true, shop: true },
      view: { ...entry, y: 18, pitch: 1.1 },
    }
  }
  return [...places, ...unlisted].find(
    (l) =>
      (l.walk && location.hash === `#walk=${l.walk}`) ||
      (l.slug && location.hash === `#place=${l.slug}`),
  )
}
let selected = linkedPlace() || places[0]
const p = initial && !initial.error ? frameAddress(initial) : { ...selected.view },
  keys = new Set()
let travel = null,
  speed = Number($('[data-speed][aria-pressed="true"]').dataset.speed),
  boosted = false,
  mode = 'day'
let requested = false,
  last = 0,
  failed = false
const schedule = frameLoop(canvas, frame, () => view.gl)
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
let focus = null,
  locked = false,
  request,
  routeError = initial?.error
const walker = pedestrian(view, p)
let walking = false,
  dropTarget = null,
  flight = null,
  walkNotice,
  noticeTimer
const drawMap = minimap(
  p,
  (x, z) => {
    leaveWalk()
    unlock()
    jump({ ...p, x, z })
  },
  invalidate,
  localOnly,
)
const hint = $('#hint').innerHTML
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const wheel = wheelZoom()
let wheelX, wheelY, wheelTime
function unlock() {
  if (locked) $('#hint').innerHTML = hint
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
  focus = null
  routeError = null
  $('#info').hidden = true
  $('#pin').hidden = true
  view.select(null)
  view.setTrees(null)
  invalidate()
}
function recenter() {
  leaveWalk()
  if (!focus) return
  $('#up').ariaLabel = $('#up').title = 'Zoom in'
  $('#down').ariaLabel = $('#down').title = 'Zoom out'
  locked = true
  $('#hint').textContent = 'Drag to orbit  ·  Scroll or pinch to zoom  ·  W/S fly  ·  A/D turn'
  jump(frameAddress(focus))
}
function turn(yaw, pitch, zoom = 1) {
  travel = null
  const distance = Math.hypot(p.x - focus.x, p.z - focus.z) / Math.max(0.02, Math.cos(p.pitch))
  Object.assign(p, orbit(focus, yaw, pitch, distance * zoom))
  invalidate()
}
function buildingSummary(r) {
  return [
    r.lotUse && `Lot: ${lotLabels[r.lotUse]}`,
    r.year && `Built ${r.year}`,
    r.floors && `${r.floors} ${r.floors === 1 ? 'floor' : 'floors'}`,
    r.height && `${Math.round(r.height)} m roof`,
  ]
    .filter(Boolean)
    .join(' · ')
}
function facts(r) {
  const row = r.walls?.get(r.bin)
  $('#architecture').textContent = row ? exteriorFacts(row).join('\n') : ''
  $('#address').textContent = r.address || 'Selected location'
  $('#area').textContent = [r.name, r.neighbourhood, r.borough, r.postalcode].filter(Boolean).join(' · ')
  $('#facts').textContent = buildingSummary(r)
}
async function select(r) {
  closeSubway()
  wheel.stop()
  clearSelection()
  closeMenus()
  travel = null
  request = new AbortController()
  const { signal } = request
  $('#info').hidden = false
  facts(r)
  $('#highlight').checked = r.highlight
  $('#highlight').disabled = true
  $('#source').textContent = 'Looking up building…'
  const [details, walls, uses] = await Promise.all([
    localOnly
      ? localRecord(base, r.lon, r.lat)
      : profile(r, AbortSignal.any([signal, AbortSignal.timeout(4500)])),
    exteriors(base),
    lotUses(base),
  ])
  if (signal.aborted) return
  focus = {
    ...r,
    ...details,
    lotUse: uses.get(details?.bbl || r.bbl),
    walls,
    polys: details?.record ? outline(details.record) : r.ring ? [[r.ring]] : [],
  }
  if (r.ring) {
    for (const k of ['floors', 'height', 'year', 'name']) focus[k] ??= r[k]
    focus.address = r.address
  }
  focus.base = view.ground(r.x, r.z)
  facts(focus)
  $('#highlight').disabled = false
  view.select(focus)
  recenter()
  $('#source').textContent = localOnly
    ? 'Local model'
    : focus.record
      ? 'NYC footprint'
      : r.ring
        ? 'Local footprint'
        : 'Map model'
  if (localOnly || surveyed(focus.x, focus.z)) return
  streetTrees(focus, AbortSignal.any([signal, AbortSignal.timeout(8000)]), view.ground)
    .then((trees) => {
      if (!signal.aborted) view.setTrees(trees)
    })
    .catch(() => {}) // Parks coverage is optional
  const models = await survey(focus, AbortSignal.any([signal, AbortSignal.timeout(12000)])).catch(
    () => null,
  )
  if (signal.aborted || !models) return
  view.select(focus, models)
  if (models.has(focus.bin)) {
    focus.tip = models.get(focus.bin).model.height
    $('#source').textContent = '2014 survey mesh'
  }
}
$('#highlight').onchange = (e) => {
  if (!focus) return
  focus.highlight = e.target.checked
  view.highlight(focus.highlight)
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
    if (mapLink()) return openPlan(mapLink())
    const station = subwayLink()
    if (station) return showSubway(station.id, station.platform, station.ride)
    visit(linkedPlace() || places[0])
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
$('#home').onclick = () => visit(places[0])
$('#reset').onclick = () => {
  if (rail?.below) {
    releaseControls()
    rail.reset()
    return invalidate()
  }
  if (!walking) return focus ? recenter() : visit(selected)
  releaseControls()
  closeBuilding()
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
  const hash =
    !localOnly &&
    (place.tour
      ? '#tour=' + place.tour
      : place.walk
        ? '#walk=' + place.walk
        : place.slug
          ? '#place=' + place.slug
          : place.id && (place.polygons ? '#area=' : '#park=') + place.id)
  if (hash && location.hash !== hash) location.hash = hash
  else {
    visit(place)
    if (place.walk) toggleWalk()
  }
}
const tour = flyby($('#tour'), p, invalidate, destination)
const guideButton = $('#park-switch')
const gardenGuide = $('#park-guide')
function switchGuide(on) {
  $('#area-guide').hidden = on
  gardenGuide.hidden = !on
  guideButton.textContent = on ? '← All areas' : 'Central Park guide →'
  guideButton.setAttribute('aria-pressed', on)
  $('#areas-heading').textContent = on ? 'Central Park' : 'Five boroughs'
  if (on && !gardenGuide.childElementCount) {
    const stops = places.filter(
      (s) => s.park || s.streetView?.garden || s.walk === 'columbus' || s.slug === 'columbus',
    )
    parkGuide(gardenGuide, stops, (stop) => {
      $('#boroughs').close()
      destination(stop)
    })
  }
}
guideButton.onclick = () => switchGuide(gardenGuide.hidden)
const openCity = directory($('#boroughs'), destination)
$('#open-city').hidden = localOnly
function openAreas(park) {
  releaseControls()
  closeMenus()
  switchGuide(park)
  openCity()
}
$('#open-city').onclick = () => openAreas(false)
const openFinder = finder($('#finder'), p, destination, openAreas, localOnly)
$('#browse').onclick = () => {
  releaseControls()
  closeMenus()
  openFinder()
}
const closeSearch = search({
  input: $('#query'),
  popup: $('#places'),
  list: $('#destinations'),
  shops,
  play() {
    location.assign('./roof.html')
  },
  walkShop(hash) {
    if (location.hash === hash) {
      visit(linkedPlace())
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
const controls = $('#controls')
function instruments(show) {
  if (!show) releaseFlight()
  closeMenus()
  document.body.classList.toggle('instruments', show)
  controls.setAttribute('aria-expanded', String(show))
  invalidate()
}
controls.onclick = () => instruments(!document.body.classList.contains('instruments'))
function setStyle(style) {
  const illustrated = style === 'illustrated'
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

// Inspect only on a deliberate tap, never as part of a camera update. A new
// pick or leaving the sidewalk supersedes a pending local record read.
const building = $('#building')
let pickId = 0,
  tap
function closeBuilding() {
  pickId++
  building.hidden = true
}
$('#close-building').onclick = closeBuilding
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
  cancelGlide()
  closeBuilding()
  const ndc = screenPoint(x, y)
  const station = rail?.pick(ndc)
  if (station) return showSubway(station, true)
  const hit = pickBuilding(view.camera, ndc, view.nearbyBuildings())
  if (!hit) {
    if (!allowMove || keys.size) return
    const path = groundPath(ndc)
    if (!path) return
    targetPoint = path.at(-1)
    gliding = glide(p, path, performance.now())
    invalidate()
    return
  }
  if (hit.record) {
    building.querySelector('h2').textContent = hit.record.address
    building.querySelector('.summary').textContent = buildingSummary(hit.record)
    building.querySelector('.architecture').textContent = hit.record.source
    building.hidden = false
    return
  }
  const id = pickId
  building.querySelector('h2').textContent = 'Reading building…'
  building.querySelector('.summary').textContent = ''
  building.querySelector('.architecture').textContent = ''
  building.hidden = false
  const [r, walls, uses] = await Promise.all([
    buildingRecord(base, hit.bin, hit),
    exteriors(base),
    lotUses(base),
  ])
  if (id !== pickId || !walking) return
  const exterior = walls.get(hit.bin)
  building.querySelector('h2').textContent =
    hit.bin === 3043688
      ? '1182–1188 Broadway'
      : r?.address || r?.name || (hit.bin ? `Building ${hit.bin}` : 'Unidentified building')
  building.querySelector('.summary').textContent = r
    ? buildingSummary({ ...r, lotUse: uses.get(r.bbl) })
    : ''
  building.querySelector('.architecture').textContent = exterior
    ? exteriorFacts(exterior).join('\n')
    : 'Illustrated façade · No matched exterior record'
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
  if (!building.hidden) closeBuilding()
  tap = walking && pointers.size === 1 && e.button === 0 ? e : null
  travel = null
}
canvas.onpointerup = (e) => {
  if (walking && tap?.pointerId === e.pointerId && Math.hypot(tap.x - e.x, tap.y - e.y) < 6)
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
const mapLink = () => /^#map=(streets|1898|1924|1951|1996|2024)$/.exec(location.hash)?.[1]
$('#open-plan').onclick = () => openPlan()
$('#plan-close').onclick = () => plan.close()
async function openPlan(year) {
  if (plan.open) return
  cleanMap()
  const session = mapSession
  const start = walking ? { ...p } : aimPoint()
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
$('#open-atlas').onclick = () => {
  releaseControls()
  closeMenus()
  closeSubway()
  showAtlas(walking ? p : aimPoint())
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
  return locked && focus ? focus : atStop ? selected : aim()
}
function walkUI() {
  document.body.classList.toggle('walking', walking)
  $('#walk').setAttribute('aria-pressed', String(walking))
  $('#walk span').textContent = walking ? 'Fly up' : dropTarget ? 'Cancel' : 'Walk'
  $('#walk').title = walking ? 'Return to flight (G)' : 'Walk nearby (G)'
  $('#street-name').hidden = !walking
  $('#lens').hidden = !walking
  $('#height').hidden = walking
  releaseControls()
  invalidate()
}
function leaveWalk() {
  restoring = null
  closeBuilding()
  walkNotice = null
  clearTimeout(noticeTimer)
  if (!flight) return
  Object.assign(p, flight.camera)
  locked = flight.locked
  $('#hint').innerHTML = flight.hint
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
  if ((!focus && !$('#info').hidden) || routeError) return
  walkNotice = null
  const target = aimPoint()
  const { x, z, streetView } = target.landing ?? target
  const camera = { ...(target.returnView ?? travel?.to ?? p) }
  flight = { camera, locked, hint: $('#hint').innerHTML }
  travel = null
  dropTarget = { x, z, y: 1, yaw: camera.yaw, pitch: 0.025, streetView }
  walkUI()
}
function onFoot() {
  flight.start = { ...p }
  walking = true
  loadSubway().catch((error) => console.warn('Subway stairs unavailable', error))
  locked = false
  dropTarget = null
  $('#hint').textContent =
    'Drag to look  ·  Scroll or pinch to zoom  ·  Tap ground to move  ·  Tap buildings to inspect'
  walkUI()
}
let restoring = null,
  streetsReady = false
const hand = pilot({
  p,
  canvas,
  walker,
  walking: () => walking && !travel && !dropTarget,
  ready: () =>
    streetsReady && !travel && !dropTarget && !restoring && !routeError && (focus != null || $('#info').hidden),
  wake: invalidate,
  async land() {
    if (!flight) toggleWalk()
    const late = performance.now() + 20000
    while (flight && !walking && performance.now() < late) await hand.frame()
  },
  async come(q) {
    const camera = constrain({ x: q.x, y: 60, z: q.z, yaw: q.yaw, pitch: 0.9 })
    if (camera.x !== q.x || camera.z !== q.z || routeError || restoring) return false
    if (!focus && !$('#info').hidden) return false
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
        closeBuilding()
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
function lensStep(scale) {
  cancelGlide()
  wheel.stop()
  magnify(view.camera, scale)
  invalidate()
}
$('#lens-in').onclick = () => lensStep(1 / 1.5)
$('#lens-out').onclick = () => lensStep(1.5)
$('#lens-reset').onclick = () => lensStep(view.camera.zoom)
function streetReadout() {
  const landing = selected.landing ?? selected
  $('#street-name').textContent =
    landing.walk && Math.hypot(p.x - landing.x, p.z - landing.z) < 18
      ? landing.name
      : Math.hypot(p.x - 545, p.z + 1878) < 60
        ? 'Washington Square Park'
        : walker.label() ||
          (Math.hypot(p.x - 1164, p.z + 2472) < 45 ? 'Union Square Park' : 'Street level')
  $('#lens-reset').textContent = `${+view.camera.zoom.toFixed(1)}×`
}
function startMotion(k) {
  cancelGlide()
  tour.stop()
  if (!building.hidden) closeBuilding()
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
    if (document.body.classList.contains('instruments')) return instruments(false)
    if (tour.active) {
      closeMenus()
      return tour.stop()
    }
    if (rail?.below) {
      releaseControls()
      return rail.surface()
    }
    if (!$('#rail-panel').hidden) return closeSubway()
    if (!building.hidden) return closeBuilding()
    if (flight) leaveWalk()
    wheel.stop()
    closeMenus()
    travel = null
    return
  }
  if (
    e.defaultPrevented ||
    e.target.matches('input[type=search],select') ||
    (k === ' ' && e.target.matches('input'))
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
  } else if (walking && k === 'i') {
    if (!e.repeat) inspectBuilding(innerWidth / 2, innerHeight / 2)
  } else if (k === 'g') {
    if (!e.repeat) toggleWalk()
  } else if (k === 'v') {
    if (!e.repeat) setStyle(styles.querySelector('[aria-pressed=false]').dataset.style)
  } else if (k === 't') {
    if (!e.repeat) $('#subway').click()
  } else if (k === 'b') $('#open-atlas').click()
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
const markers = places
  .filter((l) => l.height)
  .map((l) => {
    const btn = document.createElement('button')
    btn.className = 'marker'
    btn.textContent = l.name
    btn.onclick = () => visit(l)
    btn.hidden = true
    $('#markers').append(btn)
    const pos = new Vector3(l.x, l.height, l.z)
    if (l.name === 'Brooklyn Bridge') pos.set(470, 83, 744)
    return { btn, l, pos }
  })
function showLabels() {
  const pin = $('#pin')
  pin.hidden = true
  if (focus?.highlight) {
    const v = new Vector3(
      focus.x,
      (focus.tip || focus.height || 10) + (focus.base || 0),
      focus.z,
    ).project(view.camera)
    pin.hidden = Math.abs(v.z) > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1
    pin.style.left = `${(v.x + 1) * 50}%`
    pin.style.top = `${(1 - v.y) * 50}%`
  }
  if ($('#markers').hidden) return
  const shown = []
  const label = $('#park-label')
  label.hidden = true
  if (selected.id && !walking && !locked) {
    const ndc = new Vector3(selected.x, 4, selected.z).project(view.camera)
    if (Math.abs(ndc.z) < 1 && Math.abs(ndc.x) < 0.72 && Math.abs(ndc.y) < 0.55) {
      label.disabled = !selected.entranceWalk
      label.textContent =
        selected.name + ' · ' + selected.id + (selected.entranceWalk ? '  ·  Walk →' : '')
      label.style.left = `${50 * (1 + ndc.x)}%`
      label.style.top = `${50 * (1 - ndc.y)}%`
      label.hidden = false
      shown.push({ x: ((1 + ndc.x) * innerWidth) / 2, y: ((1 - ndc.y) * innerHeight) / 2, width: 114 })
    }
  }
  for (const { btn, l, pos } of markers) {
    btn.hidden = true
    if (
      (selected.slug === 'columbus' && Math.hypot(p.x - selected.x, p.z - selected.z) < 40) ||
      (l.slug && (l === selected || l.landing === selected)) ||
      (selected.entranceWalk && l.walk === selected.entranceWalk) ||
      locked ||
      shown.length >= 4 ||
      pos.distanceTo(view.camera.position) > 3650
    )
      continue
    const ndc = pos.clone().project(view.camera)
    const x = ((1 + ndc.x) * innerWidth) / 2,
      y = ((1 - ndc.y) * innerHeight) / 2
    const width = 10 + l.name.length * (innerWidth <= 745 ? 3.1 : 3.45)
    if (Math.abs(ndc.z) > 1 || x < 10 || x > innerWidth - 10 || y < 100 || y > innerHeight - 96) continue
    const short = y < 145
    if (y < 121 && (x < 400 + width || x > innerWidth - 250 - width)) continue
    const shift = Math.min(innerWidth - width - 4, Math.max(width + 4, x)) - x
    btn.style.setProperty('--shift', shift + 'px')
    btn.classList.toggle('short', short)
    if (y > innerHeight - 188 && (x < 190 + width || x > innerWidth - 84 - width)) continue
    if (shown.some((a) => Math.abs(x - a.x) < width + a.width && Math.abs(y - a.y) < 76)) continue
    shown.push({ x, y, width })
    btn.style.left = x + shift + 'px'
    btn.style.top = y + 'px'
    btn.hidden = false
  }
}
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
function frame(t) {
  requested = false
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
  const status = view.draw(p, t, restoring || dropTarget || travel?.to, mode, moving)
  if (gliding) showTarget(targetPoint)
  if (dropTarget) tryLanding(status.pending)
  // Missing optional photo textures don't keep scripts from walking the loaded map.
  streetsReady = !status.pending && !status.missing && !status.failed && !status.outside
  failed = status.failed || status.photos.failed
  message.hidden =
    !walkNotice &&
    !dropTarget &&
    !routeError &&
    !status.outside &&
    !failed &&
    (!status.missing || !!travel || moving)
  message.classList.toggle('warning', !!failed)
  message.textContent =
    walkNotice ||
    (dropTarget && 'Finding a sidewalk…') ||
    routeError ||
    (status.outside
      ? 'Outside local map coverage'
      : status.photos.failed && !status.failed
        ? 'Some city textures unavailable'
        : failed
          ? 'Some map tiles are unavailable. Retrying…'
          : 'Loading New York…')
  if (walking) streetReadout()
  else $('#height span').textContent = Math.round(p.y) + ' m'
  $('#north b').style.transform = `rotate(${-p.yaw}rad)`
  if (!tour.active) {
    if (document.body.classList.contains('instruments')) drawMap(selected?.id ? selected : null)
    if (!walking) showLabels()
  }
  if (travel || moving) invalidate()
  // After rain the picture comes in two parts, reflections first.
  if (!status.finish) return hand.drawn(status)
  return () => {
    status.finish()
    hand.drawn(status)
  }
}
setInterval(() => {
  if (failed) invalidate()
}, 5000)
function subwayLink() {
  const trip = rideLink(location.hash)
  if (trip) return trip
  const cutaway = /^#subway=([A-Z0-9]+|union-square)$/.exec(location.hash)
  if (cutaway) return { id: cutaway[1], platform: false }
  const platform = /^#platform=([A-Z0-9]+)$/.exec(location.hash)
  if (platform) return { id: platform[1], platform: true }
}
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
  instruments,
  closeSearch,
  start: startMotion,
  stop: (key) => keys.delete(key),
})
const initialStation = subwayLink()
if (mapLink()) openPlan(mapLink())
else if (initialStation) showSubway(initialStation.id, initialStation.platform, initialStation.ride)
else if (initial && !initial.error) select(initial)
else if (!initial && selected.tour) tour.start(selected.tour)
else if (!initial && selected.walk) toggleWalk()
invalidate()
