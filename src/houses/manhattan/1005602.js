import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0x9a6959, stone = 0xd1be9e, cap = 0xe6d6b9
const shadow = 0x665449, iron = 0x342f2e, glass = 0x374550

export function draw(m, { ring, fit }) {
  const [a, b] = ring
  const f = rowFrame(m, a, b, -0.68)
  const { box, face, length: w } = f
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const k = w / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * k,
    ((z - a[1]) * dx - (x - a[0]) * dz) * k,
  ])
  const roof = roofCap(f, plan, fit.height, 0x756f6a)
  for (let i = 0; i < roof.length; i++) {
    const p = roof[i], q = roof[(i + 1) % roof.length]
    face([[p[0], -1.4, p[2]], [q[0], -1.4, q[2]], q, p], brick, -1)
  }

  function band(y, h, depth, color) {
    box(0, y, 0, w, h, depth, color)
  }
  band(-0.45, 4.47, 0.04, shadow)
  for (let i = 0; i < 8; i++) band(i * 0.54, i * 0.54 + 0.5, 0.13, stone)
  band(4.26, 4.53, 0.24, shadow)
  band(4.53, 4.79, 0.38, cap)
  band(16.45, 16.59, 0.21, stone)
  band(18.83, 19.03, 0.17, cap)
  band(20.04, 20.19, 0.23, cap)
  band(24.05, 24.32, 0.23, stone)
  band(24.32, 24.87, 0.26, shadow)
  for (let i = 0; i < 60; i++) {
    const x = w * (i + 0.5) / 60
    box(x - 0.13, 24.4, 0.26, x + 0.13, 24.87, 0.55, stone)
  }
  band(24.87, fit.height, 0.72, cap)

  function light(x, radius, y, h, columns, arch = false) {
    const l = x - radius, r = x + radius
    panel(f, l - 0.11, y - 0.07, r + 0.11, h + 0.03, 0.15, iron)
    dividedLight(f, l, y, r, h, 0.17, glass, {
      trim: iron, bars: [{ columns, z: 0.19, half: 0.045 }, { rows: 2, z: 0.2, half: 0.06 }],
    })
    box(l - 0.22, y - 0.14, 0, r + 0.22, y, 0.29, stone)
    if (arch) {
      archHead(f, { x, spring: h, radius, segments: 16 }, ({ fan, band }) => {
        fan(0.16, iron, 0)
        band(0, 0.17, 0.09, 0.17, stone)
        band(0.09, 0.16, 0.25, 0.16, brick)
        band(0.25, 0.17, 0.3, 0.17, cap)
      })
      box(l - 0.52, h - 0.09, 0, r + 0.52, h + 0.05, 0.29, cap)
    } else {
      face([[l, h, 0.21], [r, h, 0.21], [r + 0.4, h + 0.36, 0.21], [l - 0.4, h + 0.36, 0.21]], stone)
    }
    const y0 = arch ? h + radius : h
    face([[x - 0.12, y0, 0.25], [x + 0.12, y0, 0.25],
      [x + 0.23, y0 + 0.52, 0.25], [x - 0.23, y0 + 0.52, 0.25]], cap)
  }

  const mid = w / 2
  // The far group foreshortens strongly in the source; retain the read
  // centres rather than stepping uniformly out from the portal.
  const wings = fit.wingAxes.map(u => w * u / 760)
  for (const x of wings) light(x, 0.67, 5.14, 7.36, 1, true)
  for (const dir of [-1, 1]) {
    const at = d => mid + dir * d
    light(at(14.8), 1.79, 0.22, 3.73, 3)
    light(at(9.9), 1.54, 0.56, 3.73, 2)
    for (const d of [8.8, 13.95]) light(at(d), 1.24, 20.65, 22.57, 2, true)
    light(at(5.4), 0.49, 21.42, 23, 1)
    const x = at(5.38)
    box(x - 1.03, 17.16, 0, x + 1.03, 18.14, 0.09, cap)
    panel(f, x - 0.82, 17.32, x + 0.82, 18, 0.11, shadow)
    for (const d of [-0.45, 0, 0.45]) panel(f, x + d - 0.12, 17.43, x + d + 0.12, 17.89, 0.13, stone)
  }
  for (const x of [...wings, mid - 2.62, mid, mid + 2.62]) {
    light(x, 0.69, 9.8, 11.82, 1)
    light(x, 0.69, 13.27, 15.28, 1)
    light(x, 0.57, x === mid ? 16 : 16.87, 18.21, 1)
  }
  for (const d of [-1.79, 1.79]) light(mid + d, 1.34, 20.65, 22.57, 2, true)
  for (const d of [-2.55, 0, 2.55]) light(mid + d, 0.7, 4.84, 7.29, 1)
  box(mid - 5.12, 7.89, 0, mid + 5.12, 8.92, 0.19, cap)
  panel(f, mid - 4.84, 8.03, mid + 4.84, 8.78, 0.2, shadow)
  panel(f, mid - 4.7, 8.11, mid + 4.7, 8.7, 0.22, stone)

  // Paired shafts and an iron balustrade over the central entry.
  panel(f, mid - 2.9, 0, mid + 2.9, 4.19, 0.16, shadow)
  light(mid, 1.48, 0.15, 3.58, 2)
  for (const d of [-3.32, -2.32, 2.32, 3.32]) {
    const x = mid + d
    box(x - 0.44, -0.18, 0.73, x + 0.44, 0.36, 1.61, stone)
    const shaft = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, 1.17 + r * Math.sin(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      face([shaft(i, 0.36, 0.36), shaft(i, 3.82, 0.3), shaft(i + 1, 3.82, 0.3), shaft(i + 1, 0.36, 0.36)], cap)
    }
    box(x - 0.43, 3.82, 0.74, x + 0.43, 4.09, 1.6, cap)
  }
  box(mid - 4, 4.09, 0, mid + 4, 4.51, 1.81, stone)
  box(mid - 4.19, 4.51, 0, mid + 4.19, 4.8, 1.97, cap)
  for (let i = -20; i <= 20; i++) {
    const x = mid + i * 0.19
    box(x - 0.027, 4.8, 1.8, x + 0.027, 5.87, 1.87, iron)
  }
  box(mid - 3.9, 5.87, 1.77, mid + 3.9, 5.97, 1.91, iron)
  for (const x of [mid - 3.8, mid + 3.8]) box(x - 0.05, 5.87, 0, x + 0.05, 5.97, 1.79, iron)
}
