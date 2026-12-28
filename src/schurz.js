import { Batch } from './tiles.js'
import { rad, clamp } from './geo.js'
import { indexSurface } from './surfaces.js'
import plan from './schurz.json' with { type: 'json' }

// Grid metres from the park POI, east and downtown. Harbor/14-4826-6156:
// landcover 1081594062, steps 3090962380 & 8541867440, footway groups
// 450043130–150 and John Finley Walk 1081580020. Shore rows give downtown
// station & outer edge of deck. Heights are illustrative, easing back to
// flat tile grade at East End Avenue, E 84th and north of Hell Gate Lawn.
const { shore, trails } = plan
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad),
  base = -0.745
const iron = 0x23413e,
  stone = 0x968a7b,
  granite = 0xcabfa9,
  white = 0xfff5dc,
  bark = 0x644835
const unit = (t) => clamp(t, 0, 1)
const mix = (a, b, t) => a + (b - a) * t
const westEdge = (v) => -64 + Math.max(0, -v - 190) * 1.4
function bank(v) {
  const i = shore.findIndex(([z]) => z >= v)
  if (i < 1) return i === 0 ? shore[0][1] : shore.at(-1)[1]
  const [a, x] = shore[i - 1],
    [b, y] = shore[i]
  return mix(x, y, (v - a) / (b - a))
}
export function inSchurz(x, z) {
  if (x < 4920 || x > 5270 || z < -7050 || z > -6570) return false
  const u = c * (x - 5094) + s * (z + 6816),
    v = c * (z + 6816) - s * (x - 5094)
  return v >= -224 && v <= 226 && u >= westEdge(v) && u <= bank(v) + 1
}

export function schurz() {
  const m = new Batch()
  let seed = 1940
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, v, h]) =>
      m.vertex(5094 + c * u - s * v, h, -6816 + s * u + c * v, color, light, kind),
    )
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  const frame =
    (u, v, h, theta = 0) =>
    (a, b, y) => [
      u + Math.cos(theta) * a - Math.sin(theta) * b,
      v + Math.sin(theta) * a + Math.cos(theta) * b,
      h + y,
    ]
  const local = frame(0, 0, 0)
  const ring = (x, X, z, Z, h, p) => [p(x, z, h), p(x, Z, h), p(X, Z, h), p(X, z, h)]
  function box(x, X, z, Z, y, Y, color, p = local, kind = 0) {
    const hi = ring(x, X, z, Z, Y, p),
      lo = ring(x, X, z, Z, y, p)
    face(hi, color, 1.04, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], color, [0.95, 1, 0.74, 0.81][i], kind)
    }
  }
  const post = (x, z, r, y, Y, color, p = local, kind) =>
    box(x - r, x + r, z - r, z + r, y, Y, color, p, kind)
  function strip(a, b, width, height, color) {
    const [x, z, y] = a,
      [X, Z, Y] = b,
      theta = Math.atan2(Z - z, X - x)
    const p = frame(x, z, y, theta),
      q = frame(X, Z, Y, theta)
    const r = width / 2
    const side = (w, t) => [w(0, -r, t), w(0, r, t)]
    const [A, B] = side(p, height),
      [C, D] = side(q, height),
      [a0, b0] = side(p, 0),
      [c0, d0] = side(q, 0)
    face([A, B, D, C], color)
    face([B, b0, d0, D], color, 0.94)
    face([a0, A, C, c0], color, 0.72)
  }
  // Thin ironwork reads in both directions on the double-sided detail material.
  function rail([x, z, y], [X, Z, Y], h) {
    face(
      [
        [x, z, y + h],
        [x, z, y + h + 0.077],
        [X, Z, Y + h + 0.077],
        [X, Z, Y + h],
      ],
      iron,
    )
    face(
      [
        [x - 0.034, z, y + h + 0.077],
        [x + 0.034, z, y + h + 0.077],
        [X + 0.034, Z, Y + h + 0.077],
        [X - 0.034, Z, Y + h + 0.077],
      ],
      iron,
    )
  }
  function mound(u, v, h, w, d, r, color, n = 6, kind = 0) {
    const at = (i) => [
      u + w * Math.cos((i * 2 * Math.PI) / n),
      v + d * Math.sin((i * 2 * Math.PI) / n),
      h,
    ]
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1)
      face([a, [u, v, h + r], b], color, 0.9 + 0.21 * rand(), kind)
      face([a, b, [u, v, h - r]], color, 0.68 + 0.14 * rand(), kind)
    }
  }
  // Ridge above East End Avenue. Keep the south courts and playground at
  // grade. The ferry approach and the FDR portal are outside this mesh.
  function rise(u, v) {
    const river = 5.12 * unit((v + 224) / 51) * unit((226 - v) / 87)
    const hill = unit((v + 210) / 34) * unit((54 - v) / 25) * unit((u + 64) / 27)
    const west = unit((u - 8 - 3.5 * unit((v - 45) / 9) - 20 * unit((v - 94) / 9)) / 26)
    const meadow = hill * (4.15 + 1.9 * Math.exp(-((u + 14) ** 2 + (v - 6) ** 2) / 650))
    return base + mix(meadow, river, Math.max(west, unit((u - bank(v) + 18) / 8)))
  }
  let last
  for (const [v, right] of shore) {
    const left = westEdge(v)
    const row = [
      left,
      ...[-57, -50, -40, -32, -21, -10, 0, 8, 12, 16, 25, 31, 34, 43, 50].filter(
        (x) => x > left && x < right - 11,
      ),
      right - 10,
      right,
    ].map((x) => [x, v, rise(x, v)])
    if (last) {
      face([last[0], row[0], [left, v, -1.85], [last[0][0], last[0][1], -1.85]], stone)
      let i = 0,
        j = 0
      while (i < last.length - 1 || j < row.length - 1) {
        const a = last[i],
          b = row[j]
        const d =
          j === row.length - 1 || (i < last.length - 1 && last[i + 1][0] < row[j + 1][0])
            ? last[++i]
            : row[++j]
        face([a, b, d], 0x8caf52, 0.93 + 0.08 * rand(), 8)
      }
    }
    if (v === 226 || v === -224)
      for (let j = 1; j < row.length; j++)
        face([row[j - 1], row[j], [row[j][0], v, -1.85], [row[j - 1][0], v, -1.85]], stone)
    last = row
  }
  const query = indexSurface(m.pos, m.indices.slice())
  const ground = (u, v) => query(5094 + c * u - s * v, -6816 + s * u + c * v, base)
  const at = (x, z, h = 0) => [x, z, ground(x, z) + h]
  const paths = []
  function path(line, width, color = 0xd8c5a5) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i],
        l = Math.hypot(X - x, Z - z),
        dx = (X - x) / l,
        dz = (Z - z) / l
      paths.push([x, z, dx, dz, l, width / 2])
      const n = Math.ceil(l / 1.85)
      let prev
      for (let j = 0; j <= n; j++) {
        const t = mix(-0.35, l + 0.35, j / n)
        const [a, b] = [-width / 2, width / 2].map((k) =>
          at(x + t * dx - k * dz, z + t * dz + k * dx, 0.085),
        )
        if (prev) face([...prev, b, a], color, 1, -9)
        prev = [a, b]
      }
    }
  }
  for (const line of trails) path(line, 3.3)

  function lamp(x, z, y = ground(x, z)) {
    post(x, z, 0.19, y - 0.1, y + 0.43, iron)
    post(x, z, 0.075, y + 0.43, y + 3.38, iron)
    post(x, z, 0.17, y + 3.14, y + 3.27, iron)
    mound(x, z, y + 3.58, 0.275, 0.275, 0.46, 0xffe5a2, 6, 9)
    post(x, z, 0.24, y + 3.81, y + 3.91, iron)
    post(x, z, 0.05, y + 3.91, y + 4.12, iron)
  }
  function bench(x, z, angle) {
    const p = frame(x, z, ground(x, z), angle)
    for (const a of [-0.8, 0.8]) box(a - 0.06, a + 0.06, -0.22, 0.21, -0.18, 0.5, iron, p)
    for (const b of [-0.2, 0, 0.2]) box(-1.2, 1.2, b - 0.087, b + 0.087, 0.49, 0.56, 0x486550, p)
    for (const a of [-0.81, 0.81]) post(a, 0.235, 0.045, 0.5, 1.05, iron, p)
    for (const y of [0.69, 0.88]) box(-1.2, 1.2, 0.23, 0.31, y, y + 0.16, 0x526f56, p)
  }
  // John Finley Walk: continuous granite apron, dark four-bar parapet,
  // stone seawall and regularly spaced iron standards on the landward edge.
  for (let i = 1; i < shore.length; i++) {
    const [v, u] = shore[i - 1],
      [V, U] = shore[i],
      n = Math.ceil(Math.hypot(U - u, V - v) / 4.3)
    for (let j = 0; j < n; j++) {
      const point = (k, offset, h) => at(mix(u, U, k / n) + offset, mix(v, V, k / n), h)
      const a = point(j, 0, 0.11),
        b = point(j + 1, 0, 0.11)
      face([[a[0], a[1], -1.85], a, b, [b[0], b[1], -1.85]], stone, 0.82)
      face([a, point(j, -10, 0.11), point(j + 1, -10, 0.11), b], 0xd4c7b5, 1, -10)
      strip(point(j, -0.29, 0.11), point(j + 1, -0.29, 0.11), 0.6, 0.19, granite)
      for (const y of [0.46, 0.69, 0.92, 1.15]) rail(point(j, -0.29, 0), point(j + 1, -0.29, 0), y)
      const [x, z, h] = point(j, -0.29, 0.11)
      post(x, z, 0.077, h, h + 1.17, iron)
    }
  }
  for (let v = -204; v < 214; v += 22) {
    const angle = Math.atan2(2, bank(v + 1) - bank(v - 1))
    lamp(bank(v) - 1.3, v)
    const z = v === -72 || v === -28 ? v + 5 : v
    if (v >= -157 && v < 175 && Math.abs(v - 73) > 7 && Math.abs(v + 50) > 5)
      bench(bank(z) - 8.55, z, angle)
  }
  // Cherry Allée meets the foot of the Hoop Stairs at E 86th St.
  path(
    [
      [-65, 72],
      [-55, 72],
    ],
    7,
  )
  path(
    [
      [-55, 64],
      [8.8, 65.4],
    ],
    3.9,
  )
  path(
    [
      [-55, 80],
      [8.8, 78.6],
    ],
    3.9,
  )
  path(
    [
      [8.75, 65],
      [8.75, 79],
    ],
    4,
  )
  for (const x of [-61, -53, -38, -23, -8, 6])
    for (const z of [60.7, 83.4]) {
      lamp(x, z)
      if (x >= -53 && x < 0) bench(x + 3.6, z, z < 72 ? Math.PI : 0)
    }
  for (const z of [66.5, 77.5]) {
    post(-62, z, 0.53, base - 0.2, base + 1.33, stone)
    post(-62, z, 0.66, base + 1.33, base + 1.53, granite)
  }
  // Mirrored sweeping flights flank the raised garden. Treads follow the
  // sloping lawn, with short level landings and stepped masonry cheek walls.
  for (const sign of [-1, 1]) {
    const hoop = (i, r, y) => {
      const theta = mix(154, 25, i / 40) * rad
      return [21.3 + r * Math.cos(theta), 72 + sign * 1.18 * r * Math.sin(theta), y]
    }
    const level = (i) => base + 0.105 + 0.16 * Math.round(32 * unit((hoop(i, 13.7, 0)[0] - 9) / 24.5))
    for (let i = 0; i < 40; i++) {
      const h = level(i),
        H = level(i + 1)
      const inside = 11.65,
        outside = 15.75
      face(
        [hoop(i, inside, h), hoop(i, outside, h), hoop(i + 1, outside, h), hoop(i + 1, inside, h)],
        i % 2 ? 0xd1c2ab : granite,
      )
      for (const j of [inside, outside]) {
        const a = hoop(i, j, h)
        strip(hoop(i, j, h - 0.82), hoop(i + 1, j, H - 0.82), 0.52, 1.23, stone)
        strip(hoop(i, j, h + 0.41), hoop(i + 1, j, H + 0.41), 0.67, 0.13, granite)
        strip(hoop(i, j, h + 0.98), hoop(i + 1, j, H + 0.98), 0.072, 0.07, iron)
        if (i % 5 === 0) post(a[0], a[1], 0.055, h + 0.53, h + 1, iron)
      }
      if (h !== H)
        face(
          [
            hoop(i + 1, inside, h),
            hoop(i + 1, outside, h),
            hoop(i + 1, outside, H),
            hoop(i + 1, inside, H),
          ],
          stone,
          0.84,
        )
    }
  }
  box(32, 39, 64, 80, base + 3.53, base + 5.21, granite)
  path(
    [
      [39, 73],
      [55, 73],
    ],
    4.4,
  )
  // Low, layered flower drifts with occasional flowering heads.
  function bed(x, z, r, color) {
    const h = ground(x, z)
    mound(x, z, h + 0.26, r, r * 0.78, 0.64, rand() < 0.5 ? 0x588046 : 0x3c673c)
    for (let i = 0; i < 4; i++)
      mound(
        x + (rand() - 0.5) * r,
        z + (rand() - 0.5) * r,
        h + 0.78 + 0.23 * rand(),
        0.26,
        0.26,
        0.2,
        color,
        4,
      )
  }
  for (let i = 0; i < 27; i++) {
    const a = (2 * Math.PI * i) / 27
    bed(
      21.5 + 9 * Math.cos(a),
      72 + 10.7 * Math.sin(a),
      1.6,
      [0xf4ccda, 0xf0c656, 0xb296c8][Math.floor(i / 4) % 3],
    )
  }
  for (const [x, z] of [
    [49, -31],
    [52, 6],
    [41, -75],
    [21, 72],
  ]) {
    for (let i = 0; i < 6; i++)
      bed(x + (i - 2.5) * 1.1, z + Math.sin(i), 1.25, i % 2 ? 0xcf748b : 0xffe5c6)
  }

  // References: carlschurzparknyc.org/park-map and Wikimedia Commons
  // Gracie_East_front_summer_jeh.jpg and Gracie_Mansion_snow_jeh.jpg.
  // Gracie Mansion. The L in building 2668643170 is rotated a further
  // 39 degrees. Treat 2646223080 as part of the landscaped grounds;
  // the Conservancy map shows no second mansion. Appearance after LPC 0179
  // and the public exterior photographs above.
  const houseStart = m.indices.length
  const house = frame(-16, -113, 3.42, 39 * rad)
  const yellow = 0xf1d994,
    forest = 0x264d37,
    slate = 0x5e6363
  function facade(x, z, w, angle, bays, porch, door) {
    const p = (u, v, h) =>
      house(
        x + u * Math.cos(angle) - v * Math.sin(angle),
        z + u * Math.sin(angle) + v * Math.cos(angle),
        h,
      )
    for (const end of [-1, 1]) panel((end * w) / 2 - 0.09, (end * w) / 2 + 0.09, 0.25, 8, 0.026, white)
    panel(-w / 2, w / 2, 0.28, 0.51, 0.028, white)
    panel(-w / 2, w / 2, 7.78, 7.92, 0.035, white)
    // Flat trim in shallow relief on the clapboard, with dark folded shutters.
    function panel(a, b, y, Y, d, color) {
      face([p(a, d, y), p(b, d, y), p(b, d, Y), p(a, d, Y)], color)
    }
    for (let i = 0; i < bays; i++) {
      const t = w * ((i + 0.5) / bays - 0.5)
      for (const y of [1.29, 5.25]) {
        if (i === Math.floor(bays / 2) && door && y < 2) {
          panel(t - 1.2, t + 1.2, 0.77, 3.75, 0.035, white)
          panel(t - 0.66, t + 0.66, 0.78, 3.29, 0.06, forest)
          for (let j = 0; j < 12; j++) {
            const arc = (k) =>
              p(
                t + 0.68 * Math.cos((Math.PI * k) / 12),
                0.07,
                3.27 + 0.57 * Math.sin((Math.PI * k) / 12),
              )
            face([p(t, 0.07, 3.27), arc(j), arc(j + 1)], j % 2 ? 0x63818b : 0x7b969d)
          }
          for (const a of [-0.92, 0.92]) panel(t + a - 0.14, t + a + 0.14, 1.26, 3.28, 0.07, 0x60717c)
          continue
        }
        const h = y < 2 ? 2.28 : 1.88
        panel(t - 0.685, t + 0.685, y - 0.1, y + h + 0.11, 0.028, white)
        panel(t - 0.565, t + 0.565, y, y + h, 0.046, rand() < 0.5 ? 0x5e747a : 0x435a61)
        for (const k of [-1, 1]) {
          panel(t + k * 0.945 - 0.24, t + k * 0.945 + 0.24, y - 0.07, y + h + 0.05, 0.06, forest)
          panel(
            t + k * 0.945 - 0.21,
            t + k * 0.945 + 0.21,
            y + 0.49 * h,
            y + 0.49 * h + 0.062,
            0.075,
            0x466755,
          )
          panel(t + k * 0.19 - 0.018, t + k * 0.19 + 0.018, y, y + h, 0.062, white)
        }
        for (let j = 1; j < 4; j++)
          panel(t - 0.57, t + 0.57, y + (h * j) / 4 - 0.027, y + (h * j) / 4 + 0.027, 0.065, white)
      }
    }
    function fret(d, y, length, n) {
      panel(-length / 2, length / 2, y, y + 0.12, d, white)
      panel(-length / 2, length / 2, y + 0.8, y + 0.93, d, white)
      const seg = length / n
      for (let j = 0; j < n; j++) {
        const a = -length / 2 + j * seg,
          b = a + seg
        panel(a - 0.046, a + 0.046, y, y + 0.92, d, white)
        for (const k of [0, 1]) {
          const low = y + 0.07 + 0.71 * k,
            high = y + 0.78 - 0.71 * k
          face([p(a, d, low), p(b, d, high), p(b, d, high + 0.079), p(a, d, low + 0.079)], white)
        }
      }
    }
    fret(0.13, 8.38, w, bays * 3)
    if (!porch) return
    const r = w / 2 + 2.15
    box(-r, r, 0, 2.21, 0.03, 0.76, granite, p)
    box(-r, r, 0, 2.31, 4.39, 4.69, white, p)
    for (const k of [-1, 1]) {
      const a = k * 1.9,
        b = k * r
      panel(Math.min(a, b), Math.max(a, b), 0.83, 0.92, 1.9, white)
      panel(Math.min(a, b), Math.max(a, b), 1.5, 1.6, 1.9, white)
      for (let i = 0; i < Math.floor((r - 1.9) / 0.19); i++) {
        const t = k * (1.9 + 0.19 * i)
        panel(t - 0.029, t + 0.029, 0.92, 1.51, 1.9, white)
      }
    }
    face([p(-r, 0, 5.13), p(-r, 2.31, 4.69), p(r, 2.31, 4.69), p(r, 0, 5.13)], slate)
    fret(2.13, 4.72, 2 * r, bays * 3)
    for (let i = 0; i <= bays + 1; i++) {
      const u = mix(-r + 0.28, r - 0.28, i / (bays + 1))
      post(u, 1.93, 0.133, 0.76, 4.4, white, p)
      post(u, 1.93, 0.211, 4.11, 4.39, white, p)
      post(u, 1.93, 0.195, 0.75, 1.05, white, p)
    }
    if (door)
      for (let i = 0; i < 5; i++)
        box(-1.8, 1.8, 2.2 + i * 0.36, 2.56 + i * 0.36, -0.12, 0.76 - 0.15 * i, granite, p)
  }
  function wing(x, X, z, Z) {
    const u = (x + X) / 2,
      v = (z + Z) / 2
    box(x, X, z, Z, -1, 2.2, yellow, house)
    box(x, X, z, Z, 2.2, 8.13, yellow, house)
    box(x - 0.32, X + 0.32, z - 0.32, Z + 0.32, 7.99, 8.4, white, house)
    const corners = ring(x - 0.25, X + 0.25, z - 0.25, Z + 0.25, 8.4, house)
    const ridge = ring(u - 3, u + 3, v - 2, v + 2, 10.12, house)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([corners[i], corners[j], ridge[j], ridge[i]], slate, [0.91, 1, 0.78, 0.8][i])
    }
    face(ridge, slate)
  }
  wing(-9.2, 16.2, -15.8, 2.7)
  wing(-9.2, 5.7, 2.7, 23)
  facade(3.5, -15.8, 25.4, Math.PI, 7, true, true)
  facade(16.2, -6.55, 18.5, -Math.PI / 2, 5, true, true)
  facade(-9.2, -6.55, 18.5, Math.PI / 2, 5, false, false)
  facade(10.95, 2.7, 10.5, 0, 3, false, false)
  facade(-1.75, 23, 14.9, 0, 5, false, false)
  facade(5.7, 12.85, 20.3, -Math.PI / 2, 5, false, true)
  facade(-9.2, 12.85, 20.3, Math.PI / 2, 5, false, true)
  for (const [x, z] of [
    [-5, -12],
    [11, -12],
    [-5, -1],
    [11, -1],
    [-6, 7],
    [2, 18],
    [-6, 18],
  ]) {
    box(x - 0.54, x + 0.54, z - 0.4, z + 0.4, 8.82, 11.84, 0xab5f47, house)
    box(x - 0.65, x + 0.65, z - 0.5, z + 0.5, 11.6, 11.91, 0x87493a, house)
  }
  const houseEnd = m.indices.length
  // Carriage loop and border of the mansion grounds.
  path(
    [
      [-48, -104],
      [-22, -138],
      [-23, -145],
      [-29, -148],
      [-34, -146],
      [-42, -131],
      [-42, -124],
      [-37, -118],
    ],
    4.4,
  )
  const fenceStart = m.indices.length
  const fence = [
    [-45, -102],
    [-25, -88],
    [-5, -81],
    [20, -82],
    [34, -88],
    [29, -111],
    [40, -126],
    [43, -146],
    [36, -166],
    [25, -182],
    [9, -191],
    [-11, -178],
    [-22, -158],
    [-41, -148],
    [-49, -126],
    [-45, -107],
  ]
  for (let i = 1; i < fence.length; i++) {
    const [x, z] = fence[i - 1],
      [X, Z] = fence[i],
      n = Math.ceil(Math.hypot(X - x, Z - z) / 3.05)
    for (let j = 0; j < n; j++) {
      const a = at(mix(x, X, j / n), mix(z, Z, j / n), -0.1),
        b = at(mix(x, X, (j + 1) / n), mix(z, Z, (j + 1) / n), -0.1)
      strip(a, b, 0.35, 0.48, stone)
      post(a[0], a[1], 0.059, a[2] + 0.44, a[2] + 1.9, iron)
      for (const h of [0.62, 1.76]) rail(a, b, h)
    }
  }

  const fences = new Map([[fenceStart, m.indices.length]])

  // The walk index has one height per point. Keep the overpass and open
  // its parapets at the Peter Pan Circle crosswalk instead of a tunnel.
  path(
    [
      [1.7, -20.2],
      [1.9, -2.1],
    ],
    4.5,
  )
  for (const x of [-0.65, 4.2]) {
    for (let j = 0; j < 10; j++) {
      if (j >= 4 && j <= 6) continue
      const z = -20.1 + j * 1.81
      strip(at(x, z, -0.42), at(x, z + 1.81, -0.42), 0.47, 1.22, stone)
      strip(at(x, z, 0.8), at(x, z + 1.81, 0.8), 0.62, 0.16, granite)
    }
    for (const z of [-20, -2]) lamp(x, z)
  }
  // Small bronze garden focal point, left abstract rather than copying the sculpture.
  const pedestal = ground(21, -10)
  post(21, -10, 1.25, pedestal - 0.25, pedestal + 0.26, granite)
  post(21, -10, 0.72, pedestal + 0.26, pedestal + 1.51, stone)
  post(21, -10, 0.85, pedestal + 1.51, pedestal + 1.67, granite)
  mound(21, -10, pedestal + 2.47, 0.54, 0.35, 1.05, 0x45796b)
  for (const [x, z] of [
    [-62, -17],
    [-62, -10],
    [-45, -54],
    [-24, 29],
    [12, 20],
    [-59, -101],
    [-59, -94],
    [10, -48],
    [5, 109],
    [-39, 224],
  ])
    lamp(x, z)
  function tree(x, z, r) {
    const h = ground(x, z)
    post(x, z, Math.max(0.16, r * 0.034), h - 0.25, h + 0.7, bark)
    m.tree(5094 + c * x - s * z, h, -6816 + s * x + c * z, r * 3.25)
  }
  // Keep the pink blossoms of the paired cherry rows on the promenade.
  const cherries = []
  for (const x of [-50, -41, -32, -23, -14, -5])
    for (const z of [68.6, 75.4]) {
      const h = ground(x, z),
        r = 3.25
      post(x, z, r * 0.057, h - 0.25, h + 1.85 * r, bark)
      cherries.push([x, z, h, r])
    }
  for (let z = -193; z < 219; z += 13)
    for (let x = -61; x < 42; x += 12) {
      const u = x + 8 * rand(),
        v = z + 9 * rand()
      if (
        u > bank(v) - 16 ||
        (v > 124 && u > -51) ||
        (v > 49 && v < 94) ||
        (v < -85 && v > -143 && u > -43 && u < 39) ||
        (v < -175 && u < -16) ||
        (v > -44 && v < -30 && u < -49)
      )
        continue
      if (
        paths.some(([a, b, dx, dz, d, w]) => {
          const t = clamp((u - a) * dx + (v - b) * dz, 0, d)
          return Math.hypot(u - a - t * dx, v - b - t * dz) < w + 1.8
        })
      )
        continue
      tree(u, v, 3.4 + rand() * 2.4)
    }
  // Catbird Playground and multi-use courts. Keep the existing comfort
  // station visible on Polly Gordon Walk. Equipment layout is illustrative.
  const paint = (x, X, z, Z, y, color) => face(ring(x, X, z, Z, y, local), color)
  paint(-48, -3, 137, 209, base + 0.05, 0xc89168)
  paint(-44, -7, 142, 204, base + 0.07, 0x719d92)
  for (const [x, z] of [
    [-37, 150],
    [-31, 158],
    [-14, 192],
  ]) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) post(x + i, z + j, 0.087, base, base + 3.04, 0x355152)
    post(x, z, 1.1, base + 1.19, base + 1.34, 0xd3ae72)
    const edge = ring(x - 1.34, x + 1.34, z - 1.34, z + 1.34, base + 3, local)
    for (let k = 0; k < 4; k++)
      face([edge[k], edge[(k + 1) % 4], [x, z, base + 4.3]], 0x428385, 0.78 + 0.1 * k)
    strip([x + 1, z, base + 1.27], [x + 4, z, base + 0.08], 1, 0.08, 0xe4a044)
  }
  for (let x = -46; x < -12; x += 8) bench(x, 206, 0)
  for (let x = -46; x < -6; x += 10) tree(x, 134, 4.3)
  paint(10, 30, 139, 156, base + 0.06, 0x598d82)
  paint(10, 30, 164, 210, base + 0.06, 0xad775a)
  for (const z of [184, 192.5, 201]) {
    paint(14, 28, z, z + 6.7, base + 0.08, 0x507b8e)
    for (const x of [14, 21, 28]) paint(x, x + 0.12, z, z + 6.7, base + 0.1, white)
    for (const v of [z, z + 3.3, z + 6.6]) paint(14, 28, v, v + 0.1, base + 0.1, white)
    strip([21, z, base + 0.86], [21, z + 6.7, base + 0.86], 0.047, 0.05, white)
    for (const v of [z, z + 6.7]) post(21, v, 0.049, base, base + 0.91, iron)
  }
  // Dog runs on opposite sides of the transverse walk.
  for (const [x, z, r] of [
    [17.5, 109.2, 9],
    [41.9, 135.5, 6],
  ]) {
    const p = (i) =>
      at(x + 1.23 * r * Math.cos((i * Math.PI) / 14), z + r * Math.sin((i * Math.PI) / 14), 0.1)
    for (let i = 0; i < 28; i++) {
      const a = p(i),
        b = p(i + 1)
      face([a, b, at(x, z, 0.12)], 0xc49d78)
      if (i === 8 || i === 9) continue
      const start = m.indices.length
      post(a[0], a[1], 0.045, a[2] - 0.13, a[2] + 1.31, iron)
      for (const h of [0.14, 0.66, 1.23]) rail(a, b, h)
      fences.set(start, m.indices.length)
    }
  }
  const end = m.indices.length
  for (const [x, z, h, r] of cherries) {
    const color = 0xe9b8b6
    mound(x, z, h + 2 * r, r, r, 1.25 * r, color, 8)
    for (const k of [-1, 1])
      mound(x + 0.59 * k * r, z + 0.43 * k * r, h + 1.82 * r, r * 0.68, r * 0.72, r * 0.82, color)
  }
  const packed = m.pack()
  // Do not turn the veranda roof or tree canopies into walking ground.
  const walk = []
  for (let i = 0; i < end; i += 3) {
    if (fences.has(i)) {
      i = fences.get(i) - 3
      continue
    }
    const a = m.indices[i],
      b = m.indices[i + 1],
      d = m.indices[i + 2]
    if (
      i >= houseStart &&
      i < houseEnd &&
      Math.max(m.pos[3 * a + 1], m.pos[3 * b + 1], m.pos[3 * d + 1]) > 6
    )
      continue
    walk.push(a, b, d)
  }
  packed.walkIndex = new Uint32Array(walk)
  return packed
}
