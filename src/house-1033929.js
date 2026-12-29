import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

// West 86th Street at Riverside. The entry face and the longer park face have
// different spacing, but the masonry bands turn the corner at the same heights.
const grade = -0.68, brick = 0xa45c43, stone = 0xd6b897, light = 0xe8d2b0
const shadow = 0xa08875, slate = 0x746d62, sash = 0x383536, bronze = 0x4e5049

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function windowBay(f, l, r, y, h, row, slit) {
  const { box, face } = f, c = (l + r) / 2
  const loop = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = loop[i], b = loop[(i + 1) % 4]
    face([[...a, 0], [...b, 0], [...b, -0.2], [...a, -0.2]], shadow, 0, [1, 0.72, 0.49, 0.67][i])
  }
  panel(f, l, r, y, h, -0.2, row === -1 ? 0x434442 : 0x566170, 9.375)
  if (slit) return
  for (const x of [l, r - 0.056]) panel(f, x, x + 0.056, y, h, -0.178, sash)
  panel(f, l, r, h - 0.071, h, -0.173, sash)
  const rail = (h + y) / 2
  panel(f, l, r, rail - 0.038, rail + 0.038, -0.155, sash)
  if (row < 0) return
  if (row < 9) box(l - 0.09, y - 0.095, -0.08, r + 0.09, y, 0.12, row < 2 ? shadow : light)
  if (row === 2) {
    for (const x of [l - 0.168, r]) box(x, y - 0.22, -0.01, x + 0.168, h, 0.153, stone)
    box(l - 0.185, h, -0.025, r + 0.185, h + 0.18, 0.16, light)
    box(c - 0.52, h + 0.18, -0.015, c + 0.52, h + 0.68, 0.107, stone)
    panel(f, c - 0.423, c + 0.423, h + 0.24, h + 0.64, 0.127, shadow)
    face([[c - 0.38, h + 0.5, 0.14], [c, h + 0.22, 0.18], [c + 0.38, h + 0.5, 0.14], [c, h + 0.66, 0.15]], light)
    box(c - 0.582, h + 0.68, -0.01, c + 0.582, h + 0.78, 0.212, light)
  } else if (row === 3) {
    for (const x of [l - 0.11, c, r + 0.11]) {
      face([[x - 0.132, h, 0.04], [x + 0.132, h, 0.04], [x + 0.21, h + 0.295, 0.04], [x - 0.21, h + 0.295, 0.04]], stone)
    }
  } else if (row === 9) {
    for (const x of [l - 0.13, r]) box(x, y - 0.16, -0.025, x + 0.13, h, 0.12, stone)
    box(l - 0.16, h, -0.02, r + 0.16, h + 0.16, 0.17, light)
  }
}

function street(batch, a, b, fit, north) {
  const f = rowFrame(batch, a, b, grade), { box, length: w } = f
  const code = wallPlan(w, fit.eave, 1, w, 12, 0, 'blank').code
  function wall(l, r, y, h, color) {
    if (color !== brick) return panel(f, l, r, y, h, 0, color)
    function id(x, t) {
      const p = i => (a[i] + (b[i] - a[i]) * x / w) * TILE / 4096
      return batch.vertex(p(0), t + grade, p(1), color, 3, code, x / 2.39)
    }
    batch.quad(id(l, y), id(r, y), id(r, h), id(l, h))
  }
  const axes = north ? fit.north : fit.west
  const slit = north ? 3 : 2
  const levels = [[0.91, 3.54], ...fit.floors]
  let bottom = -0.6
  for (const [index, [y, h]] of levels.entries()) {
    const row = index - 1
    const color = row <= 1 || row === 10 ? stone : brick
    wall(0, w, bottom, y, color)
    bottom = h
    let start = 0
    const piers = []
    for (const [i, c] of axes.entries()) {
      if (row < 0 && (i === slit || (north && c > 9 && c < 16))) continue
      const small = i === slit, radius = small ? 0.23 : row > 7 ? 0.52 : 0.572
      const l = c - radius, r = c + radius
      piers.push([start, l])
      wall(start, l, y, h, color)
      const foot = small ? y + 0.83 : y
      if (small) wall(l, r, y, foot, color)
      windowBay(f, l, r, foot, h, row, small)
      start = r
    }
    wall(start, w, y, h, color)
    piers.push([start, w])
    if (row === 8) {
      for (const [l, r] of piers) {
        for (const t of [32.12, 32.79, 33.46]) panel(f, l, r, t, t + 0.232, 0.046, stone)
      }
    } else if (row === 9) {
      for (const [l, r] of piers) {
        if (r - l < 1.04) continue
        box(l + 0.12, y, 0, r - 0.12, h, 0.08, stone)
        panel(f, l + 0.23, r - 0.23, y + 0.108, h - 0.345, 0.092, 0x855044)
      }
    }
  }
  wall(0, w, bottom, fit.roof, stone)
  for (const [y, h, d, color] of [
    [0, 0.73, 0.091, shadow], [4.04, 4.13, 0.11, shadow], [8.08, 8.21, 0.13, shadow],
    [11.38, 11.61, 0.19, shadow], [11.61, 12.02, 0.284, light],
    [31.48, 31.72, 0.094, stone], [34.27, 34.51, 0.12, stone],
    [34.75, 35.06, 0.236, light], [35.06, 35.32, 0.145, stone],
    [38.08, 38.22, 0.137, shadow], [38.22, 38.43, 0.225, light],
    [42.84, 43.06, 0.317, shadow], [43.06, 43.37, 0.861, stone], [43.37, fit.eave, 1, slate],
  ]) box(north ? 0 : -d, y, -0.094, w, h, d, color)
  for (const y of [0.79, 3.92, 5.23, 7.9, 8.64, 11.26]) {
    box(0, y, -0.012, w, y + 0.033, 0.032, shadow)
  }
  for (let x = 0.48; x < w; x += 1.58) {
    box(x, 42.61, -0.01, x + 0.17, 43.07, 0.71, stone)
    box(x, 42.38, -0.02, x + 0.17, 42.61, 0.41, shadow)
  }
  if (north) {
    box(9.61, -0.3, 0, 15.15, 3.91, 0.082, bronze)
    for (let i = 0; i < 4; i++) {
      const x = 9.81 + i * 1.321
      panel(f, x, x + 1.19, 0.34, 3.31, 0.113, 0x3b4146, 9.375)
    }
    box(8.6, 3.62, -0.084, 16.33, 4.06, 2.89, bronze)
    box(8.53, 4.06, -0.09, 16.4, 4.18, 2.95, 0x303333)
    for (const x of [8.8, 16.01]) box(x, -0.1, 2.59, x + 0.13, 3.66, 2.72, bronze)
  }
  return f
}

function roof(f, ring, fit) {
  const { face, box, length } = f
  const [a, b] = ring
  const u = (b[0] - a[0]) * TILE / 4096 / length, v = (b[1] - a[1]) * TILE / 4096 / length
  const path = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const at = (i, y) => [path[i][0], y, path[i][1]]
  const tris = earcut(path.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map(k => at(k, fit.roof)), slate, 5)
  }
  for (let i = 1; i < path.length - 1; i++) {
    face([at(i, -0.6), at(i + 1, -0.6), at(i + 1, fit.roof), at(i, fit.roof)], 0x956050)
  }
  // The broad eave is well below the two roof terraces behind it.
  const bottom = [[0.76, -0.76], [31.59, -0.76], [31.59, -8.87], [0.76, -8.87]]
  const upper = [[1.94, -1.94], [31.29, -1.94], [31.29, -8.87], [1.94, -8.87]]
  for (let i = 0; i < 4; i++) {
    const at = (j, high) => {
      const [x, z] = (high ? upper : bottom)[j % 4]
      return [x, high ? fit.wing : fit.roof, z]
    }
    face([at(i, false), at(i + 1, false), at(i + 1, true), at(i, true)], 0x727970, 5)
  }
  face(upper.map(([x, z]) => [x, fit.wing, z]), 0x97928c, 5)
  box(1.83, 48.96, -2.19, 31.4, 49.91, -1.79, 0x867e72)
  box(6.96, 43.3, -13.18, 24.48, 49.01, -8.84, slate)
  box(7.06, 43.28, -15.39, 26.87, 45.9, -13.12, 0x867e76)
  box(10.35, 48.94, -9.35, 22.52, 51.3, -3.08, 0x83786a)
  const corners = [[10.35, -3.08], [22.52, -3.08], [22.52, -9.35], [10.35, -9.35]]
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i], [s, t] = corners[(i + 1) % 4]
    face([[x, 51.3, z], [s, 51.3, t], [16.35, 54.79, -7.63]], 0x788379, 5)
  }
  box(10.4, 45.8, -15.31, 22.53, fit.center, -9.12, 0xa2998a)
  box(11.3, 53.18, -13.08, 16.72, 54.84, -11.06, 0x827b74)
  box(15.91, 53.32, -8.76, 17.1, 56.33, -7.65, 0x7e7975)
  box(20.63, 43.25, -20.16, 23.21, 46.91, -15.26, 0x947c69)
  box(21.15, 46.8, -19.7, 22.95, 52.21, -16.39, 0x897866)
}

export function draw(batch, { ring, fit }) {
  street(batch, ring.at(-1), ring[0], fit, true)
  const f = street(batch, ring[0], ring[1], fit, false)
  roof(f, ring, fit)
}
