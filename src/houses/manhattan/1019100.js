import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0xb9715d, iron = 0x413840, slate = 0x494653, stone = 0xe5d7bf

function roundel({ face }, x) {
  const point = (i, r, z) => [x + r * Math.cos(i * Math.PI / 8), 9.85 + r * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) {
    face([point(i, 0, 0.098), point(i, 0.084, 0.098), point(i + 1, 0.084, 0.098)], stone)
    face([point(i, 0.084, 0.098), point(i, 0.105, 0.082), point(i + 1, 0.105, 0.082), point(i + 1, 0.084, 0.098)], 0xbba891)
  }
}

function windowBay(f, x, top, shutters) {
  const { box } = f, b = top - 1.72
  box(x - 0.49, b, 0, x + 0.49, top, 0.045, 0x2b2630)
  dividedLight(f, x - 0.41, b + 0.07, x + 0.41, top - 0.08, 0.06, 0x4b5863, {
    trim: iron, bars: [
      { columns: 3, z: 0.075, half: 0.021 },
      { rows: 4, z: 0.085, half: i => i === 2 ? 0.036 : 0.021 },
    ],
  })
  box(x - 0.52, top, 0, x + 0.52, top + 0.19, 0.086, slate)
  box(x - 0.54, b - 0.095, 0, x + 0.54, b, 0.135, stone)
  if (shutters) for (const a of [x - 0.87, x + 0.5]) {
    box(a, b, 0, a + 0.37, top, 0.065, slate)
    for (let i = 0; i < 7; i++) {
      const y = b + i * 0.24
      panel(f, a + 0.036, y + 0.04, a + 0.334, y + 0.23, 0.073, 0x625968)
      panel(f, a + 0.036, y + 0.21, a + 0.334, y + 0.23, 0.075, iron)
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
  for (const [i, p] of rim.entries()) {
    const q = rim[(i + 1) % 4]
    face([[p[0], -1.4, p[2]], [q[0], -1.4, q[2]], q, p], brick)
  }
  box(0, -1.4, 0, w, 0.27, 0.06, 0x86675b)
  box(0, 10, -0.24, w, 10.52, 0, 0xcf9881)
  box(-0.025, 10.52, -0.26, w + 0.025, 10.58, 0.055, stone)
  box(0, 9.66, 0, w, 10.04, 0.055, slate)
  for (const h of [9.62, 10.04]) box(0, h, 0, w, h + 0.04, 0.115, iron)
  for (let j = -3; j <= 3; j++) roundel(f, w / 2 + j * 0.94)
  // The upper parapet shows a staggered bond through the branches.
  const clay = [0xc7816d, 0xb96d57, 0xc07660, 0xbe765f, 0xca846b]
  for (let course = 0; course < 44; course++) {
    const y = 10.52 - (course + 1) * 0.084
    for (let i = 0; i < 28; i++) {
      const x = (i - (course % 2) / 2) * 0.24
      if (x < w) panel(f, Math.max(0, x), y, Math.min(w, x + 0.229), y + 0.074, 0.015,
        clay[(i * i + i * course + 3 * course) % clay.length])
    }
  }
  panel(f, 0, 6.82, w, 9.62, 0.002, 0xcf9881)
  for (const x of [w / 2 - 1.89, w / 2, w / 2 + 1.89]) {
    windowBay(f, x, 9.31, true)
    // The lower registers disappear behind the garden: repeat only the axes.
    windowBay(f, x, 6.21, false)
    windowBay(f, x, 3.11, false)
  }
}
