import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'
import { rakeBands } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { dividedLight } from '../../kit/windows.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xc59178, detail = 0xab745f, base = 0x826455, stone = 0x916956
const wood = 0x563f39, edge = 0x392e2b, pane = 0x51616a, slate = 0x705652

// West elevation or side of the open porch, with local +x towards the boulevard.
function west(f, origin) {
  return {
    face(points, ...paint) {
      f.face(points.map(([x, y, z]) => [origin - z, y, x]), ...paint)
    },
    box(l, y, z, r, h, d, ...paint) {
      f.box(origin - d, y, l, origin - z, h, r, ...paint)
    },
  }
}

function sheet(f, l, y, r, h, z, color, kind) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arc(f, x, spring, radius, width, z, color, segments = 12) {
  archHead(f, { x, spring, radius, segments }, ({ band }) => band(0, z, width, z, color))
}

function light(f, x, bottom, head, r, keystone = false) {
  const y = head - r
  sheet(f, x - r, bottom, x + r, y, 0.04, pane, 9.375)
  archHead(f, { x, spring: y, radius: r, segments: 10 }, ({ fan, band }) => {
    fan(0.04, pane, 9.375)
    band(0, 0.04, 0, 0.13, edge)
    band(0, 0.13, 0.12, 0.13, wood)
    band(0.12, 0.13, 0.22, 0.2, stone)
    band(0.22, 0.2, 0.22, 0, wood)
  })
  roundel(f, { x, y: y + 0.56, segments: 8 }, ({ band }) => band(0.13, 0.105, 0.2, 0.04, wood))
  for (const side of [-1, 1]) {
    const u = x + side * (r + 0.065)
    f.box(u - 0.06, bottom, -0.015, u + 0.06, y + 0.02, 0.12, wood)
    const stop = x + side * (r + 0.14)
    f.box(stop - 0.08, y - 0.17, 0, stop + 0.08, y, 0.2, wood)
    arc(f, x + side * r / 2, y, r / 2 - 0.05, 0.05, 0.12, edge, 7)
    sheet(f, x + side * r / 2 - 0.014, bottom, x + side * r / 2 + 0.014, y, 0.059, wood)
  }
  f.box(x - 0.055, bottom, 0, x + 0.055, y + 0.05, 0.11, edge)
  for (let i = 1; i <= 4; i++) {
    const h = bottom + (y - bottom) * i / 4
    sheet(f, x - r, h - 0.025, x + r, h + 0.025, 0.077, edge)
  }
  f.box(x - r - 0.2, bottom - 0.14, -0.02, x + r + 0.2, bottom, 0.21, stone)
  if (keystone) f.box(x - 0.1, head + 0.03, 0.08, x + 0.1, head + 0.31, 0.215, wood)
}

function tower(f, x, z, tip) {
  const block = (r, y, h, color) => f.box(x - r, y, z - r, x + r, h, z + r, color)
  block(0.48, -0.5, 1.12, base)
  block(0.41, 1.12, tip - 2.4, brick)
  for (const y of [5.47, 6.43, tip - 2.52, tip - 1.41]) {
    block(0.5, y, y + 0.12, wood)
    block(0.45, y - 0.09, y, stone)
  }
  block(0.425, tip - 2.4, tip - 1.41, wood)
  for (const dx of [-0.26, 0, 0.26]) {
    sheet(f, x + dx - 0.07, tip - 2.32, x + dx + 0.07, tip - 1.55, z + 0.43, edge)
    sheet(west(f, x), z + dx - 0.07, tip - 2.32, z + dx + 0.07, tip - 1.55, 0.43, edge)
  }
  for (const dir of [-1, 1]) {
    const side = x + dir * 0.27
    f.box(side - 0.043, 6.84, z + 0.4, side + 0.043, tip - 2.83, z + 0.48, detail)
  }
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  for (let i = 0; i < 4; i++) {
    const p = (j, r, h) => [x + corners[j % 4][0] * r, tip - h, z + corners[j % 4][1] * r]
    f.face([p(i, 0.53, 1.29), p(i + 1, 0.53, 1.29), p(i + 1, 0.21, 0.78), p(i, 0.21, 0.78)], slate, 5)
    f.face([p(i, 0.21, 0.78), p(i + 1, 0.21, 0.78), [x, tip - 0.16, z]], slate, 5)
  }
  block(0.105, tip - 0.33, tip - 0.12, edge)
  block(0.022, tip - 0.12, tip, edge)
}

function eaves(f, l, r, height) {
  f.box(l, height - 0.21, -0.04, r, height, 0.31, wood)
  f.box(l, height, -0.06, r, height + 0.105, 0.36, edge)
  for (let x = l + 0.17; x < r - 0.08; x += 0.365)
    f.box(x - 0.067, height - 0.68, 0, x + 0.067, height - 0.21, 0.19, wood)
}

// Slender crossed rails between the turrets over the lower bays.
function rail(f, l, r, count) {
  f.box(l, 13.8, 0.035, r, 13.91, 0.175, wood)
  for (let i = 0; i < count; i++) {
    const x = l + i * (r - l) / count, end = l + (i + 1) * (r - l) / count
    f.box(x, 13.1, 0.05, x + 0.07, 13.8, 0.15, wood)
    for (const [a, b] of [[x, end], [end, x]])
      f.face([[a, 13.1, 0.11], [a, 13.21, 0.11], [b, 13.86, 0.11], [b, 13.75, 0.11]], edge)
  }
}

// The dark cornice and the line of brackets climb both gables, unlike the
// level eaves below the cross rails. Follow the two measured roof pitches.
function gable(f, left, peak, right, z, count) {
  for (const [a, b] of [[left, peak], [peak, right]]) {
    const [x, y] = a, [r, h] = b
    const courses = [
      [-0.67, -0.55, z + 0.32, edge],
      [-0.55, -0.39, z + 0.39, wood],
      [-0.39, 0, z + 0.1, stone],
      [0, 0.12, z + 0.25, wood],
    ]
    rakeBands(f, a, b, courses, { back: z - 0.02 })
    let back = z
    for (const [low, , front] of courses) {
      if (front > back) f.face([[x, y + low, back], [r, h + low, back], [r, h + low, front], [x, y + low, front]], edge)
      back = front
    }
    bars(f, { x: x + 0.28, span: r - x - 0.56, count, first: 0.5 }, (_, u) => {
      const top = y + (h - y) * (u - x) / (r - x) - 0.62
      return [[0.078, top - 0.51, top, z - 0.01, z + 0.24, wood]]
    })
  }
  const [x, y] = peak
  f.box(x - 0.44, y - 0.12, z - 0.37, x + 0.44, y + 0.81, z + 0.14, wood)
}

// Northern Boulevard: a round light in the spandrel of the paired heads,
// set well behind the projecting outer hood. Heights relative to grade.
function hallWindow(f) {
  const x = 7.98, spring = 9.54
  for (const [a, b] of [[[5.5, 12.9], [x, 14.23]], [[x, 14.23], [10.5, 12.9]]])
    rakeBands(f, a, b, [[-0.18, 0, 0.37, wood]], { back: 0.2 })
  sheet(f, x - 1.56, 6.94, x + 1.56, spring, 0.22, edge)
  archHead(f, { x, spring, radius: 1.56, rise: 2.06, segments: 16 }, ({ fan, band }) => {
    fan(0.22, edge)
    band(0, 0.22, 0, 0.47, edge)
    band(0, 0.47, 0.17, 0.47, wood)
    band(0.17, 0.47, 0.24, 0.57, edge)
    band(0.24, 0.57, 0.38, 0.57, stone)
    band(0.38, 0.57, 0.38, 0.2, wood)
  })
  f.box(x - 0.18, 11.67, 0.28, x + 0.18, 12.22, 0.62, wood)
  for (const side of [-1, 1]) {
    const jamb = x + side * 1.44, stop = x + side * 1.76
    f.box(jamb - 0.15, 6.94, 0.21, jamb + 0.15, spring, 0.44, wood)
    f.box(stop - 0.18, spring - 0.24, 0.2, stop + 0.18, spring, 0.55, wood)
    const center = x + side * 0.62
    dividedLight(f, center - 0.52, 6.94, center + 0.52, spring, 0.25, pane, {
      trim: edge, edges: false, bars: [{ columns: 2, z: 0.27, half: 0.02 }, { rows: 3, z: 0.29, half: 0.033 }],
    })
    archHead(f, { x: center, spring, radius: 0.52, rise: 0.76, segments: 8 }, ({ fan, band }) => {
      fan(0.25, pane, 9.375)
      band(0, 0.25, 0, 0.37, edge)
      band(0, 0.37, 0.1, 0.37, wood)
    })
  }
  f.box(x - 0.1, 6.94, 0.22, x + 0.1, spring, 0.37, wood)
  roundel(f, { x, y: 10.85, segments: 12 }, ({ disc, band }) => {
    disc(0.31, 0.25, pane, 9.375)
    band(0.31, 0.25, 0.31, 0.37, edge)
    band(0.31, 0.37, 0.42, 0.37, wood)
  })
  f.box(x - 1.72, 6.8, 0.2, x + 1.72, 6.94, 0.46, stone)
}

function arcade(f, x, r, z) {
  const h = 4.86 - r
  for (const sign of [-1, 1]) {
    const u = x + sign * (r + 0.14)
    f.box(u - 0.14, 1.05, z - 0.17, u + 0.14, 5.35, z + 0.12, wood)
    for (const y of [1.05, h - 0.11, h + 0.05])
      f.box(u - 0.18, y, z - 0.2, u + 0.18, y + 0.1, z + 0.16, edge)
  }
  arc(f, x, h, r, 0.185, z + 0.14, wood)
  arc(f, x, h, r - 0.045, 0.055, z + 0.17, edge)
}

function porch(f) {
  const { box } = f
  box(3.84, -0.56, 0, 12.28, 1.08, 3.52, base)
  for (let i = 0; i < 7; i++) box(4.2, -0.51, 3.52 + i * 0.32, 11.93, 1.08 - 0.151 * i, 3.84 + i * 0.32, 0xba907e)
  for (const x of [4.06, 12.07]) {
    box(x - 0.16, -0.62, 3.51, x + 0.16, 0.93, 5.78, stone)
    box(x - 0.18, 0.93, 3.51, x + 0.18, 1.04, 5.78, base)
  }
  for (const x of [4.48, 8.05, 11.64]) {
    for (const z of [3.65, 4.6, 5.55]) {
      const y = 1.08 - (z - 3.65) * 0.47
      box(x - 0.026, y - 0.12, z - 0.025, x + 0.026, y + 0.83, z + 0.025, edge)
    }
    west(f, x).face([[3.6, 1.91, 0], [5.62, 0.96, 0], [5.62, 1.04, 0], [3.6, 1.99, 0]], edge)
  }
  for (const [x, r] of [[5.26, 1.07], [8.06, 1.4], [10.86, 1.07]]) {
    sheet(f, x - r, 1.08, x + r, 4.02, 0.24, edge)
    sheet(f, x - r + 0.09, 1.22, x + r - 0.09, 3.69, 0.255, 0x312728)
    box(x - 0.045, 1.08, 0.24, x + 0.045, 3.82, 0.31, wood)
    arcade(f, x, r, 3.33)
  }
  for (const x of [3.99, 12.13]) arcade(west(f, x), 1.83, 1.31, 0)
  box(3.69, 5.04, 0, 12.43, 5.49, 3.58, wood)
  box(3.61, 5.49, 0, 12.51, 5.56, 3.66, edge)
  for (const y of [5.59, 6.35]) box(3.71, y, 3.38, 12.41, y + 0.11, 3.56, wood)
  for (let x = 3.8; x <= 12.4; x += 0.235) box(x - 0.04, 5.64, 3.42, x + 0.04, 6.38, 3.51, wood)
  for (const x of [3.8, 12.32]) {
    box(x - 0.09, 6.35, 0, x + 0.09, 6.46, 3.47, wood)
    for (let z = 0.15; z < 3.44; z += 0.25) box(x - 0.05, 5.56, z, x + 0.05, 6.36, z + 0.08, wood)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box, face, length: w } = f, side = west(f, 0)
  box(0, -1, -26.9, w, 12.94, 0, brick)
  box(w - 0.22, 12.93, -26.9, w, 13.02, 0, brick)
  // The two roof ridges intersect. Their fitted pitches continue under one another.
  for (const [x, y] of [[0, 12.94], [w, 13.02]]) {
    face([[x, y, 0], [8.28, 17.32, 0], [8.28, 17.32, -26.9], [x, y, -26.9]], slate, 5)
    if (x) face([[0, 12.94, -26.9], [w, y, -26.9], [8.28, 17.32, -26.9]], brick)
  }
  face([[0, 12.94, 0], [w, 13.02, 0], [8.28, 17.32, 0]], brick)
  box(0, 12.93, -18.14, w, 15.12, -8.2, brick)
  for (const z of [-8.2, -18.14])
    face([[0, 15.12, z], [w, 15.12, z], [w, 17.35, -13.13], [0, 17.35, -13.13]], slate, 5)
  for (const x of [0, w]) face([[x, 15.12, -8.2], [x, 17.35, -13.13], [x, 15.12, -18.14]], brick)
  for (const [l, y, z, r, d] of [[6.25, 9.78, -30.39, 12.79, -26.86], [w, 11.41, -21, 24.63, -8.2], [w, 13.49, -32.75, 23.46, -21], [19.83, 14.95, -31.4, 22.27, -22.24]]) {
    box(l, -0.85, z, r, y - 0.18, d, detail)
    box(l, y - 0.18, z, r, y, d, slate, 5)
  }
  for (const [wall, l, r] of [[f, 0, w], [side, -26.9, 0]]) {
    wall.box(l, -0.77, -0.01, r, 1.02, 0.08, base)
    for (const y of [1.02, 5.43, 6.27]) wall.box(l, y, -0.01, r, y + 0.145, 0.23, stone)
  }
  for (const x of [2.18, 13.89]) {
    light(f, x, 1.74, 4.43, 0.78)
    light(f, x, 6.66, 11.09, 0.8, true)
    f.box(x - 1.23, 11.65, 0, x + 1.23, 11.8, 0.13, stone)
  }
  for (const d of [2.48, 6.77, 11.32, 15.39, 20.16, 24.32]) {
    light(side, -d, 1.7, 4.43, 0.78)
    light(side, -d, 6.64, 11.08, 0.8)
  }
  for (const [l, r] of [[-26.9, -18.14], [-8.2, 0]]) eaves(side, l, r, 13.05)
  gable(side, [-18.14, 15.12], [-13.13, 17.35], [-8.2, 15.12], 0, 12)
  for (const [l, r] of [[0, 4.03], [11.92, w]]) eaves(f, l, r, 13.06)
  rail(f, 0.36, 3.69, 4)
  rail(f, 12.26, w - 0.36, 4)
  rail(side, -26.54, -18.5, 9)
  rail(side, -7.84, -0.36, 9)
  // Return the shallow projecting brick face to the slopes of the main roof.
  const left = [4.03, 15.07], peak = [8.28, 17.32], right = [11.92, 15.35]
  box(4.03, 5.6, -0.02, 11.92, 15.07, 0.2, brick)
  face([[...left, 0.2], [11.92, 15.07, 0.2], [...right, 0.2], [...peak, 0.2]], brick)
  gable(f, left, peak, right, 0.2, 9)
  hallWindow(f)
  for (const [x, z, tip] of [[0, 0, 17.68], [4.03, 0.27, 19.06], [11.92, 0.27, 19.06], [w, 0, 17.68], [0, -8.2, 18.85], [0, -18.14, 18.85], [0, -26.9, 17.68]]) tower(f, x, z, tip)
  for (let i = 0; i < 20; i++) {
    const p = (j, r, z) => [-13.22 + r * Math.cos(j * Math.PI / 10), 13.55 + r * Math.sin(j * Math.PI / 10), z]
    side.face([p(i, 0.68, 0.04), p(i + 1, 0.68, 0.04), p(i, 0, 0.04)], edge)
    side.face([p(i, 0.66, 0.13), p(i, 0.84, 0.13), p(i + 1, 0.84, 0.13), p(i + 1, 0.66, 0.13)], stone)
  }
  porch(f)
}
