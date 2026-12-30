import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0x988b80, pale = 0xe3d7c8, light = 0xf5eee2, bronze = 0x393435
const shadow = 0x3d3536, glass = 0x29323c
const grade = -0.68, court = 12.56, shoulder = 15.68

// Park Avenue rises to the right. A single local grade keeps the glazing behind
// the pavement and the top of each shoulder against the retained upper part.
function screen({ box }, w) {
  const piers = [0.32, 3.96, 7.56, 11.14, 14.74, 18.53, 22.78, 26.78,
    31.2, 35.58, 40.22, 44.89, 49.96, 54.57, w - 0.4]
  box(0, -1.32, -0.34, w, 8.9, -0.28, shadow)
  for (let i = 0; i < piers.length; i++) {
    const x = piers[i]
    box(i ? x - 0.27 : 0, -1.32, -0.3, i + 1 < piers.length ? x + 0.27 : w, 8.9, 0.07, pale)
    if (!i) continue
    const l = piers[i - 1] + 0.27, r = x - 0.27
    box(l, -1.3, -0.29, r, 8.8, -0.21, glass, 9.375)
    for (const y of [2.48, 3.35, 5.29, 6.67]) box(l, y, -0.23, r, y + 0.09, -0.1, bronze)
    for (const n of [1, 2]) {
      const u = l + n * (r - l) / 3
      box(u - 0.039, 0, -0.22, u + 0.039, 8.8, -0.08, bronze)
    }
  }
  box(0, 8.8, -0.34, w, 9.65, 0.09, pale)
  box(0, 9.65, -0.3, w, 9.91, 0.39, shadow)
  box(0, 9.91, -0.3, w, 10.12, 0.43, light)
}

function sash({ box }, x, y, t, tall) {
  const l = x - 0.81, r = x + 0.81
  box(l, y, -0.23, r, t, -0.17, shadow)
  box(l + 0.1, y + 0.1, -0.18, r - 0.1, t - 0.1, -0.13, 0x4b5960, 9.375)
  const rail = y + (t - y) * 0.61
  box(l, rail, -0.14, r, rail + 0.09, -0.04, bronze)
  if (tall) box(x - 0.032, y, -0.14, x + 0.032, t, -0.04, bronze)
  for (const u of [l - 0.15, r]) box(u, y, -0.22, u + 0.15, t, 0.15, light)
  box(l - 0.2, t, -0.22, r + 0.2, t + 0.12, 0.16, pale)
  box(l - 0.19, y - 0.09, -0.21, r + 0.19, y, 0.23, light)
}

function breast(f, l, r, centers) {
  const { box } = f
  box(l, 10.1, -0.44, r, shoulder, -0.21, shadow)
  let left = l
  for (const x of centers) {
    box(left, 10.11, -0.23, x - 0.94, shoulder, 0, stone)
    sash(f, x, 10.15, 12.04, false)
    sash(f, x, 12.82, 15.53, true)
    left = x + 0.94
  }
  box(left, 10.11, -0.23, r, shoulder, 0, stone)
  box(l, 12.12, -0.27, r, 12.74, 0.13, 0xcab9a9)
  box(l, 12.67, 0.1, r, 12.78, 0.23, light)
}

function well({ box }, l, r) {
  // Both light wells show the lower deck in the scan. Only one railing is clear.
  box(l, 10.1, -13.1, r, court, -0.37, 0x887d77)
  box(l, 10.1, -0.37, r, 11.15, 0, stone)
  for (const x of [l, r - 0.9]) box(x, 11.1, -0.36, x + 0.9, 11.36, 0.06, pale)
  const span = (r - l - 1.8) / 10
  for (let i = 0; i < 11; i++) {
    const x = l + 0.9 + i * span
    box(x - 0.075, 10.12, -0.05, x + 0.075, 11.15, 0.13, pale)
  }
  box(l + 0.8, 11.1, -0.1, r - 0.8, 11.26, 0.17, pale)
  for (let i = 0; i < 6; i++) {
    const dx = i * 0.15, y = 11.36 + 1.3 * (1 - Math.sqrt(1 - (1 - i / 6) ** 2))
    for (const x of [l + dx, r - dx - 0.15]) box(x, 11.2, -0.37, x + 0.15, y, 0.13, stone)
  }
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  const w = f.length
  const edge = ring.map(p => p.map(n => n * TILE / 4096))
  // The reviewed shops on 33rd and 34th stay on their original wall lines.
  for (let i = 1; i < 4; i++) {
    const [x, z] = edge[i], [u, v] = edge[(i + 1) % 4]
    const { code, left, bays } = wallPlan(Math.hypot(x - u, z - v), 15, 1, i === 2 ? 0 : 12, 21, 1913)
    m.quad(m.vertex(x, -2, z, stone, 0.72, code, left), m.vertex(u, -2, v, stone, 0.72, code, left + bays),
      m.vertex(u, 15, v, stone, 0.94, code, left + bays), m.vertex(x, 15, z, stone, 0.94, code, left))
  }
  screen(f, w)
  // The upper stack starts at city y=15. Step down only inside its two notches.
  const wings = [[0, 15.39, [3.6, 7.48, 11.38]], [22.29, 37.67, [25.43, 29.17, 32.95]],
    [44.57, w, [48.25, 52.2, 56.1]]]
  for (const [l, r, centers] of wings) {
    breast(f, l, r, centers)
    f.box(l, court - 0.04, -13.1, r, shoulder, -0.36, stone)
  }
  well(f, 15.39, 22.29)
  well(f, 37.67, 44.57)
  f.face([[0, shoulder, -13.1], [w, shoulder, -13.1], [59.99, shoulder, -24.31], [0.2, shoulder, -24.92]], 0xab9d91, 5)
  f.face([[0, court, -13.1], [w, court, -13.1], [w, shoulder, -13.1], [0, shoulder, -13.1]], stone)
}
