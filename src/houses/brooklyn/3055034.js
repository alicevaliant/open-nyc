import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { sweptRail, turned } from '../../kit/profiles.js'
import { TILE } from '../../geo.js'

// Caroline Ladd Pratt House. Front faces Clinton Avenue, right is south.
const buff = 0x8f7b6e, deep = 0x51443e, mortar = 0x9f8a7a, pale = 0xe9dcbf
const stone = 0xd4c7ac, shade = 0x9e927b, iron = 0x302e30, bronze = 0x49645b
const tile = 0x9f5447, pine = 0xbd8b51, eave = 11.92
function wall(f, cuts, detailed, archCut) {
  const { length: w, box, face } = f
  const openings = archCut ? [...cuts, archCut] : cuts
  const rows = [...new Set([-1.38, 0.51, eave, ...openings.flatMap(([, y, , h]) => [y, h])])]
    .sort((a, b) => a - b)
  for (let i = 1; i < rows.length; i++) {
    const b = rows[i - 1], t = rows[i], edges = [0, w]
    for (const [l, y, r, h] of openings) if (b >= y && t <= h) edges.push(l, r)
    edges.sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      panel(f, l, b, r, t, 0, t <= 0.51 ? shade : buff)
      if (!detailed || t <= 0.51) continue
      for (let k = Math.ceil(b / 0.098); k * 0.098 + 0.014 < t; k++)
        panel(f, l, k * 0.098, r, k * 0.098 + 0.014, 0.016, mortar)
    }
  }
  for (const [l, y, r, h] of cuts) {
    const pts = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const p = pts[i], q = pts[(i + 1) % 4]
      face([[...p, 0], [...q, 0], [...q, -0.216], [...p, -0.216]], deep)
    }
    panel(f, l, y, r, h, -0.21, y < 2 ? 0x423b38 : 0x657384, y > 8 ? 9.375 : 9.25)
    for (const x of [l, r - 0.065]) panel(f, x, y, x + 0.065, h, -0.158, iron)
    for (const a of [y, y + 0.59 * (h - y), h - 0.061])
      panel(f, l, a, r, a + 0.061, -0.148, iron)
    if (y > 8) panel(f, (l + r) / 2 - 0.024, y, (l + r) / 2 + 0.024, h - 0.57, -0.152, iron)
  }
  for (const [y, h, z, tint] of [[0.46, 0.59, 0.116, stone], [4.37, 4.52, 0.13, shade],
    [4.52, 4.64, 0.19, pale], [4.64, 5.04, 0.123, stone], [5.04, 5.17, 0.21, pale],
    [9.005, 9.15, 0.129, pale], [10.74, 11.05, 0.14, stone], [11.05, 11.18, 0.22, pale],
    [11.18, 11.51, 0.152, shade], [11.51, 11.67, 0.37, stone], [11.67, eave, 0.42, bronze]])
    box(-z * 0.26, y, -0.038, w + z * 0.26, h, z, tint)
  const count = Math.round(w / 0.39)
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * w / count
    box(x - 0.097, 11.255, 0.14, x + 0.097, 11.51, 0.339, pale)
  }
}

function arch(f, x, y, spring, radius, rise, back, color, top) {
  const { box } = f
  const l = x - radius, r = x + radius
  // Only the garden arches are glazed openings. The Clinton boarding
  // sits just proud of the wall, behind the stone archivolt.
  const kind = top ? 9.25 : 0
  panel(f, l, y, r, spring, back, color, kind)
  archHead(f, { x, spring, radius, rise, segments: 16 }, ({ fan, band, spandrel }) => {
    if (top) spandrel(top, buff)
    fan(back, color, kind)
    band(0, back, 0, 0.154, shade)
    band(0, 0.154, 0.153, 0.154, stone)
    band(0.153, 0.154, 0.196, 0.187, pale)
    band(0.196, 0.187, 0.196, 0, shade)
  })
  if (top) {
    box(l, y - 0.09, back, r, y, 0.165, stone)
  }
  for (const a of [l - 0.19, r]) box(a, y - 0.09, top ? back : -0.02, a + 0.19, spring, 0.176, stone)
  box(x - 0.117, spring + rise - 0.044, 0.049, x + 0.117, spring + rise + 0.231, 0.234, pale)
}

function oculus(f, x) {
  const y = 3.69
  roundel(f, { x, y, segments: 24 }, ({ disc, radial }) => {
    disc(0.384, 0.066, 0x59655b)
    radial(0.384, 0.066, 0.413, 0.16, shade)
    radial(0.413, 0.16, 0.49, 0.139, pale)
    radial(0.49, 0.139, 0.49, 0, shade)
  })
  for (const s of [-1, 1]) {
    const a = x + s * 0.45, b = y + s * 0.45
    f.box(a - 0.061, y - 0.086, 0.05, a + 0.061, y + 0.086, 0.218, stone)
    f.box(x - 0.093, b - 0.058, 0.05, x + 0.093, b + 0.058, 0.211, stone)
  }
}

function scroll(f, x, y) {
  roundel(f, { x, y, segments: 8 }, ({ disc, radial }) => {
    disc(0.039, 0.343, shade)
    radial(0.039, 0.343, 0.083, 0.371, pale)
    radial(0.083, 0.371, 0.083, 0.248, stone)
  })
}

function crest(f) {
  // The pale centre narrows towards the lintel; broad curled ears
  // above it nearly touch the attic sill. Omit the unreadable carving.
  const x = 5.18
  roundel(f, { x, y: 8.456, scaleX: 0.75, segments: 16 }, ({ disc, radial }) => {
    disc(0.22, 0.327, stone)
    radial(0.22, 0.327, 0.285, 0.283, pale)
    radial(0.285, 0.283, 0.33, 0.202, shade)
    radial(0.33, 0.202, 0.33, 0, stone)
  })
  const edge = [[0.092, 8, 0.152], [0.264, 8.42, 0.175], [0.423, 8.64, 0.185], [0.317, 8.825, 0.312]]
  for (const s of [-1, 1]) {
    for (let i = 1; i < edge.length; i++) {
      const [a, y, z] = edge[i - 1], [b, h, d] = edge[i]
      const u = x + s * a, v = x + s * b
      f.face([[x, y, z], [u, y, z], [v, h, d], [x, h, d]], stone)
      f.face([[u, y, 0], [v, h, 0], [v, h, d], [u, y, z]], shade)
    }
    scroll(f, x + s * 0.277, 8.804)
  }
  const [r, y, z] = edge.at(-1)
  f.face([[x - r, y, 0], [x + r, y, 0], [x + r, y, z], [x - r, y, z]], stone)
  f.box(x - 0.113, 8.711, 0, x + 0.113, 8.954, 0.344, pale)
}

function apron(f, x) {
  f.box(x - 0.71, 0.57, -0.014, x + 0.71, 1.07, 0.106, stone)
  panel(f, x - 0.472, 0.68, x + 0.472, 0.976, 0.123, shade)
  panel(f, x - 0.428, 0.708, x + 0.428, 0.944, 0.135, stone)
  for (const s of [-1, 1]) {
    const t = x + s * 0.606
    f.box(t - 0.093, 0.594, 0.094, t + 0.093, 0.702, 0.233, pale)
    // Rise out from the short foot into the underside of the sill.
    sweptRail(f, t, {
      path: [[0.1, 0.648], [0.178, 0.722], [0.272, 0.939]],
      section: [[-0.08, 0, shade], [0.08, 0, stone], [0.08, 0.115, pale], [-0.08, 0.115, stone]],
    })
    panel(f, t - 0.08, 0.939, t + 0.08, 1.054, 0.272, pale)
  }
}

function quoin(f, l, r) {
  f.box(l, 0.58, 0, r, 11.025, 0.084, stone)
  for (let j = 0; j < 35; j++) {
    const y = 0.612 + j * 0.298
    panel(f, l, y, r, y + 0.029, 0.113, shade)
  }
}

function front(f) {
  const { box, face } = f
  wall(f, [[2.53, 1.18, 3.64, 2.85], [6.62, 1.18, 7.65, 2.85],
    [3.17, 5.23, 4.11, 7.38], [4.56, 5.23, 5.82, 7.38], [6.27, 5.23, 7.19, 7.38],
    [1.33, 9.15, 2.5, 10.72], [4.62, 9.15, 5.81, 10.72], [7.82, 9.15, 9.01, 10.72]], true)
  quoin(f, 0, 0.912)
  quoin(f, 9.23, f.length)
  arch(f, 5.085, 0.655, 3.02, 0.905, 1.05, 0.034, 0xd1a666)
  // Horizontal sheets below the lighter crown, not vertical planks.
  panel(f, 4.18, 0.655, 5.99, 2.04, 0.047, 0xb68a58)
  panel(f, 4.18, 2.04, 5.99, 3.02, 0.047, pine)
  face([[4.18, 3.02, 0.047], [5.99, 3.02, 0.047], [5.972, 3.22, 0.047], [4.198, 3.22, 0.047]], pine)
  box(4.015, 0.515, -0.03, 6.142, 0.676, 0.243, pale)
  for (const x of [3.08, 7.14]) {
    oculus(f, x)
    apron(f, x)
    for (const s of [-1, 1]) {
      const t = x + s * 0.638
      box(t - 0.088, 1.115, -0.018, t + 0.088, 2.9, 0.125, stone)
    }
    for (const y of [1.052, 2.84, 2.944]) box(x - 0.849, y, -0.044, x + 0.849, y + 0.095, 0.263, pale)
  }
  for (const [l, r] of [[3.802, 4.008], [6.17, 6.423]])
    box(l, 0.593, -0.019, r, 3.016, 0.107, stone)
  // Fluted Ionic shafts share the central lintel with square outer piers.
  for (const x of [4.329, 6.045]) {
    const point = (i, y, r) => [x + r * Math.cos(i * Math.PI / 10), y, 0.118 + r * Math.sin(i * Math.PI / 10)]
    for (let i = 0; i < 20; i++)
      face([point(i, 5.23, 0.159), point(i + 1, 5.23, 0.159), point(i + 1, 7.29, 0.136), point(i, 7.29, 0.136)], i % 2 ? pale : stone)
    for (const y of [5.18, 7.26]) box(x - 0.206, y, -0.022, x + 0.206, y + 0.106, 0.318, pale)
    for (const t of [x - 0.154, x + 0.154]) scroll(f, t, 7.286)
  }
  for (const l of [2.715, 7.226]) box(l, 5.16, -0.02, l + 0.35, 7.56, 0.152, stone)
  for (const [y, r, h, z, color] of [[7.38, 2.44, 7.6, 0.199, pale], [7.6, 2.49, 7.836, 0.17, stone],
    [7.836, 2.58, 7.948, 0.258, shade], [7.948, 2.699, 8.01, 0.337, pale]])
    box(5.14 - r, y, -0.021, 5.14 + r, h, z, color)
  crest(f)
}

function garden(f, i) {
  // Only the near straight wall and three facets of the bow show glazing.
  const x = [0, 3.45, 1.42, 1.1, 1.3][i]
  const cuts = x ? [[x - 0.598, 5.14, x + 0.598, 7.4], [x - 0.565, 9.15, x + 0.565, 10.72]] : []
  if (i === 1) cuts.push([x - 0.59, 1.16, x + 0.59, 2.93])
  const archCut = x && i > 1 ? [x - 0.782, 0.72, x + 0.782, 4.01] : null
  wall(f, cuts, i === 1 || i === 2, archCut)
  if (!x) return
  if (i === 1) {
    quoin(f, 0, 0.67)
    // The rain leader jogs out to the green roof edge beside the bow.
    const a = f.length - 0.33
    turned(f, a, 0.217, { profile: [[0, 0.072], [10.95, 0.072]], color: bronze, segments: 8 })
    f.box(a - 0.073, 10.91, 0.143, a + 0.41, 11.045, 0.31, bronze)
    turned(f, a + 0.33, 0.29, { profile: [[10.96, 0.072], [11.69, 0.072]], color: bronze, segments: 8 })
  } else {
    const [l, y, r, top] = archCut
    arch(f, x, y, 2.95, r - x, 0.73, -0.21, 0x8c9699, top)
    f.box(l, 2.32, -0.209, r, 2.44, -0.115, iron)
    f.box(x - 0.047, y, -0.208, x + 0.047, 2.32, -0.132, iron)
  }
  for (const [l, y, r, h] of cuts) {
    if (y > 8) continue
    f.box(l - 0.147, y, -0.025, l, h, 0.119, stone)
    f.box(r, y, -0.025, r + 0.147, h, 0.119, stone)
    f.box(l - 0.179, h, -0.022, r + 0.179, h + 0.177, 0.189, pale)
    f.box(l - 0.133, y - 0.088, -0.226, r + 0.133, y, 0.147, pale)
  }
}

function stack({ box }, l, r, d, back, top) {
  box(l, top - 5, -back, r, top - 0.19, -d, buff)
  for (let i = 1; i < 5; i++) {
    const x = l + i * (r - l) / 5
    box(x - 0.045, top - 3.04, -d - 0.06, x + 0.045, top - 0.44, -d + 0.072, deep)
  }
  box(l - 0.064, top - 0.53, -back - 0.072, r + 0.064, top - 0.434, -d + 0.097, pale)
  box(l - 0.09, top - 0.264, -back - 0.083, r + 0.09, top - 0.154, -d + 0.129, stone)
  box(l, top - 0.154, -back, r, top, -d, deep)
}

function roofs(f, ring) {
  const { face } = f, [[a, b], [c, e]] = ring
  const k = TILE / 4096 / Math.hypot(c - a, e - b), u = (c - a) * k, v = (e - b) * k
  const pt = (x, d, y = eave) => [x, y, -d]
  const edge = ring.map(([x, z]) => pt(u * (x - a) + v * (z - b), v * (x - a) - u * (z - b)))
  const at = ([x, , z], y) => [x, y, z]
  function plain(p, q, h, base = -1.38) {
    face([at(p, base), at(q, base), at(q, h), at(p, h)], buff, 0, 0.82)
  }
  function roof(...points) { face(points, tile) }
  const ridge = pt(5.11, 5.2, 15.15), middle = pt(5.11, 11.26, 15.15), rear = pt(5.08, 17.24, 15.15)
  const bow = pt(7.78, 11.28, 14.89), back = pt(-0.05, 22.52)
  roof(edge[0], edge[1], ridge)
  roof(edge[1], edge[2], middle, ridge)
  roof(edge[2], bow, middle)
  for (let i = 2; i < 6; i++) roof(edge[i], edge[i + 1], bow)
  roof(edge[6], middle, bow)
  roof(edge[6], edge[7], rear, middle)
  roof(edge[7], back, rear)
  plain(edge[7], back, eave)
  // Tiled front slope: 28 diminishing courses between the hip lines.
  const along = (i, t) => edge[i].map((p, j) => p + (ridge[j] - p) * t + (j === 1 ? 0.026 : 0))
  for (let i = 1; i <= 28; i++) {
    const t = i / 29
    face([along(0, t), along(1, t), along(1, t + 0.005), along(0, t + 0.005)], 0x763e37)
  }
  // The narrow north cross-hip is bracketed by roofs two storeys high.
  const start = pt(-0.045, 6.16), end = pt(-0.05, 15.74)
  const outerA = pt(-5.94, 6.16), outerB = pt(-5.82, 15.74), high = pt(0.08, 11.18, 14.87)
  roof(edge[0], ridge, middle, start)
  roof(start, middle, high, outerA)
  roof(outerA, high, outerB)
  roof(outerB, high, middle, end)
  roof(end, middle, rear, back)
  plain(outerA, outerB, eave)
  plain(outerA, start, eave, 8.42)
  plain(outerB, end, eave, 8.03)
  plain(edge[0], edge[14], eave)
  plain(edge[14], start, eave, 8.42)
  plain(end, back, eave, 8.03)
  for (const [p, q] of [[edge[14], edge[13]], [edge[13], outerA]]) plain(p, q, 8.42)
  face([edge[14], edge[13], outerA, start].map((p) => at(p, 8.42)), 0x997d6b, 5)
  const join = pt(-2, 22.53)
  for (const [p, q] of [[outerB, edge[12]], [edge[12], edge[11]]]) plain(p, q, 8.03)
  face([end, outerB, edge[12], edge[11]].map((p) => at(p, 8.03)), 0x81756a, 5)
  face([end, back, join, edge[11]].map((p) => at(p, 8.03)), 0x81756a, 5)
  // The service ell drops to a lower, separately hipped ridge.
  const low = 9.84, head = pt(2.85, 22.45, 12.98), tail = pt(2.85, 29.32, 12.83)
  const [p, q, r, s] = [join, edge[8], edge[9], edge[10]].map((v) => at(v, low))
  for (const [l, h] of [[edge[7], q], [q, r], [r, s], [s, edge[11]], [edge[11], p], [p, q]])
    plain(l, h, low)
  roof(p, head, tail, s)
  roof(q, r, tail, head)
  roof(r, s, tail)
  face([p, q, head], buff)
  stack(f, 4.32, 6.16, 6.4, 7.54, 17.66)
  stack(f, 4.29, 6.03, 14.76, 15.97, 17.73)
  stack(f, 2.21, 3.86, 30, 31.39, 15.51)
}

// Keep the low railing vertical, not a second walking surface.
function gardenEdge(f) {
  // The city ground drops to -2 between the curb and the house. Class 2
  // stays level through the hedge; blend back inside the sampled court.
  const edge = [[-0.19, 0, 0], [13.81, 0, 0], [13.81, 0, 6.24], [-0.19, 0, 6.24]]
  const toe = [[-1.77, -1.37, 0], [15.38, -1.37, 0], [15.38, -1.37, 9.82], [-1.77, -1.37, 9.82]]
  f.face(edge, 0x8c876b, -9)
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([edge[i], edge[j], toe[j], toe[i]], 0x8c876b, -9)
  }
  for (const i of [0, 1]) {
    const x = i ? f.length : 0
    f.face([[x, -1.37, 0], [x, 0, 0], edge[i], toe[i]], shade)
  }
  panel(f, 0, -1.38, 13.58, 0.068, 5.903, shade)
  for (let i = 0; i <= 93; i++) {
    const x = i * 0.146, r = i % 8 ? 0.013 : 0.033
    panel(f, x - r, -1.38, x + r, 0.96, 5.92, iron)
  }
  for (const y of [0.08, 0.78, 0.89]) panel(f, 0, y, 13.58, y + 0.041, 5.929, iron)
  for (let i = 0; i < 26; i++) {
    const x = i * 0.531, z = 5.32 + 0.041 * Math.cos(i), h = 0.978 + 0.092 * Math.sin(2 * i)
    const leaf = (j, scale, y) => [x + scale * Math.cos(j * Math.PI / 4), y, z + scale * Math.sin(j * Math.PI / 4)]
    for (let j = 0; j < 8; j++) {
      f.face([leaf(j, 0.36, -1.38), leaf(j + 1, 0.36, -1.38), leaf(j + 1, 0.48, h - 0.13),
        leaf(j, 0.48, h - 0.13)], (i + j) % 2 ? 0x455636 : 0x4e603b)
      f.face([leaf(j, 0.48, h - 0.13), leaf(j + 1, 0.48, h - 0.13), [x, h, z]], 0x657445)
    }
  }
}

export function draw(m, { ring }) {
  const frame = (i) => rowFrame(m, ring[i], ring[i + 1], -0.68)
  const west = frame(0)
  front(west)
  for (let i = 1; i <= 6; i++) garden(frame(i), i)
  roofs(west, ring)
  gardenEdge(west)
}
