import * as THREE from 'three'
import { viewport } from '../src/viewport.js'
import { frameLoop } from '../src/budget.js'
import { angle, clamp } from '../src/geo.js'
import { updateMap } from './minimap.js'
import { createRider } from './rider.js'
import { starts, spawn, step, chase } from './flight.js'
import { citySurface } from '../src/surfaces.js'

const $ = (q) => document.querySelector(q)
const canvas = $('#world'),
  select = $('#start')
const invalidate = frameLoop(canvas, frame, () => view.gl)
const view = viewport(canvas, invalidate, false, {
  near: 0.25,
  clampGround: false,
  fov: (aspect) => clamp(60 / aspect, 55, 76),
})
const surface = citySurface(view)
const rider = createRider(),
  sun = new THREE.DirectionalLight(0xfff4de, 2)
sun.position.set(-0.88, 1, 0.52)
view.scene.add(rider.root, new THREE.HemisphereLight(0xffffff, 0xc0d6ff, 2.1), sun)
const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.58, 20),
  new THREE.MeshBasicMaterial({ color: 0x182333, transparent: true, opacity: 0.4, depthWrite: false }),
)
shadow.rotation.x = -Math.PI / 2
view.scene.add(shadow)

function trail(tip) {
  const positions = new THREE.BufferAttribute(new Float32Array(14 * 3), 3)
  const colors = new THREE.BufferAttribute(new Float32Array(positions.count * 4).fill(1), 4)
  const geometry = new THREE.BufferGeometry()
    .setAttribute('position', positions)
    .setAttribute('color', colors)
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: 0xfff8d1,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  )
  line.frustumCulled = false
  view.scene.add(line)
  const point = new THREE.Vector3()
  let count = 0,
    emitting = false
  return (active, dt) => {
    if (!dt || !rider.root.visible || (active && !emitting)) count = 0
    emitting = active
    if (active) {
      tip.getWorldPosition(point)
      positions.array.copyWithin(3, 0)
      positions.setXYZ(0, point.x, point.y, point.z)
      positions.needsUpdate = true
      colors.array.copyWithin(4, 0)
      colors.setW(0, clamp(p.speed / 85, 0.18, 0.95))
      count = Math.min(count + 1, positions.count)
    }
    // Fade in seconds, not frames, including after the wings fold.
    for (let i = active ? 1 : 0; i < count; i++) {
      const alpha = colors.getW(i) - dt * 2.3
      colors.setW(i, Math.max(0, alpha))
      if (alpha <= 0) {
        count = i + 1
        break
      }
    }
    line.visible = count > 1
    if (line.visible) colors.needsUpdate = true
    geometry.setDrawRange(0, count)
  }
}
const trails = rider.tips.map(trail)
const keys = new Set()
let p,
  camera,
  pitch,
  jump = false,
  last = 0,
  drag,
  dragLean = 0,
  settle = 0
function reset() {
  p = spawn(starts[select.selectedIndex])
  camera = undefined
  dragLean = 0
  settle = 0
  rider.reset()
  for (const update of trails) update(false, 0)
  pitch = p.street ? 0.135 : 0.235
  keys.clear()
  jump = false
  last = 0
  drag = null
  canvas.focus()
  invalidate()
}
for (const start of starts) select.add(new Option(start.name))
if (location.hash === '#street') select.selectedIndex = starts.findIndex((s) => s.street)
select.onchange = reset
$('#reset').onclick = reset
function down(k) {
  if (k === ' ' && !keys.has(k)) jump = true
  keys.add(k)
  invalidate()
}
function up(k) {
  keys.delete(k)
  invalidate()
}
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase()
  if (e.altKey || e.ctrlKey || e.metaKey || e.target === select) return
  if (k === 'r') return reset()
  if (!['w', 'a', 's', 'd', ' ', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
    return
  e.preventDefault()
  down(k)
})
addEventListener('keyup', (e) => up(e.key.toLowerCase()))
addEventListener('blur', () => {
  keys.clear()
  jump = false
  drag = null
  last = 0
})
for (const button of document.querySelectorAll('[data-hold]')) {
  button.onpointerdown = (e) => {
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    down(button.dataset.hold)
  }
  button.onlostpointercapture = () => up(button.dataset.hold)
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = e
}
canvas.onpointermove = (e) => {
  if (drag?.pointerId !== e.pointerId) return
  const delta = (drag.clientX - e.clientX) * 0.006
  p.yaw = angle(p.yaw + delta)
  if (!p.grounded) dragLean = clamp(dragLean + delta * 4.5, -1, 1)
  pitch = clamp(pitch - (e.clientY - drag.clientY) * 0.004, -0.32, 1.05)
  drag = e
  invalidate()
}
canvas.onlostpointercapture = () => (drag = null)
const axis = (key, arrow) => Number(keys.has(key) || keys.has('arrow' + arrow))
function flightState(moving, input) {
  if (!p.ready) return 'Loading'
  if (p.grounded) {
    if (!moving) return 'Ready'
    return p.y < 3 && Math.abs(p.speed) < 3 ? 'Walk' : 'Run'
  }
  if (!p.gliding) return p.vy > 0 ? 'Jump' : 'Dive'
  if (input.forward < 0) return 'Brake'
  if (p.flare > 0.1) return 'Swoop'
  return input.boost ? 'Boost' : 'Glide'
}
function frame(now) {
  const dt = last ? Math.min((now - last) * 0.001, 0.14) : 0.035
  last = now
  const steer = axis('d', 'right') - axis('a', 'left'),
    forward = axis('w', 'up') - axis('s', 'down')
  const input = { steer, forward, jump, held: keys.has(' '), boost: keys.has('shift') }
  const wasAirborne = !p.grounded
  step(p, input, surface, dt)
  if (p.ready) jump = false
  if (wasAirborne && p.grounded) settle = 0.55
  settle -= dt
  const moving =
    !p.grounded || Math.abs(p.speed) > 0.1 || Math.abs(p.turn) > 0.01 || !!steer || !!forward
  const pose = { ...p, dt, time: now * 0.001, turn: clamp(p.turn + dragLean, -1, 1) }
  dragLean = p.grounded ? 0 : dragLean * Math.exp(-8 * dt)
  camera = chase(pose, surface, pitch, view.camera.aspect, camera, dt)
  rider.root.visible = p.ready && camera.range > 1.35
  rider.root.position.set(p.x, p.y, p.z)
  rider.root.rotation.y = -p.yaw
  rider.pose(pose)
  for (const update of trails) update(rider.root.visible && p.gliding, dt)
  const proximity = clamp(1 - p.clearance / 14, 0, 1)
  shadow.visible = p.ready && proximity > 0
  shadow.material.opacity = 0.4 * proximity
  shadow.scale.setScalar(1.7 - 0.7 * proximity)
  shadow.position.set(p.x, p.y - p.clearance + 0.06, p.z)
  const status = view.draw(camera, now, null, 'day', moving)
  updateMap(p, now)
  $('#state').textContent = flightState(moving, input)
  $('#speed').textContent = `${Math.abs(Math.round(p.speed * 3.6))} km/h`
  $('#alt').textContent = `${Math.max(0, Math.round(p.y))} m`
  $('#prompt').textContent = !p.ready
    ? status.failed
      ? 'Location unavailable · try another start'
      : 'Loading the block…'
    : p.wall
      ? 'Jump to kick off the wall'
      : p.vy < -26 && !p.gliding
        ? 'Hold jump to pull up'
        : ''
  if (moving || settle > 0 || camera.settling) invalidate()
  else last = 0
}
reset()
