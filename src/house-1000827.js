import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const granite = 0xbab5ae, ash = 0x9e9894, light = 0xd7d1c9, shade = 0x807977
const dark = 0x514b4b, iron = 0x362f2c, glass = 0x414449, roof = 0x827f79

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Local second coordinate in this routine is positive depth from Wall Street.
function shell(f, { ring, fit }) {
  const [[a, b], [c, d]] = ring, k = TILE / 4096
  const u = (c - a) * k / f.length, v = (d - b) * k / f.length
  const plan = ring.map(([x, z]) => [((x - a) * u + (z - b) * v) * k, ((x - a) * v - (z - b) * u) * k])
  const inset = [[2, 3.6], [56.9, 3.6], [51.2, 48.7], [-2.7, 40.1]]
  const court = [[17.6, 16.8], [37.4, 18.6], [37, 31.1], [17.3, 28.5]]
  const pt = ([x, d], h) => [x, h, -d]
  function deck(loop, h, hole = []) {
    const pts = loop.concat(hole)
    const ids = earcut(pts.flat(), hole.length ? [loop.length] : [])
    for (let i = 0; i < ids.length; i += 3)
      f.face(ids.slice(i, i + 3).map(j => pt(pts[j], h)), roof, 5)
  }
  function wall(p, q, base, h, color) {
    f.face([pt(p, base), pt(q, base), pt(q, h), pt(p, h)], color)
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    if (i > 0) wall(plan[i], plan[j], -0.65, fit.ledge, granite)
    wall(inset[i], inset[j], fit.ledge, fit.roof, ash)
    wall(court[i], court[j], fit.court, fit.roof, shade)
  }
  deck(plan, fit.ledge, inset)
  deck(inset, fit.roof, court)
  deck(court, fit.court)
  for (const [l, near, r, far, high] of fit.masses)
    f.box(l, fit.roof - 0.02, -far, r, high, -near, 0x978f86, 5)
  // The middle is not open to grade: the center of its low roof rises about 3.7 m.
  const cap = (i, h) => [27.4 + 5.45 * Math.cos(i * Math.PI / 16), h, -23.9 + 5.45 * Math.sin(i * Math.PI / 16)]
  for (let i = 0; i < 32; i++) {
    f.face([cap(i, fit.court), cap(i + 1, fit.court), cap(i + 1, 22.86), cap(i, 22.86)], ash)
    f.face([cap(i, 22.86), cap(i + 1, 22.86), [27.4, 25.04, -23.9]], 0xb0aba4, 5)
  }
}

function column({ face, box }, x, base, head, upper) {
  const z = -1.14, radius = upper ? 0.85 : 0.96
  const p = (i, h, r) => [x + r * Math.cos(i * Math.PI / 12), h, z + r * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 24; i++) {
    const band = (lo, hi, a, b, color, light) =>
      face([p(i, lo, a), p(i + 1, lo, a), p(i + 1, hi, b), p(i, hi, b)], color, 0, light)
    band(base + 0.17, base + 0.52, radius + 0.14, radius, light, 0.87)
    band(base + 0.52, head - 0.55, radius, radius * 0.86, granite, i % 2 ? 1 : 0.89)
    band(head - 0.55, head + 0.16, radius * 0.86, radius + 0.15, light, 0.94)
    if (upper && i % 2 === 0)
      face([p(i, head + 0.19, radius + 0.2), p(i + 2, head + 0.19, radius + 0.2), p(i + 1, head - 0.62, radius)], granite)
  }
  box(x - 1.14, base - 0.01, z - 1.14, x + 1.14, base + 0.17, z + 1.14, light)
  box(x - 1.22, head + 0.15, z - 1.22, x + 1.22, head + 0.5, z + 1.22, light)
  if (upper) return
  // Paired curls on the lower capitals only.
  for (const s of [-1, 1]) {
    const scroll = (i, r) => {
      const a = i * Math.PI / 6, t = r * (1 - i / 21)
      return [x + s * (0.87 + t * Math.sin(a)), head + t * Math.cos(a), 0.154]
    }
    for (let i = 0; i < 16; i++)
      face([scroll(i, 0.33), scroll(i, 0.46), scroll(i + 1, 0.46), scroll(i + 1, 0.33)], light)
  }
}

function window(f, x, lo, hi, z, w) {
  panel(f, x - w - 0.13, lo - 0.16, x + w + 0.13, hi + 0.16, z + 0.02, shade)
  panel(f, x - w, lo, x + w, hi, z + 0.055, glass, 9.375)
  panel(f, x - 0.045, lo, x + 0.045, hi, z + 0.09, iron)
  const mid = (lo + hi) / 2
  panel(f, x - w, mid, x + w, mid + 0.1, z + 0.095, ash)
  panel(f, x - w - 0.17, lo - 0.11, x + w + 0.17, lo, z + 0.11, light)
}

function courses({ box, length: w }, fit) {
  for (const [h, high, out, color] of [
    [5.17, fit.base, 0.32, light], [16.25, 16.61, 0.26, light], [16.61, 16.86, 0.34, shade],
    [18.36, 18.58, 0.22, dark], [18.58, 19.16, 0.56, ash], [19.16, 19.64, 0.95, light],
    [19.64, 19.84, 0.83, shade], [19.84, fit.belt, 1.04, granite], [fit.belt, fit.upper, 0.18, ash],
    [31.05, 31.44, 0.29, light], [31.45, 31.63, 0.36, shade], [31.65, 31.96, 0.51, granite],
    [35.15, 35.58, 0.44, light], [35.58, 36.34, 0.77, dark], [36.34, 36.95, 1.13, granite],
    [36.95, 37.58, 1.38, light], [37.61, 39.14, -0.28, ash],
  ]) box(0, h, out < 0 ? -0.82 : -0.09, w, high, out, color)
  for (let i = 0; i < 66; i++) {
    const x = 0.28 + i * 0.91
    box(x, 35.67, 0.76, x + 0.47, 36.3, 1.05, granite)
  }
}

function william(f, fit) {
  const { length: w, box } = f
  for (const h of [5.32, 16.52, 19.52, fit.belt, 31.45, 36.94])
    box(0, h - 0.2, -0.11, w, h + 0.22, h === 36.94 ? 1.31 : 0.38, light)
  // Only the corner is visible; repeat its rhythm down the return.
  for (let i = 0; i < 9; i++) {
    const x = 4.45 + i * 5.57
    window(f, x, 6.32, 9.89, 0, 0.85)
    window(f, x, 11.1, 14.35, 0, 0.85)
    panel(f, x - 0.53, 15.29, x + 0.53, 16.06, 0.04, dark)
    for (const y of [21.16, 24.64, 28.13, 32.65]) {
      for (const s of [-1, 1]) window(f, x + s * 0.96, y, y + (y > 32 ? 1.45 : 2.46), 0, 0.69)
    }
    if (i < 8) box(x + 2.31, 20.5, 0, x + 3.05, 31.39, 0.28, granite)
  }
}

export function draw(m, spec) {
  const { ring, fit } = spec
  const f = rowFrame(m, ring[0], ring[1], -0.68), { box, length: w } = f
  shell(f, spec)
  william(rowFrame(m, ring[1], ring[2], -0.68), fit)
  // The colonnades stand forward of the two darker window walls, not on them.
  const l = 2.48, r = w - 2.76
  for (const [b, t, finish] of [[-0.68, fit.base, ash], [16.25, fit.upper, granite], [31.14, fit.ledge, granite]])
    panel(f, 0, b, w, t, 0, finish)
  for (const [b, t] of [[fit.base, 16.25], [fit.upper, 31.14]]) {
    panel(f, 0, b, l, t, 0, light)
    panel(f, r, b, w, t, 0, light)
    panel(f, l, b, r, t, -3.72, shade)
    for (const x of [l, r])
      f.face([[x, b, 0], [x, t, 0], [x, t, -3.72], [x, b, -3.72]], ash)
    for (const h of [b, t])
      f.face([[l, h, 0], [r, h, 0], [r, h, -3.72], [l, h, -3.72]], h === b ? ash : shade)
  }
  // Use the pier joints as a scale reference below the crop; no guessed entrance.
  for (let j = 1; j <= 7; j++) {
    const y = j * 0.69
    panel(f, 0, y, w, y + 0.024, 0.014, shade)
  }
  for (let i = 1; i < 36; i++) {
    const x = (w * i) / 36
    panel(f, x, 0, x + 0.02, 5.16, 0.011, shade)
  }
  courses(f, fit)
  const [first, last] = fit.axes, step = (last - first) / 11
  for (let i = 0; i < 12; i++) {
    const x = first + step * i
    column(f, x, fit.base, 15.77, false)
    column(f, x, fit.upper, 30.67, true)
    for (const s of [-1, 1]) window(f, x + s * 0.79, 32.61, 34.52, 0, 0.66)
  }
  for (let i = 0; i < 13; i++) {
    const p = first + step * (i - 0.5)
    // Central interruption in the balustrade, visible at the foot of the photograph.
    if (i < 5 || i > 7) {
      box(p - 1.18, 6.44, -0.33, p + 1.18, 6.55, -0.21, iron)
      for (let j = 0; j <= 8; j++) panel(f, p - 1.18 + 0.29 * j, fit.base, p - 1.12 + 0.29 * j, 6.47, -0.24, iron)
    }
    const x = p
    window(f, x, 5.89, 9.25, -3.72, 1.08)
    window(f, x, 10.72, 14.63, -3.72, 1.08)
    for (const y of [21.54, 24.87, 28.23]) window(f, x, y, y + 2.54, -3.72, 0.98)
  }
}
