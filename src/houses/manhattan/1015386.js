import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { cappedSteps } from '../../kit/entrances.js'

const brick = 0xc96e50, stone = 0xaf8775, cap = 0xc29e86, shade = 0x674a43
const cream = 0xede7d5, iron = 0x25252b, door = 0x62352b, glass = 0x455763
const landing = 1.99

function shell({ face, length: w }) {
  // The back wall is one grid unit right of the frontage. Keep that skew
  // all the way through the break at the lower rear extension.
  const point = (x, d, y) => [x + d / 47, y, -d]
  const bottom = -1.35
  function slope(d, h, D, H) {
    const a = point(0, d, h), b = point(w, d, h), c = point(w, D, H), e = point(0, D, H)
    face([a, b, c, e], 0x665e5b, 5)
    face([point(0, D, bottom), point(0, d, bottom), a, e], 0x955747)
    face([point(w, d, bottom), point(w, D, bottom), c, b], 0x955747)
  }
  function back(d, y, h) {
    face([point(w, d, y), point(0, d, y), point(0, d, h), point(w, d, h)], 0x9d5845)
  }
  const end = 47 * w / 17
  slope(0, 15.025, 10.49, 16.893)
  slope(10.49, 16.893, 15.55, 16.336)
  back(15.55, 11.108, 16.336)
  slope(15.55, 11.108, end, 10.464)
  back(end, bottom, 10.464)
}

function front(f) {
  const { box, face, length: w } = f
  function recess(l, y, r, t, depth) {
    const rim = [[l, y], [r, y], [r, t], [l, t]]
    for (let i = 0; i < 4; i++) {
      const a = rim[i], b = rim[(i + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, -depth], [...a, -depth]], shade)
    }
  }
  function sash(x, y, t) {
    const l = x - 0.63, r = x + 0.63
    recess(l, y, r, t, 0.13)
    dividedLight(f, l, y, r, t, -0.13, glass, {
      trim: cream, bars: [
        { columns: 3, z: -0.10, half: i => !i || i === 3 ? 0.055 : 0.014 },
        { rows: 4, z: -0.09, half: i => i % 2 ? 0.015 : 0.041 },
      ],
    })
    box(l - 0.08, y - 0.10, -0.15, r + 0.08, y, 0.12, cap)
    box(l - 0.11, t, -0.12, r + 0.11, t + 0.27, 0.07, stone)
    box(l - 0.14, t + 0.27, -0.02, r + 0.14, t + 0.33, 0.11, cap)
  }
  panel(f, 0, -1.35, w, landing, 0, stone)
  // Split the front around the actual openings, including the tall recess at right.
  for (const [xs, y, t, stop] of [
    [[1.30, 3.62], 2.28, 5.40, 5.10],
    [[1.40, 3.76, 6.27], 6.98, 9.47, w],
    [[1.56, 3.84, 6.36], 10.96, 12.83, w],
  ]) {
    let from = 0
    for (const x of xs) {
      panel(f, from, y, x - 0.63, t, 0, brick, brickFace)
      sash(x, y, t)
      from = x + 0.63
    }
    panel(f, from, y, stop, t, 0, brick, brickFace)
  }
  panel(f, 0, landing, 5.1, 2.28, 0, brick, brickFace)
  panel(f, 0, 5.4, 5.1, 5.45, 0, brick, brickFace)
  panel(f, 6.83, landing, w, 5.45, 0, brick, brickFace)
  for (const [y, t] of [[5.45, 6.98], [9.47, 10.96], [12.83, 15.025]]) panel(f, 0, y, w, t, 0, brick, brickFace)
  recess(5.1, landing, 6.83, 5.45, 0.44)
  panel(f, 5.1, landing, 6.83, 5.45, -0.44, 0x301f20)
  panel(f, 5.22, 4.74, 6.71, 5.29, -0.40, 0x2e2828, 9.375)
  for (const x of [5.61, 6.32]) {
    box(x - 0.35, landing, -0.44, x + 0.35, 4.64, -0.39, door)
    for (const [y, t] of [[2.19, 2.92], [3.06, 4.44]]) {
      panel(f, x - 0.26, y, x + 0.26, t, -0.37, 0x381f1c)
      panel(f, x - 0.21, y + 0.05, x + 0.21, t - 0.05, -0.36, door)
    }
  }
  for (const x of [4.94, 6.99]) {
    box(x - 0.16, landing, -0.04, x + 0.16, 5.47, 0.21, stone)
    box(x - 0.10, landing, 0.2, x + 0.10, 5.43, 0.24, cap)
    box(x - 0.04, 4.03, 0.22, x + 0.04, 4.21, 0.61, iron)
    box(x - 0.10, 4.18, 0.42, x + 0.10, 4.46, 0.62, 0xfff1cb)
    box(x - 0.13, 4.46, 0.39, x + 0.13, 4.52, 0.65, iron)
    box(x - 0.035, 4.52, 0.48, x + 0.035, 4.60, 0.55, iron)
  }
  corniceBands(f, 4.62, 7.31, 5.45, [
    [5.57, -0.04, 0.28, cap], [5.96, -0.04, 0.20, stone], [6.08, -0.04, 0.31, shade], [6.27, -0.04, 0.42, cap],
  ])
  corniceBands(f, 0, w, 14.22, [
    [14.33, -0.01, 0.15, iron], [14.77, -0.01, 0.1, 0x40504f],
    [14.89, -0.02, 0.46, iron], [15.025, -0.01, 0.52, 0x495654],
  ])
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * w / 12
    box(x - 0.08, 14.39, 0.09, x + 0.08, 14.77, 0.27, iron)
    box(x - 0.10, 14.59, 0.24, x + 0.10, 14.77, 0.4, 0x35413f)
  }
}

function stoop(f) {
  const { box, face } = f
  const start = 0.80, run = 0.255, risers = 11
  box(4.86, -0.29, 0, 7.07, landing - 0.08, start, stone)
  box(4.79, landing - 0.08, -0.45, 7.14, landing, start + 0.04, cap)
  const foot = cappedSteps(f, {
    start, height: landing, risers, run, bottom: -0.29, thickness: 0.075, nosing: 0.04,
    body: [4.86, 7.07, stone], tread: [4.79, 7.14, cap],
  })
  for (const x of [4.90, 7.03]) {
    const rail = z => landing + 0.92 - (z - start) / run * landing / risers
    const end = foot + 0.14
    for (const z of [0.32, start, end]) {
      const top = (z <= start ? landing + 0.92 : rail(z)) + 0.06
      box(x - 0.043, z > start ? -0.14 : landing, z - 0.043, x + 0.043, top, z + 0.043, iron)
      box(x - 0.069, top, z - 0.069, x + 0.069, top + 0.062, z + 0.069, iron)
    }
    for (let i = 0; i < 20; i++) {
      const z = start + run * (i + 0.5) / 2
      const y = landing * (1 - (1 + Math.floor(i / 2)) / risers)
      box(x - 0.018, y, z - 0.018, x + 0.018, rail(z), z + 0.018, iron)
      if (i % 2) box(x - 0.038, rail(z) - 0.39, z - 0.038, x + 0.038, rail(z) - 0.31, z + 0.038, iron)
    }
    box(x - 0.041, rail(start) - 0.04, 0.26, x + 0.041, rail(start) + 0.04, start, iron)
    for (const s of [-1, 1]) {
      const l = x + 0.04 * s, dy = 0.04 * s
      face([[l, rail(start) - 0.04, start], [l, rail(end) - 0.04, end], [l, rail(end) + 0.04, end], [l, rail(start) + 0.04, start]], iron)
      face([[x - 0.04, rail(start) + dy, start], [x + 0.04, rail(start) + dy, start], [x + 0.04, rail(end) + dy, end], [x - 0.04, rail(end) + dy, end]], iron)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  front(f)
  stoop(f)
}
