import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

const buff = 0xdcad7b, dark = 0xba8862, light = 0xecc592, recess = 0x573e30
const green = 0x73968c, seam = 0x43685f, roof = 0x8c7969, sill = 0x816147

// The park view does not establish the base. Keep the mapped wall edges and
// the ordinary tile's fitted bays, including its mixed-use Fifth Avenue side.
function podium(m, ring) {
  const points = ring.map(p => p.map(v => v * TILE / 4096))
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i], [r, t] = points[(i + 4) % 5]
    const length = Math.hypot(r - x, t - z)
    const sun = (-(t - z) * 0.86 - (r - x) * 0.51) / length
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const width = i === 4 || i === 3 ? 16 : 0
    const { code, left, bays } = wallPlan(length, 86, 1, width, 27, 1926, undefined, 'mixed')
    const vertex = (x, z, y, u) => m.vertex(x, y, z, 0xb37860, 2 + light * (y < 0 ? 0.75 : 1), code, u)
    m.quad(vertex(x, z, -2, left), vertex(r, t, -2, left + bays),
      vertex(r, t, 45.3, left + bays), vertex(x, z, 45.3, left))
  }
  const ids = earcut(points.flat())
  for (const i of ids) m.indices.push(m.vertex(points[i][0], 45.3, points[i][1], roof, 1, 5))
}

function terraces({ face, box }) {
  // Plans run clockwise when seen from above the southern face. Each
  // shoulder has its own measured height rather than one 86 m extrusion.
  function tier(plan, y, top, color, deck = top) {
    const vertices = plan.map(([x, z]) => [x, top, z])
    const floor = plan.map(([x, z]) => [x, deck, z])
    const inner = plan.map(([x, z]) => [x + (13-x)*0.024, top, z + (-18-z)*0.024])
    const ids = earcut(plan.flat())
    for (let i = 0; i < ids.length; i += 3) {
      face([floor[ids[i]], floor[ids[i + 2]], floor[ids[i + 1]]], roof, 5)
    }
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length
      const a = vertices[i], b = vertices[j]
      if (top > deck) {
        const c = inner[i], d = inner[j]
        face([a, b, d, c], light)
        face([c, d, [d[0], deck, d[2]], [c[0], deck, c[2]]], dark)
      }
      face([[a[0], y, a[2]], [b[0], y, b[2]], b, a], color, 0, a[2] === b[2] ? 1 : 0.86)
    }
  }
  tier([[0.22,-0.18],[4,-0.18],[4,-1.52],[22,-1.52],[22,-0.18],[28,-0.18],
    [28,-36.48],[-1.4,-36.48],[-1.4,-32.7],[-0.56,-32.7],[-0.56,-6.4],[-1.4,-6.4],[-1.4,-2.7]],
    45.94, 51.89, dark)
  tier([[1.9,-2.6],[6.6,-2.6],[6.6,-3.95],[20,-3.95],[20,-2.6],[27.96,-2.6],
    [27.96,-11.4],[23.2,-11.4],[23.2,-25.1],[27.96,-25.1],[27.96,-34.24],
    [1.9,-34.24],[1.9,-24.5],[0.18,-24.5],[0.18,-12.5],[1.9,-12.5]], 51.85, 58.03, buff)
  for (const x of [3.3,22.8]) box(x, 57.99, -10.26, x+2.51, 60.48, -5.67, dark)
  tier([[3.62,-7.34],[23.84,-7.34],[24.65,-8.76],[24.65,-10.38],[23.14,-10.38],
    [23.14,-13.6],[20.97,-13.6],[20.97,-23.1],[23.14,-23.1],[23.14,-25.3],
    [24.65,-25.3],[24.65,-29.63],[5.03,-29.63],[5.03,-24.35],[2.4,-24.35],[2.4,-10.2]],
    58, 67.98, buff, 67.03)
  tier([[6.2,-7.6],[19.6,-7.6],[21.2,-9.25],[21.2,-13.28],[16.39,-13.28],
    [16.39,-23.19],[21.12,-23.19],[21.12,-27.62],[19.5,-28.7],[6.4,-28.7],
    [4.64,-27.15],[4.64,-9.25]], 67, 83.32, buff, 82.24)
  box(8.54,82.2,-27.62,20.15,85.38,-23.44,dark)
  tier([[10.2,-11.54],[15.7,-11.54],[16.85,-12.35],[16.85,-24.16],
    [15.67,-25.1],[10.1,-25.1],[9.12,-24.17],[9.12,-12.35]], 82.2, 92.08, dark)
}

function crown({ face, box }) {
  box(10.54,92.03,-20.87,15.52,104.76,-16.05,buff)
  for (const x of [10.34,14.51]) {
    box(x,92,-20.81,x+1.2,102.77,-15.92,light)
    box(x-0.04,102.75,-20.89,x+1.24,102.94,-15.85,sill)
    box(x+0.22,102.84,-20.63,x+0.99,104.14,-16.07,green)
  }
  box(11.08,104.65,-19.91,14.73,106.66,-16.56,light)
  box(11.04,106.58,-19.98,14.79,106.72,-16.51,sill)
  box(11.76,92,-16.05,14.25,104.79,-15.83,light)
  box(12.67,102.1,-15.85,13.17,102.98,-15.82,recess)
  box(12.5,102.98,-15.86,13.31,103.12,-15.66,dark)
  box(11.85,82.2,-11.65,14.24,92.39,-11.23,buff)
  box(12.83,82.24,-11.24,12.91,87.2,-11.2,recess)
  box(12.43,87.2,-11.24,13.31,87.29,-11.16,recess)
  for (const x of [12.31,13.48]) {
    box(x,91.1,-11.36,x+0.24,92.36,-11.12,dark)
    box(x-0.1,92.14,-11.26,x+0.34,92.35,-11.01,light)
  }
  // Green hip seen in front of, not on top of, the tallest lantern.
  const hip = [[9.96,92.16,-12.42],[11.42,92.54,-11.16],[14.58,92.54,-11.16],
    [16.02,92.16,-12.42],[16.02,92.16,-16.18],[9.96,92.16,-16.18]]
  const tip = [12.97,98.54,-13.58]
  for (let i = 0; i < hip.length; i++) {
    const a = hip[i], b = hip[(i+1)%hip.length]
    face([a,b,tip],green)
    face([[a[0],92.01,a[2]], [b[0],92.01,b[2]], b, a], seam)
    const point = t => a.map((x, j) => x + t * (b[j]-x) + (j === 1 ? 0.05 : 0))
    for (let j = 0; j < 7; j++) face([point(j/7), point((j+0.12)/7), tip], seam)
  }
}

// Centre the same section on a straight wall or on either chamfer.
function bayFrame({ face }, x, z, angle = 0) {
  const u = Math.cos(angle), v = Math.sin(angle)
  return {
    face(points, ...style) {
      face(points.map(([s, y, d]) => [x + s*u - d*v, y, z + s*v + d*u]), ...style)
    },
  }
}

// The darker spandrels run between continuous narrow jambs. Line each
// opening back to the glass, keeping the structural terrace behind it.
function bay(f, bottom, top, openings) {
  const front = 0.21
  rectReveal(f, -0.75, bottom, 0.75, top, { to: front, color: dark, light: [0.65, 0.84, 1, 0.75] })
  panel(f, -0.75, bottom, -0.615, top, front, light)
  panel(f, 0.615, bottom, 0.75, top, front, light)
  let start = bottom
  for (const [y, h, tint] of openings) {
    if (start < y) panel(f, -0.615, start, 0.615, y, front, 0xc48c63)
    rectReveal(f, -0.615, y, 0.615, h, { from: front, to: 0.04, color: sill, light: [1.12, 0.82, 0.58, 0.7] })
    panel(f, -0.615, y, 0.615, h, 0.04, recess)
    panel(f, -0.535, y+0.1, 0.535, h-0.1, 0.061, tint, 9.375)
    start = h
  }
  panel(f, -0.615, start, 0.615, top, front, buff)
  // Paired narrow slots above the top light also turn the corners.
  for (const c of [-0.224,0.224]) {
    panel(f, c-0.125, top-1.72, c+0.125, top-0.99, 0.23, recess)
    f.face([[c-0.125,top-0.99,0.23],[c+0.125,top-0.99,0.23],[c,top-0.84,0.23]],recess)
    panel(f, c-0.07, top-1.72, c+0.07, top-1.04, 0.25, light)
  }
}

function park(f) {
  const { face, box } = f
  // Only heads of the lowest lights show above the nearer shoulder.
  const rows = [[68,68.82,0x506269]]
  for (let i = 0; i < 4; i++) {
    const y = 70.27 + i*3.065
    rows.push([y, y+1.97, i === 2 ? 0x384357 : 0x779497])
  }
  for (const x of [8.51,12.01,13.64,17.16]) bay(bayFrame(f,x,-7.6),67.98,83.32,rows)
  bay(bayFrame(f,5.42,-8.425,Math.atan2(1.65,1.56)),67.98,83.32,rows)
  bay(bayFrame(f,20.4,-8.425,-Math.atan2(1.65,1.6)),67.98,83.32,rows)

  // Beyond the notch, only two whole windows can be read on the east end
  // of the rear wing. The broader blue light sits one step further back.
  bay(bayFrame(f,20.12,-23.19),75.92,83.32,rows.slice(-2))
  panel(f,18.35,83.38,20.11,85.29,-23.41,recess)
  panel(f,18.44,83.48,20.02,85.19,-23.39,0x6a889d,9.375)
  for (const x of [9.57,11.09,14.62,16.08]) {
    box(x-0.15,67.99,-7.68,x+0.15,83.38,-7.36,light)
    box(x-0.19,80.89,-7.43,x+0.19,84.14,-7.17,dark)
    const tip = [x,84.71,-7.32]
    for (const s of [-1,1]) face([[x+s*0.19,84.14,-7.17],[x,84.14,-7.06],tip], s < 0 ? light : dark)
  }
  box(12.7,67.94,-7.7,12.97,84.65,-7.28,light)
  box(12.53,83.74,-7.32,13.14,84.47,-7.25,sill)
  for (const x of [8.41,12.01,13.55,16.89,19.26,22.53]) {
    bay(bayFrame(f,x,-7.34),60.4,67.98,[[60.49,62.46,0x506269],[63.57,65.54,0x506269]])
  }
  box(3.59,60.15,-7.41,23.86,60.4,-7.11,dark)
  for (let x = 3.66; x < 23.8; x += 0.27) box(x,60.4,-7.4,x+0.095,60.59,-7.06,sill)
}

export function draw(batch, { ring }) {
  podium(batch, ring)
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  terraces(f)
  park(f)
  crown(f)
}
