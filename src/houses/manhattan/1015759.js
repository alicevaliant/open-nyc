import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const ivory = 0xeee6d8, sand = 0xcfc6bc, ash = 0x9a9290, dark = 0x493f42,
  shadow = 0x746b69, slate = 0x514d56, glass = 0x43414a

// Heights above the corner; x along Broadway, d into the lot. Roll the slope
// around both clipped corners before filling the concave interior.
function shell({ face, box }, { edge, shoulder, inner, deck, cornice, fields, cone }) {
  const at = ([x, d], h, i) => [x, Array.isArray(h) ? h[i] : h, -d]
  const eaves = edge.map((_, i) => i < 2 ? 33.14 : 31.18)
  edge.forEach((_, i) => {
    const j = (i + 1) % edge.length
    const strip = (lo, y, hi, h, tint, kind = 0) =>
      face([at(lo[i], y, i), at(lo[j], y, j), at(hi[j], h, j), at(hi[i], h, i)], tint, kind)
    if (i > 2) strip(edge, -0.65, edge, cornice, i < 5 ? sand : 0x987970)
    strip(edge, cornice, shoulder, eaves, i < 5 ? slate : 0x987970)
    strip(shoulder, eaves, inner, deck, i < 5 ? dark : 0x987970, 5)
  })
  const triangles = earcut(inner.flat())
  for (let i = 0; i < triangles.length; i += 3)
    face(triangles.slice(i, i + 3).map(t => at(inner[t], deck)), 0x847a75, 5)
  for (const [x, X, d, D, h] of fields) {
    box(x, deck, -D, X, h - 0.1, -d, 0x968779)
    box(x, h - 0.1, -D, X, h, -d, 0xbdb1a6, 5)
  }
  const [x, d, radius, peak, slope] = cone
  const rim = peak - radius * slope
  const p = (i, h) => [x + radius * Math.cos(i * Math.PI / 12), h, -d + radius * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 24; i++) {
    face([p(i, rim), [x, peak, -d], p(i + 1, rim)], 0x736c68, 5)
    face([p(i, deck), p(i, rim), p(i + 1, rim), p(i + 1, deck)], 0x817066, 0, 0.86 + 0.14 * Math.cos(i * Math.PI / 12))
  }
}

const rect = (l, r, y, h) => [[l, y], [r, y], [r, h], [l, h]]
const panel = ({ face }, l, r, y, h, z, tint) => face(rect(l, r, y, h).map(p => [...p, z]), tint)
const arc = (c, y, r, i) => [c + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]
function archivolt(f, c, y, r, z, breadth = 0.14) {
  for (let i = 0; i < 10; i++) {
    const p = arc(c, y, r, i), q = arc(c, y, r, i + 1)
    f.face([[...p, z], [...q, z], [...q, z - 0.21], [...p, z - 0.21]], shadow)
    f.face([p, q, arc(c, y, r + breadth, i + 1), arc(c, y, r + breadth, i)]
      .map(pt => [...pt, z]), i % 2 ? ivory : sand)
  }
}

// A pierced front wall for each of the three visible faces. Recesses share
// their jambs with a single triangulation, including the arched heads.
function street(f, side, cornice) {
  const { box, face, length: w } = f
  const flat = side === 1, broadway = side === 0, mid = w / 2
  const wall = rect(0, w, -0.65, cornice), holes = []
  function open(l, r, y, h, panes, tint, round = false) {
    const c = (l + r) / 2, a = (r - l) / 2, head = round ? h - a : h
    const outline = rect(l, r, y, head)
    if (round) {
      outline.splice(3, 0, ...Array.from({ length: 9 }, (_, i) => arc(c, head, a, i + 1)))
      archivolt(f, c, head, a, 0.18)
    }
    holes.push(wall.length)
    wall.push(...outline)
    const depth = y < 1 ? -0.44 : -0.24
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]
      face([[...p, 0], [...q, 0], [...q, depth], [...p, depth]], shadow)
      if (i > 0 && i < outline.length - 1)
        face([outline[0], p, q].map(pt => [...pt, depth]), tint)
    })
    for (let i = 1; i < panes; i++) {
      const x = l + i * (r - l) / panes
      box(x - 0.046, y, depth, x + 0.046, head, -0.035, sand)
    }
    const rail = y < 1 ? 3.46 : (y + head) / 2
    panel(f, l, r, rail, rail + 0.047, depth + 0.065, y < 1 ? dark : ash)
    if (y > 1) box(l - 0.07, y - 0.11, -0.11, r + 0.07, y, 0.14, ivory)
  }
  const wide = flat ? [[1.2, 4.1]] : broadway ? [[2.35, 5.3], [11.9, 14.65]] : [[1.15, 4.1], [9.9, 12.85]]
  const narrow = broadway ? [7.63, 9.18] : [7]
  const base = flat ? [[0.98, 4.32]] : broadway ? [[1.48, 5.36], [7, 9.73], [11.52, 14.98]]
    : [[0.72, 2.75], [2.92, 4.58], [5.97, 8.15], [9.43, 13.21]]
  // Keep the mapped Broadway shop on its original backing wall. Its generated
  // 7.5 m frontage occupies x = 8.26–15.76 and supplies its own door and glass.
  for (const [l, r] of base) {
    if (broadway && r > 8) continue
    open(l, r, 0.09, 4.37, r - l > 3 ? 3 : 2, 0x303640)
  }
  if (flat) {
    for (const x of [2.34, 2.94]) box(x, 1, -0.44, x + 0.055, 1.67, -0.29, sand)
    box(1.2, 3.93, -0.42, 4.11, 4.31, -0.16, dark)
  }
  for (const [i, [y, h]] of [[6.61, 9.6], [11.35, 13.96], [15.47, 17.98], [19.75, 21.8]].entries()) {
    if (flat && i === 3) {
      open(2.04, 3.26, y, 22.09, 1, 0x929aa6, true)
      for (const x of [1.53, 3.77]) open(x - 0.32, x + 0.32, y, 21.42, 1, 0x8c94a0, true)
      continue
    }
    for (const [l, r] of wide) {
      open(l, r, y, h, flat && i < 2 ? 2 : 3, flat ? 0x989388 : i === 0 ? 0x56504e : 0x777783)
      box(l - 0.14, h, -0.02, r + 0.14, h + 0.19, 0.18, ash)
      if (!broadway && !flat && i === 0)
        for (let j = 0; j < 6; j++) {
          const x = l + 0.14 + j * (r - l - 0.28) / 5
          box(x, y - 0.55, 0.065, x + 0.105, y, 0.19, shadow)
        }
    }
    if (!flat) for (const x of narrow) {
      const a = broadway ? 0.48 : 0.6
      open(x - a, x + a, y, i === 3 ? 22.05 : h, 1, glass, i === 3)
      if (i !== 3) hood(f, x, h + 0.07, a + 0.31)
    }
  }
  const indices = earcut(wall.flat(), holes)
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(j => [...wall[j], 0]), sand)
  const piers = flat ? [0.28, 0.66, w - 0.66, w - 0.28] : broadway ? [0.4, 1.08, 5.92, 6.37, 10.36, 10.85, 15.4]
    : [0.26, 0.64, 4.92, 5.36, 5.77, 8.49, 8.94, 9.33, w - 0.48]
  for (const x of piers)
    for (const [y, h] of [[0, 4.94], [6.03, 10.55], [11.12, 14.74], [15.24, 18.97], [19.65, 22.83]])
      if (!(broadway && y === 0 && x > 8)) shaft(f, x, y, h)
  for (const [y, h] of [[4.93, 6.03], [10.52, 11.12], [14.72, 15.24], [18.96, 19.65], [22.82, cornice]]) {
    box(0, y, -0.01, w, h, 0.23, sand)
    box(-0.07, y, 0.17, w + 0.07, y + 0.09, 0.32, shadow)
    box(-0.12, h - 0.16, 0.18, w + 0.12, h, 0.47, ivory)
    panel(f, 0, w, h - 0.27, h - 0.17, 0.25, ash)
  }
}

function shaft({ box, face }, x, y, h) {
  // Faceted face of a half column, shadowed on one return.
  const profile = [[-0.145, 0], [-0.145, 0.13], [-0.081, 0.23], [0.081, 0.23], [0.145, 0.13], [0.145, 0]]
  const pt = (i, t) => [x + profile[i][0], t, profile[i][1]]
  for (let i = 0; i < 5; i++)
    face([pt(i, y), pt(i + 1, y), pt(i + 1, h), pt(i, h)], [ash, sand, ivory, sand, ash][i])
  box(x - 0.18, h - 0.17, -0.012, x + 0.18, h, 0.31, ivory)
  box(x - 0.17, y, -0.01, x + 0.17, y + 0.18, 0.26, sand)
}

function hood({ box, face }, x, y, r) {
  box(x - r, y, 0, x + r, y + 0.14, 0.29, shadow)
  for (const sign of [-1, 1]) {
    const t = x + sign * r
    face([[x, y + 0.14, 0.24], [t, y + 0.14, 0.24], [x, y + 0.52, 0.24]], ash)
    face([[x, y + 0.45, 0.31], [t, y + 0.1, 0.31], [t, y + 0.23, 0.31], [x, y + 0.59, 0.31]], ivory)
    box(t - 0.09, y - 0.27, 0.01, t + 0.09, y, 0.22, sand)
  }
}

function attic(f, side) {
  const { box, length: w } = f, c = side === 0 ? 8.39 : 7
  box(0.46, 23.84, -1.24, w - 0.37, 29.27, -0.14, slate)
  const groups = side === 0 ? [[1.75, 5.76], [11.06, 15.17]] : [[0.91, 4.42], [9.55, 13.03]]
  for (const [l, r] of groups) {
    for (const y of [23.96, 26.59]) {
      const h = y + (y < 25 ? 1.96 : 1.61)
      panel(f, l, r, y, h, 0.015, y < 25 ? 0x85848d : glass)
      for (const x of [l, l + 0.79, r - 0.79, r]) box(x - 0.075, y, -0.16, x + 0.075, h, 0.13, ivory)
      for (const t of [y, h]) box(l - 0.18, t - 0.04, -0.17, r + 0.18, t + 0.11, 0.12, sand)
    }
    for (let i = 0; i < 10; i++) {
      const x = l + (r - l) * i / 10
      box(x, 28.52, -0.15, x + 0.145, 28.81, 0.19, ivory)
    }
  }
  box(0.29, 28.8, -0.92, w - 0.33, 29.19, 0.23, ivory)
  box(c - 1.47, 23.84, -1, c + 1.47, 29.51, 0, sand)
  for (const x of [c - 1.36, c + 1.36]) {
    box(x - 0.26, 23.84, -1, x + 0.26, 30.95, 0.23, ivory)
    for (const y of [24, 26.37, 29.1, 30.84]) box(x - 0.36, y, -1.01, x + 0.36, y + 0.21, 0.35, sand)
  }
  panel(f, c - 0.6, c + 0.6, 23.97, 25.46, 0.02, glass)
  archivolt(f, c, 25.46, 0.6, 0.25)
  hood(f, c, 26.09, 0.89)
  panel(f, c - 0.67, c + 0.67, 26.77, 28.03, 0.02, glass)
  for (const x of [c - 0.83, c + 0.83]) shaft(f, x, 24, 26.13)
  for (const x of [1.42, c, w - 1.32]) {
    box(x - 0.67, 29.19, -1.02, x + 0.67, 29.77, -0.27, sand)
    panel(f, x - 0.41, x + 0.41, 29.19, 29.77, -0.25, glass)
    archivolt(f, x, 29.77, 0.42, -0.16, 0.19)
  }
}

function clock(f) {
  const { length: w, box, face } = f, c = w / 2
  box(0.06, 23.84, -3.06, w - 0.06, 31.96, 0.01, slate)
  box(0.25, 31.96, -3.06, w - 0.25, 34.92, -0.42, 0x57535b)
  box(0, 31.62, -1.25, w, 32.07, 0.34, ivory)
  for (let i = 0; i < 16; i++) {
    const x = 0.16 + i * (w - 0.32) / 15
    box(x, 32.06, 0, x + 0.046, 32.74, 0.059, dark)
  }
  box(0.1, 32.58, -0.02, w - 0.1, 32.65, 0.09, dark)
  for (const k of [-1, 1]) {
    const p = c + k * 1.98
    face([[p, 23.84, 0.024], [p + k * 0.23, 23.84, 0.024], [c + k * 1.25, 31.7, 0.024], [c + k * 1.03, 31.7, 0.024]], ivory)
    const x = c + k * 0.53
    panel(f, x - 0.36, x + 0.36, 23.96, 25.68, 0.07, 0x929298)
    archivolt(f, x, 25.68, 0.36, 0.36)
    shaft(f, c + k * 1.18, 23.9, 26.44)
    hood(f, x, 26.38, 0.97)
  }
  shaft(f, c, 23.9, 26.44)
  panel(f, c - 0.39, c + 0.39, 26.84, 27.74, 0.05, 0x868693)
  archivolt(f, c, 27.74, 0.39, 0.31)
  hood(f, c, 28.22, 0.86)
  const dial = (i, r, z) => [c + r * Math.sin(i * Math.PI / 12), 29.69 + r * Math.cos(i * Math.PI / 12), z]
  for (let i = 0; i < 24; i++) {
    face([dial(i, 0.73, 0.32), dial(i + 1, 0.73, 0.32), dial(i, 0, 0.32)], ivory)
    face([dial(i, 0.73, 0.32), dial(i + 1, 0.73, 0.32), dial(i + 1, 1, 0.07), dial(i, 1, 0.07)], i % 2 ? sand : ivory)
    if (!(i % 2)) face([dial(i - 0.22, 0.65, 0.34), dial(i + 0.22, 0.65, 0.34), dial(i, 0.5, 0.34)], dark)
  }
  for (const i of [3, 20]) face([dial(i + 6, 0.06, 0.36), dial(i - 6, 0.06, 0.36), dial(i, 0.53, 0.36)], dark)
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  for (let i = 0; i < 5; i++) {
    const f = rowFrame(batch, ring[i], ring[i + 1], -0.68)
    if (i === 0) shell(f, fit)
    if (i < 3) {
      street(f, i, fit.cornice)
      if (i === 1) clock(f)
      else attic(f, i)
    } else {
      if (i === 3) {
        f.box(0.41, 30.6, -3.74, f.length - 0.41, 34.79, -0.65, slate)
        f.box(0.24, 31.47, -1.16, f.length - 0.24, 31.86, -0.36, ivory)
      }
      // Continue the silhouette, not the openings, around the cropped return.
      for (const y of [5.87, 10.96, 15.08, 19.49, 23.68])
        f.box(0, y, -0.01, f.length, y + 0.16, 0.44, ivory)
    }
  }
}
