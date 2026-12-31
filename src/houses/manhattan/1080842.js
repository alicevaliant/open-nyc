import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const grade = -0.68
const stone = 0xddcdb8, lip = 0xeee0c9, recess = 0x816556, umber = 0x8d6357
const mortar = 0xb9a493, glass = 0x384053, frame = 0x514246, copper = 0x6e8985
const iron = 0x433b40, bronze = 0xa28152

function strip({ face }, x, y, u, v, width, z, color) {
  const scale = width / (2 * Math.hypot(u - x, v - y))
  const dx = (v - y) * scale, dy = (x - u) * scale
  face([[x - dx, y - dy, z], [u - dx, v - dy, z], [u + dx, v + dy, z], [x + dx, y + dy, z]], color)
}

function volume({ face }, plan, height, low, color) {
  const tris = earcut(plan.flat())
  const pt = (i, h) => [plan[i][0], h, -plan[i][1]]
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([pt(i, low), pt(j, low), pt(j, height), pt(i, height)], color)
  }
  for (let i = 0; i < tris.length; i += 3) {
    face([pt(tris[i], height), pt(tris[i + 1], height), pt(tris[i + 2], height)], 0x776969, 5)
  }
}

function sash(f, x, y, w, h, depth, trim) {
  const l = x - w / 2, r = x + w / 2, top = y + h
  panel(f, l, y, r, top, depth, glass, 9.375)
  for (const u of [l + 0.055, r - 0.055]) f.box(u - 0.062, y, depth - 0.03, u + 0.062, top, depth + 0.17, trim)
  for (const u of [x - w * 0.15, x + w * 0.15]) panel(f, u - 0.025, y, u + 0.025, top, depth + 0.025, frame)
  for (const k of [0.25, 0.5, 0.75]) {
    const t = k * h + y, thick = k === 0.5 ? 0.042 : 0.017
    panel(f, l, t - thick, r, t + thick, depth + 0.039, frame)
  }
  f.box(l - 0.07, y - 0.12, depth - 0.01, r + 0.07, y, depth + 0.23, trim)
  f.box(l - 0.07, top, depth - 0.01, r + 0.07, top + 0.12, depth + 0.15, trim)
}

function group(f, xs, dormer) {
  const l = xs[0] - 0.8, r = xs.at(-1) + 0.8
  panel(f, l, 15.6, r, 17.85, 0.035, mortar)
  for (const x of xs) sash(f, x, 15.88, 1.12, 1.67, 0.065, stone)
  f.box(l, 15.49, 0, r, 15.66, 0.42, stone)
  f.box(l - 0.05, 15.6, 0, r + 0.05, 15.72, 0.49, lip)
  f.box(l, 17.7, 0, r, 17.86, 0.26, stone)
  if (dormer) {
    f.box(l, 18.97, -1, r, 21.54, 0.35, iron)
    for (const x of xs) sash(f, x, 19.35, 1.18, 1.77, 0.37, copper)
    f.box(l - 0.17, 21.54, -0.86, r + 0.17, 21.8, 0.56, frame)
    f.box(l - 0.21, 21.79, -0.8, r + 0.21, 21.9, 0.59, copper)
  }
}

function belts(f, l, r) {
  for (const [y, h, d, tint] of [[0, 0.48, 0.19, recess], [0.48, 0.64, 0.24, stone],
    [15.04, 15.27, 0.19, mortar], [15.27, 15.47, 0.33, lip], [18.11, 18.35, 0.34, stone],
    [18.35, 18.59, 0.47, recess], [18.59, 18.82, 0.87, stone], [18.82, 18.95, 1.03, lip],
    [18.95, 19.03, 0.95, copper]]) f.box(l, y, 0, r, h, d, tint)
  for (let u = l + 0.15; u < r - 0.12; u += 0.41) {
    f.box(u - 0.096, 18.35, 0.46, u + 0.096, 18.59, 0.68, stone)
  }
}

function pier(f, x) {
  f.box(x - 0.77, 0.64, 0, x + 0.77, 15.04, 0.18, recess)
  for (let i = 0; i < 24; i++) {
    const y = 0.64 + i * 0.56, w = i % 2 === 0 ? 0.8 : 0.71
    f.box(x - w, y, 0.14, x + w, y + 0.476, 0.36, stone)
  }
  for (const [b, h, w, d] of [[14.02, 14.27, 0.81, 0.4], [14.27, 14.8, 0.92, 0.38], [14.8, 15.04, 1, 0.5]]) {
    f.box(x - w, b, 0.13, x + w, h, d, stone)
  }
  for (const u of [x - 0.51, x, x + 0.51]) f.box(u - 0.11, 14.3, 0.36, u + 0.11, 14.75, 0.53, lip)
}

// High return at the roof edge: class-1 returns rise from 21.8 to 23.3 m
// in the first three metres behind the cornice, above a flatter interior.
function mansard(f, l, r, dormers) {
  const profile = [[18.98, 0.32], [21.8, 0], [23.25, -2.82], [21.94, -3.12]]
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i]
    f.face([[l, ...a], [r, ...a], [r, ...b], [l, ...b]], copper)
  }
  for (const u of [l, r]) f.face(profile.map((p) => [u, ...p]), frame)
  for (let x = l + 0.2; x < r - 0.1; x += 0.52) {
    if (dormers.some((xs) => x > xs[0] - 0.8 && x < xs.at(-1) + 0.8)) continue
    f.face([[x, 19.02, 0.34], [x + 0.047, 19.02, 0.34], [x + 0.047, 21.8, 0.02], [x, 21.8, 0.02]], frame)
  }
}

function entrance(f, x, width) {
  const l = x - width / 2, r = x + width / 2
  panel(f, l, -0.24, r, 3.5, 0.25, iron)
  // Keep the door backing just proud of the plinth, inside the deep jambs.
  for (const u of [l, r]) {
    f.box(u - 0.085, 0, 0.08, u + 0.085, 3.46, 0.55, iron)
    panel(f, u - 0.03, 0.13, u + 0.03, 3.41, 0.56, bronze)
  }
  f.box(l - 0.12, 3.41, 0.12, r + 0.12, 3.51, 0.61, frame)
  for (const side of [-1, 1]) {
    const a = x + side * width / 4, half = width * 0.22
    panel(f, a - half, 0.15, a + half, 2.72, 0.26, 0x493c38)
    panel(f, a - half + 0.055, 0.7, a + half - 0.055, 2.57, 0.28, 0x433d45, 9.375)
    const knob = x + side * 0.135
    f.box(knob - 0.032, 0.91, 0.27, knob + 0.032, 1.42, 0.38, bronze)
  }
  f.box(x - 0.048, 0, 0.21, x + 0.048, 3.48, 0.32, frame)
  f.box(l, 2.72, 0.21, r, 2.84, 0.35, bronze)
  panel(f, l, 2.85, r, 3.38, 0.265, glass, 9.375)
}

function arch(f, x) {
  const arc = (a, r, z) => [x + Math.cos(a) * r, 4.98 + Math.sin(a) * r, z]
  panel(f, x - 1.75, 0.02, x + 1.75, 4.98, 0.15, iron)
  for (const u of [x - 1.95, x + 1.95]) f.box(u - 0.24, 0, 0.1, u + 0.24, 4.98, 0.44, stone)
  for (let i = 0; i < 21; i++) {
    const a = Math.PI * i / 21, b = Math.PI * (i + 1) / 21
    f.face([[x, 4.98, 0.15], arc(a, 1.79, 0.15), arc(b, 1.79, 0.15)], iron)
    const r = i === 10 ? 2.39 : 2.21, z = i === 10 ? 0.61 : 0.47
    f.face([arc(a, 1.73, z), arc(b, 1.73, z), arc(b, r, z), arc(a, r, z)], i % 2 ? stone : lip)
    f.face([arc(a, 1.73, z), arc(b, 1.73, z), arc(b, 1.73, 0.12), arc(a, 1.73, 0.12)], recess)
    f.face([arc(a, r, z), arc(b, r, z), arc(b, r, 0.12), arc(a, r, 0.12)], mortar)
  }
  entrance(f, x, 3.08)
}

// The flat street roof is fixed by the scan. The alley has a much deeper
// dark fascia; the bright points are underneath, not on the display faces.
function awning(f, l, r, height, depth, drop, enamel) {
  const soffit = height - drop
  f.box(l, soffit, 0, r, height, depth, enamel)
  f.box(l - 0.06, height - 0.11, 0.08, r + 0.06, height - 0.02, depth + 0.09, iron)
  f.box(l - 0.04, soffit - 0.04, 0.12, r + 0.04, soffit + 0.05, depth + 0.06, bronze)

  // Set individual warm lenses just below the lip, between the cross ribs.
  const bays = Math.round((r - l) / 1.45), pitch = (r - l - 0.24) / bays
  for (let i = 0; i <= bays; i++) {
    const x = l + 0.12 + i * pitch
    f.box(x - 0.04, soffit - 0.14, 0.26, x + 0.04, soffit - 0.03, depth - 0.08, frame)
    if (i === bays) continue
    for (const t of [0.25, 0.75]) {
      const u = x + t * pitch
      f.box(u - 0.086, soffit - 0.13, depth - 0.38, u + 0.086, soffit - 0.035, depth - 0.22, 0xffcf83, 9)
    }
  }
}

// In the diagonal view the blue hood has a round end and a long straight
// skirt. Carry the vault back to the portal, independent of both flat runs.
function hood(f) {
  const spring = 3.23, hem = 2.69, reach = 3.12
  const blue = 0x315c99, shade = 0x243760
  const archPoint = (i, z) => {
    const a = i * Math.PI / 16
    return [2.2 + 1.32 * Math.cos(a), spring + 0.86 * Math.sin(a), z]
  }
  for (let i = 0; i < 16; i++) {
    const a = archPoint(i, reach), b = archPoint(i + 1, reach)
    f.face([archPoint(i, 0), a, b, archPoint(i + 1, 0)], blue, 0, 0.72 + 0.36 * Math.sin((i + 0.5) * Math.PI / 16))
    f.face([[2.2, spring, reach], a, b], blue)
  }
  for (const x of [0.88, 3.52]) {
    f.face([[x, hem, 0], [x, hem, reach], [x, spring, reach], [x, spring, 0]], shade)
    f.box(x - 0.025, hem - 0.04, 0, x + 0.025, hem + 0.04, reach, iron)
  }
  panel(f, 0.88, hem, 3.52, spring, reach, shade)
  f.box(0.84, hem - 0.05, reach - 0.06, 3.56, hem + 0.035, reach + 0.045, iron)
}

// Borders and pediments remain visible around the otherwise covered fields.
// The panels are left plain; no attempt to recover the obscured decoration.
function fields(f, l, r, bottom, centers) {
  panel(f, l, bottom, r, 14.96, 0.05, umber)
  for (const x of [l + 0.38, r - 0.38]) f.box(x - 0.1, bottom, 0.04, x + 0.1, 14.95, 0.18, mortar)
  f.box(l, bottom, 0.04, r, bottom + 0.2, 0.2, stone)
  for (const y of [13.03, 13.21]) panel(f, l, y, r, y + 0.09, 0.14, stone)
  panel(f, l + 0.5, bottom + 0.3, r - 0.5, 12.96, 0.09, 0xaa8572)
  for (const x of centers) {
    for (const s of [-1, 1]) {
      strip(f, x, 14.97, x + s * 2.58, 13.92, 0.22, 0.29, stone)
      strip(f, x + s * 0.37, 14.34, x + s * 0.37, 13.28, 0.13, 0.23, lip)
    }
    f.face([[x, 13.33, 0.22], [x + 0.4, 14.23, 0.22], [x, 14.7, 0.22], [x - 0.4, 14.23, 0.22]], mortar)
  }
}

function portal(f) {
  panel(f, 0.04, 1, 4.36, 15, 0.03, umber)
  for (const x of [0.13, 4.27]) f.box(x - 0.08, 1, 0.02, x + 0.08, 15, 0.12, mortar)
  entrance(f, 2.2, 2.42)
  for (const x of [0.75, 3.65]) f.box(x - 0.18, 0, 0, x + 0.18, 5, 0.42, stone)
  f.box(0.42, 4.8, 0, 3.98, 5.16, 0.54, stone)
  for (const sign of [-1, 1]) strip(f, 2.2, 5.97, 2.2 + sign * 1.89, 5.11, 0.21, 0.42, lip)
  function oval(i, r) {
    const t = Math.PI * i / 10
    return [2.2 + 0.54 * r * Math.cos(t), 5.55 + 0.88 * r * Math.sin(t), 0.64]
  }
  for (let i = 0; i < 20; i++) {
    f.face([oval(i, 1), oval(i + 1, 1), oval(i + 1, 0.7), oval(i, 0.7)], stone)
    f.face([oval(i, 0.7), oval(i + 1, 0.7), [2.2, 5.55, 0.62]], recess)
  }
  hood(f)
  group(f, [1.47, 2.93], true)
}

export function draw(batch, spec) {
  const [a, b, , c, d] = spec.ring
  const street = rowFrame(batch, a, b, grade), alley = rowFrame(batch, c, d, grade)
  const dx = (b[0] - a[0]) * TILE / 4096 / street.length
  const dz = (b[1] - a[1]) * TILE / 4096 / street.length
  const grid = (x, depth) => [a[0] + (x * dx + depth * dz) * 4096 / TILE,
    a[1] + (x * dz - depth * dx) * 4096 / TILE]
  const q = spec.ring.map(([u, v]) => [((u - a[0]) * dx + (v - a[1]) * dz) * TILE / 4096,
    ((u - a[0]) * dz - (v - a[1]) * dx) * TILE / 4096])
  const arc = (i, r) => [26.6 + r * Math.sin(i * Math.PI / 20), 3.74 - r * Math.cos(i * Math.PI / 20)]
  const outline = Array.from({ length: 11 }, (_, i) => arc(i, 3.74))
  const center = arc(5, 3.74), u = 2.2 / Math.sqrt(2)
  const corner = rowFrame(batch, grid(center[0] - u, center[1] - u), grid(center[0] + u, center[1] + u), grade)
  volume(street, [q[0], ...outline, q[4], [0, 33.45]], 20.73, -0.52, stone)
  volume(street, [q[7], [0, 33.45], q[5], q[6]], 13.1, -0.52, umber)
  volume(street, [[0, 0.03], ...outline.slice(1), q[4], [16, 33], [16, 22.6], [0, 22.6]], 21.96, 20.73, mortar)
  street.box(17.8, 21.92, -32.38, 25.23, 25.16, -23.4, recess)
  street.box(11.98, 21.94, -22.25, 14.65, 25.07, -16.7, mortar)
  street.box(0.26, 21.94, -22.46, 2.1, 25.02, -18.37, mortar)
  const bands = [[0, 0.62, 0.19, recess], [15.04, 15.46, 0.33, lip], [18.11, 18.4, 0.34, stone],
    [18.4, 18.59, 0.47, recess], [18.59, 18.82, 0.87, stone], [18.82, 18.97, 1.03, lip]]
  for (let i = 0; i < 10; i++) {
    function p(j, y, offset) {
      const [x, depth] = arc(j, 3.74 + offset)
      return [x, y, -depth]
    }
    for (const [y, h, z, tint] of bands) {
      street.face([p(i, y, z), p(i + 1, y, z), p(i + 1, h, z), p(i, h, z)], tint)
      for (const t of [y, h]) street.face([p(i, t, 0), p(i + 1, t, 0), p(i + 1, t, z), p(i, t, z)], tint)
    }
    street.face([p(i, 18.97, 0.32), p(i + 1, 18.97, 0.32), p(i + 1, 21.8, 0), p(i, 21.8, 0)], copper)
    street.face([p(i, 21.8, 0), p(i + 1, 21.8, 0), p(i + 1, 23.25, -2.82), p(i, 23.25, -2.82)], copper)
  }
  const { front, side } = spec.fit
  for (const [f, l, r, groups, pilasters] of [
    [street, 0, 26.6, front, [1.15, 25.65]], [alley, 1.79, alley.length, side, [2.72, 30.15]],
  ]) {
    belts(f, l, r)
    for (const x of pilasters) pier(f, x)
    const dormers = groups.filter((xs) => xs.length === 3)
    mansard(f, l, r, dormers)
    for (const xs of groups) group(f, xs, xs.length === 3)
  }
  fields(street, 2.1, 24.75, 7.34, [7.91, 14.55, 21.07])
  panel(street, 2.05, 0.67, 24.8, 7.33, 0.055, umber)
  for (const x of [8.83, 13.4, 17.97]) arch(street, x)
  batch.overhang(() => awning(street, 4.45, 19.94, 4.06, 4.24, 0.53, 0x374767))
  fields(alley, 3.7, 29.25, 4.72, [7.74, 16.55, 25])
  for (const x of [6.1, 10.25, 14.4, 18.55, 22.7, 26.85]) entrance(alley, x, 3.1)
  batch.overhang(() => awning(alley, 3.72, 29.22, 4.57, 2.68, 0.87, 0x242337))
  portal(corner)
}
