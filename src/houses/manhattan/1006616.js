import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { curtainGrid } from '../../kit/curtain.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { sweptRail } from '../../kit/profiles.js'
import { lettering } from '../../lettering.js'

const masonry = 0xb16b54, stone = 0xe1d9cd, iron = 0x27262b, shadow = 0x674034
const grade = -0.68

// The chord joins the ends of the four street segments, not the first two points.
function shell(f, ring, fit) {
  const { face, box, length: w } = f
  const { main, rear, step } = fit
  const [a, , , , b, right, left] = ring
  const turn = Math.atan2(b[1] - a[1], b[0] - a[0])
  function local(p) {
    const dx = (p[0] - a[0]) * TILE / 4096, dz = (p[1] - a[1]) * TILE / 4096
    return [dx * Math.cos(turn) + dz * Math.sin(turn), dz * Math.cos(turn) - dx * Math.sin(turn)]
  }
  const at = ([x, z], y) => [x, y, z]
  function side(x, p) {
    const end = local(p), cut = [x + (end[0] - x) * step / -end[1], -step]
    face([[x, -0.55, 0], at(cut, -0.55), at(cut, main), [x, main, 0]], shadow)
    face([at(cut, -0.55), at(end, -0.55), at(end, rear), at(cut, rear)], shadow)
    return [end, cut]
  }
  const [l, L] = side(0, left), [r, R] = side(w, right)
  face([at(l, -0.55), at(r, -0.55), at(r, rear), at(l, rear)], masonry)
  face([at(L, rear), at(R, rear), at(R, main), at(L, main)], masonry)
  face([at(l, rear), at(r, rear), at(R, rear), at(L, rear)], 0x88857e, 5)
  face([at(L, main), at(R, main), [w, main, 0], [0, main, 0]], 0x797775, 5)
  box(L[0], main, -step, R[0], 13.81, -18, masonry)
  box(l[0], rear, -27.34, r[0], 5.65, -27.08, masonry)
  box(11.4, main, -13.6, 15.6, 15.28, -10.4, 0x898781)
  box(0.5, main, -9.3, 3.6, 14.18, -5.3, 0x8e8983)
}

function bow(f, fit, brick) {
  const { face, length: w } = f, c = w / 2
  const crown = x => 1 - ((x - c) / c) ** 2
  const point = (x, y, offset) => [x, y, crown(x) * fit.rise + offset]
  for (let i = 0; i < 96; i++) {
    const l = w * i / 96, r = w * (i + 1) / 96
    const notch = i === 47 || i === 48
    const height = x => notch ? 13.21 : 13.22 + 1.78 * crown(x)
    const a = height(l), b = height(r)
    const strip = (low, high, z, color) => face([point(l, low, z), point(r, low, z),
      point(r, high, z), point(l, high, z)], color)
    brick([point(l, 8.62, 0), point(r, 8.62, 0), point(r, b - 0.33, 0), point(l, a - 0.33, 0)])
    face([point(l, a - 0.33, 0), point(r, b - 0.33, 0), point(r, b, 0), point(l, a, 0)], stone)
    face([point(l, a, 0), point(r, b, 0), point(r, b, -0.32), point(l, a, -0.32)], stone)
    face([point(l, a, -0.32), point(r, b, -0.32), point(r, fit.main, -0.32), point(l, fit.main, -0.32)], shadow)
    face([[l, fit.main, 0], [r, fit.main, 0], point(r, fit.main, 0), point(l, fit.main, 0)], 0x797775, 5)
    if (i === 46 || i === 49) {
      const x = i === 46 ? r : l
      face([point(x, 13.21, 0), point(x, height(x), 0), point(x, height(x), -0.32), point(x, 13.21, -0.32)], stone)
      face([point(x - 0.11, 13.21, 0.036), point(x + 0.11, 13.21, 0.036), point(x + 0.11, height(x), 0.036), point(x - 0.11, height(x), 0.036)], stone)
    }
    if (i < 16 || i >= 80) continue
    strip(7.68, 8.62, 0, stone)
    face([point(l, 7.68, 0), point(r, 7.68, 0), [r, 7.68, 0.88], [l, 7.68, 0.88]], 0xa69985)
    if (i % 8 === 0) face([point(l, 7.68, 0.018), point(l + 0.019, 7.68, 0.018),
      point(l + 0.019, 8.62, 0.018), point(l, 8.62, 0.018)], 0x8f8071)
  }
  f.box(c - 0.205, 13.2, 1.76, c + 0.205, 14.03, 2.03, 0x59616b)
}

function lights(f, l, r, n) {
  const { box, face } = f
  curtainGrid(f, {
    bays: Array.from({ length: n + 1 }, (_, i) => l + (r - l) * i / n),
    bottom: -0.35, levels: [3.54, 7.68], z: 0.93,
    glass: (_, row) => row ? 0x3c4b53 : 0x273132,
    mullion: { half: 0.035, back: -0.05, front: 0.12, color: iron },
  })
  for (const y of [0, 1.1, 3.2, 4.92]) box(l, y, 0.88, r, y + 0.085, 1.07, iron)
  box(l, 7.38, 0.88, r, 7.68, 1.07, iron)
  for (let y = 0.19; y < 3.37; y += 0.083)
    face([[l, y, 1.11], [r, y, 1.11], [r, y + 0.026, 1.11], [l, y + 0.026, 1.11]], 0x454448)
  box(l, -0.38, 0.82, r, 0.025, 1.93, 0x777573)
}

const halfPier = 0.39

function pier(f, x, brick) {
  const { box, face } = f
  const l = x - halfPier, r = x + halfPier, front = 2.025
  box(l, -0.4, 0.76, r, 0.5, 2.01, iron)
  panel(f, l, 0.5, r, 8.13, 0.76, shadow)
  for (const u of [l, r])
    face([[u, 0.5, 0.76], [u, 0.5, front], [u, 8.13, front], [u, 8.13, 0.76]], masonry, 0, 0.8)
  // The narrow slot stops several courses short of the pale head.
  const a = x - 0.056, b = x + 0.056, stop = 7.79
  for (const [u, v, y] of [[l, a, 0.5], [a, b, stop], [b, r, 0.5]])
    brick([[u, y, front], [v, y, front], [v, 8.13, front], [u, 8.13, front]])
  const recess = 1.935 // Clear the curved band behind the channel head.
  rectReveal(f, a, 0.5, b, stop, { from: front, to: recess, color: shadow })
  panel(f, a, 0.5, b, stop, recess, 0x432a24)
  box(x - 0.4, 8.13, 1.7, x + 0.4, 9.15, 2.045, stone)
  box(x - 0.135, 8.31, 2.02, x + 0.135, 9.11, 2.25, 0x636875)
}

function canopy(f, l, r) {
  const { face, box, length: w } = f, c = w / 2
  box(w / 6, 3.32, 0.87, 5 * w / 6, 3.91, 2.13, iron)
  lettering(f, 'THE UKRAINIAN MUSEUM', c, 3.47, 2.16, 4.93, 0.282, 0xd3cebd, 0.64, 0)
  // Close the shallow vault around its light-catching edge and dark soffit.
  const p = (i, h, z) => [c + (i - 16) * 0.338, 4.53 - 0.63 * ((i - 16) / 16) ** 2 + h, z]
  for (let i = 0; i < 32; i++) {
    for (const h of [0, -0.13])
      face([p(i, h, 2.02), p(i + 1, h, 2.02), p(i + 1, h, 2.96), p(i, h, 2.96)], h ? 0x39383a : 0x6b7579)
    for (const z of [2.02, 2.96])
      face([p(i, 0, z), p(i + 1, 0, z), p(i + 1, -0.13, z), p(i, -0.13, z)], 0x53545b)
  }
  for (const i of [0, 32])
    face([p(i, 0, 2.02), p(i, 0, 2.96), p(i, -0.13, 2.96), p(i, -0.13, 2.02)], iron)
  for (const x of [l, r]) {
    sweptRail(f, x, {
      path: [[2.04, 3.88], [2.55, 4.03], [2.91, 4.08]],
      section: [[-0.09, -0.08, iron], [0.09, -0.08, 0x464348], [0.09, 0.08, iron], [-0.09, 0.08, 0x464348]],
    })
    panel(f, x - 0.09, 4, x + 0.09, 4.16, 2.91, 0x89898e)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[4], grade), { box, length: w } = f
  const t = Math.atan2(ring[4][1] - ring[0][1], ring[4][0] - ring[0][0])
  const code = wallPlan(w, 15, 1, w, 3, 2002, 'blank').code
  function brick(points) {
    batch.quad(...points.map(([x, y, z]) => batch.vertex(
      ring[0][0] * TILE / 4096 + Math.cos(t) * x - Math.sin(t) * z, y + grade,
      ring[0][1] * TILE / 4096 + Math.sin(t) * x + Math.cos(t) * z, masonry, 3, code, x / 2.35)))
  }
  shell(f, ring, fit)
  bow(f, fit, brick)
  const [l, r] = fit.axes
  // Divide the clear openings, not the distance between pier axes.
  lights(f, w / 6, l - halfPier, 3)
  lights(f, l + halfPier, r - halfPier, 6)
  lights(f, r + halfPier, 5 * w / 6, 3)
  for (const x of fit.axes) pier(f, x, brick)
  for (const left of [true, false]) {
    const a = left ? 0 : 5 * w / 6, b = left ? w / 6 : w
    box(a, -0.5, -0.09, b, 10.7, 1.68, stone)
    box(a, -0.5, -0.1, b, 0.46, 1.74, iron)
    brick([[a + 0.36, 0.46, 1.69], [b - 0.36, 0.46, 1.69], [b - 0.36, 10.38, 1.69], [a + 0.36, 10.38, 1.69]])
    box(a, 8.55, 1.69, b, 8.72, 1.76, stone)
    if (!left) box(a + 0.52, 8.74, 1.67, a + 1.22, 9.96, 1.706, iron)
  }
  canopy(f, l, r)
}
