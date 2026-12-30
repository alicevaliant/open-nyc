import { rowFrame } from '../../row-frame.js'

const brick = 0xa15840, deep = 0x73392a, red = 0xb46d50, reveal = 0x512e27
const stone = 0xdbc398, clay = 0xb79777, bronze = 0x6c8670, glass = 0x293740

// The circular and vaulted reveals all run from the back plane z0 to z1.
function mould(f, x, y, r, w, z0, z1, color, full = false) {
  const count = full ? 24 : 12
  const point = (i, s, z) => [x + s * Math.cos(i * Math.PI / 12), y + s * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < count; i++) {
    const a = point(i, r, z1), b = point(i + 1, r, z1)
    f.face([a, point(i, r + w, z1), point(i + 1, r + w, z1), b], color, 0, i % 2 ? .97 : 1)
    f.face([a, b, point(i + 1, r, z0), point(i, r, z0)], color, 0, .66)
  }
}

function arch(f, x, y, r, top, z, tint, kind = 0) {
  const pt = (i) => [x + r * Math.cos(i * Math.PI / 12), top + r * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 12; i++) f.face([pt(i), pt(i + 1), [x, top, z]], tint, kind)
  f.face([[x - r, y, z], [x + r, y, z], pt(0), pt(12)], tint, kind)
}

function wheel(f, x, y, z, r) {
  mould(f, x, y, .194 * r, .058 * r, z, z + .07, stone, true)
  mould(f, x, y, .94 * r, .06 * r, z, z + .13, stone, true)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const p = (t, w) => [x + r * (Math.cos(a) * t + Math.sin(a) * w),
      y + r * (Math.sin(a) * t - Math.cos(a) * w), z + .088]
    for (const s of [-1, 1]) {
      f.face([p(.2, 0), p(.66, 0), p(.67, s * .038), p(.2, s * .027)], stone)
      f.face([p(.66, 0), p(.89, 0), p(.857, s * .104), p(.67, s * .038)], stone)
      f.face([p(.89, 0), p(.96, 0), p(.914, s * .28), p(.857, s * .104)], stone)
    }
  }
}

function lights(f, x, sill, top, r, lanes, z, louvres = false) {
  const { box } = f
  arch(f, x, sill, r, top, z + .03, louvres ? 0x283431 : glass, louvres ? 0 : 9.375)
  for (const [offset, color, out] of [[0, stone, .19], [.123, clay, .26], [.245, stone, .35]]) {
    mould(f, x, top, r + offset, .124, z, z + out, color)
    for (const sign of [-1, 1]) {
      const c = x + sign * (r + offset + .062)
      box(c - .062, sill, z, c + .062, top, z + out, color)
      box(c - .109, top - .237, z + out - .091, c + .109, top, z + out + .079, clay)
    }
  }
  box(x - r - .41, sill - .157, z, x + r + .41, sill, z + .374, stone)
  const w = r / lanes, spring = top - r * (louvres ? .82 : 1) - w * .78
  for (let i = 0; i < lanes; i++) {
    const a = x - r + 2 * w * i
    if (i) {
      box(a - .064, sill, z + .036, a + .064, spring, z + .206, stone)
      box(a - .107, spring - .14, z + .046, a + .107, spring, z + .25, clay)
    }
    mould(f, a + w, spring, w - .065, .078, z + .04, z + .177, stone)
  }
  if (louvres) {
    for (let y = sill + .175; y < spring; y += .237) {
      box(x - r, y, z + .05, x + r, y + .1, z + .126, bronze)
    }
    mould(f, x, top, r * .38, .123, z + .041, z + .21, stone, true)
  } else {
    wheel(f, x, top, z + .063, r)
    for (let i = 1; i <= 5; i++) {
      const y = sill + i * (spring - sill) / 6
      f.face([[x - r, y, z + .098], [x + r, y, z + .098], [x + r, y + .047, z + .098], [x - r, y + .047, z + .098]], 0x24272a)
    }
  }
}

function point(f, x, d, radius, base, neck, top, color) {
  const around = (i, y) => [x + radius * Math.cos(i * Math.PI / 4), y, -d + radius * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    f.face([around(i, base), around(i + 1, base), around(i + 1, neck), around(i, neck)], brick, 0, .85 + .13 * Math.sin(i * Math.PI / 4))
    f.face([around(i, neck), around(i + 1, neck), [x, top, -d]], color, 0, .9 + .13 * Math.sin(i * Math.PI / 4))
  }
}

function piers(f, x) {
  const { box } = f
  for (const [low, high, r, z] of [[-.53, 8.45, .865, 1.79], [8.45, 19.74, .81, 1.67], [19.74, 27.66, .649, 1.48]]) {
    box(x - r, low, -.328, x + r, high, z, low < 0 ? brick : red)
    box(x - r - .073, high - .23, -.329, x + r + .073, high - .068, z + .152, deep)
    box(x - r - .093, high - .068, -.331, x + r + .093, high, z + .186, stone)
    if (low < 0) {
      box(x - .303, 1.32, z, x + .303, 7.67, z + .03, deep)
      continue
    }
    const border = high - 1.94
    box(x - r - .041, border, 0, x + r + .041, border + .155, z + .19, clay)
    box(x - .323, border + .562, z, x + .323, high - .591, z + .04, reveal)
    box(x - .222, border + .562, z + .04, x + .323, high - .731, z + .074, brick)
    const base = low > 15 ? 19.96 : 13.55
    arch(f, x, base, .327, border - .743, z + .037, deep)
    arch(f, x + .044, base, .263, border - .847, z + .056, brick)
    if (low < 15) {
      box(x - .323, 9.21, z, x + .323, 12.74, z + .043, deep)
      box(x - .243, 9.21, z + .043, x + .323, 12.59, z + .067, brick)
      mould(f, x, 13.13, .328, .163, z + .019, z + .108, red, true)
      for (const sign of [-1, 1]) {
        const at = (a) => [x + .328 * Math.cos(a), 13.13 + sign * .328 * Math.sin(a), z + .014]
        for (let i = 0; i < 12; i++) f.face([at(i * Math.PI / 12), at((i + 1) * Math.PI / 12), [x, 13.13, z + .014]], deep)
      }
    }
  }
  point(f, x, -.931, .522, 27.64, 31.28, 33.31, stone)
}

function niche(f) {
  arch(f, 11.21, 20.93, .578, 22.74, .529, reveal)
  f.box(10.57, 20.82, .45, 11.85, 21.02, 1.24, stone)
  // Only the pale outline and projecting shelf resolve in the source.
  const tiers = [[21.02, .394], [21.87, .228], [22.16, .316], [22.28, .131], [22.47, .164], [22.63, .049]]
  const pt = (i, [y, r]) => [11.21 + r * Math.cos(i * Math.PI / 4), y, .879 + r * .591 * Math.sin(i * Math.PI / 4)]
  for (let k = 1; k < tiers.length; k++) {
    for (let i = 0; i < 8; i++) {
      const a = tiers[k - 1], b = tiers[k]
      f.face([pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b)], stone, 0, .84 + .16 * Math.cos(i * Math.PI / 4))
    }
  }
}

function tower(f) {
  const { face, box } = f
  box(7.46, -.59, -6.78, 15.09, 27.65, .483, brick)
  for (const x of [7.48, 15.11]) piers(f, x)
  // The crop ends on the crown of the lowest arch. Leave the opening in shade.
  arch(f, 11.23, .612, 1.746, 6.24, .509, reveal)
  mould(f, 11.23, 6.24, 1.746, .154, .49, .8, stone)
  for (const x of [9.41, 13.05]) box(x - .077, .61, .48, x + .077, 6.24, .8, clay)
  box(8.47, -.57, .483, 13.99, .63, 1.41, clay)
  box(8.36, -.57, 1.41, 14.1, .388, 1.777, clay)
  box(8.25, -.57, 1.777, 14.21, .174, 2.11, clay)
  lights(f, 11.195, 9.17, 16.865, 1.65, 3, .49)
  niche(f)
  for (let i = 0; i < 10; i++) {
    const x = 8.4 + i * .637
    arch(f, x, 25.33, .177, 26.297, .513, deep)
    if (i > 0) box(x - .392, 24.48, .491, x - .047, 25.15, .871, red)
  }
  for (const [x, y, z, r] of [[11.25, 25.103, .96, 3.6], [11.25, 27.43, .968, 3.6], [11.32, 37.142, .81, 2.975]]) {
    box(x - r, y, -.18, x + r, y + .146, z, deep)
    box(x - r, y + .146, -.18, x + r, y + .227, z + .071, clay)
  }
  box(8.26, 27.65, -6.129, 14.343, 37.36, .269, brick)
  for (const x of [8.48, 14.12]) {
    box(x - .433, 27.65, -6.18, x + .433, 37.37, .582, red)
    arch(f, x, 28.33, .197, 35.464, .603, deep)
    mould(f, x, 30.43, .176, .128, .622, .742, brick, true)
    box(x - .487, 37.156, -6.239, x + .487, 37.388, .742, clay)
    point(f, x, .286, .368, 37.36, 41.13, 42.96, stone)
  }
  box(8.9, 37.36, -5.596, 13.85, 44, -.163, brick)
  lights(f, 11.29, 27.67, 32.036, 1.601, 2, .27, true)
  lights(f, 11.32, 37.39, 40.223, 1.254, 2, -.162, true)
  for (const x of [9.01, 13.681]) {
    for (const d of [.414, 5.38]) point(f, x, d, .297, 37.389, 45.34, 46.48, stone)
  }
  for (const d of [.245, 5.592]) face([[8.9, 44, -d], [13.85, 44, -d], [11.375, 47, -d]], brick)
  for (const x of [8.9, 13.85]) {
    face([[x, 44, -.245], [x, 44, -5.592], [11.375, 47, -5.592], [11.375, 47, -.245]], bronze)
    face([[x, 44, -.245], [11.375, 47, -.245], [11.375, 47, .012], [x, 44, .012]], clay)
    face([[x, 43.63, -.245], [11.375, 46.63, -.245], [11.375, 46.63, .012], [x, 43.63, .012]], deep)
    face([[x, 44, .012], [x, 43.63, .012], [11.375, 46.63, .012], [11.375, 47, .012]], clay)
  }
}

export function draw(batch, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(batch, a, b, -.68)
  const { face, box } = f
  const e = (b[0] - a[0]) / f.length, g = (b[1] - a[1]) / f.length
  const ring = spec.ring.map(([x, z]) => [((x - a[0]) * e + (z - a[1]) * g) / (e * e + g * g),
    ((x - a[0]) * g - (z - a[1]) * e) / (e * e + g * g)])
  const roof = (x, d) => 24.882 - Math.max(.601 * (x - 11.36 - .004 * d), .597 * (11.36 + .004 * d - x))
  const ground = ([x, d]) => [x, -.6, -d]
  const top = ([x, d]) => [x, roof(x, d), -d]
  const front = [11.36, 0], rear = [11.55, 47.523]
  const right = [ring[2][0], 47.253]
  for (const [p, q] of [[ring[0], ring[11]], [ring[1], ring[2]], [ring[2], right], [right, ring[5]], [ring[10], ring[11]]]) {
    face([ground(p), ground(q), top(q), top(p)], brick, 0, .862)
  }
  for (const [p, q] of [[ring[0], front], [front, ring[1]]]) face([ground(p), ground(q), top(q), top(p)], brick)
  face([top(ring[0]), top(front), top(rear), top(ring[11])], 0x837d76)
  face([top(front), top(ring[1]), top(ring[2]), top(rear)], 0x766d61)
  face([top(ring[2]), top(right), top(rear)], 0x766d61)
  // The apse tapers below the nave ridge, not a vertical extrusion of the spire.
  const upper = ring.map(([x, d], i) => [x, i === 5 || i === 10 ? roof(x, d) : 19.03, -d])
  for (let i = 5; i < 10; i++) {
    face([ground(ring[i]), ground(ring[i + 1]), upper[i + 1], upper[i]], brick, 0, .84)
    face([upper[i], upper[i + 1], top(rear)], 0x837d76, 0, .831 + .061 * (i - 5))
  }
  point(f, 11.534, 45.91, 1.629, 22.885, 28.36, 37.83, bronze)
  for (const [d, end, height] of [[2.17, 5, 5.03], [5, 9, 20.72], [9, 13, 6.65], [13, 39, 3.92], [39, 47.11, 4.2]]) {
    box(ring[2][0], -.53, -end, ring[3][0], height, -d, brick)
    box(ring[2][0], height, -end, ring[3][0], height + .043, -d, 0x807974)
  }
  tower(f)
  for (const [x, sign] of [[1, 1], [21.58, -1]]) {
    box(x - .736, -.6, -.895, x + .736, 21.46, .744, red)
    point(f, x, .114, .733, 21.46, 23.42, 27.72, bronze)
    const win = x + sign * 3.53
    lights(f, win, 9.262, 15.491, 1.45, 2, .012)
    for (let i = 0; i < 6; i++) {
      const t = x + sign * (1.223 + i * .856), y = roof(t, 0)
      arch(f, t, y - 2.137, .259, y - 1.179, .041, deep)
    }
  }
}
