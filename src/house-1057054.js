import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb87e58, dark = 0x804c38, warm = 0xca9870, lintel = 0x8d674e
const stone = 0xe6decd, shade = 0xb9b1a3, iron = 0x2a272a
const bays = [3.74, 6.43, 8.26, 10.09, 12.74, 15.43, 17.26, 19.96, 22.74, 24.56, 26.43, 29.22]
const sills = [1.35, 4.43, 7.65, 10.87, 14, 17.17, 20.35, 23.48, 26.65, 29.78, 32.91, 36.13]

function pane({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function recess(f, l, y, r, h, door, light) {
  const z = door ? -0.5 : -0.19
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], dark, 0, [1, 0.76, 0.51, 0.84][i])
  }
  pane(f, l, y, r, h, z, iron)
  if (door) {
    for (const a of [l + 0.1, (l + r) / 2 + 0.05]) {
      pane(f, a, 0.47, a + 1, 2.36, z + 0.03, 0x354049, 9.375)
      f.box(a + 0.46, 1, z + 0.04, a + 0.5, 1.46, z + 0.11, 0xc49861)
    }
    pane(f, l + 0.1, 2.5, r - 0.1, h - 0.09, z + 0.03, 0x59616a, 9.375)
    return
  }
  const mid = y + 0.97
  pane(f, l + 0.065, y + 0.08, r - 0.065, mid, z + 0.022, light ? 0x717c83 : 0x49545d, 9.375)
  pane(f, l + 0.065, mid + 0.065, r - 0.065, h - 0.09, z + 0.04, light ? 0x93a4ae : 0x66747f, 9.375)
  f.box(l - 0.065, y - 0.1, -0.025, r + 0.065, y, 0.116, lintel)
}

function front(f) {
  const { length: w, box } = f
  let last = -1.3
  for (const [i, sill] of sills.entries()) {
    const head = sill + 1.94
    let x = 0
    // The entry occupies the middle pair and begins at sidewalk level.
    if (i) pane(f, 0, last, w, sill, 0, brick)
    for (const [j, axis] of bays.entries()) {
      if (!i && j === 6) continue
      const door = !i && j === 5
      const l = door ? 15.14 : axis - 0.59, r = door ? 17.55 : axis + 0.59
      pane(f, x, i ? sill : last, l, head, 0, brick)
      if (!i) pane(f, l, last, r, door ? 0 : sill, 0, brick)
      recess(f, l, door ? 0 : sill, r, head, door, i > 5)
      x = r
    }
    pane(f, x, i ? sill : last, w, head, 0, brick)
    if (i > 2 && i < 11) {
      box(2.08, head + 0.11, -0.02, w - 2.08, head + 0.18, 0.054, warm)
      pane(f, 2.08, head + 0.19, w - 2.08, head + 0.25, 0.018, dark)
    }
    last = head
  }
  pane(f, 0, last, w, 39.89, 0, brick)
  box(0, 0, -0.02, 14.33, 0.45, 0.13, stone)
  box(18.38, 0, -0.02, w, 0.45, 0.13, stone)
  for (const start of [0, w - 2.02]) {
    box(start, 0, -0.02, start + 2.02, 7.22, 0.183, stone)
    box(start, 7.22, -0.02, start + 2.02, 39.4, 0.081, warm)
    box(start + 0.11, 7.22, 0.084, start + 1.91, 8.1, 0.255, stone)
    for (let i = 0; i < 11; i++) {
      const x = start + 0.99, y = 33 + i * 0.48
      f.face([[x, y, 0.102], [x + 0.31, y + 0.18, 0.102], [x, y + 0.42, 0.102], [x - 0.31, y + 0.18, 0.102]], lintel)
    }
  }
  // Pale relief belt between the second and third rows, with pendant lozenges.
  box(0, 6.39, -0.014, w, 7.6, 0.19, shade)
  for (const y of [6.38, 7.47]) box(0, y, 0.18, w, y + 0.12, 0.26, stone)
  for (let i = 0; i < 9; i++) {
    const x = w / 2 + (i - 4) * 3.5
    f.face([[x, 6.09, 0.268], [x + 0.87, 6.97, 0.268], [x, 7.81, 0.268], [x - 0.87, 6.97, 0.268]], stone)
    f.face([[x, 6.52, 0.277], [x + 0.33, 6.97, 0.277], [x, 7.36, 0.277], [x - 0.33, 6.97, 0.277]], shade)
  }
  for (const l of [14.17, 17.92]) box(l, 0, -0.03, l + 0.52, 10.16, 0.36, stone)
  for (const l of [14.68, 17.56]) box(l, 0, -0.03, l + 0.35, 3.4, 0.234, shade)
  box(14.39, 3.29, -0.03, 18.27, 4.43, 0.34, stone)
  box(14.1, 9.59, -0.03, 18.5, 10.28, 0.39, stone)
  box(14.98, 10.28, -0.03, 17.62, 10.57, 0.37, shade)
  box(15.91, 10.28, -0.03, 16.74, 10.91, 0.41, stone)
}

// X increases south along Riverside. The rear diverges from the street line.
function shell(f, ring, { nose, main, pad, center, rear }) {
  const { length: w, face, box } = f
  const [a, b] = ring
  const scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const [left, right, south, north] = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale,
  ])
  const back = x => [x, north[1] + (south[1] - north[1]) * (x - north[0]) / (south[0] - north[0])]
  const pt = ([x, z], h) => [x, h, z]
  function wall(p, q, h, l = -1.3) {
    face([pt(p, l), pt(q, l), pt(q, h), pt(p, h)], brick)
  }
  function roof(p, q, r, s, h) {
    face([p, q, r, s].map(v => pt(v, h)), 0x877b72, 5)
  }
  const split = [10.5, 0], far = back(split[0])
  roof(left, split, far, north, nose)
  roof(split, right, south, far, main)
  wall(right, south, main)
  wall(south, far, main)
  wall(far, split, main, nose)
  wall(far, north, nose)
  wall(north, left, nose)
  // Smaller high clusters on and behind the middle bay.
  box(14.05, main, -6.25, 18.75, pad, 0, brick)
  // Round tank silhouette above the crest; diameter estimated from the return cluster.
  const tank = (i, y, r = 1.74) => [16.36 + r * Math.cos(i * Math.PI / 10), y, -3.81 + r * Math.sin(i * Math.PI / 10)]
  for (let i = 0; i < 20; i++) {
    const j = i + 1
    face([tank(i, pad), tank(j, pad), tank(j, center - 0.52), tank(i, center - 0.52)], i % 2 ? 0x766b61 : 0x827469)
    face([tank(i, center - 0.52), tank(j, center - 0.52), [16.36, center, -3.81]], 0x4b4748, 5)
    for (const y of [45, 46, 47, 48.3]) {
      face([tank(i, y, 1.76), tank(j, y, 1.76), tank(j, y + 0.09, 1.76), tank(i, y + 0.09, 1.76)], iron)
    }
  }
  box(16.63, main, -9.72, 21.16, rear, -7.05, brick)
}

function crest(f, top) {
  const { length: w, face, box } = f
  const c = w / 2
  for (const [y, depth] of [[35.44, 0.16], [38.12, 0.25], [39.18, 0.46]]) {
    box(0, y, -0.03, w, y + 0.17, depth, lintel)
    box(0, y + 0.17, -0.03, w, y + 0.31, depth + 0.06, warm)
  }
  for (let x = 0.23; x < w - 0.3; x += 0.73) box(x, 38.62, -0.03, x + 0.32, 39.18, 0.38, lintel)
  for (const axis of bays) {
    for (const x of [axis - 0.86, axis + 0.77]) {
      box(x, 33.95, -0.03, x + 0.13, 35.35, 0.147, dark)
      box(x - 0.12, 34.57, 0.14, x + 0.23, 34.93, 0.22, warm)
    }
  }
  // Stepped shoulders carry a single round-headed light over the paired bays.
  box(10.5, 39.89, -0.39, 21.85, 42.45, 0.061, brick)
  box(10.5, 42.45, -0.42, 21.85, 42.63, 0.18, warm)
  for (const x of [11.72, 19.97]) {
    pane(f, x, 39.53, x + 0.96, 41.92, 0.091, iron)
    pane(f, x + 0.09, 39.71, x + 0.87, 41.85, 0.104, 0x768996, 9.375)
  }
  const spring = 40.88
  const arc = (i, r, z) => [c - r * Math.cos(i * Math.PI / 20), spring + r * Math.sin(i * Math.PI / 20), z]
  pane(f, c - 1.78, 39.43, c + 1.78, spring, 0.165, 0x6b8597, 9.375)
  for (let i = 0; i < 20; i++) {
    const j = i + 1
    face([[c, spring, 0.165], arc(i, 1.78, 0.165), arc(j, 1.78, 0.165)], 0x6b8597, 9.375)
    face([arc(i, 1.78, 0.31), arc(i, 2.54, 0.31), arc(j, 2.54, 0.31), arc(j, 1.78, 0.31)], i % 2 ? lintel : dark)
    face([arc(i, 1.78, 0.31), arc(i, 1.78, 0.165), arc(j, 1.78, 0.165), arc(j, 1.78, 0.31)], iron)
    face([arc(i, 2.54, 0.22), arc(i, 3.33, 0.22), arc(j, 3.33, 0.22), arc(j, 2.54, 0.22)], brick)
    face([arc(i, 3.33, 0.22), arc(i, 3.33, -0.31), arc(j, 3.33, -0.31), arc(j, 3.33, 0.22)], lintel)
  }
  for (const r of [-1.84, 1.84]) box(c + r - 0.1, 39.35, 0.09, c + r + 0.1, spring, 0.31, dark)
  for (const r of [-0.99, 0.99]) box(c + r - 0.044, 39.43, 0.16, c + r + 0.044, 42.34, 0.23, iron)
  box(21.72, 39.58, -0.12, w, top, 0.02, 0x4e5b58)
  for (let x = 22; x < w; x += 1.03) {
    if (x < w - 1) pane(f, x + 0.07, 39.9, x + 0.97, top - 0.26, 0.05, 0x557376, 9.375)
    box(x, 39.46, -0.1, x + 0.046, top + 0.81, 0.09, iron)
  }
  box(21.9, top + 0.77, -0.1, w, top + 0.83, 0.09, iron)
}

// The foreshortened metal stair is on the short southern return, not the brick front.
function escape(f) {
  const { box, face } = f
  for (let i = 0; i < sills.length; i++) {
    const y = sills[i]
    for (const l of [0.84, 3.31, 6.74]) pane(f, l, y, l + (l < 1 ? 0.45 : 1.02), y + 1.92, 0.055, 0x383a40, 9.375)
    const bottom = y - 1.2, h = (sills[i + 1] ?? 39.45) - 1.2
    box(2.56, h - 0.14, -0.05, 8.26, h, 1.36, iron)
    box(2.56, h + 0.83, 1.25, 8.26, h + 0.9, 1.36, iron)
    for (let j = 0; j <= 12; j++) {
      const x = 2.59 + j * 0.464
      pane(f, x, h, x + 0.046, h + 0.85, 1.33, iron)
    }
    for (const x of [2.59, 8.18]) box(x, h + 0.83, -0.03, x + 0.055, h + 0.9, 1.34, iron)
    for (const z of [0.35, 1.14]) {
      face([[3.22, h - 0.16, z], [7.68, bottom, z], [7.68, bottom + 0.18, z], [3.22, h + 0.02, z]], iron)
    }
    for (let j = 0; j < 16; j++) {
      const x = 3.22 + j * 4.46 / 16, k = h + (bottom - h) * j / 16
      face([[x, k, 0.33], [x + 0.28, k, 0.33], [x + 0.28, k, 1.17], [x, k, 1.17]], iron)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  front(f)
  crest(f, fit.main)
  escape(rowFrame(batch, ring[1], ring[2], -0.68))
}
