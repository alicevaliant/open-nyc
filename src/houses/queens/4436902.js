import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'

const mortar = 0x585454, dress = 0xb5aa99, highlight = 0xcebfaa, shade = 0x897e71
const glass = 0x283744, dark = 0x22252b, slate = 0x55565c
const rock = [0x817873, 0x85796e, 0x716e6c, 0x736d65, 0x89735d, 0x706661, 0x887972, 0x6a6966]

// A ridge along the long axis and a second ridge across it. Each equation
// includes the small skew of the measured peak relative to the map grid.
function roofs({ face }, { nave, transept, rear }) {
  function shell(plan, heights, color, ridgeHalf = false) {
    const top = plan.map(([x, d], i) => [x, heights[i], -d])
    const tris = earcut(plan.flat())
    for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map((j) => top[j]), color, 5)
    top.forEach(([x, , z], i) => {
      // Opposite roof pitches meet here; no vertical wall under the ridge.
      if (ridgeHalf && i === top.length - 1) return
      const j = (i + 1) % top.length, [u, , v] = top[j]
      face([[x, -0.72, z], [u, -0.72, v], top[j], top[i]], rock[1], 0, i % 2 ? 0.86 : 1)
    })
  }
  function ridge([a, skew, height, pitch], lo, hi, half, across) {
    const point = (s, offset) => across ? [s, a + skew * s + offset] : [a + skew * s + offset, s]
    const h = height - pitch * half
    for (const side of [-half, half]) {
      shell([point(lo, 0), point(lo, side), point(hi, side), point(hi, 0)], [height, h, h, height], slate, true)
    }
  }
  ridge(nave, 0.37, 36.14, 4.06, false)
  ridge(transept, -2.44, 14.02, 3.5, true)
  // Low side aisles and the markedly different rear ledges.
  shell([[0, 0.28], [1.52, 0.28], [1.68, 21.73], [0.155, 21.73]], [5.02, 5.66, 5.66, 5.02], slate)
  shell([[9.4, 0.28], [10.556, 0.28], [10.944, 21.345], [9.58, 21.345]], [5.65, 5.11, 5.11, 5.65], slate)
  const annex = [[1.75, 28.46], [-5.433, 28.409], [-5.278, 31.669], [-6.598, 32.988],
    [-6.52, 34.618], [-4.812, 36.171], [1.75, 36.15]]
  shell(annex, annex.map(() => rear[0]), slate)
  shell([[9.55, 28.4], [14.049, 28.486], [17.93, 28.176], [17.93, 36.093], [9.55, 36.13]],
    Array(5).fill(rear[1]), slate)
}

function cross({ box }, x, y, z, h) {
  const r = 0.062 * h
  box(x - r, y, z - r, x + r, y + h, z + r, shade)
  box(x - h * 0.29, y + h * 0.58, z - r, x + h * 0.29, y + h * 0.71, z + r, dress)
  for (const dx of [-0.278, 0.278]) {
    box(x + dx * h - r, y + h * 0.55, z - r, x + dx * h + r, y + h * 0.74, z + r, highlight)
  }
  box(x - 1.35 * r, y + 0.85 * h, z - r, x + 1.35 * r, y + 0.95 * h, z + r, dress)
}

function pinnacle(f, cx, seed) {
  const { face } = f
  const at = (i, y, r) => {
    const a = (i - 0.5) * Math.PI / 4
    return [cx + r * Math.sin(a), y, 0.34 + r * Math.cos(a)]
  }
  function course(y, h, r, s, color) {
    for (let i = 0; i < 8; i++) {
      face([at(i, y, r), at(i + 1, y, r), at(i + 1, h, s), at(i, h, s)], color, 0, 0.91 + 0.12 * Math.cos(i))
    }
  }
  course(-0.65, 0.39, 1.085, 1.085, shade)
  course(0.39, 0.53, 1.085, 1.01, highlight)
  // Buttress courses under two narrow belts and a wider stone cornice.
  for (const [b, t, r] of [[0.53, 3.14, 1.01], [3.28, 4.6, 0.98], [4.74, 13.1, 0.915]]) {
    course(b, t, r - 0.024, r - 0.024, mortar)
    for (let y = b, j = 0; y < t - 0.02; j++) {
      const h = Math.min(t, y + [0.216, 0.275, 0.19, 0.25][j % 4])
      for (let i = 0; i < 8; i++) {
        const n = (j * 29 + i * 5 + i * j + seed) % 37
        const a = at(i, y, r), q = at(i + 1, y, r)
        const p = (u, v) => [a[0] + u * (q[0] - a[0]), v, a[2] + u * (q[2] - a[2])]
        const split = i === 0 || (n % 3 === 0 && (i === 1 || i === 7)) ? 0.32 + (n % 5) * 0.08 : 1
        for (const [l, right] of [[0, split], [split, 1]]) {
          if (l === right) continue
          face([p(l, y), p(right - 0.02, y), p(right - 0.02, h - 0.015), p(l, h - 0.015)], rock[(n + (l ? 3 : 0)) % 8])
        }
      }
      y = h
    }
    course(t, t + 0.065, r + 0.058, r + 0.058, highlight)
    course(t + 0.065, t + 0.14, r + 0.058, r - 0.031, dress)
  }
  course(13.24, 13.64, 0.905, 0.9, dress)
  course(13.64, 13.84, 0.9, 0.68, shade)
  course(13.84, 15.65, 0.665, 0.665, dress)
  // Blind pointed niches with narrow arrises around the light upper stage.
  for (let i = 0; i < 8; i++) {
    const a = at(i, 0, 0.674), q = at(i + 1, 0, 0.674)
    const p = (u, y) => [a[0] + u * (q[0] - a[0]), y, a[2] + u * (q[2] - a[2])]
    face([p(0.18, 13.96), p(0.82, 13.96), p(0.82, 15.24), p(0.18, 15.24)], shade)
    face([p(0.18, 15.24), p(0.82, 15.24), p(0.5, 15.51)], shade)
    face([at(i, 15.79, 0.72), at(i + 1, 15.79, 0.72), at(i + 0.5, 16.24, 0.65)], highlight)
  }
  course(15.65, 15.78, 0.75, 0.75, highlight)
  course(15.78, 16.06, 0.68, 0.61, dress)
  for (let j = 0; j < 5; j++) {
    const y = 16.06 + 0.365 * j, r = 0.5 - 0.088 * j
    course(y, y + 0.061, r + 0.036, r, shade)
    course(y + 0.061, y + 0.365, r, r - 0.088, dress)
  }
  cross(f, cx, 17.88, 0.34, 0.57)
}

// Two mirrored sweeps meet at a point. Give the reveals independent depths
// so the mouldings read in profile and not just head-on.
function lancet(f, cx, sill, spring, width, rise, z, color, rings, steps = 12, lining = shade) {
  const { face, box } = f
  const arc = (i, side, r, h, depth) => {
    const a = i * Math.PI / (3 * steps)
    return [cx + side * r * (2 * Math.cos(a) - 1), spring + h * Math.sin(a) / Math.sin(Math.PI / 3), depth]
  }
  face([[cx - width, sill, z], [cx + width, sill, z], [cx + width, spring, z], [cx - width, spring, z]], color, 9.375)
  for (const side of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      face([[cx, spring, z], arc(i, side, width, rise, z), arc(i + 1, side, width, rise, z)], color, 9.375)
    }
    let r = width, h = rise, depth = z
    for (const [step, next, tint] of rings) {
      const x = cx + side * r, u = x + side * step
      box(Math.min(x, u), sill, Math.min(depth, next) - 0.05, Math.max(x, u), spring, next, tint)
      for (let i = 0; i < steps; i++) {
        const inner = (j, d) => arc(j, side, r, h, d)
        const outer = (j) => arc(j, side, r + step, h + step, next)
        face([inner(i, depth), inner(i + 1, depth), inner(i + 1, next), inner(i, next)], lining)
        face([inner(i, next), inner(i + 1, next), outer(i + 1), outer(i)], tint)
      }
      r += step
      h += step
      depth = next
    }
  }
}

function tracery(f, x, y, z, r, count, tint = dress) {
  const { face } = f
  // Small relief loops meet the centre at the roots of the lobes.
  function loop(cx, cy, angle, length, width, n) {
    const at = (i, t) => {
      const a = i * Math.PI * 2 / n, u = Math.cos(a) * (length - t), v = Math.sin(a) * (width - t)
      return [cx + u * Math.cos(angle) - v * Math.sin(angle), cy + u * Math.sin(angle) + v * Math.cos(angle), z]
    }
    for (let i = 0; i < n; i++) {
      face([at(i, 0), at(i + 1, 0), at(i + 1, r * 0.096), at(i, r * 0.096)], tint)
    }
  }
  for (const [radius, segments] of [[r, 24], [0.23 * r, 12]]) {
    roundel(f, { x, y, segments }, ({ band }) => band(radius, z, radius - r * 0.096, z, tint))
  }
  for (let i = 0; i < count; i++) {
    const a = Math.PI * (0.5 + 2 * i / count)
    loop(x + 0.56 * r * Math.cos(a), y + 0.56 * r * Math.sin(a), a, 0.39 * r, 0.225 * r, 10)
  }
}

// Cut a pair of cusps into each leaf. Stations give the inner and outer
// edges (axis, half-width) on one side; only the glass shows through.
function foil({ face }, x, y, angle, stations, z) {
  const u = Math.cos(angle), v = Math.sin(angle)
  for (const side of [-1, 1]) {
    const p = (a, b, d) => [x + u * a - v * b * side, y + v * a + u * b * side, d]
    let inner, outer, back, edge
    for (const [a, b, c, d] of stations) {
      const i = p(a, b, z), o = p(c, d, z), j = p(a, b, -0.221), e = p(c, d, -0.221)
      if (inner) {
        face([inner, i, o, outer], dress)
        face([inner, i, j, back], shade)
        face([outer, o, e, edge], shade)
      }
      inner = i
      outer = o
      back = j
      edge = e
    }
  }
}

function greatLight(f, x) {
  const y = 11.46
  roundel(f, { x, y, segments: 36 }, ({ band }) => {
    band(0.894, -0.221, 0.894, -0.013, shade)
    band(0.894, -0.013, 0.803, -0.013, dress)
    band(0.803, -0.013, 0.803, -0.221, shade)
  })
  roundel(f, { x, y, segments: 12 }, ({ band }) => {
    band(0.193, 0.043, 0.116, 0.043, dress)
    band(0.116, 0.043, 0.116, -0.221, shade)
  })
  const leaf = [
    [0.228, 0, 0.144, 0], [0.275, 0.078, 0.209, 0.119],
    [0.394, 0.135, 0.383, 0.214], [0.472, 0.12, 0.46, 0.231],
    [0.515, 0.067, 0.525, 0.229], [0.571, 0.119, 0.606, 0.208],
    [0.646, 0.104, 0.724, 0.143], [0.765, 0, 0.864, 0],
  ]
  for (let i = 0; i < 6; i++) foil(f, x, y, Math.PI * (0.5 + i / 3), leaf, 0.016)

  // The two smaller lights have a single opening apiece, with pointed
  // ends and rounder side lobes, rather than four loops around an eye.
  const quatrefoil = [
    [-0.362, 0, -0.501, 0], [-0.241, 0.119, -0.291, 0.215],
    [-0.166, 0.107, -0.192, 0.301], [-0.136, 0.068, -0.126, 0.342],
    [-0.088, 0.185, -0.085, 0.355], [0, 0.259, 0, 0.379],
    [0.086, 0.178, 0.115, 0.346], [0.135, 0.076, 0.164, 0.315],
    [0.195, 0.114, 0.246, 0.239], [0.349, 0, 0.467, 0],
  ]
  for (const s of [-1, 1]) foil(f, x + s * 0.95, 10.752, Math.PI / 2, quatrefoil, 0.029)

  // Mullions fork between the five heads; the outer branches return
  // to the arch and the central one carries the foot of the rose.
  const reveal = { back: -0.221, shade }
  traceryBar(f, [x, 10.37], [x, 10.62], 0.089, 0.006, dress, reveal)
  for (const s of [-1, 1]) {
    traceryBar(f, [x + s * 0.32, 10], [x + s * 0.62, 10.86], 0.092, 0.005, dress, reveal)
    traceryBar(f, [x + s * 0.96, 10], [x + s * 0.95, 10.29], 0.095, 0.005, dress, reveal)
    traceryBar(f, [x + s * 1.29, 10.37], [x + s * 1.47, 11.105], 0.093, 0.005, dress, reveal)
    traceryBar(f, [x + s * 0.95, 11.18], [x + s * 1.01, 11.79], 0.094, 0.005, dress, reveal)
  }
}

function front(f, x) {
  const { box, face } = f
  const panel = (a, b, c, d, z, color) => face([[a, b, z], [c, b, z], [c, d, z], [a, d, z]], color)
  const peak = 15.13
  box(x - 4.06, -0.72, -0.45, x + 4.06, 11.07, -0.34, mortar)
  face([[x - 4.06, 11.07, -0.34], [x + 4.06, 11.07, -0.34], [x, peak, -0.34]], mortar)
  // Vary stone lengths and keep mortar seams on the rake. The entrance
  // and main light replace the central area below the spring line.
  for (let b = 0, i = 0; b < peak - 0.035; i++) {
    const h = Math.min(peak, b + [0.192, 0.247, 0.29, 0.21][i % 4])
    const span = Math.min(4.06, peak - h)
    const gap = b < 5.5 ? 1.35 : b < 10 ? 1.7 : b < 12.58 ? 1.68 * (2 * Math.sqrt(1 - 0.75 * ((b - 10) / 2.58) ** 2) - 1) : 0
    for (const [l, r] of [[x - span, x - gap], [x + gap, x + span]]) {
      for (let a = l, j = 0; a < r - 0.035; j++) {
        const n = (i * 13 + j * 37 + i * j * 7) % 59
        const end = Math.min(r, a + 0.32 + (n % 9) * 0.051)
        panel(a, b, end - 0.017, h - 0.018, -0.025 + n % 4 * 0.005, rock[n % 8])
        a = end
      }
    }
    b = h
  }
  for (const s of [-1, 1]) {
    const u = x + s * 4.13
    rakeBands(f, [u, 11], [x, peak], [[0, 0.15, 0.07, dress, shade]], { back: -0.48 })
    const edge = x + 4.01 * s
    box(edge - 0.16, -0.6, -0.58, edge + 0.16, 11.33, 0.18, rock[2])
    box(edge - 0.19, 11.33, -0.61, edge + 0.19, 11.48, 0.19, dress)
    const aisle = x + 4.55 * s
    box(aisle - 0.54, -0.72, -0.37, aisle + 0.54, 5.36, 0.019, rock[3])
    box(aisle - 0.56, 5.36, -0.42, aisle + 0.56, 5.51, 0.135, shade)
    for (let j = 0; j < 22; j++) {
      const y = 0.03 + j * 0.24, a = aisle - 0.54, b = aisle + (j % 3 - 1) * 0.18
      panel(a, y, b - 0.016, y + 0.224, 0.031, rock[(j * 3) % 8])
      panel(b, y, a + 1.08, y + 0.224, 0.031, rock[(j * 7 + 1) % 8])
    }
    const pipe = x + s * 4.18
    box(pipe - 0.06, 0.23, 0.042, pipe + 0.06, 10.42, 0.249, 0x538578)
    box(pipe - 0.093, 10.38, 0.035, pipe + 0.093, 10.65, 0.266, 0x68887b)
    for (const y of [3.18, 4.84, 7.66, 9.93]) box(pipe - 0.079, y, 0.07, pipe + 0.079, y + 0.046, 0.262, mortar)
  }
  box(x - 0.33, peak - 0.12, -0.46, x + 0.33, 15.5, 0.065, dress)
  cross(f, x, 15.48, -0.09, 1.45)

  // Clear the point of the recessed portal beneath the sill.
  box(x - 2.25, 4.88, -0.38, x + 2.25, 6.17, 0.012, shade)
  box(x - 2.19, 6.03, -0.3, x + 2.19, 6.22, 0.163, dress)
  lancet(f, x, 6.22, 10, 1.68, 2.58, -0.221, glass,
    [[0.11, -0.064, dress], [0.078, 0.014, shade], [0.16, 0.066, dress], [0.082, 0.137, highlight]])
  for (let i = -2; i <= 2; i++) {
    const u = x + 0.64 * i
    lancet(f, u, 6.22, 10, 0.276, 0.37, -0.153, glass, [[0.043, 0.025, dress]], 6)
    box(u - 0.276, 9.959, -0.153, u + 0.276, 10.016, -0.064, dress)
    for (let j = 1; j < 6; j++) {
      const h = 6.22 + j * 0.63
      panel(u - 0.276, h - 0.018, u + 0.276, h + 0.018, -0.123, shade)
    }
  }
  greatLight(f, x)

  // Pointed door reveal. Its gable overlaps the foot of the middle light.
  const half = 1.8 * (6.7 - 4.88) / (6.7 - 4.58)
  face([[x - half, 4.88, 0.2], [x + half, 4.88, 0.2], [x, 6.7, 0.2]], dress)
  for (const s of [-1, 1]) {
    const l = x + 1.8 * s, cut = x + 0.56 * s
    box(x + s * 1.405 - 0.845, 4.55, -0.38, x + s * 1.405 + 0.845, 4.88, 0.012, shade)
    face([[l, 4.58, 0.2], [cut, 4.58, 0.2], [cut, 4.88, 0.2], [x + s * half, 4.88, 0.2]], dress)
    rakeBands(f, [l, 4.58], [x, 6.7], [[-0.09, 0, 0.247, shade], [0, 0.17, 0.322, highlight]], { back: 0.16 })
    box(l - 0.36, -0.65, -0.36, l + 0.36, 4.58, 0.189, dress)
    for (const base of [3.14, 4.6]) {
      box(l - 0.39, base, 0.035, l + 0.39, base + 0.09, 0.278, highlight)
      box(l - 0.38, base - 0.073, 0.024, l + 0.38, base, 0.242, shade)
    }
    for (let j = 0; j < 6; j++) panel(l - 0.36, 0.74 + j * 0.64, l + 0.36, 0.759 + j * 0.64, 0.194, shade)
  }
  panel(x - 0.24, 5.65, x + 0.24, 6.19, 0.246, shade)
  tracery(f, x, 5.94, 0.255, 0.249, 3)
  // The doors sit back behind the clustered jambs. A single shaded
  // soffit returns to the doors; the archivolts step towards the street.
  const recess = 0x615752
  lancet(f, x, 0.5, 3.2, 1.14, 1.61, -0.18, 0x443b37,
    [[0.08, 0.233, shade], [0.1, 0.313, dress], [0.11, 0.341, shade], [0.09, 0.413, highlight], [0.12, 0.46, dress]],
    12, recess)
  box(x - 1.14, 0.34, -0.23, x + 1.14, 0.5, 0.19, shade)
  for (const s of [-1, 1]) {
    const u = x + s * 0.57
    box(u - 0.55, 0.48, -0.179, u + 0.55, 2.92, -0.158, 0x44352b)
    panel(u - 0.472, 0.63, u + 0.472, 2.59, -0.145, 0x261e1c)
    box(u - 0.04, 0.62, -0.15, u + 0.04, 2.67, -0.111, 0x543f31)
    box(u - 0.51, 2.54, -0.155, u + 0.51, 2.63, -0.104, 0x634a37)
    box(u - 0.51, 2.89, -0.164, u + 0.51, 2.97, -0.042, recess)
  }
  box(x - 0.095, 0.5, -0.173, x + 0.095, 3.1, 0.037, shade)
  box(x - 0.152, 2.86, -0.116, x + 0.152, 3.055, 0.058, shade)
  box(x - 1.13, 2.98, -0.172, x + 1.13, 3.1, 0.025, shade)
  tracery(f, x, 3.61, -0.117, 0.502, 6, recess)
  box(x - 0.12, 3.72, 0.32, x + 0.12, 3.98, 0.56, 0xf4be73, 9.25)
  for (const y of [3.69, 3.98]) box(x - 0.15, y, 0.29, x + 0.15, y + 0.046, 0.59, dark)
  box(x - 0.016, 3.7, 0.56, x + 0.016, 3.99, 0.58, dark)
  box(x - 0.035, 3.98, 0.41, x + 0.035, 4.93, 0.47, dark)
  for (let j = 0; j < 4; j++) {
    const y = 0.125 * (4 - j), z = 0.89 + j * 0.28
    box(x - 1.88, -0.65, 0.19, x + 1.88, y, z, shade)
    box(x - 1.88, y - 0.04, z, x + 1.88, y, z + 0.027, dress)
  }
  for (const z of [0.65, 1.14, 1.63]) {
    box(x - 0.022, 0, z - 0.022, x + 0.022, 1.34 - 0.46 * (z - 0.65), z + 0.022, dark)
  }
  for (const y of [0.97, 1.34]) {
    const edge = (u, h) => [[u, y + h, 0.65], [u, y + h - 0.46, 1.65]]
    for (const u of [x - 0.023, x + 0.023]) face([...edge(u, 0), ...edge(u, 0.05).reverse()], dark)
    face([...edge(x - 0.023, 0.05), ...edge(x + 0.023, 0.05).reverse()], dark)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  roofs(f, fit)
  front(f, fit.nave[0])
  pinnacle(f, 2.29, 7)
  pinnacle(f, 8.62, 21)
}
