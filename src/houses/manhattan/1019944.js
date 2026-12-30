import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { archHead } from '../../kit/arches.js'

const render = 0x84919b, base = 0x687580, trim = 0xefe6d3, shadow = 0x433e3e
const steel = 0x22272e, rail = 0x363c45, slate = 0x50535a

function shell(f, [a, b, c, d]) {
  const { length: w, face } = f
  const unit = TILE / 4096, u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  function corner([x, z]) {
    x = (x - a[0]) * unit
    z = (z - a[1]) * unit
    return [x * u + z * v, x * v - z * u]
  }
  const [xl, dl] = corner(d), [xr, dr] = corner(c)
  const section = depth => [xl * depth / dl, w + (xr - w) * depth / dr]
  // Cross sections include the two party lines and, on the high roof, the ridge.
  function cut(depth, level) {
    const [l, r] = section(depth)
    if (level) return [[l, level, -depth], [r, level, -depth]]
    const ridge = 3.414 + 0.00425 * depth
    return [l, ridge, r].map(x => [x, 16.671 - 0.00465 * depth - 0.76 * Math.abs(x - ridge), -depth])
  }
  const foot = ([x, , z], y) => [x, y, z]
  function run(front, back) {
    for (let i = 1; i < front.length; i++) {
      face([front[i - 1], front[i], back[i], back[i - 1]], slate, 5)
    }
    for (const i of [0, front.length - 1]) {
      const p = front[i], q = back[i]
      const wall = [foot(p, -0.48), foot(q, -0.48), q, p]
      face(i ? wall : wall.reverse(), base)
    }
  }
  function end(row, y, front) {
    for (let i = 1; i < row.length; i++) {
      const p = row[i - 1], q = row[i]
      const wall = [foot(p, y), foot(q, y), q, p]
      face(front ? wall : wall.reverse(), front ? steel : base)
    }
  }
  const gable = cut(1.25), rear = cut(14.85)
  run(cut(0, 13.07), cut(1.25, 13.07))
  end(gable, 13.07, true)
  run(gable, rear)
  end(rear, 12.13, false)
  run(cut(14.85, 12.13), cut(16.15, 12.13))
  end(cut(16.15, 12.13), 9.93, false)
  const last = [[xl, 9.93, -dl], [xr, 9.93, -dr]]
  run(cut(16.15, 9.93), last)
  end(last, -0.48, false)

  // Dark projecting rake and divided high glazing.
  for (const [p, q] of [[gable[0], gable[1]], [gable[1], gable[2]]]) {
    face([foot(p, p[1] - 0.2), foot(q, q[1] - 0.2), q, p].map(([x,y]) => [x,y,-1.17]), rail)
    face([[p[0],p[1],-1.17], [q[0],q[1],-1.17], q, p], slate, 5)
  }
  const x = gable[1][0]
  dividedLight(f, x - 1.55, 13.38, x + 1.55, 15.33, -1.21, 0x83a5b0, {
    trim: rail, bars: [{ columns: 3, z: -1.19, half: 0.033 }, { rows: 2, z: -1.18, half: 0.039 }],
  })
}

function opening(f, [l, y, r, h], lower) {
  const { face, box } = f
  for (const x of [l, r]) {
    face([[x,y,0], [x,h,0], [x,h,-0.16], [x,y,-0.16]], shadow)
    box(x - 0.045, y, -0.12, x + 0.045, h, 0.006, trim)
  }
  box(l - 0.08, y - 0.095, -0.17, r + 0.08, y, 0.115, trim)
  dividedLight(f, l, y, r, h, -0.16, lower ? 0x584742 : 0x809198, {
    trim, bars: [{ columns: lower ? 2 : 1, z: -0.102, half: 0.024 }, { rows: 2, z: -0.084, half: 0.034 }],
  })
  if (lower) {
    // Fine vertical grille behind the larger cross of the sash.
    for (let i = 1; i < 12; i++) {
      const x = l + (r - l) * i / 12
      panel(f, x - 0.009, y, x + 0.009, h, -0.131, 0xbda78f)
    }
    for (const level of [y + 0.13, h - 0.13]) {
      panel(f, l, level, r, level + 0.025, -0.122, 0xbda78f)
    }
  }
  archHead(f, { x: (l + r) / 2, spring: h, radius: (r - l) / 2, rise: 0.055, segments: 12 }, arch => {
    arch.fan(-0.16, shadow)
    arch.band(0, -0.16, 0, 0.015, trim)
    arch.band(0, 0.015, 0.075, 0.015, trim)
    arch.band(0.075, 0.015, 0.115, 0.06, shadow)
    arch.spandrel(h + 0.16, render)
  })
}

function escape(f, [low, high]) {
  const { box, face } = f, l = 0.42, r = 4.7
  for (const y of [low, high]) {
    box(l, y - 0.11, 0.94, r, y, 1.01, steel)
    box(l, y + 0.83, 0.97, r, y + 0.88, 1.01, steel)
    for (let i = 0; i <= 28; i++) {
      const x = l + (r - l - 0.023) * i / 28
      box(x, y, 0.98, x + 0.023, y + 0.83, 1, rail)
    }
    for (const x of [l, r - 0.06]) {
      box(x, y - 0.11, 0, x + 0.06, y, 0.94, steel)
      box(x, y + 0.83, 0, x + 0.043, y + 0.88, 0.97, steel)
      for (let i = 0.1; i < 0.98; i += 0.14) box(x, y, i, x + 0.021, y + 0.83, i + 0.021, rail)
    }
    for (let z = 0.04; z < 0.94; z += 0.1) {
      const gap = y === high && z > 0.2
      box(l, y - 0.07, z, gap ? 1.55 : r, y - 0.01, z + 0.04, steel)
      if (gap) box(3.93, y - 0.07, z, r, y - 0.01, z + 0.04, steel)
    }
  }
  for (const z of [0.25, 0.89]) {
    for (const dy of [0, 0.74]) {
      face([[1.55,low+dy,z], [3.93,high+dy,z], [3.93,high+dy+0.064,z], [1.55,low+dy+0.064,z]], rail)
    }
  }
  for (let i = 1; i < 14; i++) {
    const x = 1.55 + 2.38 * i / 14, y = low + (high - low) * i / 14
    box(x - 0.09, y - 0.04, 0.25, x + 0.09, y, 0.89, steel)
    if (i % 4 === 1) box(x, y, 0.88, x + 0.025, y + 0.78, 0.905, rail)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  const { length: w, box } = f
  panel(f, 0, -0.48, w, 2.31, 0, base)
  let bottom = 2.31
  for (const [i, aperture] of fit.openings.entries()) {
    const [l, y, r, h] = aperture
    panel(f, 0, bottom, w, y, 0, render)
    panel(f, 0, y, l, h + 0.16, 0, render)
    panel(f, r, y, w, h + 0.16, 0, render)
    opening(f, aperture, i === 0)
    bottom = h + 0.16
  }
  panel(f, 0, bottom, w, 11.1, 0, render)
  box(0.56, 2.38, 0, 1.79, 2.57, 0.29, steel)
  box(0.53, 2.57, 0, 1.82, 2.61, 0.325, rail)
  for (let i = 0; i < 8; i++) {
    const x = 0.58 + i * 0.165
    box(x, 2.61, 0.274, x + 0.025, 2.78, 0.3, rail)
  }
  box(0.58, 2.78, 0.27, 1.76, 2.808, 0.305, rail)
  for (const x of [0.64, 1.65]) box(x, 2.21, 0, x + 0.05, 2.38, 0.18, rail)
  box(1.91, 4.5, 0, 2.39, 4.83, 0.045, shadow)
  for (let i = 0; i < 6; i++) box(1.93 + i * 0.08, 4.5, 0.045, 1.96 + i * 0.08, 4.83, 0.06, base)
  escape(f, fit.landings)
  corniceBands(f, 0, w, 11.1, [
    [11.19, -0.05, 0.15, trim], [11.39, -0.05, 0.09, 0xb7a58f],
    [11.5, -0.05, 0.24, trim], [12.18, -0.05, 0.18, 0xcebaa1],
    [12.3, -0.05, 0.34, trim], [12.85, -0.05, 0.27, 0xc6b49c],
    [13.07, 0, 0.41, trim],
  ])
}
