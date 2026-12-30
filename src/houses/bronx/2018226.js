import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'
import { wallPlan } from '../../facades.js'

// Use the standard residential side-wall shader on unsurveyed returns.
function side(m, a, b, height) {
  const points = [a, b].map(p => p.map(t => t * TILE / 4096))
  const [[x, z], [r, d]] = points
  const { code, left, bays } = wallPlan(Math.hypot(r - x, d - z), height - 0.68, 1, 0, 6)
  m.quad(
    m.vertex(x, -1.4, z, brick, 0.8, code, left),
    m.vertex(r, -1.4, d, brick, 0.8, code, left + bays),
    m.vertex(r, height - 0.68, d, brick, 0.96, code, left + bays),
    m.vertex(x, height - 0.68, z, brick, 0.96, code, left),
  )
}

function roof(m, ring, height) {
  const ids = ring.map(([x, z]) => m.vertex(x * TILE / 4096, height - 0.68, z * TILE / 4096, 0x817975, 1, 5))
  for (const i of earcut(ring.flat())) m.indices.push(ids[i])
}

const brick = 0x9d6346, stone = 0xf0ddbc, trim = 0xc6ae91, iron = 0x342928
const rows = [[3.05, 4.88], [6.25, 8.13], [9.54, 11.42], [12.65, 14.48], [15.79, 17.36], [18.76, 20.25]]

function sash(f, x, y, h, width = 1.06) {
  const l = x - width / 2, r = x + width / 2, mid = (h + y) / 2
  panel(f, l, y, r, h, 0.049, iron)
  panel(f, l + 0.077, y + 0.08, r - 0.077, h - 0.112, 0.057, 0x394852, 9.375)
  panel(f, l + 0.03, mid - 0.035, r - 0.03, mid + 0.036, 0.076, iron)
  f.box(l - 0.076, y - 0.092, 0, r + 0.076, y, 0.164, trim)
  panel(f, l - 0.016, h, r + 0.016, h + 0.106, 0.063, 0x633628)
}

function quoin(f, edge, sign) {
  for (let i = 0; i < 83; i++) {
    const y = 0.27 * i, b = edge + sign * (i % 2 ? 0.231 : 0.364)
    panel(f, Math.min(b, edge), y, Math.max(b, edge), y + 0.256, 0.074, i % 3 ? stone : 0xdccbad)
  }
}

function crown(f, l, r, y, n) {
  corniceBands(f, l, r, 20.29, [
    [y, -0.26, 0, brick],
    [y + 0.073, -0.29, 0.04, trim],
  ])
  const w = (r - l) / (n - 0.46)
  const merlon = [
    [y + 0.073, y + 0.498, 0, -0.26, 0, brick],
    [y + 0.498, y + 0.59, 0.024, -0.3, 0.073, stone],
  ]
  for (let i = 0; i < n; i++) {
    const x = l + i * w
    trimBands(f, x, x + w * 0.54, merlon)
  }
}

function turret(f, i) {
  const wide = i === 0 || i === 22
  const end = f.length, start = i === 0 ? 2.33 : 0, x = i === 0 ? 3.87 : end / 2
  const w = wide ? 1.06 : end * 0.62
  panel(f, 0, -0.72, end, 20.3, 0, brick)
  panel(f, start, 0, end, 5.48, 0.008, 0x645650)
  for (let j = 0; j < 17; j++) {
    for (let t = start + (j % 2) * 0.36; t < end - 0.13; t += 0.72) {
      panel(f, t, j * 0.32, Math.min(t + 0.693, end), j * 0.32 + 0.303, 0.017, [0x77614e, 0x665851, 0x817468][j % 3])
    }
  }
  // Broken courses of contrasting brick, kept behind the sashes and quoins.
  for (let j = 0; j < 179; j++) {
    const y = 5.55 + j * 0.09
    for (let u = (j * 17 % 23) / 31; u < end - 0.24; u += 0.84) {
      panel(f, u, y, u + 0.216, y + 0.067, 0.018, j % 3 ? 0x87533d : 0xbc8056)
    }
  }
  for (const [y, h] of rows) sash(f, x, y, h, w)
  if (start) {
    crown(f, 0, start, 21.2, 2)
    for (let j = 0; j < 79; j++) panel(f, 0, j * 0.27, j % 2 ? 0.33 : 0.22, j * 0.27 + 0.254, 0.057, stone)
    f.box(0, 17.04, 0, start, 17.14, 0.11, stone)
  }
  crown(f, start, end, 22.28, wide ? 3 : 2)
  f.box(start, 17.77, 0, end, 17.89, 0.135, stone)
  if (!wide) return
  quoin(f, start, 1)
  quoin(f, end, -1)
  for (const s of [-1, 1]) {
    const t = x + s * 0.78
    f.box(t - 0.12, 21.77, 0, t + 0.12, 22.26, 0.144, trim)
    f.box(t - 0.17, 22.08, 0.14, t + 0.17, 22.21, 0.22, stone)
  }
  for (const y of [2.09, 20.95]) {
    const radius = y < 3 ? 0.57 : 0.205
    f.box(x - radius, y, 0, x + radius, y + 1.65 * radius, 0.115, trim)
    f.face([[x - radius * 0.78, y + 1.4 * radius, 0.143], [x + radius * 0.78, y + 1.4 * radius, 0.143],
      [x, y + 0.18 * radius, 0.143]], stone)
  }
  sash(f, x, 0.26, 2.08)
}

function gate(f) {
  const w = f.length, mid = w / 2
  for (const x of [0.26, mid - 1.67, mid + 1.67, w - 0.26]) {
    f.box(x - 0.245, -0.3, -0.43, x + 0.245, 3.03, 0.07, stone)
    for (const y of [0.17, 2.72, 3.03]) f.box(x - 0.285, y, -0.47, x + 0.285, y + 0.117, 0.107, 0xf2eadc)
    panel(f, x - 0.102, 2.15, x + 0.102, 2.57, 0.083, 0x59362b)
  }
  for (const [a, b] of [[0.48, mid - 1.9], [mid + 1.9, w - 0.48]]) {
    f.box(a, -0.4, -0.31, b, 1.29, -0.024, stone)
    f.box(a, 1.29, -0.37, b, 1.42, 0.031, 0xf1e9d4)
  }
  // Thin surface bars across the opening, without a solid collision slab.
  for (const y of [0.28, 1.5, 2.42]) panel(f, 0.47, y, w - 0.47, y + 0.067, -0.086, iron)
  for (let i = 0; i <= 62; i++) {
    const x = 0.46 + (w - 0.92) * i / 62
    panel(f, x - 0.019, 0.28, x + 0.019, 2.59, -0.092, iron)
    panel(f, x - 0.034, 2.52, x + 0.034, 2.61, -0.085, iron)
  }
}

function gable(f, x) {
  const a = x - 1.85, b = x + 1.85
  panel(f, a, 12.18, b, 20.3, 0.022, 0xad7f59)
  f.face([[a, 20.3, 0.022], [b, 20.3, 0.022], [x, 22.47, 0.022]], 0xad7f59)
  for (const u of [a, b]) {
    f.face([[u, 20.18, 0.08], [x, 22.33, 0.08], [x, 22.57, 0.08], [u, 20.42, 0.08]], iron)
    for (const y of [14.81, 18.12]) {
      f.face([[u, y, 0.04], [x, y - 0.34, 0.04], [x, y - 0.2, 0.04], [u, y + 0.14, 0.04]], 0x714128)
    }
    panel(f, u - 0.068, 12.19, u + 0.068, 20.31, 0.044, 0x70412d)
  }
  for (const y of [12.21, 14.91, 18.23, 20.42]) panel(f, a, y, b, y + 0.155, 0.038, 0x693628)
  panel(f, x - 0.06, 20.43, x + 0.06, 22.49, 0.058, iron)
}

function escape(f) {
  const x = f.length / 2
  for (const [y] of rows.slice(1)) {
    f.box(x - 1.87, y - 0.45, 0.04, x + 1.87, y - 0.36, 1.08, iron)
    f.box(x - 1.87, y + 0.54, 1.06, x + 1.87, y + 0.6, 1.11, iron)
    for (let j = -11; j <= 11; j++) {
      const u = x + j * 0.166
      panel(f, u - 0.02, y - 0.39, u + 0.02, y + 0.56, 1.084, iron)
    }
    if (y > 7) {
      for (let j = 0; j < 12; j++) {
        const t = y - 0.45 - j * 0.258, u = x - 1.29 + j * 0.177
        f.box(u, t - 0.04, 0.27, u + 0.18, t, 1.01, iron)
      }
    }
  }
}

export function draw(m, { ring }) {
  roof(m, ring, 20.3)
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const f = rowFrame(m, a, b, -0.68)
    if ([0, 1, 21, 22].includes(i)) {
      turret(f, i)
      continue
    }
    if (i === 3 || i === 19) {
      panel(f, 0, -0.72, f.length, 20.3, 0, brick)
      for (const x of [2.21, f.length - 2.21]) gable(f, x)
      for (const x of [2.21, 4.87, 7.52, 9.19, f.length - 2.21]) {
        for (const [y, h] of rows) sash(f, x, y, h)
      }
      continue
    }
    side(m, a, b, 20.3)
    f.box(0, 20.3, -0.18, f.length, i === 31 || i === 23 ? 21.41 : 21.02, 0, brick)
    if (i === 31 || i === 23) escape(f)
  }
  gate(rowFrame(m, ring[3], ring[20], -0.68))
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  // High clusters inside the roof, represented by their core extents.
  for (const [x, d, h] of [[-7.45, 12.18, 23.61], [23.28, 19.48, 23.59], [-0.76, 45.38, 23.61],
    [-18.98, 38.48, 23.79], [18.36, 45.93, 23.58], [23.12, 35.24, 23.6]]) {
    f.box(x - 0.91, 20.3, -d - 0.82, x + 0.91, h, -d + 0.82, brick)
    f.box(x - 0.97, h, -d - 0.88, x + 0.97, h + 0.1, -d + 0.88, trim)
  }
}
