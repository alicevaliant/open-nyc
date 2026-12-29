import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

function plan(ring) {
  const [[a, b], [c, d]] = ring
  const s = TILE / 4096 / Math.hypot(c - a, d - b)
  return ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * s,
    ((x - a) * (d - b) - (z - b) * (c - a)) * s,
  ])
}

const limestone = 0xccb18a, pale = 0xe0c89f, shadow = 0x967453, stone = 0xb69a74
const glass = 0x506065, iron = 0x383536, copper = 0x678478, slate = 0x565154

// Connect corresponding breaks of the notched plan to the two inset roof
// contours. Only the long West Street slope is measured as a plane.
function shell(f, { ring, fit: { pitch, deck } }) {
  const { face, box } = f
  const [d, spring, slope, ridge] = pitch
  const back = d + (ridge - spring) / slope
  const outer = plan(ring)
  const foot = [[4, d], [44, d], [46, 6], [51, 26.9], [50, 27.8], [35, 28],
    [35, 16.4], [17.5, 16.4], [17.5, 32], [10, 32], [9.1, 31], [2.9, 6]]
  const crest = [[7.2, back], [41.9, back], [43.5, 8.8], [47.2, 24.1], [46.8, 24.8], [38.2, 25],
    [38.2, 13.5], [14.7, 13.5], [14.7, 29.1], [12.8, 29.1], [12, 28.5], [6.8, 8.9]]
  function band(lo, y, hi, h, color, start = 0) {
    const point = ([x, depth], height) => [x, height, -depth]
    for (let i = start; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      face([point(lo[i], y), point(lo[j], y), point(hi[j], h), point(hi[i], h)], color)
    }
  }
  band(outer, -0.52, outer, deck, stone, 1)
  band(outer, deck, foot, deck, slate)
  band(foot, deck, foot, spring, iron)
  band(foot, spring, crest, ridge, slate)
  const triangles = earcut(crest.flat())
  for (let i = 0; i < triangles.length; i += 3)
    face(triangles.slice(i, i + 3).map(j => [crest[j][0], ridge, -crest[j][1]]), slate, 5)
  for (let x = 7.3; x < 41.7; x += 0.78)
    face([[x, spring, -d + 0.04], [x + 0.073, spring, -d + 0.04],
      [x + 0.073, ridge, -back + 0.04], [x, ridge, -back + 0.04]], iron)
  box(7, ridge - 0.16, -back - 0.23, 42, ridge + 0.42, -back + 0.2, shadow)
  box(14, 88, -17, 26, 98.06, -12, 0x716866)
  box(37, 89, -24, 46, 95.4, -17, 0x716866)
}

function dormers({ box, face, length: w }, { axes, deck }) {
  for (const [i, x] of axes.entries()) {
    const end = i === 0 || i === 8
    const t = end ? 86 : 87.15
    const d = end ? 0.21 : -1.53
    box(x - 1.63, deck, -5.8, x + 1.63, t, d, limestone)
    for (const u of end ? [x] : [x - 0.65, x + 0.65]) {
      box(u - 0.51, deck + 0.14, d, u + 0.51, deck + 2.17, d + 0.08, iron)
      box(u - 0.4, deck + 0.19, d + 0.07, u + 0.4, deck + 1.72, d + 0.1, glass, 9.375)
    }
    if (end) {
      for (const dx of [-1.28, 0, 1.28]) box(x + dx - 0.28, t, -1.46, x + dx + 0.28, t + 0.85, d, pale)
    } else {
      const a = [x - 1.95, t, d + 0.16], b = [x + 1.95, t, d + 0.16], c = [x, t + 1.45, d + 0.16]
      face([a, b, c], shadow)
      for (const p of [a, b]) {
        const lift = ([u, y, z]) => [u, y + 0.21, z]
        face([p, lift(p), lift(c), c], pale)
        face([p, c, [x, t + 1.45, -5.85], [p[0], t, -5.85]], stone)
      }
      box(x - 0.31, t, d, x + 0.31, t + 0.68, d + 0.22, pale)
      if (i > 1) {
        const u = (axes[i - 1] + x) / 2
        box(u - 0.56, 86, -6.2, u + 0.56, 89.13, -4.83, iron)
        box(u - 0.42, 86.45, -4.84, u + 0.42, 88.59, -4.79, glass, 9.375)
      }
    }
  }
  box(0, deck - 0.26, 0, w, deck, 0.57, pale)
}

// Open one shaft of masonry per light and put the spandrels inside it.
function cut(f, lights, y, top, liner) {
  const { face } = f
  let prev = 0
  for (const [x, r] of lights) {
    const l = x - r, right = x + r
    panel(f, prev, y, l, top, 0, limestone)
    prev = right
    const corners = [[l, y], [right, y], [right, top], [l, top]]
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, -0.34], [...a, -0.34]], i ? shadow : pale)
    }
    liner(x, r)
  }
  panel(f, prev, y, f.length, top, 0, limestone)
}

function shaft(f, { axes, shaft: [base, pitch, height] }) {
  const lights = axes.flatMap((x, i) => i === 0 || i === 8 ? [[x, 0.64]] : [[x - 0.89, 0.67], [x + 0.89, 0.67]])
  function row(y, levels, h) {
    cut(f, lights, y, y + pitch * (levels - 1) + h, (x, r) => {
      for (let i = 0; i < levels; i++) {
        const sill = y + i * pitch, top = sill + h
        panel(f, x - r, sill, x + r, top, -0.34, glass, 9.375)
        panel(f, x - r, sill + 1.03, x + r, sill + 1.125, -0.26, iron)
        panel(f, x - r, top - 0.125, x + r, top, -0.29, iron)
        if (i < levels - 1) {
          panel(f, x - r, top, x + r, sill + pitch, -0.17, stone)
          panel(f, x - r, top + 0.25, x + r, top + 0.37, -0.13, shadow)
          panel(f, x - r, sill + pitch - 0.15, x + r, sill + pitch, -0.08, pale)
          for (const [v, z] of [[top, -0.17], [sill + pitch, -0.08]])
            f.face([[x - r, v, z], [x + r, v, z], [x + r, v, -0.34], [x - r, v, -0.34]], shadow)
        }
      }
    })
  }
  row(10.83, 1, 2.35)
  row(base, 13, height)
  row(61.81, 1, 2.42)
  const solid = (l, h) => panel(f, 0, l, f.length, h, 0, limestone)
  solid(9.08, 10.83)
  solid(13.18, base)
  solid(base + pitch * 12 + height, 61.81)
  solid(64.23, 66.51)
  for (let i = 1; i < axes.length; i++) {
    const x = (axes[i - 1] + axes[i]) / 2
    f.box(x - 0.54, 14.27, -0.06, x + 0.54, 60.58, 0.22, limestone)
    for (const u of [x - 0.48, x + 0.48]) f.box(u - 0.083, 14.27, 0.19, u + 0.083, 60.4, 0.32, pale)
    for (const y of [14.11, 60.32, 64.96]) f.box(x - 0.68, y, 0, x + 0.68, y + 0.37, 0.43, pale)
  }
}

function arcade(f, axes, base, spring, top, type) {
  const { face, box } = f
  const crown = type === 'crown', small = type === 'attic'
  const lights = axes.flatMap((x, i) => {
    const end = i === 0 || i === 8
    if (small) return (end ? [-0.65, 0.65] : [-1.29, 0, 1.29]).map(dx => [x + dx, 0.48])
    return [[x, end ? 0.78 : 1.72]]
  })
  cut(f, lights, base, top, (x, r) => {
    const arc = (i, extra, z) => {
      const a = Math.PI * i / 8
      return [x + (r + extra) * Math.cos(a), spring + (top - spring + extra) * Math.sin(a), z]
    }
    for (let i = 0; i < 8; i++) {
      const a = arc(i, 0, 0), b = arc(i + 1, 0, 0)
      const fill = [a, b]
      if (i !== 3) fill.push([b[0], top, 0])
      if (i !== 4) fill.push([a[0], top, 0])
      face(fill, limestone)
      const u = arc(i, 0, -0.34), v = arc(i + 1, 0, -0.34)
      face([a, b, v, u], shadow)
      face([[x, spring, -0.34], u, v], glass, 9.375)
      face([a, b, arc(i + 1, 0.19, 0.23), arc(i, 0.19, 0.23)], i % 2 ? pale : stone)
    }
    const l = x - r, right = x + r
    panel(f, l, base, right, spring, -0.34, glass, 9.375)
    if (small) {
      panel(f, l, base + 1.03, right, base + 1.14, -0.25, iron)
      return
    }
    const frame = crown ? copper : iron
    for (const y of crown ? [68.58, 72.23] : [3.21, 5.6]) {
      panel(f, l, y, right, y + 0.97, -0.19, frame)
      panel(f, l, y + 0.34, right, y + 0.47, -0.16, crown ? 0x405752 : 0x232221)
    }
    if (r > 1) for (const u of [x - 0.65, x + 0.65]) box(u - 0.076, base, -0.34, u + 0.076, top - 0.17, -0.116, frame)
    for (const y of crown ? [67.48, 70.93, 74.58] : [2.48, 7.42]) panel(f, l, y, right, y + 0.11, -0.24, iron)
    if (crown) for (const u of [l - 0.24, right + 0.24]) {
      box(u - 0.094, base, -0.05, u + 0.094, spring, 0.21, pale)
      for (let j = 0; j < 13; j++) panel(f, u - 0.08, base + 0.69 * j, u + 0.08, base + 0.69 * j + 0.29, 0.23, shadow)
    }
  })
}

function front(f, fit) {
  const { box, length: w } = f
  const { axes, deck } = fit
  panel(f, 0, -0.52, w, 0.1, 0, shadow)
  arcade(f, axes, 0.1, 8.28, 9.08, 'base')
  shaft(f, fit)
  arcade(f, axes, 66.51, 75.51, 76.54, 'crown')
  panel(f, 0, 76.54, w, 78.67, 0, stone)
  arcade(f, axes, 78.67, 81.55, 82.16, 'attic')
  panel(f, 0, 82.16, w, deck, 0, limestone)
  const x = axes[4]
  for (const u of [x - 2.23, x + 2.23]) {
    box(u - 0.27, 0, -0.04, u + 0.27, 9.15, 0.47, pale)
    box(u - 0.42, 8.61, -0.07, u + 0.42, 9.48, 0.61, shadow)
  }
  box(x - 1.95, 3.11, -0.32, x + 1.95, 3.37, 1.05, iron)
  for (const [y, h, d] of [[9.95, 10.34, 0.39], [14, 14.33, 0.41], [60.86, 61.26, 0.32],
    [65.68, 66.24, 0.54], [77.89, 78.26, 0.41], [82.49, 82.82, 0.48]]) {
    box(0, y, -0.05, w, h, d, pale)
    box(0, y - 0.23, -0.08, w, y, d * 0.74, shadow)
    for (let u = 0.14; u < w - 0.2; u += 0.56) panel(f, u, y - 0.24, u + 0.24, y + 0.02, d * 0.86, pale)
  }
}

export function draw(batch, spec) {
  const { ring: [a, b], fit } = spec
  const f = rowFrame(batch, a, b, -0.68)
  shell(f, spec)
  front(f, fit)
  dormers(f, fit)
}
