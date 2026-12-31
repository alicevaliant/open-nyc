import earcut from 'earcut'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { dividedLight } from '../../kit/windows.js'
import { rowFrame } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'

// 164th Street, Jamaica. Metres along the inset central run. Only the lower
// entry is recorded in the close-up; use the scan for the projecting gable.
const brick = 0x944d3a, stone = 0xe8e4d9, edge = 0xf6f0df, shade = 0xb9b4ac
const slate = 0x685f56, bronze = 0x342e29, lite = 0x334044, muntin = 0xe3d6b9
const axis = 22.54

function shell(batch, ring, { box, face }) {
  const plan = frontPlan(ring)
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(j => [plan[j][0], 13.17, plan[j][1]]), slate, 5)
  }
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const w = f.length
    f.face([[0,-0.57,0], [w,-0.57,0], [w,13.17,0], [0,13.17,0]], brick, 0, i === 0 ? 1 : 0.9)
    f.box(0, 13.15, -0.36, w, 14, 0, brick)
    f.box(-0.02, 14, -0.38, w + 0.02, 14.13, 0.038, shade)
    f.box(0, -0.55, -0.12, w, 1.42, 0.048, shade)
    f.box(0, 1.42, -0.12, w, 1.57, 0.09, stone)
    f.box(0, 12.22, -0.16, w, 12.36, 0.26, shade)
    f.box(0, 12.36, -0.16, w, 12.53, 0.34, stone)
  }
  // Distinct elevated clusters, not a uniform additional floor.
  for (const [l, r, near, far, h] of [
    [-0.9, 5, 13.6, 27, 16.61], [-0.6, 5, 8.6, 12, 15],
    [43, 50.4, 7, 12.5, 17.13], [46.7, 49, 26, 39.3, 17.07],
    [17.3, 21.3, 34, 37.6, 15.9], [35.4, 39, 28, 31, 15.41],
  ]) {
    box(l, 13.1, -far, r, h - 0.14, -near, 0x9a8172)
    box(l - 0.04, h - 0.14, -far - 0.04, r + 0.04, h, -near + 0.04, 0x82796e, 5)
  }
}

function portico({ box, face }) {
  const l = axis - 6.3, r = axis + 6.3
  box(l, -0.33, -0.02, r, 0.21, 2.99, 0x867e73)
  box(l + 0.48, 0.21, -0.04, r - 0.48, 12.14, 0.083, stone)
  for (const a of [l + 0.38, r - 1.42]) {
    box(a, 0.21, 0, a + 1.04, 11.18, 0.45, stone)
    box(a - 0.08, 0.21, 0, a + 1.12, 0.7, 0.51, shade)
    box(a - 0.12, 0.7, 0, a + 1.16, 0.83, 0.55, edge)
  }
  for (const [bottom, top] of [[5.19, 6.03], [6.84, 12.14]]) {
    box(axis - 4.995, bottom, 0.08, axis + 4.995, top, 0.25, stone)
  }
  for (const offset of [-5, -1.73, 1.73, 5]) {
    const x = axis + offset
    box(x - 0.68, 0.21, 1.25, x + 0.68, 0.48, 2.61, shade)
    box(x - 0.68, 0.48, 1.25, x + 0.68, 0.63, 2.61, stone)
    const profile = [[0.63,0.63], [0.71,0.67], [0.79,0.66], [0.85,0.58], [0.98,0.56],
      [1.02,0.63], [1.09,0.63], [1.14,0.55], [1.18,0.53], [4.2,0.51], [4.215,0.51],
      [10.66,0.45], [10.73,0.51], [10.89,0.51], [11.09,0.65]]
    const p = (i, j) => {
      const [h, radius] = profile[j], a = Math.PI * i / 8
      return [x + radius * Math.sin(a), h, 1.93 + radius * Math.cos(a)]
    }
    for (let j = 1; j < profile.length; j++) {
      for (let i = 0; i < 16; i++) {
        face([p(i,j-1), p(i+1,j-1), p(i+1,j), p(i,j)], j === 10 || j === 4 ? shade : stone,
          0, 0.93 + 0.1 * Math.cos(i * Math.PI / 8 + 1))
      }
    }
    box(x - 0.7, 11.09, 1.23, x + 0.7, 11.29, 2.63, edge)
  }
  box(l, 11.29, 0, r, 12.22, 2.68, stone)
  box(l - 0.12, 12.22, 0, r + 0.12, 12.55, 2.86, edge)
  face([[l,12.55,2.58], [r,12.55,2.58], [axis,15.1,2.58]], shade)
  for (const x of [l, r]) {
    face([[x,12.55,0], [axis,15.1,0], [axis,15.1,2.83], [x,12.55,2.83]], slate, 5)
    face([[x,12.55,2.83], [axis,15.1,2.83], [axis,14.88,2.83], [x,12.33,2.83]], edge)
  }
  face([[l,12.55,0], [r,12.55,0], [axis,15.1,0]], stone)
}

// Each key flares out over a lower pair of shoulders. The middle rib is
// visible in the three straight heads but not resolved on the arch.
function keystone({ face }, x, bottom, height, back, rib) {
  function wedge(half, top, start, z, color, rear = back) {
    const corners = [[x - half, bottom], [x + half, bottom],
      [x + half * 1.26, top], [x - half * 1.26, top]]
    face(corners.map(p => [...p, z]), color)
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4]
      const depth = i === 0 ? start : rear
      face([[...a, depth], [...b, depth], [...b, z], [...a, z]], color, 0, [0.5, 0.78, 1, 0.65][i])
    }
  }
  wedge(0.255, bottom + height * 0.8, back, back + 0.075, shade)
  wedge(0.194, bottom + height, back + 0.075, back + 0.155, stone)
  if (rib) wedge(0.032, bottom + height, back + 0.155, back + 0.19, edge, back + 0.155)
}

function entrance(f, x) {
  const { box } = f
  // The stone field returns to the glazing, rather than carrying a raised
  // glass panel. Keep all three shallow recesses in front of the map shell.
  const reveal = { from: 0.12, to: 0.25, color: shade, light: [1, 0.8, 0.54, 0.7] }
  sashFrame(f, x - 1.665, 0.21, x + 1.665, 5.19, { stiles: [0.675, 0.25, stone] })
  sashFrame(f, x - 0.99, 0.21, x + 0.99, 2.98, { stiles: [0.18, 0.09, 0.295, edge] })
  box(x - 0.99, 2.98, 0.09, x + 0.99, 3.1, 0.295, edge)
  panel(f, x - 0.81, 0.21, x + 0.81, 2.98, 0.12, bronze)
  panel(f, x - 0.76, 2.36, x + 0.76, 2.93, 0.14, lite, 9.375)
  for (const s of [-1, 1]) {
    const a = x + s * 0.395
    panel(f, a - 0.34, 0.48, a + 0.34, 2.26, 0.14, lite, 9.375)
    panel(f, a - 0.34, 1.21, a + 0.34, 1.28, 0.16, bronze)
    box(x + s * 0.059 - 0.014, 1.09, 0.115, x + s * 0.059 + 0.014, 1.52, 0.21, 0xd2b989)
    const j = x + s * 0.906
    box(j - 0.027, 0.21, 0.28, j + 0.027, 3.1, 0.32, stone)
  }
  box(x - 1.01, 3.1, 0.16, x + 1.01, 3.17, 0.34, stone)
  panel(f, x - 0.99, 3.17, x + 0.99, 3.49, 0.25, shade)
  box(x - 0.35, 3.21, 0.24, x + 0.35, 3.41, 0.29, stone)
  for (let j = -11; j <= 11; j++) {
    const a = x + j * 0.084
    panel(f, a - 0.027, 3.415, a + 0.027, 3.49, 0.31, edge)
  }
  trimBands(f, x - 0.99, x + 0.99, [
    [3.49, 3.54, 0.01, 0.09, 0.35, shade], [3.54, 3.6, 0.05, 0.09, 0.41, edge],
  ])
  rectReveal(f, x - 0.99, 3.6, x + 0.99, 5.19, reveal)
  panel(f, x - 0.99, 3.6, x + 0.99, 5.19, 0.12, muntin)
  dividedLight(f, x - 0.83, 3.74, x + 0.83, 5.04, 0.14, lite, {
    trim: edge, edges: false, bars: [
      { columns: 4, z: 0.17, half: 0.019 }, { rows: 3, z: 0.18, half: 0.017 },
    ],
  })
  keystone(f, x, 5.19, 0.63, 0.25, true)
  sashFrame(f, x - 1.665, 6.03, x + 1.665, 6.84, { stiles: [0.705, 0.25, stone] })
  rectReveal(f, x - 0.96, 6.03, x + 0.96, 6.84, { ...reveal, from: 0.16 })
  panel(f, x - 0.96, 6.03, x + 0.96, 6.84, 0.16, stone)
}

function arch(f, x) {
  const spring = 4.54, radius = 0.83, split = 3.26
  f.box(x - 0.94, 1.57, 0, x + 0.94, spring, 0.087, muntin)
  panel(f, x - radius, 1.63, x + radius, spring, 0.102, lite, 9.375)
  trimBands(f, x - radius, x + radius, [
    [1.51, 1.63, 0.15, 0.06, 0.2, stone], [split - 0.04, split + 0.04, 0, 0.09, 0.16, muntin],
  ])
  for (const [base, top, rows] of [[1.63, split, 4], [split, spring, 3]]) {
    for (let i = 1; i <= rows; i++) {
      if (i === rows && top === split) continue
      const y = base + i * (top - base) / rows
      panel(f, x - radius, y - 0.018, x + radius, y + 0.018, 0.14, edge)
    }
  }
  archHead(f, { x, spring, radius, segments: 18 }, ({ fan, band }) => {
    fan(0.102, lite, 9.375)
    band(0, 0.102, 0, 0.15, shade)
    band(0, 0.15, 0.045, 0.15, edge)
    band(0.045, 0.15, 0.11, 0.075, muntin)
    band(0.11, 0.075, 0.34, 0.051, 0x844434)
  })
  // The visible bars fork into crossing bows, not spokes. For each fork
  // intersect an equal-radius circle with the head at half the centre offset.
  for (const i of [-3, -1, 1, 3]) {
    const dx = i * radius / 5
    panel(f, x + dx - 0.018, 1.63, x + dx + 0.018, spring, 0.126, edge)
    for (const sign of [-1, 1]) {
      const center = dx + sign * radius
      const sweep = Math.acos(sign * center / (2 * radius))
      let a = [x + dx, spring]
      for (let k = 1; k <= 6; k++) {
        const angle = sweep * k / 6
        const b = [x + center - sign * radius * Math.cos(angle), spring + radius * Math.sin(angle)]
        traceryBar(f, a, b, 0.033, 0.126, edge)
        a = b
      }
    }
  }
  keystone(f, x, 5.47, 0.55, 0.052, false)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(batch, ring, f)
  portico(f)
  for (const a of [-3.33, 0, 3.33]) entrance(f, axis + a)
  for (const a of [-6.85, 6.85]) arch(f, axis + a)
}
