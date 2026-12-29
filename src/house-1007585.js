import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const iron = 0x9ba4ae, highlight = 0xc9cbd0, recess = 0x434e5b, dark = 0x282e38
const grade = -0.68

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Cross the reveal from the recessed double sash to a raised line on the casting.
function bay(f, x, w, sill, lintel, floor, n, mercer) {
  const { face, box } = f
  const l = x - w, r = x + w, curved = floor % 2 === 1
  const t = lintel - (curved ? 0.36 : 0.16)
  const color = [0x363b45, 0x40495a, 0x556374, 0x6b7888, 0x666f80][floor]
  panel(f, l, sill, r, lintel, -0.245, color, 9.375)
  const mid = (sill + lintel) / 2
  panel(f, x - 0.026, sill, x + 0.026, lintel, -0.216, iron)
  box(l, mid - 0.04, -0.248, r, mid + 0.04, -0.184, dark)
  const crown = [[l, sill], [l, t]]
  if (curved) {
    for (let i = 1; i <= 4; i++) {
      const a = Math.PI * i / 8
      crown.push([l + 0.36 * (1 - Math.cos(a)), t + 0.36 * Math.sin(a)])
    }
    crown.push(...crown.slice(1).reverse().map(([p, y]) => [2 * x - p, y]))
  } else crown.push([l + 0.12, lintel], [r - 0.12, lintel], [r, t])
  crown.push([r, sill])
  for (let i = 1; i < crown.length; i++) {
    const a = crown[i - 1], b = crown[i]
    face([[...a, -0.25], [...b, -0.25], [...b, 0.03], [...a, 0.03]], recess, 0, i === 1 ? 1 : 0.74)
    if (i > 1 && i < crown.length - 1) {
      face([[...a, 0.03], [...b, 0.03], [b[0], lintel + 0.22, 0.03], [a[0], lintel + 0.22, 0.03]], iron)
      face([[...a, 0.045], [...b, 0.045], [b[0], b[1] + 0.049, 0.045], [a[0], a[1] + 0.049, 0.045]], highlight)
    }
  }
  face([[l, sill, -0.25], [r, sill, -0.25], [r, sill, 0.06], [l, sill, 0.06]], highlight)
  if (floor) return
  const door = mercer ? n === 5 : n > 0
  const shutter = mercer && [2, 3, 6, 7].includes(n)
  if (door || shutter) {
    const h = door ? 2.79 : 3.39, low = door ? 0.27 : sill
    panel(f, l, low, r, h, -0.157, recess)
    box(l, h, -0.25, r, h + 0.12, -0.11, iron)
    if (shutter) {
      for (let i = 0; i < 4; i++) {
        const a = l + w * i / 2
        panel(f, a + 0.026, low + 0.075, a + w / 2 - 0.026, h - 0.1, -0.145, iron)
        panel(f, a + 0.098, low + 0.16, a + w / 2 - 0.098, h - 0.18, -0.135, 0x647282)
      }
    } else {
      for (const i of [-1, 1]) {
        const a = x + i * 0.36
        panel(f, a - 0.33, low, a + 0.33, h, -0.12, iron)
        panel(f, a - 0.26, 0.99, a + 0.26, h - 0.1, -0.108, dark, 9.375)
        panel(f, a - 0.24, low + 0.096, a + 0.24, 0.91, -0.108, 0x596571)
        box(x + i * 0.08 - 0.02, 1.04, -0.125, x + i * 0.08 + 0.02, 1.39, -0.03, highlight)
      }
      box(l, -0.12, -0.27, r, low, 0.22, recess)
      box(l, -0.12, 0.21, r, low / 2, 0.47, iron)
    }
  }
}

function post(f, x, y, h, floor) {
  const { face, box } = f
  const section = [[-0.189, 0.013], [-0.13, 0.12], [-0.071, 0.167], [0, 0.19], [0.071, 0.167], [0.13, 0.12], [0.189, 0.013]]
  for (let i = 1; i < section.length; i++) {
    const p = (j, t) => [x + section[j][0], t, section[j][1]]
    face([p(i - 1, y), p(i, y), p(i, h), p(i - 1, h)], iron, 0, 0.58 + i * 0.085)
  }
  box(x - 0.208, h - 0.163, 0, x + 0.208, h - 0.036, 0.208, highlight)
  panel(f, x - 0.186, h - 0.23, x + 0.186, h - 0.17, 0.195, recess)
  if (!floor) for (const low of [0.28, 0.93, 3.08]) box(x - 0.193, low, 0, x + 0.193, low + 0.062, 0.199, highlight)
}

function pediment({ face }, x, w, y) {
  const p = [[x - w, y, 0.335], [x, y + 0.393, 0.335], [x + w, y, 0.335]]
  face(p, recess)
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i]
    face([a, b, [b[0], b[1] + 0.087, 0.335], [a[0], a[1] + 0.087, 0.335]], highlight)
    face([[a[0], a[1] + 0.087, 0.335], [b[0], b[1] + 0.087, 0.335], [b[0], b[1] + 0.087, -0.03], [a[0], a[1] + 0.087, -0.03]], iron)
  }
}

function elevation(f, levels, mercer) {
  const { length, box } = f
  const count = mercer ? 10 : 3, step = (length - 0.36) / count
  for (let floor = 0; floor < 5; floor++) {
    const bottom = floor ? levels[floor - 1] : -0.44, top = levels[floor]
    const sill = floor ? bottom + 0.046 : 1.06
    const h = top - (floor === 4 ? 1.11 : 0.79)
    // Spandrel and pier infill leave the glass recessed by a quarter metre.
    panel(f, 0, h + 0.214, length, top, 0, iron)
    if (floor) box(0, bottom - 0.065, -0.25, length, sill, 0.194, highlight)
    for (let i = 0; i <= count; i++) {
      const x = 0.18 + i * step
      const l = Math.max(x - 0.184, 0), r = Math.min(x + 0.184, length)
      box(l, bottom, -0.257, r, h + 0.219, 0.025, iron)
      post(f, x, bottom, h - (floor % 2 ? 0.224 : 0.077), floor)
      if (!floor) {
        f.face([[x - 0.094, h - 0.038, 0.06], [x, h + 0.073, 0.06], [x + 0.094, h - 0.038, 0.06], [x, h - 0.149, 0.06]], recess)
      }
      if (i === count) continue
      const center = x + step / 2, half = step / 2 - 0.18
      if (!floor) {
        const door = mercer ? i === 5 : i > 0
        const low = door ? 0.27 : sill
        box(x + 0.18, bottom, -0.27, x + step - 0.18, low, 0.039, recess)
        if (!door) {
          for (const y of [0.2, 0.75, 0.975]) panel(f, x + 0.18, y, x + step - 0.18, y + 0.047, 0.052, iron)
          for (let j = 1; j <= 7; j++) {
            const p = x + 0.18 + 2 * half * j / 8
            panel(f, p - 0.018, 0.25, p + 0.018, 0.76, 0.051, iron)
          }
        }
      }
      bay(f, center, half, sill, h, floor, i, mercer)
      if ((floor === 1 && (!mercer || [1, 2, 3, 6].includes(i))) ||
        (floor === 3 && (mercer ? [2, 7].includes(i) : i === 1))) pediment(f, center, step / 2, top)
      if (floor === 4) for (const j of [-1, 1]) {
        const p = center + step * j / 4
        box(p - 0.091, top - 0.79, -0.045, p + 0.091, top - 0.24, 0.259, iron)
        box(p - 0.12, top - 0.43, -0.043, p + 0.12, top - 0.22, 0.424, highlight)
      }
    }
    const depth = floor === 4 ? 0.52 : 0.33
    box(-0.125, top - 0.39, -0.254, length + 0.11, top - 0.16, depth - 0.067, recess)
    box(-0.155, top - 0.16, -0.25, length + 0.15, top, depth, highlight)
    for (let j = 0; j < count * 6; j++) {
      const p = (j + 0.5) * length / (count * 6)
      panel(f, p - 0.062, top - 0.339, p + 0.062, top - 0.198, depth - 0.057, iron)
    }
  }
}

function escape({ face, box }, levels) {
  const left = 15.32, right = 23.1
  for (let i = 0; i < 4; i++) {
    const y = levels[i] + 0.062
    box(left, y - 0.122, -0.014, right, y, 1.08, recess)
    for (const offset of [0.42, 1.04]) box(left, y + offset, 1.036, right, y + offset + 0.033, 1.068, iron)
    for (let j = 0; j <= 38; j++) {
      const x = left + j * (right - left) / 38
      face([[x, y, 1.05], [x + 0.024, y, 1.05], [x + 0.024, y + 1.04, 1.05], [x, y + 1.04, 1.05]], iron)
    }
    for (const x of [left, right - 0.038]) {
      box(x, y + 1.036, 0.13, x + 0.038, y + 1.073, 1.06, iron)
      for (let j = 1; j < 5; j++) box(x, y, j / 5, x + 0.021, y + 1.04, j / 5 + 0.021, iron)
    }
    if (i === 3) break
    const rise = levels[i + 1] - levels[i]
    for (const z of [1.064, 1.738]) for (const h of [0, 0.84]) {
      face([[16, y + h, z], [21.2, y + h + rise, z], [21.2, y + h + rise + 0.057, z], [16, y + h + 0.057, z]], dark)
    }
    for (let j = 0; j <= 17; j++) {
      const x = 16 + 5.2 * j / 17, b = y + rise * j / 17
      box(x - 0.144, b, 1.056, x + 0.144, b + 0.043, 1.74, recess)
    }
  }
  // Shorter hanging platform above the paneled bays.
  const y = levels[0] - 1.85
  box(12.74, y - 0.12, 0.08, 20.82, y, 0.89, iron)
  for (const x of [13, 15.6, 18.1, 20.62]) box(x, y, 0.823, x + 0.048, y + 0.92, 0.874, iron)
  for (const h of [0.31, 0.61, 0.91]) box(12.97, y + h, 0.82, 20.69, y + h + 0.037, 0.88, highlight)
  for (const [a, b] of [[17, 19.53], [19.53, 17]]) {
    face([[a, y, 0.87], [b, y + 1.83, 0.87], [b + 0.12, y + 1.83, 0.87], [a + 0.12, y, 0.87]], highlight)
  }
}

export function draw(m, { ring, fit: { levels } }) {
  const [a, b, c, d] = ring
  const front = rowFrame(m, a, b, grade), side = rowFrame(m, d, a, grade)
  elevation(front, levels, false)
  elevation(side, levels, true)
  escape(side, levels)
  const roof = ring.map(([x, z]) => m.vertex(x * TILE / 4096, grade + 23.395, z * TILE / 4096, 0x797878, 1, 5))
  m.quad(...roof)
  for (const [p, q] of [[b, c], [c, d]]) {
    const f = rowFrame(m, p, q, grade)
    panel(f, 0, -0.46, f.length, 23.395, 0, 0x977365)
  }
  // Group the mixed higher returns behind the lower roof, not the adjoining stack.
  front.box(1.82, 23.35, -20.48, 4.13, 25.805, -11.68, 0x858487, 5)
  front.box(4.13, 23.35, -19.97, 6.71, 25.12, -9.32, 0x87837d, 5)
  front.box(6.09, 23.35, -7.98, 7.03, 26.79, -4.99, 0x82685d, 5)
}
