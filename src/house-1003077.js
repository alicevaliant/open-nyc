import { rowFrame } from './row-frame.js'

const brick = 0x995747, mortar = 0xc9957b, ash = 0x93776a, shadow = 0x70544a
const trim = 0xe5e0d4, pale = 0xfff8e9, gray = 0xb3aaa0, iron = 0x343438, slate = 0x494c55
// Existing street furniture and retail overlay own the entire ground floor.
const openings = [
  [0.95, 5.64, 1.97, 7.7], [3.34, 5.67, 4.32, 7.73], [5.67, 5.67, 6.65, 7.7]]

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

// Depth section clipped to the two skewed party walls and the rear L.
function roof({ face, length }) {
  const left = d => 0.594 * d / 16.308
  const right = d => length + (8.559 - length) * d / 21.168
  const wall = (a, b, base = -1.2) => face([[a[0], base, a[2]], [b[0], base, b[2]], b, a], ash)
  const section = [[0, 8.88], [4.35, 12.29], [6.74, 13.04], [9, 12.15], [12.94, 9.04]]
  let p, q
  for (const [d, h] of section) {
    const l = [left(d), h, -d], r = [right(d), h, -d]
    if (p) {
      face([p, q, r, l], d < 5 ? slate : 0x54535a)
      wall(p, l)
      wall(q, r)
    }
    p = l
    q = r
  }
  // A high patch at the left rear falls away sharply to the low rear deck.
  const a = [0.594, 9.44, -16.308], b = [3.17, 9.44, -16.338]
  const c = [5.319, 5.34, -16.362], e = [5.265, 4.78, -21.087], g = [8.559, 4.78, -21.168]
  const at = ([x, , z], h) => [x, h, z]
  const j = [3.17, 9.44, -12.94], k = at(p, 9.44), n = [right(16.362), 5.34, -16.362]
  face([p, [3.17, 9.04, -12.94], j, k], ash)
  face([k, j, b, a], slate)
  wall(k, a)
  wall(a, b)
  wall(j, b)
  wall([3.17, 9.04, -12.94], q, 5.34)
  face([at(j, 5.34), at(q, 5.34), n, at(b, 5.34)], slate)
  wall(at(b, 5.34), c)
  wall(at(q, 5.34), n)
  face([c, n, at(n, 4.78), at(c, 4.78)], shadow)
  face([at(c, 4.78), at(n, 4.78), g, e], 0x686565)
  wall(at(c, 4.78), e)
  wall(e, g)
  wall(g, at(n, 4.78))
}

function masonry(f) {
  const levels = new Set([-1.2, 1.04, 8.88])
  for (const [, y, , h] of openings) { levels.add(y); levels.add(h) }
  for (let i = 1; i < 98; i++) levels.add(1.04 + i * 0.08)
  const sorted = [...levels].sort((a, b) => a - b)
  for (let i = 1; i < sorted.length; i++) {
    const y = sorted[i - 1], h = sorted[i], row = Math.floor((y - 1.04) / 0.08 + 0.001)
    if (h - y < 0.0001) continue
    const cuts = [0, f.length]
    for (const [l, sill, r, head] of openings) if (y >= sill && h <= head) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j], r = cuts[j + 1]
      if (h <= 1.04) { panel(f, l, y, r, h, 0, ash); continue }
      const bed = h - y > 0.04 ? 0.01 : 0
      panel(f, l, y, r, h - bed, 0, [brick, 0xa65e4e, 0x965043, 0x985545, 0xa15a49][(row + j) % 5])
      if (bed) panel(f, l, h - bed, r, h, 0, mortar)
      for (let x = 0.109 * (row % 2); x < r - 0.02; x += 0.218) {
        if (x > l + 0.01) panel(f, x, y, x + 0.009, h - bed, 0.004, mortar)
      }
    }
  }
  f.box(7.305, 4.6, 0, 7.375, 8.84, 0.09, iron)
  f.box(0, 8.77, -0.03, f.length, 8.88, 0.155, iron)
  f.box(0, 8.88, -0.02, f.length, 8.92, 0.16, gray)
}

function opening(f, hole) {
  const { face, box } = f, [l, y, r, h] = hole, mid = (r + l) / 2
  const z = -0.17
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4]
    face([[...p, 0], [...q, 0], [...q, z], [...p, z]], trim, 0, [0.83, 0.62, 0.51, 0.75][i])
  }
  panel(f, l, y, r, h, z, 0x6b8490, 9.375)
  box(l - 0.071, h, -0.1, r + 0.071, h + 0.205, 0.096, trim)
  box(l - 0.079, y - 0.117, z, r + 0.079, y, 0.135, gray)
  for (const a of [l, r - 0.047]) box(a, y, z, a + 0.047, h, z + 0.062, trim)
  const rail = (h + y) / 2
  box(mid - 0.013, y, z, mid + 0.013, h, z + 0.032, pale)
  box(l, rail - 0.03, z, r, rail + 0.03, z + 0.074, gray)
  // Two raised arcs on the small pale lintel tablet.
  for (const x of [(mid + l) / 2, (mid + r) / 2]) {
    const p = (t, offset) => [x + (r - l) * t / 4, h + 0.048 + 0.068 * t * t + offset, 0.103]
    for (let i = -4; i < 4; i++) {
      const a = i / 4, b = (i + 1) / 4
      face([p(a, 0), p(b, 0), p(b, 0.017), p(a, 0.017)], gray)
    }
  }
}

function dormer(f, x) {
  const { box, face } = f
  const z = -0.385, y = 9.49, spring = 10.66
  panel(f, x - 0.59, 9.12, x + 0.59, 11.01, z, trim)
  face([[x - 0.59, 11.01, z], [x + 0.59, 11.01, z], [x, 11.34, z]], pale)
  for (const sign of [-1, 1]) {
    const a = x + 0.59 * sign, r = x + 0.665 * sign
    face([[a, 9.12, z], [a, 11.01, z], [a, 11.01, -2.735]], trim)
    for (let j = 1; j < 11; j++) {
      const h = 9.14 + 0.166 * j, t = a + sign * 0.004
      face([[t, h, z], [t, h, (8.88 - h) / 0.784], [t, h + 0.014, (8.866 - h) / 0.784], [t, h + 0.014, z]], gray)
    }
    face([[x, 11.37, -0.262], [r, 11.017, -0.262], [r, 11.017, -2.763], [x, 11.37, -3.27]], slate)
    face([[x, 11.37, -0.262], [r, 11.017, -0.262], [r, 10.96, -0.262], [x, 11.313, -0.262]], pale)
    box(a - 0.057, 9.21, z, a + 0.057, 11.02, z + 0.055, pale)
  }
  panel(f, x - 0.356, y, x + 0.356, spring, z + 0.007, 0x78949e, 9.375)
  const arc = (i, r, d) => [x + r * Math.cos(i * Math.PI / 16), spring + r * Math.sin(i * Math.PI / 16), d]
  for (let i = 0; i < 16; i++) {
    face([[x, spring, z + 0.007], arc(i, 0.356, z + 0.007), arc(i + 1, 0.356, z + 0.007)], 0x78949e, 9.375)
    face([arc(i, 0.356, z + 0.025), arc(i, 0.396, z + 0.025), arc(i + 1, 0.396, z + 0.025), arc(i + 1, 0.356, z + 0.025)], pale)
  }
  box(x - 0.014, y, z, x + 0.014, 11, z + 0.035, pale)
  box(x - 0.36, 10.13, z, x + 0.36, 10.192, z + 0.052, trim)
  box(x - 0.432, y - 0.059, z, x + 0.432, y, z + 0.08, pale)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f)
  masonry(f)
  for (const hole of openings) opening(f, hole)
  for (const x of [2.43, 5.15]) dormer(f, x)
}
