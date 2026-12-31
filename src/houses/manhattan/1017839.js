import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { turned } from '../../kit/profiles.js'
import { traceryBar } from '../../kit/rake.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { wallPlan } from '../../facades.js'

// 44 Union Square. The measured west elevation stops at the shop transom.
const brick = 0x8c5149, shade = 0x623936, trim = 0xefe6d2, stone = 0xd9cebb
const joint = 0x948778, iron = 0x282931, grade = -0.68
const centers = [2.3, 5.17, 8.72, 12.09, 15.45, 19.01, 22]

// The three bays behind the portico read darker even between the shafts.
function masonry(f, l, y, r, h) {
  if (l < 7.14) panel(f, l, y, Math.min(7.14, r), h, 0, brick, brickFace)
  if (r > 7.14 && l < 17.02)
    panel(f, Math.max(l, 7.14), y, Math.min(17.02, r), h, 0, brick, brickFace, 0.79)
  if (r > 17.02) panel(f, Math.max(l, 17.02), y, r, h, 0, brick, brickFace)
}

// Five pointed lights over the dark paired leaves, not another six-row sash.
function centerOpening(f, l, y, r, h) {
  const rail = h - 1.09, pitch = (r - l) / 5
  panel(f, l, y, r, rail, -0.2, 0x282633, 9.375)
  panel(f, l, rail, r, h, -0.2, 0x434459, 9.375)
  sashFrame(f, l, y, r, h, { stiles: [0.075, -0.2, -0.085, iron] })
  const x = (l + r) / 2
  f.box(x - 0.047, y, -0.2, x + 0.047, rail, -0.1, iron)
  f.box(l, rail - 0.095, -0.2, r, rail + 0.075, -0.067, iron)
  panel(f, l, h - 0.58, r, h - 0.53, -0.12, iron)
  for (let i = 0; i < 5; i++) {
    const a = l + pitch * i
    if (i) panel(f, a - 0.026, rail, a + 0.026, h - 0.33, -0.14, iron)
    for (const dx of [0, pitch])
      traceryBar(f, [a + dx, h - 0.33], [a + pitch / 2, h - 0.09], 0.052, -0.14, iron)
  }
  for (const a of [l - 0.22, r]) f.box(a, y, -0.05, a + 0.22, h, 0.12, trim)
  f.box(l - 0.28, h, -0.04, r + 0.28, h + 0.21, 0.2, stone)
}

function lights(f, y, h, upper) {
  let prev = 0
  for (const [i, x] of centers.entries()) {
    const entry = !upper && i === 3, w = entry ? 0.79 : upper ? 0.667 : 0.686
    const l = x - w, r = x + w
    masonry(f, prev, y, l, h)
    prev = r
    rectReveal(f, l, y, r, h, { to: -0.2, color: shade, light: [1, 0.83, 0.61, 0.75] })
    if (entry) {
      centerOpening(f, l, y, r, h)
      continue
    }
    dividedLight(f, l, y, r, h, -0.2, upper ? 0x495169 : 0x384255, {
      trim: 0x30333e, edges: false, bars: [
        { columns: 4, z: -0.16, half: 0.023 },
        { rows: 6, z: -0.147, half: j => j === 3 ? 0.056 : 0.022 },
      ],
    })
    sashFrame(f, l, y, r, h, { stiles: [0.076, -0.12, iron], rails: [0.095, -0.105, iron], at: [y, h - 0.095] })
    // Splayed stone keys with a wider foot on the lower rank.
    const a = upper ? 0.105 : 0.15, b = upper ? 0.147 : 0.205
    const corners = [[x - a, h], [x + a, h], [x + b, h + 0.39], [x - b, h + 0.39]]
    const front = corners.map(p => [...p, 0.12])
    f.face(front, stone)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      f.face([front[j], front[k], [...corners[k], 0], [...corners[j], 0]], stone, 0, j === 2 ? 1 : 0.72)
    }
    if (upper) f.box(l - 0.09, y - 0.125, -0.055, r + 0.09, y, 0.154, trim)
  }
  masonry(f, prev, y, f.length, h)
}

function portico(f) {
  const { length: w, box } = f
  for (const [b, h] of [[4.49, 5.72], [8.5, 10.19], [12.82, 14.94]]) masonry(f, 0, b, w, h)
  lights(f, 5.72, 8.5, false)
  lights(f, 10.19, 12.82, true)
  for (const x of [0, w - 0.88]) {
    for (let i = 0; i < 20; i++) box(x, 4.76 + 0.44 * i, -0.032, x + 0.88, 5.17 + 0.44 * i, 0.1, stone)
  }
  for (const [y, h, z, c] of [[4.4, 4.58, 0.26, joint], [4.58, 4.81, 0.38, trim], [5.54, 5.72, 0.19, stone],
    [13.43, 13.66, 0.54, trim], [13.66, 14.54, 0.4, stone], [14.54, 14.65, 0.54, joint],
    [14.65, 14.84, 0.66, trim], [14.84, 15.03, 0.74, stone]]) box(-0.04, y, -0.06, w + 0.04, h, z, c)
  for (let i = 0; i <= 24; i++) {
    const x = 0.25 + (w - 0.5) * i / 24
    box(x - 0.16, 13.64, 0.393, x + 0.16, 14.54, 0.477, trim)
    for (const dx of [-0.084, 0.084]) panel(f, x + dx - 0.017, 13.72, x + dx + 0.017, 14.51, 0.482, joint)
  }
  for (const [i, x] of [7.14, 10.19, 14.03, 17.02].entries()) {
    box(x - 0.57, 4.76, -0.018, x + 0.57, 5.7, 0.53, stone)
    panel(f, x - 0.41, 4.91, x + 0.41, 5.51, 0.55, trim)
    // The inner two supports are round up to their square abaci.
    box(x - 0.58, 5.65, -0.02, x + 0.58, 5.82, 0.75, trim)
    box(x - 0.54, 13.28, -0.02, x + 0.54, 13.43, 0.74, trim)
    if (i === 0 || i === 3) {
      box(x - 0.52, 5.82, -0.02, x + 0.52, 6.04, 0.57, stone)
      box(x - 0.49, 6.04, -0.02, x + 0.49, 6.16, 0.53, trim)
      box(x - 0.45, 6.16, -0.02, x + 0.45, 13.06, 0.46, trim)
      box(x - 0.48, 13.06, -0.02, x + 0.48, 13.28, 0.6, stone)
    } else {
      turned(f, x, 0.25, { segments: 20, color: trim, profile: [
        [5.82, 0.5], [5.91, 0.543], [6.01, 0.497], [6.09, 0.503], [6.16, 0.465],
        [13.06, 0.398], [13.09, 0.433], [13.16, 0.409], [13.25, 0.487], [13.28, 0.487],
      ] })
    }
  }
}

function crest(f) {
  const { box, face, length: w } = f, x = 12.09
  box(0, 14.99, -0.36, w, 15.54, 0.28, stone)
  // Read inwards from either corner: two pierced lengths separated
  // by a full brick panel, with a half panel at either end.
  for (const [l, r] of [[0, 7.21], [17.07, w]]) {
    box(l, 15.54, -0.28, r, 15.7, 0.3, trim)
    box(l, 16.42, -0.31, r, 16.58, 0.34, trim)
    const at = d => l === 0 ? l + d : r - d * (r - l) / 7.21
    const span = (a, b) => [Math.min(at(a), at(b)), Math.max(at(a), at(b))]
    for (const [a, b] of [[0, 0.84], [1.34, 1.6], [3.04, 3.3], [4.24, 4.5], [5.94, 6.2], [6.7, 7.21]]) {
      const [start, end] = span(a, b)
      box(start, 15.7, -0.26, end, 16.42, 0.27, stone)
    }
    for (const [a, b] of [[0.84, 1.34], [3.3, 4.24], [6.2, 6.7]]) {
      const [start, end] = span(a, b)
      box(start, 15.7, -0.21, end, 16.42, 0.15, brick)
    }
    for (const a of [1.6, 4.5]) {
      const [start, end] = span(a, a + 1.44)
      bars(f, { x: start, first: 0.5, count: 6, span: end - start }, [
        [0.052, 15.7, 16.42, -0.08, 0.147, stone], [0.093, 15.86, 16.13, -0.118, 0.19, trim],
      ])
    }
  }
  face([[6.17, 14.97, 0.49], [18.01, 14.97, 0.49], [x, 17.99, 0.49]], stone)
  for (const s of [-1, 1]) {
    const edge = (p, t, z) => [x + s * 5.92 * p, 18.14 - 3.13 * p + t, z]
    for (const [lo, hi, z, c] of [[-0.42, -0.29, 0.59, joint], [-0.29, -0.1, 0.73, trim], [-0.1, 0, 0.79, joint]])
      face([edge(0, lo, z), edge(1, lo, z), edge(1, hi, z), edge(0, hi, z)], c)
    face([edge(0, 0, 0.79), edge(1, 0, 0.79), edge(1, 0, -1.1), edge(0, 0, -1.1)], joint)
    for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12, a = x + s * (0.78 + 1.22 * u), y = 16.39 - 0.25 * Math.sin(Math.PI * u)
      box(a - 0.053, y, 0.475, a + 0.053, y + 0.117, 0.57, joint)
    }
  }
  // Concentric stone mouldings and a small inset; no lettering.
  const p = (i, r, z) => [x + Math.cos(i * Math.PI / 16) * r, 16.24 + Math.sin(i * Math.PI / 16) * r, z]
  for (let i = 0; i < 32; i++) {
    for (const [a, b, z, c] of [[0.58, 0.76, 0.613, trim], [0.49, 0.58, 0.627, joint]])
      face([p(i, a, z), p(i + 1, a, z), p(i + 1, b, z), p(i, b, z)], c)
    face([p(i, 0.49, 0.601), p(i + 1, 0.49, 0.601), [x, 16.24, 0.601]], 0x576d7e)
  }
  panel(f, x - 0.19, 16.02, x + 0.19, 16.47, 0.607, 0xb8734e)
}

function mass(batch, ring, f, fit) {
  const { well, ridge, shoulder, hall, rear, ledge, high, end } = fit
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((z - a[1]) * u - (x - a[0]) * v) * unit])
  // Preserve fitted ground-floor bays in their original direction and pitch.
  for (const [i, corner] of ring.entries()) {
    const next = ring[(i + 1) % ring.length], dx = (corner[0] - next[0]) * unit, dz = (corner[1] - next[1]) * unit
    const len = Math.hypot(dx, dz), sun = (-dz * 0.86 - dx * 0.51) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const p = wallPlan(len, 19, 1, i === 0 || i === 5 ? 12 : 0, 6, 1929, undefined, 'retail')
    // Three party-wall edges were blind in the original packed tile.
    const code = i >= 1 && i <= 3 ? 1 + (4096 + Math.round(p.code * 65536) % 4096) / 65536 : p.code
    const vertex = ([x, z], y, t) => batch.vertex(x * unit, y, z * unit, 0xc17d5d,
      2 + light * (0.75 + 0.25 * (y + 2) / 21), code, t)
    const h = grade + (i ? well : 4.49)
    batch.quad(vertex(next, -2, p.left), vertex(corner, -2, p.left + p.bays),
      vertex(corner, h, p.left + p.bays), vertex(next, h, p.left))
  }
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) f.face(tris.slice(i, i + 3).map(j => [plan[j][0], well, plan[j][1]]), 0x8d8580, 5)
  // Continuous lower plate and separately sampled levels around the light well.
  const slab = (l, r, d, back, h) => f.box(l, well - 0.05, -back, r, h, -d, 0x8a7770)
  slab(0.04, 2.07, 0.1, 44.4, 15.13)
  slab(2.07, 7.95, 7.77, 17.8, 17.81)
  slab(16.03, 23.95, 7.77, 17.8, 17.68)
  slab(18.42, 23.99, 9.68, 17.77, shoulder)
  slab(2.07, 23.95, 17.8, 27.6, hall)
  slab(2.07, 15.85, 27.6, 42.4, rear)
  slab(15.85, 19.7, 27.6, 37.64, ledge)
  slab(19.7, 23.74, 27.6, 37.64, high)
  slab(8.06, 24.9, 38.01, 44.69, end)
  const section = [[0.32, 15.45], [3.2, ridge], [7.77, 16.82]]
  for (let i = 0; i < 2; i++) {
    const [d, h] = section[i], [e, k] = section[i + 1]
    const at = (x) => [[x, well - 0.03, -d], [x, h, -d], [x, k, -e], [x, well - 0.03, -e]]
    const l = at(2.07), r = at(23.97)
    f.face(l, shade)
    f.face(r, shade)
    f.face([l[1], r[1], r[2], l[2]], 0x777b7e, 5)
    if (i) f.face([l[2], r[2], r[3], l[3]], brick)
    else f.face([l[0], r[0], r[1], l[1]], brick)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  mass(batch, ring, f, fit)
  portico(f)
  crest(f)
}
