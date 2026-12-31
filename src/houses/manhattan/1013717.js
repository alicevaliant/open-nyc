import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { cappedSteps } from '../../kit/entrances.js'
import { sweptRail, turned } from '../../kit/profiles.js'
import { roundel } from '../../kit/roundels.js'
import { bars } from '../../kit/bars.js'
import { wallPlan } from '../../facades.js'
import { lettering } from '../../lettering.js'

const brick = 0xc0664c, stone = 0xb0957d, shadow = 0x795e53, edge = 0xd1b79e
const iron = 0x22222b, ivory = 0xf3ede0, unit = TILE / 4096

// Blank shader supplies only the bond. Cut the wall itself at the photographed openings.
function wall(m, [a, b], w, holes, eave, base) {
  const bond = wallPlan(w, eave, 1, w, 4, 1847, 'blank')
  const vertex = (x, y, low) => m.vertex(
    (a[0] + (b[0] - a[0]) * x / w) * unit, y - 0.68,
    (a[1] + (b[1] - a[1]) * x / w) * unit,
    low ? shadow : brick, low ? 1 : 3, low ? 0 : bond.code, x / 2.39,
  )
  let y = -0.6
  for (const h of [...new Set([base, eave, ...holes.flatMap(([, s, , t]) => [s, t])])].sort((p,q) => p-q)) {
    const xs = [0, w], low = h <= base
    for (const [l, s, r, t] of holes) if (s <= y && t >= h) xs.push(l, r)
    xs.sort((p, q) => p - q)
    for (let i = 0; i < xs.length; i += 2) {
      const l = xs[i], r = xs[i + 1]
      m.quad(vertex(l, y, low), vertex(r, y, low), vertex(r, h, low), vertex(l, h, low))
    }
    y = h
  }
}

function recess(f, [l, y, r, h], z) {
  rectReveal(f, l, y, r, h, { to: z, color: shadow, light: [1.1, 0.7, 0.48, 0.84] })
}

function sash(f, hole) {
  const [l, y, r, h, row] = hole, { box } = f
  const x = (l + r) / 2, attic = row === 3, split = y + (h - y) * (row ? 0.5 : 0.76)
  recess(f, hole, -0.2)
  panel(f, l, y, r, h, -0.2, 0x354456, 9.375)
  if (attic && x < 6) panel(f, l, split, r, h, -0.19, 0xcec9bb)
  sashFrame(f, l, y, r, h, {
    stiles: [0.06, -0.2, -0.087, ivory],
    rails: [0.06, -0.2, -0.098, ivory], at: [y, split - 0.03, h - 0.06], inset: 0.06,
  })
  if (row) {
    for (const a of [x - 0.18, x + 0.18]) box(a - 0.014, y, -0.18, a + 0.014, h, -0.139, ivory)
    if (!attic) for (const b of [(y + split) / 2, (split + h) / 2])
      box(l, b - 0.014, -0.181, r, b + 0.014, -0.138, ivory)
  } else {
    box(x - 0.054, y, -0.19, x + 0.054, h, -0.054, ivory)
    for (const b of [y + 0.68, (y + split) / 2 + 0.18])
      box(l, b, -0.157, r, b + 0.029, -0.108, ivory)
    panel(f, l, y, r, y + 0.68, -0.155, 0xd6d4c8)
  }
  // Stepped architraves, two small feet below each upper sill.
  for (const a of [l - 0.24, r]) {
    box(a, y, -0.045, a + 0.24, h + 0.19, 0.067, stone)
    box(a + 0.047, y, 0.06, a + 0.095, h + 0.19, 0.101, edge)
    box(a + 0.145, y, 0.06, a + 0.174, h + 0.12, 0.092, shadow)
    if (row) box(a, y - 0.19, 0, a + 0.24, y - 0.11, 0.087, shadow)
  }
  box(l, h, -0.03, r, h + 0.19, 0.067, stone)
  box(l - 0.24, h + 0.17, 0, r + 0.24, h + 0.22, 0.112, edge)
  box(l - 0.27, y - 0.11, -0.03, r + 0.27, y, 0.159, stone)
  if (!row) {
    box(l - 0.29, h + 0.22, 0, r + 0.29, h + 0.32, 0.158, shadow)
    box(l - 0.37, h + 0.32, 0, r + 0.37, h + 0.41, 0.237, stone)
  }
}

function cornice(f, h) {
  const { box, length: w } = f
  box(0.41, h - 1.37, 0, w - 0.41, h - 0.81, 0.055, 0xb8ada3)
  box(0, h - 0.94, 0, w, h - 0.38, 0.153, shadow)
  corniceBands(f, 0, w, h - 0.46, [
    [h - 0.33, 0, 0.428, 0xf2e7dc],
    [h - 0.11, 0, 0.38, stone],
    [h, 0, 0.48, 0xe4d8cb],
  ])
  bars(f, { x: 0, count: 13, span: w, first: 0.5 }, [
    [0.123, h - 0.77, h - 0.46, 0.15, 0.352, 0xe4d8cb],
  ])
}

function entrance(f, hole) {
  const { box } = f, [l, y, r, h] = hole, x = (l + r) / 2
  recess(f, hole, -0.54)
  panel(f, l, y, r, h, -0.54, 0x211d20)
  for (const a of [l, x + 0.015]) {
    box(a, y + 0.07, -0.54, a + 0.77, h - 0.19, -0.489, 0x2c2428)
    box(a + 0.11, y + 0.45, -0.49, a + 0.66, h - 0.44, -0.45, 0x221c23)
    box(a + 0.012, y, -0.54, a + 0.769, y + 0.29, -0.418, 0xad8855)
  }
  lettering(f, '241', x + 0.33, y + (h-y)*0.64, -0.428, null, 0.141, 0xf1cf91, 1, 0)
  box(x + 0.108, y + 0.89, -0.45, x + 0.167, y + 1.12, -0.36, 0xc39661)
  box(l - 0.46, h, 0, r + 0.46, h + 0.77, 0.185, stone)
  for (const a of [l - 0.46, r]) {
    box(a, y, -0.06, a + 0.46, h, 0.294, edge)
    for (const d of [-0.19, 0, 0.23]) {
      box(a - 0.043, h + d, 0, a + 0.503, h + d + 0.092, 0.355, stone)
      box(a - 0.027, h + d + 0.092, 0, a + 0.487, h + d + 0.131, 0.319, shadow)
    }
    box(a, h + 0.33, 0.18, a + 0.46, h + 0.77, 0.29, edge)
    for (let i = 1; i <= 4; i++) {
      const s = a + 0.09 * i
      panel(f, s, h + 0.38, s + 0.022, h + 0.76, 0.298, stone)
    }
  }
  // The three narrower tablets and the two over the piers share a shelf.
  box(l, h + 0.226, 0.16, r, h + 0.272, 0.238, edge)
  for (const a of [x - 0.51, x, x + 0.51]) {
    box(a - 0.112, h + 0.272, 0.18, a + 0.112, h + 0.77, 0.234, stone)
    box(a - 0.086, h + 0.155, 0.18, a + 0.086, h + 0.226, 0.227, shadow)
    for (const s of [-0.045, 0.045])
      panel(f, a + s - 0.012, h + 0.286, a + s + 0.012, h + 0.76, 0.239, shadow)
  }
  box(l - 0.52, h + 0.77, 0, r + 0.52, h + 0.88, 0.377, shadow)
  box(l - 0.64, h + 0.88, 0, r + 0.64, h + 0.95, 0.486, edge)
  box(l - 0.60, h + 0.95, 0, r + 0.60, h + 1.02, 0.435, stone)
}

// Looped ironwork at the parlor windows and along the areaway.
function fence(f, l, r, y, z, n, rings = false) {
  const { box, face } = f
  for (const h of [0, 0.79]) box(l, y + h, z - 0.04, r, y + h + 0.054, z + 0.04, iron)
  const dx = (r - l) / n
  if (rings) {
    // A shallow V catches the chamfered rings and keeps the uprights legible edge-on.
    for (let i = 0; i <= n; i++) {
      const x = l + i * dx
      for (const s of [-1, 1]) {
        const side = x + s * 0.021
        face([[x, y + 0.11, z + 0.026], [side, y + 0.11, z - 0.018],
          [side, y + 0.72, z - 0.018], [x, y + 0.72, z + 0.026]], iron)
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const x = l + (i + 0.5) * dx
    if (rings) roundel(f, { x, y: y + 0.42, segments: 8 }, ({ band }) =>
      band(dx * 0.34, z, dx * 0.5, z + 0.018, iron))
    // Adjacent hoops share a picket; the wider areaway loops stay separate.
    const bend = rings ? 0.5 : 0.41
    const loop = [[0, 0.052], [bend, 0.12], [bend, 0.71], [0, 0.79]]
    for (const s of [-1, 1]) {
      for (let j = 1; j < loop.length; j++) {
        if (rings && j === 2) continue
        const at = (k, t) => [x + (loop[k][0] * dx + t) * s, y + loop[k][1], z]
        face([at(j-1, -0.019), at(j, -0.019), at(j, 0.019), at(j-1, 0.019)], iron)
      }
    }
  }
}

// The stair rail levels and turns away from the stair around a low newel.
function stairRail(f, x, side, landing, foot, step) {
  const { box, face } = f, radius = 0.23, bend = foot - radius - 0.05
  const section = [[-0.04, 0, iron], [0.04, 0, iron], [0.04, 0.076, 0x43404a], [-0.04, 0.076, iron]]
  const height = sweptRail(f, x, {
    section, path: [[0.2, landing + 0.78], [1.08, landing + 0.78], [bend, step + 0.78]],
  })
  for (let i = -2; i <= 8; i++) {
    const z = 1.08 + i * 0.31, h = landing - step * Math.max(i, 0)
    box(x - 0.027, h - 0.02, z - 0.024, x + 0.027, height(z) + 0.024, z + 0.024, iron)
  }
  const post = x + side * radius, end = bend + radius, top = height(bend)
  let prev
  for (let i = 0; i <= 4; i++) {
    const angle = i * Math.PI / 8
    const row = section.map(([s, t]) => {
      const r = radius - side * s
      return [post - side * r * Math.cos(angle), top + t, bend + r * Math.sin(angle)]
    })
    if (prev) for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([prev[j], row[j], row[k], prev[k]], section[j][2])
    }
    if (i < 4 && i % 2 === 0) {
      const a = post - side * radius * Math.cos(angle), z = bend + radius * Math.sin(angle)
      box(a - 0.028, step, z - 0.028, a + 0.028, top + 0.03, z + 0.028, iron)
    }
    prev = row
  }
  box(post - 0.064, step, end - 0.064, post + 0.064, top + 0.08, end + 0.064, iron)
  turned(f, post, end, { segments: 8, color: 0x393844, profile: [
    [top + 0.08, 0.054], [top + 0.14, 0.078], [top + 0.21, 0.029],
  ] })
  box(post - 0.03, top + 0.21, end - 0.03, post + 0.03, top + 0.224, end + 0.03, iron)
}

function stoop(f, y) {
  const { box, length: w } = f
  box(0.19, -0.5, 0, 3.02, y, 1.1, shadow)
  box(0.19, y - 0.13, 0, w, y, 1.12, stone)
  const foot = cappedSteps(f, {
    start: 1.1, height: y, risers: 11, run: 0.31, bottom: -0.5, thickness: 0.048, nosing: 0.036,
    body: [0.19, 3.02, 0x684b43], tread: [0.18, 3.03, 0xbfa593],
  })
  stairRail(f, 0.54, -1, y, foot, y / 11)
  stairRail(f, 2.66, 1, y, foot, y / 11)
  fence(f, 2.66, w, y, 1.06, 37, true)
  box(3, -0.24, 4, w, 0.19, 4.22, shadow)
  fence(f, 3, w, 0.19, 4.12, 25)
}

function roof(f, ring, fit) {
  const { face, length: w } = f, { peak, ridge, frontSlope, rearSlope, eave } = fit
  const [a, b] = ring
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const [, , right, corner, notch, left] = ring.map(([x, z]) => [
    (u * (x - a[0]) + v * (z - a[1])) * unit,
    (v * (x - a[0]) - u * (z - a[1])) * unit,
  ])
  const L = (d) => [left[0] * d / left[1], d]
  const R = (d) => [w + (right[0] - w) * d / right[1], d]
  const M = (d) => [corner[0], d]
  const point = ([x, d], y) => [x, y, -d]
  function side(a, b, y, h, bottom = -0.6) {
    face([point(a, bottom), point(b, bottom), point(b, h), point(a, y)], 0x955142)
  }
  function strip(a, b, c, d, y, h, color = 0x71757b) {
    face([point(a, y), point(b, y), point(c, h), point(d, h)], color, 5)
    side(b, c, y, h)
    side(d, a, h, y)
  }
  const apron = peak - frontSlope * ridge, back = peak + rearSlope * (16.7 - ridge)
  strip(L(0), R(0), R(ridge), L(ridge), apron, peak)
  strip(L(ridge), R(ridge), R(16.7), L(16.7), peak, back)
  f.box(0, apron - 0.04, -0.18, w, eave, 0.024, stone)
  // The notched end separates a high rear block on the left and two lower terraces on the right.
  const { high, low, lip } = fit.rear
  strip(L(16.7), M(16.7), M(18.2), L(18.2), back, back)
  strip(L(18.2), M(18.2), corner, L(corner[1]), high, high)
  strip(L(corner[1]), corner, notch, left, high, high)
  strip(M(16.7), R(16.7), R(18.9), M(18.9), low, low)
  strip(M(18.9), R(18.9), right, corner, lip, lip)
  side(M(16.7), R(16.7), back, back, low)
  side(L(18.2), M(18.2), high, high, back)
  side(M(18.9), R(18.9), lip, lip, low)
  side(right, corner, lip, lip)
  side(notch, left, high, high)
}

export function draw(m, { ring, fit, front }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const { door, parlor, centers, upper } = front
  const windows = [...parlor.map((hole) => [...hole, 0]), ...upper.flatMap(([y, h], i) =>
    centers.map((x) => [x - 0.585, y, x + 0.585, h, i + 1]))]
  wall(m, ring, f.length, [door, ...windows], fit.eave, door[1])
  for (const hole of windows) sash(f, hole)
  entrance(f, door)
  stoop(f, door[1])
  for (let i = 1; i <= 3; i++) panel(f, 3.02, i * 0.5, f.length, i * 0.5 + 0.024, 0.012, 0x4b3935)
  // Partial barred lower light below the right parlor window.
  panel(f, 6.8, 0, 7.94, 1.37, 0.02, 0x302932)
  bars(f, { x: 6.8, count: 7, pitch: 0.19 }, [
    [0.015, -0.1, 1.37, 0.04, 0.089, iron],
  ])
  f.box(8.39, 0, 0, 8.51, fit.eave - 0.7, 0.157, 0x555458)
  for (const y of [1, 4.11, 7.21, 10.31, 13.41, 16.51])
    f.box(8.36, y, 0, 8.54, y + 0.064, 0.18, iron)
  cornice(f, fit.eave)
  roof(f, ring, fit)
}
