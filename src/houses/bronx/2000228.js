import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'

const brick = 0xd1a479,
  fired = 0xb3815a,
  sand = 0xe2ba89,
  red = 0xa43e4a,
  claret = 0x742a37,
  rose = 0xc36563,
  iron = 0x201e24,
  enamel = 0x383037,
  gold = 0xcf9f58

// Local x along the front, +z out into the court, y above the pavement.
function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function returns({ face }, path, back, front, color) {
  let a = path.at(-1)
  for (const b of path) {
    face([[...a, back], [...b, back], [...b, front], [...a, front]], color, 0, 0.62)
    a = b
  }
}

// Triangles and convex quads: projecting keystones, pediments and carved panels.
function relief(f, path, z, color, back = 0) {
  returns(f, path, back, z, color)
  f.face(path.map((p) => [...p, z]), color)
}

// A circular segment, not a scaled half-ellipse. Match the divisions of
// two concentric arcs to turn the mortar joints through their common angle.
function segment(x, spring, half, rise, n = 16, offset = 0) {
  const radius = (half * half + rise * rise) / (2 * rise)
  const angle = 2 * Math.atan(rise / half)
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (2 * i / n - 1) * angle
    return [x + (radius + offset) * Math.sin(t), spring + rise - radius + (radius + offset) * Math.cos(t)]
  })
}

function archBand({ face }, inner, outer, back, z, stone) {
  for (const i of [0, inner.length - 1]) {
    const p = inner[i], q = outer[i]
    face([[...p, back], [...q, back], [...q, z], [...p, z]], stone[0], 0, 0.76)
  }
  for (let i = 1; i < inner.length; i++) {
    const a = inner[i - 1], b = inner[i], c = outer[i], d = outer[i - 1]
    const color = stone[(i - 1) % stone.length]
    face([[...a, z], [...b, z], [...c, z], [...d, z]], color)
    for (const [p, q] of [[a, b], [c, d]]) {
      face([[...p, back], [...q, back], [...q, z], [...p, z]], color, 0, p === a ? 0.54 : 1.04)
    }
  }
}

function bay(x, width, sill, head, z, rise = 0) {
  const l = x - width / 2, r = x + width / 2
  const top = rise ? segment(x, head, width / 2, rise) : [[l, head], [r, head]]
  return { x, l, r, sill, head, z, top, hole: [[l, sill], ...top, [r, sill]] }
}

const door = bay(1.09, 1.36, 2.42, 5.375, -0.61)
const parlor = bay(3.71, 2.1, 3.07, 5.31, -0.255, 0.27)
const cellar = [3.08, 4.3].map((x) => bay(x, 0.92, 0.22, 1.88, -0.24))
const middle = [1.08, 2.67, 4.26].map((x) => bay(x, 0.95, 6.68, 8.62, -0.215))
const upper = [1.095, 2.665, 4.235].map((x, i) => bay(x, 0.94, 9.98, 11.8, -0.215, i === 1 ? 0.47 : 0))

function masonry(f, height) {
  const openings = [door, parlor, ...cellar, ...middle, ...upper]
  const outline = [[0, -0.6], [f.length, -0.6], [f.length, height], [0, height]]
  const pts = [...outline]
  const starts = openings.map(({ hole, z }) => {
    returns(f, hole, z, 0, fired)
    const start = pts.length
    pts.push(...hole)
    return start
  })
  const tri = earcut(pts.flat(), starts)
  for (let i = 0; i < tri.length; i += 3) {
    f.face(tri.slice(i, i + 3).map((k) => [...pts[k], 0]), brick)
  }

  // Clip the fine running bond to the same contours, including the fanlights.
  const loops = [outline, ...openings.map(({ hole }) => hole)]
  for (let i = 1; i < 171; i++) {
    const y = 0.079 * i, cuts = []
    for (const loop of loops) {
      let [u, v] = loop.at(-1)
      for (const [x, h] of loop) {
        if ((v > y) !== (h > y)) cuts.push(u + (x - u) * (y - v) / (h - v))
        u = x
        v = h
      }
    }
    cuts.sort((a, b) => a - b)
    for (let j = 1; j < cuts.length; j += 2) {
      const l = cuts[j - 1], r = cuts[j]
      panel(f, l, y - 0.005, r, y + 0.005, 0.008, i % 4 ? 0xe1ba90 : 0xb88f69)
      for (let x = (i * 0.327) % 1.09; x < r - 0.065; x += 1.09) {
        if (openings.some((b) => y < b.sill && b.sill < y + 0.074 && x > b.l && x < b.r)) continue
        if (x > l + 0.065) panel(f, x, y + 0.005, x + 0.009, y + 0.074, 0.008, 0xe5bf98)
      }
    }
  }
}

// Offset the two leaves of each double-hung sash. Keep a dark frame inside
// the reveal even when the upper leaf is mostly hidden by a pale blind.
function sash(f, { l, r, sill, head, z }, high, low, lit = false, blind = false) {
  const y = (head + sill) / 2
  panel(f, l, sill, r, head, z, iron)
  const blindTop = head - (blind ? 0.291 : 0.08)
  panel(f, l + 0.07, y, r - 0.07, blindTop, z + 0.02, high, lit ? 9.25 : 9.375)
  if (blind) {
    panel(f, l + 0.07, blindTop, r - 0.07, head - 0.08, z + 0.02, 0x465261, 9.375)
    panel(f, l + 0.08, blindTop - 0.032, r - 0.08, blindTop, z + 0.027, 0x8b9dae)
  }
  panel(f, l + 0.07, sill + 0.06, r - 0.07, y, z + 0.057, low, 9.375)
  for (const u of [l, r - 0.065]) f.box(u, sill, z, u + 0.065, head, z + 0.116, iron)
  for (const h of [sill, y - 0.032, head - 0.068]) {
    f.box(l + 0.06, h, z, r - 0.06, h + 0.068, z + 0.095, iron)
    panel(f, l + 0.07, h + 0.048, r - 0.07, h + 0.06, z + 0.1, 0x564d4b)
  }
}

function grille(f, l, r, y, h, n) {
  const { box } = f
  bars(f, { x: l, count: n + 1, span: r - l, divisions: n }, [
    [0.012, y, h, -0.066, -0.037, iron],
  ])
  for (const v of [y + 0.045, (y + h) / 2, h - 0.106]) {
    box(l - 0.02, v, -0.04, r + 0.02, v + 0.035, -0.015, enamel)
  }
}

// The fans are tucked *behind* the brick arches. Radial flutes stand proud
// of the painted tympanum but do not run through the head of the sash.
function fan(f, { x, l, r, head, z, top }) {
  const center = [x, head]
  const inset = ([a, b], k) => [x + (a - x) * k, head + (b - head) * k]
  for (let i = 1; i < top.length; i++) {
    const a = top[i - 1], b = top[i]
    f.face([[...center, z], [...a, z], [...b, z]], claret)
    const p = inset(a, 0.82), q = inset(b, 0.82)
    f.face([p, q, b, a].map((v) => [...v, z + 0.034]), iron)
    if (i % 2) relief(f, [inset(a, 0.12), inset(a, 0.76), inset(b, 0.76)], z + 0.065, rose, z)
  }
  f.box(l, head - 0.018, z, r, head + 0.032, z + 0.11, red)
  f.box(x - 0.076, head - 0.079, z + 0.095, x + 0.076, head + 0.091, z + 0.147, red)
}

// The polychrome flat arches have widening bricks and a long rusticated key.
function jackArch(f, x, y, half, rise, shoulders) {
  const foot = (i) => x + (i / 6) * half
  const head = (i) => x + (i / 6) * (half + rise * 0.46)
  for (let i = -6; i < 6; i++) {
    const q = [[foot(i), y], [foot(i + 1) - 0.009, y],
      [head(i + 1) - 0.009, y + rise], [head(i), y + rise]]
    f.face(q.map((p) => [...p, 0.025]), [sand, brick, 0xd9ac74][(i + 6) % 3])
  }
  if (shoulders) {
    for (const j of [-6, 6]) {
      relief(f, [[foot(j), y], [head(j), y], [head(j), y + rise]], 0.085, red)
    }
    f.box(head(-6), y + rise, 0, head(6), y + rise + 0.069, 0.119, fired)
  }
  const hw = half * 0.15
  relief(f, [[x - hw, y - 0.014], [x + hw, y - 0.014],
    [x + hw * 1.37, y + rise + 0.085], [x - hw * 1.37, y + rise + 0.085]], 0.15, red)
  for (let i = 0; i < 3; i++) {
    const h = y + i * rise / 3
    const top = h + rise / 3, p = [x + (i % 2 ? -0.032 : 0.036), h + 0.07, 0.176]
    const q = [[x - hw, h, 0.15], [x + hw, h, 0.15], [x + hw, top, 0.15], [x - hw, top, 0.15]]
    for (let j = 0; j < 4; j++) f.face([q[j], q[(j + 1) % 4], p], [claret, red, 0xb95156, red][j])
  }
}

function upperTrim(f) {
  const { box, length: w } = f
  for (const [i, b] of middle.entries()) {
    sash(f, b, 0xc6d4d9, 0x84919d, i === 1, true)
    if (i !== 1) jackArch(f, b.x, b.head, 0.475, 0.407, false)
  }
  for (const [i, b] of upper.entries()) {
    sash(f, b, i === 1 ? 0x536476 : 0xd1dadd, i === 1 ? 0x4c5364 : 0x828c97, i === 0, i !== 1)
    box(b.l - 0.075, b.sill - 0.119, -0.017, b.r + 0.075, b.sill, 0.139, red)
    if (i === 1) {
      fan(f, b)
      const hood = (r) => segment(b.x, b.head, r, r)
      archBand(f, b.top, hood(0.671), 0, 0.072, [sand, 0xdbb17d, brick])
      archBand(f, hood(0.671), hood(0.751), 0, 0.15, [fired])
    } else box(b.l - 0.1, b.head, 0, b.r + 0.1, b.head + 0.217, 0.088, red)
  }
  corniceBands(f, 0.008, w - 0.001, 6.414, [
    [6.471, -0.008, 0.06, fired],
    [6.534, -0.008, 0.115, 0x764838],
    [6.68, -0.008, 0.144, red],
  ])
  box(0.008, 9.857, -0.008, w - 0.001, 9.975, 0.06, 0xac5755)
  for (const tier of [middle, upper]) {
    const h = tier[0].head
    for (let i = 0; i <= 3; i++) {
      box(i ? tier[i - 1].r : 0.004, h - 0.145, 0, i < 3 ? tier[i].l : w, h - 0.017, 0.054, red)
    }
    // Short pendant moulding just inside the shared right pier.
    box(w - 0.092, tier[0].sill + 0.102, 0, w, h - 0.171, 0.078, fired)
    for (let i = 0; i < 3; i++) {
      const u = h - 0.39 + 0.071 * i
      box(w - 0.119, u, 0.064, w, u + 0.035, 0.117, sand)
    }
  }
  const x = middle[1].x
  box(x - 0.542, 8.62, 0, x + 0.542, 8.807, 0.071, red)
  box(x - 0.655, 8.807, 0, x + 0.655, 8.89, 0.176, claret)
  relief(f, [[x - 0.651, 8.89], [x + 0.651, 8.89], [x, 9.196]], 0.094, claret)
  relief(f, [[x - 0.292, 8.925], [x + 0.292, 8.925], [x, 9.048]], 0.106, rose, 0.094)
  for (const sign of [-1, 1]) {
    const e = x + sign * 0.647
    const rake = [[x, 9.131], [e, 8.892], [e, 8.959], [x, 9.199]]
    f.face(rake.map((p) => [...p, 0.173]), red)
    for (let i = 1; i < rake.length; i++) {
      const a = rake[i - 1], b = rake[i]
      f.face([[...a, 0], [...b, 0], [...b, 0.173], [...a, 0.173]], red, 0, i === 1 ? 0.51 : 1.1)
    }
  }
}

function lowWindows(f) {
  const { box, length: w } = f
  for (const b of cellar) {
    sash(f, b, 0x505361, 0x545359)
    grille(f, b.l + 0.062, b.r - 0.062, b.sill, b.head, 6)
    box(b.l - 0.046, b.head, 0, b.r + 0.046, 2.042, 0.061, red)
    box(b.l - 0.056, 0.128, 0, b.r + 0.056, b.sill, 0.085, fired)
  }
  box(2.27, 2.042, 0, w, 2.298, 0.095, red)
  box(2.27, 2.298, 0, w, 2.369, 0.138, claret)
  box(2.27, 2.923, 0, w, 3.067, 0.07, red)
  box(2.563, 2.915, 0, 4.854, 3.07, 0.164, 0xb04952)

  const { x, l, r, sill, head, z, top } = parlor
  for (const [left, right] of [[l, x - 0.04], [x + 0.04, r]]) {
    sash(f, { l: left, r: right, sill, head, z }, 0x4b555f, 0x556670)
    grille(f, left + 0.035, right - 0.035, sill, head, 8)
    box(left + 0.014, 3.958, -0.052, right - 0.014, 3.996, -0.017, iron)
    for (const c of [left + 0.23, right - 0.23]) {
      f.face([[c - 0.101, 4.094, -0.011], [c, 4.196, -0.011],
        [c + 0.101, 4.094, -0.011], [c, 3.992, -0.011]], enamel)
    }
  }
  box(x - 0.041, sill, z, x + 0.041, head, -0.008, iron)
  fan(f, parlor)
  const rim = (t) => segment(x, head, 1.05, 0.27, 16, t)
  archBand(f, top, rim(0.413), 0, 0.047, [sand, 0xd3a46e, 0xdeb67d, brick])
  archBand(f, rim(0.413), rim(0.492), 0, 0.131, [fired])
}

function entrance(f) {
  const { l, r, x, sill, head, z } = door
  const { box } = f
  jackArch(f, x, head, 0.68, 0.565, true)
  panel(f, l, sill, r, head, z, 0x281d20)
  panel(f, l + 0.078, 4.734, r - 0.078, 5.211, z + 0.016, 0xd6c393, 9.25)
  box(l + 0.185, sill, z, r - 0.185, 4.512, z + 0.072, 0x5e4036)
  for (const u of [x - 0.388, x + 0.064]) {
    for (const v of [2.61, 3.551]) {
      box(u, v, z + 0.06, u + 0.327, v + 0.792, z + 0.105, 0x382729)
      box(u + 0.027, v + 0.033, z + 0.09, u + 0.3, v + 0.763, z + 0.132, 0x735247)
    }
  }
  box(r - 0.266, 3.309, z + 0.064, r - 0.198, 3.465, z + 0.202, gold)
  // The outer iron frame is separate from both the leaf and the transom.
  for (const u of [l, l + 0.123, r - 0.162, r - 0.039]) {
    box(u, sill, -0.131, u + 0.039, 4.782, -0.046, iron)
  }
  for (const v of [4.462, 4.605, 4.76, 4.936, 5.108, 5.305]) {
    box(l, v, -0.11, r, v + 0.04, -0.036, iron)
  }
  for (let i = 1; i < 14; i++) {
    const u = l + (r - l) * i / 14
    box(u - 0.013, 4.489, -0.133, u + 0.013, head, -0.086, iron)
  }
  box(r - 0.148, 3.708, -0.108, r - 0.05, 4.01, 0.018, enamel)
  for (let i = 0; i < 4; i++) panel(f, r - 0.13, 3.76 + 0.057 * i, r - 0.079, 3.79 + 0.057 * i, 0.024, gold)
  const lamp = 2.078
  box(lamp - 0.046, 4.193, 0, lamp + 0.046, 4.517, 0.142, iron)
  box(lamp - 0.075, 4.312, 0.111, lamp + 0.075, 4.506, 0.253, 0xffdea8, 9)
  for (const u of [lamp - 0.084, lamp + 0.061]) box(u, 4.309, 0.1, u + 0.023, 4.509, 0.267, iron)
  for (const y of [4.266, 4.506]) box(lamp - 0.103, y, 0.091, lamp + 0.103, y + 0.046, 0.288, iron)
  for (const [i, number] of [...'419'].entries()) {
    lettering(f, number, 1.89 + i * 0.116, 4.002 - i * 0.135, 0.024, null, 0.131, 0x513629, 1, 0)
  }
}

// Inclined hand and shoe rails. Scrolls are narrow ribbons in the plane of
// each panel, open at the centers; avoid solid infill at street eye level.
function stairRail({ box, face }, x, landing, run, rise) {
  const deck = door.sill
  const at = (step) => landing + step * run
  const rail = (i, y, r) => [
    [x - r, y - r, at(i)], [x + r, y - r, at(i)],
    [x + r, y + r, at(i)], [x - r, y + r, at(i)],
  ]
  for (const [h, half] of [[0.203, 0.019], [0.889, 0.031]]) {
    const start = rail(0, deck + h, half), end = rail(12, rise + h, half)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([start[i], start[j], end[j], end[i]], i === 2 ? enamel : iron)
    }
    box(x - half, deck + h - half, 0.047, x + half, deck + h + half, landing, iron)
  }
  for (let i = -2; i <= 12; i++) {
    const z = i < 0 ? (i === -2 ? 0.055 : landing / 2) : at(i)
    const y = deck - Math.max(i, 0) * rise
    const post = i === 0 || i === 12
    const r = post ? 0.038 : 0.014
    box(x - r, y - 0.02, z - r, x + r, y + (post ? 0.962 : 0.88), z + r, iron)
    if (post) {
      for (const h of [0.08, 0.817, 0.944]) {
        box(x - 0.051, y + h, z - 0.051, x + 0.051, y + h + 0.042, z + 0.051, enamel)
      }
    }
    if (i === 12) break
    // Two opposed curls per interval, connected at the baluster.
    const dz = i < 0 ? landing / 2 : run
    const slope = i < 0 ? 0 : rise / run
    for (const sign of [-1, 1]) {
      let prev
      for (let j = 0; j <= 12; j++) {
        const u = j / 12, a = u * Math.PI * 2.25
        const point = (edge) => {
          const radius = (0.5 - 0.383 * u) * dz + edge
          const off = dz / 2 - sign * radius * Math.cos(a)
          return [x, y + 0.543 + sign * (0.156 + radius * Math.sin(a)) - off * slope, z + off]
        }
        const edge = [point(-0.011), point(0.011)]
        if (prev) face([prev[0], prev[1], edge[1], edge[0]], i < 1 ? gold : iron)
        prev = edge
      }
    }
  }
}

function stoop(f) {
  const { face } = f
  const l = 0.217, r = 2.294, rise = door.sill / 13, run = 0.27, landing = 0.594
  for (let i = 0; i <= 12; i++) {
    const z = landing + run * i, h = door.sill - rise * i
    const back = i ? z - run : 0
    const step = i % 2 ? 0x77574e : 0x795950
    face([[l, h, back], [r, h, back], [r, h, z], [l, h, z]], 0x9f8070)
    panel(f, l, h - rise, r, h, z, step)
    panel(f, l, h - 0.032, r, h, z + 0.005, 0xb49480)
    for (const x of [l, r]) {
      face([[x, -0.06, back], [x, -0.06, z], [x, h, z], [x, h, back]], 0x765347)
      const outside = x === l ? x - 0.009 : x + 0.009
      face([[outside, h - rise, back], [outside, h - rise, z], [outside, h, z], [outside, h, back]], red)
      const b = x === l ? l : r - 0.125
      panel(f, b, h - rise, b + 0.125, h, z + 0.009, claret)
    }
  }
  panel(f, l, -0.28, r, 0, landing + 12 * run, 0x765347)
  for (const x of [l + 0.074, r - 0.074]) stairRail(f, x, landing, run, rise)
}

// A run of pointed arches below alternating raised headers. Carry the
// soffit all the way back to the wall, not a painted black scallop.
function corbelTable(f, count, paint) {
  const { face, box, length: w } = f
  const pitch = (w - 0.011) / count
  for (let i = 0; i < count; i++) {
    const x = 0.011 + pitch * (i + 0.5)
    let prev
    for (let j = -4; j <= 4; j++) {
      const t = j / 4
      const a = x + t * pitch * 0.39
      const y = 12.992 + 0.265 * Math.sqrt(1 - Math.abs(t) ** 1.13)
      if (prev) {
        const [p, h] = prev
        face([[p, h, 0.162], [a, y, 0.162], [a, 13.498, 0.162], [p, 13.498, 0.162]], paint)
        face([[p, h, 0.162], [a, y, 0.162], [a, y - 0.056, 0], [p, h - 0.056, 0]], 0x45281d)
      }
      prev = [a, y]
    }
    // The back of each recess stays dark in the shadow of the hood.
    panel(f, x - pitch * 0.39, 12.962, x + pitch * 0.39, 13.289, 0.019, 0x765036)
  }
  for (let i = 0; i <= count; i++) {
    const x = 0.011 + i * pitch
    for (let k = 0; k < 3; k++) {
      const r = (0.081 + k * 0.015) * pitch, y = 12.735 + k * 0.086
      box(Math.max(0.011, x - r), y, 0, Math.min(w, x + r), y + 0.086, 0.08 + k * 0.04, k === 1 ? 0x60402d : paint)
    }
    box(Math.max(0.011, x - 0.11 * pitch), 12.993, 0, Math.min(w, x + 0.11 * pitch), 13.498, 0.162, paint)
  }
  corniceBands(f, 0.011, w, 13.498, [
    [13.568, 0, 0.17, 0x553926],
    [13.698, 0, 0.226, sand],
    [14.007, 0, 0.122, 0x654533],
  ])
  for (let j = 0; j < 3; j++) {
    const y = 13.698 + j * 0.103, b = (w - 0.011) / 48
    for (let i = j % 2; i < 48; i += 2) {
      box(i * b + 0.011, y, 0.112, (i + 1) * b + 0.011, y + 0.103, 0.197, j === 1 ? brick : sand)
    }
  }
  corniceBands(f, 0.011, w, 14.007, [
    [14.068, 0, 0.177, fired],
    [14.175, 0, 0.212, brick],
  ])
}

function roof(f, ring, { plane, crest }) {
  const { face, length: w } = f
  const [a, b, , e] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const dx = (e[0] - a[0]) * unit, dz = (e[1] - a[1]) * unit
  const depth = dx * v - dz * u, shift = dx * u + dz * v
  const height = (d) => plane[0] + plane[1] * d
  // a is the lateral offset from the skew party line, d measured inland.
  const at = (a, d, y) => [a + shift * d / depth, y, -d]
  const level = (d, y) => [at(0, d, y), at(w, d, y)]
  const span = ([l, r], [p, q], color, kind = 0) => face([l, r, q, p], color, kind)
  const foot = 0.385
  for (const s of [0, w]) {
    const edge = (d, y) => at(s, d, y)
    face([edge(0, -0.6), edge(depth, -0.6), edge(depth, height(depth)), edge(0, height(0))], fired)
    face([edge(0, height(0)), edge(foot, height(foot)), edge(foot, 14.175), edge(0, 14.175)], brick)
  }
  span(level(depth, -0.6), level(depth, height(depth)), 0xa57959)
  span(level(foot, height(foot)), level(depth, height(depth)), 0x837a72, 5)
  span(level(foot, height(foot)), level(foot, 14.175), fired)
  const front = [[0.011, 14.175, 0.212], [w, 14.175, 0.212]]
  const ridge = [at(0.257, 0.108, crest - 0.06), at(w - 0.257, 0.108, crest - 0.06)]
  const back = level(foot, 14.175)
  span(front, ridge, 0x967b70)
  span(ridge, back, 0x725b53)
  for (const i of [0, 1]) {
    const edge = [i * w, 14.175, 0]
    face([front[i], ridge[i], edge], 0x746458)
    face([edge, ridge[i], back[i]], 0x735c50)
  }
  f.box(ridge[0][0], crest - 0.095, -0.16, ridge[1][0], crest, -0.055, 0x574841)

  function block(l, r, start, end, y, h, color) {
    const base = [at(l, start, y), at(r, start, y), at(r, end, y), at(l, end, y)]
    const top = base.map(([x, , z]) => [x, h, z])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([base[i], base[j], top[j], top[i]], color, 0, [1, 0.86, 0.77, 0.65][i])
    }
    face(top, color, 0, 1.07)
  }
  for (const s of [0.017, w - 0.177]) {
    block(s, s + 0.16, foot, depth, height(depth) - 0.04, 13.282, fired)
    block(s - 0.016, s + 0.176, foot, depth, 13.282, 13.344, 0xb99678)
  }
  for (const [lo, hi, width, h] of [[1.21, 2.128, 0.355, 14.585], [9.125, 10.58, 0.493, 14.5]]) {
    block(0.026, width, lo, hi, height(hi) - 0.034, h - 0.146, 0x9e684e)
    block(0.008, width + 0.036, lo - 0.034, hi + 0.034, h - 0.146, h, fired)
  }
  block(0.063, 0.298, 9.278, 9.736, 14.5, 15.12, 0x716057)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  masonry(f, 14.175)
  upperTrim(f)
  lowWindows(f)
  entrance(f)
  stoop(f)
  corbelTable(f, 12, brick)
  roof(f, ring, fit)
}
