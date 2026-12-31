import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'

// Hubbard House, McDonald Avenue. Local x points north, +z toward the yard.
const ivory = 0xeeeade, white = 0xfff9ee, shade = 0xb9b5a8, seam = 0x928a7b
const charcoal = 0x494543, shingle = 0x514c49, copper = 0xa4543b, red = 0x934932
const brick = 0x985440, mortar = 0xb47c66, glass = 0x56686b, brass = 0x907453
const wing = 4.525948, end = 10.40968
const outset = (x) => 0.90519 + (x - wing) / 13

// Keep the longer wing's siding in its own (slightly oblique) plane.
function offset(f, distance) {
  const face = (points, ...args) => f.face(points.map(([x, y, z]) => [x, y, z + distance(x)]), ...args)
  function box(l, b, z, r, t, p, color) {
    const ring = (d) => [[l, b, d], [r, b, d], [r, t, d], [l, t, d]]
    const a = ring(z), c = ring(p)
    face(c, color)
    face(a, color, 0, 0.83)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], c[j], c[i]], color, 0, [0.64, 0.87, 1.04, 0.83][i])
    }
  }
  return { face, box }
}

// The porch sides and the short wall above the low roof face across the
// frontage. Measure along them from the house, positive toward the street.
function sideFrame(f, x, sign) {
  return {
    face(points, ...args) {
      const side = points.map(([u, y, z]) => [x + sign * z, y, u])
      f.face(sign > 0 ? side.reverse() : side, ...args)
    },
    box(l, b, z, r, h, p, color) {
      const a = x + sign * z, c = x + sign * p
      f.box(Math.min(a, c), b, l, Math.max(a, c), h, r, color)
    },
  }
}

function roofs({ face }, { high, low }) {
  // Plan distances inward; the hip flares out behind the lower gable.
  const eaves = [[0, 0], [wing, 0], [wing, 3.2], [6.336327, 4.6], [6.336327, 9.051896], [0.452595, 9.504491]]
  const hip = [...eaves.map(([x, d]) => [x, high.eave, -d]), ...high.ridge.map(([x, d, y]) => [x, y, -d])]
  for (const [a, b, c] of [[0, 1, 6], [1, 2, 6], [2, 7, 6], [0, 6, 7], [0, 7, 5],
    [5, 7, 8], [5, 8, 4], [4, 8, 3], [8, 7, 3], [7, 2, 3]])
    face([hip[a], hip[b], hip[c]], shingle, 5, a === 0 ? 1 : 0.9)
  const wall = (a, b) => {
    const at = (p, h) => [p[0], h, p[2]]
    face([a, b, at(b, 0.5), at(a, 0.5)], ivory, 0, 0.88)
    face([at(a, 0.5), at(b, 0.5), at(b, -0.6), at(a, -0.6)], brick, 0, 0.83)
  }
  for (let i = 1; i < 6; i++) wall(hip[i], hip[(i + 1) % 6])
  const at = (x, d) => [x, low.ridge + Math.min((d - low.depth) * low.slopes[0], (low.depth - d) * low.slopes[1]), -d]
  const a = at(wing, -outset(wing)), b = at(end, -outset(end))
  const c = at(end + (low.depth + outset(end)) / 15, low.depth), d = at(wing, low.depth)
  const e = at(10.862275, 5.431137), g = at(6.336327, 5.883732)
  face([a, b, c, d], charcoal, 5)
  face([d, c, e, g], shingle, 5)
  face([g, d, at(wing, 6.06)], shingle, 5)
  wall(b, c)
  wall(c, e)
  wall(e, g)
  wall(a, at(wing, 0))
  // Front fascia is continuous despite the skew between eave and ridge.
  face([a, b, [b[0], 3.94, b[2]], [a[0], 3.94, a[2]]], shade)
}

function sash(f, [x, b, h, width], divided = true) {
  const { box, face } = f, l = x - width / 2, r = x + width / 2
  const mid = (b + h) / 2, short = h - b < 0.5
  for (const a of [l, r]) {
    face([[a, b, 0], [a, h, 0], [a, h, -0.12], [a, b, -0.12]], seam)
    box(a - 0.043, b - 0.035, -0.124, a + 0.043, h + 0.04, 0.048, white)
  }
  box(l - 0.061, b - 0.059, -0.126, r + 0.061, b + 0.018, 0.102, shade)
  box(l - 0.06, h - 0.025, -0.128, r + 0.06, h + 0.065, 0.063, white)
  if (short) {
    panel(f, l, b, r, h, -0.1, 0x393a38, 9.375)
    box(x - 0.018, b, -0.11, x + 0.018, h, -0.021, ivory)
    return
  }
  panel(f, l, b, r, mid, -0.12, glass, 9.375)
  panel(f, l, mid, r, h, -0.088, 0x697a80, 9.375)
  box(l, mid - 0.026, -0.12, r, mid + 0.026, -0.025, ivory)
  if (divided) {
    for (const a of [x - width * 0.143, x + width * 0.143]) panel(f, a - 0.011, mid, a + 0.011, h, -0.05, ivory)
    panel(f, l, (mid + h) / 2 - 0.012, r, (mid + h) / 2 + 0.012, -0.04, ivory)
  }
}

function siding(f, l, r, base, top, count, windows, foundation = false) {
  const step = (top - base) / count
  for (let i = 0; i < count; i++) {
    const b = base + i * step, h = b + step, cuts = [l, r]
    for (const [x, bottom, head, w] of windows) {
      if (head > b && bottom < h) cuts.push(x - w / 2, x + w / 2)
    }
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const a = cuts[j], c = cuts[j + 1]
      if (foundation) {
        panel(f, a, b, c, h, -0.012, brick)
        panel(f, a, b, c, b + 0.009, -0.005, mortar)
        for (let x = a + 0.125 * (1 + i % 2); x < c - 0.01; x += 0.25)
          panel(f, x, b + 0.009, x + 0.008, h, -0.005, mortar)
      } else {
        f.face([[a, b, 0.028], [c, b, 0.028], [c, h, 0], [a, h, 0]], i % 3 === 0 ? 0xe6e3d7 : ivory)
        f.face([[a, b, 0], [c, b, 0], [c, b, 0.028], [a, b, 0.028]], 0xc8c4b9)
      }
    }
  }
  // Finish the slivers where window heads and sills interrupt a course.
  for (const [x, b, h, w] of windows) {
    const low = base + Math.floor((b - base) / step) * step
    const high = base + Math.ceil((h - base) / step) * step
    const color = foundation ? brick : ivory
    if (b - low > 0.0001) panel(f, x - w / 2, low, x + w / 2, b, 0, color)
    if (high - h > 0.0001) panel(f, x - w / 2, h, x + w / 2, high, 0, color)
    sash(f, [x, b, h, w])
  }
}

function cladding(f, { windows, low }) {
  const g = offset(f, outset), { box } = f
  siding(f, 0, wing, -0.56, 0.54, 14, [], true)
  siding(f, 0, wing, 0.54, 6.48, 52, windows[0])
  siding(g, wing, end, -0.56, 0.54, 14, windows[1].slice(-1), true)
  siding(g, wing, end, 0.54, 3.97, 18, windows[1].slice(0, 3))
  for (const l of [0, wing - 0.091]) box(l, 0.49, -0.02, l + 0.091, 6.34, 0.047, white)
  for (const l of [wing, end - 0.074]) g.box(l, 0.5, -0.02, l + 0.074, 3.96, 0.055, white)
  // The triangular patch between roofs shows the fine boards turning
  // the corner. Continue the courses down behind the sloping shingles.
  const side = sideFrame(f, wing, 1)
  siding(side, -low.depth, 0, 6.48 - 15 * (6.48 - 0.54) / 52, 6.48, 15, [])
  for (const [b, t, z, color] of [[6.21, 6.33, 0.115, shade], [6.33, 6.46, 0.313, ivory], [6.46, 6.51, 0.328, seam]]) {
    box(-0.051, b, -0.021, wing + z, t, z, color)
    side.box(-1.43, b, -0.01, -0.021, t, z, color) // stop at the stack
  }
  for (const [b, t, z, color] of [[3.87, 3.98, 0.106, shade], [3.98, 4.09, 0.215, ivory], [4.09, 4.17, 0.307, white]])
    g.box(wing - 0.12, b, -0.015, end + 0.095, t, z, color)
  for (const x of [6.89, 7.11]) {
    const point = (i, r) => [x + r * Math.cos(i * Math.PI / 6), 0.409 + r * Math.sin(i * Math.PI / 6), 0.026]
    for (let i = 0; i < 12; i++) {
      g.face([point(i, 0), point(i, 0.069), point(i + 1, 0.069)], charcoal)
      g.face([point(i, 0.069), point(i + 1, 0.069), point(i + 1, 0.093), point(i, 0.093)], shade)
    }
  }
}

function dormer(f) {
  const g = offset(f, () => 0.172), { box, face } = g
  const l = 5.36, r = 7.46, x = (l + r) / 2
  siding(g, l, r, 4.73, 5.993, 11, [[5.954, 4.88, 5.82, 0.607], [6.866, 4.88, 5.82, 0.607]])
  face([[l, 5.993, 0], [x, 6.218, 0], [r, 5.993, 0]], ivory)
  for (const a of [l, r]) {
    const edge = a < x ? a - 0.077 : a + 0.077
    face([[a, 4.73, 0], [a, 6.026, 0], [a, 6.026, -2.34]], shade)
    face([[x, 6.245, 0.13], [edge, 6.01, 0.13], [edge, 6.01, -2.34], [x, 6.245, -2.34]], shingle, 5)
    rakeBands(g, [x, 6.245], [edge, 6.01], [[-0.028, 0, 0.13, charcoal], [-0.108, -0.028, 0.13, white]])
    // Under the front rake, then back along its projecting eave.
    face([[x, 6.137, 0.13], [edge, 5.902, 0.13], [edge, 5.902, 0], [x, 6.137, 0]], shade)
    face([[edge, 5.902, 0], [edge, 5.902, -2.34], [a, 5.918, -2.34], [a, 5.918, 0]], shade)
    face([[edge, 6.01, 0.13], [edge, 5.902, 0.13], [edge, 5.902, -2.34], [edge, 6.01, -2.34]], ivory)
    box(a - 0.051, 4.74, -0.02, a + 0.051, 5.95, 0.072, white)
  }
  face([[l - 0.077, 6.01, -2.34], [x, 6.245, -2.34], [r + 0.077, 6.01, -2.34]], shade)
  box(l - 0.04, 4.74, -0.04, r + 0.04, 4.82, 0.065, shade)
}

function chimney({ box }) {
  const x = 4.974, z = -1.76
  box(x - 0.239, 5.61, z - 0.33, x + 0.239, 8.123, z + 0.33, brick)
  for (let i = 0; i < 23; i++) {
    const y = 6.08 + i * 0.088
    box(x - 0.242, y, z - 0.336, x + 0.242, y + 0.013, z + 0.337, mortar)
  }
  for (const y of [7.51, 8.08]) box(x - 0.306, y, z - 0.4, x + 0.306, y + 0.095, z + 0.4, charcoal)
  box(x - 0.152, 8.175, z - 0.22, x + 0.152, 8.317, z + 0.22, copper)
  for (let i = 0; i < 7; i++) {
    const a = x - 0.149 + i * 0.047
    box(a, 8.317, z - 0.171, a + 0.017, 8.499, z + 0.171, charcoal)
  }
  box(x - 0.191, 8.499, z - 0.239, x + 0.191, 8.54, z + 0.239, charcoal)
}

function bulkhead(f) {
  const { face } = f
  const top = (x, raise = 0) => [x, 0.882 + raise, outset(x) - 0.01]
  const base = (x, raise = 0) => [x, 0.088 + raise, 2.118]
  const l = 4.99, r = 6.01
  for (const x of [l, r]) face([[x, -0.21, outset(x)], [x, -0.21, 2.118], base(x), top(x)], red)
  for (const x of [l, 5.5]) face([base(x), base(x + 0.51), top(x + 0.51), top(x)], copper)
  for (const x of [l, 5.49, r - 0.022]) face([base(x, 0.012), base(x + 0.022, 0.012), top(x + 0.022, 0.012), top(x, 0.012)], red)
  f.box(l - 0.04, -0.23, 2.064, r + 0.04, 0.095, 2.174, charcoal)
}

function porchSide(f) {
  // Recess the dark field behind two crossing ranks of slats. Trim each
  // centreline to the opening; the four edges cover the square-cut ends.
  panel(f, 0.115, 0.06, 1.05, 0.48, 0.007, charcoal)
  sashFrame(f, 0.115, 0.06, 1.05, 0.48, {
    stiles: [0.048, -0.01, 0.053, ivory],
    rails: [0.05, -0.01, 0.056, ivory], at: [0.06, 0.43], inset: 0.048,
  })
  for (const rising of [true, false]) {
    const point = (i, j) => [0.143 + i * 0.088, 0.094 + (rising ? j : 4 - j) * 0.088]
    for (let i = -3; i < 10; i++) {
      const start = Math.max(0, -i), stop = Math.min(4, 10 - i)
      traceryBar(f, point(i + start, start), point(i + stop, stop), 0.024,
        rising ? 0.037 : 0.017, rising ? ivory : shade, rising ? { back: 0.017, shade } : undefined)
    }
  }
  f.box(0.11, 0.477, -0.01, 1.053, 0.56, 0.064, white)
  siding(f, 0.116, 1.05, 0.55, 1.34, 7, [])
  // The deep lower light has no second horizontal divider.
  panel(f, 0.113, 1.34, 1.05, 3.12, 0, glass, 9.375)
  sashFrame(f, 0.113, 1.34, 1.05, 3.12, {
    stiles: [0.05, -0.012, 0.054, white],
    rails: [0.058, -0.012, 0.057, white], at: [1.34, 3.062], inset: 0.05,
  })
  f.box(0.557, 1.39, -0.01, 0.599, 3.07, 0.036, ivory)
  f.box(0.16, 2.13, -0.01, 1.006, 2.183, 0.046, ivory)
  f.box(0.103, 1.294, -0.01, 1.058, 1.347, 0.085, white)
}

function porch(f) {
  const { box, face } = f, l = 0.971, r = 2.398, mid = (l + r) / 2
  box(l, -0.23, 0.006, r, 0.549, 1.132, shade)
  for (const x of [l, r]) {
    box(x - 0.066, 0.5, -0.01, x + 0.066, 3.16, 0.127, white)
    box(x - 0.092, 0.5, 1.039, x + 0.092, 3.16, 1.243, white)
    porchSide(sideFrame(f, x, x === l ? -1 : 1))
  }
  // Seat the leaf between the broad cheeks, clear of the projecting posts.
  panel(f, mid - 0.53, 0.55, mid + 0.53, 3.13, 1.103, seam)
  box(l + 0.09, 0.549, 1.09, mid - 0.52, 3.12, 1.218, ivory)
  box(mid + 0.52, 0.549, 1.09, r - 0.09, 3.12, 1.218, ivory)
  box(mid - 0.52, 3.1, 1.09, mid + 0.52, 3.13, 1.218, ivory)
  box(mid - 0.493, 0.568, 1.11, mid + 0.493, 0.834, 1.184, ivory)
  box(mid - 0.493, 2.954, 1.11, mid + 0.493, 3.076, 1.184, ivory)
  panel(f, mid - 0.413, 0.836, mid + 0.413, 2.961, 1.128, 0x46524c, 9.375)
  for (const a of [mid - 0.493, mid + 0.413]) box(a, 0.568, 1.107, a + 0.08, 3.076, 1.197, white)
  box(mid - 0.019, 0.83, 1.115, mid + 0.019, 2.97, 1.19, ivory)
  for (let i = 0; i <= 6; i++) {
    const y = 0.822 + i * 0.351
    box(mid - 0.426, y, 1.118, mid + 0.426, y + 0.041, 1.187, ivory)
  }
  box(mid + 0.417, 1.59, 1.183, mid + 0.478, 1.661, 1.265, brass)
  box(l - 0.157, 3.108, -0.035, r + 0.157, 3.187, 1.361, white)
  face([[l - 0.17, 3.19, 1.385], [r + 0.17, 3.19, 1.385], [r + 0.17, 3.583, -0.04], [l - 0.17, 3.583, -0.04]], shingle, 5)
  for (const x of [l - 0.17, r + 0.17]) face([[x, 3.19, 1.385], [x, 3.583, -0.04], [x, 3.19, -0.04]], seam)
  for (let i = 0; i < 3; i++) {
    const z = 1.962 - 0.329 * i, h = 0.186 * (i + 1)
    box(l + 0.016, -0.269, z - 0.333, r - 0.016, h - 0.037, z, ivory)
    box(l - 0.011, h - 0.037, z - 0.34, r + 0.011, h, z + 0.031, seam)
  }
  lettering(f, '2138', mid, 0.399, 1.315, 0.312, 0.103, charcoal, 0.85, 0)
}

// Stay within the existing yard apron. Three small tufts against the brick,
// not a conjectural reconstruction of the trees overhanging the photograph.
function yard({ face }) {
  for (const [l, r, a, b] of [[0.06, wing, 0, 0], [wing, end - 0.03, outset(wing), outset(end)]])
    face([[l, 0, a - 0.02], [r, 0, b - 0.02], [r, 0, 4.47], [l, 0, 4.47]], 0x8b9050, -1)
  for (const [x, z, h] of [[8.93, 1.65, 0.49], [9.42, 1.81, 0.37], [9.78, 1.58, 0.64]]) {
    for (let i = 0; i < 18; i++) {
      const a = 2.4 * i, u = Math.cos(a), v = Math.sin(a), t = 0.12 + 0.074 * (i % 5)
      face([[x + v * 0.074, 0, z - u * 0.074], [x - v * 0.074, 0, z + u * 0.074],
        [x + t * u, h - 0.51 * t, z + t * v]], i % 2 ? 0x657431 : 0x9ca54a)
    }
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68)
  roofs(f, spec.fit)
  cladding(f, spec.fit)
  chimney(f)
  dormer(f)
  bulkhead(f)
  porch(f)
  yard(f)
}
