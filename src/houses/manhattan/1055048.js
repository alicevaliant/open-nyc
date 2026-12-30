import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0x654c46, pier = 0x935446, panel = 0xf9c71b, sash = 0xe4d9ba
const shadow = 0x302d2c, glass = 0x455361, bronze = 0x174640

// Each longitude has its own narrow raised seam. The ring below the equator
// terminates on a plain supporting drum, hidden from the opposite sidewalk.
function globe({ face }, { dome: [x, depth, h, r], roof }) {
  const point = (t, a, offset) => [x + Math.sin(t) * Math.cos(a) * (r + offset),
    h + Math.sin(a) * (r + offset), -depth + Math.cos(t) * Math.cos(a) * (r + offset)]
  const step = Math.PI / 22
  for (let i = 0; i < 44; i++) {
    const t = i * step, light = 0.84 + 0.16 * Math.cos(t + 0.8)
    const base = (u) => point(u, -0.84, 0)
    const foot = (u) => [base(u)[0], roof, base(u)[2]]
    face([foot(t), foot(t + step), base(t + step), base(t)], bronze, 0, light)
    for (let j = 0; j < 14; j++) {
      const a = -0.84 + j * 0.169, b = a + 0.169
      const patch = (l, u, d, color, k) => face([point(l, a, d), point(u, a, d),
        point(u, b, d), point(l, b, d)], color, 0, k)
      patch(t, t + step, 0, 0x166071, light * (0.86 + 0.34 * Math.sin(a)))
      patch(t, t + 0.015, 0.035, 0xd0b979, light)
    }
    face([point(t, 1.526, 0), point(t + step, 1.526, 0), [x, h + r + 1.46, -depth]], 0xe1b950, 0, light)
  }
}

function bay({ face, box }, x, tiers) {
  const r = 1.21
  for (const [sill, spring, crown] of tiers) {
    const top = sill > 9 ? 14.29 : 9.68
    const edge = (i, z, margin = 0) => [x - (r - margin) * Math.cos(Math.PI * i / 16),
      spring + (crown - spring - margin) * Math.sin(Math.PI * i / 16), z]
    box(x - r, sill, 0, x + r, spring, 0.034, glass, 9.375)
    for (let i = 0; i < 16; i++) {
      const p = edge(i, 0.129), q = edge(i + 1, 0.129)
      face([p, q, [q[0], top, 0.129], [p[0], top, 0.129]], panel)
      face([p, q, edge(i + 1, 0.034), edge(i, 0.034)], shadow)
      face([edge(i, 0.034), edge(i + 1, 0.034), [x, spring, 0.034]], glass, 9.375)
      face([p, q, edge(i + 1, 0.13, 0.052), edge(i, 0.13, 0.052)], sash)
    }
    for (const y of [sill, (sill + spring) / 2, spring])
      box(x - r, y - 0.025, 0.03, x + r, y + 0.025, 0.135, sash)
    if (sill < 9) {
      box(x - r + 0.04, sill + 0.075, 0.03, x - 0.45, sill + 0.71, 0.45, 0x898373)
      for (let i = 0; i < 6; i++) {
        const y = sill + 0.14 + i * 0.086
        box(x - r + 0.095, y, 0.448, x - 0.49, y + 0.059, 0.47, shadow)
      }
    }
  }
  for (const dx of [-r, -r / 3, r / 3, r])
    box(x + dx - 0.023, 5.44, 0.028, x + dx + 0.023, 14.33, 0.161, sash)
}

function frontage({ face, box, length }) {
  // Separate fascia lengths and drops; no tenant lettering.
  const breaks = [0, 4.55, 6, 10.67, 15.65, 19.25, 23.12, 23.73, length]
  const colors = [0xe4d9c8, 0xbaa891, bronze, 0x126153, 0x374266, 0xe3dcc6, shadow, 0xe3dcc6]
  for (let i = 0; i < colors.length; i++) {
    const l = breaks[i], r = breaks[i + 1], entry = i === 7
    const h = entry ? 3.53 : i === 3 ? 2.56 : 2.89
    const d = entry ? 0.24 : [0.89, 0.48, 0.94, 1.16, 0.91, 0.63, 0.25][i]
    const trim = i < 4 ? bronze : shadow
    box(l, -0.18, 0, r, h, 0.04, entry ? 0x22252d : 0x28353c, 9.375)
    box(l, h - 0.1, 0, r, h, d, trim)
    face([[l, h, d], [r, h, d], [r, 4.36, 0.2], [l, 4.36, 0.2]], colors[i])
    for (const x of [l, r]) face([[x, h, 0], [x, h, d], [x, 4.36, 0.2], [x, 4.36, 0]], trim)
    box(l, 4.33, 0, r, 4.43, 0.26, shadow)
    const count = Math.max(1, Math.round((r - l) / 1.12)), w = (r - l) / count
    for (let j = 0; j < count; j++) {
      const x = l + j * w
      box(x, -0.2, 0.03, x + 0.088, h, 0.16, trim)
      if (j && !entry) box(x + 0.08, -0.2, 0.04, x + w, 0.56, 0.14, trim)
    }
    box(l, 2.22, 0.04, r, 2.32, 0.153, trim)
    if (entry) for (const dx of [-0.119, 0.119]) {
      const x = (l + r) / 2 + dx
      box(x, 0.94, 0.04, x + 0.031, 1.34, 0.207, sash)
    }
  }
}

export function draw(m, { ring, fit }) {
  const [a, b, c, d] = ring, f = rowFrame(m, a, b, -0.68)
  const { box, face, length } = f, { roof, parapet, axes, tiers } = fit
  const u = (b[0] - a[0]) * TILE / 4096 / length, v = (b[1] - a[1]) * TILE / 4096 / length
  const at = ([x, z], y) => [((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096, y,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096]
  face([a, b, c, d].map(p => at(p, roof)), 0x716f68)
  for (const [i, p] of ring.entries()) {
    const q = ring[(i + 1) % 4]
    face([at(p, -1.32), at(q, -1.32), at(q, parapet), at(p, parapet)], brick, 0, i ? 0.8 : 1)
    const edge = rowFrame(m, p, q, -0.68)
    edge.box(0, roof, -0.26, edge.length, parapet, -0.005, brick)
  }
  box(6, roof, -17.68, 11.05, 15.9, -14.92, brick)
  box(0, 14.29, -0.29, length, parapet + 0.01, 0.24, bronze)
  for (const x of axes) bay(f, x, tiers)
  for (let i = 0; i <= 5; i++) {
    const x = 0.51 + i * (length - 1.02) / 5
    for (let n = 0; n < 23; n++) {
      const y = 5.5 + n * 0.381
      box(x - 0.46, y, 0, x + 0.46, y + 0.336, 0.174, pier)
    }
    box(x - 0.08, 4.57, 0, x + 0.08, 4.91, 0.28, shadow)
  }
  frontage(f)
  globe(f, fit)
}
