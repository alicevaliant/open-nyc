import { archHead } from '../../kit/arches.js'
import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const brick = 0x876654, limestone = 0xd4ccbd, light = 0xeee6d7, shadow = 0x988877
const roof = 0x786f68, bronze = 0x433938, glass = 0x58616a, black = 0x25232a

// Front lean-to, transverse ridge, flat rear and lower service roofs.
// Each strip includes its party walls. The notch at the left is open.
function shell({ face, length: w }, { ring, fit }) {
  const [[a, b], [c, d]] = ring
  const scale = w / ((c - a) ** 2 + (d - b) ** 2)
  const corners = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * scale,
    ((x - a) * (d - b) - (z - b) * (c - a)) * scale,
  ])
  const [, , end, back, step, notch, inner, lip] = corners
  const right = (t) => [w + (end[0] - w) * t / end[1], t]
  const at = ([x, t], h) => [x, h, -t]
  const low = (p) => at(p, -0.65)
  function wall(p, q, hp, hq = hp) {
    face([low(p), low(q), at(q, hq), at(p, hp)], brick, 0, 0.83)
  }
  function strip(p, q, r, s, y, h, u, v) {
    face([at(p, y), at(q, h), at(r, u), at(s, v)], roof, 5)
  }
  const front = [-0.2, 6.8], start = [0, 0]
  const knee = [5.48, 6.8]
  strip(start, [5.48, 0], knee, front, 37.68, 37.68, 40.1, 38.0166)
  strip([5.48, 0], [w, 0], right(6.8), knee, 37.68, 37.68, 40.1, 40.1)
  wall(front, start, 38.0166, 37.68)
  wall([w, 0], right(6.8), 37.68, 40.1)
  const rise = ([x]) => 38.09 + 0.367 * x
  const crest = (p) => [18.47, p[1]]
  for (const [p, q] of [[front, lip], [inner, notch]]) {
    const a = right(p[1]), b = right(q[1])
    strip(p, crest(p), crest(q), q, rise(p), fit.ridge, fit.ridge, rise(q))
    strip(crest(p), a, b, crest(q), fit.ridge, 40.16, 40.16, fit.ridge)
    wall(q, p, rise(q), rise(p))
    wall(a, b, 40.16)
  }
  // Join the two ridge planes along the short jog into the court.
  strip(lip, crest(lip), crest(inner), inner, rise(lip), fit.ridge, fit.ridge, rise(inner))
  strip(crest(lip), right(lip[1]), right(inner[1]), crest(inner), fit.ridge, 40.16, 40.16, fit.ridge)
  wall(inner, lip, rise(inner), rise(lip))
  for (const [p, y] of [[front, 40.1], [notch, fit.rear]]) {
    const c = crest(p), r = right(p[1])
    if (p === front) face([at(knee, y), at(c, y), at(c, fit.ridge)], brick)
    else face([at(p, y), at(c, y), at(c, fit.ridge), at(p, rise(p))], brick)
    face([at(c, y), at(r, y), at(r, 40.16), at(c, fit.ridge)], brick)
  }
  const cut = [5.6, notch[1]], mid = [5.6, 53.4], left = [-0.48, 53.4]
  face([at(step, 33.66), at(notch, 33.66), at(cut, 33.66)], roof, 5)
  strip(step, cut, mid, left, 33.66, 33.66, 33.66, 33.66)
  wall(step, notch, 33.66)
  wall(left, step, 33.66)
  wall(notch, cut, fit.rear)
  wall(mid, cut, fit.rear)
  strip(cut, right(notch[1]), right(53.4), mid, fit.rear, fit.rear, fit.rear, fit.rear)
  wall(right(notch[1]), right(53.4), fit.rear)
  wall(right(53.4), mid, fit.rear)
  strip(left, right(53.4), end, back, 33.66, 33.66, 32.9, 32.9)
  wall(right(53.4), end, 33.66, 32.9)
  wall(end, back, 32.9)
  wall(back, left, 32.9, 33.66)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box, length: w } = f
  shell(f, spec)
  const holes = [[], []]
  function panel(l, y, r, t, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
  }
  const arc = (x, y, r, i) => [x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12)]
  function band(x, y, r, width, z, color) {
    const pt = (i, radius) => [...arc(x, y, radius, i), z]
    for (let i = 0; i < 12; i++)
      face([pt(i, r), pt(i, r + width), pt(i + 1, r + width), pt(i + 1, r)], color)
  }
  // A single stone field spans two lights; follow their heads back to the spring line.
  function galleryHead(x) {
    const spring = 26.85, outline = []
    for (let i = 0; i <= 12; i++) outline.push(arc(x, spring, 1.02, i))
    for (const a of [x - 0.47, x + 0.47])
      for (let i = 12; i >= 0; i--) outline.push(arc(a, spring, 0.47, i))
    const indices = earcut(outline.flat())
    for (let i = 0; i < indices.length; i += 3)
      face(indices.slice(i, i + 3).map(n => [...outline[n], 0.12]), limestone, 0, 0.87)
    archHead(f, { x, spring, radius: 1.02, segments: 12 }, ({ band }) => {
      band(0, 0.12, 0.14, 0.26, light)
      band(0.14, 0.26, 0.35, 0.39, shadow)
      band(0.35, 0.39, 0.51, 0.39, light)
      band(0.51, 0.39, 0.51, 0, limestone)
    })
  }
  function opening(x, y, h, radius, rounded, depth = 0.23, color = glass, lip = 0) {
    const l = x - radius, r = x + radius
    const loop = [[l, y], [r, y], [r, h]]
    if (rounded) for (let i = 1; i < 12; i++) loop.push(arc(x, h, radius, i))
    loop.push([l, h])
    holes[+(y >= 12)].push(loop)
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % loop.length]
      face([[...p, lip], [...q, lip], [...q, -depth], [...p, -depth]], shadow)
      face([[...p, -depth], [...q, -depth], [x, (y + h) / 2, -depth]], color, 9.375)
    }
    panel(l, h - 0.075, r, h, 0.012 - depth, bronze)
    panel(l, (h + y) / 2, r, (h + y) / 2 + 0.085, 0.012 - depth, bronze)
  }
  // The photograph shows dark rectangles at the ends, not a row of glazed holes.
  for (const x of [7.86, 24.82]) box(x - 0.31, 7.43, 0, x + 0.31, 8.73, 0.18, bronze)
  for (const x of spec.fit.axes) {
    opening(x, 0.015, 4.63, 1.12, true, 0.55, 0x5b4740)
    band(x, 4.63, 1.12, 0.31, 0.06, light)
    box(x - 0.18, 5.69, 0, x + 0.18, 6.32, 0.19, limestone)
    for (const s of [-1, 0, 1]) panel(x + s * 0.99 - 0.052, 0.02, x + s * 0.99 + 0.052, 4.56, -0.47, bronze)
    const p = x - 2
    box(p - 0.41, 7.57, 0, p + 0.41, 9.12, 0.19, shadow)
    box(p - 0.29, 7.72, 0.18, p + 0.29, 9.08, 0.27, limestone)
    box(p - 0.46, 8.99, 0, p + 0.46, 9.19, 0.31, light)
    opening(x, 12.4, 14.44, 0.53, true)
    band(x, 14.44, 0.53, 0.21, 0.075, light)
    for (const s of [-1, 1]) {
      const p = x + s * 0.71
      box(p - 0.13, 12.34, -0.01, p + 0.13, 15.14, 0.14, limestone)
    }
    box(x - 0.97, 15.1, 0, x + 0.97, 15.31, 0.26, light)
    for (const y of [16.06, 19.51]) {
      opening(x, y, y + 1.88, 0.525, false)
      box(x - 0.62, y - 0.13, 0, x + 0.62, y, 0.14, limestone)
    }
    for (const s of [-1, 1]) {
      const a = x + s * 0.47
      opening(a, 23.43, 26.85, 0.39, true, 0.23, glass, 0.12)
      band(a, 26.85, 0.39, 0.08, 0.12, light)
      const jamb = x + s * 1.02
      box(jamb - 0.16, 23.36, 0, jamb + 0.16, 26.85, 0.22, limestone)
      const cap = x + s * 1.2
      box(cap - 0.34, 26.6, 0, cap + 0.34, 26.85, 0.4, light)
    }
    galleryHead(x)
    box(x - 0.068, 23.4, 0, x + 0.068, 26.85, 0.16, light)
    box(x - 1.45, 22.22, 0, x + 1.45, 22.43, 0.72, shadow)
    for (const s of [-1, 1]) {
      const end = x + s * 1.29
      box(end - 0.09, 22.43, 0, end + 0.09, 23.28, 0.5, limestone)
    }
    box(x - 1.38, 22.43, 0.5, x + 1.38, 23.28, 0.7, light)
    box(x - 1.48, 23.28, 0, x + 1.48, 23.43, 0.77, light)
    for (const off of [-0.96, -0.32, 0.32, 0.96]) {
      panel(x + off - 0.25, 22.54, x + off + 0.25, 23.17, 0.71, shadow)
      panel(x + off - 0.17, 22.62, x + off + 0.17, 23.09, 0.72, limestone)
    }
    opening(x, 33.64, 34.74, 0.5, false)
  }
  for (let i = 0; i < 9; i++) opening(8.15 + i * 2, 31.05, 31.92, 0.29, false)
  for (let i = 0; i < 4; i++) {
    const x = 10.15 + i * 4
    box(x - 0.23, 28.73, 0, x + 0.23, 30.36, 0.2, limestone)
    box(x - 0.46, 29.62, 0, x + 0.46, 30.12, 0.33, light)
  }
  opening(3.08, 0.02, 3.57, 0.93, true, 0.32, 0x493d38)
  for (const [i, bottom, top, color] of [[0, -0.65, 12.23, limestone], [1, 12.23, 37.68, brick]]) {
    const p = [[0, bottom], [w, bottom], [w, top], [0, top]], cut = []
    for (const loop of holes[i]) {
      cut.push(p.length)
      p.push(...loop)
    }
    const triangles = earcut(p.flat(), cut)
    for (let i = 0; i < triangles.length; i += 3)
      face(triangles.slice(i, i + 3).map(n => [...p[n], 0]), color)
  }
  // Rustication, cordons and projecting dentilled cornice.
  for (let i = 1; i <= 18; i++) {
    const y = i * 0.544
    const spans = y < 6.3
      ? [[0.03, 1.97], [4.21, 6.84], [9.48, 10.82], [13.48, 14.82], [17.48, 18.82], [21.48, 22.82], [25.49, w - 0.03]]
      : [[0, w]]
    for (const [l, r] of spans) panel(l, y, r, y + 0.055, 0.014, shadow)
  }
  for (const [y, h, z, c] of [[9.97, 0.37, 0.37, shadow], [10.34, 0.52, 0.56, light], [12.13, 0.22, 0.31, light],
    [30.36, 0.34, 0.18, light], [32.06, 0.21, 0.16, limestone], [35.8, 0.18, 0.43, light], [36.55, 0.51, 1.03, limestone]])
    box(0, y, -0.01, w, y + h, z, c)
  for (let x = 0.23; x < w - 0.19; x += 0.57) box(x - 0.1, 35.98, 0, x + 0.1, 36.55, 0.73, shadow)
  // Oval in the right attic panel; the opposite corner is out of view.
  for (const [r, z, color] of [[1, 0.09, limestone], [0.79, 0.12, shadow], [0.63, 0.16, light]]) {
    const p = (i) => [28.04 + r * 0.82 * Math.cos(i * Math.PI / 10), 34.06 + r * 1.27 * Math.sin(i * Math.PI / 10), z]
    for (let i = 0; i < 20; i++) face([[28.04, 34.06, z], p(i), p(i + 1)], color)
  }
  // Unlettered marquee. Keep the sidewalk clear beneath.
  box(7.2, 3.89, 0, 30.85, 4.28, 6.85, black)
  for (const x of [7.8, 12, 16.2, 20.4, 24.6, 28.8]) {
    const p = (dx, y, z) => [x + dx, y, z]
    face([p(-0.04, 11.93, 0), p(0.04, 11.93, 0), p(0.04, 4.28, 6.68), p(-0.04, 4.28, 6.68)], bronze)
  }
  box(7.17, 3.69, 6.77, 30.89, 4.6, 6.97, bronze)
  for (const y of [3.68, 4.58]) box(7.14, y, 6.72, 30.91, y + 0.06, 7.02, shadow)
}
