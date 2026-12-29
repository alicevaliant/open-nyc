import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0x695d53, mortar = 0x99897a, trim = 0x936953, slate = 0x69717c
const iron = 0x332f31, paint = 0xc65344, timber = 0xbdafa5
const grade = -0.68

function panel(f, l, y, r, t, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

// Gabled prism over a tapered patch. The nave breaks pitch above its aisles.
function pitch(f, a, b, c, d, base, peak, nave = false) {
  const shape = nave ? [[0, base], [0.225, 7.51], [0.225, 8.26], [0.5, peak],
    [0.775, 8.26], [0.775, 7.51], [1, base]] : [[0, base], [0.5, peak], [1, base]]
  function section([x, z], [r, s], t, h) {
    return [x + (r - x) * t, h, z + (s - z) * t]
  }
  for (let i = 1; i < shape.length; i++) {
    const [u, y] = shape[i - 1], [v, top] = shape[i]
    const l = section(a, b, u, y), r = section(a, b, v, top)
    const p = section(d, c, u, y), q = section(d, c, v, top)
    f.face([l, r, q, p], v === u ? iron : slate, 0, i * 2 <= shape.length ? 1 : 0.78)
    for (const [x, z, left, right] of [[a, b, l, r], [d, c, p, q]]) {
      if (u === v) continue
      if (y === base) f.face([left, right, section(x, z, v, base)], stone)
      else if (top === base) f.face([left, right, section(x, z, u, base)], stone)
      else f.face([left, right, section(x, z, v, base), section(x, z, u, base)], stone)
    }
    if (nave && top > y && v > u) {
      for (let h = y + 0.2; h < top; h += 0.29) {
        const t = u + (v - u) * (h - y) / (top - y)
        const line = (x, z, off) => section(x, z, t, h + off)
        f.face([line(a, b, 0.022), line(d, c, 0.022), line(d, c, 0.06), line(a, b, 0.06)], 0x505866)
      }
    }
  }
}

function masonry(f, height, gable = 0) {
  const span = f.length
  const stones = [0x544c47, 0x786959, 0x665954, 0x6e6256, 0x867565, 0x615652]
  let n = 17
  const pick = () => (n = (n * 811 + 47) % 1223)
  for (let y = 0; y < height + gable - 0.1;) {
    const t = Math.min(height + gable, y + 0.26 + (pick() % 21) / 100)
    const start = t > height ? span * 0.5 * (t - height) / gable : 0
    for (let x = start; x < span - start - 0.04;) {
      const right = Math.min(span - start, x + 0.45 + (pick() % 80) / 100)
      panel(f, x + 0.012, y + 0.012, right - 0.012, t - 0.012, 0.022, stones[pick() % stones.length])
      x = right
    }
    y = t
  }
}

export function draw(batch, { ring, fit }) {
  const edge = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
  const f = edge(0), [[x, z], [r, s]] = ring
  const scale = (TILE / 4096) / Math.hypot(r - x, s - z)
  const plan = ring.map(([a, b]) => [((a - x) * (r - x) + (b - z) * (s - z)) * scale,
    ((b - z) * (r - x) - (a - x) * (s - z)) * scale])
  const e = fit.aisle
  for (let i = 0; i < ring.length; i++) {
    const wall = edge(i), porch = i >= 22
    panel(wall, 0, -1.32, wall.length, porch ? 3.18 : e, 0, porch ? timber : [0, 2].includes(i) ? mortar : stone)
  }
  const base = plan.slice(0, 23)
  const triangles = earcut(base.flat())
  for (let i = 0; i < triangles.length; i += 3)
    f.face(triangles.slice(i, i + 3).map((j) => [base[j][0], e, base[j][1]]), slate)
  f.face([[0, 3.18, 0], [plan[22][0], 3.18, plan[22][1]],
    [plan[22][0], e, plan[22][1]], [0, e, 0]], stone)

  pitch(f, plan[21], plan[20], [16.7, -15.94], [16.7, 0], e, fit.ridge, true)
  pitch(f, plan[2], plan[3], [16.7, -7.8], [8.54, -7.8], e, fit.rosePeak)
  pitch(f, plan[23], plan[24], plan[0], plan[22], 3.18, 4.97)
  pitch(f, plan[19], [20.86, -16.07], plan[14], plan[17], e, 11.15)
  pitch(f, plan[17], plan[14], plan[15], plan[16], e, 11.05)
  const hip = [plan[4], ...plan.slice(5, 9), [16.7, -12]]
  for (let i = 0; i < hip.length; i++) {
    const [a, b] = hip[i], [c, d] = hip[(i + 1) % hip.length]
    f.face([[a, e, b], [c, e, d], [16.72, 13.05, -7.9]], slate)
  }
  masonry(f, e)
  masonry(edge(2), e, fit.rosePeak - e)
  south(f, edge(2), edge(23), fit)
}

// Layered rings over the dark glazing, with six triangular lights around a foil.
function rose(f, x, y) {
  const circle = Math.PI * 2
  function band(cx, cy, inner, outer, z, color, wave = 0, lobes = 1, phase = 0) {
    const n = outer > 0.5 ? 48 : 24
    const at = (i, r) => {
      const t = circle * i / n, radius = r + wave * Math.cos(lobes * (t - phase))
      return [cx + radius * Math.cos(t), cy + radius * Math.sin(t), z]
    }
    for (let i = 0; i < n; i++) {
      if (inner === 0) f.face([[cx, cy, z], at(i, outer), at(i + 1, outer)], color, 9.375)
      else f.face([at(i, inner), at(i, outer), at(i + 1, outer), at(i + 1, inner)], color)
    }
  }
  band(x, y, 0, 1.49, 0.05, 0x494754)
  band(x, y, 1.43, 1.69, 0.145, trim)
  band(x, y, 1.31, 1.45, 0.11, iron)
  band(x, y, 1.32, 1.37, 0.167, timber)
  band(x, y, 0.435, 0.495, 0.15, timber, 0.052, 6, circle / 12)
  for (let j = 0; j < 6; j++) {
    const t = circle * j / 6, a = t + circle / 12
    const l = x + 0.89 * Math.cos(a), h = y + 0.89 * Math.sin(a)
    band(l, h, 0.285, 0.388, 0.088, iron, 0.055, 3, a)
    band(l, h, 0.305, 0.337, 0.12, timber, 0.055, 3, a)
    band(x + 1.13 * Math.cos(t), y + 1.13 * Math.sin(t), 0.125, 0.158, 0.118, mortar)
  }
}

function pointed(f, x, width, sill, spring, peak, door = false, paired = false) {
  const r = width / 2, l = x - r, right = x + r
  const fill = door ? paint : paired ? 0x29474e : 0x554d4b
  panel(f, l, sill, right, spring, 0.052, fill, door ? 0 : 9.375)
  for (const sign of [-1, 1]) {
    const at = (i, extra, z) => {
      const t = i / 8
      return [x + sign * (r + extra) * (1 - t * t), spring + t * (peak - spring + extra), z]
    }
    for (let i = 0; i < 8; i++) {
      f.face([[x, spring, 0.052], at(i, 0, 0.052), at(i + 1, 0, 0.052)], fill, door ? 0 : 9.375)
      for (const [a, b, z, color] of [[0, 0.19, 0.105, trim], [-0.038, 0.025, 0.132, iron],
        [0.15, 0.19, 0.141, mortar]])
        f.face([at(i, a, z), at(i, b, z), at(i + 1, b, z), at(i + 1, a, z)], color)
    }
    const cx = x + sign * (r + 0.08)
    f.box(cx - 0.1, sill, -0.02, cx + 0.1, spring, 0.114, trim)
    if (door) {
      for (let i = 1; i < 6; i++) {
        const seam = x + sign * r * i / 6
        panel(f, seam - 0.009, sill, seam + 0.009, spring, 0.072, 0x9a3530)
      }
      for (const y of [sill + 0.24, spring - 0.27])
        panel(f, Math.min(x + sign * 0.09, x + sign * r), y, Math.max(x + sign * 0.09, x + sign * r), y + 0.05, 0.095, iron)
    }
  }
  if (paired || door) panel(f, x - 0.043, sill, x + 0.043, spring, 0.086, door ? 0x8f332a : trim)
  if (paired) {
    for (const cx of [x - r / 2, x + r / 2]) {
      for (const sign of [-1, 1]) {
        const edge = cx + sign * r * 0.5
        f.face([[edge, spring, 0.11], [edge, spring + 0.1, 0.11],
          [cx, spring + 0.51, 0.11], [cx, spring + 0.41, 0.11]], trim)
      }
    }
    for (const y of [sill + 0.24, sill + 1.56]) panel(f, l, y, right, y + 0.036, 0.112, iron)
  }
  if (!door) {
    f.box(l - 0.25, sill - 0.13, -0.005, right + 0.25, sill, 0.2, stone)
    const cross = sill + (spring - sill) * 0.41
    panel(f, l, cross - 0.03, right, cross + 0.03, 0.097, iron)
  }
}

function south(f, g, porch, fit) {
  for (const x of [2.53, 7.01]) pointed(f, x, 1.23, 1.41, 3.65, 4.86, false, true)
  f.box(-0.06, fit.aisle - 0.18, -0.04, f.length + 0.06, fit.aisle, 0.23, iron)
  const middle = porch.length / 2
  porch.face([[0, 3.18, 0.028], [porch.length, 3.18, 0.028], [middle, 4.97, 0.028]], timber)
  // Small pointed rooflet above the porch, partly behind the branches.
  pitch(f, [-2.42, -2.36], [-0.98, -2.36], [-0.98, -4.53], [-2.42, -4.53], 6.82, 8.62)
  panel(f, -2.42, 6.82, -0.98, 7.42, -2.35, trim)
  f.face([[-2.12, 7.16, -2.33], [-1.28, 7.16, -2.33], [-1.7, 8.22, -2.33]], iron)
  for (let x = 0.07; x < porch.length; x += 0.19)
    panel(porch, x, 0, x + 0.023, 3.18, 0.042, 0x9a8c80)
  pointed(porch, porch.length / 2, 1.98, 0, 2.37, 3.72, true)
  porch.box(0.15, -1.32, -0.05, porch.length - 0.15, 0.03, 0.49, mortar)
  for (const x of [1.98, 6.75]) pointed(g, x, 0.76, 1.38, 3.3, 4.41)
  rose(g, 4.28, 6.94)
  g.box(3.98, 11.8, -0.1, 4.3, 12.22, 0.064, mortar)
  pointed(g, 4.38, 1.11, 0.26, 2.59, 2.97, true)
  g.box(2.38, -1.32, -0.08, 6.3, 0.25, 0.97, stone)
  g.box(2.22, -1.32, 0.95, 6.47, 0.12, 1.31, mortar)
  for (let i = 0; i <= 20; i++) {
    const x = 2.41 + i * 0.19
    g.box(x - 0.014, 0.24, 0.87, x + 0.014, 1.15, 0.9, iron)
  }
  g.box(2.36, 1.13, 0.85, 6.26, 1.19, 0.93, iron)
  for (const [face, low, peak] of [[g, fit.aisle, fit.rosePeak], [porch, 3.18, 4.97]]) {
    for (const x of [0, face.length]) {
      const p = face.length / 2
      face.face([[x, low - 0.11, 0.16], [x, low + 0.09, 0.16], [p, peak + 0.09, 0.16],
        [p, peak - 0.11, 0.16]], iron)
    }
  }
}
