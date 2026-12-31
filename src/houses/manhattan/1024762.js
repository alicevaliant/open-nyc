import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'

const limestone = 0xd3c5b3, light = 0xe2d6c3, shade = 0xac9c8b, joint = 0xb9a999
const reveal = 0x786d60, sash = 0x514b46, glass = 0x34363f, bronze = 0x74502d, brass = 0xbe9455
const left = 3.54, lip = 16.65
const columns = [4.69, 8.97, 13.29, 17.6, 21.92, 26.14]
const tall = [11.19, 15.45, 19.81]
const attic = [6.93, 11.19, 15.45, 19.74, 24]
const entries = [[5.62, 7.84], [10.25, 12.19], [14.28, 16.67], [18.8, 21.05], [23.21, 25.32]]

function shell(f, ring) {
  const w = f.length
  const [[x, z], [a, b], , [p, q]] = ring
  const u = (a - x) * TILE / 4096 / w, v = (b - z) * TILE / 4096 / w
  const depth = (v * (p - x) - u * (q - z)) * TILE / 4096
  const offset = (u * (p - x) + v * (q - z)) * TILE / 4096
  const at = (x, y, d) => [x + offset * d / depth, y, -d]
  // Low left strip, main deck and taller stage volume. Do not extend
  // the dressed five-bay wall across the gap at its east end.
  function volume(l, r, d, end, height, front) {
    const side = (x) => [at(x, -0.68, d), at(x, -0.68, end), at(x, height, end), at(x, height, d)]
    f.face(side(l), shade, 0, 0.82)
    f.face(side(r), shade, 0, 0.73)
    f.face([at(l, height, d), at(r, height, d), at(r, height, end), at(l, height, end)], 0x776f69, 5)
    for (const t of [d, end]) {
      if (t === d && !front) continue
      f.face([at(l, -0.68, t), at(r, -0.68, t), at(r, height, t), at(l, height, t)], shade)
    }
  }
  volume(0, left, 2.2, depth, 12.98, true)
  volume(left, w, 0, 19.6, 16.29, false)
  volume(left, w, 19.6, depth, 20.71, true)
  const pairs = attic.flatMap(x => [[x - 1.1, x - 0.2], [x + 0.2, x + 1.1]])
  const lights = tall.map(x => [x - 1.12, x + 1.12])
  for (const [y, top, openings] of [[-0.68, 0, []], [0, 2.6, entries], [2.6, 4.03, []],
    [4.03, 8.54, lights], [8.54, 13.98, []], [13.98, 15.33, pairs], [15.33, 16.29, []]]) {
    let l = left
    for (const [r, end] of [...openings, [w, w]]) {
      panel(f, l, y, r, top, 0, limestone)
      for (let i = 1; i * 0.54 < top; i++) {
        const row = i * 0.54
        if (row < y + 0.02) continue
        panel(f, l, row - 0.015, r, row, 0.012, joint)
        for (let x = left + (i % 2 ? 0.68 : 1.36); x < r - 0.02; x += 1.36) {
          if (x > l) panel(f, x, Math.max(y, row - 0.54), x + 0.015, row - 0.015, 0.012, joint)
        }
      }
      l = end
    }
    for (const [a, b] of openings) {
      const base = y === 0, depth = base ? -0.53 : -0.3
      for (const x of [a, b]) f.face([[x, y, 0], [x, y, depth], [x, top, depth], [x, top, 0]], reveal)
      for (const h of [y, top]) f.face([[a, h, 0], [b, h, 0], [b, h, depth], [a, h, depth]], shade)
      if (base) {
        entrance(f, a, b, depth)
        continue
      }
      panel(f, a, y, b, top, depth, glass, 9.375)
      const n = y > 12 ? 1 : 3
      for (let i = 0; i <= n; i++) {
        const x = a + (b - a) * i / n
        f.box(x - 0.046, y, depth, x + 0.046, top, -0.2, sash)
        if (i < n) {
          const mid = x + (b - a) / (2 * n)
          panel(f, mid - 0.015, y, mid + 0.015, top, -0.24, sash)
        }
      }
      for (const h of [top - 0.12, top - (y > 12 ? 0.7 : 0.76)])
        panel(f, a, h, b, h + 0.085, -0.18, sash)
    }
  }
  for (const [l, r, y, h] of [[left, w, 16.28, lip], [8.75, 22.19, lip, 16.96], [13.05, 17.95, 16.96, 17.2]]) {
    f.box(l, y, -0.44, r, h - 0.11, 0.04, limestone)
    f.box(l, h - 0.11, -0.5, r, h, 0.11, shade)
  }
}

function entrance(f, l, r, z) {
  const inner = l > 8 && r < 23
  panel(f, l, 0, r, 2.6, z, inner ? bronze : sash)
  for (const x of [l, (r + l) / 2]) {
    const end = x + (r - l) / 2
    panel(f, x + 0.09, 0.29, end - 0.09, 2.21, z + 0.04, glass, inner ? 9.25 : 9.375)
    if (inner) {
      const grip = x === l ? end - 0.2 : x + 0.15
      f.box(grip, 0.86, z + 0.04, grip + 0.05, 1.34, z + 0.14, brass)
      panel(f, x + 0.08, 1.93, end - 0.08, 2.01, z + 0.08, bronze)
      panel(f, x + 0.04, 0.09, end - 0.04, 0.22, z + 0.06, brass)
      panel(f, x, 2.32, end, 2.58, z + 0.03, 0x413831)
    }
  }
  f.box(l, -0.19, z, r, 0.07, 0.08, shade)
}

// Sweep the existing elliptical mouldings in section. Their two radii scale
// together, unlike the constant offsets around the circular niche heads.
function pediment(f, x) {
  const profile = [[0, 0.13], [0.45, 0.13, shade], [0.45, 0.17, reveal],
    [0.7, 0.17, limestone], [0.7, 0.13, shade], [0.88, 0.13, shade],
    [0.88, 0.32, reveal], [1.1, 0.32, light], [1.1, 0, shade]]
  function at(i, [r, z]) {
    const angle = i * Math.PI / 20
    return [x + r * 1.43 * Math.cos(angle), 9.74 + r * 0.83 * Math.sin(angle), z]
  }
  for (let i = 0; i < 20; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      const side = [at(i, a), at(i, b), at(i + 1, b)]
      if (j > 1) side.push(at(i + 1, a))
      f.face(side, b[2])
    }
  }
  // Only the projecting rim extends past the flat lintel at the spring.
  for (const side of [-1, 1]) {
    const edge = x + side * 1.43 * 1.1
    for (const [radius, back, front] of [[1.51, 0, 0.31], [1.43 * 0.88, 0.31, 0.32]]) {
      const start = x + side * radius
      f.face([[start, 9.74, back], [edge, 9.74, back], [edge, 9.74, front], [start, 9.74, front]], shade)
    }
  }
}

// Seven channels in each shaft, cut behind the face between base and capital.
function shaft(f, x) {
  let l = x - 0.394, z = 0
  function strip(r, d, color) {
    f.face([[l, 5.1, z], [r, 5.1, d], [r, 11, d], [l, 11, z]], color)
    l = r
    z = d
  }
  strip(l, 0.32, shade)
  for (let i = -3; i <= 3; i++) {
    const a = x + i * 0.108
    strip(a - 0.029, 0.32, limestone)
    strip(a - 0.012, 0.29, reveal)
    strip(a + 0.012, 0.29, shade)
    strip(a + 0.029, 0.32, joint)
  }
  strip(x + 0.394, 0.32, limestone)
  strip(x + 0.394, 0, shade)
}

function rosette(f, x, y, z, r) {
  for (let i = 0; i < 8; i++) {
    const point = (a, d) => [x + r * d * Math.cos(a * Math.PI / 4), y + r * d * Math.sin(a * Math.PI / 4), z]
    f.face([point(i, 0.15), point(i - 0.45, 0.55), point(i, 1), point(i + 0.45, 0.55)], i % 2 ? light : shade)
  }
}

function carving(f) {
  for (const x of [6.79, 24.12]) {
    panel(f, x - 0.46, 6.23, x + 0.46, 8.2, 0.044, shade)
    archHead(f, { x, spring: 8.2, radius: 0.46, segments: 24 }, ring => {
      ring.fan(0.044, shade)
      ring.band(0, 0.044, 0, 0.15, reveal)
      ring.band(0, 0.15, 0.15, 0.15, light)
      ring.band(0.15, 0.15, 0.15, 0, shade)
    })
    for (const a of [x - 0.61, x + 0.46]) f.box(a, 6.22, 0, a + 0.15, 8.2, 0.15, light)
    f.box(x - 0.72, 6.09, 0, x + 0.72, 6.24, 0.33, limestone)
    f.face([[x - 0.6, 6.09, 0.27], [x, 5.75, 0.025], [x + 0.6, 6.09, 0.27]], shade)
  }
  for (const x of tall) {
    for (const a of [x - 1.38, x + 1.12]) {
      f.box(a, 4.12, 0, a + 0.26, 9.1, 0.19, light)
      panel(f, a + 0.08, 4.15, a + 0.15, 9, 0.205, shade)
    }
    f.box(x - 1.45, 8.54, 0, x + 1.45, 9.64, 0.23, limestone)
    f.box(x - 1.51, 9.58, 0, x + 1.51, 9.74, 0.31, light)
    for (let i = -4; i <= 4; i++) rosette(f, x + 0.3 * i, 9.32, 0.26, 0.14)
    pediment(f, x)
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.24
      f.face([[x + 0.35 * Math.sin(a), 9.74, 0.24], [x + Math.sin(a), 9.74 + 0.56 * Math.cos(a), 0.24],
        [x + Math.sin(a + 0.095), 9.74 + 0.56 * Math.cos(a + 0.095), 0.24]], reveal)
    }
  }
  for (const x of columns) {
    shaft(f, x)
    for (const [y, h, w, z] of [[4.46, 4.68, 0.59, 0.52], [4.68, 5.1, 0.46, 0.41], [11, 11.98, 0.52, 0.52],
      [12.1, 12.94, 0.32, 0.34], [14, 15.72, 0.32, 0.38]]) {
      f.box(x - w, y, 0, x + w, h, z, limestone)
      f.box(x - w - 0.07, h - 0.11, 0, x + w + 0.07, h, z + 0.07, light)
    }
    for (const y of [5.3, 5.81, 6.32, 6.83, 7.34, 7.67, 14.27, 14.72, 15.26])
      rosette(f, x, y, 0.416, 0.39)
    rosette(f, x, 11.47, 0.56, 0.46)
    rosette(f, x, 12.49, 0.406, 0.31)
    if (x > 5) rosette(f, x - 0.83, 11.48, 0.34, 0.36)
    if (x < 26) rosette(f, x + 0.83, 11.48, 0.34, 0.36)
  }
  for (const [y, h, z] of [[3.8, 4.39, 0.2], [4.4, 4.5, 0.38], [11.01, 11.98, 0.15], [11.98, 12.12, 0.34],
    [12.88, 13.03, 0.33], [13.03, 13.45, 0.31], [13.45, 13.54, 0.62], [13.54, 14, 0.86], [15.82, 16.09, 0.44]])
    f.box(left, y, -0.08, f.length, h, z, limestone)
  for (let x = 4.4; x < 26.72; x += 0.28) {
    f.box(x, 13.22, 0.3, x + 0.16, 13.45, 0.53, shade)
    rosette(f, x, 13.76, 0.88, 0.19)
  }
}

function canopy(f) {
  const l = 8.66, r = 22.46
  // Approximate the rise in the returns with a ramp, retaining the level
  // leading lip. The soffit stays level and the lamps meet its lower edge.
  function band(a, b, end, [low, high], [frontLow, frontHigh], color, faces) {
    const section = (z, low, high) => [[a, low, z], [b, low, z], [b, high, z], [a, high, z]]
    const back = section(0, low, high), bend = section(3.48, frontLow, frontHigh)
    const front = section(end, frontLow, frontHigh)
    f.face(front, color)
    for (const [from, to] of [[back, bend], [bend, front]]) {
      for (const i of faces) {
        const j = (i + 1) % 4
        f.face([from[i], from[j], to[j], to[i]], color, 0, [0.56, 0.83, 1.06, 0.74][i])
      }
    }
  }
  // The cap and soffit already close the bronze fascia above and below.
  band(l, r, 3.55, [3.82, 4.12], [3.82, 4.39], bronze, [1, 3])
  band(l - 0.08, r + 0.08, 3.65, [4.12, 4.3], [4.39, 4.57], brass, [0, 1, 2, 3])
  f.box(l, 3.765, 0, r, 3.82, 3.59, brass)
  for (const x of [9.04, 21.89]) {
    const rod = (dx, dy) => [[x + dx, 7.6 + dy, 0.28], [x + dx, 4.51 + dy, 3.33]]
    const edges = [rod(-0.028, -0.041), rod(0.028, -0.041), rod(0.028, 0.041), rod(-0.028, 0.041)]
    for (let i = 0; i < 4; i++) {
      const [a, b] = edges[(i + 1) % 4]
      f.face([...edges[i], b, a], bronze)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = l + i * (r - l) / 5
    panel(f, x + 0.12, 3.88, x + 2.64, 4.32, 3.57, 0x714039)
    for (const t of [x + 0.12, x + 2.64])
      f.face([[t - 0.13, 4.1, 3.59], [t, 3.9, 3.59], [t + 0.13, 4.1, 3.59], [t, 4.3, 3.59]], 0x62907f)
    if (i % 2 === 0) {
      const rim = (j, r) => [x + 1.38 + 1.04 * r * Math.cos(j * Math.PI / 12), 4.1 + 0.18 * r * Math.sin(j * Math.PI / 12), 3.59]
      for (let j = 0; j < 24; j++) f.face([rim(j, 1), rim(j + 1, 1), rim(j + 1, 0.83), rim(j, 0.83)], brass)
    }
    for (let j = 0; j < 7; j++) {
      const t = x + 0.19 + j * 0.39
      f.box(t, 3.77, 3.54, t + 0.075, 3.85, 3.6, 0xffdd8e, 9)
    }
    for (const a of [x + 0.25, x + 2.51])
      for (const z of [0.47, 1.25, 2.03, 2.81]) f.box(a, 3.73, z, a + 0.115, 3.78, z + 0.115, 0xffe4ab, 9)
  }
}

function casesAndLamps(f) {
  for (const x of [8.75, 13.04, 17.73, 22.45]) {
    f.box(x - 0.59, 1.48, 0, x + 0.59, 3.58, 0.17, brass)
    panel(f, x - 0.52, 1.56, x + 0.52, 3.5, 0.19, 0x534243)
  }
  for (const x of [6.5, 24.34]) {
    f.box(x - 0.17, 3.14, 0, x + 0.17, 3.59, 0.24, 0xffd48b, 9)
    for (const y of [3.05, 3.59]) f.box(x - 0.2, y, 0, x + 0.2, y + 0.09, 0.28, bronze)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec.ring)
  carving(f)
  batch.overhang(() => canopy(f))
  casesAndLamps(f)
}
