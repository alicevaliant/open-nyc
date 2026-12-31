import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

// St. Joseph of the Holy Family, Harlem. Depth in the roof sections is inward.
const masonry = 0xb8755d, stone = 0xe2c9b5, shade = 0x865143, slate = 0x736866

function shell(f, { ring, fit }) {
  const [[x0, z0], [x1, z1]] = ring
  const unit = TILE / 4096, u = (x1 - x0) * unit / f.length, v = (z1 - z0) * unit / f.length
  const [A, B, C, D, E, F, G, H, I, J] = ring.map(([x, z]) => [
    ((x - x0) * u + (z - z0) * v) * unit,
    ((x - x0) * v - (z - z0) * u) * unit,
  ])
  const pt = ([x, d], h) => [x, h, -d]
  function wall(a, b, top, color = masonry, foot = -1.2) {
    f.face([pt(a, foot), pt(b, foot), pt(b, top(...b)), pt(a, top(...a))], color)
  }
  function plane(poly, top, light) {
    f.face(poly.map((p) => pt(p, top(...p))), slate, 5, light)
  }
  function along(a, b, d) {
    return [a[0] + (d - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), d]
  }
  const left = (d) => along(A, J, d), right = (d) => along(B, C, d)
  const cut = 25.55, l = left(cut), r = right(cut)
  const [peak, pitch, center, drift] = fit.nave
  const ridge = (d) => [center + drift * d, d]
  const low = (x, d) => peak - pitch * Math.abs(x - ridge(d)[0])
  plane([A, ridge(0), ridge(cut), l], low, 0.79)
  plane([B, ridge(0), ridge(cut), r], low, 1)
  wall(A, l, low)
  // The street-facing wall is cut around its openings in the return frame.

  const [high, slope, axis, crest, rise, crossing] = fit.crossing
  const gable = (x) => high - slope * Math.abs(x - axis)
  const cross = (_, d) => crest - rise * Math.abs(d - crossing)
  const fan = 35.99, hub = [axis, fan], lf = left(fan), rf = right(fan)
  const middle = [axis, cut]
  for (const [p, q, light] of [[l, lf, 0.79], [r, rf, 0.96]]) {
    plane([p, middle, hub, q], gable, light)
    wall(p, middle, gable, 0x454042, 7.9)
    // The transverse roof crosses the higher ridge behind the step.
    const mid = along(p, q, crossing)
    const change = (gable(q[0]) - gable(p[0])) / (q[1] - p[1])
    const join = (s) => along(p, q, crossing + (crest - gable(mid[0])) / (s * rise + change))
    const points = [p, join(-1), mid, join(1), q]
    if (p === r) continue
    for (let i = 1; i < points.length; i++) {
      wall(points[i - 1], points[i], (x, d) => Math.max(gable(x), cross(x, d)))
    }
  }
  for (const s of [-1, 1]) {
    const d = crossing + s * 4.25
    plane([left(crossing), right(crossing), right(d), left(d)], cross, s < 0 ? 1.05 : 0.84)
  }
  // The dark step above the nave has its own circular grille under a projecting rake.
  const rimFrame = { face: (ps, ...args) => f.face(ps.map(([x, y, z]) => [x, y, z - cut]), ...args) }
  for (const p of [l, r]) {
    rakeBands(rimFrame, [p[0], gable(p[0])], [axis, high],
      [[-0.2, 0, 0.16, iron, slate]], { back: 0 })
  }
  const vent = high - 1.21
  roundel(rimFrame, { x: axis, y: vent, segments: 20 }, ({ disc, band }) => {
    disc(0.53, 0.02, 0x28252a)
    band(0.53, 0.02, 0.53, 0.18, iron)
    band(0.53, 0.18, 0.62, 0.18, slate)
    band(0.62, 0.18, 0.62, 0, iron)
  })
  for (let i = -2; i <= 2; i++) {
    const dy = i * 0.17, y = vent + dy, w = Math.sqrt(0.49 ** 2 - dy ** 2)
    rimFrame.face([[axis - w, y, 0.11], [axis + w, y, 0.11],
      [axis + w, y + 0.07, 0.04], [axis - w, y + 0.07, 0.04]], slate)
  }
  const roof = (x, d) => high - Math.hypot(slope * (x - axis), 1.2412 * (d - fan))
  const back = along(H, I, 28.45), inner = left(28.45)
  const corner = [left(38.08)[0], 38.08]
  const rim = [lf, corner, G, F, [axis, 40.11], E, D, C, rf]
  for (let i = 1; i < rim.length; i++) {
    plane([hub, rim[i - 1], rim[i]], roof, 0.7 + i * 0.028)
    wall(rim[i - 1], rim[i], roof)
  }
  for (const [poly, top] of [
    [[I, J, inner, back], x => 8.535 + 0.283 * x],
    [[back, inner, corner, H], x => 5.904 + 0.097 * x],
  ]) {
    plane(poly, top, 0.8)
    if (poly[0] === I) wall(poly[0], poly[1], top, shade)
    wall(poly[2], poly[3], top, shade)
    wall(poly[3], poly[0], top, shade)
  }
}

export function draw(batch, spec) {
  const { ring } = spec
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, spec)
  entrance(f)
  const side = rowFrame(batch, ring[1], ring[2], -0.68)
  avenue(side)
  lantern(f, 6.17, -30.18, 1.38, 15.67, 16.8)
}

const trim = 0xca8972, iron = 0x382d2b, blue = 0x4f6464, copper = 0x88918b

function panel(f, outline, holes, color = masonry) {
  const points = [...outline], starts = []
  for (const hole of holes) {
    starts.push(points.length)
    points.push(...hole)
  }
  const ids = earcut(points.flat(), starts)
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i, i + 3).map(j => [...points[j], 0]), color)
  }
}

function arch(f, x, y, w, top, type = 'light') {
  const { box, face } = f
  const entry = type === 'door' || type === 'gate', bell = type === 'bell'
  const niche = type === 'niche', open = type === 'open'
  const spring = top - w, back = entry ? -0.48 : -0.19
  function arc(r, i) {
    const a = Math.PI * i / 14
    return [x - r * Math.cos(a), spring + r * Math.sin(a)]
  }
  const cut = [[x - w, y], ...Array.from({ length: 15 }, (_, i) => arc(w, i)), [x + w, y]]
  const fill = entry ? 0x4b2b22 : bell ? iron : niche ? 0x374451 : blue
  const kind = bell || niche ? 0 : 9.375
  for (let i = 0; i < cut.length; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length]
    face([[...a, 0], [...b, 0], [...b, back], [...a, back]], bell ? stone : shade, 0, 0.78)
    if (i === 0 || i > 14) continue
    face([[...a, back], [...b, back], [x, spring, back]], fill, kind)
    const before = arc(w + 0.14, i - 1), after = arc(w + 0.14, i)
    face([[...a, 0.07], [...b, 0.07], [...after, 0.07], [...before, 0.07]], trim)
    face([[...a, 0], [...b, 0], [...b, 0.07], [...a, 0.07]], shade)
    face([[...before, 0], [...after, 0], [...after, 0.07], [...before, 0.07]], shade)
  }
  const bar = (a, b, c, d, tint, z = back + 0.025, kind = 0) =>
    face([[a, b, z], [c, b, z], [c, d, z], [a, d, z]], tint, kind)
  const sillLight = y + (spring - y) / (type === 'nave' || open ? 4 : 3)
  if (!niche) bar(x - w, open ? sillLight : y, x + w, spring, fill, back, entry ? 0 : kind)
  box(x - w - 0.09, y - 0.105, -0.21, x + w + 0.09, y, 0.125, stone)
  if (niche) {
    shrine(f, x, y, w, spring, back, fill)
  } else if (bell) {
    for (let h = y + 0.04; h < top - 0.06; h += 0.16) {
      const r = Math.sqrt(w * w - Math.max(0, h - spring) ** 2)
      bar(x - r, h, x + r, h + 0.075, 0xbba997)
    }
  } else if (entry) {
    const red = 0x9c2928
    if (type === 'door') {
      bar(x - w, 3.81, x + w, spring, 0x687a6a, -0.23, 9.375)
      box(x - w, 3.68, -0.48, x + w, 3.81, 0.1, stone)
      box(x - 0.03, 3.81, -0.24, x + 0.03, top - 0.08, -0.15, iron)
      box(x - w, 4.88, -0.24, x + w, 4.93, -0.15, iron)
      for (const s of [-1, 1]) {
        const m = x + s * (w + 0.34)
        box(m - 0.35, y, -0.01, m + 0.35, 3.13, 0.145, red)
        for (let j = 0; j < 5; j++) {
          const b = y + 0.12 + j * 0.44
          bar(m - 0.26, b, m + 0.26, b + 0.33, 0x782621, 0.152)
        }
      }
    } else {
      box(x - 0.025, y, back, x + 0.025, spring, back + 0.11, iron)
      box(x - w, spring - 0.085, back, x + w, spring, back + 0.11, iron)
    }
  } else {
    const step = (spring - sillLight) / 2
    for (let i = 1; i <= 3; i++) {
      const h = sillLight + (i - 1) * step
      bar(x - w, h - 0.065, x + w, h, iron)
    }
    bar(x - 0.026, open ? sillLight : y, x + 0.026, top - 0.045, iron)
    const m = spring - step / 2, q = 0.48 * w
    face([[x, m + q, -0.13], [x + q, m, -0.13], [x, m - q, -0.13], [x - q, m, -0.13]], 0x493e48)
    if (open) {
      // A dark opening either side of a nearly horizontal projecting sash.
      const h = (sillLight + y) / 2
      bar(x - w, y, x + w, sillLight, 0x262124, back)
      face([[x - w, h + 0.06, back], [x + w, h + 0.06, back],
        [x + w, h, 0.27], [x - w, h, 0.27]], 0x77867d)
      box(x - w, h - 0.055, 0.2, x + w, h + 0.02, 0.28, iron)
    } else {
      bar(x - w, y, x + w, sillLight - 0.07, 0x596e69, back + 0.014, 9.375)
    }
  }
  return cut
}

// The blue-grey recess is blind, not a continuation of the nave glazing.
function shrine({ face, box }, x, y, w, spring, back, fill) {
  const bed = -0.61
  const rim = [[x - w, y], [x + w, y], [x + w, spring], [x - w, spring]]
  face(rim.map(p => [...p, bed]), fill)
  for (const [i, a] of rim.entries()) {
    const b = rim[(i + 1) % 4]
    face([[...a, bed], [...b, bed], [...b, back], [...a, back]], fill, 0, i === 2 ? 0.64 : 0.88)
  }
  box(x - 0.49, y, bed, x + 0.49, y + 0.19, -0.03, stone)
  // Resolve only the pale standing silhouette, with a flared lower edge.
  const sections = [[0.19, 0.38], [0.94, 0.23], [1.47, 0.32], [1.60, 0.12],
    [1.84, 0.16], [1.99, 0.07]]
  const ring = (h, r) => [[-r, -0.43], [-0.52 * r, -0.13], [0.25 * r, -0.07],
    [r, -0.24], [0.84 * r, -0.5]].map(([u, z]) => [x + u, y + h, z])
  let base = ring(...sections[0])
  for (const section of sections.slice(1)) {
    const top = ring(...section)
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length
      face([base[i], base[j], top[j], top[i]], 0xded7c7, 0, [0.75, 1, 0.9, 0.69, 0.6][i])
    }
    base = top
  }
  for (let i = 1; i < base.length - 1; i++) face([base[0], base[i], base[i + 1]], stone)
}

function roofCap(f, x, z, r, y, top) {
  const base = [[x - r, z + r], [x + r, z + r], [x + r, z - r], [x - r, z - r]]
  f.box(x - r, y - 0.16, z - r, x + r, y, z + r, iron)
  for (const [i, [a, b]] of base.entries()) {
    const [c, d] = base[(i + 1) % 4]
    f.face([[a, y, b], [c, y, d], [x, top, z]], copper, 5, [1.12, 0.87, 0.76, 0.94][i])
  }
}

function cross({ box }, x, y, z, height) {
  const r = height * 0.046
  box(x - r, y - 0.16, z - r, x + r, y + height, z + r, copper)
  box(x - 5 * r, y + height * 0.68, z - r * 0.91, x + 5 * r, y + height * 0.77, z + r * 1.1, copper)
}

function lantern(f, x, z, r, y, top) {
  f.box(x - r, 12, z - r, x + r, y, z + r, iron)
  for (let i = 0; i < 7; i++) {
    const h = y - 0.33 - 0.14 * i
    f.box(x - r - 0.04, h, z - r - 0.04, x + r + 0.04, h + 0.058, z + r + 0.04, slate)
  }
  roofCap(f, x, z, r + 0.17, y, top)
}

function entrance(f) {
  const { length, box } = f
  const axis = 6.21, l = axis - 2, r = axis + 2
  for (const [a, b, h, k, x] of [[0, l, 8.43, 10.39, 2.11], [r, length, 10.43, 8.21, 11.11]]) {
    panel(f, [[a, -1.2], [b, -1.2], [b, k], [a, h]], [arch(f, x, 0.71, 0.81, x < l ? 6.47 : 6.31, 'door')])
    for (const dy of [0, 0.32, 1.22]) {
      const p = (y) => y - dy
      f.face([[a, p(h), 0.01], [b, p(k), 0.01], [b, p(k) - 0.17, 0.16], [a, p(h) - 0.17, 0.16]], shade)
    }
  }
  for (const x of [0.21, length - 0.23]) {
    box(x - 0.33, -0.2, -0.48, x + 0.33, 9.48, 0.28, shade)
    box(x - 0.39, 9.48, -0.53, x + 0.39, 9.59, 0.33, stone)
  }
  // Use a separate local frame on each face of the square bell tower.
  const sides = [[l, 1.89, 1, 0], [r, 1.89, 0, -1], [r, -2.11, -1, 0], [l, -2.11, 0, 1]]
  for (const [i, [a, b, u, v]] of sides.entries()) {
    const point = ([x, y, z]) => [a + u * x - v * z, y, b + v * x + u * z]
    const tf = {
      face: (ps, ...args) => f.face(ps.map(point), ...args),
      box: (x, y, z, X, Y, Z, ...args) => box(...point([x, y, z]), ...point([X, Y, Z]), ...args),
    }
    const cuts = [arch(tf, 2, 11.27, 0.57, 14.23, 'bell')]
    if (i === 0) {
      cuts.push(arch(tf, 2, 0.71, 1.01, 4.24, 'gate'), arch(tf, 2, 5.7, 0.85, 8.84, 'niche'))
    }
    const hatch = [[1.41, 15.14], [2.59, 15.14], [2.59, 16.21], [1.41, 16.21]]
    cuts.push(hatch)
    for (const [j, a] of hatch.entries()) {
      const b = hatch[(j + 1) % 4]
      tf.face([[...a, 0], [...b, 0], [...b, -0.15], [...a, -0.15]], shade)
      tf.face([[...a, -0.15], [...b, -0.15], [2, 15.68, -0.23]], 0x332f32, 0, j % 2 ? 0.85 : 1.1)
    }
    panel(tf, [[0, -1.2], [4, -1.2], [4, 17.56], [0, 17.56]], cuts)
    tf.box(0.87, 16.36, -0.02, 3.13, 16.55, 0.115, masonry)
    for (const m of [0.53, 3.47]) tf.box(m - 0.12, 10.84, -0.02, m + 0.12, 16.61, 0.062, masonry)
    for (const m of [0.2, 3.8]) tf.box(m - 0.19, -0.15, -0.02, m + 0.19, 17.23, 0.096, trim)
    for (const y of [9.41, 16.62]) tf.box(0.43, y, -0.025, 3.57, y + 0.13, 0.11, shade)
  }
  box(l - 0.18, 9.89, -2.27, r + 0.18, 10.13, 2.07, shade)
  box(l - 0.11, 17.11, -2.23, r + 0.11, 17.37, 2.01, shade)
  roofCap(f, axis, -0.11, 2.22, 17.56, 19.84)
  cross(f, axis, 19.84, -0.11, 1.73)
  for (const [x, depth, w] of [[2.11, 0.55, 1.64], [axis, 2.45, 1.56], [11.11, 0.55, 1.64]]) {
    for (const s of [-1, 1]) {
      const u = x + s * (w - 0.11)
      for (const [z, top] of [[depth, 1.58], [depth + 0.84, 1.03]]) {
        box(u - 0.028, 0.14, z - 0.028, u + 0.028, top, z + 0.028, iron)
      }
      f.face([[u, 1.58, depth], [u, 1.03, depth + 0.84], [u, 0.97, depth + 0.84], [u, 1.52, depth]], iron)
    }
    for (let i = 0; i < 4; i++) {
      box(x - w, -0.19, -0.18, x + w, 0.71 * (1 - i / 4), depth + 0.3 * i, stone)
    }
  }
}

// Morningside Avenue: one narrow light at the corner precedes six wider bays.
function avenue(f) {
  const { face, box } = f
  const cuts = [[0.84, 0.39, 5.74], [3.59, 0.79, 6.21], [7.29, 0.83, 6.18, 'open'],
    [11.39, 0.82, 6.23], [15.2, 0.81, 6.16, 'open'], [19.41, 0.81, 6.17], [23.18, 0.76, 6.01, 'open']]
    .map(([x, w, y, type = 'nave']) => arch(f, x, 2.1 - 0.012 * x, w, y, type))
  panel(f, [[0, -1.2], [25.55, -1.2], [25.55, 8.33], [0, 8.25]], cuts)
  for (const x of [1.73, 5.42, 9.35, 13.29, 17.34, 21.31]) {
    box(x - 0.18, 0.22, -0.04, x + 0.18, 7.08, 0.115, trim)
  }
  for (const [y, color] of [[0.91, stone], [7.01, shade], [8.16, iron]]) {
    box(0, y, -0.14, 25.55, y + 0.16, 0.16, color)
  }
  const rear = [arch(f, 27.65, 5.9, 0.62, 9.14), arch(f, 30.02, 6.38, 0.81, 10.41),
    arch(f, 32.54, 5.9, 0.62, 9.14), arch(f, 30.02, 11.39, 0.52, 12.68, 'bell'),
    arch(f, 31.25, 0.88, 0.88, 3.92, 'gate')]
  panel(f, [[25.55, -1.2], [36, -1.2], [36, 10.34], [33.49, 10.36],
    [30.02, 14.25], [26.55, 10.36], [25.55, 10.36]], rear)
  for (const x of [25.73, 33.96, 35.58]) {
    box(x - 0.33, -0.33, -0.15, x + 0.33, 11.56, 0.36, trim)
    for (const y of [1.49, 3.13, 6.1, 8.2, 10.22, 11.5]) box(x - 0.4, y, -0.18, x + 0.4, y + 0.15, 0.4, shade)
  }
  for (const x of [26.55, 33.49]) {
    face([[x, 10.36, 0.07], [30.02, 14.25, 0.07], [30.02, 13.82, 0.14], [x, 9.93, 0.14]], shade)
  }
  box(26.34, 5.68, -0.11, 33.57, 5.87, 0.25, shade)
  box(29.24, 4.27, -0.08, 33.52, 4.48, 0.94, iron)
  face([[29.24, 4.47, 0.94], [33.52, 4.47, 0.94], [33.52, 5.52, 0], [29.24, 5.52, 0]], slate, 5)
  cross(f, 30.02, 14.25, -0.03, 1.42)
}
