import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0xb9715d, iron = 0x413840, slate = 0x494653, stone = 0xe5d7bf

function roundel({ face }, x) {
  const point = (i, r, z) => [x + r * Math.cos(i * Math.PI / 8), 9.85 + r * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) {
    face([point(i, 0, 0.098), point(i, 0.084, 0.098), point(i + 1, 0.084, 0.098)], stone)
    face([point(i, 0.084, 0.098), point(i, 0.105, 0.082), point(i + 1, 0.105, 0.082), point(i + 1, 0.084, 0.098)], 0xbba891)
  }
}

const head = 9.31, sill = head - 1.72, jamb = 0.42, shutter = 0.45

function upperSash(f, x) {
  const l = x - jamb, r = x + jamb
  rectReveal(f, l, sill, r, head, { to: -0.14, color: 0x533e40, light: [1, 0.76, 0.46, 0.68] })
  sashFrame(f, l, sill, r, head, {
    stiles: [0.055, -0.14, -0.065, iron],
    rails: [0.11, -0.14, -0.065, iron], inset: 0.055, at: [sill, head - 0.11],
  })
  // Repeat the short pane pitch seen above the foliage, not the taller lower lights.
  dividedLight(f, l + 0.055, sill + 0.11, r - 0.055, head - 0.11, -0.14, 0x586477, {
    trim: iron, edges: false, bars: [
      { columns: 3, z: -0.12, half: 0.017 },
      { rows: 6, z: -0.11, half: i => i % 2 ? 0.016 : 0.029 },
    ],
  })
  for (const a of [l - shutter, r]) {
    f.box(a, sill, 0, a + shutter, head, 0.073, 0x67677e)
    sashFrame(f, a, sill, a + shutter, head, {
      stiles: [0.052, 0.073, 0.112, slate],
      rails: [0.065, 0.073, 0.112, slate], inset: 0.052,
      at: [sill, head - 1.15, head - 0.65, head - 0.065],
    })
  }
}

function windowBay(f, x, top, shutters) {
  const { box } = f, b = top - 1.72
  if (shutters) upperSash(f, x)
  else {
    box(x - 0.49, b, 0, x + 0.49, top, 0.045, 0x2b2630)
    dividedLight(f, x - 0.41, b + 0.07, x + 0.41, top - 0.08, 0.06, 0x4b5863, {
      trim: iron, bars: [
        { columns: 3, z: 0.075, half: 0.021 },
        { rows: 4, z: 0.085, half: i => i === 2 ? 0.036 : 0.021 },
      ],
    })
  }
  box(x - 0.52, top, 0, x + 0.52, top + 0.19, 0.086, slate)
  box(x - 0.54, b - 0.095, 0, x + 0.54, b, 0.135, stone)
}

// Carry the staggered bond across the piers without filling the openings.
function gardenWall(f, w, axes, eave) {
  const mortar = 0xcf9881
  panel(f, 0, -1.4, w, 6.82, 0, brick)
  panel(f, 0, 6.82, w, sill, 0, mortar)
  panel(f, 0, head, w, eave, 0, mortar)
  const strips = half => [0, ...axes.flatMap(x => [x - half, x + half]), w]
  const piers = strips(jamb), exposed = strips(jamb + shutter)
  for (let k = 0; k < piers.length; k += 2) panel(f, piers[k], sill, piers[k + 1], head, 0, mortar)
  const clay = [0xc7816d, 0xb96d57, 0xc07660, 0xbe765f, 0xca846b]
  for (let course = 0; course < 44; course++) {
    const y = 10.52 - (course + 1) * 0.084
    if (y >= 9.62 && y + 0.074 <= 10.08) continue // concealed by the frieze
    const edges = y < head && y + 0.074 > sill ? exposed : [0, w]
    for (let k = 0; k < edges.length; k += 2) {
      const l = edges[k], r = edges[k + 1], shift = (course % 2) / 2
      for (let i = Math.floor(l / 0.24 + shift); (i - shift) * 0.24 < r; i++) {
        const x = (i - shift) * 0.24
        if (x + 0.229 > l) panel(f, Math.max(l, x), y, Math.min(r, x + 0.229), y + 0.074, 0.015,
          clay[(i * i + i * course + 3 * course) % clay.length])
      }
    }
  }
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, f = rowFrame(batch, a, b, -0.68)
  const { box, face, length: w } = f
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = w / (dx * dx + dz * dz)
  const plan = spec.ring.map(([x, z]) => {
    const u = (x - a[0]) * scale, v = (z - a[1]) * scale
    return [dx * u + dz * v, dx * v - dz * u]
  })
  const rim = roofCap(f, plan, (_, z) => 10.075 + 0.054 * z, 0x766b62)
  const axes = [w / 2 - 1.89, w / 2, w / 2 + 1.89]
  gardenWall(f, w, axes, rim[0][1])
  for (let i = 1; i < rim.length; i++) {
    const p = rim[i]
    const q = rim[(i + 1) % 4]
    face([[p[0], -1.4, p[2]], [q[0], -1.4, q[2]], q, p], brick)
  }
  box(0, -1.4, 0, w, 0.27, 0.06, 0x86675b)
  box(0, 10, -0.24, w, 10.52, 0, 0xcf9881)
  box(-0.025, 10.52, -0.26, w + 0.025, 10.58, 0.055, stone)
  box(0, 9.66, 0, w, 10.04, 0.055, slate)
  for (const h of [9.62, 10.04]) box(0, h, 0, w, h + 0.04, 0.115, iron)
  for (let j = -3; j <= 3; j++) roundel(f, w / 2 + j * 0.94)
  for (const x of axes) {
    windowBay(f, x, head, true)
    // The lower registers disappear behind the garden: repeat only the axes.
    windowBay(f, x, 6.21, false)
    windowBay(f, x, 3.11, false)
  }
}
