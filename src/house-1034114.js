import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0x914938, returnBrick = 0x845343, cream = 0xd9c9ad, ochre = 0xb8a487
const reveal = 0x553931, sash = 0x282626, water = 0x4b4040, roof = 0x665e58
const fronts = [0, 6, 10]

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function deck(m, ring, fit) {
  const ids = earcut(ring.flat()), s = TILE / 4096
  const vertices = ring.map(([x, z]) => m.vertex(s * x, fit.roof - 0.68, s * z, roof, 1, 5))
  for (const i of ids) m.indices.push(vertices[i])
  for (let i = 0; i < ring.length; i++) {
    if (fronts.includes(i)) continue
    const f = rowFrame(m, ring[i], ring[(i + 1) % ring.length], -0.68), w = f.length
    const courtyard = i < 10
    panel(f, 0, -0.64, w, fit.roof, 0, courtyard ? 0x957356 : returnBrick)
    f.box(0, fit.roof - 0.04, -0.22, w, fit.roof + 0.38, 0.008, returnBrick)
    f.box(0, fit.roof + 0.38, -0.24, w, fit.roof + 0.47, 0.03, roof)
  }

  // Roof clusters in the northern wing's frame. Two offset oblongs
  // follow the cross-street direction, then a smaller radial peak.
  const { face } = rowFrame(m, ring[0], ring[1], -0.68)
  function block(x, d, w, depth, b, t) {
    const corners = (y) => [[-w, -depth], [w, -depth], [w, depth], [-w, depth]].map(([a, c]) =>
      [x + 0.926 * a + 0.378 * c, y, -d + 0.378 * a - 0.926 * c])
    const lo = corners(b), hi = corners(t)
    face(hi, roof, 5)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], returnBrick, 0, [1, 0.8, 0.9, 0.75][i])
    }
  }
  block(23.48, 16.81, 4.08, 2.49, fit.roof, 33.82)
  block(24.29, 16.62, 2.32, 0.93, 33.82, 36.79)
  const rim = (i, h) => [20.48 + 1.53 * Math.cos(i * Math.PI / 8), h, -7.52 + 1.53 * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    face([rim(i, fit.roof), rim(i + 1, fit.roof), rim(i + 1, 37.91), rim(i, 37.91)], water, 0, 0.85 + 0.14 * Math.sin(i * Math.PI / 8))
    face([rim(i, 37.91), rim(i + 1, 37.91), [20.48, 39.02, -7.52]], roof, 5)
  }
}

function light(f, x, y, level) {
  const { face } = f, w = level < 2 ? 0.57 : 0.545
  const b = y - 0.99, t = y + 0.99, l = x - w, r = x + w
  panel(f, l, b, r, t, -0.165, 0x47505b, 9.375)
  for (const a of [l, r]) {
    face([[a, b, 0], [a, b, -0.165], [a, t, -0.165], [a, t, 0]], reveal)
    panel(f, a === l ? a : a - 0.055, b, a === l ? a + 0.055 : a, t, -0.114, sash)
  }
  for (const h of [b, t]) face([[l, h, 0], [r, h, 0], [r, h, -0.165], [l, h, -0.165]], reveal)
  panel(f, l, y - 0.044, r, y + 0.046, -0.108, sash)
  panel(f, l, t - 0.066, r, t, -0.103, sash)
  const skirt = (h, z, extra) => [[l - extra, h, z], [r + extra, h, z]]
  face([...skirt(b, 0.124, 0.084), ...skirt(b, -0.02, 0.084).reverse()], cream)
  panel(f, l - 0.084, b - 0.108, r + 0.084, b, 0.124, level < 2 ? ochre : cream)
  if (level === 1) panel(f, l + 0.061, b - 0.85, r - 0.061, b - 0.15, 0.036, ochre)
  const color = level < 2 ? ochre : cream
  for (let i = -2; i <= 2; i++) {
    const key = i === 0, rise = key ? 0.529 : 0.386, z = key ? 0.12 : 0.063
    const edge = (k) => [[x + k * (w + 0.048), t, z], [x + k * (w + 0.303), t + rise, z]]
    face([...edge((i - 0.466) / 2.5), ...edge((i + 0.466) / 2.5).reverse()], key ? cream : color)
  }
}

function rustication(f, l, r, b, t) {
  panel(f, l, b, r, t, 0, cream)
  for (let y = 0.143; y < t; y += 0.421) {
    if (y > b) panel(f, l, y, r, y + 0.029, 0.009, 0x917b63)
  }
}

function arch({ face }, x, radius, bottom, spring, rise, border, z, color) {
  const point = (i, w, h, d) => [x - w * Math.cos(i * Math.PI / 12), spring + h * Math.sin(i * Math.PI / 12), d]
  for (let i = 0; i < 12; i++) {
    const a = point(i, radius, rise, z), b = point(i + 1, radius, rise, z)
    face([a, b, point(i + 1, radius + border, rise + border, z), point(i, radius + border, rise + border, z)], color)
    face([a, b, point(i + 1, radius, rise, -0.3), point(i, radius, rise, -0.3)], ochre)
    if (bottom !== null) {
      const l = point(i, radius, rise, 0), r = point(i + 1, radius, rise, 0)
      face([l, r, [r[0], bottom, 0], [l[0], bottom, 0]], cream)
    }
  }
}

function portal(f) {
  const { box } = f, x = 7.53
  panel(f, x - 1.06, -0.64, x + 1.06, 6.3, -0.33, reveal)
  for (const k of [-1, 1]) {
    const a = x + k * 0.448, u = x + k * 1.288
    box(a - 0.428, 0.35, -0.33, a + 0.428, 2.91, -0.244, 0x46322b)
    panel(f, a - 0.329, 0.76, a + 0.329, 2.67, -0.203, 0x292a27, 9.375)
    box(a - k * 0.345 - 0.022, 1.37, -0.25, a - k * 0.345 + 0.022, 1.73, -0.124, ochre)
    panel(f, a - 0.428, 4.35, a + 0.428, 6.02, -0.292, 0x303a39, 9.375)
    box(u - 0.238, -0.64, -0.36, u + 0.238, 6.98, 0.22, cream)
    for (const h of [0.44, 5.23, 6.71]) box(u - 0.341, h, 0, u + 0.341, h + 0.23, 0.372, ochre)
    box(u - 0.203, 5.51, 0.15, u + 0.203, 6.67, 0.397, cream)
    const lamp = x + k * 1.78
    box(lamp - 0.045, -0.59, 0.66, lamp + 0.045, 2.57, 0.75, sash)
    box(lamp - 0.11, -0.56, 0.6, lamp + 0.11, 0.62, 0.81, sash)
    box(lamp - 0.13, 2.55, 0.58, lamp + 0.13, 2.69, 0.83, sash)
    box(lamp - 0.156, 2.68, 0.55, lamp + 0.156, 3.03, 0.86, 0xffe6b3)
  }
  box(x - 1.12, 2.92, -0.34, x + 1.12, 4.34, 0.071, cream)
  box(x - 1.36, 2.93, -0.14, x + 1.36, 3.16, 0.29, ochre)
  arch(f, x, 0.89, null, 3.16, 0.683, 0.172, 0.262, ochre)
  box(x - 1.09, 6.02, -0.34, x + 1.09, 7.13, 0.071, cream)
  arch(f, x, 1.04, null, 6.02, 0.272, 0.211, 0.223, ochre)
  box(x - 2.05, 6.95, -0.08, x + 2.05, 7.25, 0.613, cream)
  for (let i = 0; i < 18; i++) {
    const a = x - 1.9 + i * 0.222
    box(a, 7.25, 0.38, a + 0.095, 7.72, 0.53, ochre)
  }
  box(x - 2.05, 7.67, 0.29, x + 2.05, 7.77, 0.591, cream)
  for (let i = 0; i < 3; i++) box(x - 1.33, -0.6, -0.31, x + 1.33, 0.14 * (i + 1), 0.97 - 0.34 * i, ochre)
}

function court(f) {
  const { box, length: w } = f, a = w / 2
  // The street screen joins the wings, not the upper floors behind it.
  const r = a - 0.483
  for (const x of [0, w - 0.483]) box(x, -0.63, -0.47, x + 0.483, 7.3, 0.008, cream)
  arch(f, a, r, 7.26, 5.82, 0.657, 0.38, 0.016, cream)
  box(0, 7.21, -0.469, w, 7.67, 0.123, cream)
  box(0, -0.64, -0.274, w, 1.4, 0.034, cream)
  for (let i = 1; i <= 15; i++) {
    const x = 0.483 + 2 * r * i / 16
    box(x - 0.042, 1.39, -0.152, x + 0.042, 1.96, -0.024, ochre)
  }
  box(0, 1.92, -0.25, w, 2.05, 0.056, cream)
}

function wing(f, fit, center) {
  const { box, length: w } = f, portalLeft = 6.34
  const c = fit.axes.map((u) => u * w)
  let low = -0.64
  fit.levels.forEach((y, i) => {
    const base = i < 2, half = base ? 0.57 : 0.545, door = center && base
    const b = y - 0.99, t = y + 0.99, r = door ? portalLeft : w
    const wall = (l, b, r, t) => base ? rustication(f, l, r, b, t) : panel(f, l, b, r, t, 0, brick)
    wall(0, low, r, b)
    let last = 0
    for (const x of door ? c.slice(0, 2) : c) {
      wall(last, b, x - half, t)
      light(f, x, y, i)
      last = x + half
    }
    wall(last, b, r, t)
    low = t
    if (i === 1) {
      wall(0, t, w, fit.belt)
      if (center) wall(8.71, -0.64, w, t)
      low = fit.belt
    }
  })
  panel(f, 0, low, w, fit.parapet, 0, brick)
  box(0, fit.roof, -0.232, w, fit.parapet, -0.018, returnBrick)
  box(0, fit.parapet, -0.26, w, fit.parapet + 0.083, 0.077, roof)
  for (const [h, height, z, color] of [[6.98, 0.157, 0.147, ochre], [7.137, 0.497, 0.183, cream],
    [7.634, 0.106, 0.287, ochre], [23.52, 0.35, 0.106, cream], [23.87, 0.112, 0.235, ochre]]) {
    box(0, h, -0.02, w, h + height, z, color)
  }
  for (let i = 0; i < 46; i++) {
    const y = 7.75 + i * 0.47, width = i % 2 ? 0.652 : 0.898
    for (const l of [0, w / 2 - width / 2, w - width]) {
      panel(f, l, y, l + width, y + 0.434, 0.062, cream)
      panel(f, l, y, l + width, y + 0.043, 0.068, ochre)
    }
  }
  if (center) portal(f)
}

export function draw(m, { ring, fit }) {
  deck(m, ring, fit)
  for (const i of fronts) wing(rowFrame(m, ring[i], ring[i + 1], -0.68), fit, i === 6)
  for (const i of [1, 7]) court(rowFrame(m, ring[i], ring[i === 1 ? 6 : 10], -0.68))
}
