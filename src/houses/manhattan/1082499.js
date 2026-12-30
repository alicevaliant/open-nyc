import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xac8068, roof = 0x526568, shade = 0x755245
const grade = -0.68

// A much lower L-shaped return behind the south wall, not part of the nave roof.
function returnWing(batch, ring) {
  const wing = ring.slice(6, 13).concat([[4357, -2782]])
  const ids = []
  for (let i = 0; i < wing.length; i++) {
    const a = wing[i], b = wing[(i + 1) % wing.length]
    const f = rowFrame(batch, a, b, grade)
    f.face([[0, -0.41, 0], [f.length, -0.41, 0], [f.length, 5.68, 0], [0, 5.68, 0]], shade)
    ids.push(batch.vertex(a[0] * TILE / 4096, grade + 5.68, a[1] * TILE / 4096, roof, 1, 5))
  }
  for (const i of earcut(wing.flat())) batch.indices.push(ids[i])
}

function nave({ face }) {
  const left = [0, 12, -1.82], right = [21.83, 12.5, -1.82]
  const l = [-0.225, 11.97, -29.584], r = [21.445, 12.74, -29.977]
  const peak = [11.10, 21.57, -1.82], ridge = [10.94, 21.60, -29.81]
  const p = [4.2, 15.62, -1.82], q = [17.68, 16.03, -1.82]
  const bottom = ([x, , z]) => [x, -0.41, z]
  for (const [a, b, light] of [[l, left, 0.85], [right, r, 0.77], [r, l, 0.7]])
    face([bottom(a), bottom(b), b, a], stone, 0, light)
  face([l, r, ridge], stone, 0, 0.7)
  face([left, peak, ridge, l], roof, 5)
  face([right, r, ridge, peak], roof, 5, 0.83)
  face([bottom(p), bottom(q), q, p], stone)
  face([p, q, peak], stone)
}

const cap = 0xc6a08a, lead = 0x3e4847, iron = 0x302f2d, black = 0x2b2525

// A front offset into the recess, or a perpendicular face with its right at the street.
function plane(f, x, z, side = false) {
  const at = (a, y, b) => side ? [x - b, y, z + a] : [x + a, y, z + b]
  return {
    face: (points, ...args) => f.face(points.map((p) => at(...p)), ...args),
    box: (l, y, back, r, top, front, ...args) =>
      f.box(...at(l, y, side ? front : back), ...at(r, top, side ? back : front), ...args),
  }
}

function bar({ face }, x, y, a, b, t, z, color) {
  const scale = t / Math.hypot(a - x, b - y), u = (y - b) * scale, v = (a - x) * scale
  face([[x - u, y - v, z], [a - u, b - v, z], [a + u, b + v, z], [x + u, y + v, z]], color)
}

function arch(f, x, lo, spring, tip, radius, type) {
  const door = type === 'door', grille = type === 'screen', side = type === 'aisle'
  const glass = door ? black : grille ? 0x333e3e : type === 'high' ? 0x79928a : 0x374347
  const n = door ? 6 : 4
  // Two curved halves, from jamb to apex. Step the reveals forward from the glass.
  for (const sign of [-1, 1]) {
    const edge = (i, extra, z) => {
      const t = Math.max(i / n, 0)
      return [x + sign * (radius + extra) * (1 - t * t),
        i < 0 ? lo : spring + (tip - spring + extra) * t, z]
    }
    const bands = door ? [[0, 0.10, black], [0.11, 0.17, shade], [0.25, 0.22, stone],
      [0.30, 0.24, shade], [0.43, 0.27, cap], [0.49, 0, shade]] :
      [[0, 0.018, black], [0.06, 0.091, shade], [0.12, 0.125, stone], [0.16, 0, shade]]
    for (let i = -1; i < n; i++) {
      const a = edge(i, 0, 0.018), b = edge(i + 1, 0, 0.018)
      const points = [[x, a[1], a[2]], a, b]
      if (i < n - 1) points.push([x, b[1], b[2]])
      f.face(points, glass, door || grille ? 0 : 9.375)
      for (let k = 1; k < bands.length; k++) {
        const [w, z] = bands[k - 1], [ww, zz, color] = bands[k]
        f.face([edge(i, w, z), edge(i + 1, w, z), edge(i + 1, ww, zz), edge(i, ww, zz)], color)
      }
    }
    if (!door) {
      const u = x + sign * (radius + 0.19)
      f.box(u - 0.13, spring - 0.06, 0, u + 0.13, spring + 0.04, 0.16, shade)
    }
  }
  if (door) {
    for (const s of [-1, 1]) {
      const c = x + s * radius / 2
      f.box(c - radius * 0.48, lo, 0.02, c + radius * 0.48, spring, 0.064, 0x313a38)
      for (const j of [lo + 0.17, lo + 1.14]) {
        f.box(c - radius * 0.38, j, 0.063, c + radius * 0.38, j + 0.77, 0.081, 0x273233)
      }
      f.box(x + s * 0.12 - 0.02, lo + 0.78, 0.08, x + s * 0.12 + 0.02, lo + 1.08, 0.13, 0xc5a36f)
    }
    return
  }
  f.box(x - radius - 0.06, lo - 0.10, 0, x + radius + 0.06, lo, 0.16, lead)
  if (grille) {
    for (let y = lo + 0.14; y < spring; y += 0.16)
      bar(f, x - radius, y, x + radius, y, 0.022, 0.04, black)
    return
  }
  const count = radius > 1.3 ? 5 : 2, width = 2 * radius / count, sash = side ? lead : 0x242b2a
  const join = side ? spring - 3.58 : spring - 0.34
  for (let i = 1; i < count; i++) {
    const u = x - radius + width * i
    f.box(u - 0.043, lo, 0.02, u + 0.043, side ? spring : join, 0.072, sash)
  }
  if (side) f.box(x - radius, join - 0.05, 0.02, x + radius, join + 0.08, 0.08, lead)
  for (let i = 0; i < count; i++) {
    const u = x - radius + width * (i + 0.5)
    for (const s of [-1, 1]) {
      bar(f, u + s * width / 2, join, u + s * width * 0.33, join + 0.25, 0.04, 0.067, sash)
      bar(f, u + s * width * 0.33, join + 0.25, u, join + 0.43, 0.04, 0.068, sash)
    }
  }
  // Cluster of small cusps in the broad opening, single wheel on the flanks.
  const wheel = (cx, cy, r) => {
    const pt = (i) => [cx + r * Math.cos(i * Math.PI / 5), cy + r * Math.sin(i * Math.PI / 5)]
    for (let i = 0; i < 10; i++) {
      bar(f, ...pt(i), ...pt(i + 1), 0.039, 0.074, sash)
      if (i % 2 === 0) bar(f, cx, cy, ...pt(i), 0.033, 0.067, lead)
    }
  }
  if (count === 5) {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++)
      wheel(x + (i - 1 + 0.5 * j) * 0.81, spring + 0.49 + j * 0.69, 0.39)
  } else wheel(x, spring + 0.54, radius * 0.57)
}

function pinnacle({ face, box }, x, z, y) {
  box(x - 0.255, y, z - 0.255, x + 0.255, y + 0.86, z + 0.255, cap)
  box(x - 0.31, y + 0.82, z - 0.31, x + 0.31, y + 0.94, z + 0.31, shade)
  const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * 0.33, y + 0.94, z + v * 0.33])
  for (let i = 0; i < 4; i++) face([p[i], p[(i + 1) % 4], [x, y + 2.35, z]], 0xe0c5ae, 0, i % 2 ? 0.78 : 1)
}

function tower(f, x) {
  const { box } = f
  box(x, -0.41, -4.15, x + 4.26, 20.89, 0, stone)
  for (const z of [-4.15, -0.23]) box(x, 20.88, z, x + 4.26, 22.43, z + 0.23, stone)
  for (const u of [x, x + 4.03]) box(u, 20.88, -3.92, u + 0.23, 22.43, -0.23, stone)
  for (const u of [x + 0.22, x + 4.04]) for (const z of [-0.22, -3.93]) {
    box(u - 0.32, -0.39, z - 0.32, u + 0.32, 22.5, z + 0.32, 0xb48a72)
    for (const y of [11.85, 19.9, 22.47]) box(u - 0.41, y, z - 0.41, u + 0.41, y + 0.18, z + 0.41, cap)
    pinnacle(f, u, z, 22.62)
  }
  for (const bay of [plane(f, x, 0), plane(f, x, -4.15, true)]) {
    const c = 2.2
    arch(bay, c, 3.2, 6.62, 7.79, 0.74, 'low')
    arch(bay, c, 9.85, 12.96, 14.12, 0.71, 'high')
    arch(bay, c, 16.6, 19.74, 21.09, 0.72, 'screen')
    bay.box(0, 1.43, 0, 4.15, 1.61, 0.14, cap)
    bay.box(0, 22.33, 0, 4.15, 22.51, 0.11, shade)
    bay.face([[c - 1, 22.24, 0.13], [c + 1, 22.24, 0.13], [c, 24.03, 0.13]], stone)
    for (const sign of [-1, 1]) bar(bay, c + sign, 22.33, c, 24.04, 0.074, 0.16, shade)
  }
}

function northWall(f) {
  const side = plane(f, -0.23, -29.58, true)
  side.box(0, -0.4, -0.25, 25.43, 11.95, 0, stone)
  side.box(-0.05, 11.68, 0, 25.43, 11.95, 0.21, lead)
  side.box(-0.11, 11.95, -0.04, 25.43, 12.07, 0.34, roof)
  side.box(0, 1.39, 0, 25.43, 1.56, 0.17, cap)
  for (const d of [5.96, 9.57, 13.16, 16.77, 20.35, 23.94, 27.53])
    arch(side, 29.58 - d, 3.3, 9.66, 11.13, 0.85, 'aisle')
  for (let i = 0; i < 8; i++) {
    const c = 0.24 + i * 3.56
    side.box(c - 0.22, -0.38, 0, c + 0.22, 6.45, 0.48, 0xa77a62)
    side.box(c - 0.21, 6.45, 0, c + 0.21, 11.06, 0.21, 0xab816a)
    for (const [y, z] of [[6.45, 0.54], [11.06, 0.24]]) {
      side.box(c - 0.26, y - 0.09, 0.01, c + 0.26, y, z, shade)
      side.face([[c - 0.26, y, z], [c + 0.26, y, z], [c + 0.26, y + 0.23, 0], [c - 0.26, y + 0.23, 0]], cap)
    }
  }
  for (const y of [0.33, 1.43]) side.box(0, y, 0.84, 25.4, y + 0.052, 0.89, iron)
  side.box(0, -0.35, 0.72, 25.4, 0.29, 1.01, cap)
  for (let i = 0; i <= 146; i++) {
    const u = i * 25.4 / 146, t = i % 12 === 0 ? 0.038 : 0.016
    side.box(u - t, 0.29, 0.84, u + t, 1.52, 0.89, iron)
  }
  side.box(26.9, 0, -0.22, 27.85, 2.48, -0.19, iron)
}

function entrance(f) {
  const wall = plane(f, 0, -1.82)
  arch(wall, 11.1, 9.8, 14.74, 17.63, 1.43, 'high')
  for (const x of [6.56, 15.66]) arch(wall, x, 9.8, 13.8, 15.34, 0.88, 'low')
  for (const x of [6.56, 11.1, 15.66]) {
    const center = x === 11.1
    arch(wall, x, 1.56, 4.57, center ? 6.4 : 5.97, center ? 1.17 : 0.88, 'door')
    for (const s of [-1, 1]) {
      const u = x + (center ? 1.94 : 1.6) * s
      wall.box(u - 0.10, 3.91, 0, u + 0.10, 4.31, 0.38, iron)
      wall.box(u - 0.08, 3.99, 0.37, u + 0.08, 4.2, 0.395, 0xd1b28b)
    }
  }
  arch(wall, 11.1, 19.12, 19.42, 20.91, 0.92, 'screen')
  for (const x of [8.73, 13.42]) {
    wall.box(x - 0.066, 7.47, 0, x + 0.066, 8.72, 0.112, shade)
    wall.box(x - 0.41, 8.18, 0, x + 0.41, 8.31, 0.118, shade)
  }
  for (const [x, y] of [[4.15, 15.73], [17.68, 16.12]]) {
    bar(wall, x, y, 11.1, 21.7, 0.26, 0.063, stone)
    bar(wall, x, y + 0.23, 11.1, 21.93, 0.16, 0.14, lead)
    bar(wall, x, y + 0.35, 11.1, 22.05, 0.08, 0.16, cap)
  }
  pinnacle(f, 11.1, -2.19, 21.43)
  f.box(11.03, 23.38, -2.27, 11.17, 25.02, -2.12, iron)
  f.box(10.59, 24.45, -2.27, 11.61, 24.59, -2.12, iron)
  f.box(4.26, -0.4, -1.82, 17.64, 1.56, -0.51, 0x938a7a)
  for (let i = 0; i < 9; i++) {
    const y = 1.56 - i * 1.56 / 9, z = -0.51 + i * 0.306
    f.box(4.26, -0.35, z, 17.64, y, z + 0.306, 0xaca596)
  }
  for (const x of [4.32, 6.56, 8.76, 11.1, 13.38, 15.66, 17.58]) {
    for (const i of [0, 4, 8]) {
      const y = 1.56 - i * 1.56 / 9, z = -0.42 + i * 0.306
      f.box(x - 0.027, y, z - 0.027, x + 0.027, y + 0.92, z + 0.027, iron)
    }
    const rail = plane(f, x, 0, true)
    bar(rail, -0.42, 2.47, 2.03, 1.08, 0.035, 0, iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[5], grade)
  nave(f)
  returnWing(batch, ring)
  tower(f, 0)
  tower(f, 17.64)
  northWall(f)
  entrance(f)
}
