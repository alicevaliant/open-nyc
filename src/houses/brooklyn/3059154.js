import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lancetHalf } from '../../kit/lancet.js'
import { rakeBands } from '../../kit/rake.js'
import { turned } from '../../kit/profiles.js'
import { archHead } from '../../kit/arches.js'

// Queen of All Saints. The rectified view resolves the Lafayette wall, not
// the rear or the full returns. Heights here are above a level sidewalk.
const wall = 0xbdb5a6, cut = 0xe1d9c8, shade = 0x8c8277, base = 0x999083
const slate = 0x6b938b, oak = 0xae6c2e, dark = 0x393739, glass = 0x596574
const axis = 13.54

function ring({ face }, x, y, z, r, t, color) {
  function p(i, a) {
    const u = Math.PI * i / 6
    return [x + a * Math.cos(u), y + a * Math.sin(u), z]
  }
  for (let i = 0; i < 12; i++) face([p(i, r), p(i + 1, r), p(i + 1, r - t), p(i, r - t)], color)
}

// The lancet has a vertical tangent at the spring and a cusp at the top.
function lancet(f, x, sill, spring, apex, radius, z, color, trim, t, fill = z) {
  const { face, box } = f
  const kind = color === glass ? 9.375 : 0
  panel(f, x - radius, sill, x + radius, spring, fill, color, kind)
  for (const sign of [-1, 1]) {
    const l = x + sign * radius
    box(l - t / 2, sill, fill - 0.02, l + t / 2, spring, z + t, trim)
    function p(i, offset, out) {
      const u = i / 8
      return [x + sign * (radius + offset) * (1 - u * u), spring + (apex - spring + offset) * u, z + out]
    }
    for (let i = 0; i < 8; i++) {
      face([[x, spring, fill], p(i, 0, fill - z), p(i + 1, 0, fill - z)], color, kind)
      face([p(i, -t / 2, t), p(i + 1, -t / 2, t), p(i + 1, t / 2, t), p(i, t / 2, t)], trim)
      face([p(i, -t / 2, fill - z), p(i + 1, -t / 2, fill - z), p(i + 1, -t / 2, t), p(i, -t / 2, t)], shade)
      face([p(i, t / 2, fill - z), p(i + 1, t / 2, fill - z), p(i + 1, t / 2, t), p(i, t / 2, t)], shade)
    }
  }
}

function lights(f, x, y, h, spacing, z) {
  const { box } = f
  const w = 2 * spacing, transom = h - 1.08
  panel(f, x - w, y, x + w, h, z, dark)
  for (const u of [-1.5, -0.5, 0.5, 1.5]) {
    const a = x + u * spacing, r = spacing * 0.39
    panel(f, a - r, y + 0.13, a + r, transom - 0.12, z + 0.016, glass, 9.375)
    panel(f, a - r, transom + 0.12, a + r, h - 0.1, z + 0.016, glass, 9.375)
    panel(f, a - r, y + 0.8, a + r, y + 0.86, z + 0.03, dark)
    box(a - r - 0.08, y - 0.13, z - 0.02, a + r + 0.08, y, z + 0.25, cut)
    if (y > 6.5) {
      ring(f, a, y - 0.55, z + 0.038, 0.32, 0.055, shade)
      ring(f, a, y - 0.53, z + 0.042, 0.3, 0.06, cut)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const a = x + i * spacing
    box(a - 0.074, y - 0.12, z - 0.04, a + 0.074, h + 0.14, z + 0.2, cut)
  }
  box(x - w, transom - 0.069, z, x + w, transom + 0.069, z + 0.22, cut)
  box(x - w, h, z, x + w, h + 0.135, z + 0.24, wall)
}

// Above the spring, the five arch orders sit inside a separate straight rake.
// Fill only the spandrels: the crest overlaps the window sill behind it.
function portal(f) {
  const { face } = f
  const spring = 4.65, crest = 12.12, shoulder = 6.7, half = 3.415
  const rise = 10.505 - spring, segments = 10
  for (const side of [-1, 1]) {
    const at = r => axis + side * r
    const edge = at(half)
    lancetHalf(f, { x: axis, spring, side, radius: half, rise, segments }, ({ band }) => {
      for (let i = 0; i < 5; i++) {
        const r = -0.33 * i, front = 1.22 - 0.167 * i
        band(r, front - 0.17, r, front - 0.05, shade)
        band(r, front - 0.05, r - 0.07, front, wall)
        band(r - 0.07, front, r - 0.2, front, cut)
        band(r - 0.2, front, r - 0.2, front - 0.337, shade)
        if (i < 4) band(r - 0.2, front - 0.337, r - 0.33, front - 0.337, base)
      }
    })
    const inset = 4 * 0.33 + 0.2
    lancetHalf(f, { x: axis, spring, side, radius: half - inset, rise: rise - inset, segments },
      ({ fan }) => fan(0.342, glass, 9.375))
    const point = i => {
      const t = i / segments, u = 1 - t * t
      return [[at(half * u), spring + rise * t, 1.05],
        [at(half * u), crest + (shoulder - crest) * u, 1.05]]
    }
    for (let i = 0; i < segments; i++) {
      const [a, b] = point(i), [c, d] = point(i + 1)
      face([a, c, d, b], wall)
    }
    face([[edge, spring, 0], [edge, shoulder, 0], [edge, shoulder, 1.05], [edge, spring, 1.05]], shade)
    rakeBands(f, [edge, shoulder], [axis, crest], [
      [-0.56, -0.36, 1.12, shade], [-0.36, -0.18, 1.18, wall], [-0.18, 0.08, 1.28, cut],
    ], { back: 0 })
    // Splayed plinth, backing and spring course in section, inner to outer jamb.
    const row = (y, z) => [[at(1.88), y, z], [edge, y, z + 0.78]]
    let prev = row(1.5, 0.52)
    for (const [y, z, color] of [[2.36, 0.52, wall], [2.48, 0.59, cut], [2.48, 0.34, base],
      [4.4, 0.34, wall], [4.4, 0.59, shade], [4.55, 0.59, cut], [spring, 0.52, wall]]) {
      const next = row(y, z)
      face([prev[0], prev[1], next[1], next[0]], color)
      if (y !== prev[0][1]) {
        for (const i of [0, 1]) {
          const [u, h] = prev[i]
          face([prev[i], next[i], [u, y, 0.22], [u, h, 0.22]], shade)
        }
      }
      prev = next
    }
    face([prev[0], prev[1], [edge, spring, 0.22], [at(1.88), spring, 0.22]], shade)
    for (let i = 0; i < 5; i++) {
      turned(f, at(3.31 - i * 0.33), 1.128 - i * 0.167, {
        segments: 8, color: cut,
        profile: [[2.48, 0.13], [2.67, 0.092], [4.18, 0.092], [4.4, 0.145]],
      })
    }
  }
  pin(f, axis, crest - 0.25, 1.01, 1.18)
}

function entrance(f) {
  const { box, face } = f, x = axis
  for (let i = 0; i < 10; i++) {
    box(x - 3.4, -0.2, 0.06, x + 3.4, 1.5 - i * 0.15, 1.5 + i * 0.285, base)
  }
  portal(f)
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.95
    box(u - 0.95, 1.5, 0.35, u + 0.95, 4.54, 0.41, dark)
    for (const dx of [-0.448, 0.448]) {
      const a = u + dx
      box(a - 0.424, 1.58, 0.41, a + 0.424, 4.42, 0.47, oak)
      panel(f, a - 0.31, 2.35, a + 0.31, 4.18, 0.48, 0xbb7e36)
      box(a - 0.032, 2.45, 0.485, a + 0.032, 2.84, 0.56, 0xd9ac64)
    }
    for (const i of [0.47, 1.4]) lancet(f, x + sign * i, 4.72, 6.2, 6.9 - i * 0.28, 0.44, 0.384, glass, cut, 0.065)
    const a = x + 3.8 * sign
    box(a - 0.32, 0, 0, a + 0.32, 5.71, 1.1, wall)
    box(a - 0.41, 5.61, 0, a + 0.41, 5.95, 1.25, cut)
    for (const z of [1.4, 4.07]) box(a - 0.04, 0, z, a + 0.04, 2.54 - 0.525 * (z - 1.4), z + 0.08, dark)
    face([[a, 2.55, 1.4], [a, 1.14, 4.15], [a, 1.06, 4.15], [a, 2.47, 1.4]], dark)
  }
  ring(f, x, 7.37, 0.415, 0.74, 0.11, cut)
  for (const dx of [-0.25, 0.25]) for (const dy of [-0.25, 0.25]) ring(f, x + dx, 7.37 + dy, 0.421, 0.26, 0.056, wall)
  box(x - 2, 4.45, 0.36, x + 2, 4.72, 0.63, cut)
}

function gable(f, x, sill, shoulder, apex, r, z) {
  const { face, box } = f
  box(x - r, sill, -1.4, x + r, shoulder, z, wall)
  face([[x - r, shoulder, z], [x + r, shoulder, z], [x, apex, z]], wall)
  for (const s of [-1, 1]) {
    const u = x + s * r
    face([[u, shoulder, z], [x, apex, z], [x, apex - 0.55, -2.8], [u, shoulder - 0.55, -2.8]], slate, 5)
    face([[u, shoulder, z], [x, apex, z], [x, apex, z + 0.19], [u, shoulder, z + 0.19]], cut)
    face([[u, shoulder, z + 0.19], [x, apex, z + 0.19], [x, apex - 0.38, z + 0.19], [u, shoulder - 0.38, z + 0.19]], cut)
    pin(f, u, shoulder - 0.86, z, 1.86)
  }
  pin(f, x, apex - 0.55, z, 1.65)
}

function pin({ face, box }, x, y, z, h) {
  box(x - 0.13, y, z - 0.12, x + 0.13, y + h / 2, z + 0.21, cut)
  box(x - 0.19, y + h * 0.42, z - 0.18, x + 0.19, y + h * 0.54, z + 0.27, shade)
  const p = [[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]].map(([a, b]) => [x + a, y + h / 2, z + b + 0.05])
  for (let i = 0; i < 4; i++) face([p[i], p[(i + 1) % 4], [x, y + h, z + 0.05]], cut)
}

// The four low lights have shallow round heads, not the pointed heads above.
function lowerLights(f, x) {
  const { box } = f
  for (const a of [x - 1.85, x + 1.85]) {
    panel(f, a - 0.54, 2.83, a + 0.54, 4.51, 0.055, dark)
    archHead(f, { x: a, spring: 4.51, radius: 0.54, rise: 0.35, segments: 10 }, ({ fan, band }) => {
      fan(0.055, dark)
      band(0, 0.055, 0, 0.18, shade)
      band(0, 0.18, 0.12, 0.18, cut)
      band(0.12, 0.18, 0.12, 0, wall)
    })
    for (const l of [a - 0.66, a + 0.54]) box(l, 2.79, 0, l + 0.12, 4.51, 0.18, cut)
    box(a - 0.68, 2.68, 0, a + 0.68, 2.83, 0.23, cut)
    panel(f, a - 0.4, 2.96, a + 0.4, 4.27, 0.076, glass, 9.375)
    for (let i = -2; i <= 2; i++) {
      const u = a + i * 0.173
      panel(f, u - 0.023, 2.9, u + 0.023, 4.35, 0.1, dark)
    }
    panel(f, a - 0.44, 3.56, a + 0.44, 3.68, 0.12, dark)
    panel(f, a - 0.54, 0.37, a + 0.54, 1.23, 0.052, dark)
  }
  panel(f, x - 0.46, 3.2, x + 0.46, 4.44, 0.094, cut)
  archHead(f, { x, spring: 4.44, radius: 0.46, rise: 0.35, segments: 8 }, ({ fan, band }) => {
    fan(0.094, cut)
    band(0, 0.094, 0.06, 0.12, wall)
    band(0.06, 0.12, 0.06, 0, shade)
  })
  for (const l of [x - 0.52, x + 0.46]) box(l, 3.2, 0, l + 0.06, 4.44, 0.12, wall)
  box(x - 0.55, 3.12, 0, x + 0.55, 3.22, 0.19, base)
}

function front(f) {
  const { box, length: w } = f
  for (let y = 0.45; y < 19; y += 0.5) panel(f, 0, y, w, y + 0.015, 0.009, 0xaba293)
  for (const [y, t, z] of [[0.24, 0.12, 0.22], [2.52, 0.15, 0.19], [5.51, 0.22, 0.32], [18.92, 0.19, 0.28], [19.18, 0.37, 0.42]]) {
    if (y > 18) box(0, y, 0, w, y + t, z, cut)
    else for (const a of [0, w - 9]) box(a, y, 0, a + 9, y + t, z, cut)
  }
  for (const x of [5.12, axis, 22]) {
    for (const [y, h] of [[6.18, 9.74], [10.96, 14.41], [15.56, 18.58]]) {
      if (x === axis && y < 10) continue
      lights(f, x, y, h, 1.17, 0.053)
    }
    if (x === axis) continue
    lowerLights(f, x)
    gable(f, x, 20.07, 21.27, 24.37, 1.36, 0.15)
    lancet(f, x, 20.21, 21.22, 22.59, 0.87, 0.17, shade, cut, 0.11)
    lancet(f, x, 20.25, 21.13, 22.25, 0.66, 0.19, wall, cut, 0.08)
  }
  for (const x of [1.1, 9.36, 17.72, 25.96]) {
    box(x - 0.72, 0, 0, x + 0.72, 20.6, 0.36, wall)
    box(x - 0.85, 0, -0.03, x + 0.85, 2.62, 0.54, base)
    box(x - 0.81, 5.25, 0, x + 0.81, 5.81, 0.66, cut)
    for (const u of [x - 0.64, x + 0.64]) {
      box(u - 0.13, 5.8, 0.31, u + 0.13, 20.31, 0.65, cut)
      pin(f, u, 20.29, 0.49, 2.25)
    }
    box(x - 0.8, 19, 0, x + 0.8, 19.54, 0.74, cut)
    lancet(f, x, 15.31, 17.08, 17.93, 0.42, 0.379, shade, cut, 0.085)
    gable(f, x, 19.69, 21.88, 23.71, 0.98, 0.48)
    lancet(f, x, 20.24, 21.81, 22.8, 0.58, 0.51, dark, cut, 0.13)
  }
  gable(f, axis, 19.57, 22.4, 30.46, 3.56, 0.4)
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const x = axis + 1.17 * i, h = Math.abs(i) > 1 ? 22.14 : 23.12
    panel(f, x - 0.45, 20.12, x + 0.45, h, 0.43, glass, 9.375)
    box(x - 0.55, 20, 0.39, x + 0.55, 20.13, 0.54, cut)
    box(x - 0.53, h, 0.39, x + 0.53, h + 0.13, 0.58, cut)
  }
  for (const x of [axis - 0.46, axis + 0.46]) {
    lancet(f, x, 24.05, 25.53, 26.43, 0.43, 0.42, dark, cut, 0.12)
    for (let i = 0; i < 7; i++) panel(f, x - 0.35, 24.21 + i * 0.21, x + 0.35, 24.27 + i * 0.21, 0.48, shade)
  }
  ring(f, axis, 27.17, 0.43, 0.43, 0.09, shade)
  entrance(f)
}

// Local x along Lafayette Avenue; positive d runs toward the stepped rear wing.
function roofs({ face, box, length: w }) {
  const plane = (...points) => face(points.map(([x, d, y]) => [x, y, -d]), slate, 5)
  const p = (x, d) => [x, d, 20.9]
  const a = [6.72, 8.55, 33.1], b = [19.83, 8.55, 33.1]
  plane(p(0, 0), p(w, 0), b, a)
  plane(p(0, 0), a, p(0.05, 16.52))
  plane(p(w, 0), p(27.2, 16.96), b)
  plane(p(0.05, 16.52), a, b, p(27.2, 16.96))
  // The ridge drifts east with distance, not parallel to the south return.
  const ridge = d => [13.04 + 0.0177 * d, d, 33.19]
  const peak = ridge(54.3)
  for (const [x0, x1, x2] of [[6.52, 6.47, 10.2], [21.25, 21.57, 18.1]]) {
    const eave = (x, d) => [x, d, 33.19 - 1.74 * Math.abs(x - ridge(d)[0])]
    const front = eave(x0, 8.55), back = eave(x1, 54.3), corner = [x2, 60.8, 19.75]
    plane(front, back, peak, ridge(8.55))
    plane(back, corner, peak)
    face([[x0, 18.8, -8.55], [x0, front[2], -8.55], [x1, back[2], -54.3], [x1, 18.8, -54.3]], wall)
  }
  plane([10.2, 60.8, 19.75], [18.1, 60.8, 19.75], peak)
  box(11.12, 27.9, -10.93, 15.22, 34.46, -6.17, slate, 5)
  box(6.5, -0.8, -59, 21.45, 19.04, -50, wall)
  box(9.6, 13.4, -61.1, 18.5, 19.73, -57.6, wall)
  box(6.7, -0.9, -65.02, 12.1, 15.98, -57.6, wall)
  box(12.1, -0.9, -64.98, 21.36, 19.47, -58.8, wall)
  box(21.36, -0.9, -64.93, 28.42, 17.7, -51.24, wall)
  const end = [24.22, 54.9, 23.97]
  plane([21.36, 51.24, 17.7], [28.42, 51.24, 17.7], end)
  for (const x of [21.36, 28.42]) {
    plane([x, 51.24, 17.7], [x, 64.93, 17.7], [24.22, 64.93, 23.97], end)
  }
  face([[21.36, 17.7, -64.93], [28.42, 17.7, -64.93], [24.22, 23.97, -64.93]], wall)
}

export function draw(batch, { ring }) {
  const frame = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = frame(0)
  // Rear annex, including its small western projection.
  f.box(0.12, -1, -65.02, 7.2, 12.43, -51.84, base)
  f.box(-1.57, -1, -58.47, 0.4, 12.43, -55.35, base)
  for (const i of [0, 1, 2, 3, 13, 14, 15]) {
    const g = frame(i), w = g.length
    const nave = i === 3 || i === 13
    panel(g, 0, -1.32, w, 2.52, 0, base)
    panel(g, 0, 2.52, w, nave ? 19.1 : 20.91, 0, wall)
    if (i !== 0) for (const y of [2.52, 5.51, 18.92]) g.box(0, y, 0, w, y + 0.18, 0.21, cut)
  }
  // Only the near end of the west wall can be read.
  const west = frame(15)
  for (const x of [10.6, 13.3, 15.9]) {
    west.box(x - 0.36, 0, 0.03, x + 0.36, 19.3, 0.52, wall)
    west.box(x - 0.48, 5.6, 0, x + 0.48, 6.1, 0.71, cut)
    pin(west, x, 19.28, 0.35, 2.47)
    lancet(west, x - 1.31, 6.1, 16.53, 18.37, 0.76, 0.07, glass, cut, 0.19)
  }
  roofs(f)
  front(f)
}
