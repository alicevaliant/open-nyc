import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const concrete = 0xd0c7ba, edge = 0xe1dbcc, joint = 0x41433f, roof = 0x938f87
const rad = Math.PI / 180
const polar = (x, z) => (t, r, h) => [x + r * Math.cos(t * rad), h, z + r * Math.sin(t * rad)]

// Sweep a section around any of the four circular roof axes.
function turn(face, p, n, section) {
  for (let i = 0; i < n; i++) {
    const a = 360 * i / n, b = 360 * (i + 1) / n
    for (let j = 1; j < section.length; j++) {
      const [r, y] = section[j - 1], [s, h, color] = section[j]
      const pts = [p(a, r, y), p(b, r, y), p(b, s, h)]
      if (s) pts.push(p(a, s, h))
      face(pts, color, 0, s === r ? 0.86 + 0.14 * Math.sin((a - 40) * rad) : 1)
    }
  }
}

function drums(face) {
  const dome = [[15.42, -0.3], [15.42, 11.2, concrete], [15.56, 11.2, joint],
    [15.56, 11.45, edge], [15.18, 11.45, edge], [15.18, 10.73, concrete],
    [12.85, 10.73, roof], [12.85, 12.22, concrete]]
  for (let i = 7; i >= 0; i--) {
    const r = 12.85 * i / 8
    dome.push([r, 14.9 - 0.01624 * r * r, 0xaaa59d])
  }
  turn(face, polar(-10.35, 12.01), 64, dome)
  for (const [x, z] of [[-28.44, 4.26], [-29.64, 14.67]]) {
    const stack = [[2.16, -0.3], [2.16, 11.65, concrete], [1.23, 11.65, edge]]
    for (const y of [12.37, 13.18, 13.99]) {
      stack.push([1.23, y, joint], [2.34, y, 0x73685d], [2.34, y + 0.16, edge],
        [1.23, y + 0.16, roof])
    }
    stack.push([0, 14.15, roof])
    turn(face, polar(x, z), 24, stack)
  }
}

function lobby({ face, box }) {
  const p = polar(-39.98, 2.47)
  turn(face, p, 64, [[8.04, 6.58], [8.15, 6.58, joint], [8.15, 6.9, concrete],
    [7.94, 6.9, edge], [7.94, 6.85, joint], [0, 6.85, roof]])
  for (let i = 0; i < 64; i++) {
    const a = i * 5.625, b = a + 5.625
    face([p(a, 8, 0), p(b, 8, 0), p(b, 8, 6.6), p(a, 8, 6.6)], 0x536466, 9.375)
    const [x, , z] = p(a, 8.02, 0)
    box(x - 0.04, 0, z - 0.04, x + 0.04, 6.59, z + 0.04, 0x9b9b8d)
  }
  // Two separate descending arcs, not a horizontal band. Sampled lower
  // silhouette on the west arc; repeat it on the less visible return.
  const hem = [5.98, 5.24, 4.88, 4.5, 3.87, 3.15, 2.53, 1.95, 1.69, 1.84, 2.43, 2.9]
  for (const west of [true, false]) {
    function point(i, layer, offset = 0) {
      const t = i / 2, u = Math.min(10, Math.floor(t)), f = t - u
      const r = 8.18 + 0.29 * t + offset, h = 6.15 - 0.29 * t
      const low = hem[u] * (1 - f) + hem[u + 1] * f
      return p((west ? 110 : -50) + 14.5 * t, r, layer(h, low))
    }
    const flat = y => () => y, top = h => h, bottom = (_, low) => low
    for (let i = 0; i < 22; i++) {
      function strip(y, h, color, offset, kind = 0) {
        face([point(i, y, offset), point(i + 1, y, offset), point(i + 1, h, offset),
          point(i, h, offset)], color, kind)
      }
      strip(flat(-0.3), flat(0.67), concrete, -0.04)
      strip(flat(0.67), flat(0.74), joint, -0.035)
      strip(flat(0.74), top, 0x253937, -0.07, 9.375)
      const [x, h, z] = point(i, top, -0.09)
      box(x - 0.047, 0.7, z - 0.047, x + 0.047, h, z + 0.047, 0x93968a)
      // Fold the perforated metal over to the upper glazing. The opaque
      // approximation keeps the edges bright and the supporting seams legible.
      face([point(i, top), point(i + 1, top), point(i + 1, top, -0.28 - 0.145 * (i + 1)),
        point(i, top, -0.28 - 0.145 * i)], 0xa49b8f)
      strip(bottom, top, i % 2 ? 0x98816e : 0xa48a75, 0)
      for (let j = 1; j <= 3; j++) {
        const y = (h, low) => low + (h - low) * j / 4
        strip(y, (h, low) => y(h, low) + 0.018, 0x89705c, 0.012)
      }
      strip(h => h - 0.085, top, edge, 0.018)
      strip(bottom, (_, low) => low + 0.05, 0xc9c2ae, 0.018)
      face([point(i, bottom, 0.014), point(i + 0.042, bottom, 0.014),
        point(i + 0.042, top, 0.014), point(i, top, 0.014)], 0x7c7366)
    }
    for (const i of [0, 22]) {
      const back = -0.28 - 0.145 * i
      face([point(i, flat(-0.3)), point(i, top), point(i, top, back), point(i, flat(-0.3), back)], concrete)
    }
  }
}

export function draw(batch, { ring }) {
  // East and south in metres from the eastern shoulder of the auditorium.
  const a = ring[27], frame = rowFrame(batch, a, [a[0] + 1, a[1]], -1.78)
  const { face } = frame
  function wing(ids, height) {
    const pts = ids.map(i => ring[i].map((v, j) => (v - a[j]) * TILE / 4096))
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
    const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i], [u, v] = pts[(i + 1) % pts.length]
      face([[x, -0.3, z], [u, -0.3, v], [u, height, v], [x, height, z]], concrete, 0, 0.9)
      face([[x, height, z], [u, height, v], [cx, height, cz]], roof)
    }
  }
  wing([27, 28, 30, 31, 32, 33, 34, 39, 40], 9.06)
  wing([34, 35, 36, 37, 38, 39], 5.91)
  wing([8, 9, 15, 40], 11.29)
  wing([7, 6, 5, 14, 8], 3.43)
  frame.box(-34, 3.08, 9, -29.5, 3.43, 16.45, edge)
  frame.box(-32.3, -0.3, 13, -31.98, 3.08, 16.25, concrete)
  const { box, length } = rowFrame(batch, ring[33], ring[34], -1.78)
  box(0, 7.6, 0, length, 8.55, 0.022, 0x40494a, 9.375)
  for (let i = 0; i <= 5; i++) {
    const x = length * i / 5
    box(x - 0.04, 7.59, 0, x + 0.04, 8.56, 0.087, joint)
  }
  box(0, 8.55, 0, length, 8.72, 0.2, edge)
  drums(face)
  lobby(frame)
}
