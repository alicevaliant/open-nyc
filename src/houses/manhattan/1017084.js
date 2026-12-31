import { bars } from '../../kit/bars.js'
import { turned } from '../../kit/profiles.js'
import { rakeBands } from '../../kit/rake.js'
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

function sash(f, x, y, t, tall) {
  const { box } = f
  const l = x - 0.81, r = x + 0.81
  box(l, y, -0.23, r, t, -0.17, shadow)
  box(l + 0.1, y + 0.1, -0.18, r - 0.1, t - 0.1, -0.13, tall ? glass : 0x4b5960, 9.375)
  if (tall) {
    for (const y0 of [y + 0.5, y + 1.07]) box(l, y0, -0.14, r, y0 + 0.08, -0.05, 0x76675b)
    // The narrow dark margins run up to a broken buff head above the white frame.
    for (const u of [l - 0.25, r + 0.13]) box(u, y, -0.05, u + 0.12, 15.66, 0.035, shadow)
    box(l - 0.16, t + 0.12, -0.22, r + 0.16, shoulder, 0.07, 0x806a54)
    bars(f, { x: x - 0.63, count: 4, pitch: 0.42 }, [[0.12, t + 0.12, 15.64, 0.04, 0.18, 0xd1b58c]])
  } else {
    const rail = y + (t - y) * 0.61
    box(l, rail, -0.14, r, rail + 0.09, -0.04, bronze)
  }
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
    sash(f, x, 12.82, 15.31, true)
    left = x + 0.94
  }
  box(left, 10.11, -0.23, r, shoulder, 0, stone)
  box(l, 12.12, -0.27, r, 12.74, 0.13, 0xcab9a9)
  box(l, 12.67, 0.1, r, 12.78, 0.23, light)
}

// On the south wing two unequal windows face into the court. The nearer
// opening shows a pale sill through the branches. Do not copy to blind sides.
function courtReturn({ box }, x) {
  let start = 0.36
  for (const [a, b] of [[1.55, 2.77], [5.28, 6.03]]) {
    box(x - 0.24, court - 0.04, -a, x, shoulder, -start, stone)
    box(x - 0.24, court - 0.04, -b, x, 13.27, -a, stone)
    box(x - 0.24, 15.13, -b, x, shoulder, -a, stone)
    box(x - 0.24, 13.27, -b, x - 0.18, 15.13, -a, glass, 9.375)
    box(x - 0.19, 13.18, -b - 0.07, x + 0.09, 13.29, -a + 0.07, pale)
    start = b
  }
  box(x - 0.24, court - 0.04, -13.1, x, shoulder, -start, stone)
}

function well(f, l, r) {
  const { box, face } = f
  // Both light wells show the lower deck in the scan. Only one railing is clear.
  box(l, 10.1, -13.1, r, court, -0.37, 0x887d77)
  const mid = (l + r) / 2
  box(mid - 1.45, 10.1, -0.38, mid + 1.45, 11.01, -0.34, shadow)
  box(mid - 1.45, 10.93, -0.17, mid + 1.45, 11.08, 0.18, pale)
  for (let i = -3; i <= 3; i++) {
    turned(f, mid + i * 0.36, 0, {
      profile: [[10.11, 0.09], [10.54, 0.065], [10.76, 0.11], [10.94, 0.09]],
      color: pale, segments: 6,
    })
  }
  for (const sign of [-1, 1]) {
    const x = mid + sign * 1.7
    box(x - 0.26, 10.1, -0.37, x + 0.26, 11.13, 0.11, stone)
    box(x - 0.31, 11.07, -0.37, x + 0.31, 11.26, 0.21, pale)
    // Scoop the coping up into the string course, not a staircase of blocks.
    const curve = [[0, 0], [0.54, 0.1], [1, 0.4], [1.32, 0.85], [1.5, 1.56]]
      .map(([dx, dy]) => [x + sign * (0.25 + dx), 11.02 + dy])
    if (sign < 0) curve.reverse()
    for (let i = 1; i < curve.length; i++) {
      const [a, y] = curve[i - 1], [b, t] = curve[i]
      face([[a, 10.1, 0], [b, 10.1, 0], [b, t, 0], [a, y, 0]], stone)
      rakeBands(f, [a, y], [b, t], [[0, 0.19, 0.17, pale, light]], { back: -0.37 })
      face([[a, y, 0], [b, t, 0], [b, t, 0.17], [a, y, 0.17]], stone)
    }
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
    f.box(l, court - 0.04, -13.1, l === 0 ? r - 0.24 : r, shoulder, -0.36, stone)
    if (l === 0) courtReturn(f, r)
  }
  well(f, 15.39, 22.29)
  well(f, 37.67, 44.57)
  f.face([[0, shoulder, -13.1], [w, shoulder, -13.1], [59.99, shoulder, -24.31], [0.2, shoulder, -24.92]], 0xab9d91, 5)
  f.face([[0, court, -13.1], [w, court, -13.1], [w, shoulder, -13.1], [0, shoulder, -13.1]], stone)
}
