import { traceryBar } from '../../kit/rake.js'
import { turned } from '../../kit/profiles.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xa99d94, base = 0xbeb4a6, trim = 0xdad2c3, shadow = 0x625954
const attic = 0x918881, roof = 0x837e77, glass = 0x4a6674, bronze = 0x493930

// Front roof edge at d=3.25, not the terrace boundary in the tile.
function mass({ box, face }, fit) {
  const [walk, low, , , upper, rear, north] = fit.levels.map(row => row[5])
  box(-1.11, -1, -55.71, 82.95, walk, 0.03, base)
  box(6.26, walk, -55.65, 77.4, low, -4.4, brick)
  face([[5.1, low, -3.68], [77.4, low, -3.68], [77.4, low, -4.4], [5.1, low, -4.4]], roof, 5)
  for (const x of [5.1, 76.91]) {
    box(x, low, -55.65, x + 0.49, 14.75, -3.73, brick)
    box(x - 0.05, 14.75, -55.7, x + 0.54, 14.9, -3.72, trim)
  }
  box(5.59, low, -55.65, 76.91, 14.88, -55.18, brick)
  box(9.86, low, -51.45, 72.76, upper, -8.1, attic)
  face([[10.2, upper + 0.01, -8.5], [72.4, upper + 0.01, -8.5], [72.4, upper + 0.01, -51.12], [10.2, upper + 0.01, -51.12]], roof, 5)
  for (const x of [9.86, 72.41]) box(x, upper, -51.45, x + 0.35, 17.61, -8.1, trim)
  for (const d of [8.1, 51.1]) box(10.21, upper, -d - 0.35, 72.41, 17.61, -d, trim)
  box(20.3, low, -52.28, 59.04, rear, -44.35, attic)
  box(15.86, upper, -22.37, 21.38, north, -14.55, attic)
}

// The same window turns the corner on 150th Street; two heads there are louvred.
function wall(face, left, right, centres, side) {
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  function ledge(y, h, depth, color) {
    depth += 0.54
    panel(left, y, right, h, depth, color)
    for (const v of [y, h]) face([[left, v, -0.54], [right, v, -0.54],
      [right, v, depth], [left, v, depth]], color, 0, v === y ? 0.66 : 1)
  }
  let from = left
  for (const x of [...centres].sort((a, b) => a - b)) {
    panel(from, 1.14, x - 2.44, 10.21, 0.55, brick)
    from = x + 2.44
  }
  panel(from, 1.14, right, 10.21, 0.55, brick)
  from = left
  for (const x of [...centres].sort((a, b) => a - b)) {
    panel(from, 10.21, x - 3.18, 14.14, 0.53, brick)
    from = x + 3.18
  }
  panel(from, 10.21, right, 14.14, 0.53, brick)
  ledge(14.14, 14.73, 0.045, base)
  ledge(14.73, 14.9, 0.14, trim)
  for (let i = 0; i < centres.length; i++) {
    const x = centres[i], entry = !side && i >= 2 && i <= 4
    const vent = side && (i === 1 || i === 2)
    const z = entry ? 0.03 : 0.51, pane = entry ? 0x2e414e : glass
    const front = 0.73, spring = 10.21, sill = entry ? 1.14 : 1.91
    // A third of a semicircle puts the vent edges on the quarter mullions.
    const segments = vent ? 18 : 20
    const p = (j, r, d) => {
      const a = Math.PI * j / segments
      return [x + r * Math.cos(a), spring + (r + 0.13) * Math.sin(a), d]
    }
    for (let j = 0; j < segments; j++) {
      const l = p(j, 3.18, 0.53), r = p(j + 1, 3.18, 0.53)
      face([l, r, [r[0], 14.14, 0.53], [l[0], 14.14, 0.53]], brick)
      const a = p(j, 2.15, z), b = p(j + 1, 2.15, z)
      if (vent) {
        const blade = j >= segments / 3 && j < 2 * segments / 3
        const strip = [a, b]
        if (j < segments - 1) strip.push([b[0], spring, z])
        if (j > 0) strip.push([a[0], spring, z])
        face(strip, blade ? bronze : glass, blade ? 0 : 9.375)
      } else face([a, b, [x, spring, z]], pane, 9.375)
      face([a, b, p(j + 1, 2.15, front), p(j, 2.15, front)], shadow)
      for (const [r, t, d, color] of [[2.15, 2.44, front, trim], [2.44, 3.18, 0.59, 0x91857b]]) {
        face([p(j, r, d), p(j + 1, r, d), p(j + 1, t, d), p(j, t, d)], color)
        face([p(j, t, d), p(j + 1, t, d), p(j + 1, t, 0), p(j, t, 0)], shadow)
      }
    }
    panel(x - 2.15, sill, x + 2.15, spring, z, pane, 9.375)
    for (const sign of [-1, 1]) {
      const l = x + sign * 2.15, r = x + sign * 2.44
      face([[l, sill, z], [l, spring, z], [l, spring, front], [l, sill, front]], shadow)
      panel(l, sill, r, spring, front, trim)
      face([[r, sill, 0], [r, spring, 0], [r, spring, front], [r, sill, front]], base)
    }
    if (!entry) {
      panel(x - 2.44, 1.14, x + 2.44, sill, front, base)
      face([[x - 2.44, sill, front], [x + 2.44, sill, front], [x + 2.44, sill, 0], [x - 2.44, sill, 0]], trim)
    }
    // Three lights to each tall panel. The heavy mullions stand proud of the fine grid.
    const steel = entry ? 0xc5c3bc : 0xe7e4dc, step = (spring - 8.3) / 3
    for (let j = -3; j <= 3; j++) {
      const u = x + 2.15 * j / 4, fine = j % 2 !== 0
      const t = vent && Math.abs(j) === 1 ? spring : spring + 2.28 * Math.sqrt(1 - (j / 4) ** 2)
      traceryBar({ face }, [u, entry ? 4.48 : sill], [u, t], fine ? 0.065 : 0.14,
        z + (fine ? 0.046 : 0.12), steel, fine ? null : { back: z, shade: base })
    }
    for (const y of [4.48, 6.39, 8.3, spring]) {
      traceryBar({ face }, [x - 2.15, y], [x + 2.15, y], 0.135, z + 0.135, steel, { back: z, shade: base })
    }
    for (let j = -8; j <= 2; j++) {
      if (j % 3 === 0 || (vent && j > 0)) continue
      const y = spring + j * step
      const w = j < 0 ? 2.15 : 2.15 * Math.sqrt(1 - (j * step / 2.28) ** 2)
      panel(x - w, y - 0.03, x + w, y + 0.03, z + 0.035, entry ? base : trim)
    }
    if (vent) {
      // Only the third bay has a full-width perforated strip below the spring.
      if (i === 2) {
        panel(x - 2.15, spring - step, x + 2.15, spring, z + 0.015, bronze)
        for (let j = 1; j <= 3; j++) {
          const y = spring - j * step / 4
          panel(x - 2.15, y - 0.035, x + 2.15, y + 0.035, z + 0.03, steel)
        }
      }
      for (let y = 0.19; y < 2.24; y += 0.19) {
        const w = Math.min(1.075, 2.15 * Math.sqrt(1 - (y / 2.28) ** 2))
        face([[x - w, spring + y, z + 0.105], [x + w, spring + y, z + 0.105],
          [x + w, spring + y + 0.08, z], [x - w, spring + y + 0.08, z]], steel)
      }
    }
    if (entry) {
      for (let j = -2; j <= 2; j++) panel(x + j - 0.07, sill, x + j + 0.07, 4.41, z + 0.063, bronze)
      for (const y of [sill, 2.21, 3.73]) panel(x - 2.15, y, x + 2.15, y + 0.16, z + 0.081, bronze)
    }
  }
}

function terrace(f) {
  const { box } = f
  // Three open runs toward the pole, reflected across the stairs on the obscured wing.
  for (const [a, b] of [[0, 27.6], [54.25, 82.92]]) {
    box(a, -1, -0.05, b, 1.14, 2.25, base)
    box(a, 0.57, 2.25, b, 1.14, 2.36, base)
    box(a, 1.14, 1.78, b, 1.39, 2.4, brick)
    box(a, 2.09, 1.76, b, 2.24, 2.4, trim)
    const along = x => a === 0 ? x : 55 + (26.86 - x)
    let start = a === 0 ? a : b
    for (const [l, r, count] of [[4.35, 8.85, 10], [10.8, 18.1, 16], [19.95, 26.08, 14]]) {
      const end = along(l)
      box(Math.min(start, end), 1.39, 1.79, Math.max(start, end), 2.09, 2.36, base)
      for (let j = 0; j < count; j++) {
        const u = along(l + (j + 0.5) * (r - l) / count)
        turned(f, u, 2.1, { profile: [[1.39, 0.09], [1.68, 0.16], [2.09, 0.1]], color: base, segments: 4 })
      }
      start = along(r)
    }
  }
  for (const x of [26.86, 55]) {
    box(x - 0.78, -0.71, -0.06, x + 0.78, 2.55, 2.84, base)
    box(x - 0.82, 2.55, 1.14, x + 0.82, 2.68, 2.88, trim)
    for (const [y, h, r] of [[2.68, 2.92, 0.62], [2.92, 3.18, 0.41], [3.18, 3.44, 0.49]]) {
      box(x - r, y, 2 - r, x + r, h, 2 + r, bronze)
    }
    box(x - 0.084, 3.44, 1.92, x + 0.084, 18.88, 2.08, trim)
    box(x - 0.13, 18.88, 1.87, x + 0.13, 19.12, 2.13, bronze)
  }
  for (let i = 0; i < 8; i++) box(27.64, -0.7, 0.03 + i * 0.36, 54.22, 1.14 * (1 - i / 8), 0.39 + i * 0.36, base)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, fit)
  terrace(f)
  const along = (points, ...args) => f.face(points.map(([x, y, z]) => [x, y, z - 3.8]), ...args)
  const across = (points, ...args) => f.face(points.map(([x, y, z]) => [5.65 - z, y, x - 3.25]), ...args)
  wall(along, 5.1, 77.4, fit.front, false)
  wall(across, -52.4, 0, fit.north, true)
  f.box(5.66, 1.14, -55.65, 6.26, 13.56, -3.81, brick)
  f.box(6.26, 1.14, -4.4, 77.4, 13.56, -3.81, brick)
  f.box(5.1, 13.56, -55.65, 5.64, 14.14, -3.25, brick)
  f.box(5.1, 13.56, -3.8, 77.4, 14.14, -3.26, brick)
  for (const y of [1.14, 2.09]) f.box(-1.11, y, -55.71, -0.49, y + 0.18, -0.04, trim)
  for (let i = 0; i < 111; i++) {
    const z = -0.34 - i * 0.5
    f.box(-0.95, 1.32, z - 0.1, -0.65, 2.09, z + 0.1, base)
  }
}
