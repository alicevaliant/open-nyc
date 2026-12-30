import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const brick = 0x92503e, stone = 0xa66750, mortar = 0xb79377, sandstone = 0xd5bb96
const shade = 0x402624, oak = 0x593324, glass = 0x35343a, iron = 0x382e2c
const slate = 0x5a605e, copper = 0x699787, seam = 0x436257
const base = -1.04 // The mapped court sits below the sidewalk.

// The long north wall fixes the axis, with z increasing into the court.
// Separate sections preserve the steep nave, shallow west range and cross roof.
function masses({ face, box }) {
  function range(left, right, stations) {
    const point = (x, [z, y]) => [x, y, z]
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i]
      face([point(left, b), point(right, b), point(right, a), point(left, a)], slate, 5)
      for (const x of [left, right]) {
        const wall = [[x, base, a[0]], [x, base, b[0]], point(x, b), point(x, a)]
        face(x === left ? wall : wall.reverse(), stone)
      }
    }
    for (const end of [false, true]) {
      const [z, h] = stations[end ? stations.length - 1 : 0]
      const pts = [[left, base, z], [right, base, z], [right, h, z], [left, h, z]]
      face(end ? pts : pts.reverse(), stone)
    }
  }
  range(0.14, 14.2, [[0, 6.2], [4.6, 8.37], [8.72, 6.38]])
  range(14.2, 23.2, [[0.02, 3.35], [3.6, 5.85], [6.15, 8.54], [9.63, 4.99], [12.84, 3.35]])
  range(23.2, 46.48, [[0.03, 3.9], [6.12, 8.53], [9.64, 6.24], [14.7, 6.67]])
  range(46.48, 50.44, [[1.57, 5.17], [6.12, 8.65], [9.6, 6.33], [15.4, 7.38]])
  box(44.1, base, 14.66, 46.48, 6.52, 15.31, stone)
  // Lower east return: the notch, skewed projection and rounded end all
  // belong to this same shell. Do not carry the nave to the south lot line.
  function wing(plan, h) {
    const top = plan.map(([x, z]) => [x, h, z])
    const ids = earcut(plan.flat())
    for (let i = 0; i < ids.length; i += 3) {
      face([top[ids[i]], top[ids[i + 2]], top[ids[i + 1]]], slate, 5)
    }
    for (let i = 0; i < top.length; i++) {
      const a = top[i], b = top[(i + 1) % top.length]
      face([[a[0], base, a[2]], [b[0], base, b[2]], b, a], stone)
    }
  }
  wing([[23.22, 14.5], [23.21, 16.62], [21.06, 18.33], [21.32, 19.74], [24.49, 22.64],
    [28.62, 19.83], [30.51, 21.36], [33.3, 21.45], [33.3, 14.5]], 6.31)
  wing([[33.27, 14.4], [33.28, 24.49], [31.04, 24.18], [30.99, 27.83], [34.24, 28.09],
    [34.73, 29.89], [36.57, 30.42], [38.16, 29.54], [38.29, 27.91], [43.96, 27.87], [44.2, 14.41]], 3.48)
  const ridge = [[33.3, 3.52], [36.34, 6.67], [39.22, 3.52]]
  for (let i = 1; i < ridge.length; i++) {
    const [a, h] = ridge[i - 1], [b, k] = ridge[i]
    face([[a, h, 27.95], [b, k, 27.95], [b, k, 14.5], [a, h, 14.5]], slate, 5)
    face([[a, 3.44, 27.95], [b, 3.44, 27.95], [b, k, 27.95], [a, h, 27.95]], stone)
  }
  box(39.22, 3.46, 22.9, 43.97, 7.54, 27.84, stone)
}

// Two curved haunches meet at the apex. On the west window group the
// individual radial bricks, rather than a pale hood, pick out that curve.
function lancet({ face, box }, x, y, w, h, z, color, trim = sandstone) {
  const rise = Math.min(w * 0.64, 0.92)
  const spring = h - rise, r = w / 2
  box(x - r, y, z - 0.08, x + r, spring, z + 0.014, shade)
  face([[x-r,y,z+0.03],[x+r,y,z+0.03],[x+r,spring,z+0.03],[x-r,spring,z+0.03]], color, 9.375)
  for (const s of [-1, 1]) {
    const width = s * r
    const edge = (t, off, d) => [x + s * (r + off) * (1 - t * t), spring + t * (rise + off), z + d]
    const jamb = (a, b, d, k) => face([
      [x+width+s*a,y,z+d], [x+width+s*b,y,z+d], edge(0,b,d), edge(0,a,d),
    ], k)
    jamb(-0.035, 0.05, 0.083, shade)
    jamb(0.05, 0.13, 0.13, trim)
    jamb(0.13, 0.16, 0.15, trim === brick ? stone : mortar)
    for (let j = 0; j < 10; j++) {
      const a = j / 10, b = a + 0.1
      face([[x,spring,z+0.03],edge(a,0,0.03),edge(b,0,0.03)], color, 9.375)
      const strip = (l, u, d, k, gap = 0) => face([
        edge(a,l,d),edge(a,u,d),edge(b-gap,u,d),edge(b-gap,l,d),
      ], k)
      strip(-0.035, 0.05, 0.083, shade)
      strip(0.05, 0.16, 0.105, mortar)
      strip(0.05, 0.135, 0.13, trim, trim === brick ? 0.012 : 0)
      if (trim === brick) strip(0.16, 0.19, 0.139, stone)
    }
  }
  box(x-r-0.12, y-0.078, z-0.05, x+r+0.12, y+0.01, z+0.18, mortar)
}

function tower(f) {
  const { box, face } = f
  box(10.17, base, 9.56, 14.03, 13.08, 13.29, brick)
  const cx = 12.1, cz = 11.42
  // Brick spurs step back in three stages under sloped stone caps.
  for (const x of [9.96, 14.24]) {
    for (const [y, top, z] of [[base,4.83,13.89],[4.83,9.05,13.66],[9.05,11.39,13.47]]) {
      box(x-0.4, y, 12.39, x+0.4, top, z, brick)
      box(x-0.41, top-0.09, 12.37, x+0.41, top, z+0.04, shade)
      face([[x-0.46,top,z+0.09], [x+0.46,top,z+0.09],
        [x+0.46,top+0.43,z-0.52], [x-0.46,top+0.43,z-0.52]], sandstone)
      for (const a of [x-0.45,x+0.45]) face([[a,top,z+0.09],[a,top+0.43,z-0.52],[a,top,z-0.52]], mortar)
      for (let h = Math.max(0.16,y+0.14); h < top-0.12; h += 0.152) {
        box(x-0.39, h, z-0.013, x+0.39, h+0.013, z+0.008, stone)
      }
    }
  }
  for (let i = 0; i < 83; i++) {
    const y = 0.23+i*0.154
    face([[10.19,y,13.296],[14.02,y,13.296],[14.02,y+0.013,13.296],[10.19,y+0.013,13.296]], stone)
  }
  box(10.07, 4.84, 13.2, 14.13, 4.97, 13.57, mortar)
  for (const off of [-0.93, 0, 0.93]) {
    const x = cx+0.13+off
    lancet(f, x, 5.04, off ? 0.42 : 0.57, off ? 7.87 : 8.23, 13.299, glass)
    if (!off) for (const y of [5.49,6.64]) box(x-0.28,y,13.32,x+0.28,y+0.04,13.37,mortar)
  }
  for (const x of [cx-0.39,cx+0.39]) {
    lancet(f, x, 10.03, 0.66, 12, 13.301, 0x6c3031)
    box(x-0.31,11.12,13.33,x+0.31,11.15,13.375,mortar)
  }
  box(cx-1.11,9.92,13.24,cx+1.11,10.02,13.54,mortar)
  for (let i = 0; i < 18; i++) {
    const pt = (i, r) => [cx+r*Math.cos(i*Math.PI/18),11.39+r*Math.sin(i*Math.PI/18),13.507]
    face([pt(i,0.87), pt(i,0.96), pt(i+1,0.96), pt(i+1,0.87)], sandstone)
  }
  box(10.06, 13, 9.49, 14.14, 13.14, 13.39, seam)
  // The eave is at the crop; the cap profile above it follows sparse laser returns.
  for (let i = 0; i < 4; i++) {
    const corner = (j, r, y) => [cx + (j%4<2 ? -r : r), y, cz + ([1,2].includes(j%4) ? r : -r)]
    face([corner(i,2.02,13.14),corner(i+1,2.02,13.14),corner(i+1,0.97,13.91),corner(i,0.97,13.91)],slate)
    face([corner(i,0.97,13.91),corner(i+1,0.97,13.91),[cx,18.86,cz]], seam)
  }
}

function porch(f) {
  const { box, face } = f
  lancet(f, 12.1, 0.04, 2.08, 3.63, 13.3, 0x291b1c, brick)
  for (let i = 0; i < 6; i++) box(10.85, base, 13.23, 13.35, 0.06-i*0.16, 13.7+i*0.27, 0x82736a)
  for (const x of [11.61,12.59]) {
    box(x-0.48,0.07,13.35,x+0.48,2.45,13.44,oak)
    for (const u of [x-0.23,x+0.23]) {
      box(u-0.17,0.31,13.42,u+0.17,2.24,13.46,shade)
      box(u-0.14,0.35,13.45,u+0.14,2.21,13.48,oak)
    }
  }
  box(11.1,2.4,13.38,13.1,2.52,13.52,oak)
  box(12.16,0.93,13.45,12.21,1.28,13.54,0xc49754)
  for (const x of [10.72,13.48]) box(x-0.03,1.31,13.4,x+0.03,3.74,13.46,iron)
  // Faceted canopy and raised copper seams.
  const edge = (i, r, y) => [12.1+r*Math.cos(i*Math.PI/16), y, 13.28+r*Math.sin(i*Math.PI/16)]
  for (let i = 0; i < 16; i++) {
    const strip = (a, b, r, y, s, h, color) => face([
      edge(a,r,y), edge(b,r,y), edge(b,s,h), edge(a,s,h),
    ], color)
    strip(i,i+1,1.65,3.62,1.65,3.78,seam)
    strip(i,i+1,1.65,3.78,0.29,4.73,copper)
    strip(i,i+0.12,1.66,3.8,0.3,4.75,seam)
  }
  box(11.81,4.68,13.25,12.4,4.78,13.63,seam)
}

function court(f) {
  const { box, face } = f
  box(0.36, base, 8.7, 2.77, 3.24, 9.8, stone)
  box(2.68, base, 8.65, 5.5, 2.99, 11.48, brick)
  box(5.39, base, 8.63, 10.22, 3.48, 12.6, brick)
  box(5.39, 3.45, 8.61, 10.19, 6.05, 11.92, 0x765043)
  for (const [x,w,y] of [[6.51,0.79,3.09],[7.58,0.8,3.21],[8.67,0.78,3.19]]) {
    lancet(f,x,0.76,w,y,12.608,glass,brick)
    box(x-0.51,0.53,12.59,x+0.51,0.65,12.74,shade)
  }
  box(5.36,3.36,12.46,10.16,3.51,12.78,shade)
  box(5.32,3.49,12.47,10.17,3.58,12.82,seam)
  const slope = (a,b) => [[a,3.57,12.82],[b,3.57,12.82],[b,4.27,11.88],[a,4.27,11.88]]
  face(slope(5.33,10.16),copper)
  for (let x = 5.45; x < 10; x += 0.38) face(slope(x,x+0.03).map(([u,y,z]) => [u,y+0.02,z]),seam)
  for (let x = 5.54; x < 10; x += 0.17) box(x,4.28,11.91,x+0.019,5.91,11.95,shade)
  const gable = [7.25,7.67,11.96]
  face([[5.57,6,11.96],[8.93,6,11.96],gable],brick)
  for (const s of [-1,1]) {
    const x = 7.25+s*1.82
    face([gable,[x,5.97,11.96],[x,5.97,8.56],[7.25,7.67,8.56]],copper)
    face([gable,[x,5.97,11.96],[x,6.09,11.96],[7.25,7.79,11.96]],sandstone)
  }
  face([[2.61,3.01,11.63],[5.41,3.01,11.63],[5.41,5.96,8.64],[2.61,5.96,8.64]],slate)
  box(2.62,2.87,11.39,5.43,3.05,11.65,seam)
  for (let i = 0; i < 6; i++) box(2.88, base, 11.44, 4.09, 0.06-i*0.16, 11.7+i*0.24, 0x82736a)
  box(3.04,0.06,11.4,3.93,2.43,11.56,oak)
  box(3.13,0.16,11.55,3.85,2.32,11.59,glass,9.375)
  box(3.46,0.16,11.58,3.51,2.33,11.63,mortar)
  for (let i = 0; i < 5; i++) box(3.1,0.42+i*0.4,11.58,3.88,0.46+i*0.4,11.63,mortar)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[23], ring[22], -0.68)
  masses(f)
  court(f)
  tower(f)
  porch(f)
}
