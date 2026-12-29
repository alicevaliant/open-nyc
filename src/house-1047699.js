import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xc2b9a9, light = 0xd2c9ba, joint = 0xa79988, brick = 0x988777
const shadow = 0x443b36, iron = 0x2d2c2d, roof = 0x716961
const center = 11.65, pitch = 1.93
const blinds = [0x617180, 0x3e4c59, 0x4e5359, 0x394149, 0x485967]

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Each sash sits behind a four-sided reveal. Wall strips stop at the jambs.
function sash(f, x, y, w, h, tint, service) {
  const l = x - w / 2, r = x + w / 2, top = y + h, bar = y + 0.51 * h
  panel(f, l, y, r, top, -0.16, iron)
  if (!service) {
    panel(f, l + 0.06, y + 0.07, r - 0.06, bar - 0.036, -0.14, blinds[tint], 9.25)
    panel(f, l + 0.06, bar + 0.036, r - 0.06, top - 0.07, -0.14, blinds[(tint + 2) % 5], 9.25)
  } else panel(f, l + 0.08, y + 0.08, r - 0.08, top - 0.14, -0.14, service)
  for (const a of [l, r]) {
    f.face([[a, y, 0], [a, top, 0], [a, top, -0.16], [a, y, -0.16]], shadow)
  }
  for (const a of [y, top]) {
    f.face([[l, a, 0], [r, a, 0], [r, a, -0.16], [l, a, -0.16]], a === y ? joint : shadow)
  }
  if (!service) {
    f.face([[l, y, 0], [r, y, 0], [r, y, 0.058], [l, y, 0.058]], stone)
    panel(f, l - 0.04, y - 0.05, r + 0.04, y, 0.058, joint)
  }
}

function front(f) {
  let bottom = -1.45
  for (let row = 0; row < 14; row++) {
    const y = [0.62, 3.96, 7.22][row] ?? 10.58 + (row - 3) * 3.32
    const h = row === 2 ? 2.04 : row === 1 ? 1.87 : 1.94
    const color = row < 3 ? stone : brick
    if (row) panel(f, 0, bottom, f.length, y, 0, color)
    let left = 0
    for (let i = 0; i < 11; i++) {
      const main = !row && i === 5
      const service = !row && (i === 0 || i === 3 || i === 7)
      const x = !row && !i ? 1.13 : center + (i - 5) * pitch
      const w = main ? 1.83 : row < 3 ? 1.02 : 0.98
      const low = service || main ? 0 : y, top = main ? 2.56 : y + h
      panel(f, left, row ? y : bottom, x - w / 2, y + h, 0, color)
      if (!row) panel(f, x - w / 2, bottom, x + w / 2, low, 0, color)
      sash(f, x, low, w, top - low, (i * 3 + row * row) % 5,
        main ? 0x322a22 : service ? (i ? 0x60352e : iron) : null)
      if (row === 2 || (i && service)) {
        for (const dx of [-0.65, 0.51]) f.box(x + dx, low - 0.05, -0.02, x + dx + 0.14, top + 0.17, 0.094, light)
        f.box(x - 0.71, top + 0.04, -0.02, x + 0.71, top + 0.22, 0.157, light)
      }
      if (row === 2) {
        panel(f, x - 0.62, 6.4, x + 0.62, 7.12, 0.016, joint)
        panel(f, x - 0.54, 6.48, x + 0.54, 7.04, 0.023, stone)
      }
      left = x + w / 2
    }
    panel(f, left, row ? y : bottom, f.length, y + h, 0, color)
    bottom = y + h
  }
  panel(f, 0, bottom, f.length, 48.72, 0, stone)
}

function stonework(f) {
  for (const [y, depth] of [[6.08, 0.21], [10.18, 0.16], [12.86, 0.28], [39.65, 0.26], [46.43, 0.18], [48.54, 0.32]]) {
    f.box(-0.045, y, -0.14, f.length + 0.045, y + 0.19, depth, light)
    f.box(0, y - 0.075, -0.02, f.length, y, depth * 0.73, joint)
  }
  // Rusticated base: joints across the spandrels and staggered on each pier.
  for (const y of [2.75, 3.16, 3.57, 5.94, 6.37, 7.07, 9.55, 10]) {
    panel(f, 0, y, f.length, y + 0.023, 0.009, joint)
    for (let i = 0; i < 17; i++) {
      const x = 0.48 + i * 1.36
      panel(f, x, y - 0.16, x + 0.02, y, 0.009, joint)
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = center + (i - 4.5) * pitch
    for (let j = 0; j < 14; j++) {
      const y = 0.3 + 0.41 * j
      if ((j < 7 && (i === 0 || i === 4 || i === 5)) || j === 6 || j === 7 || j === 8) continue
      panel(f, x - 0.45, y, x + 0.45, y + 0.025, 0.01, joint)
      panel(f, x, y, x + 0.019, y + 0.4, 0.011, joint)
    }
    f.box(x - 0.16, 39.8, -0.02, x + 0.16, 46.48, 0.139, stone)
    for (const y of [39.87, 46.24]) f.box(x - 0.21, y, -0.04, x + 0.21, y + 0.13, 0.18, light)
  }
  for (const x of [0, f.length - 1.03]) {
    f.box(x, 39.84, -0.03, x + 1.03, 46.47, 0.112, stone)
    for (let i = 0; i < 65; i++) {
      const y = 13.05 + i * 0.407, w = i % 2 ? 0.79 : 1.02
      const l = x ? f.length - w : 0
      panel(f, l, y, l + w, y + 0.38, 0.049, i % 2 ? stone : light)
    }
  }
  // Repeated relief panels above the paired storeys.
  for (let i = 0; i < 11; i++) {
    const x = center + (i - 5) * pitch
    panel(f, x - 0.79, 46.81, x + 0.79, 48.22, 0.05, joint)
    panel(f, x - 0.72, 46.89, x + 0.72, 48.14, 0.07, stone)
    f.face([[x, 46.97, 0.091], [x + 0.58, 47.5, 0.091], [x, 48.07, 0.091], [x - 0.58, 47.5, 0.091]], light)
    for (const s of [-1, 1]) {
      const c = x + s * 0.48
      f.box(c - 0.075, 39.46, -0.04, c + 0.075, 40.42, 0.17, light)
    }
  }
}

function entry(f) {
  const green = 0x174441
  for (const sign of [-1, 1]) {
    const u = center + sign * 1.04, door = center + sign * 0.41
    f.box(u - 0.13, 0, -0.11, u + 0.13, 3.13, 0.17, light)
    f.box(door - 0.4, 0, -0.13, door + 0.4, 2.4, -0.088, 0x573b2d)
    panel(f, door - 0.31, 0.46, door + 0.31, 2.22, -0.077, 0x282729, 9.25)
    const handle = center + sign * 0.08
    f.box(handle - 0.018, 0.92, -0.092, handle + 0.018, 1.32, -0.018, 0xbc9349)
    f.box(u - 0.025, 0, 3.61, u + 0.025, 2.68, 3.66, iron)
  }
  f.box(center - 1.38, 3.04, -0.015, center + 1.38, 3.22, 0.28, light)
  for (const [w, y, z, color] of [[1.39, 3.92, 0.24, joint], [1.15, 3.78, 0.255, light]]) {
    f.face([[center - w, 3.21, z], [center + w, 3.21, z], [center, y, z]], color)
  }
  const at = (i, z) => [center + 1.24 * Math.cos(i * Math.PI / 16), 2.51 + 0.68 * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    f.face([at(i, 0), at(i + 1, 0), at(i + 1, 3.72), at(i, 3.72)], green)
    f.face([[center, 2.51, 3.72], at(i, 3.72), at(i + 1, 3.72)], green)
  }
  f.box(center - 1.24, 2.42, 0, center + 1.24, 2.51, 3.72, green)
}

function units(f) {
  for (const [row, bay] of [[3, 2], [4, 3], [4, 6], [5, 0], [5, 4], [6, 2], [6, 6], [7, 3], [7, 6], [8, 2], [8, 3], [10, 6], [11, 9], [13, 2], [13, 6]]) {
    const x = center + (bay - 5) * pitch, y = 10.58 + (row - 3) * 3.32
    f.box(x - 0.34, y, -0.14, x + 0.34, y + 0.42, 0.28, 0xb9b9b1)
    panel(f, x - 0.29, y + 0.043, x + 0.23, y + 0.38, 0.29, iron)
    for (let i = 0; i < 4; i++) {
      const t = y + 0.1 + i * 0.074
      panel(f, x - 0.29, t, x + 0.23, t + 0.019, 0.3, joint)
    }
  }
}

function pavilion(f) {
  f.box(8, 49.68, -12.38, 15.02, 57.06, -5.65, brick)
  f.box(7.87, 56.99, -12.53, 15.15, 57.21, -5.5, roof)
  f.box(9.36, 57.15, -11.8, 12.97, 57.82, -7.84, roof)
  for (const x of [10.13, 11.51, 12.89]) {
    panel(f, x - 0.45, 53.42, x + 0.45, 55.07, -5.62, iron)
    const rim = (i, r) => [x + r * Math.cos(i * Math.PI / 10), 55.07 + r * Math.sin(i * Math.PI / 10), -5.61]
    for (let i = 0; i < 10; i++) {
      f.face([[x, 55.07, -5.61], rim(i, 0.45), rim(i + 1, 0.45)], iron)
      f.face([rim(i, 0.45), rim(i, 0.54), rim(i + 1, 0.54), rim(i + 1, 0.45)], stone)
    }
  }
}

function envelope(batch, ring, f) {
  const u = TILE / 4096
  const ids = ring.map(([x, z]) => batch.vertex(u * x, 46.25 - 0.68, u * z, roof, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(ids[i])
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    panel(side, 0, -1.45, side.length, 46.25, 0, brick)
    if (i === 7) {
      for (let j = 0; j < 8; j++) {
        const y = 17.24 + j * 3.32
        panel(side, 2.35, y, 3.57, y + 1.92, 0.022, iron)
        panel(side, 2.44, y + 0.09, 3.48, y + 1.84, 0.032, 0x343940, 9.25)
      }
    }
  }
  // Behind the continuous street cornice the terrace has two levels.
  f.box(0, 46.24, -0.52, f.length, 48.72, -0.014, brick)
  f.box(0.05, 46.23, -3.09, 12, 49.14, -0.49, roof)
  f.box(0.01, 46.23, -9.25, 23.24, 49.7, -2.95, roof)
  f.box(0.02, 46.22, -13.32, 19.24, 49.7, -9.25, roof)
  f.box(3.02, 46.23, -15.18, 19, 49.7, -13.32, roof)
  f.box(2.99, 46.24, -18.08, 5.25, 53.37, -15.01, brick)
  f.box(0, 48.71, -6.7, 0.68, 52.08, -2.85, brick)
  pavilion(f)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  envelope(batch, ring, f)
  front(f)
  stonework(f)
  units(f)
  entry(f)
}
