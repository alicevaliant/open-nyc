import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'
import { TILE } from './geo.js'

const limestone = 0xd9ceba, trim = 0xeee3d0, shade = 0xa39787, bronze = 0x3b3834
const patina = 0x78a39d, glass = 0x344451, roof = 0x648a8d, iron = 0x26282b

// Project the whole polygon into the court frame. The gallery roof breaks twice
// on either side of the ridge. The two outer wings have different sections.
function shell(f, ring) {
  const { face } = f
  const [a, b] = ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const scale = TILE / 4096 / Math.hypot(dx, dz)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    ((z - a[1]) * dx - (x - a[0]) * dz) * scale,
  ])
  const at = ([x, z], y) => [x, y, z]
  for (let i = 0; i < plan.length; i++) {
    if (i === 2) continue // recessed vestibule
    const p = plan[i], q = plan[(i + 1) % plan.length]
    face([at(p, -1.4), at(q, -1.4), at(q, 10), at(p, 10)], limestone, 0, i < 5 ? 1 : 0.88)
  }
  const cut = (i, j, x) => {
    const [u, z] = plan[i], [v, w] = plan[j]
    return [x, z + (w - z) * (x - u) / (v - u)]
  }
  function section(left, right, backLeft, backRight, profile, color) {
    let prev
    for (const [t, h] of profile) {
      const edge = (p, q) => [p[0] + t * (q[0] - p[0]), h, p[1] + t * (q[1] - p[1])]
      const l = edge(left, backLeft), r = edge(right, backRight)
      const base = ([x, , z]) => [x, 10, z]
      if (prev) {
        face([...prev, r, l], color, 0, t > 0.6 ? 0.85 : 1)
        for (const [s, e] of [[prev[0], l], [prev[1], r]]) {
          face([base(s), base(e), e, s], shade)
        }
      }
      if (t === 0 || t === 1) face([base(l), base(r), r, l], t ? shade : color)
      prev = [l, r]
    }
  }
  const p = cut(0, 1, plan[7][0]), q = cut(4, 5, 45.2), r = cut(6, 7, 45.2)
  section(plan[0], p, plan[9], plan[8], [[0, 11.32], [1, 11.32]], 0x908c82)
  face([at(p, 11.32), at(plan[8], 11.32), at(plan[7], 11.32)], shade)
  face([at(plan[8], 10), at(plan[7], 10), at(plan[7], 11.32), at(plan[8], 11.32)], shade)
  section(p, q, plan[7], r, [[0, 11.16], [0.146, 13.1], [0.6, 14.49], [0.84, 13.53], [1, 11.13]], patina)
  section(q, plan[5], r, plan[6], [[0, 10.48], [0.5, 12.64], [1, 10.44]], roof)
  face([at(plan[1], 10), at(plan[2], 10), at(plan[3], 10), at(plan[4], 10)], shade)
}

function panel({ face }, l, r, y, top, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

function column({ face, box }, x, z) {
  for (const [y, top, w] of [[0, 1.11, 0.57], [1.11, 1.25, 0.63], [1.25, 1.42, 0.54], [8.13, 8.33, 0.51], [8.33, 8.48, 0.61]]) {
    box(x - w, y, z - w, x + w, top, z + w, trim)
  }
  const pt = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, z + r * Math.sin(i * Math.PI / 6)]
  for (let i = 0; i < 12; i++) {
    face([pt(i, 1.42, 0.46), pt(i + 1, 1.42, 0.46), pt(i + 1, 8.13, 0.39), pt(i, 8.13, 0.39)], trim, 0, 0.94 + 0.1 * Math.cos(i * Math.PI / 6))
  }
  for (const sign of [-1, 1]) {
    for (const [radius, depth, color] of [[0.18, 0.53, trim], [0.09, 0.54, shade]]) {
      const end = (t) => [x + sign * 0.43 + radius * Math.sin(t), 8.15 + radius * Math.cos(t), z + depth]
      for (let i = 0; i < 10; i++) face([[x + sign * 0.43, 8.15, z + depth], end(i * Math.PI / 5), end((i + 1) * Math.PI / 5)], color)
    }
  }
}

function arch({ face }, x, y, radius, rise, z, color, kind = 0, inset = 0) {
  function pt(i, dr) {
    const a = i * Math.PI / 16
    return [x + (radius - dr) * Math.cos(a), y + (rise - dr) * Math.sin(a), z]
  }
  for (let i = 0; i < 16; i++) {
    const edge = [pt(i, 0), pt(i + 1, 0)]
    if (inset) face([...edge, pt(i + 1, inset), pt(i, inset)], color, kind)
    else face([...edge, [x, y, z]], color, kind)
  }
}

function upper(f, x, n, z = 0) {
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * 0.98
    f.box(u - 0.49, 6.06, z - 0.09, u + 0.49, 8.19, z + 0.14, shade)
    panel(f, u - 0.427, u + 0.427, 6.14, 8.11, z + 0.153, trim)
    panel(f, u - 0.376, u + 0.376, 6.2, 8.05, z + 0.165, glass, 9.375)
  }
  const w = n * 0.49 + 0.08
  f.box(x - w, 5.96, z - 0.1, x + w, 6.08, z + 0.24, trim)
}

function bay(f, x) {
  const { box, face } = f
  upper(f, x, 2)
  panel(f, x - 0.9, x + 0.9, 2.18, 4.23, 0.025, glass, 9.25)
  arch(f, x, 4.23, 0.9, 0.9, 0.025, glass, 9.25)
  for (const [w, color] of [[1.08, shade], [1.01, trim]]) {
    arch(f, x, 4.23, w, w, 0.18 - w * 0.08, color, 0, w - 0.9)
    for (const s of [-1, 1]) panel(f, x + s * w, x + s * 0.9, 2.18, 4.23, 0.18 - w * 0.08, color)
  }
  for (const q of [x - 0.303, x + 0.303]) box(q - 0.034, 2.18, 0, q + 0.034, 5.08, 0.09, trim)
  box(x - 0.9, 4.19, 0, x + 0.9, 4.26, 0.09, trim)
  box(x - 1.08, 2.02, -0.03, x + 1.08, 2.19, 0.24, trim)
  box(x - 1.13, 5.54, -0.03, x + 1.13, 5.65, 0.19, trim)
  face([[x - 0.12, 5.1, 0.21], [x + 0.12, 5.1, 0.21], [x + 0.26, 5.54, 0.21], [x - 0.26, 5.54, 0.21]], trim)
}

function cornice({ box }, l, r, teeth) {
  for (const [y, h, depth, color] of [[0, 0.89, 0.08, shade], [0.9, 1.08, 0.18, trim], [8.48, 8.63, 0.25, trim],
    [8.69, 8.79, 0.17, trim], [9.53, 9.64, 0.26, shade], [9.64, 9.73, 0.39, trim], [9.92, 10.06, 0.64, trim]]) {
    box(l, y, -0.24, r, h, depth, color)
  }
  const step = (r - l) / teeth
  for (let i = 0; i < teeth; i++) {
    const x = l + (i + 0.5) * step
    box(x - 0.11, 9.73, -0.07, x + 0.11, 9.92, 0.51, limestone)
  }
}

function portico(f) {
  const { box, face, length: w } = f, c = w / 2
  cornice(f, 0, w, 20)
  for (const s of [-1, 1]) {
    const l = s < 0 ? 0 : c + 2.15, r = s < 0 ? c - 2.15 : w
    box(l, -1.43, -2.4, r, 8.5, 0, limestone)
    for (let i = 0; i < 14; i++) panel(f, l, r, 1.18 + i * 0.52, 1.19 + i * 0.52, 0.01, 0xc8bcab)
    column(f, c + s * 2.02, -0.14)
    const p = c + s * 1.89
    box(p - 0.45, 0, 0, p + 0.45, 1.28, 1.06, limestone)
    box(p - 0.49, 1.28, 0, p + 0.49, 1.4, 1.12, trim)
    // The small seated stone figures read mainly as silhouettes at court scale.
    const bands = [[1.4, 0.37, 0.43], [1.61, 0.32, 0.34], [2.12, 0.24, 0.48],
      [2.46, 0.29, 0.57], [2.78, 0.22, 0.61], [2.86, 0.06, 0.61]]
    const vertex = (i, [y, radius, z]) => [p + radius * Math.cos(i * Math.PI / 4), y, z + radius * Math.sin(i * Math.PI / 4)]
    for (let j = 1; j < bands.length; j++) {
      for (let i = 0; i < 8; i++) {
        face([vertex(i, bands[j-1]), vertex(i+1, bands[j-1]), vertex(i+1, bands[j]), vertex(i, bands[j])], 0x968f82, 0, 0.92 + (i % 3) * 0.12)
      }
    }
    for (const foot of [-0.12, 0.12]) box(p + foot - 0.082, 1.4, 0.69, p + foot + 0.082, 1.98, 0.92, shade)
    const u = c + s * 1.22
    for (let i = 0; i <= 8; i++) {
      const y = 1.36 - i * 0.16, z = -0.13 + i * 0.266
      box(u - 0.025, y - 0.18, z, u + 0.025, y + 0.81, z + 0.044, iron)
    }
    face([[u, 2.17, -0.13], [u, 0.89, 2], [u, 0.958, 2], [u, 2.238, -0.13]], iron)
  }
  for (let i = 0; i < 8; i++) box(c - 1.36, -0.7, -1.53, c + 1.36, 1.32 - i * 0.165, -0.08 + i * 0.267, limestone)
  box(c - 2.18, -1.46, -2.89, c + 2.18, 8.6, -0.72, limestone)
  box(0, 8.49, -2.9, w, 10.01, 0, limestone)
  box(c - 1.32, 1.32, -0.76, c + 1.32, 4.91, -0.52, shade)
  box(c - 1.13, 1.32, -0.54, c + 1.13, 4.71, -0.47, bronze)
  for (const x of [c - 0.48, c + 0.48]) {
    box(x - 0.46, 1.32, -0.52, x + 0.46, 4.02, -0.4, iron)
    for (const y of [1.53, 2.32, 3.11]) panel(f, x - 0.35, x + 0.35, y, y + 0.64, -0.38, bronze)
  }
  for (let i = -6; i <= 6; i++) panel(f, c + i * 0.143, c + i * 0.143 + 0.104, 4.12, 4.58, -0.44, glass, 9.25)
  box(c - 1.53, 4.96, -0.77, c + 1.53, 5.17, -0.32, trim)
  arch(f, c, 5.17, 1.44, 0.75, -0.6, shade)
  arch(f, c, 5.17, 1.44, 0.75, -0.31, trim, 0, 0.16)
  upper(f, c, 3, -0.72)
  lettering(f, 'THE HISPANIC SOCIETY OF AMERICA', c, 8.98, 0.026, w - 0.52, 0.355, bronze, 0.63)
  for (const s of [-1, 1]) {
    const end = c + s * (c + 0.48)
    face([[end, 10.05, 0.56], [c, 12.13, 0.56], [c, 10.05, 0.56]], limestone)
    face([[end, 10.05, 0.56], [c, 12.13, 0.56], [c, 12.13, -2.84], [end, 10.05, -2.84]], roof)
    face([[end, 10.05, 0.61], [c, 12.13, 0.61], [c, 11.94, 0.61], [end, 9.86, 0.61]], trim)
    for (let i = 0; i < 10; i++) {
      const x = c + s * (i + 0.55) * 0.415, y = 11.88 - i * 0.181
      box(x - 0.09, y - 0.17, 0.54, x + 0.09, y - 0.03, 0.7, trim)
    }
  }
  for (const s of [-1, 1]) {
    arch(f, c, 10.89, 0.5, s * 0.5, 0.66, s === 1 ? shade : trim)
    arch(f, c, 10.89, 0.37, s * 0.37, 0.67, limestone)
  }
}

export function draw(batch, { ring, fit }) {
  const frame = (i) => rowFrame(batch, ring[i], ring[i + 1], fit.grade)
  shell(frame(0), ring)
  portico(frame(2))
  for (const i of [0, 4]) {
    const f = frame(i), step = 3.07, start = i === 0 ? 16.66 : 0.38
    cornice(f, 0, f.length, Math.round(f.length / 0.45))
    for (let j = 0; j < 4; j++) {
      const x = start + j * step
      column(f, x, 0.36)
      if (j < 3) bay(f, x + step / 2)
      for (const sign of [-1, 1]) arch(f, x, 9.15, 0.17, 0.17 * sign, 0.11, shade)
      const name = (i === 0 ? ['COLUMBUS', 'CERVANTES'] : ['CAMOENS', 'LOYOLA', 'VELASQVEZ'])[j]
      if (name) lettering(f, name, x + step / 2, 8.99, 0.025, 2.45, 0.33, bronze, 0.62)
    }
    const left = start - 0.48, right = start + step * 3 + 0.48
    f.box(left, 10.09, -0.55, right, 11.17, 0.15, patina)
    for (let j = 0; j < 20; j++) {
      const x = left + j * (right - left) / 20
      panel(f, x + 0.07, x + 0.46, 10.83, 11.04, 0.17, 0x567f78)
    }
  }
}
