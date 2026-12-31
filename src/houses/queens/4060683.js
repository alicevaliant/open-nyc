import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { lettering } from '../../lettering.js'
import { frontPlan } from '../../kit/plan.js'

// Transfiguration, Maspeth. Perry Avenue is the high end of the site.
const brick = 0xb46c49, roof = 0x544841, frame = 0x9fb79f, seam = 0xccd4be
const stone = 0xd1bfa7, wine = 0x74272a, metal = 0x383334, dark = 0x231f21
const center = 10.46

function stairs({ box, face }) {
  // The tile underneath the measured forecourt is at −2; ease the visible
  // concrete path into the existing Perry sidewalk at z ≈ 15 m.
  box(4.55, -1.41, 3.813, 16.52, -0.014, 15.13, 0xb9b1a6)
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      const x = 4.55 + i * 1.995, z = 3.835 + j * 1.88
      face([[x, 0.009, z], [x + 1.978, 0.009, z], [x + 1.978, 0.009, z + 1.86], [x, 0.009, z + 1.86]], 0xd1c9bc)
    }
  }
  box(1.34, -1.4, -0.06, 19.65, 1.03, 1.56, brick)
  box(1.31, 1.03, -0.051, 19.68, 1.168, 1.63, stone)
  for (let i = 0; i < 7; i++) {
    const z = 1.63 + i * 0.313, y = 1.15 * (1 - i / 7)
    box(4.55, -1.41, z, 16.52, y, z + 0.313, stone)
    box(4.53, y - 0.04, z + 0.313, 16.54, y, z + 0.34, 0xe0ceb7)
  }
  for (const x of [4.69, 7.02, 10.46, 13.9, 16.38]) {
    for (const z of [1.47, 2.46, 3.58]) {
      const h = 2.04 - 0.52 * (z - 1.47)
      box(x - 0.026, 0.06, z - 0.026, x + 0.026, h, z + 0.026, metal)
    }
    for (const y of [1.86, 2.04]) {
      box(x - 0.033, y - 0.05, 0.52, x + 0.033, y, 1.47, metal)
      for (const dx of [-0.033, 0.033]) {
        face([[x + dx, y, 1.47], [x + dx, y - 1.14, 3.66], [x + dx, y - 1.19, 3.66], [x + dx, y - 0.05, 1.47]], metal)
      }
      face([[x - 0.033, y, 1.47], [x + 0.033, y, 1.47], [x + 0.033, y - 1.14, 3.66], [x - 0.033, y - 1.14, 3.66]], metal)
    }
  }
}

function entry(f) {
  const { box, face } = f
  // The three coursed piers stand proud of the leaves. Above the door
  // heads the upright boards stop short of the green mullions at both ends.
  for (const [l, r] of [[7.33, 8.21], [10.21, 10.71], [12.71, 13.59]]) {
    box(l, 1.168, -0.04, r, 3.84, 0.39, stone)
    for (let i = 1; i < 18; i++) {
      const y = 1.168 + 0.15 * i
      panel(f, l, y, r, y + 0.016, 0.401, 0x9d8877)
    }
  }
  box(7.69, 3.84, -0.04, 13.23, 4.68, 0.16, stone)
  for (let i = 1; i < 32; i++) {
    const x = 7.69 + 5.54 * i / 32
    panel(f, x, 3.84, x + 0.011, 4.62, 0.172, 0xaf9b84)
  }
  for (const x of [8.21, 9.21, 10.71, 11.71]) {
    box(x, 1.15, 0.1, x + 1, 3.84, 0.22, wine)
    sashFrame(f, x, 1.168, x + 1, 3.84, { stiles: [0.058, 0.22, 0.283, wine] })
    panel(f, x + 0.058, 1.61, x + 0.942, 3.76, 0.236, 0x262932, 9.25)
    for (let j = 1; j < 4; j++) {
      const l = x + 0.25 * j
      panel(f, l - 0.019, 1.61, l + 0.019, 3.77, 0.254, wine)
    }
    for (let j = 1; j < 7; j++) {
      const y = 1.61 + 0.313 * j
      panel(f, x, y, x + 1, y + 0.043, 0.256, wine)
    }
  }
  for (const x of [9.23, 11.73]) box(x, 2.12, 0.24, x + 0.059, 2.53, 0.329, stone)
  lettering(f, 'MANO NAMAI', 9.19, 4.03, 0.187, 1.96, 0.156, metal, 0.75)
  lettering(f, 'MALDOS NAMAI', 11.83, 4.03, 0.187, 2.23, 0.156, metal, 0.75)
  // Two folds run from the doorway to the outer edge, dipping at the centre.
  const rail = [[6.5, 4.73], [7.92, 4.56], [9.17, 4.87], [10.46, 4.63], [11.75, 4.87], [13, 4.56], [14.42, 4.73]]
  for (let i = 1; i < rail.length; i++) {
    const [l, y] = rail[i - 1], [r, h] = rail[i]
    rakeBands(f, rail[i - 1], rail[i], [[-0.24, 0, 1.57, wine, roof]], { back: 0 })
    rakeBands(f, rail[i - 1], rail[i], [[-0.3, -0.24, 1.57, 0x481e20]])
    face([[l, y - 0.3, 0], [r, h - 0.3, 0], [r, h - 0.3, 1.57], [l, y - 0.3, 1.57]], stone, 0, 0.7)
  }
  for (const [x, y] of [rail[0], rail.at(-1)]) {
    face([[x, y, 0], [x, y, 1.57], [x, y - 0.3, 1.57], [x, y - 0.3, 0]], wine)
  }
}

const soffit = w => 13.275 - w * 1.425

// Each pale post continues past the glass to a short rafter. Its cheeks
// follow the rake above but end on a horizontal cut across the outer tip.
function rafter({ face }, x) {
  const y = soffit(Math.abs(x - center))
  const cheek = u => {
    const top = soffit(Math.abs(u - center))
    return [[u, y - 0.37, 0], [u, y - 0.235, 1.285], [u, top, 1.285], [u, top, 0]]
  }
  const l = cheek(x - 0.084), r = cheek(x + 0.084)
  face(l, frame, 0, 0.8)
  face(r, frame, 0, 0.75)
  face([l[0], l[1], r[1], r[0]], frame, 0, 0.48)
  face([l[1], l[2], r[2], r[1]], seam)
}

function glazing(f) {
  const { face, box } = f, peak = 11.88
  const top = x => peak - 1.421 * Math.abs(x - center)
  const l = center - 7.54, r = center + 7.54
  face([[l, top(l), 0], [r, top(r), 0], [center, peak, 0]], 0x404a5c, 9.375)
  // Minor glazing bars clipped to the inclined soffit, paired horizontal rails.
  for (let bay = -4; bay <= 4; bay++) {
    const x = center + 1.61 * bay, h = top(x)
    const postTop = bay ? soffit(Math.abs(x - center)) - 0.35 : h + 0.12
    box(x - 0.084, 1.15, -0.025, x + 0.084, postTop, 0.132, frame)
    if (bay) rafter(f, x)
    for (const u of [x - 0.55, x + 0.55]) box(u - 0.023, 1.15, 0, u + 0.023, top(u), 0.032, seam)
  }
  // Above the canopy the paired rails repeat on a metre pitch; below it
  // the last pair tucks in closer to the one below, beside the door heads.
  for (const low of [1.3, 2.33, 3.36, 4.08, 5.18, 6.18, 7.18, 8.18, 9.18, 10.18, 11.18]) {
    for (const y of [low, low + 0.33]) {
      const w = (peak - y) / 1.421
      box(center - w, y - 0.025, 0, center + w, y + 0.025, 0.053, seam)
    }
  }
  box(7.12, 5.003, 0, 13.8, 5.136, 0.164, frame)
}

function relief({ face, box }) {
  const x = center, silver = 0xf5efdd
  box(x - 0.043, 8.8, 0.1, x + 0.043, 15.04, 0.27, silver)
  box(x - 0.39, 14.32, 0.11, x + 0.39, 14.4, 0.26, silver)
  for (let i = 0; i < 13; i++) {
    const w = 0.08 + i * 0.014, y = 8.84 + i * 0.333
    box(x - w, y, 0.24, x + w, y + 0.143, 0.42, metal)
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.15, p = (r, t) => [x + r * Math.sin(a + t), 7.41 + r * Math.cos(a + t), 0.57]
    face([p(1.31, -0.059), p(1.31, 0.059), p(1.56, 0.059), p(1.56, -0.059)], silver)
    face([p(1.11, -0.054), p(1.11, 0.054), p(1.29, 0.054), p(1.29, -0.054)], metal)
  }
  box(x - 0.157, 7.69, 0.18, x + 0.157, 8.16, 0.52, 0xb49b64)
  for (const sign of [-1, 1]) {
    const p = (dx, y, z) => [x + sign * dx, y, z]
    face([p(0, 6.03, 0.52), p(0.216, 6.13, 0.37), p(0.14, 7.72, 0.4), p(0, 7.72, 0.57)], silver, 0, sign > 0 ? 1 : 0.76)
    face([p(0, 7.61, 0.54), p(0.54, 7.69, 0.45), p(0.91, 8.08, 0.55), p(0, 7.84, 0.53)], silver)
  }
}

function nave(f) {
  const { face, box } = f
  // Ridge shifts slightly right towards Clinton Avenue, as does the footprint.
  const m = center
  for (const sign of [-1, 1]) {
    const p = (w, h, z) => [m + sign * w, h, z]
    const at = (w, z) => p(w, 13.54 - w * 1.435, z)
    const eave = 6.42
    face([at(eave, 0), at(0, 0), [10.87, 13.61, -38.51], [10.87 + sign * eave, 4.32, -38.51]], roof, 0, sign < 0 ? 0.84 : 1)
    face([at(0, 0), at(1, 0), p(1, 12.53, 1.32), at(0, 0.13)], frame)
    face([at(1, 0), at(8.6, 0), at(8.6, 1.32), p(1, 12.53, 1.32)], roof)
    face([at(8.6, 1.32), p(1, 12.53, 1.32), p(1, 11.84, 1.32), p(8.6, 1.02, 1.32)], wine)
    rakeBands(f, [m + sign, 12.53], at(8.6, 0), [[-0.09, 0, 1.34, seam]], { back: 1.32 })
    face([at(1, 0), p(1, 12.53, 1.32), p(1, soffit(1), 1.32), p(1, soffit(1), 0)], dark)
    // Joints run parallel to the rake, continuing behind the rafters.
    const lining = (w, z) => p(w, soffit(w), z)
    for (let j = 0; j < 6; j++) {
      const a = j * 0.22, b = a + 0.22
      face([lining(1, a), lining(8.6, a), lining(8.6, b), lining(1, b)], frame, 0, 0.66 + j % 2 * 0.06)
    }
    face([p(0, 11.88, 0), p(7.54, 1.166, 0), at(8.6, 0), at(0, 0)], frame)
    for (let i = 1; i < 8; i++) {
      const y = 11.88 + i * 0.19
      face([p(0, y, 0.013), p(7.54, y - 10.714, 0.013), p(7.54, y - 10.694, 0.013), p(0, y + 0.02, 0.013)], 0x7f907e)
    }
  }
  face([[4.45, 4.32, -38.51], [17.29, 4.32, -38.51], [10.87, 13.61, -38.51]], brick)
  box(m - 0.16, 12.58, -0.16, m + 0.16, 13.64, 0.13, frame)
}

function aisles(batch, f, ring) {
  const plan = frontPlan(ring)
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map(j => [plan[j][0], 4.42, plan[j][1]]), roof)
  }
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    side.box(0, -1.4, -0.24, side.length, 4.21, 0, brick)
    side.box(-0.06, 4.21, -0.28, side.length + 0.06, 4.42, 0.1, roof)
  }
  for (const sign of [-1, 1]) {
    const x = sign === 1 ? f.length : 0
    f.face([[x, -1.4, 0], [center + sign * 8.6, -1.4, 0], [center + sign * 8.6, 1.2, 0], [x, 1.2, 0]], brick)
    f.face([[x, 1.2, 0], [center + sign * 8.6, 1.2, 0], [center + sign * 6.36, 4.42, 0], [x, 4.42, 0]], brick)
    const l = sign === 1 ? center + 6.36 : 0, r = sign === 1 ? f.length : center - 6.36
    f.box(l, 4.16, -0.28, r, 4.39, 0.58, roof)
    f.box(l, 4.39, -0.26, r, 4.49, 0.62, wine)
  }
}

function belfry({ face, box }) {
  const x = 1.21, z = -5.39
  // Slit between the two front brick fins is wide at the foot, narrow at the bell.
  function pier(l, r, a, b, y, h, d, t, color) {
    const low = [[l, y, -d], [r, y, -d], [r, y, d], [l, y, d]]
    const high = [[a, h, -t], [b, h, -t], [b, h, t], [a, h, t]]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([low[i], low[j], high[j], high[i]].map(([u, v, w]) => [x + u, v, z + w]), color, 0, [0.8, 0.66, 1, 0.79][i])
    }
  }
  for (const s of [-1, 1]) {
    pier(s * 0.42, s * 1.88, s * 0.065, s * 1.02, 4.4, 13.26, 0.87, 0.65, brick)
    pier(s * 0.15, s * 0.47, s * 0.78, s * 1.07, 13.44, 15.51, 0.24, 0.46, stone)
  }
  box(x - 0.41, 4.41, z - 1, x + 0.41, 13.27, z - 0.72, 0x7c402a)
  box(x - 0.17, 13.38, z - 0.22, x + 0.17, 15.62, z + 0.22, brick)
  for (const [y, r] of [[13.32, 1.56], [15.6, 1.32], [16.02, 0.43], [16.79, 0.4]]) {
    const corner = i => [x + r * Math.cos(i * Math.PI / 2), y + (i % 2 ? 0.09 : -0.32), z + r * Math.sin(i * Math.PI / 2)]
    for (let i = 0; i < 4; i++) {
      const a = corner(i), b = corner(i + 1)
      face([a, b, [x, y + 0.2, z]], roof)
      face([a, b, [b[0], b[1] - 0.17, b[2]], [a[0], a[1] - 0.17, a[2]]], dark)
      face([[b[0], b[1] - 0.17, b[2]], [a[0], a[1] - 0.17, a[2]], [x, y - 0.17, z]], metal)
    }
  }
  box(x - 0.041, 15.65, z - 0.041, x + 0.041, 19.09, z + 0.041, dark)
  for (let i = 0; i < 12; i++) {
    const y = 16.04 + 0.115 * i, w = i < 6 ? 0.257 : 0.119
    box(x - w, y, z - w, x + w, y + 0.042, z + w, metal)
  }
  box(x - 0.11, 17.51, z - 0.11, x + 0.11, 17.72, z + 0.11, metal)
  box(x - 0.422, 18.94, z - 0.034, x + 0.422, 19.01, z + 0.034, metal)
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  aisles(batch, front, ring)
  nave(front)
  glazing(front)
  relief(front)
  stairs(front)
  entry(front)
  belfry(front)
}
