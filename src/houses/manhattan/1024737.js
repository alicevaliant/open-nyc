import { archHead } from '../../kit/arches.js'
import { rakeBands } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const masonry = 0xd1bfab, limestone = 0xeadcc5, shadow = 0x958374, bronze = 0x594943
const roof = 0x726c66, slate = 0x76aaa1, glass = 0x425361, iron = 0x363338
const centers = [2.72, 6.5, 10.38, 14.2, 18.02, 21.81, 25.61, 29.41, 33.2, 36.98, 40.53, 44.17]
const bayWidth = outer => outer ? 1.56 : 1.3

// The roof is two cross-bars with unequal light wells between them. In the
// sections below d increases into the lot and y is height over the sidewalk.
function shell({ face, length: w }) {
  // At the back the survey frame has x = -0.758 ... 46.452 and d = 29.357 ... 29.975.
  function point(x, d, y) {
    const t = d / 29.357, r = x / w
    return [x - t * (0.758 - 0.166 * r), y, -d - Math.min(1, d / 3) * r * 0.618]
  }
  function section(l, r, knots, base) {
    for (let i = 1; i < knots.length; i++) {
      const [d, y] = knots[i - 1], [e, h] = knots[i]
      if (d === 0 && e === 0) continue // streetWall supplies the perforated elevation
      const a = point(l, d, y), b = point(r, d, y), c = point(r, e, h), f = point(l, e, h)
      face([a, b, c, f], d === e ? masonry : y === h ? roof : slate, 0, d === e ? 0.96 : 1)
      if (d === e) continue
      for (const x of [l, r]) {
        face([point(x, d, base), point(x, e, base), point(x, e, h), point(x, d, y)], masonry, 0, 0.82)
      }
    }
  }
  section(0, w, [[0, -0.65], [0, 6.85], [29.357, 6.85], [29.357, -0.65]], -0.65)
  section(0, w, [[0, 6.85], [0, 36.5], [0.75, 36.5], [0.75, 42.1],
    [1.25, 42.1], [1.25, 47.1], [3, 47.1], [3, 53.35], [3.58, 53.35],
    [5.95, 60.65], [7.7, 60.65], [9.95, 53.35], [10.65, 53.35], [10.65, 6.85]], 6.85)
  section(0, w, [[15, 6.85], [15, 53.35], [16, 53.35], [16.85, 56.8], [20.8, 56.8],
    [22, 53.3], [22.4, 53.3], [22.4, 47.1], [23.35, 47.1], [23.35, 41.3],
    [24.2, 41.3], [24.2, 35.6], [25.05, 35.6], [25.05, 29.9], [25.95, 29.9],
    [25.95, 23.9], [26.85, 23.9], [26.85, 6.85]], 6.85)
  section(12, 30.65, [[10.5, 6.85], [10.5, 60.8], [15.1, 60.8], [15.1, 6.85]], 6.85)
  section(16.35, 30.5, [[1.5, 46.9], [1.5, 56.7], [3.18, 56.7], [5, 62.65],
    [19.15, 62.65], [22.1, 53.3], [22.1, 46.9]], 46.9)
}

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  const l = x - w / 2, r = x + w / 2
  face([[l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z]], color, kind)
}

function windowBay(f, x, y, z, outer = false) {
  const width = bayWidth(outer)
  const back = z === 0 ? -0.24 : z + 0.045
  if (z === 0) {
    rectReveal(f, x - width / 2, y - 0.84, x + width / 2, y + 0.88, {
      to: back, color: shadow, light: [1, 0.8, 0.55, 0.93],
    })
  } else {
    panel(f, x, y - 0.95, width + 0.24, 1.94, z + 0.025, limestone)
  }
  panel(f, x, y - 0.88, width, 1.76, back, iron)
  panel(f, x, y - 0.8, width - 0.14, 1.56, back + 0.02, glass, 9.375)
  panel(f, x, y - 0.035, width, 0.065, back + 0.04, bronze)
  panel(f, x, y - 1.31, width - 0.4, 0.35, z + 0.015, shadow)
  f.box(x - width / 2 - 0.08, y - 0.95, z, x + width / 2 + 0.08, y - 0.84, z + 0.18, limestone)
}

function arch(f, x) {
  const y = 3.88, back = -0.54
  panel(f, x, 0, 3, y, back, iron)
  for (const dx of [-0.95, 0, 0.95]) {
    panel(f, x + dx, 0.28, 0.84, 3.46, back + 0.02, glass, 9.375)
    panel(f, x + dx, 2.76, 0.89, 0.12, back + 0.045, bronze)
  }
  f.face([[x - 1.5, 0, 0], [x + 1.5, 0, 0], [x + 1.5, 0, back], [x - 1.5, 0, back]], shadow)
  for (const s of [-1, 1]) {
    const edge = x + s * 1.5
    f.face([[edge, 0, 0], [edge, 0, back], [edge, y, back], [edge, y, 0]], shadow, 0, 0.81)
  }
  archHead(f, { x, spring: y, radius: 1.5, segments: 16 }, section => {
    section.fan(back + 0.02, glass, 9.375)
    section.band(0, back, 0, 0.27, shadow)
    section.band(0, 0.27, 0.27, 0.27, limestone)
    section.band(0.27, 0.27, 0.27, 0, masonry)
    section.spandrel(5.91, masonry)
  })
  const spoke = i => [x + Math.cos(i * Math.PI / 16) * 1.5, y + Math.sin(i * Math.PI / 16) * 1.5, back + 0.06]
  for (let i = 1; i < 16; i += 2) f.face([[x, y, back + 0.06], spoke(i), spoke(i + 0.2)], iron)
  f.box(x - 1.52, y - 0.1, back - 0.01, x + 1.52, y, back + 0.15, bronze)
  f.box(x - 0.21, 5.23, 0.12, x + 0.21, 5.83, 0.38, masonry)
  f.box(x - 0.28, 5.62, 0.2, x + 0.28, 5.77, 0.43, limestone)
}

// Build the street wall between openings, rather than laying glass over a solid
// face. The next roof terrace and its receding windows retain their own shell.
function streetWall(f) {
  const wall = (l, y, r, h) => panel(f, (l + r) / 2, y, r - l, h - y, 0, masonry)
  wall(0, -0.65, f.length, 0)
  // Neighbouring arches share a single pier. The last two spacings are
  // narrower, so independent bases and imposts would overlap here.
  function pier(l, r) {
    f.box(l, -0.05, -0.01, r, 3.88, 0.27, limestone)
    f.box(l - 0.055, 0, 0.05, r + 0.055, 0.42, 0.34, shadow)
    f.box(l - 0.055, 3.72, 0.05, r + 0.055, 3.88, 0.35, limestone)
  }
  let left = 0
  for (const x of centers) {
    wall(left, 0, x - 1.5, 5.91)
    pier(left === 0 ? x - 1.77 : left, x - 1.5)
    arch(f, x)
    left = x + 1.5
  }
  pier(left, left + 0.27)
  wall(left, 0, f.length, 5.91)
  let bottom = 5.91
  for (const y of [7.72, 10.84, 13.93, 17, 20.04, 23.12, 26.15, 29.18, 32.28, 35.16]) {
    wall(0, bottom, f.length, y - 0.84)
    left = 0
    for (const [i, x] of centers.entries()) {
      const outer = i < 2 || i > 9, half = bayWidth(outer) / 2
      wall(left, y - 0.84, x - half, y + 0.88)
      windowBay(f, x, y, 0, outer)
      left = x + half
    }
    wall(left, y - 0.84, f.length, y + 0.88)
    bottom = y + 0.88
  }
  wall(0, bottom, f.length, 36.5)
}

function rail(f, l, r, y, z) {
  f.box(l, y - 0.19, z - 0.57, r, y, z + 0.1, limestone)
  f.box(l, y + 0.63, z - 0.13, r, y + 0.77, z + 0.08, limestone)
  for (let x = l + 0.13; x < r; x += 0.36) panel(f, x, y, 0.144, 0.65, z, limestone)
}

function front(f) {
  const { box, face, length: w } = f
  for (const x of [0.83, 8.45, 38.73, w - 0.97]) {
    box(x - 0.59, 6.9, -0.04, x + 0.59, 36.32, 0.11, 0xdccab4)
    for (let i = 0; i < 64; i++) panel(f, x, 9.5 + i * 0.415, 1.18, 0.04, 0.127, shadow)
  }
  for (const y of [5.91, 6.65, 9.08, 9.38, 33.78, 36.34]) {
    box(0, y - 0.08, -0.02, w, y + 0.08, 0.35, limestone)
  }
  box(0, 9.39, -0.01, w, 9.63, 0.53, shadow)
  box(0, 9.61, 0, w, 9.7, 0.59, limestone)
  for (let i = 0; i < centers.length; i++) {
    const x = centers[i]
    // Shallow broken pediment above the first full row.
    box(x - 0.97, 11.89, 0, x + 0.97, 12.05, 0.31, limestone)
    face([[x - 1, 12.04, 0.29], [x, 12.45, 0.29], [x + 1, 12.04, 0.29]], shadow)
    for (const s of [-1, 1]) {
      rakeBands(f, [x, 12.45], [x + s, 12.04], [[0, 0.11, 0.36, limestone]], { back: 0 })
      face([[x, 12.45, 0.29], [x + s, 12.04, 0.29], [x + s, 12.04, 0.36], [x, 12.45, 0.36]], shadow)
      face([[x + s, 12.04, 0], [x + s, 12.04, 0.36], [x + s, 12.15, 0.36], [x + s, 12.15, 0]], masonry)
    }
    if (i === 11) continue
    const mid = (x + centers[i + 1]) / 2
    for (const y of [7.72, 35.1]) {
      const z = 0.17
      panel(f, mid, y - 0.94, 1.67, 1.88, z, limestone)
      rectReveal(f, mid - 0.835, y - 0.94, mid + 0.835, y + 0.94, { to: z, color: shadow })
      if (y > 30 && !(i % 2)) {
        face([[mid, y - 0.4, 0.2], [mid + 0.6, y, 0.2], [mid, y + 0.4, 0.2], [mid - 0.6, y, 0.2]], shadow)
      } else {
        const radius = y > 30 ? 0.57 : 0.79
        roundel(f, { x: mid, y, segments: 12, scaleX: 0.57 / radius }, section => {
          section.band(radius, z, radius - 0.1, 0.28, shadow)
          section.disc(radius - 0.1, 0.28, masonry)
        })
      }
    }
  }
}

function upper(f) {
  const { box, face, length: w } = f
  rail(f, 9.26, 38, 36.5, 0.26)
  rail(f, 0, w, 42.13, -0.48)
  for (const [l, r] of [[0, 9.26], [38, w]]) {
    box(l, 36.48, -1.1, r, 42.1, -0.03, masonry)
    rail(f, l, r, 47.1, -0.94)
  }
  for (let i = 0; i < 12; i++) {
    const x = centers[i], outer = i < 2 || i > 9, center = i >= 4 && i <= 7
    const z = outer ? -0.03 : -0.75 - 0.155 * x / w
    for (const y of [38.12, 40.92]) windowBay(f, x, y, z, outer)
    for (const y of [43.73, 46.1]) windowBay(f, x, y, -1.25 - 0.258 * x / w, outer)
    if (i > 1 && i < 9) {
      const a = (x + centers[i + 1]) / 2
      box(a - 0.22, 36.55, -0.4, a + 0.22, 38.3, 0.37, shadow)
      box(a - 0.43, 38.02, -0.28, a + 0.43, 38.4, 0.48, limestone)
    }
    if (center) {
      // Raised central block with four hooded dormers in front of the copper roof.
      box(x - 1.72, 47, -2.12, x + 1.72, 56.7, -1.22, masonry)
      for (const y of [48.6, 51.45, 54.55]) windowBay(f, x, y, -1.22)
      for (const s of [-1, 1]) {
        const a = x + s * 1.51
        box(a - 0.16, 47.04, -1.25, a + 0.16, 55.74, -0.85, limestone)
      }
      box(x - 1.8, 52.95, -1.25, x + 1.8, 53.25, -0.65, limestone)
      face([[x - 1.8, 56.1, -0.74], [x, 57.5, -0.74], [x + 1.8, 56.1, -0.74]], shadow)
      face([[x - 1.47, 56.1, -0.72], [x, 57.16, -0.72], [x + 1.47, 56.1, -0.72]], limestone)
    } else {
      for (const y of [48.65, 51.5]) windowBay(f, x, y, -3 - 0.618 * x / w, outer)
      if (i === 3 || i === 8) continue
      for (const y of [53.93, 57.55]) {
        const a = -3.08 - 0.618 * x / w - (y - 53.93) * 0.29
        box(x - 0.83, y - 0.75, a - 1.4, x + 0.83, y + 0.68, a, slate)
        panel(f, x, y - 0.61, 1.1, 1.2, a + 0.03, glass, 9.375)
        box(x - 0.93, y + 0.61, a - 0.5, x + 0.93, y + 0.79, a + 0.18, bronze)
      }
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f)
  streetWall(f)
  front(f)
  upper(f)
}
