import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { archHead } from '../../kit/arches.js'

const wall = 0x916859, slate = 0x565e5d, lead = 0x44494a
const axis = 8.8, peak = 22.22

// Each course overhangs the one below. Truncate the four slopes at the
// dark cap: the photograph shows a separate thin metal tip above it.
function spire({ face, box }) {
  const block = (r, y, h, color) => box(axis - r, y, -1.75 - r, axis + r, h, -1.75 + r, color)
  // The hidden shaft is deliberately unfenestrated. Follow the ground
  // ring below, keeping the western projection only on the cap.
  box(5.88, 7.5, -4.72, 11.72, 31.3, 0.06, wall)
  box(5.78, 31.3, -4.85, 11.82, 31.56, 0.83, lead)
  function corners(t, lip) {
    const h = 31.55 + 15.55 * t, r = 2.42 - 2.15 * t + lip
    return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,z]) => [axis + r*x, h, -1.75 + r*z])
  }
  function wrap(a, b, color) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], color, 0, [0.94, 1, 0.86, 0.78][i])
    }
  }
  for (let i = 0; i < 64; i++) {
    const lip = corners(i / 64, 0.019)
    wrap(corners(i / 64, 0), lip, 0x788784)
    wrap(lip, corners((i + 1) / 64, 0), [0x9ba4a0, 0x949f9e, 0x98a39f][i%3])
  }
  block(0.34, 47.1, 47.31, lead)
  block(0.074, 47.31, 49.15, 0x464543)
}

function roofEye({ face, box }) {
  // Rotate the kit's local face to look along +x. Extend the hood back
  // into the pitched surface rather than mounting a disc on the slope.
  const side = { face: (points, color, kind) => face(points.map(([u,y,z]) => [11.19+z,y,-26-u]), color, kind) }
  archHead(side, { x: 0, spring: 19.55, radius: 0.42, rise: 0.41, segments: 12 }, s => {
    s.fan(0, 0x252c2a)
    s.band(0, 0.01, 0.055, 0.01, 0xc6c6b9)
    s.band(0.055, 0.01, 0.055, -0.66, lead)
  })
  box(10.95, 19.48, -26.5, 11.24, 19.55, -25.5, 0xc0c1b4)
  box(13.22, 15.3, -31.58, 14.06, 18.37, -30.75, 0x945a4a)
  box(13.14, 18.37, -31.67, 14.14, 18.52, -30.67, 0x754c41)
  box(13.05, 16.9, -31.12, 13.55, 17.09, -27.75, lead)
}

export function draw(batch, { ring }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const { face, box } = f
  const u = (b[0] - a[0]) * TILE / (4096 * f.length)
  const v = (b[1] - a[1]) * TILE / (4096 * f.length)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  function walls(rim, y) {
    rim.forEach(([x,h,z], i) => {
      const [r,k,d] = rim[(i+1)%rim.length]
      face([[x,y,z], [r,y,d], [r,k,d], [x,h,z]], wall)
    })
  }
  walls(roofCap(f, plan, 7.65, 0x76706a), -1.4)
  const eave = 11.72
  const rim = [plan[0], plan[1], plan[2], [0,-36.54]].map(([x,z]) => [x,eave,z])
  walls(rim, 7.65)
  const front = [axis,peak,-4.58], rear = [axis,peak,-33.05]
  face([rim[0],rim[1],front], slate, 0)
  face([rim[2],rim[3],rear], slate, 0)
  for (const [l,r] of [[0,3],[1,2]]) {
    const strip = (p, q, t) => p.map((v,i) => v*(1-t) + q[i]*t)
    for (let i = 0; i < 48; i++) {
      const a = i/48, b = (i+1)/48
      face([strip(rim[l],front,a), strip(rim[r],rear,a), strip(rim[r],rear,b), strip(rim[l],front,b)],
        i%2 ? slate : 0x636c6c, 0)
    }
  }
  box(8.72, 22.08, -33.08, 8.88, 22.29, -4.58, lead)
  box(8.74, 22.29, -32.85, 8.86, 23.44, -32.73, lead)
  roofEye(f)
  spire(f)
}
