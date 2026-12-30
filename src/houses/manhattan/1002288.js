import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const iron = 0x292933, green = 0x304742, edge = 0x575764, shade = 0x161a22
const brass = 0xbaac85, milk = 0xf8e8bf, grade = -0.68

function shell(m, { ring: [a, b, c, d], fit }, { face, length, box }) {
  // Preserve the procedural loft above the cropped view (cast iron, Italianate).
  const plan = wallPlan(length, fit.intercept + grade, 1, 8, 5, 1858, 'loft')
  const upper = (p, h, u) => m.vertex(p[0] * TILE / 4096, grade + h, p[1] * TILE / 4096,
    0xc8c9b8, 55, plan.code, u)
  m.quad(upper(a, 4.63, plan.left), upper(b, 4.63, plan.left + plan.bays),
    upper(b, fit.intercept, plan.left + plan.bays), upper(a, fit.intercept, plan.left))

  const ux = (b[0] - a[0]) * TILE / 4096 / length, uz = (b[1] - a[1]) * TILE / 4096 / length
  function side(p, x) {
    const dx = (p[0] - a[0]) * TILE / 4096, dz = (p[1] - a[1]) * TILE / 4096
    const depth = dx * uz - dz * ux
    return (t = depth) => [x + (dx * ux + dz * uz - x) * t / depth, -t]
  }
  const left = side(d, 0), right = side(c, length)
  const at = ([x, z], h) => [x, h, z]
  const wall = (p, q, h, k, y = -1.32) =>
    face([at(p, y), at(q, y), at(q, k), at(p, h)], 0x987666)
  const { step, rear, intercept, slope, head } = fit, end = intercept + slope * step
  const l = left(step), r = right(step)
  face([at(left(0), intercept), at(right(0), intercept), at(r, end), at(l, end)], 0x757377, 5)
  face([at(l, rear), at(r, rear), at(right(), rear), at(left(), rear)], 0x696568, 5)
  wall(l, left(0), end, intercept)
  wall(right(0), r, intercept, end)
  wall(r, l, end, end, rear)
  wall(left(), l, rear, rear)
  wall(r, right(), rear, rear)
  wall(right(), left(), rear, rear)
  box(0.24, 23, -6.16, 2.56, head, -2.88, 0x827778, 5)
}

export function draw(m, spec) {
  const f = rowFrame(m, ...spec.ring.slice(0, 2), grade)
  const { box, length } = f
  shell(m, spec, f)
  // Dark paired doors and small glazed squares under the narrow transom.
  box(0, -1.32, -0.48, 4.36, 4.63, -0.22, iron)
  for (const x of [0.58, 1.13]) {
    box(x, 0, -0.23, x + 0.52, 2.03, -0.14, shade)
    box(x + 0.085, 1.41, -0.16, x + 0.43, 1.81, -0.09, edge)
    box(x + 0.136, 1.46, -0.1, x + 0.38, 1.76, -0.08, milk)
  }
  box(1.095, 0, -0.18, 1.139, 2.06, -0.06, brass)
  box(0.59, 2.08, -0.23, 1.65, 2.58, -0.07, milk)
  box(0.55, 2.62, -0.23, 1.7, 2.69, 0.07, edge)
  box(0, 0, -0.26, 0.51, 4.63, 0, iron)
  box(0.5, -0.23, -0.27, 1.71, 0.03, 0.09, edge)

  // Central light field and paneled apron, no poster or tenant text.
  box(1.7, -0.41, -0.25, 4.35, 3.06, 0, green)
  for (let i = 0; i < 9; i++) {
    const x = 2.05 + i * 0.22
    box(x, 0.21, 0, x + 0.04, 0.81, 0.036, iron)
  }
  box(2.79, 0.36, 0.03, 3.19, 0.77, 0.065, 0xafaaa1)
  box(1.92, 0.76, 0, 4.08, 2.49, 0.065, shade)
  box(2.01, 0.83, 0.058, 3.97, 2.39, 0.076, 0xfff5cd)
  for (const y of [0.76, 2.39]) box(1.96, y, 0.06, 4.04, y + 0.06, 0.119, brass)
  box(1.61, 2.52, -0.21, 4.22, 3.01, 0.11, iron)
  box(1.6, 2.93, 0.1, 4.24, 3.05, 0.27, edge)
  box(1.63, -0.18, 0, 4.4, 0.16, 0.22, edge)

  // Deep right return. The threshold extends back to the dark plane.
  box(4.36, -1.32, -1.03, length, 4.63, -0.95, shade)
  box(4.32, -0.35, -0.96, length, 0.025, 0.06, 0xafa49c)
  box(6.73, 0, -1, length, 4.63, 0, iron)
  box(4.3, 2.69, -1, 6.78, 4.63, -0.14, green)
  box(4.36, 2.71, -0.16, 6.76, 3.12, 0, milk)
  for (const x of [4.45, 5.92, 6.58]) box(x, 0, -0.97, x + 0.066, 2.69, -0.82, 0x39363a)
  for (const x of [1.79, 4.21, 6.95]) {
    box(x - 0.11, 0, -0.97, x + 0.11, 4.61, 0.11, iron)
    for (const t of [-0.078, 0.073]) box(x + t, 0.44, 0.11, x + t + 0.024, 3.6, 0.132, edge)
    for (let j = 0; j < 4; j++) {
      const r = 0.24 - 0.03 * j
      box(x - r, j * 0.112, -0.12, x + r, (j + 1) * 0.112, r, j % 2 ? edge : iron)
    }
  }
  box(0, 3.04, -0.28, 4.36, 4.63, -0.05, iron)
  box(4.15, 3.42, -0.16, 7.09, 4.34, 1.14, green)
  box(4.1, 3.37, -0.2, 7.14, 3.49, 1.2, shade)
  for (let i = 0; i < 8; i++) {
    const x = 4.32 + i * 0.35
    box(x, 3.33, 0.93, x + 0.13, 3.38, 1.06, milk, 9.25)
  }
  box(0, 4.51, -0.09, length, 4.63, 0.18, iron)
}
