import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { curtainGrid } from '../../kit/curtain.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd3c6af, edge = 0xeee2c8, shade = 0x786e61
const glass = 0x292d31, bronze = 0x483933, rail = 0x4a4942
const aqua = 0x8eb3ac, metal = 0x3d4b4b

// Looking across Amsterdam. Positive local x runs toward West 116th.
export function draw(batch, spec) {
  const [a, b] = spec.ring
  const { face, box, length: w } = rowFrame(batch, a, b, -0.68)
  const u = (b[0] - a[0]) * TILE / (4096 * w), v = (b[1] - a[1]) * TILE / (4096 * w)
  const outline = spec.ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const at = ([x, z], h) => [x, h, z]
  const roof = earcut(outline.flat())
  for (let i = 0; i < roof.length; i += 3) {
    face(roof.slice(i, i + 3).map((k) => at(outline[k], 5.77)), 0x938d80)
  }
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    face([at(p, -1.4), at(q, -1.4), at(q, 5.77), at(p, 5.77)], 0x71635a)
  })

  // Upper slab, offset from the street and from the end of the low wing.
  box(1.55, 5.72, -43.18, 58.25, 33, -12.25, glass)
  for (const z of [-43.2, -13.49]) box(1.54, 33, z, 58.27, 33.35, z + 1.25, shade)
  for (const x of [1.54, 57.16]) box(x, 33, -41.95, x + 1.11, 33.35, -13.49, shade)
  for (let i = 0; i <= 45; i++) {
    const x = 1.55 + 1.26 * i
    box(x - 0.094, 5.74, -12.3, x + 0.094, 33.4, -11.58, stone)
    box(x - 0.1, 5.74, -11.6, x + 0.1, 33.4, -11.54, edge)
  }
  // The blades on the return stand in front of pale rather than dark infill.
  box(58.24, 11, -43.1, 58.33, 33.1, -12.26, 0xa99c85)
  for (let i = 0; i <= 24; i++) {
    const z = -12.25 - i * 1.26
    box(58.3, 11.02, z - 0.1, 58.91, 33.4, z + 0.1, stone)
  }
  // Simplified mechanical plant within the higher return clusters.
  box(8.7, 32.95, -35.5, 49.8, 34.96, -20.3, 0x716e65)
  for (const [l, r] of [[9, 17], [18, 33], [37, 49.5]]) {
    box(l, 34.88, -35.15, r, 38.4, -20.6, 0x898782)
  }

  // The projection over 116th has a sloping cheek, deep soffit and narrow rails.
  const bay = (z) => [[58.8, 21.45, z], [61.76, 21.45, z], [62.15, 26.35, z], [58.8, 26.35, z]]
  const p = bay(-20.2), q = bay(-35.45)
  for (const end of [p, q]) face(end, stone)
  face([p[0], p[1], q[1], q[0]], shade)
  face([p[3], p[2], q[2], q[3]], stone)
  box(58.74, 21.47, -35.44, 61.75, 22.55, -20.21, stone)
  box(58.74, 25.53, -35.44, 62.05, 26.33, -20.21, edge)
  box(58.92, 22.54, -35.43, 61.48, 25.55, -20.22, glass, 9.375)
  box(61.43, 23.81, -35.43, 61.56, 23.92, -20.22, aqua)
  for (let i = 0; i <= 6; i++) {
    const z = -20.24 - 2.526 * i
    box(61.46, 22.52, z - 0.05, 61.6, 25.56, z + 0.05, metal)
    box(61.94, 26.34, z - 0.04, 62.02, 27.22, z + 0.04, rail)
  }
  for (const h of [26.64, 26.9, 27.16]) box(61.93, h, -35.45, 62.04, h + 0.05, -20.2, rail)

  // Amsterdam terrace: shadow under the fascia and a thin open guard above.
  box(0.1, 4.16, -0.04, 37.48, 5.5, 0.06, glass, 9.375)
  box(0.08, 5.37, -0.1, 37.52, 5.86, 0.19, stone)
  for (let x = 0.2; x < 37.5; x += 1.86) box(x, 5.83, 0, x + 0.08, 6.67, 0.09, rail)
  for (const y of [6.21, 6.58]) box(0.16, y, 0, 37.52, y + 0.08, 0.1, rail)

  // A dark ribbon of glazing sits under the Amsterdam terrace rail.
  // The taller stone parapet at its end steps up to the louvered wing.
  const granite = 0xa18c7f, joint = 0x907b6f
  box(37.5, -0.4, -0.04, 47.6, 3.52, 0.21, 0xb1a392)
  box(37.5, -0.4, -0.03, 39.5, 4.59, 0.3, stone)
  curtainGrid({ face, box }, {
    bays: [39.5, 41.5, 43.5, 45.5, 47.6], levels: [4.56], bottom: 3.51, z: 0.11,
    glass: () => 0x303737, mullion: { half: 0.06, back: -0.12, front: 0.09, color: metal },
  })
  box(37.5, 4.55, -0.04, 47.6, 5.86, 0.31, 0xb6a898)
  box(37.5, 5.83, -0.04, 47.6, 5.97, 0.4, stone)
  bars({ box }, { x: 38.1, count: 5, pitch: 2.1 }, [[0.05, 5.95, 6.55, 0.12, 0.22, rail]])
  box(37.5, 6.52, 0.1, 47.6, 6.61, 0.24, edge)
  box(47.6, -0.4, -0.08, 53.85, 6.87, 0.27, granite)
  for (let i = 1; i < 8; i++) {
    const y = i * 0.85
    box(47.6, y, 0.25, 53.85, y + 0.05, 0.31, joint)
  }

  // Fins are visible below the shelf at the foot of the sculpture.
  // Keep its measured top, recess the wall and return the fascia around the tip.
  box(37.6, 10.22, -12.26, 47.6, 10.92, -4.55, 0x887b6f)
  box(37.6, 10.17, -4.55, 47.6, 10.92, -3.88, 0x524b41)
  box(37.58, 10.16, -12.24, 37.73, 10.91, -3.9, 0x5e554a)
  box(45.65, 5.72, -12.26, 47.6, 10.25, -9.9, shade)

  // Podium and a glass drum behind the parapet.
  box(52.2, 5.72, -57.4, 63.4, 11.06, -42, 0x8d8176)
  box(45.4, 5.72, -59.4, 52.1, 15.85, -43.1, 0x77746b)
  box(53.9, 5.72, -48.9, w - 0.04, 11.2, -0.04, 0x8f8580)
  const arc = (i, h) => {
    const t = i * Math.PI / 24
    return [59 + 6.6 * Math.cos(t), h, -5.97 + 4.65 * Math.sin(t)]
  }
  for (let i = 0; i < 48; i++) {
    const a = arc(i, 11.2), b = arc(i + 1, 11.2), c = arc(i + 1, 13.56), d = arc(i, 13.56)
    face([a, b, c, d], 0x82949a, 9.375)
    face([d, c, [59, 13.56, -5.97]], 0xbac4c3)
    box(a[0] - 0.035, 11.19, a[2] - 0.035, a[0] + 0.035, 13.62, a[2] + 0.035, 0xb4b7b6)
  }

  // The horizontal blades continue unbroken around the corner. Each plane
  // has its own grid of glazing joints behind the projecting dark shelves.
  function screen(left, right, along) {
    const slab = (l, y, z, r, h, d, color, kind) => along
      ? box(w + z, y, -r, w + d, h, -l, color, kind)
      : box(l, y, z, r, h, d, color, kind)
    slab(left, -0.4, -0.15, right, 0.42, 0.09, bronze)
    slab(left, 0.41, -0.1, right, 3.52, 0.12, granite)
    for (const y of [1.17, 1.95, 2.73]) slab(left, y, 0.11, right, y + 0.045, 0.16, joint)
    slab(left, 3.5, -0.04, right, 10.98, 0.13, aqua, 9.375)
    for (let x = right - 2.65; x > left; x -= 2.65) {
      slab(x - 0.03, 0.43, 0.11, x + 0.03, 3.5, 0.166, joint)
      slab(x - 0.03, 3.52, 0.12, x + 0.03, 10.98, 0.18, 0x657576)
    }
    for (let i = 0; i < 10; i++) {
      const h = 4.52 + 0.708 * i
      slab(left, h, 0.11, right + (along ? 0 : 0.46), h + 0.115, 0.46, metal)
    }
    slab(left, 11.01, -0.3, right, 11.9, 0.44, 0xbab6af)
    for (let x = left + 0.1; x < right; x += 0.63) slab(x, 11.89, 0, x + 0.04, 12.84, 0.06, rail)
    slab(left, 12.8, 0, right, 12.85, 0.07, rail)
  }
  screen(53.85, w, false)
  screen(-0.1, 48.9, true)
  for (const x of [56.45, 61.75]) box(x, 4.5, 0.1, x + 0.22, 11, 0.53, 0xc7bfb1)
  // Dark end panel below the last Amsterdam light; pale outriggers repeat down 116th.
  box(w - 2.65, 0.4, 0.11, w, 3.51, 0.23, 0x69534a)
  box(w - 2.76, 0.39, 0.1, w - 2.63, 3.52, 0.25, stone)
  for (let i = 0; i < 6; i++) {
    const d = 6.55 + 7.1 * i
    box(w + 0.1, 4.45, -d - 0.1, w + 0.57, 11.13, -d + 0.1, 0xb4b1a7)
  }
}
