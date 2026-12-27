import { angle, clamp, rad } from '../src/geo.js'

// Feet are grounded on the actual mesh once the starting tile arrives.
export const starts = [
  { name: 'Midtown', x: 1391, z: -2901, y: 237, bearing: 16 },
  { name: 'Fifth Ave · street', x: 1629.2, z: -3812.2, y: -0.68, bearing: 27, street: true },
  { name: 'Central Park', x: 1947, z: -5901, y: 290, bearing: 33 },
  { name: 'Financial District', x: -600, z: 196, y: 374, bearing: 82 },
  { name: 'Brooklyn Bridge', x: 806, z: 1096, y: 84, bearing: -49 },
]
export function spawn(start) {
  return {
    ...start,
    yaw: start.bearing * rad,
    vy: 0,
    speed: 0,
    turn: 0,
    ready: false,
    grounded: true,
    gliding: false,
    flare: 0,
    clearance: 0,
    wall: 0,
    wallYaw: 0,
    grace: 0,
    buffer: 0,
  }
}
export function step(p, input, surface, elapsed) {
  if (!p.ready) {
    const h = surface(p.x, p.z)
    if (h === null) return
    p.y = h
    p.ready = true
  }
  if (input.jump) p.buffer = 0.18
  // Cap catch-up after tab switches; at top speed move < 70 cm per substep.
  const duration = Math.min(elapsed, 0.15),
    n = Math.ceil(duration * 144)
  for (let i = 0; i < n; i++) integrate(p, input, surface, duration / n)
}
function integrate(p, { steer, forward, held, boost }, surface, dt) {
  p.grace = p.grounded ? 0.12 : Math.max(0, p.grace - dt)
  p.wall = Math.max(0, p.wall - dt)
  if (p.buffer > 0 && (p.grace || p.wall)) {
    if (p.wall && !p.grounded) {
      p.yaw = p.wallYaw
      p.turn = 0
    }
    p.gliding = false
    p.vy = 48
    p.speed = Math.max(17, p.speed)
    p.grounded = false
    p.buffer = p.wall = p.grace = 0
  }
  p.buffer = Math.max(0, p.buffer - dt)
  // Catch a dive by reopening the wings. Only the incoming descent earns lift;
  // don't let the resulting short climb trip the jump's deployment threshold.
  const deploy = !p.grounded && held && (p.gliding || p.vy <= 5)
  if (!deploy) p.flare = 0
  else if (!p.gliding) p.flare = clamp((-p.vy - 14) / 38, 0, 1)
  else p.flare = Math.max(0, p.flare - dt * 0.85)
  p.gliding = !!deploy
  // On foot, release should not leave a long tail of unintended turning.
  const turnResponse = p.grounded ? (steer ? 19 : 26) : steer ? 13 : 16
  p.turn += (steer - p.turn) * (1 - Math.exp(-dt * turnResponse))
  const braking = forward < 0
  const rate = p.grounded ? 2.55 : p.gliding ? (braking ? 2.12 : 1.52) : 1.86
  p.yaw = angle(p.yaw + p.turn * dt * rate)
  const runSpeed = p.y < 3 ? (boost ? 11 : 2.7) : boost ? 26 : 14
  let target, response
  if (p.grounded) {
    target = forward * runSpeed
    response = forward && p.speed * target >= 0 ? 15 : 24
  } else if (p.gliding) {
    // Brake overrides boost for precise approaches to short roofs.
    target = braking ? 14 : Math.min(95, (boost ? 81 : 46) + forward * 14 + 30 * p.flare)
    response = braking ? 7 : 3.8
    const lift = -5.8 - forward * 3.4 + p.flare * 23
    p.vy += (lift - p.vy) * (1 - Math.exp(-dt * (5 + 4 * p.flare)))
  } else {
    target = 19 + forward * 14
    // Carry speed into a dive instead of hitting the brakes as the wing folds.
    response = braking ? 4 : p.vy < 0 && p.speed > target ? 0.55 : 1.7
  }
  p.speed += (target - p.speed) * (1 - Math.exp(-dt * response))
  if (!p.gliding) p.vy = Math.max(-68, p.vy - 35 * dt)
  const dx = Math.sin(p.yaw) * p.speed * dt,
    dz = -Math.cos(p.yaw) * p.speed * dt
  const ground = advance(p, surface, dx, dz)
  if (ground === null) return
  p.y += p.vy * dt
  if (p.vy <= 0 && p.y <= ground + (p.grounded ? 0.85 : 0)) {
    if (!p.grounded) p.speed *= 0.35
    p.y = ground
    p.vy = 0
    p.grounded = true
    p.gliding = false
    p.flare = 0
    p.wall = 0
  } else p.grounded = false
  p.clearance = Math.max(0, p.y - ground)
}

function traversable(p, h) {
  if (h === null) return false
  // A curb can meet the lower base plane at the outside of a block.
  const rise = p.grounded ? (p.y < -1.4 && h < 0 ? 1.4 : 0.85) : 0.05
  return h <= p.y + rise
}

// Keep the sampled height when a move succeeds. Most substeps need one query;
// a blocked diagonal can try each axis, then sample underfoot if both fail.
function advance(p, surface, dx, dz) {
  const x = p.x + dx,
    z = p.z + dz,
    diagonal = surface(x, z)
  if (traversable(p, diagonal)) {
    p.x = x
    p.z = z
    return diagonal
  }
  let solid = diagonal !== null,
    kickYaw,
    ground
  const xFirst = Math.abs(dx) >= Math.abs(dz)
  for (let i = 0; i < 2; i++) {
    const alongX = i === 0 ? xFirst : !xFirst
    if (Math.abs(alongX ? dx : dz) <= 0.001) continue
    // One axis was already sampled by the diagonal query if the other is zero.
    if ((alongX ? dz : dx) === 0) continue
    const h = surface(alongX ? x : p.x, alongX ? p.z : z)
    if (traversable(p, h)) {
      if (alongX) p.x = x
      else p.z = z
      ground = h
      // Kick away from the blocked axis, not back along the wall we just slid down.
      if (diagonal !== null && !p.grounded)
        kickYaw = alongX ? (dz < 0 ? Math.PI : 0) : (-Math.sign(dx) * Math.PI) / 2
      break
    }
    solid ||= h !== null
  }
  if (!p.grounded && solid) {
    p.wall = 0.18
    p.wallYaw = kickYaw ?? angle(p.yaw + Math.PI)
  }
  if (ground !== undefined) return ground
  if (p.grounded) p.speed = 0
  return dx || dz ? surface(p.x, p.z) : diagonal
}

// Sweep only to the requested camera position, then refine the first hit.
export function chase(p, surface, pitch, aspect, previous, dt = 1 / 30) {
  const ease = (from, to) => {
    if (from === undefined || Math.abs(from - to) < 0.001) return to
    return to + (from - to) * Math.exp(-10 * dt)
  }
  // Follow steep dives without adding lag to the player's manual aim.
  const dip = ease(previous?.dip, 0.32 * clamp((-p.vy - 10) / 48, 0, 1))
  pitch = Math.min(1.05, pitch + dip)
  const roll = ease(previous?.roll, p.gliding ? p.turn * 0.075 : 0)
  // Frame faster movement wider without jolting every time the wing opens or folds.
  const targetReach = 6.3 + 2.7 * clamp((Math.abs(p.speed) - 22) / 24, 0, 1)
  const reach = ease(previous?.reach, targetReach)
  const arm = reach * clamp(1.05 / aspect, 1, 1.65)
  const dx = -Math.sin(p.yaw),
    dz = Math.cos(p.yaw),
    slope = Math.tan(pitch + 0.13),
    y = p.y + 1.12
  const blocked = (d) => {
    const h = surface(p.x + dx * d, p.z + dz * d)
    return h !== null && h > y + slope * d - 0.28
  }
  let range = arm,
    clear = 0
  const samples = Math.ceil(arm / 0.45)
  for (let i = 1; i <= samples; i++) {
    let d = (i / samples) * arm
    if (!blocked(d)) {
      clear = d
      continue
    }
    for (let j = 0; j < 2; j++) {
      const mid = (clear + d) / 2
      if (blocked(mid)) d = mid
      else clear = mid
    }
    // No minimum extension: a wall can be closer to the rider than the near plane.
    range = Math.max(0, clear - 0.22)
    break
  }
  // Always retract immediately. Ease only outwards, along the tested ray.
  const safe = range
  range = Math.min(safe, ease(previous?.range, safe))
  return {
    range,
    reach,
    dip,
    settling: range < safe || reach !== targetReach || (p.grounded && (dip !== 0 || roll !== 0)),
    x: p.x + dx * range,
    z: p.z + dz * range,
    y: y + slope * range,
    yaw: p.yaw,
    pitch,
    roll,
  }
}
