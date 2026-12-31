import { rowFrame } from '../../row-frame.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'

const brick = 0x663d35, buff = 0xdbc297, brown = 0x4a302f, iron = 0x27272a
const metal = 0xafa99e, glass = 0x304046, joint = 0xbfaa8c

// Horizontal landing outside the glass door. The ramp runs right, in front
// of the name panel; three short risers approach from the opposite end.
function access(f) {
  const { box, face } = f
  const tile = 0x86564b, lip = 0x724a42
  // Bridge the narrow gap between the stoop and the mapped path. Keep the
  // apron below the path surface and skirt it down to the tile foundation.
  box(0.02, -1.4, -0.05, 19.16, -0.012, 2.65, 0xaaa69d)
  const left = 7.47, turn = 11.66, end = 17.59
  const rise = 0.45
  for (let j = 0; j < 3; j++) {
    const l = left - (3 - j) * 0.3
    box(l, -0.24, 0.02, l + 0.3, (j + 1) * rise / 4, 1.67, tile)
  }
  box(left, -0.24, 0.02, turn, rise, 1.67, lip)
  box(left, rise - 0.055, 0.015, turn, rise + 0.01, 1.691, tile)
  face([[turn, rise, 0], [end, 0.024, 0], [end, 0.024, 1.48], [turn, rise, 1.48]], tile)
  face([[turn, -0.24, 1.48], [end, -0.24, 1.48], [end, 0.024, 1.48], [turn, rise, 1.48]], lip)
  // The two front fences sit at different depths. Join them across the jog.
  function rail(x, y, z, X, Y, Z, n, spacing) {
    const point = (t, dy) => [x + t * (X - x), y + t * (Y - y) + dy, z + t * (Z - z)]
    for (let i = 0; i <= n; i++) {
      const [a, b, d] = point(i / n, 0), post = i % spacing === 0, r = post ? 0.026 : 0.013
      if (!post || z === Z) box(a - r, b + (post ? -0.016 : 0.08), d - r, a + r, b + 1.057, d + r, iron)
      if (post && z === Z) box(a - r, b + 1.04, d - 0.072, a + r, b + 1.16, d + 0.006, iron)
      if (i === n) continue
      for (const sign of [-1, 1]) {
        const low = sign > 0 ? 0.91 : 1.028, high = 1.938 - low
        const p = i / n, q = (i + 1) / n
        face([point(p, low), point(q, high), point(q, high + 0.021), point(p, low + 0.021)], iron)
      }
    }
    for (const t of [0.073, 0.896, 1.043]) {
      const a = point(0, t), b = point(1, t)
      const across = z === Z ? [0, 0, 0.034] : [0.034, 0, 0]
      const edge = ([u, v, w]) => [[u, v, w], [u, v + 0.04, w], [u + across[0], v + 0.04, w + across[2]], [u + across[0], v, w + across[2]]]
      const l = edge(a), r = edge(b)
      for (let j = 0; j < 4; j++) face([l[j], r[j], r[(j + 1) % 4], l[(j + 1) % 4]], iron)
    }
  }
  rail(left, rise, 1.635, turn, rise, 1.635, 33, 11)
  rail(turn, rise, 1.635, turn, rise, 1.421, 4, 4)
  rail(turn, rise, 1.421, end, 0.024, 1.421, 52, 13)

  // A separate grip follows the inside of the fence. The stair end doubles
  // back without pickets; the ramp end curls into the last upright.
  function grip(z, path) {
    for (let i = 1; i < path.length; i++) {
      traceryBar(f, path[i - 1], path[i], 0.046, z, iron, { back: z - 0.046, shade: iron })
    }
  }
  grip(1.60, [[left, 1.38], [6.74, 0.97], [6.67, 0.98], [6.64, 1.05], [6.66, 1.13],
    [left, 1.61], [turn, 1.61]])
  box(left - 0.023, 1.35, 1.562, left + 0.023, 1.42, 1.636, iron)
  box(turn - 0.023, 1.587, 1.35, turn + 0.023, 1.633, 1.6, iron)
  grip(1.386, [[turn, 1.61], [end - 0.14, 1.194], [end - 0.08, 1.27], [end, 1.29],
    [end + 0.09, 1.26], [end + 0.15, 1.19], [end + 0.16, 1.1], [end + 0.13, 1.02],
    [end + 0.07, 0.96], [end, 0.95]])
  box(end - 0.023, 0.925, 1.344, end + 0.023, 0.975, 1.422, iron)
}

function flag({ box, face }) {
  const steel = 0x565358
  box(18.905, 4.73, -0.09, 19.035, 5.44, 0.062, steel)
  const pole = (z, y) => [18.97, 5.36 + z * 0.295 + y, z]
  for (const offset of [-0.026, 0.026]) {
    const p = (z, y) => { const a = pole(z, y); a[0] += offset; return a }
    face([p(0, 0), p(3.38, 0), p(3.38, 0.066), p(0, 0.066)], steel)
  }
  const blade = { face: (points, color) => face(points.map(([x, y, z]) => [18.97 + z, y - x * 0.295, 2.22 - x]), color) }
  panel(blade, -1.01, 4.515, 1.01, 5.995, 0, 0xb53439)
  for (const [text, y, width] of [['NEW YORK', 5.37, 1.36], ['PUBLIC', 5.09, 1.01], ['LIBRARY', 4.79, 1.19]]) {
    lettering(blade, text, 0, y, 0.011, width, 0.196, 0xffead5, 1, 0)
  }
}

function entrance(f, l, r, bottom, head) {
  const { box } = f
  const bay = (r - l) / 3
  panel(f, l, bottom, r, head, -0.19, glass, 9.29)
  for (let j = 0; j <= 3; j++) {
    const x = l + j * bay
    box(x - 0.032, bottom, -0.204, x + 0.032, head, -0.088, metal)
  }
  for (const y of [bottom, 1.96, 2.76]) box(l, y - 0.032, -0.2, r, y + 0.032, -0.094, metal)
  box(l, head - 0.145, -0.2, r, head, -0.094, metal)
  const a = l + bay, b = r - bay
  // The door leaf has its own narrower frame below the common transom.
  sashFrame(f, a + 0.045, bottom, b - 0.045, 2.6, {
    stiles: [0.07, -0.194, -0.063, metal],
    rails: [0.09, -0.194, -0.063, metal], at: [2.51], inset: 0.07,
  })
  box(a, bottom, -0.19, b, bottom + 0.178, -0.06, 0x77726a)
  for (const y of [1.448, 1.655]) box(b - 0.13, y, -0.09, b - 0.061, y + 0.03, -0.006, 0xddd8ca)
  box(b - 0.13, 1.448, -0.026, b - 0.1, 1.685, 0.004, 0xddd8ca)
  for (const x of [l + 0.2, b + 0.27]) panel(f, x, 1.47, x + 0.242, 1.793, -0.161, 0xd7d1ba)
}

function display(f, l, r, sill, head) {
  const { box, face } = f
  panel(f, l, sill, r, head, -0.178, 0xc17745)
  // Colour blocks and one curved sweep, not a reproduction of the graphics.
  for (const [x, base] of [[l + 0.81, 2.408], [l + 1.765, 2.318]]) {
    const p = (t, radius) => [x + Math.cos(t) * radius, base + Math.sin(t) * radius, -0.16]
    for (let j = 0; j < 14; j++) {
      const a = (j + 7) * 0.21, b = a + 0.21
      face([p(a, 0.46), p(a, 0.724), p(b, 0.724), p(b, 0.46)], 0x9e4340)
    }
  }
  // Three lights at the head, but only the right mullion reaches the sill.
  const transom = 2.759, divider = 18
  sashFrame(f, l, sill, r, head, { stiles: [0.064, -0.19, -0.076, metal] })
  for (const [x, y] of [[17.28, transom], [divider, sill]]) {
    box(x - 0.031, y, -0.19, x + 0.031, head, -0.076, metal)
  }
  box(l, head - 0.137, -0.19, r, head, -0.059, metal)
  box(l, transom - 0.032, -0.19, r, transom + 0.032, -0.044, metal)
  box(divider, 2.001, -0.19, r, 2.061, -0.044, metal)
  box(l - 0.05, sill - 0.045, -0.15, r + 0.01, sill + 0.02, 0.065, 0xbdb6a9)
}

function frontage(f) {
  const { length: w, box } = f
  const l = 8.06, r = 10.72, split = 12.52, nameEnd = 15.52
  const sill = 2.72, head = 3.63, height = 4.83
  box(0, -0.48, -0.34, l, sill, 0, buff)
  box(r, -0.48, -0.34, split, sill, 0, buff)
  box(0, head, -0.35, split, height - 0.147, 0, buff)
  box(0, height - 0.147, -0.365, split, height, 0.038, 0xe2dacc)
  for (let i = 0; i < 59; i++) {
    const y = 0.043 + i * 0.079
    if (y < sill) {
      panel(f, 0, y, l, y + 0.009, 0.006, joint)
      panel(f, r, y, split, y + 0.009, 0.006, joint)
    } else if (y > head && y < height - 0.16) panel(f, 0, y, split, y + 0.009, 0.006, joint)
  }
  for (const [a, b] of [[0, 1.34], [2.57, 3.82], [5.08, 6.31], [7.52, l], [r, 11.412]]) {
    box(a, sill, -0.34, b, head, 0, brick)
    for (let j = 0; j < 11; j++) {
      const y = sill + 0.04 + j * 0.079
      panel(f, a, y, b, y + 0.01, 0.006, joint)
    }
  }
  for (const [a, b] of [[1.34, 2.57], [3.82, 5.08], [6.31, 7.52], [11.412, split]]) {
    panel(f, a, sill, b, head, -0.188, 0x837e73, 9.36)
    box(a, sill - 0.025, -0.2, b, sill + 0.048, 0.043, metal)
    for (const x of [a, b - 0.048]) box(x, sill, -0.2, x + 0.048, head, -0.124, metal)
  }
  entrance(f, l, r, 0.45, head)
  box(11.336, 1.61, -0.01, 11.832, 2.39, 0.067, 0x916738)
  panel(f, 11.367, 1.642, 11.801, 2.36, 0.076, 0xc4a058)
  // Dark stack bond behind three independently sized rows of capitals.
  box(split, -0.46, -0.33, nameEnd, 4.977, 0.135, brown)
  for (let i = 1; i < 63; i++) {
    const y = i * 0.079
    panel(f, split, y, nameEnd, y + 0.009, 0.143, 0x745e53)
  }
  for (let i = 1; i < 14; i++) {
    const x = split + i * (nameEnd - split) / 14
    panel(f, x, 0, x + 0.009, 4.977, 0.149, 0x725c52)
  }
  box(split - 0.012, 4.977, -0.38, nameEnd + 0.044, 5.092, 0.182, 0x73645c)
  for (const [text, y, width, h] of [['THE NEW YORK', 3.494, 1.81, 0.177], ['PUBLIC LIBRARY', 3.266, 2.025, 0.179], ['WOODLAWN HEIGHTS BRANCH', 3.072, 2.85, 0.141]]) {
    lettering(f, text, 14.008, y, 0.179, width, h, 0xfff3da, 0.95, 0)
  }
  box(14.672, 1.55, 0.125, 15.034, 2.19, 0.201, iron)
  const pale = 0xbdb4a7, edge = 18.65
  box(nameEnd, -0.49, -0.36, 16.51, height, 0, pale)
  box(16.51, -0.49, -0.36, edge, 1.263, 0, pale)
  box(16.51, 3.611, -0.36, edge, height, 0, pale)
  box(nameEnd, height - 0.141, -0.381, edge, height, 0.04, metal)
  display(f, 16.51, edge, 1.263, 3.611)
  box(edge, -0.53, -0.36, w, 5.104, 0.045, brick)
  box(edge, 5.104, -0.37, w, 5.213, 0.069, 0x8f7e70)
  for (const [x, y, z] of [[2.85, 3.595, 0], [7.82, 3.517, 0], [10.99, 3.52, 0], [13.25, 4.406, 0.135], [14.808, 4.406, 0.135], [17.41, 3.87, 0]]) {
    box(x - 0.248, y - 0.115, z - 0.01, x + 0.248, y + 0.124, z + 0.162, 0x474345)
    box(x - 0.21, y - 0.129, z, x + 0.21, y - 0.115, z + 0.136, 0xaca598)
  }
}

export function draw(m, { ring: [a, b, c, d] }) {
  const f = rowFrame(m, a, b, -0.68)
  const { face, box, length: w } = f
  const back = rowFrame(m, c, d, -0.68), south = rowFrame(m, d, a, -0.68), north = rowFrame(m, b, c, -0.68)
  back.box(0, -1.4, -0.24, back.length, 4.75, 0, brick)
  south.box(0, -1.4, -0.23, south.length, 4.75, 0, buff)
  north.box(0, -1.4, -0.29, north.length, 5.104, 0, brick)
  north.box(0, 5.104, -0.32, north.length, 5.213, 0.018, 0x8f7e70)
  for (let i = 0; i < 64; i++) {
    const y = 0.055 + i * 0.079
    panel(north, 0, y, north.length, y + 0.01, 0.009, 0x825f54)
  }
  face([[0, 4.75, -0.212], [w, 4.75, -0.212], [w - 0.064, 4.75, -12.33], [-0.064, 4.75, -12.33]], 0x88847e, 5)
  // Two compact high patches; the ragged taller returns at the back are omitted.
  for (const [l, r, d, y] of [[6.42, 8.32, 7.24, 6.11], [13.124, 14.729, 7.1, 6.22]]) {
    box(l, 4.72, -d - 1.79, r, y - 0.08, -d, 0x88847b)
    box(l - 0.034, y - 0.08, -d - 1.82, r + 0.034, y, -d + 0.03, metal)
  }
  frontage(f)
  access(f)
  flag(f)
}
