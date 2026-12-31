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

function lobby({ face }) {
  const p = polar(-39.98, 2.47)
  turn(face, p, 64, [[8.04, 6.58], [8.15, 6.58, joint], [8.15, 6.9, concrete],
    [7.94, 6.9, edge], [7.94, 6.85, joint], [0, 6.85, roof]])
  for (let i = 0; i < 64; i++) {
    const a = i * 5.625, b = a + 5.625
    // Pale reflected band under the roof lip. Keep the joint in shadow
    // and let the projecting sides of the fins catch the light at the turns.
    face([p(a, 8, 0), p(b, 8, 0), p(b, 8, 6.15), p(a, 8, 6.15)], 0x54615b, 9.375)
    face([p(a, 8, 6.15), p(b, 8, 6.15), p(b, 8, 6.6), p(a, 8, 6.6)], 0x768278, 9.375)
    face([p(a, 8.01, 6.1), p(b, 8.01, 6.1), p(b, 8.01, 6.17), p(a, 8.01, 6.17)], 0xbec2ab)
    fin(a, 8.11, 0, 6.58)
  }
  function fin(angle, r, base, h) {
    const left = angle - 0.27, right = angle + 0.27
    for (const t of [left, right]) {
      face([p(t, r, base), p(t, r - 0.14, base), p(t, r - 0.14, h), p(t, r, h)], 0xc8c6ae)
    }
    face([p(left, r, base), p(right, r, base), p(right, r, h), p(left, r, h)], 0x66665d)
  }
  // Two separate descending arcs, not a horizontal band. Sampled lower
  // silhouette on the west arc; repeat it on the less visible return.
  const hem = [5.98, 5.24, 4.88, 4.5, 3.87, 3.15, 2.53, 1.95, 1.69, 1.84, 2.43, 2.9]
  for (const west of [true, false]) {
    // Equal lengths along the flaring west run, not equal angles:
    // the arc length per degree grows approximately with the radius.
    const count = west ? 26 : 22
    const stations = Array.from({ length: count + 1 }, (_, i) => {
      const f = i / count
      const t = west ? (Math.sqrt(8.18 ** 2 + f * (11.37 ** 2 - 8.18 ** 2)) - 8.18) / 0.29 : 11 * f
      const u = Math.min(10, Math.floor(t))
      return {
        t, angle: (west ? 110 : -50) + 14.5 * t, r: 8.18 + 0.29 * t,
        top: 6.15 - 0.29 * t, low: hem[u] + (hem[u + 1] - hem[u]) * (t - u),
      }
    })
    for (let i = 0; i < count; i++) {
      const a = stations[i], b = stations[i + 1]
      const pair = (height, offset = 0) => [a, b].map(s =>
        p(s.angle, s.r + offset, typeof height === 'number' ? height : height(s)))
      function strip([l, r], [u, v], color, kind = 0, light = 1) {
        face([l, r, v, u], color, kind, light)
      }
      strip(pair(-0.3, -0.04), pair(0.67, -0.04), concrete)
      strip(pair(0.67, -0.04), pair(0.74, -0.04), joint)
      strip(pair(0.74, -0.04), pair(0.74, -0.15), 0xaca897)
      strip(pair(0.74, -0.15), pair(s => s.top, -0.15), 0x293d38, 9.375)
      fin(a.angle, a.r - 0.025, 0.74, a.top)
      if (west) {
        // Dark sloping lines read through the glass. The lower one meets
        // the sill; the upper one disappears behind the screen and returns.
        for (const y of [4.08, 2.66]) {
          const rail = s => y - 0.23 * s.t
          if (rail(a) > 0.74) strip(pair(rail, -0.12), pair(s => rail(s) + 0.105, -0.12), 0x18211f)
        }
      }
      const top = pair(s => s.top), low = pair(s => s.low)
      strip(top, [a, b].map(s => p(s.angle, 7.9, s.top)), 0xa49b8f)
      strip(low, top, 0xad947d, 0, 0.87 + 0.13 * Math.cos((a.angle - 165) * rad))
      // Raised joints and a turned lower edge, without a perforation texture.
      const band = s => Math.min(0.09, (s.top - s.low) * 0.3)
      strip(pair(s => s.top - band(s), 0.018), pair(s => s.top, 0.018), 0xccc5b3)
      strip(pair(s => s.low, 0.018), pair(s => s.low + band(s), 0.018), 0xe1d8c5)
      strip(pair(s => s.low, 0.018), pair(s => s.low, -0.15), 0x625449)
      face([p(a.angle, a.r + 0.024, a.low), p(a.angle + 0.42, a.r + 0.024, a.low),
        p(a.angle + 0.42, a.r + 0.024, a.top), p(a.angle, a.r + 0.024, a.top)], 0xc2ad94)
    }
    for (const s of [stations[0], stations[count]]) {
      face([p(s.angle, s.r, -0.3), p(s.angle, s.r, s.top),
        p(s.angle, 7.9, s.top), p(s.angle, 7.9, -0.3)], concrete)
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
