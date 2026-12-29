import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const limestone = 0xe6e3da, white = 0xf5f2ea, buff = 0xc8c5b9
const shade = 0x766e63, sash = 0x302f30, glass = 0x151a20, slate = 0x5b6369

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

// Continuous strips sit behind the pilasters; no glass drawn on the piers.
function elevation(f, fit, side, observed) {
  const { face, box, length: w } = f
  const { belt, ledge, cornice, eave } = fit
  const scale = w / (side ? 27.072 : 18.578)
  const openings = (side ? fit.flank : fit.axes).map((x, i) => {
    const half = side ? 0.705 : (i === 2 || i === 3) ? 1.155 : 0.862
    return [(x - half) * scale, (x + half) * scale]
  })
  let start = 0
  for (const [l, r] of [...openings, [w]]) {
    const broad = l - start > 0.68
    box(start, -0.63, -0.13, l, eave, broad ? 0.31 : 0.185, broad ? limestone : buff)
    if (broad && observed) {
      for (const x of [start, l - 0.085]) box(x, belt, 0.28, x + 0.085, ledge, 0.346, white)
    }
    start = r
  }
  function tiers(low, high, count, balustrade) {
    const step = (high - low) / count
    for (let i = 0; i < count; i++) {
      const y = low + i * step, h = y + step
      const s = y + (balustrade ? 0.87 : 0.74)
      panel(f, 0, y, w, s, 0.02, buff)
      panel(f, 0, s, w, h, -0.02, glass, 9.375)
      panel(f, 0, h - 0.17, w, h, 0.043, sash)
      panel(f, 0, s + 0.56 * (h - s), w, s + 0.56 * (h - s) + 0.085, 0.032, sash)
      panel(f, 0, s - 0.13, w, s, 0.105, limestone)
      // Seal the two changes of depth so a steep upward view cannot see through the sill.
      face([[0, s, -0.02], [w, s, -0.02], [w, s, 0.105], [0, s, 0.105]], white)
      face([[0, y, -0.02], [w, y, -0.02], [w, y, 0.043], [0, y, 0.043]], shade)
      if (!observed || !balustrade) continue
      for (const [l, r] of openings) {
        panel(f, l, y + 0.11, r, s - 0.13, 0.047, shade)
        const n = side ? 4 : 6
        for (let j = 1; j < n; j++) {
          const x = l + (r - l) * j / n
          panel(f, x - 0.05, y + 0.11, x + 0.05, s - 0.13, 0.11, white)
        }
        if (r - l > 2) panel(f, (l + r) / 2 - 0.055, s, (l + r) / 2 + 0.055, h, 0.07, sash)
      }
    }
  }
  tiers(-0.63, 7.63, 2, false)
  tiers(7.63, belt, 3, false)
  tiers(belt, ledge, 17, true)
  tiers(ledge, cornice, 5, false)
  tiers(cornice, eave, 2, false)
  for (const y of [7.63, 11.36, 14.94, belt, ledge, cornice, eave]) {
    const depth = y === ledge ? 1.04 : y === belt || y === cornice ? 0.72 : 0.47
    box(-0.04, y - 0.36, 0, w + 0.04, y - 0.17, depth - 0.03, shade)
    box(-0.07, y - 0.17, -0.08, w + 0.07, y + 0.16, depth, white)
    if (y === ledge || y === cornice) {
      for (let x = 0.32; x < w - 0.6; x += 1.07) box(x, y - 0.86, 0, x + 0.39, y - 0.36, depth - 0.15, buff)
    }
  }
  box(0, -0.67, -0.08, w, 0.48, 0.34, buff)
}

function oriel({ face, box }) {
  // Three canted lights on two tiers below the notched coping.
  const run = [[6.44, 0.52], [8.19, 1.28], [10.08, 1.28], [11.84, 0.52]]
  for (const [x, z] of run) box(x - 0.105, 7.71, -0.05, x + 0.105, 15.45, z + 0.105, white)
  for (let i = 1; i < run.length; i++) {
    const [l, a] = run[i - 1], [r, b] = run[i]
    for (const [low, high] of [[7.76, 11.27], [11.42, 15.03]]) {
      face([[l, low, a], [r, low, b], [r, high, b], [l, high, a]], 0x13181e, 9.375)
      face([[l, low, a + 0.04], [r, low, b + 0.04], [r, low + 0.58, b + 0.04], [l, low + 0.58, a + 0.04]], buff)
      for (const y of [low, low + 0.55, high - 0.09]) {
        face([[l, y, a + 0.17], [r, y, b + 0.17], [r, y + 0.12, b + 0.17], [l, y + 0.12, a + 0.17]], white)
      }
    }
    for (const y of [7.65, 11.29, 15]) {
      face([[l, y, 0.2], [r, y, 0.2], [r, y, b + 0.19], [l, y, a + 0.19]], shade)
      face([[l, y, a + 0.19], [r, y, b + 0.19], [r, y + 0.33, b + 0.19], [l, y + 0.33, a + 0.19]], limestone)
    }
    for (let j = 0; j < 3; j++) {
      const t = (j + 0.5) / 3, x = l + t * (r - l), z = a + t * (b - a)
      box(x - 0.14, 15.25, z - 0.08, x + 0.14, 15.72, z + 0.18, white)
    }
  }
  for (const x of [6.09, 12.19]) {
    box(x - 0.18, 8.17, 0.27, x + 0.18, 14.5, 0.64, white)
    box(x - 0.27, 13.82, 0.4, x + 0.27, 14.2, 0.82, buff)
    face([[x - 0.26, 14.2, 0.78], [x + 0.26, 14.2, 0.78], [x, 15.1, 0.65]], limestone)
  }
}

function gable(f, x, radius, base, cap, peak) {
  const { box, face } = f
  const l = x - radius, r = x + radius
  box(l, base, -3.8, r, cap, 0.12, limestone)
  face([[l, cap, -3.8], [r, cap, -3.8], [x, peak, -3.8]], slate)
  face([[l, cap, 0.12], [r, cap, 0.12], [x, peak, 0.12]], limestone)
  for (const u of [l, r]) {
    face([[u, cap, 0.12], [x, peak, 0.12], [x, peak, -3.8], [u, cap, -3.8]], slate)
    const v = (u + x) / 2
    for (let i = 1; i < 5; i++) {
      const a = u + (x - u) * i / 5, y = cap + (peak - cap) * i / 5
      box(a - 0.09, y - 0.04, -0.06, a + 0.09, y + 0.6, 0.25, white)
    }
    box(u - 0.12, base - 0.35, 0, u + 0.12, cap + 0.72, 0.42, white)
    for (let y = base + 0.53; y < cap - 1.45; y += 2.85) {
      panel(f, v - radius * 0.41, y, v + radius * 0.41, y + 2, 0.14, glass, 9.375)
      panel(f, v - radius * 0.41, y + 0.93, v + radius * 0.41, y + 1.04, 0.22, buff)
      box(v - radius * 0.43, y - 0.24, 0, v + radius * 0.43, y, 0.32, white)
    }
    face([[u, cap, 0.23], [x, peak, 0.23], [x, peak + 0.33, 0.23], [u, cap + 0.33, 0.23]], white)
  }
}

export function draw(m, { ring, fit }) {
  const frames = ring.map((a, i) => rowFrame(m, a, ring[(i + 1) % 4], -0.68))
  frames.forEach((f, i) => elevation(f, fit, i % 2, i === 0 || i === 3))
  const front = frames[0]
  oriel(front)
  const [a, b] = ring
  const dx = b[0] - a[0], dz = b[1] - a[1], k = TILE / 4096 / Math.hypot(dx, dz)
  const eaves = ring.map(([x, z]) => [
    k * (dx * (x - a[0]) + dz * (z - a[1])), fit.eave,
    k * (dx * (z - a[1]) - dz * (x - a[0])),
  ])
  const crown = fit.crown.map(([x, d]) => [x, fit.peak, -d])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    front.face([eaves[i], eaves[j], crown[j], crown[i]], slate, 0, [1, 0.76, 0.84, 0.91][i])
  }
  front.face(crown, slate)
  gable(front, 9.18, 3.04, 97.2, 106.2, 110.7)
  for (const x of [7.95, 19]) gable(frames[3], x, 2.21, 97.2, 103.4, 108.3)
  // An independent high patch interrupts the northwest hip in the laser data.
  front.box(3.89, 97, -26.45, 6.38, 116.42, -23.29, buff)
}
