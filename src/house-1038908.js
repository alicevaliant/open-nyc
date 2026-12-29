import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Japan Society, East 47th Street. The dark side walls stand forward of
// the grilles and glazing. Local +x follows the street east, +z faces out.
const rib = 0x484851, joint = 0x303039, iron = 0x242931, bright = 0xc5c4bd
const alloy = 0xa6a5a4, reveal = 0x6b6d72, west = 0x525259

function shell({ face, box, length: w }, ring, fit) {
  const [a, b] = ring, k = TILE / 4096
  const u = (b[0] - a[0]) * k / w, v = (b[1] - a[1]) * k / w
  const [, , C, D] = ring.map(([x, z]) => {
    const i = (x - a[0]) * k, j = (z - a[1]) * k
    return [i * u + j * v, i * v - j * u]
  })
  const left = d => D[0] * d / D[1]
  const right = d => w + (C[0] - w) * d / C[1]
  const end = x => D[1] + (C[1] - D[1]) * (x - D[0]) / (C[0] - D[0])
  // Clip to the true side and rear seams. The centre plane falls away
  // between a low west wing and the much higher eastern return.
  const plan = (x, d, y) => {
    if (x === 0) x = d ? left(d) : D[0]
    if (x === w) x = d ? right(d) : C[0]
    return [x, y, -(d || end(x))]
  }
  function slab(l, r, a, b, y, t = y) {
    const roof = [plan(l, a, y), plan(r, a, y), plan(r, b, t), plan(l, b, t)]
    face(roof, 0x949398, 5)
    for (let i = 0; i < 4; i++) {
      if (!i && a === 2.36) continue
      const p = roof[i], q = roof[(i + 1) % 4]
      face([p, q, [q[0], -1.4, q[2]], [p[0], -1.4, p[2]]], rib, 0, i === 1 ? 0.78 : 0.94)
    }
  }
  slab(0, w, 2.36, 15, fit.front)
  slab(0, 7.4, 15, 24.15, fit.west)
  const h = d => 14.0271 - 0.16282 * d
  slab(7.4, 22.85, 15, 24.15, h(15), h(24.15))
  slab(22.85, w, 15, 24.15, fit.east)
  slab(0, 6.26, 24.15, 0, fit.low)
  slab(6.26, w, 24.15, 0, fit.back)
  box(21.21, fit.front, -14.49, 24.89, fit.rise - 0.108, -10.7, reveal)
  box(21.14, fit.rise - 0.108, -14.56, 24.96, fit.rise, -10.63, 0x888689, 5)
  for (const side of [left, right]) {
    const offset = side === left ? 0.165 : -0.165
    const p = (y, d, dx = 0) => [side(d) + dx, y, -d]
    for (const dx of [0, offset]) {
      face([p(-1.4, 0, dx), p(-1.4, 2.36, dx), p(fit.front, 2.36, dx), p(fit.front, 0, dx)], rib)
    }
    face([p(-1.4, 0), p(-1.4, 0, offset), p(fit.front, 0, offset), p(fit.front, 0)], reveal)
    face([p(fit.front, 0), p(fit.front, 0, offset), p(fit.front, 2.36, offset), p(fit.front, 2.36)], reveal, 5)
  }
  // Corrugated west return with three horizontal breaks in the sheeting.
  for (let i = 0; i < 110; i++) {
    const d = 0.038 + i * 0.136
    const edge = (a, y, offset) => [left(a) - offset, y, -a]
    for (const s of [-1, 1]) {
      const a = d + s * 0.036
      face([edge(a, 0, 0.004), edge(d, 0, 0.026), edge(d, fit.front, 0.026), edge(a, fit.front, 0.004)],
        s === 1 ? joint : west)
    }
  }
  for (const y of [3.57, 10.74, 14.36]) {
    const p = (d, h) => [left(d) - 0.033, h, -d]
    face([p(0, y), p(15, y), p(15, y + 0.052), p(0, y + 0.052)], joint)
  }
}

function pane({ face }, l, b, r, t, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

function lobby(f) {
  const { box, face, length: w } = f
  box(0.13, -1.4, -2.41, w - 0.13, 0.028, -0.02, 0x787473)
  pane(f, 0.13, 0.025, w - 0.13, 2.151, -1.62, 0x252327)
  // The offset door is visible under the overhang, not between the two
  // street banners. Carry the darker entrance glazing to either side.
  for (const [l, r] of [[3.6, 4.75], [4.75, 5.675], [5.675, 6.6], [6.6, 7.71]]) {
    pane(f, l, 0.029, r, 2.01, -1.151, 0x364244, 9.375)
    box(l - 0.032, 0.028, -1.167, l + 0.032, 2.15, -1.088, iron)
    box(l, 0.028, -1.168, r, 0.171, -1.086, iron)
    box(l, 0.963, -1.168, r, 1.026, -1.083, iron)
  }
  box(3.51, 2.01, -1.64, 7.79, 2.15, -1.073, iron)
  for (const s of [-1, 1]) {
    const x = 5.675 + s * 0.135
    box(x - 0.022, 0.8, -1.06, x + 0.022, 1.188, -1.007, bright)
    for (const y of [0.8, 1.154]) box(x - 0.021, y, -1.156, x + 0.021, y + 0.034, -1.031, alloy)
  }
  for (const [l, r, n] of [[0.18, 3.6, 20], [7.71, w - 0.18, 138]]) {
    pane(f, l, 0.025, r, 2.15, -1.1, iron)
    for (const x of [l, r]) box(x - 0.052, 0.02, -1.624, x + 0.052, 2.15, -0.347, rib)
    for (let i = 1; i < n; i++) {
      const x = l + i * (r - l) / n
      box(x - 0.024, 0.025, -0.542, x + 0.024, 2.15, -0.368, reveal)
    }
  }
  // Tilted apron below the long run of fins, tapering at the east end.
  const apron = [[8, 0.012, -0.012], [27.37, 0.012, -0.012], [26.62, 0.753, -0.347], [8, 0.753, -0.347]]
  face(apron, 0x918d87)
  for (const [i, j] of [[0, 3], [1, 2], [2, 3]]) {
    const a = apron[i], b = apron[j]
    face([a, b, [b[0], b[1], -0.582], [a[0], a[1], -0.582]], reveal)
  }
  box(0.132, 2.15, -2.39, w - 0.132, 3.57, -0.024, rib)
  box(0.128, 3.526, -0.097, w - 0.128, 3.602, 0.022, alloy)
}

function facade(f, pitch) {
  const { box, length: w } = f
  // Glass behind two rows of hanging screen panels. Thin strips over
  // successive layers keep the shadow gap visible when looking up.
  for (const [b, t, z, tint] of [[3.57, 5.76, -1.19, 0x3d544e], [6.84, 9.66, -1.36, 0x64707a],
    [10.74, 13.46, -1.36, 0x667481], [14.36, 17.96, -2.34, 0xadb9c2]]) {
    pane(f, 0.13, b, w - 0.13, t, z, tint, 9.375)
    for (let i = 1; i < 24; i++) {
      const x = 0.08 + i * pitch
      box(x - 0.043, b, z - 0.012, x + 0.043, t, z + 0.073, b > 14 ? reveal : iron)
    }
    if (b < 6 || b > 14) continue
    for (const y of [b + 0.66, b + 1.3, b + 1.94]) {
      box(0.13, y, z - 0.012, w - 0.13, y + 0.078, z + 0.076, joint)
    }
    for (const y of [b + 0.04, t - 0.256]) box(0.14, y, -0.589, w - 0.14, y + 0.077, -0.409, alloy)
    for (let i = 0; i <= 12; i++) {
      const x = 0.169 + i * (w - 0.338) / 12
      box(x - 0.038, b, -0.555, x + 0.038, t, -0.459, joint)
      box(x - 0.044, t - 0.091, -1.37, x + 0.044, t, -0.453, iron)
    }
    for (let i = 0; i < 12; i++) {
      const a = 0.169 + i * (w - 0.338) / 12, l = a + 0.03, r = a + (w - 0.338) / 12 - 0.03
      for (let j = 0; j < 14; j++) {
        const y = b + 0.117 + j * (t - b - 0.363) / 14
        pane(f, l, y, r, y + 0.082, -0.484, j % 3 === 2 ? reveal : 0x79797c)
      }
      for (let j = 1; j < 16; j++) {
        const x = l + j * (r - l) / 16
        pane(f, x - 0.027, b + 0.102, x + 0.027, t - 0.241, -0.473, rib)
      }
    }
  }
  for (const [b, t] of [[5.76, 6.84], [9.66, 10.74], [13.46, 14.36]]) {
    box(0.14, b, -2.41, w - 0.14, t, -0.016, alloy)
    box(0.127, b, -0.09, w - 0.127, b + 0.059, 0.024, iron)
    box(0.128, t - 0.109, -0.101, w - 0.128, t - 0.071, 0.02, joint)
    box(0.128, t - 0.059, -0.105, w - 0.128, t, 0.035, bright)
    if (t < 8) box(0.14, t + 0.103, -0.565, w - 0.14, 7.02, -0.015, alloy)
    for (let i = 1; i < 12; i++) {
      const x = 0.08 + i * pitch * 2
      pane(f, x - 0.013, b + 0.056, x + 0.013, t - 0.109, 0.003, reveal)
    }
  }
}

function terrace(f, pitch, roof) {
  const { box, length: w } = f
  box(0.132, 17.96, -2.403, w - 0.132, roof, -2.241, rib)
  box(0.115, 18.16, -0.223, w - 0.115, 18.42, -0.015, bright)
  box(0.115, 18.15, -0.231, w - 0.115, 18.19, -0.008, iron)
  box(0.153, 18.42, -1.47, w - 0.153, roof, -1.377, reveal)
  for (let i = 0; i <= 24; i++) {
    const x = 0.08 + i * pitch
    box(x - 0.066, 18.127, -2.332, x + 0.066, 18.416, -0.173, alloy)
    box(x - 0.077, 18.091, -2.345, x + 0.077, 18.127, -0.163, iron)
    if (i && i < 24) box(x - 0.024, 14.36, -0.165, x + 0.024, 15.415, -0.095, reveal)
  }
  box(0.132, 15.364, -0.191, w - 0.132, 15.425, -0.058, bright)
  box(0.132, 15.323, -0.174, w - 0.132, 15.364, -0.064, iron)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const pitch = (f.length - 0.16) / 24
  shell(f, ring, fit)
  lobby(f)
  facade(f, pitch)
  terrace(f, pitch, fit.front)
}
