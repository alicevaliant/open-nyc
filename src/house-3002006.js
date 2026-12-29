import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Pierrepont and Clinton. Wall coordinates run left to right on each street.
const brick = 0xa95642, clay = 0xd48464, red = 0x8a392d, oxide = 0x783d34
const dark = 0x3e302e, bronze = 0x685044, glass = 0x546475, blue = 0x748898
const green = 0x49554a, gold = 0xd0ae76, roof = 0x525567

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function diamond(f, x, y, w, h, z, color) {
  f.face([[x - w, y, z], [x, y - h, z], [x + w, y, z], [x, y + h, z]], color)
}

function arcade(f, centers, lower, end, high, side) {
  const { box, face } = f
  const spring = high ? 12.04 : 3.54, radius = high ? 1.38 : 1.18
  const y = high ? 7.24 : 0.42, sill = high ? 6.85 : -0.55, head = high ? 14.15 : 5.68
  let edge = lower
  for (const x of centers) {
    const portal = !side && x > 18 && !high
    const l = x - radius, r = x + radius, z = portal ? 0.84 : 0
    const back = z - (side || portal ? 0.52 : 0.31)
    panel(f, edge, sill, l, head, 0, brick)
    edge = r
    panel(f, l, sill, r, y, 0, high ? red : green)
    face([[l, y, 0], [l, y, back], [r, y, back], [r, y, 0]], clay)
    // Intrados, spandrel infill and two rings of molded brick.
    const arc = (i, w, d) => {
      const t = i * Math.PI / 12
      return [x + w * Math.cos(t), spring + w * Math.sin(t), d]
    }
    for (let i = 0; i < 12; i++) {
      const a = arc(i, radius, z), b = arc(i + 1, radius, z)
      const u = arc(i, radius, back), v = arc(i + 1, radius, back)
      face([u, v, [x, spring, back]], side ? glass : blue, 9.375)
      face([u, v, b, a], oxide)
      face([a, b, [b[0], head, z], [a[0], head, z]], brick)
      let p = radius, depth = z
      for (const [t, d, color] of [[0.14, 0.08, red], [0.1, 0.15, clay], [0.13, 0.09, oxide], [0.1, 0.2, clay]]) {
        face([arc(i, p, depth), arc(i + 1, p, depth), arc(i + 1, p, z + d), arc(i, p, z + d)], oxide)
        face([arc(i, p, z + d), arc(i + 1, p, z + d), arc(i + 1, p + t, z + d),
          arc(i, p + t, z + d)], color)
        p += t
        depth = z + d
      }
      face([arc(i, p, depth), arc(i + 1, p, depth), arc(i + 1, p, z), arc(i, p, z)], red)
    }
    const key = spring + radius
    box(x - 0.15, key + 0.04, z, x + 0.15, key + 0.59, z + 0.26, red)
    diamond(f, x, key + 0.34, 0.11, 0.18, z + 0.27, clay)
    for (const dir of [-1, 1]) {
      const a = x + radius * dir, b = a + dir * 0.31
      face([[a, y, back], [a, spring, back], [a, spring, z], [a, y, z]], red)
      box(Math.min(a, b), spring - 0.19, z - 0.04, Math.max(a, b), spring + 0.07, z + 0.2, clay)
      const u = x + dir * (radius + 0.39)
      diamond(f, u, spring + 1.41, 0.27, 0.36, z + 0.05, red)
      diamond(f, u, spring + 1.41, 0.17, 0.23, z + 0.09, clay)
    }
    panel(f, l, y, r, spring, back, high ? glass : dark, high ? 9.375 : 0)
    if (high) {
      for (const a of [x - 0.48, x + 0.48]) box(a - 0.045, y, back, a + 0.045, spring, back + 0.14, dark)
      for (const h of [8.82, 10.39, 11.43, 11.94]) box(l, h, back, r, h + 0.09, back + 0.16, dark)
    } else {
      for (const a of [x - 0.51, x + 0.51]) {
        panel(f, a - 0.45, 0.47, a + 0.45, 2.52, back + 0.05, bronze)
        panel(f, a - 0.34, 0.68, a + 0.34, 1.91, back + 0.075, dark)
        panel(f, a - 0.28, 0.76, a + 0.28, 1.84, back + 0.1, bronze)
        panel(f, a - 0.34, 2.06, a + 0.34, 2.36, back + 0.07, 0x444944, 9.375)
      }
      panel(f, l + 0.1, 2.78, r - 0.1, 3.38, back + 0.065, glass, 9.375)
      for (const h of [2.54, 3.4]) box(l, h, back, r, h + 0.13, back + 0.17, bronze)
    }
  }
  panel(f, edge, sill, end, head, 0, brick)
}

function elevation(f, centers, side) {
  const { length: w, box, face } = f
  arcade(f, centers, 0, w, false, side)
  arcade(f, centers, 0, w, true, side)
  const band = (y, h, d, color) => box(-d, y, -0.025, w, h, d, color)
  band(-0.56, 0.43, 0.06, green)
  band(0.43, 0.52, 0.09, red)
  band(5.68, 6.87, 0.16, red)
  band(5.74, 5.89, 0.26, clay)
  band(6.13, 6.36, 0.52, oxide)
  band(6.35, 6.72, 0.36, brick)
  band(6.87, 7.13, 0.34, clay)
  for (const x of centers) {
    panel(f, x - 1.37, 6.42, x + 1.37, 6.85, 0.39, clay)
    for (let j = -3; j <= 3; j++) diamond(f, x + 0.37 * j, 6.63, 0.145, 0.17, 0.41, red)
  }
  band(14.14, 15.57, 0.12, brick)
  for (const y of [14.22, 14.75, 15.18]) band(y, y + 0.12, 0.22, clay)
  if (!side) lettering(f, 'LONG ISLAND HISTORICAL SOCIETY', 11.46, 14.36, 0.14, 18.88, 0.32, oxide, 1, 0)
  band(15.38, 15.61, 0.4, red)
  band(15.61, 15.87, 0.19, clay)
  const lights = side ? Array.from({ length: 15 }, (_, i) => 2.46 + 1.55 * i) :
    centers.flatMap((x) => [x - 0.81, x + 0.81])
  let edge = 0
  for (const x of lights) {
    const a = x - 0.56, b = x + 0.56
    panel(f, edge, 15.84, a, 18.26, 0, brick)
    edge = b
    for (const u of [a, b]) {
      face([[u, 15.84, 0], [u, 18.26, 0], [u, 18.26, -0.29], [u, 15.84, -0.29]], oxide)
      box(u - 0.08, 15.85, -0.04, u + 0.08, 18.24, 0.1, clay)
    }
    panel(f, a, 15.84, b, 18.26, -0.28, side ? glass : blue, 9.375)
    box(a, 16.98, -0.28, b, 17.07, -0.16, dark)
    for (let j = -2; j <= 2; j++) panel(f, x + j * 0.21 - 0.05, 15.62, x + j * 0.21 + 0.05, 15.84, 0.2, oxide)
  }
  panel(f, edge, 15.84, w, 18.26, 0, brick)
  band(18.24, 19.85, 0.21, red)
  band(18.24, 18.46, 0.26, clay)
  band(18.61, 18.83, 0.35, brick)
  const n = Math.round(w / 0.77)
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n
    box(x - 0.08, 18.87, 0.19, x + 0.08, 19.63, 0.6, clay)
    diamond(f, x - 0.38, 19.21, 0.21, 0.22, 0.25, clay)
    diamond(f, x - 0.38, 19.21, 0.11, 0.13, 0.27, oxide)
  }
  band(19.55, 19.74, 0.66, oxide)
  band(19.74, 20, 0.61, clay)
}

function fence(f, l, r, n, z) {
  for (const y of [0.48, 1.2]) f.box(l, y, z - 0.05, r, y + 0.056, z + 0.03, dark)
  for (let i = 0; i <= n; i++) {
    const x = l + i * (r - l) / n
    panel(f, x - 0.022, 0.31, x + 0.022, 1.21, z, dark)
    diamond(f, x, 0.84, 0.1, 0.17, z + 0.02, bronze)
  }
}

function entrance(f) {
  const { box } = f
  box(15.86, 5.64, 0.12, 23.22, 6.38, 1.16, oxide)
  box(15.86, 6.38, 0.12, 23.22, 7.08, 0.91, brick)
  box(15.78, 7.01, 0.09, 23.26, 7.15, 1.08, clay)
  for (let i = 0; i < 9; i++) diamond(f, 17.82 + i * 0.47, 6.68, 0.17, 0.2, 0.95, oxide)
  for (const [l, r] of [[15.94, 18.57], [20.93, 23.2]]) {
    box(l, 0.31, -0.05, r, 5.7, 0.84, brick)
    for (const u of [l + 0.21, r - 0.21]) {
      box(u - 0.17, 0.43, 0.82, u + 0.17, 5.17, 1.04, green)
      for (const y of [0.42, 4.92]) {
        box(u - 0.22, y, 0.81, u + 0.22, y + 0.36, 1.11, bronze)
        diamond(f, u, y + 0.18, 0.21, 0.2, 1.12, gold)
      }
      box(u - 0.26, 5.26, 0.8, u + 0.26, 5.41, 1.14, gold)
    }
  }
  for (let i = 0; i < 3; i++) box(15.96, -0.46, 0.06, 23.17, 0.45 - i * 0.15, 1.21 + 0.32 * i, green)
  box(0.5, -0.41, 0.08, 15.98, 0.32, 1.51, green)
  fence(f, 0.55, 15.97, 64, 1.46)

}

function tower(f, [x, d, peak, a, b]) {
  const { box, face } = f
  const h = 23.7, u = (peak - h) / a, v = (peak - h) / b
  box(16.22, 19.87, -7.96, 22.97, 23.56, -0.86, brick)
  box(16.08, 23.36, -8, 23.07, h, -0.74, clay)
  const corners = [[x - u, h, v - d], [x + u, h, v - d], [x + u, h, -v - d], [x - u, h, -v - d]]
  for (let i = 0; i < 4; i++) face([corners[i], corners[(i + 1) % 4], [x, peak, -d]], roof, 5, 0.85 + 0.08 * i)
  box(22.2, 23, -5.92, 22.96, 30.72, -2.81, brick)
  box(22.1, 30.68, -6.02, 23.06, 30.98, -2.71, clay)
  box(x - 0.073, peak - 0.35, -d - 0.073, x + 0.073, peak + 1.77, -d + 0.073, dark)
  diamond(f, x, peak + 0.48, 0.29, 0.32, -d + 0.11, green)
  box(x - 0.45, peak + 1.62, -d - 0.03, x + 0.45, peak + 1.7, -d + 0.03, green)
  box(x - 1.97, 19.92, -3, x + 1.97, 24.68, -0.44, brick)
  for (const dir of [-1, 1]) {
    const c = x + dir * 1.83
    box(c - 0.13, 20, -0.55, c + 0.13, 24.6, -0.29, clay)
    const e = x + dir * 2.23
    face([[x, 26.68, -0.26], [e, 24.6, -0.26], [e, 24.89, -0.26], [x, 26.97, -0.26]], clay)
    face([[x, 26.97, -0.26], [e, 24.89, -0.26], [e, 24.89, -2.54], [x, 26.97, -2.54]], red)
  }
  face([[x - 2.23, 24.6, -0.4], [x + 2.23, 24.6, -0.4], [x, 26.68, -0.4]], red)
  box(x - 2.1, 24.46, -0.6, x + 2.1, 24.65, -0.23, clay)
  box(x - 0.59, 24.77, -0.4, x + 0.59, 25.54, -0.27, clay)
  const dial = (i, r, z) => [x + r * Math.sin(i * Math.PI / 12), 22.22 + r * Math.cos(i * Math.PI / 12), z]
  for (let i = 0; i < 24; i++) {
    face([dial(i, 1.44, -0.37), dial(i + 1, 1.44, -0.37), dial(i + 1, 1.6, -0.37), dial(i, 1.6, -0.37)], clay)
    if (i % 2 === 0) {
      const [u, y] = dial(i, 1.22, 0)
      diamond(f, u, y, 0.074, 0.12, -0.34, oxide)
    }
  }
  for (const i of [0, 8]) face([dial(6, 0.07, -0.31), dial(18, 0.07, -0.31), dial(i, 1.13, -0.31)], dark)
  diamond(f, x, 22.22, 0.16, 0.19, -0.28, dark)
}

function hip(f, [h, x, n, s, l, r, front, rear]) {
  const { face, box } = f
  const e = 20, t = h - e, a = x - t / l, b = x + t / r, c = t / front - n, d = -s - t / rear
  const p = [x, h, -n], q = [x, h, -s]
  face([[a, e, c], [b, e, c], p], roof, 5)
  face([[a, e, d], [b, e, d], q], roof, 5)
  for (const u of [a, b]) face([[u, e, c], [u, e, d], q, p], roof, 5, u === a ? 1.1 : 0.83)
  for (const u of [6.14, 11.67]) {
    box(u - 0.86, 20.58, -2.61, u + 0.86, 22.41, -1.17, dark)
    for (const j of [-1, 1]) {
      const a = u + j * 1.01
      face([[a, 22.31, -1], [u, 22.94, -1], [u, 22.94, -3.6], [a, 22.31, -3.6]], roof, 5)
      const b = u + j * 0.36
      panel(f, b - 0.27, 20.97, b + 0.27, 22.18, -1.13, glass, 9.375)
    }
    face([[u - 1.01, 22.31, -1], [u + 1.01, 22.31, -1], [u, 22.94, -1]], green)
    box(u - 0.05, 22.84, -1.3, u + 0.05, 23.26, -1.19, dark)
  }
  box(x - 0.38, 27.1, -n - 0.43, x + 0.38, 29.23, -n + 0.43, dark)
  box(x - 0.55, 28.96, -n - 0.57, x + 0.55, 29.22, -n + 0.57, green)
  box(x - 0.045, 29.2, -n - 0.045, x + 0.045, 31.31, -n + 0.045, dark)
  for (const [i, j, h] of [[8, 11, 24.5], [11, 17.8, 21.74], [17.8, 20.97, 27.71], [20.97, 25.76, 20.62]])
    box(17.68, 19.92, -j, 23.04, h, -i, oxide)
}

export function draw(batch, spec) {
  const ring = spec.ring
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const g = rowFrame(batch, ring[5], ring[0], -0.68)
  elevation(f, [3.84, 8.71, 13.58, 19.75], false)
  elevation(g, [4.32, 8.96, 13.60, 18.24, 22.88], true)
  entrance(f)
  g.box(1.4, -0.49, 0.74, 26.08, 0.34, 1.05, green)
  fence(g, 1.5, 26, 98, 0.92)
  const plan = [[0, 0], [f.length, 0], [23.096, -26.062], [17.375, -25.85], [17.481, -26.857], [0.159, -26.645]]
  const point = (i, h) => [plan[i][0], h, plan[i][1]]
  for (let i = 1; i < 5; i++) f.face([point(i, -0.56), point(i + 1, -0.56), point(i + 1, 20), point(i, 20)], red)
  for (const [a, b, c] of [[0, 1, 3], [1, 2, 3], [0, 3, 5], [3, 4, 5]])
    f.face([point(a, 20), point(b, 20), point(c, 20)], roof, 5)
  hip(f, spec.fit.hip)
  tower(f, spec.fit.tower)
}
