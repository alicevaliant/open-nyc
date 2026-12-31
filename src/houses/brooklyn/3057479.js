import { rowFrame, brickFace } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { roofCap } from '../../kit/roofs.js'

const brick = 0x985443, red = 0x834535, joint = 0xc29783, stone = 0xeadac1
const trim = 0xe7dfd5, recess = 0x726563, metal = 0xb4b7b9, glass = 0x375366
const sill = 0.804, head = 2.75

// Only the close piers between and beside the two glazed openings resolve individual bricks.
function pier(f, l, r, bond) {
  panel(f, l, -0.6, r, 0.14, 0, stone)
  panel(f, l, 0.14, r, head, 0, bond ? joint : brick, bond ? 0 : brickFace)
  if (!bond) return
  f.box(l, 0.08, -0.035, r, 0.14, 0.036, stone)
  courses(f, l, r, 0.14, 38)
}

function courses(f, l, r, base, n) {
  for (let i = 0; i < n; i++) {
    const y = base + i * (head - 0.14) / 38
    for (let j = 0; ; j++) {
      const x = l + (j - (i % 2) / 2) * 0.203
      if (x >= r - 0.014) break
      const color = [red, brick, 0x894639, 0xa05b47, 0x8d493d][(i * 2 + j * 3) % 5]
      panel(f, Math.max(l, x), y, Math.min(x + 0.194, r), y + 0.06, 0.01, color)
    }
  }
}

function lintel(f, l, r, blind) {
  const x = (l + r) / 2, radius = x - l
  // The feet stop short of the jambs. Each soldier leans a little
  // farther out than the last as the fan spreads to the full width.
  const foot = radius * 0.76
  f.face([[x - foot, head, 0.015], [x + foot, head, 0.015], [r, 2.97, 0.015], [l, 2.97, 0.015]], joint)
  for (const side of [-1, 1]) {
    const ray = (t, gap) => [
      [x + side * (0.07 + (foot - 0.07) * t + gap), head, 0.024],
      [x + side * (0.09 + (radius - 0.09) * t + gap), 2.97, 0.024],
    ]
    for (let i = 0; i < 7; i++) {
      const [a, b] = ray(i / 7, 0.007), [c, d] = ray((i + 1) / 7, -0.007)
      f.face([a, c, d, b], i % 2 ? red : brick)
    }
    const a = x + side * 0.07, b = x + side * 0.106
    f.face([[a, head, 0.024], [b, 3.19, 0.01], [b, 3.19, 0.05], [a, head, 0.05]], stone, 0, 0.76)
  }
  f.face([[x - 0.07, head, 0.05], [x + 0.07, head, 0.05], [x + 0.106, 3.19, 0.05], [x - 0.106, 3.19, 0.05]], stone)
  if (!blind) return
  for (const u of [l - 0.044, r + 0.044]) f.box(u - 0.116, 2.81, -0.01, u + 0.116, 3.01, 0.048, stone)
  let i = 0
  archHead(f, { x, spring: 3.01, radius, rise: 0.92, segments: 36 }, ({ band }) => {
    band(-0.019, 0.01, 0, 0.041, 0x55332c)
    band(0, 0.041, 0.08, 0.041, i++ % 2 ? brick : red)
    band(0.08, 0.041, 0.091, 0.01, joint)
  })
}

function opening(f, l, r, low, door = false) {
  const z = low ? -0.135 : -0.19, y = low ? sill : 0.025
  panel(f, l, -0.6, r, y, 0, low ? brick : stone, low ? brickFace : 0)
  if (low) {
    panel(f, l, -0.6, r, 0.14, 0.012, stone)
    f.box(l - 0.092, y - 0.09, -0.075, r + 0.092, y, 0.085, stone)
  }
  // Jamb returns, soffit and threshold run right back to the metal frame.
  for (const x of [l, r]) {
    f.face([[x, y, 0], [x, y, z], [x, head, z], [x, head, 0]], x === l ? metal : recess)
    panel(f, x - 0.014, y, x + 0.014, head, 0.019, metal)
  }
  for (const h of [y, head]) f.face([[l, h, 0], [r, h, 0], [r, h, z], [l, h, z]], h === y ? stone : recess)
  if (low) {
    dividedLight(f, l, y, r, head, z, 0x79919e, { trim: metal, bars: [
      { columns: 1, z: z + 0.009, half: 0.056 }, { rows: 1, z: z + 0.016, half: 0.074 },
    ] })
  } else {
    // The broad, pale metal lining turns again just inside the frame.
    panel(f, l, y, r, head, z, glass, 9.375)
    sashFrame(f, l, y, r, head, {
      stiles: [0.082, z + 0.06, trim], rails: [0.09, z + 0.06, trim],
      at: [y, head - 0.09], inset: 0.082,
    })
    rectReveal(f, l + 0.082, y + 0.09, r - 0.082, head - 0.09,
      { from: z + 0.06, to: z, color: recess })
  }
  if (!door) return
  const x = l + 0.55
  f.box(x - 0.039, y + 0.09, z, x + 0.039, head - 0.09, z + 0.06, trim)
  f.box(x + 0.055, 0.92, z + 0.065, x + 0.091, 1.3, z + 0.097, trim)
  for (const h of [0.92, 1.27]) f.box(x + 0.055, h, z, x + 0.091, h + 0.03, z + 0.07, metal)
}

function upper(f, axes, deck) {
  // Leave real holes in each storey. The two halves read differently in
  // the photograph; repeat the sash, not the individual reflections.
  axes.sort((a, b) => a - b)
  let bottom = head
  for (let i = 0; i < 7; i++) {
    const y = 4.29 + i * 3.17, h = y + 1.74, mid = y + 0.87
    panel(f, 0, bottom, f.length, y, 0, brick, brickFace)
    let end = 0
    for (const x of axes) {
      const l = x - 0.557, r = x + 0.557
      panel(f, end, y, l, h, 0, brick, brickFace)
      rectReveal(f, l, y, r, h, { to: -0.088, color: red, light: [1, 0.84, 0.56, 0.69] })
      panel(f, l, y, r, mid, -0.088, glass, 9.375)
      panel(f, l, mid, r, h, -0.088, 0x8197a2, 9.375)
      sashFrame(f, l, y, r, h, {
        stiles: [0.075, -0.055, trim], rails: [0.068, -0.045, trim],
        at: [y, mid - 0.034, h - 0.068],
      })
      f.box(x - 0.622, y - 0.07, 0, x + 0.622, y, 0.12, stone)
      end = r
    }
    panel(f, end, y, f.length, h, 0, brick, brickFace)
    bottom = h
  }
  panel(f, 0, bottom, f.length, deck, 0, brick, brickFace)
}

function east(f, { jambs, deck }) {
  const w = f.length, axes = []
  let end = w
  for (const [i, [near, far]] of jambs.entries()) {
    const l = w - far, r = w - near
    pier(f, r, end, i < 3)
    opening(f, l, r, i >= 2, i === 0)
    lintel(f, l, r, i < 3)
    axes.push((l + r) / 2)
    end = l
  }
  pier(f, 0, end, false)
  panel(f, w - 8.15, head, w, 4.26, 0.004, joint)
  courses(f, w - 8.15, w, head, 22)
  upper(f, axes, deck)
  // The two capped fittings below the louvre are separate from the door hardware.
  f.box(w - 3.61, 0.54, 0, w - 3.16, 0.78, 0.033, 0x483c38)
  for (const x of [w - 3.5, w - 3.29]) {
    f.box(x - 0.063, 0.597, 0, x + 0.063, 0.723, 0.128, recess)
    for (let i = 0; i < 10; i++) {
      const end = j => [x + 0.067 * Math.cos(j * Math.PI / 5), 0.66 + 0.067 * Math.sin(j * Math.PI / 5), 0.13]
      f.face([end(i), end(i + 1), [x, 0.66, 0.13]], stone)
    }
  }
  const vent = w - 3.366
  f.box(vent - 0.386, 2.288, 0, vent + 0.386, 2.795, 0.035, trim)
  panel(f, vent - 0.357, 2.31, vent + 0.357, 2.77, 0.045, 0x382d2b)
  for (let i = 0; i < 9; i++) {
    const y = 2.33 + i * 0.05
    f.box(vent - 0.357, y, 0.04, vent + 0.357, y + 0.018, 0.082, metal)
  }
  for (const x of [w - 0.2, w - 0.04]) f.box(x - 0.012, 0.1, 0, x + 0.012, 4.15, 0.034, metal)
}

export function draw(batch, { ring, fit }) {
  const frames = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % 4], -0.68))
  const [front, north] = frames
  const plan = ring.map(([x, z]) => {
    const dx = (x - ring[0][0]) * TILE / 4096, dz = (z - ring[0][1]) * TILE / 4096
    return [(-dx - 7 * dz) / Math.sqrt(50), (7 * dx - dz) / Math.sqrt(50)]
  })
  roofCap(front, plan, fit.deck, 0x786e66)
  for (const [i, f] of frames.entries()) {
    if (i >= 2) panel(f, 0, -0.6, f.length, fit.deck, 0, brick)
    f.box(0, fit.deck, -0.23, f.length, fit.parapet, 0, brick)
    f.box(0, fit.parapet, -0.26, f.length, fit.parapet + 0.065, 0.045, stone)
  }
  for (const [a, b, d, e, height] of fit.raised)
    front.box(front.length - b, fit.deck, -e, front.length - a, height, -d, 0x827670)
  east(front, fit)
  panel(north, 0, head, 2.62, 4.26, 0.004, joint)
  courses(north, 0, 2.62, head, 22)
  pier(north, 0, 0.78, true)
  opening(north, 0.78, 2.62, false)
  lintel(north, 0.78, 2.62, false)
  pier(north, 2.62, north.length, false)
  upper(north, [1.7, 4.68, 7.66, 10.64], fit.deck)
}
