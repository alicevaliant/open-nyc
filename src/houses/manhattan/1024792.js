import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const brick = 0xa77f65, light = 0xbf987b, sill = 0x836352, shade = 0x70564d
const iron = 0x303238, glazing = 0x48515b, brass = 0xc19b70, copper = 0x7a8d80
const tangent = 19.6, radius = 3.6, step = 13.55

// Roof outlines in local x and inward distance. Omit faces drawn by the street front.
function volume({ face }, outline, low, high, color, skip = 0, roofColor = 0x817974) {
  const vertices = outline.map(([x, d]) => [x, high, -d])
  const ids = earcut(outline.flat())
  for (let i = 0; i < ids.length; i += 3)
    face([vertices[ids[i]], vertices[ids[i + 1]], vertices[ids[i + 2]]], roofColor, 5)
  const base = ([x, , z]) => [x, low, z]
  for (let i = skip; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length]
    face([base(a), base(b), b, a], color)
  }
}

function mass(f) {
  volume(f, [[-0.29, 6.4], [26.9, 6.4], [26.73, 27.34], [15.39, 27.24], [15.25, 30.27],
    [-0.14, 29.98], [-3.82, 26.37], [-3.98, 11.77], [-0.55, 12.13]], -0.51, 15.75, sill)
  volume(f, [[-3.7, 12.55], [0.4, 12.55], [14.05, 26.4], [10.2, 29.85], [5, 29.8],
    [-3.63, 21.2]], 15.74, 19.67, shade)
  volume(f, [[0.45, 20.2], [3.15, 17.55], [7.3, 21.6], [4.7, 24.3]], 19.65, 22.76, sill)
  volume(f, [[0, 0], [step, 0], [step, 6.4], [-0.29, 6.4]], -0.51, 18.86, sill, 1)
  volume(f, [[step, 0], [tangent, 0], [tangent, 6.4], [step, 6.4]], -0.51, 20.7, brick, 1)
}

function opening(f, x, l, r, y, h, low, high) {
  const { box, face } = f, a = x - 0.37, b = x + 0.37
  panel(f, l, low, a, high, 0, brick)
  panel(f, b, low, r, high, 0, brick)
  panel(f, a, low, b, y, 0, brick)
  panel(f, a, h, b, high, 0, brick)
  for (const k of [a, b]) face([[k, y, 0], [k, y, -0.21], [k, h, -0.21], [k, h, 0]], shade)
  face([[a, h, 0], [b, h, 0], [b, h, -0.21], [a, h, -0.21]], shade)
  panel(f, a, y, b, h, -0.21, iron)
  panel(f, a + 0.055, y, b - 0.055, h - 0.07, -0.19, glazing, 9.375)
  panel(f, a, (h + y) / 2, b, (h + y) / 2 + 0.07, -0.14, iron)
  box(a - 0.045, y - 0.09, -0.225, b + 0.045, y, 0.07, sill)
}

function header({ face }, l, r, h) {
  function point(i, dy, z = 0.036) {
    const t = i / 16
    return [l + (r - l) * t, h + (r - l) * 0.67 * t * (1 - t) + dy, z]
  }
  // Turn the two raised bands back into the masonry along both curves and at the feet.
  for (const [lo, hi] of [[0, 0.14], [0.17, 0.22]]) {
    for (let i = 0; i < 16; i++) {
      const j = i + 1, color = lo ? sill : i % 2 ? light : 0xb28b70
      face([point(i, lo), point(j, lo), point(j, hi), point(i, hi)], color)
      face([point(i, lo, 0), point(j, lo, 0), point(j, lo), point(i, lo)], shade)
      face([point(i, hi), point(j, hi), point(j, hi, 0), point(i, hi, 0)], color)
    }
    for (const i of [0, 16]) face([point(i, lo), point(i, hi), point(i, hi, 0), point(i, lo, 0)], sill)
  }
}

function eaves(f, l, r, y) {
  const { box, face } = f
  box(l, y - 0.16, -0.14, r, y + 0.18, 0.19, sill)
  face([[l, y - 0.11, 0.19], [r, y - 0.11, 0.19], [r, y + 0.24, 0.72], [l, y + 0.24, 0.72]], copper)
  panel(f, l, y + 0.18, r, y + 0.24, 0.19, copper)
  // Close the exposed ends of each sloping eave at the step in the roof.
  for (const x of [l, r])
    face([[x, y - 0.11, 0.19], [x, y + 0.24, 0.72], [x, y + 0.24, 0.19]], copper, 0, 0.82)
  for (let a = l + 0.07; a < r - 0.07; a += 0.26)
    face([[a, y - 0.12, 0.19], [a + 0.042, y - 0.12, 0.19], [a + 0.042, y + 0.23, 0.73], [a, y + 0.23, 0.73]], iron)
  box(l, y + 0.24, -0.18, r, y + 0.43, 0.76, copper)
  box(l, y + 0.43, -0.2, r, y + 0.5, 0.8, 0xb4bcaa)
  for (let a = l + 0.1; a < r; a += 1.5) box(a, y + 0.5, 0.01, a + 0.05, y + 1.28, 0.08, iron)
  for (const h of [y + 0.87, y + 1.26]) box(l, h, 0.01, r, h + 0.052, 0.08, iron)
}

function corbel({ box }, x) {
  for (let i = 0; i < 4; i++) {
    const y = 13.69 + i * 0.112, r = 0.07 + i * 0.05
    box(x - r, y, -0.04, x + r, y + 0.112, 0.13 + i * 0.067, sill)
  }
}

function street(f, openings) {
  const { box, face } = f
  for (const [i, [sillY, head, axes]] of openings.entries()) {
    const [l, r, h] = i ? [step, tangent, 20.7] : [0, step, 18.86]
    for (const [j, x] of axes.entries()) {
      const left = j ? (axes[j - 1] + x) / 2 : l
      const right = j + 1 < axes.length ? (x + axes[j + 1]) / 2 : r
      opening(f, x, left, right, sillY, head, 15.6, h)
    }
    eaves(f, l, r, h)
  }
  // The lower row reads 2–1–2–1–2; no head pattern is recorded for the higher trio.
  const west = openings[0][2]
  for (const [l, r] of [[1.96, 4.23], [6.26, 8.38], [10.44, 12.8]]) header(f, l, r, 17.52)
  for (const x of [west[2], west[5]]) header(f, x - 0.58, x + 0.58, 17.52)
  panel(f, 0, 3.28, tangent, 15.6, 0, brick, brickFace)
  for (const [y, h, z, color] of [[14.12, 14.24, 0.31, light], [14.24, 14.38, 0.12, sill],
    [15.44, 15.61, 0.2, shade], [15.61, 15.69, 0.25, light], [15.69, 15.76, 0.13, sill]])
    box(0, y, -0.08, tangent, h, z, color)
  for (let x = 0.3; x < tangent; x += 0.62) corbel(f, x)
  // Shallow diamond fields in the largely blind middle storey.
  for (let i = 0; i < 6; i++) {
    const l = 0.35 + i * 3.18
    box(l, 4.31, -0.1, l + 0.27, 14.08, 0.078, light)
    for (let j = 0; j < 4; j++) {
      const x = l + 0.69 + j * 0.667
      for (let k = 0; k < 11; k++) {
        const y = 5.82 + k * 0.72
        face([[x - 0.307, y, 0.016], [x, y - 0.33, 0.016], [x + 0.307, y, 0.016], [x, y + 0.33, 0.016]], 0x9e775f, brickFace)
      }
    }
  }
}

// One short chord per window. Keep the same joints through the cap, stairs and door recess.
function chord(f, a, b) {
  const [x, d] = a, dx = b[0] - x, dz = d - b[1], w = Math.hypot(dx, dz)
  function face(points, ...args) {
    f.face(points.map(([s, y, z]) => [x + (s * dx - z * dz) / w, y, -d + (s * dz + z * dx) / w]), ...args)
  }
  function box(l, y, z, r, h, p, color, kind) {
    const side = t => [[l, y, t], [r, y, t], [r, h, t], [l, h, t]]
    const u = side(z), v = side(p)
    face(v, color, kind)
    face(u, color, kind, 0.78)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([u[i], u[j], v[j], v[i]], color, kind, i === 0 ? 0.52 : 0.83)
    }
  }
  return { face, box, length: w }
}

function arc(i, z = 0) {
  const a = i * Math.PI / 16
  return [tangent + (radius + z) * Math.sin(a), radius - (radius + z) * Math.cos(a)]
}

// Independent projecting boxes leave open wedges between adjacent chords.
// Share radial joints, including the exposed underside and both end returns.
function cornerBands(f, edges) {
  const bands = [[14.14, 14.28, 0.18, light], [15.55, 15.76, 0.13, sill],
    [15.76, 15.84, 0.19, light], [16.84, 16.95, 0.09, sill], [18.17, 18.27, 0.12, light],
    [20.46, 20.62, 0.11, sill], [21.23, 21.36, 0.08, light], [22, 22.15, 0.12, sill]]
  for (const [i, [y, h, z, color]] of bands.entries()) {
    const below = bands[i - 1], capped = bands[i + 1]?.[0] !== h
    const joints = edges.map(t => {
      const [x, d] = arc(t, z), [a, b] = arc(t)
      // Where courses touch only the projecting lip has an exposed underside.
      const [u, v] = below?.[1] === y ? arc(t, below[2]) : [a, b]
      return [[a, y, -b], [x, y, -d], [x, h, -d], [a, h, -b], [u, y, -v]]
    })
    for (let j = 1; j < joints.length; j++) {
      const a = joints[j - 1], b = joints[j]
      f.face([a[4], b[4], b[1], a[1]], color, 0, 0.52)
      f.face([a[1], b[1], b[2], a[2]], color)
      if (capped) f.face([a[2], b[2], b[3], a[3]], color, 0, 0.83)
    }
    for (const end of [joints[0], joints.at(-1)]) f.face(end.slice(0, 4), color, 0, 0.83)
  }
}

function corner(f) {
  const edges = [0, 1.28, 2.72, 3.28, 4.72, 5.28, 6.72, 8]
  const path = edges.map(i => arc(i))
  cornerBands(f, edges)
  volume(f, [...path, [23.2, 6.4], [tangent, 6.4]], -0.51, 22.15, sill, 7)
  // Alternate full chords for piers and for windows, centred on the three visible axes.
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], b = edges[i], section = chord(f, arc(a), arc(b))
    const w = section.length, x = w / 2
    if (i % 2 === 0) {
      opening(section, x, 0, w, 15.87, 16.78, 14.2, 17.6)
      opening(section, x, 0, w, 18.33, 19.92, 17.6, 22.15)
    } else panel(section, 0, 14.2, w, 22.15, 0, brick)
    panel(section, 0, 3.31, w, 14.2, 0, light)
    for (let j = 0; j < 28; j++) {
      const y = 4.91 + j * 0.318
      panel(section, 0, y, w, y + 0.017, 0.01, 0xa58068)
    }
    corbel(section, x)
    if (i === 1 || i === 7) panel(section, 0, -0.51, w, 3.31, 0, sill)
    else {
      panel(section, 0, 0.27, w, 3.31, -0.32, brass)
      panel(section, 0.04, 0.49, w - 0.04, 2.69, -0.28, 0xc69968, 9.25)
      panel(section, 0.04, 2.77, w - 0.04, 3.21, -0.28, 0xffe6b5, 9.25)
      section.box(-0.065, 0.26, -0.35, 0.04, 3.31, -0.13, brass)
      section.box(w - 0.04, 0.26, -0.35, w + 0.065, 3.31, -0.13, brass)
      if (i % 2 === 0) {
        section.box(w - 0.19, 1.12, -0.3, w - 0.16, 1.66, -0.18, iron)
        section.box(0, 0.77, -0.3, w, 0.82, -0.25, brass)
      }
      if (i === 2 || i === 6) {
        const k = i === 2 ? 0 : w
        section.face([[k, 0.27, 0], [k, 0.27, -0.34], [k, 3.31, -0.34], [k, 3.31, 0]], sill)
      }
      section.face([[0, 3.31, 0], [0, 3.31, -0.34], [w, 3.31, -0.34], [w, 3.31, 0]], sill)
    }
    section.box(0, 22.15, -0.2, 0.047, 23.2, -0.15, iron)
    section.box(0, 23.15, -0.2, w, 23.2, -0.15, iron)
  }
  for (const [z, y, h] of [[0.66, -0.51, 0.145], [0.34, 0.14, 0.29]]) {
    const points = edges.slice(1, -1).map(i => arc(i, z))
    volume(f, points.concat([arc(6.72, -0.48), arc(1.28, -0.48)]), y, h, light, 0, 0xcdb99b)
  }
}

function doors(f) {
  const { box } = f
  panel(f, 0, -0.51, tangent, 3.28, 0, sill)
  for (const l of [4.08, 8.5, 12.92]) {
    box(l, 0, -0.06, l + 3.84, 3.14, 0.085, iron)
    for (let i = 0; i < 4; i++) {
      const a = l + 0.075 + 0.94 * i
      panel(f, a, 0.19, a + 0.86, 2.46, 0.12, 0x886955, 9.25)
      panel(f, a, 2.55, a + 0.86, 3, 0.12, glazing, 9.375)
      box(a, 0.94, 0.1, a + 0.86, 1.02, 0.16, brass)
    }
  }
}

function marquee({ box }) {
  box(4.01, 3.47, -0.14, 22.96, 4.41, 4.61, iron)
  box(19.62, 3.47, -3.28, 23, 4.41, -0.14, iron)
  box(4.03, 4.32, 4.54, 23, 4.96, 4.66, 0x4b4740)
  box(4, 4.94, 4.45, 23, 5.06, 4.7, copper)
  box(4, 3.42, 4.25, 23, 3.57, 4.72, brass)
  box(22.89, 3.42, -2.9, 23.06, 3.57, 4.68, brass)
  box(22.92, 4.31, -2.9, 23.04, 5.02, 4.58, 0x4b4740)
  for (let z = -2.77; z < 4.6; z += 0.48)
    box(23.02, 3.45, z, 23.1, 3.55, z + 0.1, 0xffdfaa, 9)
  for (let x = 4.19; x < 22.95; x += 0.48) {
    box(x, 3.45, 4.69, x + 0.097, 3.55, 4.75, 0xffdfaa, 9)
    for (const z of [1.03, 2.62, 4.02]) box(x, 3.41, z, x + 0.13, 3.48, z + 0.13, 0xffe3a8, 9)
  }
}

export function draw(batch, { ring: [a, b], fit }) {
  const f = rowFrame(batch, a, b, -0.68)
  mass(f)
  street(f, fit.openings)
  corner(f)
  doors(f)
  batch.overhang(() => marquee(f))
}
