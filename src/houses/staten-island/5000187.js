import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { lancetHalf } from '../../kit/lancet.js'
import { panel } from '../../kit/panel.js'
import { sweptRail } from '../../kit/profiles.js'
import { sashFrame } from '../../kit/sash.js'

const brick = 0x814e41, plinth = 0x817f78, trim = 0xe6dece, cream = 0xf7f3e9
const slate = 0x615e5e, lip = 0x928879, glass = 0x344f5d, shadow = 0x463f3d

// Gabled blocks, with the local ridge running from back to front.
function gable({ face, box }, x, half, back, front, base, eave, peak, color) {
  box(x - half, base, back, x + half, eave, front, color)
  for (const z of [front, back]) {
    face([[x - half, eave, z], [x + half, eave, z], [x, peak, z]], color)
  }
  for (const d of [-half, half]) {
    face([[x, peak, front], [x, peak, back], [x + d, eave, back], [x + d, eave, front]], slate)
  }
}

function lancet(f, x) {
  const { face, box } = f
  gable(f, x, 1.15, -2.47, 0.09, 6.54, 7.4, 8.85, trim)
  for (const s of [-1, 1]) {
    const edge = x + s * 1.21
    face([[edge, 7.25, 0.25], [x, 8.73, 0.25], [x, 8.99, 0.25], [edge, 7.51, 0.25]], cream)
    face([[edge, 7.51, 0.25], [x, 8.99, 0.25], [x, 8.99, -2.48], [edge, 7.51, -2.48]], slate)
    face([[edge, 7.25, 0.25], [edge, 7.51, 0.25], [edge, 7.51, -0.87], [edge, 7.25, -0.87]], lip)
  }
  box(x - 1.14, 5.58, -0.01, x + 1.14, 7.42, 0.1, trim)
  // Retain the fitted light. Return the white molding to the glazing
  // instead of laying the glass over the front of the frame.
  panel(f, x - 0.67, 2.87, x + 0.67, 6.47, 0.11, glass, 9.375)
  for (const side of [-1, 1]) {
    const jamb = x + side * 0.67
    const edge = x + side * 0.78
    face([[jamb, 2.87, 0.11], [jamb, 6.47, 0.11], [jamb, 6.47, 0.21], [jamb, 2.87, 0.21]], lip)
    panel(f, jamb, 2.87, edge, 6.47, 0.21, cream)
    face([[edge, 2.87, 0], [edge, 6.47, 0], [edge, 6.47, 0.21], [edge, 2.87, 0.21]], lip)
    lancetHalf(f, { x, spring: 6.47, side, radius: 0.67, rise: 1.17, segments: 8 }, ({ fan, band }) => {
      fan(0.11, glass, 9.375)
      band(0, 0.11, 0, 0.21, lip)
      band(0, 0.21, 0.11, 0.21, cream)
      band(0.11, 0.21, 0.11, 0.09, lip)
    })
  }
  box(x - 0.033, 2.87, 0.095, x + 0.033, 7.63, 0.16, trim)
  sashFrame(f, x - 0.67, 2.87, x + 0.67, 6.47, {
    rails: [0.06, 0.095, 0.15, trim], at: [4.03, 5.22, 6.44],
  })
  box(x - 0.8, 2.78, 0, x + 0.8, 2.87, 0.23, trim)
}

// A single pale pipe bends back under the gutter, clearing the water table.
function downpipe(f, x) {
  f.box(x - 0.05, 0.02, 0.13, x + 0.05, 6.06, 0.23, trim)
  f.box(x - 0.05, 6.18, 0.35, x + 0.05, 6.48, 0.45, trim)
  sweptRail(f, x, {
    path: [[0.17, 6], [0.4, 6.24]],
    section: [[-0.05, -0.06, lip], [0.05, -0.06, trim], [0.05, 0.06, cream], [-0.05, 0.06, trim]],
  })
}

function naveEave(f, l, r) {
  const x = (l + r) / 2
  f.box(l, 5.58, -0.01, r, 6.48, 0.1, trim)
  bars(f, { x: x - 0.34, count: 2, pitch: 0.68 }, [
    [0.08, 6.06, 6.19, 0.09, 0.22, lip],
    [0.1, 6.19, 6.32, 0.09, 0.31, trim],
  ])
  corniceBands(f, l, r, 6.32, [[6.48, 0, 0.35, trim], [6.57, 0, 0.47, lip], [6.63, 0, 0.5, cream]])
  f.face([[l, 6.63, 0.48], [r, 6.63, 0.48], [r, 6.82, 0], [l, 6.82, 0]], slate)
  for (const s of [l, r]) f.face([[s, 6.63, 0.48], [s, 6.82, 0], [s, 6.63, 0]], trim)
  downpipe(f, x)
}

// Square lower stage, octagonal lantern and spire. The lower tower is a
// separate map extrusion, whose roof is 16.38 m above the sidewalk.
function belfry({ face, box }) {
  const cx = -1.55, cz = -13
  box(cx - 2.72, 16.32, cz - 2.72, cx + 2.72, 17.8, cz + 2.72, brick)
  function stage(n, apothem, base, top, bays) {
    const half = apothem * Math.tan(Math.PI / n)
    for (let i = 0; i < n; i++) {
      const a = 2 * Math.PI * i / n, u = Math.cos(a), v = Math.sin(a)
      const at = (x, y, z) => [cx + u * x - v * z, y, cz + u * z + v * x]
      const strip = (l, r, y, h, z, color) => face([at(l, y, z), at(r, y, z), at(r, h, z), at(l, h, z)], color)
      strip(-half, half, base, top, apothem, trim)
      face([at(0, top, 0), at(half, top, apothem), at(-half, top, apothem)], cream)
      for (const [y, width, h, color] of [[base, 0.31, 0.14, lip], [base + 0.14, 0.36, 0.15, cream], [top - 0.32, 0.12, 0.16, lip], [top - 0.16, 0.21, 0.16, cream]]) {
        const w = half * (1 + width / apothem)
        strip(-w, w, y, y + h, apothem + width, color)
        for (const t of [y, y + h]) face([at(-w, t, apothem + width), at(w, t, apothem + width), at(half, t, apothem), at(-half, t, apothem)], color)
      }
      for (let j = 0; j < bays; j++) {
        const x = half * (2 * j + 1 - bays) / bays, r = bays === 3 ? 0.52 : 0.47
        const spring = top - 1.19, bottom = base + 0.59
        strip(x - r - 0.12, x + r + 0.12, bottom - 0.12, spring, apothem + 0.04, cream)
        strip(x - r, x + r, bottom, spring, apothem + 0.06, shadow)
        const arc = (t, d) => at(x + d * Math.cos(t * Math.PI / 10), spring + d * Math.sin(t * Math.PI / 10), apothem + 0.06)
        for (let k = 0; k < 10; k++) {
          face([arc(k, 0), arc(k, r), arc(k + 1, r)], shadow)
          face([arc(k, r), arc(k + 1, r), arc(k + 1, r + 0.12), arc(k, r + 0.12)], cream)
        }
        for (let h = bottom + 0.09; h < spring; h += 0.15) strip(x - r, x + r, h, h + 0.055, apothem + 0.08, lip)
        for (const h of [spring, (bottom + spring) / 2]) strip(x - r, x + r, h, h + 0.06, apothem + 0.1, trim)
      }
      if (n === 8) face([at(-half, top, apothem), at(half, top, apothem), at(0, 35.8, 0)], cream, 0, 0.86 + 0.13 * u)
    }
  }
  stage(4, 2.42, 17.52, 22.28, 3)
  stage(8, 1.86, 22.28, 25.97, 1)
  box(cx - 0.08, 35.24, cz - 0.08, cx + 0.08, 37.82, cz + 0.08, cream)
  box(cx - 0.08, 37.04, cz - 0.64, cx + 0.08, 37.17, cz + 0.64, cream)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length } = f
  // Turn around the existing east base instead of re-extruding it.
  const outline = [...ring.slice(0, 11), [-13847, 17733], [-13849, 17721], ...ring.slice(13)]
  outline.forEach((a, i) => {
    const edge = rowFrame(batch, a, outline[(i + 1) % outline.length], -0.68)
    edge.face([[0, -1.36, 0], [edge.length, -1.36, 0], [edge.length, 2.55, 0], [0, 2.55, 0]], plinth)
  })
  const ids = outline.map(([x, z]) => batch.vertex(x * TILE / 4096, 1.87, z * TILE / 4096, slate, 1, 0))
  batch.indices.push(...earcut(outline.flat()).map(i => ids[i]))
  // Long ridge and shallow southern extension.
  const profile = [[0, 2.55], [0, 6.82], [-8.4, 15.09], [-16.8, 6.81], [-20.46, 2.55]]
  for (let i = 1; i < profile.length; i++) {
    const [z, y] = profile[i - 1], [t, h] = profile[i]
    face([[0, y, z], [34.6, y, z], [34.6, h, t], [0, h, t]], i === 1 ? brick : slate)
    if (i > 1) face([[0, 2.55, 0], [0, y, z], [0, h, t]], brick)
  }
  box(-1.78, 2.5, -9.5, 0.05, 6.76, -4.14, brick)
  gable(f, 23.4, 4.59, -6, 5.46, 2.5, 6.55, 11.21, brick)
  gable(f, 34.64, 7.44, -20.47, 4.06, 2.5, 6.88, 14.34, brick)
  box(32.16, 2.48, -27.27, 42.08, 3.28, -20.46, brick)
  box(0, 2.35, -0.05, length, 2.67, 0.12, trim)
  for (let y = 0.42; y < 2.35; y += 0.4) box(0, y, -0.01, length, y + 0.026, 0.02, lip)
  for (const x of [5.95, 9.52, 13.09, 16.66]) lancet(f, x)
  for (const [l, r] of [[7.09, 8.38], [10.66, 11.95], [14.23, 15.52]]) naveEave(f, l, r)
  for (const [l, r, pipe] of [[0, 4.81, 4.56], [17.8, length, 18.05]]) {
    box(l, 5.58, -0.01, r, 6.48, 0.1, trim)
    box(pipe - 0.05, 0.02, 0.13, pipe + 0.05, 6.48, 0.23, trim)
    box(l, 6.48, -0.1, r, 6.68, 0.27, trim)
    box(l, 6.68, -0.1, r, 6.85, 0.39, lip)
    for (let x = l + 0.07; x < r - 0.12; x += 0.29) box(x, 6.35, -0.05, x + 0.12, 6.5, 0.16, cream)
  }
  belfry(f)
}
