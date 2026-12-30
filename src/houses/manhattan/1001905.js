import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'

const ivory = 0xe7dfd0, highlight = 0xfaf4e6, recess = 0xab9986, warm = 0xd0c3b2
const sash = 0x543733, dark = 0x342828, grade = -0.68

function shaft(f, x, y, h, level) {
  const foot = level ? y + 0.23 : 1.25
  const crown = h - 0.12
  const base = level ? y : 0
  f.box(x - 0.34, base, 0.14, x + 0.34, foot, 0.51, warm)
  panel(f, x - 0.36, foot - 0.11, x + 0.36, foot, 0.54, highlight)
  // Three facets on the projecting shaft, with the spiral confined to its lower half.
  const w = level ? 0.22 : 0.29
  for (const s of [-1, 1]) {
    const a = x + s * w, b = x + s * w * 0.54
    f.face([[a, foot, 0.17], [b, foot, 0.485], [b, crown, 0.485], [a, crown, 0.17]], s < 0 ? ivory : warm)
  }
  panel(f, x - w * 0.54, foot, x + w * 0.54, crown, 0.485, highlight)
  if (level < 5) {
    const mid = (foot + crown) / 2
    panel(f, x - w, mid, x + w, mid + 0.064, 0.5, warm)
    for (let i = 0; i < 3; i++) {
      const p = foot + (mid - foot) * (i + 0.28) / 3
      f.face([[x - 0.13, p, 0.5], [x + 0.13, p + 0.16, 0.5],
        [x + 0.13, p + 0.21, 0.5], [x - 0.13, p + 0.05, 0.5]], warm)
    }
  }
  f.face([[x - w, crown, 0.5], [x + w, crown, 0.5],
    [x + 0.38, h + 0.14, 0.56], [x - 0.38, h + 0.14, 0.56]], ivory)
  panel(f, x - 0.385, h + 0.14, x + 0.385, h + 0.23, 0.58, highlight)
}

function elevation(f, stations, fit, side) {
  const w = f.length, last = stations.length - 1
  const piers = side ? [0, 6, 12, last] : [0, last]
  const l = side ? -0.4 : 0, r = side ? w : w + 0.4
  f.box(0, -1.35, -0.13, w, fit.cornice, 0.052, recess)
  for (const [level, [y, h]] of fit.tiers.entries()) {
    const attic = level === 5, heavy = level >= 4
    const cap = attic ? fit.cornice : fit.tiers[level + 1][0]
    const lip = heavy ? 0.85 : 0.61
    corniceBands(f, l, r, h + 0.21, [
      [h + 0.35, 0, 0.58, ivory], [cap - 0.31, 0, 0.43, warm],
      [cap - 0.2, 0, lip - 0.09, recess], [cap, 0, lip, highlight],
    ])
    if (heavy) {
      for (let x = 0.17; x < w; x += 0.52) {
        panel(f, x - 0.11, cap - 0.66, x + 0.11, cap - 0.31, 0.67, ivory)
        f.face([[x - 0.11, cap - 0.66, 0.43], [x + 0.11, cap - 0.66, 0.43],
          [x + 0.11, cap - 0.66, 0.67], [x - 0.11, cap - 0.66, 0.67]], recess)
      }
    }
    for (const [i, x] of stations.entries()) {
      const pier = piers.includes(i)
      if (pier) {
        const left = i === 0 ? l : i === last ? x - 0.42 : x - 1.55
        const right = i === last ? r : x + 0.39
        const c = (left + right) / 2
        f.box(left, y, 0.03, right, h + 0.21, 0.47, ivory)
        panel(f, c - 0.24, y + 0.15, c + 0.24, h, 0.48, warm)
        panel(f, c - 0.2, y + 0.22, c + 0.2, h - 0.07, 0.49, ivory)
        f.face([[c, h - 0.1, 0.51], [c + 0.17, h - 0.31, 0.51],
          [c, h - 0.52, 0.51], [c - 0.17, h - 0.31, 0.51]], highlight)
      } else shaft(f, x, y, h, level)
      if (!i) continue
      const a = stations[i - 1] + (piers.includes(i - 1) ? 0.4 : 0.24)
      const b = x - (pier ? i === last ? 0.43 : 1.56 : 0.24)
      const door = !level && (side ? i === 4 : i === 4 || i === 6)
      const sill = level ? y : door ? 0.12 : side ? 1.19 : 0.57
      if (!level) panel(f, a, 0, b, sill, 0.15, door ? dark : warm)
      const glass = level ? (i + level) % 4 ? 0x526070 : 0x707878 : 0x28323e
      dividedLight(f, a, sill, b, h, 0.087, glass, { trim: sash, bars: [
        { columns: 1, half: 0.065, z: 0.113 },
        { rows: level && !attic ? 2 : 1, half: 0.057, z: 0.126 },
      ] })
      if (!level) {
        panel(f, a, 2.86, b, 3.05, 0.155, sash)
        if (door) panel(f, (a + b) / 2 - 0.07, sill, (a + b) / 2 + 0.07, 2.86, 0.16, sash)
      }
    }
  }
}

export function draw(m, { ring, fit }) {
  const [a, b, c] = ring
  const front = rowFrame(m, a, b, grade)
  const scale = TILE / 4096, u = (b[0] - a[0]) * scale / front.length, v = (b[1] - a[1]) * scale / front.length
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale])
  const top = roofCap(front, plan, (_, z) => fit.roof + fit.fall * z, 0x948c84)
  for (let i = 2; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const wall = rowFrame(m, ring[i], ring[j], grade)
    const d = 0.045
    wall.face([[0, -1.35, d], [wall.length, -1.35, d], [wall.length, top[j][1], d],
      [0, top[i][1], d]], 0xb8a999)
  }
  elevation(front, fit.front, fit, false)
  elevation(rowFrame(m, b, c, grade), fit.side, fit, true)
  const x = front.length / 2, y = fit.cornice
  front.box(x - 1.91, y, -0.48, x + 1.91, y + 1.19, 0.26, ivory)
  panel(front, x - 1.62, y + 0.23, x + 1.62, y + 0.93, 0.28, warm)
  for (const [half, rise, depth, color] of [[2.22, 1.14, 0.32, highlight], [1.64, 0.84, 0.35, recess], [1.21, 0.62, 0.38, ivory]]) {
    front.face([[x - half, y + 1.19, depth], [x + half, y + 1.19, depth],
      [x, y + 1.19 + rise, depth]], color)
  }
}
