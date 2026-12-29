import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const ash = 0xcbbda6, warm = 0xe1d5bd, pale = 0xf2e7cf, shade = 0x968570,
  sash = 0x564f45, bronze = 0x524442, reveal = 0x776b60, slate = 0x647987

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function mass({ face, length, box }, ring) {
  const [a, b] = ring[0], u = ring[1][0] - a, v = ring[1][1] - b
  const k = length / (u * u + v * v)
  const plan = ring.map(([x, y]) => [k * ((x - a) * u + (y - b) * v), k * ((y - b) * u - (x - a) * v)])
  const roof = plan.map(([x, z]) => [x, 63.4, z])
  const ix = earcut(plan.flat())
  for (let i = 0; i < ix.length; i += 3) face(ix.slice(i, i + 3).map(j => roof[j]), 0x82796c, 5)
  // Leave the two low cross pieces to their separate map polygons.
  for (let i = 0; i < roof.length; i++) {
    const j = (i + 1) % roof.length, [x, , z] = roof[i], [r, , d] = roof[j]
    face([[x, -1.32, z], [r, -1.32, d], roof[j], roof[i]], 0xb6a995)
  }
  for (const [l, r] of [[0.38, 6.84], [30.67, 36.72]]) {
    box(l, 63.4, -18.42, r, 70.9, -7.75, 0xa89780)
    box(l - 0.085, 70.9, -18.5, r + 0.085, 71.2, -7.67, 0x8a8076, 5)
  }
}

function stack(f, x, s, rows) {
  const { box } = f
  // Deep continuous piers between the three vertical sockets. Paired
  // panes, dark transoms and a horizontal sill interrupt each socket.
  for (const [y, h] of rows) {
    panel(f, x - s, y, x + s, h, 0.086, slate, 9.375)
    for (const d of [-1, 0, 1]) {
      const a = x + s * d, t = d ? 0.043 : 0.074
      panel(f, a - t, y, a + t, h, 0.128, warm)
    }
    const mid = y + (h - y) * 0.52
    panel(f, x - s, mid - 0.04, x + s, mid + 0.04, 0.12, warm)
    panel(f, x - s, h - 0.07, x + s, h, 0.14, sash)
    box(x - s - 0.075, y - 0.15, 0.052, x + s + 0.075, y, 0.355, pale)
    panel(f, x - s, y - 0.61, x + s, y - 0.19, 0.097, ash)
    panel(f, x - 0.058, y - 0.61, x + 0.058, y - 0.19, 0.114, shade)
  }
}

function column({ face, box }, x, r) {
  const point = (i, y, radius) => [x + radius * Math.cos(i * Math.PI / 8), y, 0.31 + radius * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 8; i++) {
    face([point(i, 4.71, r), point(i + 1, 4.71, r), point(i + 1, 10.26, r), point(i, 10.26, r)], warm, 0, 0.77 + 0.03 * i)
    for (let j = 3; j < 14; j++) {
      const h = 3.46 + j * 0.48
      face([point(i, h, r + 0.012), point(i + 1, h, r + 0.012), point(i + 1, h + 0.045, r + 0.012), point(i, h + 0.045, r + 0.012)], shade)
    }
  }
  for (const y of [4.68, 4.86, 9.98, 10.28]) box(x - r - 0.12, y, 0.07, x + r + 0.12, y + 0.17, 0.48 + r, pale)
}

function podium(f) {
  const { box, length: w } = f
  // No cladding in the lower 4.5 m: retain the existing shops and awnings.
  box(0, 4.5, 0.018, w, 12.33, 0.055, shade)
  for (const [y, h, z, color] of [[4.5, 4.72, 0.81, pale],
    [10.26, 11.3, 0.53, warm], [10.51, 10.65, 0.61, pale], [11.14, 11.34, 0.68, ash],
    [11.76, 12.08, 0.88, warm], [12.08, 12.26, 0.99, pale]]) box(0, y, 0.049, w, h, z, color)
  for (const [l, r] of [[0, w * 0.14], [w * 0.86, w]]) {
    box(l, 4.71, 0.05, r, 10.3, 0.55, warm)
    for (let i = 4; i < 15; i++) {
      const h = 3.21 + i * 0.465
      panel(f, l, h, r, h + 0.053, 0.56, shade)
    }
  }
  for (const t of [0.245, 0.5, 0.755]) {
    const x = w * t, s = w * 0.102
    panel(f, x - s, 4.72, x + s, 9.9, 0.086, 0x3e4a53, 9.375)
    for (let i = -2; i <= 2; i++) {
      const p = x + i * s / 2
      panel(f, p - 0.033, 4.72, p + 0.033, 9.9, 0.136, bronze)
    }
    for (const h of [4.72, 5.2, 6.75, 8.35, 9.44, 9.84]) panel(f, x - s, h, x + s, h + 0.093, 0.148, bronze)
  }
  for (const t of [0.373, 0.627]) column(f, w * t, w * 0.029)
  for (let i = 0; i < 17; i++) {
    const x = (i + 0.5) * w / 17
    box(x - 0.128, 11.36, 0.08, x + 0.128, 11.77, 0.77, pale)
  }
}

function crest(f) {
  const { box, length: w, face } = f
  for (const [y, h, z, color] of [[51.16, 51.44, 0.7, ash], [51.44, 51.64, 0.89, pale],
    [55.58, 55.92, 1.04, shade], [55.91, 56.3, 1.3, warm], [56.3, 56.67, 1.47, pale]])
    box(0, y, 0.04, w, h, z, color)
  for (const t of [0.119, 0.37, 0.63, 0.881]) {
    const x = t * w, r = 0.034 * w
    box(x - r, 50.03, 0.26, x + r, 55.9, 0.58, warm)
    for (const [h, z] of [[50.56, 0.77], [50.98, 0.82], [52.48, 0.82], [53.1, 0.96], [55.09, 1.19]])
      box(x - r - 0.12, h, 0.42, x + r + 0.12, h + 0.35, z, pale)
    box(x - r, 54.17, 0.47, x + r, 55.32, 0.99, ash)
  }
  box(0, 56.54, 0.04, w, 63.42, 0.19, warm)
  for (const x of [0.24 * w, 0.5 * w, 0.76 * w]) {
    const r = 0.071 * w, s = 57.86
    panel(f, x - r, 56.7, x + r, s, 0.215, 0x3f4850, 9.375)
    const arc = (i, d) => [x + r * Math.cos(i * Math.PI / 12), s + 0.48 * Math.sin(i * Math.PI / 12), d]
    for (let i = 0; i < 12; i++) {
      const rim = j => [arc(j, 0)[0], arc(j, 0)[1] + 0.21, 0.36]
      face([[x, s, 0.215], arc(i, 0.215), arc(i + 1, 0.215)], 0x3f4850, 9.375)
      face([arc(i, 0.36), arc(i + 1, 0.36), rim(i + 1), rim(i)], pale)
    }
    for (const a of [x - r - 0.13, x + r + 0.13]) box(a - 0.11, 56.61, 0.14, a + 0.11, 58.41, 0.47, pale)
  }
  const mid = w / 2
  for (const sign of [-1, 1]) {
    const x = mid + 0.353 * w * sign, p = mid + 0.448 * w * sign
    box(p - 0.29, 56.61, 0.14, p + 0.29, 62.2, 0.51, ash)
    box(p - 0.4, 62.14, 0.17, p + 0.4, 62.55, 0.62, pale)
    for (const h of [59.15, 62.52]) {
      const top = h + 2.49
      face([[mid, h, 0.49], [x, h, 0.49], [mid, top, 0.49]], ash)
      face([[x, h, 0.815], [mid, top, 0.815], [mid, top + 0.39, 0.815], [x, h + 0.39, 0.815]], pale)
      face([[x, h + 0.39, 0.815], [mid, top + 0.39, 0.815], [mid, top + 0.39, -0.32], [x, h + 0.39, -0.32]], ash, 5)
    }
  }
  const circle = (i, r, z) => [mid + r * Math.cos(i * Math.PI / 16), 59.51 + r * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 32; i++) {
    face([[mid, 59.51, 0.86], circle(i, 1.17, 0.86), circle(i + 1, 1.17, 0.86)], shade)
    face([circle(i, 0.88, 0.91), circle(i + 1, 0.88, 0.91), circle(i + 1, 1.17, 0.91), circle(i, 1.17, 0.91)], pale)
  }
  for (let i = -2; i <= 2; i++) {
    const r = 0.79 - Math.abs(i) * 0.08, h = 59.51 + 0.265 * i
    panel(f, mid - r, h, mid + r, h + 0.087, 0.93, warm)
  }
}

function wing(f, rows) {
  const { box, length: w } = f
  podium(f)
  box(0, 12.12, 0.011, w, 56.48, 0.041, reveal)
  for (const [a, b] of [[0, 0.158], [0.332, 0.413], [0.587, 0.668], [0.842, 1]])
    box(a * w, 12.19, 0.03, b * w, 55.76, 0.362, warm)
  for (const t of [0.245, 0.5, 0.755]) {
    const x = t * w
    stack(f, x, w * 0.081, rows)
    box(x - w * 0.096, 14.87, 0.085, x + w * 0.096, 15.22, 0.68, pale)
    for (const a of [-0.067, 0.067]) box(x + (a - 0.011) * w, 14.57, 0.115, x + (a + 0.011) * w, 14.88, 0.54, ash)
  }
  for (const y of [12.44, 14.23, 14.56]) box(0, y, 0.326, w, y + 0.124, 0.435, pale)
  crest(f)
}

// The low central entrance is outside this polygon. Above it the photograph
// shows bowed returns in the light court. Use shallow faceted projections.
function court(f, rows, back) {
  const { length: w, box, face } = f
  box(0, 12, 0.013, w, 63.4, 0.044, back ? warm : shade)
  const x = w * (back ? 0.5 : 0.48), r = back ? 2.34 : 3.02
  for (const [y, h] of rows) {
    for (let i = 0; i < 4; i++) {
      const p = (j, a, d) => {
        const t = j / 2 - 1
        return [x + r * t, a, d + 0.65 * (1 - t * t)]
      }
      face([p(i, y - 0.38, 0.081), p(i + 1, y - 0.38, 0.081), p(i + 1, h + 0.19, 0.081), p(i, h + 0.19, 0.081)], warm)
      face([p(i + 0.08, y, 0.107), p(i + 0.92, y, 0.107), p(i + 0.92, h, 0.107), p(i + 0.08, h, 0.107)], slate, 9.375)
      face([p(i, y - 0.27, 0.18), p(i + 1, y - 0.27, 0.18), p(i + 1, y - 0.06, 0.18), p(i, y - 0.06, 0.18)], pale)
    }
    if (!back) for (const a of [2.01, 13.46]) panel(f, a - 0.92, y, a + 0.92, h, 0.078, 0x4e5659, 9.375)
  }
  for (const y of [14.95, 51.2, 55.88]) box(0.09, y, 0.032, w - 0.09, y + 0.29, 0.72, ash)
}

export function draw(batch, { ring, fit }) {
  const frame = i => rowFrame(batch, ring[i], ring[i + 1], -0.68)
  mass(frame(0), ring)
  wing(frame(0), fit.rows)
  wing(frame(4), fit.rows)
  for (const i of [1, 2, 3]) court(frame(i), fit.rows, i === 2)
}
