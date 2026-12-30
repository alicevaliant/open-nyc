import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'

const grade = -0.68
const iron = 0x34353a, edge = 0x525055, sill = 0x574039, stone = 0xad9580
const brick = 0xad5644, reveal = 0x673e34, sash = 0xd2cec2

// Continuous blank brick bond between cut openings. Keep the wall at the
// original line below the first sill for the separately rendered storefront.
function wall(m, a, b, f, fit) {
  const code = wallPlan(f.length, 18.53, 1, f.length, 5, 0, 'blank').code
  function vertex(x, y) {
    const pos = i => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return m.vertex(pos(0), y + grade, pos(1), brick, 3, code, x / 2.55)
  }
  function pier(l, bottom, r, top) {
    m.quad(vertex(l, bottom), vertex(r, bottom), vertex(r, top), vertex(l, top))
  }
  let y = -0.48
  for (const [i, [bottom, top]] of fit.rows.entries()) {
    pier(0, y, f.length, bottom)
    let x = 0
    for (const [j, center] of fit.bays.entries()) {
      const l = center - 0.44, r = center + 0.44
      pier(x, bottom, l, top)
      x = r
      if (j === 3 && !i) {
        for (let k = 1; k < 7; k++) {
          const bar = l + (r - l) * k / 7
          f.box(bar - 0.012, bottom, 0, bar + 0.012, top, 0.04, iron)
        }
        for (const h of [bottom + 0.56, top - 0.56]) f.box(l, h, 0, r, h + 0.03, 0.045, iron)
      }
      if ((j === 0 && i > 0) || (j === 3 && i === 2)) {
        f.box(l + 0.045, bottom, -0.12, r - 0.045, bottom + 0.4, 0.34, sash)
        for (let k = 0; k < 5; k++) {
          const h = bottom + 0.05 + k * 0.065
          panel(f, l + 0.09, h, r - 0.17, h + 0.04, 0.345, iron)
        }
      }
      opening(f, l, r, bottom, top, i === 1 && j >= 2)
    }
    pier(x, bottom, f.length, top)
    f.box(0, top + 0.025, 0, f.length, top + 0.14, 0.026, stone)
    y = top
  }
  pier(0, y, f.length, fit.front)
}

function opening(f, l, r, y, h, transom) {
  const { box, face } = f
  for (const x of [l, r]) {
    face([[x, y, 0], [x, h, 0], [x, h, -0.15], [x, y, -0.15]], reveal)
  }
  face([[l, h, 0], [r, h, 0], [r, h, -0.15], [l, h, -0.15]], reveal)
  const head = transom ? h - 0.37 : h
  if (transom) panel(f, l, head, r, h, -0.145, 0x714942)
  dividedLight(f, l, y, r, head, -0.15, 0x37444c, {
    trim: sash,
    bars: [{ columns: 1, z: -0.11, half: 0.04 }, { rows: 2, z: -0.09, half: 0.035 }],
  })
  box(l - 0.13, y - 0.12, -0.16, r + 0.13, y + 0.01, 0.18, sill)
  for (const x of [l, r]) box(x - 0.06, y - 0.23, 0, x + 0.06, y - 0.12, 0.115, sill)
  box(l - 0.11, h, 0, r + 0.11, h + 0.32, 0.095, sill)
  box(l - 0.16, h + 0.3, 0, r + 0.16, h + 0.37, 0.17, 0x493735)
  // Shallow curved drip below the straight head.
  const point = (k, dy) => [l - 0.1 + (r - l + 0.2) * k / 8,
    h + 0.1 + dy + 0.009 * (k - 4) ** 2, 0.118]
  for (let k = 0; k < 8; k++) {
    face([point(k, 0), point(k + 1, 0), point(k + 1, 0.06), point(k, 0.06)], 0x855c4c)
  }
}

function escape(f, levels) {
  const { box, face } = f
  const l = 1.93, r = 5.96, d = 1.03
  for (const [i, y] of levels.entries()) {
    // Open landings with a stair well, front & return guards and wall knees.
    box(l, y - 0.12, d - 0.08, r, y, d, iron)
    box(l, y + 0.85, d - 0.055, r, y + 0.9, d, edge)
    for (let k = 0; k < 25; k++) {
      const x = l + (r - l - 0.03) * k / 24
      box(x, y, d - 0.041, x + 0.03, y + 0.85, d - 0.011, iron)
      const full = !i || x < 2.57 || x > 4.94
      box(x, y - 0.075, 0, x + 0.046, y, full ? d - 0.08 : 0.32, edge)
    }
    for (const x of [l, r - 0.045]) {
      box(x, y - 0.12, 0, x + 0.045, y, d, iron)
      box(x, y + 0.85, 0, x + 0.045, y + 0.9, d, iron)
      for (let k = 1; k < 6; k++) box(x, y, k * 0.16, x + 0.032, y + 0.85, k * 0.16 + 0.03, iron)
      face([[x, y - 0.86, 0], [x, y - 0.73, 0], [x, y - 0.08, d], [x, y - 0.21, d]], iron)
    }
    if (!i) continue
    const low = levels[i - 1]
    for (const z of [0.32, 0.91]) {
      face([[2.62, y, z], [4.92, low, z], [4.92, low - 0.17, z], [2.62, y - 0.17, z]], iron)
    }
    for (let k = 1; k < 14; k++) {
      const x = 2.62 + k * 2.3 / 14, h = y - (y - low) * k / 14
      box(x - 0.09, h - 0.053, 0.32, x + 0.09, h, 0.91, iron)
    }
  }
  for (const x of [l, l + 0.55]) box(x, 4.22, d, x + 0.044, 8.12, d + 0.045, iron)
  for (let i = 0; i < 13; i++) box(l, 4.3 + i * 0.3, d, l + 0.55, 4.335 + i * 0.3, d + 0.04, iron)
}

export function draw(m, { ring, fit }) {
  const [a, b, , back] = ring
  const f = rowFrame(m, a, b, grade)
  const { length: w, box } = f
  const dx = (b[0] - a[0]) * TILE / 4096 / w, dz = (b[1] - a[1]) * TILE / 4096 / w
  const x = (back[0] - a[0]) * TILE / 4096, z = (back[1] - a[1]) * TILE / 4096
  const s = dx * x + dz * z, depth = dz * x - dx * z
  const plan = [[0, 0], [w, 0], [w + s, -depth], [s, -depth]]
  const rim = roofCap(f, plan, (_, v) => fit.front + fit.slope * v, 0x817974)
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    const foot = k => [plan[k][0], -0.48, plan[k][1]]
    f.face([foot(i), foot(j), rim[j], rim[i]], 0x865c4b)
  }
  wall(m, a, b, f, fit)
  corniceBands(f, 0, w, 17.13, [
    [17.22, 0, 0.12, sill], [17.44, 0, 0.065, brick], [17.52, 0, 0.14, sill],
    [18.28, 0, 0.09, 0x634640], [18.4, 0, 0.37, sill],
    [18.64, -0.19, 0.42, 0x483b37], [18.79, -0.22, 0.47, edge],
  ])
  for (let i = 0; i < 24; i++) {
    const c = (i + 0.5) * w / 24
    box(c - 0.052, 18.02, 0.08, c + 0.052, 18.28, 0.32, sill)
    if (i % 3 === 1) box(c - 0.071, 17.57, 0.08, c + 0.071, 18.1, 0.235, 0x533e39)
  }
  escape(f, fit.landings)
}
