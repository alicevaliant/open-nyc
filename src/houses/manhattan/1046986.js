import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0xb36c57, base = 0x81463a, pale = 0xf1e3c7, limestone = 0xdcc8a7
const dark = 0x352c2b, glass = 0x495460, frame = 0x373534, shadow = 0x673f35

// Recesses cut through the street plane. The pale panels below the sashes
// are distinct from the thin continuous ledges at the story divisions.
function sash(f, x, bottom, sill, head) {
  const l = x - 0.66, r = x + 0.66
  const corners = [[l, sill], [r, sill], [r, head], [l, head]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, -0.21], [...a, -0.21]], shadow)
  }
  panel(f, l, bottom, r, sill, 0, brick)
  f.box(l + 0.06, bottom + 0.18, 0, r - 0.06, sill - 0.06, 0.053, limestone)
  f.box(l - 0.05, sill - 0.11, -0.21, r + 0.05, sill, 0.094, pale)
  panel(f, l, sill, r, head, -0.21, frame)
  dividedLight(f, l + 0.082, sill + 0.093, r - 0.082, head - 0.08, -0.19, glass, {
    trim: frame, edges: false, bars: [{ rows: 2, z: -0.16, half: 0.039 }],
  })
}

function entrance(f) {
  const x = 3.98, spring = 2.37, radius = 1.4, l = x - radius, r = x + radius
  panel(f, 0, -0.38, l, 3.77, 0, base)
  panel(f, r, -0.38, f.length, 3.77, 0, base)
  panel(f, l, -0.38, r, 0, 0, dark)
  panel(f, l, 0, r, spring, -0.39, dark)
  archHead(f, { x, spring, radius, rise: 0.79, segments: 24 }, a => {
    a.spandrel(3.77, base)
    a.fan(-0.39, dark, 0)
    a.band(0, -0.39, 0, 0.09, shadow)
    a.band(0.12, 0.09, 0, 0.09, pale)
    a.band(0.12, 0, 0.12, 0.09, limestone)
    a.band(0.36, 0.045, 0.27, 0.045, limestone)
    a.band(0.36, 0, 0.36, 0.045, shadow)
  })
  for (const side of [-1, 1]) {
    const jamb = x + side * radius
    f.box(jamb - 0.01, 0, -0.39, jamb + 0.01, spring, 0.01, shadow)
    const lip = jamb + side * 0.06
    f.box(lip - 0.06, 0, 0, lip + 0.06, spring, 0.09, pale)
    f.box(lip - 0.18, 0, 0.01, lip + 0.18, 1.08, 0.15, limestone)
    f.box(lip - 0.22, 1.08, 0.01, lip + 0.22, 1.17, 0.2, pale)
    const leaf = x + side * 0.64
    panel(f, leaf - 0.62, 0.06, leaf + 0.62, 2.28, -0.36, 0x4b332b)
  }
  f.box(l, -0.04, -0.4, r, 0.045, 0.03, limestone)
  f.box(0, 0, 0, l - 0.12, 0.88, 0.06, limestone)
  f.box(r + 0.12, 0, 0, f.length, 0.88, 0.06, limestone)
  // Small dark round-headed inset visible west of the portal.
  panel(f, 1.11, 1.95, 1.99, 2.65, 0.03, dark)
  archHead(f, { x: 1.55, spring: 2.65, radius: 0.44, segments: 12 }, a => {
    a.fan(0.03, dark, 0)
    a.band(0.1, 0.079, 0, 0.079, limestone)
  })
  f.box(0.96, 1.82, 0, 2.14, 1.96, 0.13, pale)
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, f = rowFrame(batch, a, b, -0.68)
  const w = f.length
  const bond = wallPlan(w, 21.1, 1, 18, 6, 1904, 'blank').code
  function pier(left, right, bottom, head) {
    const vertex = (x, y) => batch.vertex(
      a[0] * TILE / 4096 + 15 * x / 17, y - 0.68, a[1] * TILE / 4096 + 8 * x / 17,
      0xd88b72, 3, bond, x / 2.36,
    )
    batch.quad(vertex(left, bottom), vertex(right, bottom), vertex(right, head), vertex(left, head))
  }
  // The rear edge is shifted nearly half a metre along the street.
  const rim = spec.ring.map(([x, z]) => [
    ((x - a[0]) * 15 + (z - a[1]) * 8) * w / 289,
    ((z - a[1]) * 15 - (x - a[0]) * 8) * w / 289,
  ])
  const top = roofCap(f, rim, 21.1, 0x736761)
  for (let i = 1; i < 4; i++) {
    const p = top[i], q = top[(i + 1) % 4]
    f.face([[p[0], -0.38, p[2]], [q[0], -0.38, q[2]], q, p], 0x915748)
  }
  f.box(0, 21.1, -0.42, w, 22.15, 0, brick)
  f.box(0.55, 21.1, -11.55, 2.89, 23.68, -5.25, 0x8d7666)
  f.box(4.55, 21.1, -10.93, 6.9, 22.6, -6.42, 0x8a8380)
  entrance(f)
  let bottom = 3.77
  for (const [sill, head] of spec.fit.rows) {
    let left = 0
    for (const x of spec.fit.axes) {
      pier(left, x - 0.66, bottom, head)
      sash(f, x, bottom, sill, head)
      left = x + 0.66
    }
    pier(left, w, bottom, head)
    corniceBands(f, 0, w, bottom, [
      [bottom + 0.07, 0, 0.113, limestone],
      [bottom + 0.18, 0, 0.174, pale],
    ])
    bottom = head
  }
  corniceBands(f, 0, w, bottom, [
    [20.53, -0.33, 0.13, limestone],
    [20.93, -0.33, 0.07, pale],
    [21.1, -0.33, 0.17, limestone],
  ])
}
