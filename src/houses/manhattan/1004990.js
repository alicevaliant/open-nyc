import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'
import { rakeBands } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'

const stone = 0xcebeaf, trim = 0xe3d6c8, shade = 0x968278, dark = 0x584942
const iron = 0x302c35, dial = 0xfff8e6, glass = 0x45424b
const grade = -0.68

function clock(f, x) {
  const y = 34
  const pt = (angle, radius, z, dx = 0) => [
    x + radius * Math.sin(angle) + dx * Math.cos(angle),
    y + radius * Math.cos(angle) - dx * Math.sin(angle), z,
  ]
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24
    f.face([pt(a, 1.45, 0.12), pt(b, 1.45, 0.12), [x, y, 0.12]], dial)
    for (const [r, z, R, Z, color] of [
      [1.45, 0.12, 1.53, 0.21, iron], [1.53, 0.21, 1.68, 0.23, shade],
      [1.68, 0.23, 1.76, 0.24, trim], [1.76, 0.24, 1.82, 0, shade],
    ]) f.face([pt(a, r, z), pt(b, r, z), pt(b, R, Z), pt(a, R, Z)], color)
    if (!(i % 4)) {
      f.face([pt(a, 1, 0.196, -0.09), pt(a, 1, 0.196, 0.09), pt(a, 1.35, 0.196, 0.10), pt(a, 1.35, 0.196, -0.10)], iron)
    }
  }
  // Fixed hands, not a live timepiece. Simplify the numerals to strokes.
  for (const [a, r, z] of [[4.42, 1.21, 0.236], [0.88, 0.88, 0.256]]) {
    f.face([pt(a, -0.21, z, -0.08), pt(a, -0.21, z, 0.12), pt(a, r, z, 0.073), pt(a, r, z, -0.073)], iron)
  }
}

function piercedRoundel(f, x, y, r, segments, z, lip, color, cross) {
  roundel(f, { x, y, segments }, ({ disc, band }) => {
    disc(r, z, color)
    band(r, z, r + 0.08, lip, trim)
  })
  if (cross) {
    panel(f, x - cross, y - r, x + cross, y + r, lip - 0.03, trim)
    panel(f, x - r, y - cross, x + r, y + cross, lip - 0.02, trim)
  }
}

function pairedLight(f, x) {
  const sill = 23.9, spring = 29
  panel(f, x - 1.49, sill, x + 1.49, spring, 0.036, shade)
  archHead(f, { x, radius: 1.49, spring, segments: 18 }, ({ fan, band }) => {
    fan(0.036, stone)
    band(-0.19, 0.052, 0, 0.13, dark)
    band(0, 0.13, 0.13, 0.26, shade)
    band(0.13, 0.26, 0.21, 0.31, trim)
    band(0.21, 0.31, 0.39, 0.14, stone)
    band(0.39, 0.14, 0.48, 0.21, trim)
    band(0.48, 0.21, 0.51, 0, shade)
  })
  // Small dark piercings above the two heads. Simplify the central group
  // to a single recessed roundel divided by a stone cross.
  piercedRoundel(f, x, 29.77, 0.36, 12, 0.067, 0.17, iron, 0.052)
  for (const sign of [-1, 1]) {
    piercedRoundel(f, x + sign * 0.79, 29.51, 0.145, 8, 0.067, 0.17, iron)
    const c = x + sign * 0.71
    panel(f, c - 0.59, sill, c + 0.59, 28.55, 0.065, glass, 9.375)
    archHead(f, { x: c, radius: 0.59, spring: 28.55, segments: 10 }, ({ fan, band }) => {
      fan(0.065, glass, 9.375)
      band(0, 0.065, 0.06, 0.21, dark)
      band(0.06, 0.21, 0.12, 0.23, trim)
    })
    for (const h of [25.1, 27, 28.37]) panel(f, c - 0.59, h, c + 0.59, h + 0.055, 0.095, iron)
  }
  for (const dx of [-1.66, -1.38, 0, 1.38, 1.66]) {
    const c = x + dx
    const r = dx === 0 ? 0.136 : 0.105
    turned(f, c, 0.185, {
      profile: [[sill, r + 0.04], [24.09, r], [28.19, r], [28.39, r + 0.04]],
      color: trim, segments: 8,
    })
    f.box(c - 0.16, 28.39, 0, c + 0.16, 28.55, 0.37, shade)
    if (dx) f.box(c - 0.12, 28.55, 0, c + 0.12, spring, 0.25, stone)
  }
  f.box(x - 1.99, 23.58, 0, x + 1.99, sill, 0.43, trim)
}

function portalHead(f, x) {
  // Only the upper arch is legible through the branches. End at a plain apron.
  const spring = 16.5, radius = 2.28
  // The adjoining map wall is just behind this face. Step the archivolts
  // out from the shadow plane and carry each fold down to the apron.
  const folds = [
    [-0.96, 0.068, -0.96, 0.18, dark], [-0.96, 0.18, -0.73, 0.21, shade],
    [-0.73, 0.21, -0.7, 0.33, dark], [-0.7, 0.33, -0.47, 0.36, shade],
    [-0.47, 0.36, -0.44, 0.48, dark], [-0.44, 0.48, -0.21, 0.51, shade],
    [-0.21, 0.51, -0.18, 0.63, dark], [-0.18, 0.63, 0.04, 0.66, shade],
    [0.04, 0.66, 0.16, 0.77, trim], [0.16, 0.77, 0.39, 0.56, stone],
    [0.39, 0.56, 0.55, 0.68, trim], [0.55, 0.68, 0.73, 0.53, stone],
    [0.73, 0.53, 0.84, 0.74, trim], [0.84, 0.74, 0.93, 0, shade],
  ]
  panel(f, x - radius, 12, x + radius, spring, 0.068, iron)
  archHead(f, { x, radius, rise: 2.87, spring, segments: 24 }, ({ fan, band }) => {
    fan(0.068, iron)
    for (const fold of folds) band(...fold)
  })
  for (const sign of [-1, 1]) {
    for (const [a, z, b, depth, color] of folds) {
      const u = x + sign * (radius + a), v = x + sign * (radius + b)
      f.face([[u, 12, z], [v, 12, depth], [v, spring, depth], [u, spring, z]], color)
    }
    const c = x + sign * 2.57
    f.box(c - 0.45, spring - 0.24, 0, c + 0.45, spring, 0.85, trim)
    piercedRoundel(f, c, 20.45, 0.43, 20, 0.1, 0.24, dark, 0.07)
  }
  f.box(x - 3.22, 11.7, 0, x + 3.22, 12, 0.81, trim)
}

function peakedPanel(f, c) {
  const l = c - 0.79, r = c + 0.79
  const eave = 25.25, ridge = 26.37, face = 0.31, lip = 0.5
  f.box(l, 22.9, 0, r, 38.9, 0.15, stone)
  // Recess between raised stiles, with the coping returned to the pier.
  panel(f, l, 22.9, r, 23.48, face, stone)
  panel(f, l, 23.48, l + 0.24, eave, face, stone)
  panel(f, r - 0.24, 23.48, r, eave, face, stone)
  panel(f, l + 0.24, 24.86, r - 0.24, eave, face, stone)
  rectReveal(f, l + 0.24, 23.48, r - 0.24, 24.86, { from: 0.15, to: face, color: shade })
  f.face([[l, eave, face], [r, eave, face], [c, ridge, face]], stone)
  for (const side of [l, r]) {
    f.face([[side, 22.9, 0.15], [side, 22.9, face], [side, eave, face], [side, eave, 0.15]], shade)
    rakeBands(f, [side, eave], [c, ridge], [[0, 0.28, lip, trim]], { back: 0.15 })
    f.face([[side, eave, face], [side, eave, lip], [c, ridge, lip], [c, ridge, face]], shade)
    f.face([[side, eave, 0.15], [side, eave, lip], [side, eave + 0.28, lip], [side, eave + 0.28, 0.15]], stone)
  }
  f.box(l, 23.14, face, r, 23.48, 0.49, trim)
}

function elevation(f, front) {
  const x = f.length / 2
  if (front) portalHead(f, x)
  pairedLight(f, x)
  clock(f, x)
  for (const c of [0.79, f.length - 0.79]) peakedPanel(f, c)
  panel(f, 1.57, 38.07, 2*x - 1.57, 38.68, 0.07, dark)
  for (let i = -3; i <= 3; i++) {
    const c = x + i * 0.86
    f.box(c - 0.13, 38.13, 0, c + 0.13, 38.65, 0.29, trim)
    panel(f, c - 0.35, 39.35, c + 0.35, 41.12, 0.026, shade)
    archHead(f, { x: c, radius: 0.35, spring: 41.12, segments: 7 }, ({ fan, band }) => {
      fan(0.026, shade)
      band(0, 0.026, 0.08, 0.18, trim)
    })
  }
}

// Match the bases of the retained corner caps and octagon at map y = 48.
const shoulders = [
  [[3624,-2327],[3626,-2327],[3625,-2324],[3623,-2325]],
  [[3609,-2335],[3612,-2334],[3611,-2332],[3609,-2332]],
  [[3617,-2348],[3619,-2347],[3619,-2345],[3616,-2346]],
  [[3631,-2340],[3633,-2340],[3633,-2337],[3630,-2338]],
  [[3617,-2343],[3624,-2344],[3628,-2340],[3629,-2333],[3625,-2328],[3619,-2328],[3614,-2332],[3613,-2338]],
]

export function draw(batch, { ring }) {
  for (let i = 0; i < 4; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % 4], grade), w = f.length
    panel(f, 0, -1.32, w, 42.62, 0, stone)
    if (i === 0) f.face([[0,42.62,0],[w,42.62,0],[w,42.62,-w],[0,42.62,-w]], shade, 5)
    if (i === 0 || i === 3) elevation(f, i === 0)
    for (const y of [22.9, 39.23, 42.62]) {
      corniceBands(f, 0, w, y - 0.64, [
        [y - 0.5, 0, 0.21, shade], [y - 0.18, 0, 0.32, stone], [y, 0, 0.43, trim],
      ])
    }
  }
  for (const rim of shoulders) {
    rim.forEach((a, i) => {
      const f = rowFrame(batch, rim[(i + 1) % rim.length], a, grade), w = f.length
      panel(f, 0, 42.62, w, 48 - grade, 0, stone)
      if (rim.length === 8) {
        panel(f, w * 0.24, 43.4, w * 0.76, 48 - grade, 0.03, iron)
        for (let j = 0; j < 14; j++) {
          const y = 43.47 + j * 0.37
          panel(f, w * 0.24, y, w * 0.76, y + 0.12, 0.09, shade)
        }
      }
    })
  }
}
