import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0xa74c37, shadow = 0x73382b, stone = 0xc19978, key = 0xd5b390
const roof = 0x433f3f, dark = 0x252323, copper = 0x80ac99, wood = 0x823134

function nave({ face, box, length }, { ring, fit }) {
  const [x, z] = ring[0]
  const u = (ring[5][0] - x) * TILE / 4096 / length
  const v = (ring[5][1] - z) * TILE / 4096 / length
  const p = ring.map(([a, b]) => [
    ((a - x) * u + (b - z) * v) * TILE / 4096,
    ((b - z) * u - (a - x) * v) * TILE / 4096,
  ])
  const [h, slope, start, drift] = fit.ridge
  const ridge = z => [start - z * drift, h, z]
  const eave = ([x, z]) => [x, h - slope * Math.abs(x - ridge(z)[0]), z]
  const foot = ([x, , z]) => [x, -1.4, z]
  const wall = (a, b) => face([foot(a), foot(b), b, a], shadow)
  const left = eave([0.08, -0.88]), right = eave([20.665, -0.85])
  const rearLeft = eave(p[9]), rearRight = eave(p[8])
  const peak = ridge(-0.85), back = ridge(-46.61)
  face([left, peak, back, rearLeft], roof, 5)
  face([peak, right, rearRight, back], roof, 5)
  // The inset front screen rises beyond the nave slopes; return its sides to the towers.
  for (const j of [1, 3]) wall([p[j][0], 15.25, p[j][1]], [p[j + 1][0], 15.25, p[j + 1][1]])
  wall(left, rearLeft)
  wall(right, rearRight)
  wall(rearLeft, back)
  wall(back, rearRight)
  // At the crossing the scan rises above the two nave slopes.
  box(9.4, 15.6, -37.2, 15.45, 18.83, -31.6, roof, 5)
  function annex(outline, y) {
    const pts = outline.map(([a, b]) => [a, y, b])
    pts.forEach((a, i) => wall(a, pts[(i + 1) % pts.length]))
    const ix = earcut(outline.flat())
    for (let j = 0; j < ix.length; j += 3)
      face(ix.slice(j, j + 3).map(k => pts[k]), roof, 5)
  }
  annex([p[15], ...p.slice(16), [1.12, -39.35]], 11.75)
  annex([p[14], ...p.slice(10, 14).reverse(), [1.12, -39.35]], 7.19)
}

function front(f, silhouette) {
  const { face, box } = f
  const wall = [...silhouette], holes = []
  function panel(l, b, r, t, z, color, kind = 0) {
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
  }
  function arch(x, b, top, radius, border, door = false) {
    const h = top - border - radius, l = x - radius, r = x + radius
    const n = radius < 0.7 ? 7 : 11
    const loop = [[l, b], [r, b], [r, h]]
    const at = (i, delta, z) => {
      const a = i * Math.PI / n
      return [x + (radius + delta) * Math.cos(a), h + (radius + delta) * Math.sin(a), z]
    }
    const glass = door ? dark : radius < 0.7 ? 0xb0a799 : 0x686967
    for (let i = 0; i < n; i++) {
      loop.push(at(i + 1, 0, 0).slice(0, 2))
      face([[x, h, -0.3], at(i, 0, -0.3), at(i + 1, 0, -0.3)], glass, door ? 0 : 9.375)
      const end = i + 0.974, depth = 0.145 + 0.028 * (i % 2)
      const block = z => [at(i, 0, z), at(end, 0, z), at(end, border, z), at(i, border, z)]
      const trim = block(depth), base = block(0)
      face(trim, i % 2 ? stone : key)
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        face([trim[j], trim[k], base[k], base[j]], stone, 0, j ? 0.78 : 0.52)
      }
    }
    holes.push(wall.length)
    wall.push(...loop)
    loop.forEach((a, i) => {
      const c = loop[(i + 1) % loop.length]
      face([[...a, 0], [...c, 0], [...c, -0.3], [...a, -0.3]], shadow)
    })
    panel(l, b, r, h, -0.3, glass, door ? 0 : 9.375)
    for (const u of [l - border, r]) {
      box(u, b, -0.02, u + border, h, 0.041, stone)
      const count = Math.ceil((h - b) / 1.1)
      for (let i = 0; i < count; i++) {
        const t = h - i * (h - b) / count
        box(u - 0.039, t - 0.18, 0.03, u + border + 0.039, t, 0.17, key)
      }
    }
    if (door) {
      panel(l, b, r, h, -0.25, 0x160f0e)
      box(l, h - 0.29, -0.3, r, h, -0.07, dark)
      box(l + 0.05, b, -0.29, x + 0.05, h - 0.29, -0.12, wood)
      for (let col = 0; col < 2; col++) for (let row = 0; row < 4; row++) {
        const u = l + 0.15 + col * 0.57, t = b + 0.16 + row * 0.58
        panel(u, t, u + 0.46, t + 0.49, -0.108, 0x5c1a1e)
        panel(u + 0.04, t + 0.045, u + 0.42, t + 0.445, -0.096, wood)
      }
      box(x - 0.05, b + 0.95, -0.12, x, b + 1.24, -0.05, key)
    } else {
      box(l - border - 0.04, b - 0.16, -0.31, r + border + 0.04, b, 0.24, stone)
      for (const y of [h, h - 1.13, h - 2.26]) {
        if (y > b + 0.12) box(l, y, -0.31, r, y + 0.056, -0.2, dark)
      }
      if (radius > 0.8) box(x - 0.025, b, -0.31, x + 0.025, h, -0.19, dark)
    }
  }
  function finish() {
    const ix = earcut(wall.flat(), holes)
    for (let j = 0; j < ix.length; j += 3)
      face(ix.slice(j, j + 3).map(k => [...wall[k], 0]), brick)
    box(0, 7.18, -0.03, f.length, 7.38, 0.22, stone)
    for (let x = 0.17; x < f.length - 0.1; x += 0.71)
      box(x, 7.05, 0, x + 0.17, 7.18, 0.16, stone)
  }
  return { arch, finish }
}

// Each octagon has a broad face towards Grand Street, not a corner.
function steeple({ face, box, length }) {
  const x = length / 2
  function pt(i, y, r) {
    const a = Math.PI * (i - 0.5) / 4
    return [x + r * Math.sin(a), y, -2.5 + r * Math.cos(a)]
  }
  const profile = [[16.7, 2.45], [17.22, 2.26], [20.9, 2.26], [21.18, 2.55],
    [21.3, 2.55], [30.65, 0.8], [30.78, 0.94], [31.25, 0.94], [32.86, 0.11]]
  for (let i = 0; i < 8; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      const color = [roof, copper, brick, dark, copper, roof, dark, copper, roof][j]
      // Keep the dark spire facing; the roof material would substitute a pale membrane.
      face([pt(i, ...a), pt(i + 1, ...a), pt(i + 1, ...b), pt(i, ...b)], color,
        0, 0.84 + 0.08 * (i % 3))
      if (j === 5 || j === 8) {
        const [y, r] = a, [t, s] = b
        face([pt(i - 0.026, y, r + 0.045), pt(i + 0.026, y, r + 0.045),
          pt(i + 0.026, t, s + 0.045), pt(i - 0.026, t, s + 0.045)], copper)
      }
    }
    // Round-headed louvres on each belfry face.
    const panel = (dx, y, out = 0) => {
      const a = i * Math.PI / 4, r = 2.26 * Math.cos(Math.PI / 8) + out
      return [x + r * Math.sin(a) + dx * Math.cos(a), y, -2.5 + r * Math.cos(a) - dx * Math.sin(a)]
    }
    face([panel(-0.53, 17.82, 0.02), panel(0.53, 17.82, 0.02),
      panel(0.53, 20.01, 0.02), panel(-0.53, 20.01, 0.02)], dark)
    const arc = (k, r) => panel(r * Math.cos(k * Math.PI / 7), 20.01 + r * Math.sin(k * Math.PI / 7), 0.03)
    for (let k = 0; k < 7; k++) {
      face([panel(0, 20.01, 0.03), arc(k, 0.53), arc(k + 1, 0.53)], dark)
      face([arc(k, 0.53), arc(k, 0.71), arc(k + 1, 0.71), arc(k + 1, 0.53)], k % 2 ? stone : shadow)
    }
    for (let t = 17.84; t <= 20.08; t += 0.31)
      face([panel(-0.53, t, 0.12), panel(0.53, t, 0.12), panel(0.53, t + 0.07, 0.03), panel(-0.53, t + 0.07, 0.03)], stone)
  }
  box(x - 0.068, 32.81, -2.56, x + 0.068, 34.46, -2.44, copper)
  box(x - 0.46, 33.92, -2.59, x + 0.46, 34.08, -2.41, copper)
}

function tower(f) {
  const { face, box, length: w } = f, x = w / 2
  const skin = front(f, [[0, -1.4], [w, -1.4], [w, 16.19], [0, 16.19]])
  skin.arch(x, 2.87, 6.03, 0.82, 0.33)
  skin.arch(x, 7.38, 11.23, 0.86, 0.34)
  skin.arch(x, 12.95, 14.89, 0.88, 0.34)
  skin.finish()
  for (const u of [0, w]) face([[u, -1.4, 0], [u, -1.4, -5.28], [u, 16.19, -5.28], [u, 16.19, 0]], brick, 0, 0.83)
  face([[0, -1.4, -5.28], [w, -1.4, -5.28], [w, 16.19, -5.28], [0, 16.19, -5.28]], shadow)
  for (let u = 0.1; u < w; u += 0.41) box(u, 15.85, -0.02, u + 0.17, 16.23, 0.41, dark)
  box(-0.32, 16.19, -5.38, w + 0.32, 16.44, 0.57, dark)
  const rim = [[-0.32, 0.57], [w + 0.32, 0.57], [w + 0.32, -5.38], [-0.32, -5.38]]
  for (const [i, [a, b]] of rim.entries()) {
    const [c, d] = rim[(i + 1) % 4]
    const high = (u, v) => [x + (u - x) * 0.63, 17.4, -2.5 + (v + 2.5) * 0.63]
    face([[a, 16.44, b], [c, 16.44, d], high(c, d), high(a, b)], roof)
  }
  box(x - 1.89, 17.28, -4.36, x + 1.89, 17.41, -0.58, roof, 5)
  steeple(f)
}

function portals(f) {
  const { length: w, box, face } = f, x = w / 2
  const skin = front(f, [[0, -1.4], [w, -1.4], [w, 15.21], [x, 18.82], [0, 15.21]])
  for (const u of [x - 3.81, x, x + 3.81]) {
    skin.arch(u, 1.55, 6.04, 1.23, 0.45, true)
    skin.arch(u, 7.38, 12.22, 1.09, 0.36)
  }
  skin.arch(x, 13.53, 16.13, 0.49, 0.19)
  for (const u of [x - 1.35, x + 1.35]) skin.arch(u, 13.53, 15.05, 0.35, 0.2)
  skin.finish()
  for (const dir of [-1, 1]) {
    const p = (k, dy, z) => [x + dir * k * x, 18.82 - 3.61 * k + dy, z]
    face([p(0, 0, -0.43), p(1, 0, -0.43), p(1, -3.3, -0.43), p(0, -3.3, -0.43)], brick)
    face([p(0, 0, 0.25), p(1, 0, 0.25), p(1, 0, -0.43), p(0, 0, -0.43)], roof)
    face([p(0, -0.29, 0.25), p(1, -0.29, 0.25), p(1, -0.55, 0), p(0, -0.55, 0)], dark)
    face([p(0, 0, 0.25), p(1, 0, 0.25), p(1, -0.29, 0.25), p(0, -0.29, 0.25)], dark)
    face([p(0, 0, 0.26), p(1, 0, 0.26), p(1, -0.066, 0.26), p(0, -0.066, 0.26)], copper)
    for (let j = 0; j < 14; j++) {
      const k = j / 14
      face([p(k, -0.29, 0.19), p(k + 0.03, -0.29, 0.19), p(k + 0.03, -0.48, 0.19), p(k, -0.48, 0.19)], roof)
    }
  }
  for (let i = 0; i < 9; i++) {
    const near = 0.94 + i * 0.29
    box(0.15, -0.49, i ? near - 0.29 : -0.31, w - 0.15, 1.55 * (1 - i / 9), near, 0xb3a68b)
  }
  for (const u of [0.33, x - 2.09, x - 1.77, x + 1.77, x + 2.09, w - 0.33]) {
    for (const [z, h] of [[0.64, 1.55], [3.16, 0.17]]) box(u - 0.026, h - 0.12, z, u + 0.026, h + 0.87, z + 0.049, dark)
    for (const dx of [-0.025, 0.025]) face([[u + dx, 2.35, 0.64], [u + dx, 2.43, 0.64],
      [u + dx, 1.06, 3.21], [u + dx, 0.98, 3.21]], dark)
  }
}

export function draw(batch, spec) {
  const frame = (i, j) => rowFrame(batch, spec.ring[i], spec.ring[j], -0.68)
  nave(frame(0, 5), spec)
  portals(frame(2, 3))
  tower(frame(0, 1))
  tower(frame(4, 5))
}
