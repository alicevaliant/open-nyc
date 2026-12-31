import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'
import { corniceBands } from '../../kit/cornice.js'
import { archHead } from '../../kit/arches.js'
import { sweptRail } from '../../kit/profiles.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'

// First Reformed Church of Jamaica. The tower fronts and stair run are
// inset differently from the mapped apron. +z faces Jamaica Avenue.
const brick = 0xb86b51, pale = 0xd88e65, course = 0xa55d47, dark = 0x703f35
const slate = 0x514e53, iron = 0x372f30, wood = 0x24403e, shadow = 0x271d1d
const glass = 0x63868b, amber = 0x946a60

function nave({ face }) {
  // Triangular end of the ridge is cut by a shallower plane at the rear.
  const peak = [11.29, 15.23, -30.45]
  const front = [11.48, 15.3, -4.68]
  const a = [5.38, 11.46, -40.29], b = [17.19, 11.46, -40.29]
  face([peak, a, b], slate, 5)
  const left = [[2.42, 9.49, -4.68], [2.09, 9.33, -30.74], [5.38, 11.46, -30.85], a]
  const right = [[20.53, 9.5, -4.68], [19.87, 9.7, -36.55], [17.45, 11.28, -36.22], b]
  for (const side of [left, right]) {
    face([front, side[0], side[1], peak], slate, 5)
    face([peak, side[1], side[2]], slate, 5)
    face([peak, side[2], side[3]], slate, 5)
  }
  const base = ([x, , z]) => [x, -0.6, z]
  const sides = [...left, ...right.reverse()]
  for (let i = 1; i < sides.length; i++) {
    const a = sides[i - 1], b = sides[i]
    face([a, b, base(b), base(a)], brick, 0, 0.84)
  }
  // The front plane above the window heads.
  face([[2.42, 9.49, -4.68], [6, 9.49, -4.68], [6, 11.79, -4.68]], brick)
  face([[20.53, 9.5, -4.68], [17, 9.5, -4.68], [17, 11.76, -4.68]], brick)
  face([[6, 11.76, -4.68], [17, 11.76, -4.68], front], brick)
}

// Carry the blank brick bond around the openings, not over the glass.
function wall(m, spec, l, r, h, z, holes) {
  const [[a, b], [c, d]] = spec.ring
  const angle = Math.atan2(d - b, c - a), u = Math.cos(angle), v = Math.sin(angle)
  const code = wallPlan(r - l, h, 1, r - l, 4, 0, 'blank').code
  const point = (x, y) => m.vertex(a * TILE / 4096 + x * u - z * v, y - 0.68,
    b * TILE / 4096 + x * v + z * u, brick, 3, code, x / 2.4)
  const cuts = [...new Set([-0.55, h, ...holes.flatMap(([, y, , t]) => [y, t])])].sort((a, b) => a - b)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], top = cuts[i]
    const edges = [l, r]
    for (const [x, low, w, high] of holes) if (low <= y && top <= high) edges.push(x - w, x + w)
    edges.sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const a = edges[j], b = edges[j + 1]
      m.quad(point(a, y), point(b, y), point(b, top), point(a, top))
    }
  }
}

// The ring is swept around a semicircle at the spring line. Two return
// depths make the stepped brick archivolts readable from off axis.
function arc({ face }, x, y, r, width, z, back, color, n = 12) {
  const p = (i, w, d) => [x + w * Math.cos(i * Math.PI / n), y + w * Math.sin(i * Math.PI / n), d]
  for (let i = 0; i < n; i++) {
    const a = p(i, r, z), b = p(i + 1, r, z), c = p(i + 1, r + width, z), d = p(i, r + width, z)
    face([a, b, c, d], color, 0, i % 2 ? 0.94 : 1)
    face([a, b, p(i + 1, r, back), p(i, r, back)], dark, 0, 0.74)
    face([c, d, p(i, r + width, back), p(i + 1, r + width, back)], course)
  }
}

function arch(f, z, [x, y, w, h, type]) {
  const { face, box } = f
  const spring = h - w, l = x - w, r = x + w, back = z - 0.26
  const entry = type === 'door', belfry = type === 'sound'
  const pane = belfry ? shadow : entry ? wood : type === 'clear' ? glass : amber
  const material = entry || belfry ? 0 : 9.375
  face([[l, y, back], [r, y, back], [r, spring, back], [l, spring, back]], pane, material)
  const p = (i, d) => [x + w * Math.cos(i * Math.PI / 12), spring + w * Math.sin(i * Math.PI / 12), d]
  for (let i = 0; i < 12; i++) {
    face([[x, spring, back], p(i, back), p(i + 1, back)], entry ? 0x395456 : pane, material)
    face([p(i, z), p(i + 1, z), [i < 6 ? r : l, h, z]], brick)
  }
  arc(f, x, spring, w, 0.11, z + 0.025, back, course)
  box(l, y - 0.06, back, r, y, z + 0.06, iron)
  for (const sign of [-1, 1]) {
    const j = x + sign * (w + 0.055)
    box(j - 0.055, y, back, j + 0.055, spring, z + 0.025, course)
  }
  const orders = entry ? 3 : belfry ? 0 : 1
  for (let i = 0; i < orders; i++) {
    const radius = w + 0.17 + i * 0.18, depth = z + 0.06 + i * 0.06
    arc(f, x, spring, radius, 0.145, depth, z - 0.01, i % 2 ? brick : pale)
    for (const sign of [-1, 1]) {
      const j = x + sign * (radius + 0.072)
      box(j - 0.072, y, z - 0.01, j + 0.072, spring, depth, i % 2 ? brick : pale)
    }
  }
  if (belfry) {
    // Light lips and dark, sloping undersides across the three bell openings.
    for (let i = 0; i < 12; i++) {
      const t = y + 0.12 + i * 0.32
      panel(f, l, t, r, t + 0.095, z - 0.04, pale)
      face([[l, t, z - 0.04], [r, t, z - 0.04], [r, t + 0.12, back], [l, t + 0.12, back]], dark)
    }
  } else if (entry) {
    box(l, spring - 0.09, back, r, spring, z - 0.08, iron)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const a = l + 0.12 + i * 0.44, b = y + 0.13 + j * 0.63
      box(a, b, back, a + 0.24, b + 0.44, back + 0.025, 0x182524)
    }
  } else {
    const t = (spring + y) / 2
    box(l, t - 0.034, back, r, t + 0.034, z - 0.14, iron)
    if (pane === amber && type !== 'return') {
      // Leaded lozenges, clipped to the rectangular lights.
      const pitch = 0.31
      for (const sign of [-1, 1]) for (let a = l - (spring - y) + pitch; a < r; a += pitch) {
        const b = Math.max(0, l - a), e = Math.min(spring - y, r - a)
        const p = (t, offset) => [x + sign * (a + t - x + offset), y + t, back + 0.04]
        face([p(b, -0.016), p(b, 0.016), p(e, 0.016), p(e, -0.016)], 0x745751)
      }
    }
    if (type === 'pair') {
      box(x - 0.055, y, back, x + 0.055, spring - 0.35, z - 0.1, iron)
      for (const j of [x - w / 2, x + w / 2]) arc(f, j, spring - 0.35, w / 2 - 0.065, 0.065, z - 0.11, back, iron)
    }
  }
}

function turret({ face }, x, z, top) {
  const p = (i, r, y) => [x + r * Math.sin(i * Math.PI / 4), y, z + r * Math.cos(i * Math.PI / 4)]
  const profile = [[0.59, -4.6], [0.59, -3.35], [0.47, -3.21], [0.47, -1.84],
    [0.57, -1.78], [0.57, -1.55], [0.09, -0.21], [0.09, 0]]
  for (let i = 0; i < 8; i++) {
    for (let j = 1; j < profile.length; j++) {
      const [a, y] = profile[j - 1], [b, h] = profile[j]
      face([p(i, a, top + y), p(i + 1, a, top + y), p(i + 1, b, top + h), p(i, b, top + h)],
        j < 4 ? brick : slate, 0, 0.85 + 0.14 * Math.cos(i))
    }
    face([p(i, 0.09, top), p(i + 1, 0.09, top), [x, top + 0.06, z]], iron)
  }
}

function oculus(f, x, y, z) {
  roundel(f, { x, y, segments: 24, clockwise: true }, ({ disc, radial }) => {
    disc(0.75, z + 0.012, 0x5b777b, 9.375)
    for (const [a, b, d, color] of [[0.72, 0.83, 0.1, dark], [0.83, 1.07, 0.18, pale], [1.07, 1.29, 0.09, course]]) {
      radial(a, z + d, b, z + d, color)
      for (const r of [a, b]) radial(r, z, r, z + d, dark)
    }
  })
}

// A transomed light looks across the nave from the shorter tower.
// Turn the same jamb and arch detail onto the return (+u is +z).
function towerReturn(f, x, rear, front, top, [, y, w, h]) {
  const u = (front + rear) / 2
  const side = {
    face: (points, ...args) => f.face(points.map(([a, b, c]) => [-c, b, a]), ...args),
    box: (a, b, c, r, s, t, ...args) => f.box(-t, b, a, -c, s, r, ...args),
  }
  panel(side, rear, -0.56, front, y, -x, course)
  panel(side, rear, h, front, top, -x, course)
  panel(side, rear, y, u - w, h, -x, course)
  panel(side, u + w, y, front, h, -x, course)
  arch(side, -x, [u, y, w, h, 'return'])
}

function tower(m, spec, f, tall) {
  const { face, box } = f
  const [x, w, z, h, cap] = tall ? [3.13, 2.85, -2.34, 23.92, 27.76] : [19.22, 2.14, -3.84, 17.53, 20.72]
  const l = x - w, r = x + w, rear = z - 2 * w
  const holes = tall ? [[x, 1.95, 0.48, 4.69], [x, 7.56, 0.82, 12.39, 'pair'],
    ...[-0.88, 0, 0.88].map(a => [x + a, 18.07, 0.343, 22.14, 'sound'])] :
    [[x, 1.93, 0.45, 4.72], [x, 6.9, 0.48, 10.41], [x, 12.32, 0.48, 14.98]]
  wall(m, spec, l, r, h, z, holes)
  for (const p of holes) arch(f, z, p)
  const edge = (a, b) => [[a, -0.56, b], [a, h, b]]
  if (tall) face([...edge(l, z), [l, h, rear], [l, -0.56, rear]], course)
  else towerReturn(f, l, rear, z, h, holes[2])
  for (const [a, b] of [[edge(l, rear), edge(r, rear)], [edge(r, rear), edge(r, z)]])
    face([...a, b[1], b[0]], course)
  face([[l, h, z], [r, h, z], [r, h, rear], [l, h, rear]], slate, 5)
  const levels = tall ? [5.8, 13.9, 17.84, 23.42] : [5.8, 11.91, 16.83]
  for (const y of levels) {
    trimBands(f, l, r, [
      [y - 0.16, y, 0.11, rear - 0.11, z + 0.27, dark],
      [y, y + 0.11, 0.155, rear - 0.155, z + 0.32, pale],
    ])
  }
  if (tall) {
    oculus(f, x, 15.5, z)
    box(x - 1.47, 7.04, z, x + 1.47, 7.19, z + 0.22, dark)
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.53
      arc(f, a, 6.65, 0.17, 0.10, z + 0.18, z, pale, 6)
      box(a - 0.27, 6.03, z, a - 0.17, 6.65, z + 0.18, pale)
    }
  }
  for (const side of [l, r]) {
    const sign = side === l ? 1 : -1
    const c = side + sign * (tall ? 0.55 : 0.39)
    box(c - 0.37, -0.55, z - 0.06, c + 0.37, levels.at(-1), z + 0.112, brick)
    for (const y of levels.slice(0, -1)) {
      arc(f, c, y - 0.67, 0.22, 0.105, z + 0.216, z + 0.11, pale, 7)
      for (const i of [-1, 1]) {
        const j = c + i * 0.27
        box(j - 0.055, y - 3.4, z + 0.1, j + 0.055, y - 0.67, z + 0.216, brick)
      }
    }
    for (const d of [z - (tall ? 0.29 : 0.38), rear + 0.36]) turret(f, side + sign * (tall ? 0.31 : 0.51), d, cap)
  }
  // Small corbel arches under the parapet and square merlons above.
  const n = tall ? 7 : 5, pitch = (2 * w - 2) / n
  for (let i = 0; i < n; i++) {
    const j = l + 1 + (i + 0.5) * pitch
    arc(f, j, levels.at(-1) - 0.73, pitch * 0.39, pitch * 0.17, z + 0.185, z, pale, 6)
  }
  const firstMerlon = l + 0.76, merlons = Math.ceil((r - 0.55 - firstMerlon) / 0.95)
  for (const d of [z - 0.2, rear + 0.2]) {
    bars(f, { x: firstMerlon, count: merlons, pitch: 0.95 }, [[0.24, h - 0.02, h + 0.36, d - 0.22, d + 0.22, brick]])
  }
}

// Tapered relief between the doors. Preserve the profile under its curved
// hood, not the indistinct detail on its face.
function cartouche(f, z) {
  const x = 11.38, stone = 0x876e52
  const shape = [[-0.58, 4.74], [0.58, 4.74], [0.17, 3.93], [-0.17, 3.93]]
  const front = shape.map(([u, y]) => [x + u, y, z + 0.16])
  f.face(front, stone)
  for (let i = 1; i < 4; i++) {
    const a = front[i], b = front[(i + 1) % 4]
    f.face([a, b, [b[0], b[1], z], [a[0], a[1], z]], iron)
  }
  f.box(x - 0.1, 3.74, z, x + 0.1, 4, z + 0.2, stone)
  archHead(f, { x, spring: 4.74, radius: 0.58, rise: 0.23, segments: 8 }, ({ fan, band }) => {
    fan(z + 0.16, stone)
    band(0, z + 0.16, 0, z + 0.28, iron)
    band(0, z + 0.28, 0.14, z + 0.28, 0x574940)
    band(0.14, z + 0.28, 0.14, z, iron)
  })
}

// Four sloping rails break the broad stair into three runs. Only the
// heads and first lengths are in frame; continue over the fitted treads.
function stairRail(f, x) {
  const paint = 0x693a32
  const section = [[-0.032, 0, paint], [0.032, 0, iron], [0.032, 0.06, paint], [-0.032, 0.06, iron]]
  const path = [[-1.16, 1.71], [0.72, 0.8]]
  const height = sweptRail(f, x, { path, section })
  sweptRail(f, x, { path: path.map(([d, y]) => [d, y - 0.21]), section })
  for (const [d, base] of [[-1.16, 1.02], [-0.26, 0.58], [0.72, 0.115]]) {
    f.box(x - 0.036, base, d - 0.04, x + 0.036, height(d) + 0.09, d + 0.04, paint)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box } = f
  nave(f)
  tower(batch, spec, f, true)
  tower(batch, spec, f, false)
  const z = -4.68
  const holes = [[8.94, 1.02, 0.905, 4.13, 'door'], [13.8, 1.02, 0.905, 4.13, 'door'],
    [7.64, 6.62, 0.52, 9.55, 'clear'], [11.42, 6.56, 0.83, 11.64, 'clear'], [15.07, 6.62, 0.52, 9.55, 'clear']]
  wall(batch, spec, 5.95, 17.1, 11.76, z, holes)
  for (const p of holes) arch(f, z, p)
  cartouche(f, z)
  corniceBands(f, 5.98, 17.08, 5.52, [[5.72, z - 0.07, z + 0.22, dark], [5.82, z - 0.07, z + 0.3, pale]])
  for (const sign of [-1, 1]) {
    const x = 11.48 + sign * 5.59
    for (const [y, rise, color, d] of [[15.1, 0.24, dark, 0.16], [15.34, 0.33, pale, 0.27]]) {
      const front = [[11.48, y, z + d], [x, y - 3.58, z + d], [x, y - 3.58 + rise, z + d], [11.48, y + rise, z + d]]
      face(front, color)
      // Both slopes meet at the ridge; leave off the internal ends.
      for (let i = 0; i < 3; i++) {
        const a = front[i], b = front[i + 1]
        face([a, b, [b[0], b[1], z - 0.13], [a[0], a[1], z - 0.13]], course)
      }
    }
    for (let j = 0; j < 8; j++) {
      const a = 0.33 + j * 0.645, b = 14.46 - 0.64 * a
      arc(f, 11.48 + a * sign, b, 0.207, 0.115, z + 0.129, z, pale, 6)
    }
  }
  // The scanner picks up a raised forecourt within the north footprint.
  box(5.9, -0.55, z, 17.3, 1.02, -1.07, course)
  for (let i = 0; i < 6; i++) box(6.04, -0.55, -1.08 + i * 0.32, 17.11, 0.89 - i * 0.155, -0.76 + i * 0.32, 0xad9282)
  for (const x of [8.24, 10.17, 13.08, 15.31]) stairRail(f, x)
}
