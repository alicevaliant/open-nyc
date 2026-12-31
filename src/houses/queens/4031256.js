import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'

// Woodside Community Church: the two roofs run at right angles. Positive z
// faces 41st Avenue; the colonnade is on the short 58th Street end.
const brick = 0x8b4537, shade = 0x793c34, paint = 0xede6d4, trim = 0xfff7df
const slate = 0x655959, glass = 0x39485b, stone = 0xada89c, bronze = 0x364047

// The glass sits behind the brick face. Leave the wall open between each
// pair of jambs, with a small step between the upper and lower sashes.
function wingRow(f, centers, y, h, divided = false) {
  let edge = 0
  for (const x of centers) {
    const w = x === 8.58 ? 0.54 : 1.04
    const l = x - w / 2, r = x + w / 2, mid = (y + h) / 2
    panel(f, edge, y, l, h, 0, brick)
    edge = r
    f.box(l - 0.105, y - 0.094, -0.17, r + 0.105, y, 0.158, stone)
    sashFrame(f, l - 0.09, y, r + 0.09, h, { stiles: [0.09, -0.17, 0.083, paint] })
    f.box(l - 0.105, h, -0.17, r + 0.105, h + 0.113, 0.1, paint)
    f.box(l, mid - 0.046, -0.17, r, mid + 0.046, -0.008, paint)
    for (const [lo, hi, z] of [[y, mid, -0.14], [mid, h, -0.09]]) {
      panel(f, l, lo, r, hi, z, glass, 9.25)
      if (!divided) continue
      for (const a of [x - w / 4, x, x + w / 4]) panel(f, a - 0.02, lo, a + 0.02, hi, z + 0.022, paint)
      const bar = (lo + hi) / 2
      panel(f, l, bar - 0.02, r, bar + 0.02, z + 0.03, paint)
    }
  }
  panel(f, edge, y, f.length, h, 0, brick)
}

function wing(front, end) {
  for (const f of [front, end]) {
    for (const [y, h] of [[-1.4, 1.32], [2.83, 4.89], [6.45, 6.6]]) panel(f, 0, y, f.length, h, 0, brick)
  }
  const centers = [2.16, 4.87, 7.15, 8.58, 10.02, 12.6, 16.62]
  wingRow(front, centers, 4.89, 6.45)
  wingRow(front, centers.filter(x => x !== 8.58), 1.32, 2.83)
  wingRow(end, [1.36, 3.46, 5.5], 4.89, 6.45, true)
  wingRow(end, [1.36, 3.46], 1.32, 2.83)

  // A single attic frame with a wider middle light above the narrow sash.
  const l = 7.72, r = 9.44
  panel(front, l, 7.7, r, 8.52, 0.019, glass, 9.25)
  front.box(l - 0.08, 7.61, -0.03, r + 0.08, 7.7, 0.15, stone)
  front.box(l - 0.08, 8.52, -0.03, r + 0.08, 8.63, 0.1, paint)
  for (const x of [l, 8.18, 8.98, r]) front.box(x - 0.055, 7.7, -0.03, x + 0.055, 8.52, 0.1, paint)
  panel(front, l, 8.11, r, 8.16, 0.057, paint)
}

const radius = 0.665, spring = 5.04
function archedWindow(f, x, cooler) {
  const { box, face } = f, l = x - radius, r = x + radius
  archHead(f, { x, spring, radius, segments: 12 }, ({ fan, band, spandrel }) => {
    spandrel(6.5, brick)
    fan(-0.09, glass, 9.375)
    band(0, -0.09, 0, 0.1, stone)
    band(0, 0.1, 0.115, 0.1, paint)
    band(0.115, 0.1, 0.115, 0, stone)
    for (const offset of [-0.51, -0.27]) band(offset - 0.02, -0.05, offset + 0.02, -0.05, paint)
  })
  for (let i = 1; i < 6; i++) {
    const a = i * Math.PI / 6
    const point = d => [x + d * Math.cos(a), spring + d * Math.sin(a)]
    traceryBar(f, point(0.15), point(radius), 0.044, -0.058, paint)
  }
  const key = [[x - 0.072, 5.76], [x + 0.072, 5.76], [x + 0.14, 6.5], [x - 0.14, 6.5]]
  face(key.map(p => [...p, 0.13]), paint)
  for (const [a, b] of [[key[0], key[3]], [key[1], key[2]]]) {
    face([[...a, 0], [...b, 0], [...b, 0.13], [...a, 0.13]], stone)
  }

  panel(f, l, -1.4, r, 1.27, 0, brick)
  sashFrame(f, l - 0.115, 1.27, r + 0.115, spring, { stiles: [0.115, -0.17, 0.1, paint] })
  box(x - 0.8, 1.15, -0.17, x + 0.8, 1.27, 0.15, stone)
  box(l, 4.76, -0.17, r, spring, 0.109, paint)
  box(l, 2.96, -0.17, r, 3.06, -0.008, paint)
  for (const [y, h, z] of [[1.27, 2.96, -0.14], [3.06, 4.76, -0.09]]) {
    dividedLight(f, l, y, r, h, z, glass, {
      trim: paint, edges: false,
      bars: [{ columns: 5, half: 0.026, z: z + 0.025 }, { rows: 5, half: 0.024, z: z + 0.035 }],
    })
  }
  if (cooler) {
    box(x - 0.49, 1.25, -0.1, x + 0.49, 1.94, 0.42, stone)
    for (let i = 0; i < 9; i++) panel(f, x - 0.39, 1.32 + 0.06 * i, x + 0.28, 1.35 + 0.06 * i, 0.43, bronze)
  }
}

function archedWall(f, centers, coolers) {
  let edge = 0
  for (const [i, x] of centers.entries()) {
    panel(f, edge, -1.4, x - radius, 6.5, 0, brick)
    archedWindow(f, x, i < coolers)
    edge = x + radius
  }
  panel(f, edge, -1.4, f.length, 6.5, 0, brick)
}

function pediment({ face, length }, l, r, peak, h, base = 7.09) {
  const mid = peak ?? length / 2
  face([[l, base, 0], [r, base, 0], [mid, h, 0]], paint)
  for (const x of [l, r]) {
    face([[x, base, 0.115], [x, base - 0.2, 0.115], [mid, h - 0.2, 0.115], [mid, h, 0.115]], trim)
    face([[x, base, -0.1], [x, base, 0.115], [mid, h, 0.115], [mid, h, -0.1]], slate)
  }
}

function roofs({ face, box }) {
  // Front/rear gables descend from the higher middle part. A lower roof
  // crosses the front and finishes over the three return windows.
  for (const x of [-0.08, 15.04]) {
    const edge = x < 0 ? 2.64 : 14.43
    const line = [[0.15, 8.06, 10.44], [-6, 7.65, 10.84], [-15, 7.65, 10.84], [-23, 7.9, 10.1]]
    for (let i = 1; i < line.length; i++) {
      const [a, m, y] = line[i - 1], [b, n, h] = line[i]
      face([[i === 1 ? edge : x, 7.09, a], [m, y, a], [n, h, b], [x, 7.09, b]], slate, 0, x < 0 ? 0.8 : 1)
    }
  }
  for (const z of [0.14, -7.03]) face([[-0.1, 7.09, z], [18.65, 7.09, z], [18.65, 8.93, -3.13], [-0.1, 8.93, -3.13]], slate)
  for (const z of [-6.77, -19.82]) {
    face([[7.64, 6.99, z], [28.48, 6.99, z], [28.48, 10.79, -13.25], [7.64, 10.79, -13.25]], 0x584e50, 0, z < -10 ? 0.86 : 1)
  }
  box(2.02, 6.94, -22.33, 2.67, 11.49, -21.67, shade)
  box(1.96, 11.49, -22.39, 2.73, 11.68, -21.61, stone)
}

function crown({ face, box }) {
  const x = 27.2, z = -13.25
  box(25.52, 7.11, z - 1.93, 28.85, 11.12, z + 1.93, paint)
  box(25.39, 11.12, z - 2.06, 29, 11.32, z + 2.06, trim)
  const pt = (i, r, h) => [x + r * Math.cos(i * Math.PI / 8), h, z + r * Math.sin(i * Math.PI / 8)]
  for (let i = 1; i <= 15; i += 2) {
    const light = 0.91 + 0.09 * Math.cos(i * Math.PI / 4)
    face([pt(i, 1.5, 11.32), pt(i + 2, 1.5, 11.32), pt(i + 2, 1.5, 14.23), pt(i, 1.5, 14.23)], paint, 0, light)
    for (let j = 0; j < 16; j++) {
      const y = 11.47 + 0.16 * j
      face([pt(i, 1.517, y), pt(i + 2, 1.517, y), pt(i + 2, 1.517, y + 0.018), pt(i, 1.517, y + 0.018)], stone)
    }
    face([pt(i, 1.5, 14.23), pt(i + 2, 1.5, 14.23), pt(i + 2, 1.68, 14.36), pt(i, 1.68, 14.36)], trim)
    face([pt(i, 1.68, 14.36), pt(i + 2, 1.68, 14.36), pt(i + 2, 1.45, 14.43), pt(i, 1.45, 14.43)], paint)
  }
  const dome = (i, t) => pt(i, 1.45 * Math.cos(t), 14.43 + 1.34 * Math.sin(t))
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 7; j++) {
      const lo = j * Math.PI / 14, hi = lo + Math.PI / 14
      const panel = [dome(i, lo), dome(i + 1, lo), dome(i + 1, hi)]
      if (j < 6) panel.push(dome(i, hi))
      face(panel, 0x428e89, 0, 0.75 + 0.04 * j + 0.12 * Math.sin(i * Math.PI / 8))
    }
  }
  box(x - 0.024, 15.7, z - 0.024, x + 0.024, 16.55, z + 0.024, bronze)
}

function porch(f) {
  const { box, length } = f, x = length / 2
  pediment(f, 0, length, x - 0.18, 10.79, 6.99)
  box(x - 1.32, 0, -0.04, x + 1.32, 3.65, 0.12, paint)
  for (const l of [x - 1.04, x + 0.02]) {
    box(l, 0, 0.12, l + 1.02, 3.36, 0.168, 0x8a211e)
    for (let i = 0; i < 3; i++) panel(f, l + 0.11, 0.42 + i, l + 0.91, 1.22 + i, 0.185, 0x721c18)
  }
  box(x - 3, -1.2, 0, x + 3, 0.17, 1.81, stone)
  for (const a of [-2.66, -1.39, 1.39, 2.66]) {
    const l = x + a
    box(l - 0.225, 0.17, 1.08, l + 0.225, 0.45, 1.53, stone)
    box(l - 0.157, 0.45, 1.15, l + 0.157, 6.15, 1.46, trim)
    box(l - 0.24, 6.15, 1.065, l + 0.24, 6.49, 1.545, paint)
  }
  box(x - 3.08, 6.49, -0.03, x + 3.08, 6.97, 1.76, trim)
  box(x - 3.18, 6.97, -0.05, x + 3.18, 7.11, 1.87, slate)
}

export function draw(batch, { ring }) {
  const sides = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68))
  const [front, end, nave, west] = sides
  for (const [i, f] of sides.entries()) {
    const h = i >= 2 && i <= 4 ? 6.99 : 7.09
    // Back the four pierced elevations behind their recessed windows.
    f.box(0, -1.4, -0.32, f.length, h - 0.49, i > 3 ? 0 : -0.2, i > 3 ? shade : brick)
    f.box(0, h - 0.49, -0.33, f.length, h - 0.154, 0.126, paint)
    f.box(-0.16, h - 0.154, -0.34, f.length + 0.16, h, 0.247, trim)
  }
  pediment(front, 2.64, 14.43, 8.06, 10.44)
  pediment(end, 0, end.length, 3.13, 8.93)
  pediment(sides[6], 0, sides[6].length, 6.96, 10.1)
  pediment(sides[7], 16, sides[7].length, 19.86, 8.93)
  wing(front, end)
  end.box(4.87, 0, -0.03, 6.48, 2.65, 0.08, bronze)
  end.box(4.59, 2.68, -0.07, 6.82, 2.89, 1.24, stone)
  end.box(4.53, 2.89, -0.1, 6.87, 2.98, 1.3, trim)
  archedWall(nave, [1.42, 4.41, 7.36], 2)
  for (const x of [0.46, 2.73, 9.18]) nave.box(x, -0.04, 0, x + 0.08, 6.68, 0.167, paint)
  front.box(17.59, -0.03, 0, 17.68, 6.8, 0.157, paint)
  archedWall(west, [1.67], 0)
  porch(west)
  roofs(front)
  crown(front)
}
