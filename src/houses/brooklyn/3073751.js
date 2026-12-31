import earcut from 'earcut'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

// DeKalb Library. Local z projects into the garden; d in the survey points inward.
const brick = 0x704042, shadow = 0x573336, stone = 0xc5bbae, cap = 0xd9d2c3
const joint = 0xa19484, iron = 0x292732, pane = 0x53687b

function crown(f, l, r, z, center) {
  const { box } = f
  const back = z - 0.45
  trimBands(f, l, r, [
    [7.65, 7.89, 0, back, z + 0.09, stone], [7.89, 7.95, 0, back, z + 0.15, cap],
    [8.3, 8.39, 0, back, z + 0.13, joint], [8.39, 8.48, 0, back, z + 0.18, stone],
    [8.63, 8.74, 0, back, z + 0.32, joint], [8.74, 8.86, 0, back, z + 0.5, stone],
    [8.86, 8.98, 0, back, z + 0.62, cap], [8.98, 9.17, 0, back, z + 0.37, stone],
  ])
  for (let x = l + 0.21; x < r - 0.1; x += 0.486) {
    box(x - 0.084, 8.43, z, x + 0.084, 8.67, z + 0.43, stone)
  }
  for (const x of [l, r - 1.15]) box(x, 10.23, z - 0.38, x + 1.15, 10.42, z + 0.025, stone)
  {
    // The open strips either side of the central parapet block show sky.
    const a = center - 1.14, b = center + 1.14
    for (const [x, X] of [[l, a], [b, r]]) box(x, 9.16, z - 0.38, X, 10.17, z, brick)
    for (const x of [a - 0.83, b]) {
      for (let j = 0; j < 3; j++) box(x, 9.17 + 0.3 * j, z - 0.38, x + 0.83, 9.46 + 0.3 * j, z + 0.03, stone)
    }
    box(a, 9.17, z - 0.36, b, 9.35, z, joint)
    box(center - 0.19, 9.32, z - 0.32, center + 0.19, 10.14, z, stone)
    for (const side of [-1, 1]) for (let j = 1; j < 4; j++) {
      const x = center + side * (0.18 + j * 0.238)
      box(x - 0.054, 9.35, z - 0.22, x + 0.054, 10.1, z - 0.07, cap)
      box(x - 0.088, 9.45, z - 0.25, x + 0.088, 9.66, z - 0.045, stone)
    }
  }
  box(l, 10.05, z - 0.39, r, 10.25, z + 0.045, stone)
}

function brickWall(f, l, y, r, h, z) {
  panel(f, l, y, r, h, z, brick, brickFace)
  panel(f, l, y, r, h, z - 0.43, shadow)
}

function readingWindow(f, cx, z) {
  // Three lights between the two heavy mullions, with darker narrow sidelights.
  const l = cx - 1.1, r = cx + 1.1, a = cx - 0.61, b = cx + 0.61
  dividedLight(f, a, 3.12, b, 6.8, z - 0.183, pane, {
    trim: iron, edges: false, bars: [{ columns: 3, half: 0.021, z: z - 0.157 }],
  })
  for (const [x, X] of [[l, a], [b, r]]) panel(f, x, 3.12, X, 6.8, z - 0.183, 0x394754, 9.375)
  for (const y of [3.86, 4.43, 5.08]) panel(f, l, y, r, y + 0.04, z - 0.142, iron)
  sashFrame(f, l, 3.12, r, 6.8, {
    stiles: [0.086, z - 0.19, z - 0.086, iron],
    rails: [0.084, z - 0.19, z - 0.076, iron], at: [3.12, 6.716],
  })
  for (const x of [a, b]) {
    f.box(x - 0.091, 3.12, z - 0.19, x + 0.091, 6.8, z - 0.065, iron)
    f.box(x - 0.052, 3.12, z - 0.07, x + 0.052, 6.8, z - 0.035, 0x413f45)
  }
  trimBands(f, l, r, [
    [5.75, 5.89, 0, z - 0.18, z - 0.051, iron],
    [5.87, 5.91, 0, z - 0.06, z - 0.021, 0x454652],
  ])
}

function bay(f, l, r, z, cx, { entry, onReturn } = {}) {
  const { face, box } = f
  const w = entry ? 1.95 : 1.1, a = cx - w, b = cx + w, low = entry ? 1.82 : 3.12
  if (onReturn) {
    // Narrow shadowed recess below the roundel, just around the corner.
    brickWall(f, l, -1.32, 1.74, 8.88, z)
    brickWall(f, 1.74, -1.32, 2.77, 3.04, z)
    brickWall(f, 1.74, 5.67, 2.77, 8.88, z)
    brickWall(f, 2.77, -1.32, a, 8.88, z)
    rectReveal(f, 1.74, 3.12, 2.77, 5.67, { from: z, to: z - 0.4, color: shadow })
    panel(f, 1.74, 3.12, 2.77, 5.67, z - 0.4, iron)
    box(1.74, 3.01, z - 0.41, 2.77, 3.12, z + 0.085, stone)
  } else brickWall(f, l, -1.32, a, 8.88, z)
  brickWall(f, b, -1.32, r, 8.88, z)
  brickWall(f, a, -1.32, b, low - 0.03, z)
  brickWall(f, a, 6.8, b, 8.89, z)
  rectReveal(f, a, low, b, 6.8, { from: z, to: z - 0.183, color: shadow })
  if (entry) {
    for (const x of [l, r]) face([[x, -1.32, 0], [x, -1.32, z], [x, 8.88, z], [x, 8.88, 0]], shadow)
  }
  box(l, -1.32, z - 0.48, r, 0.68, z + 0.07, joint)
  // The outer edges step; the reveal stays straight all the way up the jamb.
  for (let i = 0; i < 13; i++) {
    const y = 1.63 + i * 0.4, width = i % 2 ? 0.61 : 0.75, out = z + (i % 2 ? 0.085 : 0.14)
    box(a - width, y, z - 0.16, a + 0.018, y + 0.39, out, stone)
    box(b - 0.018, y, z - 0.16, b + width, y + 0.39, out, stone)
  }
  box(a - 0.72, 6.785, z - 0.16, b + 0.72, 7.65, z + 0.08, stone)
  for (let i = -4; i <= 4; i++) {
    const x = cx + (i - 0.48) * w / 4.5, X = x + 0.96 * w / 4.5
    const bottom = i ? 6.8 : 6.72, out = z + (i ? 0.125 : 0.2)
    const edge = [[x, bottom], [X, bottom], [X + (X - cx) * 0.32, 7.65], [x + (x - cx) * 0.32, 7.65]]
    const front = edge.map(p => [...p, out])
    face(front, cap)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([front[j], front[k], [...edge[k], z + 0.08], [...edge[j], z + 0.08]], joint)
    }
  }
  trimBands(f, a, b, [
    [7.95, 8.3, 0.72, z, z + 0.055, stone],
    [8.02, 8.23, 0.54, z, z + 0.075, joint],
  ])
  box(a - 0.12, low - 0.14, z - 0.22, b + 0.12, low, z + 0.14, cap)
  if (entry) {
    dividedLight(f, a, low, b, 6.8, z - 0.183, pane, {
      trim: iron, width: 2 * w,
      bars: [{ columns: 6, z: z - 0.14, half: i => Math.abs(i - 3) > 1 ? 0.054 : 0.017 }],
    })
    for (const y of [low, 3.76, 4.38, 5.01, 5.88, 6.72]) {
      panel(f, a, y, b, y + (y > 5.8 ? 0.087 : 0.029), z - 0.113, iron)
    }
    box(cx - 1.14, low, z - 0.21, cx + 1.14, 4.45, z - 0.067, iron)
    for (const x of [cx - 0.54, cx + 0.54]) {
      panel(f, x - 0.46, 2.22, x + 0.46, 4.24, z - 0.055, 0x4a5557, 9.25)
      box(x - 0.03, 2.63, z - 0.08, x + 0.03, 3.21, z + 0.025, 0xb3956d)
    }
  } else readingWindow(f, cx, z)
  crown(f, l, r, z, cx)
}

function roundel(f, x, z) {
  f.box(x - 0.48, 6.15, z, x + 0.48, 7.6, z + 0.06, stone)
  f.box(x - 0.57, 6.07, z, x + 0.57, 6.22, z + 0.23, joint)
  const at = (i, r, out) => [x + r * Math.cos(i * Math.PI / 9), 6.88 + r * Math.sin(i * Math.PI / 9), z + out]
  for (let i = 0; i < 18; i++) {
    f.face([at(i, 0.32, 0.176), at(i, 0.46, 0.094), at(i + 1, 0.46, 0.094), at(i + 1, 0.32, 0.176)], joint)
    f.face([at(i, 0.32, 0.176), at(i + 1, 0.32, 0.176), [x, 6.88, z + 0.21]], cap)
  }
}

function terrace(f) {
  const { box, face } = f
  box(11.05, -1.32, 0.42, 15.65, 1.82, 3.12, joint)
  for (let i = 0; i < 12; i++) box(11.05, -1.32, 3.12 + 0.319 * i, 15.65, 1.82 - (i + 1) * 0.14, 3.439 + 0.319 * i, stone)
  for (const x of [11.14, 15.56]) {
    for (let i = 0; i <= 12; i++) box(x - 0.027, 1.65 - 0.14 * i, 3.09 + i * 0.319, x + 0.027, 2.7 - 0.14 * i, 3.15 + i * 0.319, iron)
    face([[x, 2.7, 3.1], [x, 1.02, 6.94], [x, 1.09, 6.94], [x, 2.77, 3.1]], iron)
  }
}

export function draw(batch, spec) {
  const [a, b, ...back] = spec.ring
  const f = rowFrame(batch, a, b, -0.68), { box, length: w, face } = f
  const side = rowFrame(batch, b, back[0], -0.68)
  bay(f, 0, 7.24, 0, 3.9)
  bay(f, 7.24, 19.28, 0.44, 13.26, { entry: true })
  bay(f, 19.28, w, 0, 22.62)
  for (const x of [8.76, 17.76]) {
    roundel(f, x, 0.44)
    for (const u of [x - 0.46, x + 0.46]) box(u - 0.036, 1.83, 0.43, u + 0.036, 5.69, 0.518, stone)
    for (let j = 0; j < 6; j++) box(x - 0.34, 2.06 + 0.627 * j, 0.42, x + 0.34, 2.31 + 0.627 * j, 0.53, stone)
  }
  terrace(f)
  box(25.02, 3.78, 0, 25.55, 6.69, 0.16, iron)
  lettering({ face: (points, ...rest) => face(points.map(([x, y, z]) => [25.37 - y, 5.57 + x, z]), ...rest) },
    'DEKALB', 0, 0, 0.177, 1.46, 0.177, cap, 0.88, 0)
  bay(side, 0, side.length, 0, 6.39, { onReturn: true })
  roundel(side, 2.28, 0.01)

  // Only the very end of the mapped tail has low returns. Keep it below the faceted rear bay.
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = w / (dx * dx + dz * dz)
  const xy = back.map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    ((z - a[1]) * dx - (x - a[0]) * dz) * scale])
  const tail = xy.splice(4, 2)
  for (const [ring, h] of [[xy, 9.39], [[xy[3], ...tail, xy[4]], 2.285]]) {
    const points = ring.map(([x, z]) => [x, h, z])
    const roof = ring === xy ? [[0, h, 0], [w, h, 0], ...points] : points
    const ix = earcut(roof.flatMap(([x, , z]) => [x, z]))
    for (let j = 0; j < ix.length; j += 3) face(ix.slice(j, j + 3).map(i => roof[i]), 0x786e64)
    for (let i = 1; i < ring.length; i++) {
      const [x, z] = ring[i - 1], [X, Z] = ring[i]
      face([[x, -1.32, z], [X, -1.32, Z], points[i], points[i - 1]], brick, 0, 0.78)
    }
  }
  const left = rowFrame(batch, back.at(-1), a, -0.68)
  left.box(0, -1.32, -0.47, left.length, 10.25, 0, brick)
  const L = [7.624, 13.987, -8.986], R = [18.822, 13.987, -8.986]
  const p = [0, 9.38, 0], q = [26.446, 9.38, 0], r = [26.446, 9.38, -17.972], s = [0, 9.38, -17.972]
  face([p, q, R, L], 0x766767)
  face([L, R, r, s], 0x73615d)
  face([p, L, s], 0x635857)
  face([q, R, r], 0x846f65)
  box(0, 8.81, -18.22, w, 9.57, -17.89, shadow)
  box(9.95, 9.35, -19.9, 16.74, 11.1, -15.79, 0x867b73)
  box(25.35, 8.68, -10.4, 26.52, 14.7, -8.05, brick)
  box(25.33, 13.17, -10.42, 26.54, 13.36, -8.03, stone)
}
