import { rowFrame } from './row-frame.js'

const sandstone = 0xd0ad83, rustication = 0xc6a276, joint = 0x927052
const light = 0xedd2a7, shade = 0x87654c, deep = 0x553e35
const glass = 0x3e4b49, sash = 0x504137

function panel({ face }, l, y, r, top, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

function pediment(f, x, y, r, rise, z) {
  f.box(x - r, y - 0.14, -0.05, x + r, y, z, light)
  const peak = [x, y + rise, z]
  for (const sign of [-1, 1]) {
    const a = [x + sign * r, y, z], b = [a[0], y, -0.06]
    f.face([a, b, [x, y + rise, -0.06], peak], sandstone)
    f.face([a, peak, [x, y, z]], shade)
    f.face([a, peak, [x, y + rise - 0.13, z + 0.048], [a[0], y - 0.13, z + 0.048]], light)
  }
  f.face([[x - r * 0.53, y + 0.04, z + 0.01], [x + r * 0.53, y + 0.04, z + 0.01],
    [x, y + rise * 0.61, z + 0.01]], sandstone)
}

function archedBay(f, x, door) {
  const r = door ? 1.18 : 0.93, base = door ? 0.3 : 1.83, spring = 4.42
  const point = (i, size, z) => {
    const angle = i * Math.PI / 12
    return [x + size * Math.cos(angle), spring + size * Math.sin(angle), z]
  }
  const color = door ? 0x4b5643 : glass
  panel(f, x - r, base, x + r, spring, -0.152, color, door ? 0 : 9.375)
  for (let i = 0; i < 12; i++) {
    const a = point(i, r, 0.112), b = point(i + 1, r, 0.112)
    const c = point(i, r, -0.152), d = point(i + 1, r, -0.152)
    f.face([[x, spring, -0.152], c, d], glass, 9.375)
    f.face([a, b, d, c], shade)
    const outer = (j) => point(j, r + 0.38, 0.112)
    f.face([a, b, outer(i + 1), outer(i)], i % 2 ? sandstone : rustication)
    const head = (p) => [p[0], 6.13, 0.018]
    const edge = (p) => [p[0], p[1], 0.018]
    const l = outer(i), h = outer(i + 1)
    f.face([l, h, edge(h), edge(l)], shade)
    f.face([edge(l), edge(h), head(h), head(l)], sandstone)
  }
  for (const a of [x - r - 0.38, x + r]) f.box(a, base, -0.17, a + 0.38, spring, 0.108, rustication)
  f.box(x - 0.215, spring + r - 0.11, 0.02, x + 0.215, spring + r + 0.43, 0.212, light)
  panel(f, x - r, spring - 0.087, x + r, spring, -0.093, sash)
  if (door) {
    for (const a of [x - 0.61, x + 0.61]) {
      for (const y of [0.76, 2.34]) {
        panel(f, a - 0.423, y, a + 0.423, y + 1.24, -0.129, 0x303833)
        panel(f, a - 0.34, y + 0.08, a + 0.34, y + 1.16, -0.106, 0x62715b)
      }
    }
    f.box(x - 0.037, base, -0.16, x + 0.037, spring, -0.06, sash)
    return
  }
  f.box(x - r - 0.38, 0.71, -0.17, x + r + 0.38, base, 0.063, sandstone)
  f.box(x - r - 0.41, 1.63, -0.01, x + r + 0.41, base, 0.241, light)
  panel(f, x - r, 3.29, x + r, 3.39, -0.1, sash)
  panel(f, x - 0.032, base, x + 0.032, spring, -0.087, sash)
}

function upper(f, x, base, center, front) {
  const r = front ? 0.715 : 0.744, top = base + (base > 12 ? 2.94 : 3.01)
  panel(f, x - r, base, x + r, top, -0.124, glass, 9.375)
  for (const a of [x - r - 0.24, x + r]) f.box(a, base - 0.04, -0.145, a + 0.24, top + 0.17, 0.19, center ? light : sandstone)
  panel(f, x - 0.041, base, x + 0.041, top, -0.059, sash)
  panel(f, x - r, base + 1.07, x + r, base + 1.154, -0.047, sash)
  f.box(x - 1.07, base - 0.09, -0.149, x + 1.07, base + 0.056, 0.237, light)
  f.box(x - 1.075, top, -0.16, x + 1.075, top + 0.24, 0.226, joint)
  pediment(f, x, top + 0.32, center ? 1.16 : 1.31, 0.51, 0.39)
  if (front) {
    for (let j = -2; j <= 2; j++) {
      const a = x + 0.26 * j
      f.box(a - 0.044, base - 0.61, 0.136, a + 0.044, base, 0.201, light)
    }
    panel(f, x - 0.7, base - 0.61, x + 0.7, base, 0.089, deep)
  }
}

function elevation(f, bays, front) {
  const { length: w, box } = f
  let last = 0
  // The wall behind the glazing is continuous; stone facing stops at each reveal.
  for (let i = 0; i <= bays.length; i++) {
    const door = front && i === 1, x = bays[i], delta = door ? 1.56 : 1.31
    const right = x === undefined ? w : x - delta
    box(last, 0.7, -0.19, right, 6.13, 0.026, rustication)
    for (let j = 0; j < 12; j++) {
      const y = 0.7 + j * 0.45
      panel(f, last, y, right, y + 0.12, 0.053, joint)
      panel(f, last, y + 0.12, right, y + 0.177, 0.054, light)
    }
    if (x === undefined) break
    archedBay(f, x, door)
    last = x + delta
  }
  for (const [base, sill, head] of [[6.73, 7.96, 13.17], [13.17, 14.02, 18.84]]) {
    box(0, base, -0.197, w, sill - 0.073, 0.053, sandstone)
    const stop = sill + (base > 10 ? 2.94 : 3.01)
    box(0, stop, -0.197, w, head, 0.043, sandstone)
    last = 0
    for (const x of bays) {
      const half = front ? 0.715 : 0.744
      box(last, sill - 0.08, -0.191, x - half, stop, 0.039, sandstone)
      last = x + half
      upper(f, x, sill, front && x === bays[1], front)
    }
    box(last, sill - 0.08, -0.191, w, stop, 0.039, sandstone)
    if (front) {
      for (const x of [5.24, 9.28]) {
        box(x - 0.25, sill - 0.16, 0.031, x + 0.25, head, 0.436, sandstone)
        box(x - 0.36, sill - 0.18, 0, x + 0.36, sill + 0.08, 0.539, light)
        box(x - 0.36, head - 0.39, 0, x + 0.36, head - 0.227, 0.539, light)
      }
    }
    for (const a of front ? [0, w - 1.15] : [0, 5.57, 19.87, w - 1.15]) {
      for (let j = 0; j < 13; j++) {
        const y = base + j * (head - base) / 13
        box(a, y, 0.04, a + 1.14 - (j % 2) * 0.25, y + (head - base) / 13 - 0.06, 0.174, rustication)
      }
    }
  }
  for (const [y, h, d, color] of [
    [-1.4, 0.71, 0.162, shade], [0.67, 0.84, 0.221, light], [6.11, 6.48, 0.214, joint],
    [6.46, 6.8, 0.444, sandstone], [6.74, 6.88, 0.523, light], [12.61, 12.91, 0.23, joint],
    [12.88, 13.14, 0.349, sandstone], [13.1, 13.22, 0.42, light], [18.8, 19.5, 0.252, joint],
    [19.46, 19.76, 0.548, sandstone], [19.74, 19.92, 0.694, light],
  ]) {
    if (front && y < 1) {
      box(0, y, -0.2, 5.7, h, d, color)
      box(8.82, y, -0.2, w, h, d, color)
    } else box(0, y, -0.2, w, h, d, color)
  }
  for (let a = 0.12; a < w - 0.22; a += 0.57) {
    box(a, 18.9, 0.15, a + 0.227, 19.49, 0.447, rustication)
    box(a, 19.18, 0.362, a + 0.227, 19.49, 0.606, light)
  }
}

function balustrade(f, a, b) {
  const n = Math.round((b - a) / 0.345)
  f.box(a, -1.4, 0.253, b, 0.35, 0.638, shade)
  f.box(a, 1, 0.253, b, 1.115, 0.638, deep)
  for (let j = 0; j < n; j++) {
    const x = a + (j + 0.5) * (b - a) / n
    f.box(x - 0.068, 0.34, 0.374, x + 0.068, 1.01, 0.524, deep)
    panel(f, x - 0.115, 0.48, x + 0.115, 0.77, 0.54, shade)
  }
}

function portico(f) {
  const { box } = f
  box(5.42, -1.4, -0.2, 9.1, 0.31, 1.47, shade)
  box(5.42, -1.4, 1.46, 9.1, 0.119, 1.73, sandstone)
  for (const a of [4.95, 8.85]) {
    box(a, -1.4, 0, a + 0.78, 1.14, 1.356, joint)
    for (let j = 0; j < 9; j++) {
      const y = 1.14 + j * 0.522
      box(a + 0.062, y, 0.638, a + 0.718, y + 0.529, j % 2 ? 1.233 : 1.317, j % 2 ? joint : sandstone)
    }
    box(a - 0.08, 5.81, 0.445, a + 0.86, 6.03, 1.45, light)
  }
  box(4.75, 6, 0, 9.83, 6.65, 1.436, joint)
  for (let j = 0; j < 11; j++) {
    const x = 4.87 + j * 0.467
    box(x, 6.31, 1.4, x + 0.197, 6.65, 1.597, sandstone)
  }
  pediment(f, 7.29, 6.81, 2.97, 1.02, 1.605)
}

function dormer(f, x, circular) {
  const { box, face } = f, r = circular ? 1.74 : 1.38
  box(x - r, 19.88, -1.86, x + r, 23.95, 0.056, rustication)
  for (const a of [x - r, x + r - 0.255]) box(a, 19.92, 0, a + 0.255, 23.53, 0.251, light)
  if (circular) {
    const point = (j, size, z) => {
      const a = j * Math.PI / 12
      return [x + size * Math.cos(a), 21.9 + size * Math.sin(a), z]
    }
    for (let j = 0; j < 24; j++) {
      const a = point(j, 0.848, 0.09), b = point(j + 1, 0.848, 0.09)
      const c = point(j + 1, 0.848, 0.236), d = point(j, 0.848, 0.236)
      face([[x, 21.9, 0.09], a, b], 0x283333, 9.375)
      face([a, b, c, d], shade)
      face([c, d, point(j, 1.033, 0.236), point(j + 1, 1.033, 0.236)], light)
    }
    box(x - 0.127, 24.3, -0.36, x + 0.127, 24.64, 0.287, sandstone)
  } else {
    panel(f, x - 0.67, 20.18, x + 0.67, 22.85, 0.077, glass, 9.375)
    panel(f, x - 0.053, 20.18, x + 0.053, 22.85, 0.117, light)
    panel(f, x - 0.67, 21.41, x + 0.67, 21.51, 0.12, light)
  }
  box(x - r - 0.081, 23.33, -1.77, x + r + 0.081, 23.77, 0.358, joint)
  pediment(f, x, 23.82, r + 0.3, circular ? 0.641 : 0.43, 0.485)
}

// Ornament follows the changing slope of each slate plane rather than a vertical billboard.
function diamonds(f, centers, start, finish) {
  const pt = (x, y) => [x, y, -start - (finish - start) * (y - 19.92) / 4.18 + 0.061]
  for (const x of centers) {
    for (const j of [-1, 0, 1]) {
      const r = j ? 0.5 : 0.899, a = x + j * 1.355
      const p = (k, s) => pt(a + Math.cos(k * Math.PI / 2) * r * s, 21.89 + Math.sin(k * Math.PI / 2) * 1.19 * r * s)
      for (let i = 0; i < 4; i++) f.face([p(i, 1), p(i + 1, 1), p(i + 1, 0.8), p(i, 0.8)], 0x8f4434)
    }
  }
}

function roof(f, side) {
  const lower = [[0.595, 0.34], [14.44, 0.34], [14.34, 25.56], [0.49, 25.56]]
  const upper = [[1.99, 1.52], [13.32, 1.52], [13.22, 24.4], [1.89, 24.4]]
  const lo = lower.map(([x, d]) => [x, 19.92, -d])
  const hi = upper.map(([x, d]) => [x, 24.1, -d])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([lo[i], lo[j], hi[j], hi[i]], 0xa27a5f, 5)
    const cap = (k) => [hi[k][0], 24.23, hi[k][2]]
    f.face([hi[i], hi[j], cap(j), cap(i)], light)
  }
  f.face(hi, 0x796e61, 5)
  diamonds(f, [3.64, 11.21], 0.34, 1.52)
  diamonds(side, [8.93, 13.19, 17.45], 0.596, 1.996)
  dormer(f, 7.26, true)
  dormer(side, 3.47, false)
  dormer(side, 22.57, false)
}

export function draw(batch, { ring }) {
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % 4], -0.73))
  const [f, , , side] = walls
  for (const [i, wall] of walls.entries()) {
    const { length: w, box } = wall
    const street = i === 0 || i === 3
    box(0, -1.4, -0.41, w, 19.91, street ? -0.183 : 0, street ? shade : joint)
    if (!street) box(0, 19.58, -0.23, w, 19.92, 0.049, sandstone)
  }
  f.face([[0, 19.915, 0], [f.length, 19.915, 0], [14.8742, 19.915, -25.9205], [-0.1094, 19.915, -25.9205]], sandstone)
  elevation(f, [2.69, 7.26, 11.85], true)
  elevation(side, [3.37, 8.81, 13.35, 17.98, 22.7], false)
  balustrade(side, 0.06, 25.92)
  balustrade(f, 0, 4.86)
  balustrade(f, 9.72, 14.94)
  portico(f)
  roof(f, side)
}
