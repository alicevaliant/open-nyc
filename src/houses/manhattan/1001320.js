import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const enamel = 0xece9df, shade = 0xc6c1b8, iron = 0x817f77, base = 0x80736a
const glass = 0x29313e, grade = -0.68, roof = 15.65

export function draw(batch, { ring, fit }) {
  const [a, b] = ring
  const { face, box, length } = rowFrame(batch, a, b, grade)
  const unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / length, v = (b[1] - a[1]) * unit / length
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((z - a[1]) * u - (x - a[0]) * v) * unit,
  ])
  // Replace the short map bevel by a tangent return. Coordinates are along
  // Fulton, then out towards the street. Normals also carry the canopy round.
  const radius = 1.55, end = 23.55, depth = -plan[3][1]
  const curve = Array.from({ length: 11 }, (_, i) => {
    const t = Math.PI * i / 20, x = Math.sin(t), z = Math.cos(t)
    return [end + radius * x, radius * (z - 1), x, z]
  })
  const at = ([x, z, nx, nz], y, d = 0) => [x + nx * d, y, z + nz * d]
  function strip(p, q, y, top, d, color, kind = 0) {
    face([at(p, y, d), at(q, y, d), at(q, top, d), at(p, top, d)], color, kind)
  }
  function ledge(p, q, y, top, back, lip, color, topBack = back) {
    strip(p, q, y, top, lip, color)
    face([at(p, y, back), at(q, y, back), at(q, y, lip), at(p, y, lip)], color, 0, 0.66)
    face([at(p, top, topBack), at(q, top, topBack), at(q, top, lip), at(p, top, lip)], color)
  }
  const outline = [plan[0], ...curve, ...plan.slice(3)]
  const indices = earcut(outline.flatMap(([x, z]) => [x, z]))
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map(j => [outline[j][0], roof, outline[j][1]]), 0x78736a, 5)
  }
  for (let i = 3; i < plan.length; i++) {
    const [x, z] = plan[i], [X, Z] = plan[(i + 1) % plan.length]
    face([[x,-0.55,z], [X,-0.55,Z], [X,roof,Z], [x,roof,z]], shade)
  }
  // Raised rear roof represented by its median level; two high clusters
  // behind the long frontage are plain volumes, not detailed equipment.
  const wing = plan.slice(7)
  face(wing.map(([x,z]) => [x,17.53,z]), 0x827d72, 5)
  for (let i = 0; i < wing.length; i++) {
    const [x,z] = wing[i], [X,Z] = wing[(i+1)%wing.length]
    face([[x,roof,z], [X,roof,Z], [X,17.53,Z], [x,17.53,z]], shade)
  }
  box(7.3, roof, -7.2, 10, 18.12, -5.1, 0x99958e, 5)
  box(13.2, roof, -7.4, 17.7, 17.89, -5.2, 0x99958e, 5)

  // Top edges of the canopy and under-sill courses carry the post feet.
  const seats = [fit.openings[0][0], 4.63, 8.45, 12.1]
  function post(p) {
    const [x,z,nx,nz] = p
    for (const [j, y] of seats.entries()) {
      const high = fit.openings[j][1]
      // Painted half-rounds across the recessed sash edges.
      const point = (i, y) => {
        const t = Math.PI * i / 6, dx = 0.1 * Math.cos(t), d = 0.15 * Math.sin(t)
        return [x + nz * dx + nx * d, y, z - nx * dx + nz * d]
      }
      for (let i = 0; i < 6; i++) {
        face([point(i,y), point(i+1,y), point(i+1,high), point(i,high)], enamel, 0, 0.8 + i * 0.05)
      }
    }
    // Suspension rod and underside rib of the projecting canopy.
    const left = [x - nz * 0.025, z + nx * 0.025, nx, nz]
    const right = [x + nz * 0.025, z - nx * 0.025, nx, nz]
    face([at(left,7.67,0.15),at(right,7.67,0.15),at(right,4.64,2.28),at(left,4.64,2.28)], enamel)
    face([at(p,7.67,0.12),at(p,7.67,0.19),at(p,4.64,2.32),at(p,4.64,2.25)], shade)
    ledge(left, right, 4.38, 4.49, 0, 2.3, iron)
  }
  function groundBay(p, q, door = false) {
    const [low, high] = fit.openings[0], y = door ? 0 : low
    strip(p, q, -0.55, 0.92, 0, base)
    strip(p, q, 0.92, 4.63, 0, enamel)
    strip(p, q, y, high, 0.013, glass, 9.375)
    ledge(p, q, 3.32, 3.41, 0, 0.075, shade)
    ledge(p, q, y - 0.08, y, 0, 0.1, shade)
    ledge(p, q, high, high + 0.09, 0, 0.17, enamel)
    ledge(p, q, 4.47, 4.63, 0, 2.33, shade)
  }

  // Each straight ribbon is continuous behind the posts. Wrap the same
  // sill, recessed glazing and inner head rail around the undivided turn.
  const inset = -0.07, frame = -0.015, apron = 0xd6d7d4
  const tiers = fit.openings.slice(1)
  function upper(p, q, curved = false) {
    for (const [i, [low, high]] of tiers.entries()) {
      strip(p, q, seats[i + 1], low - 0.08, 0, apron)
      ledge(p, q, low - 0.08, low, 0, 0.1, enamel, inset)
      strip(p, q, low, high - 0.08, inset, curved ? 0x364454 : 0x202936, 9.375)
      strip(p, q, high - 0.08, high, frame, shade)
      face([at(p, high - 0.08, inset), at(q, high - 0.08, inset),
        at(q, high - 0.08, frame), at(p, high - 0.08, frame)], iron)
      ledge(p, q, high, high + 0.09, frame, 0.17, enamel, 0)
      const lip = seats[i + 2] ?? 15.87
      strip(p, q, high + 0.09, lip - 0.12, 0, 0xc4cad1)
      ledge(p, q, lip - 0.12, lip, 0, 0.27, enamel)
    }
    strip(p, q, 15.87, 16.26, 0, apron)
    ledge(p, q, 16.26, 16.35, -0.16, 0.27, enamel)
  }
  function jamb(p, low, high, lip) {
    face([at(p, low, inset), at(p, low, lip), at(p, high, lip), at(p, high, inset)], iron)
  }
  function run(n, point, outerEnd, entrance) {
    upper(point(0), point(1))
    const outer = point(outerEnd)
    for (const [low, high] of tiers) jamb(outer, low, high, 0)
    for (let i = 0; i <= n; i++) {
      const p = point(i / n)
      post(p)
      if (i === n) break
      groundBay(p, point((i + 1) / n), i === entrance)
      // Narrow side lights flank a broad centre. The two inner stiles
      // stand proud of the glass but well back from the round posts.
      for (const offset of [0.2, 0.8]) {
        const l = point((i + offset - 0.026) / n), r = point((i + offset + 0.026) / n)
        for (const [low, high] of tiers) {
          strip(l, r, low, high - 0.08, frame, 0xaaaead)
          jamb(l, low, high - 0.08, frame)
          jamb(r, low, high - 0.08, frame)
        }
      }
    }
  }
  run(13, f => [end * f, 0, 0, 1], 0)
  for (let i = 1; i < curve.length; i++) {
    groundBay(curve[i - 1], curve[i])
    upper(curve[i - 1], curve[i], true)
  }
  run(8, f => [25.1 + (plan[3][0] - 25.1) * f, -radius - (depth - radius) * f, 1, 0], 1, 7)
}
