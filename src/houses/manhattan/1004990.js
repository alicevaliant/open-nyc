import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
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

function pairedLight(f, x) {
  const sill = 23.9, spring = 29
  panel(f, x - 1.49, sill, x + 1.49, spring, 0.036, shade)
  archHead(f, { x, radius: 1.49, spring, segments: 18 }, ({ fan, band }) => {
    fan(0.036, shade)
    band(0, 0.036, 0.13, 0.26, dark)
    band(0.13, 0.26, 0.21, 0.31, trim)
    band(0.21, 0.31, 0.39, 0.14, stone)
    band(0.39, 0.14, 0.48, 0.21, trim)
    band(0.48, 0.21, 0.51, 0, shade)
  })
  for (const sign of [-1, 1]) {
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
    f.box(c - 0.1, sill, 0, c + 0.1, 28.98, 0.27, trim)
    f.box(c - 0.15, 28.45, 0, c + 0.15, 28.67, 0.34, shade)
    f.box(c - 0.14, sill, 0, c + 0.14, sill + 0.17, 0.35, stone)
  }
  f.box(x - 1.99, 23.58, 0, x + 1.99, sill, 0.43, trim)
}

function portalHead(f, x) {
  // Only the upper arch is legible through the branches. End at a plain apron.
  const spring = 16.5
  panel(f, x - 2.28, 12, x + 2.28, spring, 0.068, iron)
  archHead(f, { x, radius: 2.28, rise: 2.87, spring, segments: 24 }, ({ fan, band }) => {
    fan(0.068, dark)
    band(-0.7, 0.13, -0.52, 0.23, shade)
    band(-0.46, 0.23, -0.29, 0.31, stone)
    band(-0.25, 0.31, 0.03, 0.35, shade)
    band(0.03, 0.35, 0.39, 0.36, dark)
    band(0.39, 0.36, 0.55, 0.37, trim)
    band(0.55, 0.37, 0.73, 0.28, stone)
    band(0.73, 0.28, 0.84, 0.46, trim)
    band(0.84, 0.46, 0.93, 0, shade)
  })
  for (const c of [x - 2.57, x + 2.57]) {
    for (let i = 0; i < 20; i++) {
      const p = (j, r, z) => [c + r * Math.cos(j * Math.PI / 10), 20.45 + r * Math.sin(j * Math.PI / 10), z]
      f.face([p(i, 0.43, 0.1), p(i+1, 0.43, 0.1), [c, 20.45, 0.1]], dark)
      f.face([p(i, 0.43, 0.1), p(i+1, 0.43, 0.1), p(i+1, 0.52, 0.24), p(i, 0.52, 0.24)], trim)
    }
    panel(f, c - 0.07, 20.02, c + 0.07, 20.88, 0.18, trim)
    panel(f, c - 0.43, 20.38, c + 0.43, 20.52, 0.19, trim)
    for (const dx of [0.98, 1.41]) {
      const t = c - Math.sign(c - x) * dx
      f.box(t - 0.085, 12, 0.02, t + 0.085, spring, 0.21, shade)
    }
    f.box(c - 0.29, 12, 0, c + 0.29, spring, 0.33, stone)
    f.box(c - 0.39, spring - 0.24, 0, c + 0.39, spring, 0.43, trim)
  }
  f.box(x - 3.2, 11.7, 0, x + 3.2, 12, 0.41, trim)
}

function elevation(f, front) {
  const x = f.length / 2
  if (front) portalHead(f, x)
  pairedLight(f, x)
  clock(f, x)
  for (const c of [0.79, f.length - 0.79]) {
    f.box(c - 0.79, 25, 0, c + 0.79, 38.9, 0.15, stone)
    for (const s of [-1, 1]) {
      f.face([[c, 27.84, 0.28], [c + s, 26.7, 0.28], [c + s, 26.42, 0.28], [c, 27.56, 0.28]], trim)
    }
  }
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
