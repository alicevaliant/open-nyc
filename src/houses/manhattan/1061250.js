import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Our Lady of Lourdes. Tonal interpretation of the early monochrome view.
const stone = 0xe0cfb7, white = 0xf6e7cf, vein = 0xb8a88e, dark = 0x54433d
const iron = 0x352c2e, bronze = 0x674332, slate = 0x515564
const axis = 12.14, ledge = 2.13

function envelope(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const unit = TILE / 4096, [a, b] = ring
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const [A,B,C,D,E,F] = ring.map(([x,z]) => {
    const i = (x - a[0]) * unit, j = (z - a[1]) * unit
    return [u*i + v*j, v*i - u*j]
  })
  // Intersect the four measured planes. Only the west face has a reentrant corner.
  const [l, dl, r, dr, front, df, back, db] = fit.planes
  const x = (r - l) / (dl - dr), h = l + dl * x
  const start = [x, (h - front) / df], end = [x, (h - back) / db]
  const lf = [(front - l) / dl, 0], rf = [(front - r) / dr, 0]
  function rear(y, k) {
    const slope = (C[1] - D[1]) / (C[0] - D[0]), intercept = D[1] - slope * D[0]
    const i = (back + db * intercept - y) / (k - db * slope)
    return [i, intercept + slope * i]
  }
  const lb = rear(l, dl), rb = rear(r, dr)
  function pitch(poly, height, light) {
    const ix = earcut(poly.flat())
    const pts = poly.map(([i,d]) => [i, height(i,d), -d])
    for (let k = 0; k < ix.length; k += 3) {
      f.face([pts[ix[k]],pts[ix[k+1]],pts[ix[k+2]]], slate, 5, light)
    }
  }
  pitch([lf, rf, start], (_,d) => front + df*d, 1)
  pitch([lb, rb, end], (_,d) => back + db*d, 0.88)
  pitch([A, lf, start, end, lb, D, E, F], i => l + dl*i, 0.94)
  pitch([B, C, rb, end, start, rf], i => r + dr*i, 0.78)
  // Plain returns on the unseen elevations. The east and south screens
  // stand above the roof edges; give them an inner face and a cap.
  for (const [p,q] of [[C,D], [D,E], [E,F], [F,A]]) {
    const pt = ([i,d], y) => [i,y,-d]
    f.face([pt(p,-1.4),pt(q,-1.4),pt(q,17.84),pt(p,17.84)], vein)
  }
  return f
}

// One Gothic opening, in left-to-right order across the head.
function head({ x, w, spring, rise }, extra = 0) {
  const radius = (w*w + rise*rise) / (2*w)
  const sweep = Math.acos((radius - w) / (radius + extra))
  return Array.from({ length: 13 }, (_, i) => {
    const theta = (6 - Math.abs(6-i)) * sweep / 6
    return [x + Math.sign(i-6) * ((radius+extra)*Math.cos(theta) + w - radius),
      spring + (radius+extra)*Math.sin(theta) + (w > 1.9 ? 0.52 * extra * Math.sin(theta)**2 : 0)]
  })
}

function arch(f, opening) {
  const { x, w, b, spring, rise, type } = opening, { box, face } = f
  const entry = type === 'entry', high = type === 'high', main = entry && w > 1.2
  const z = main ? -0.52 : high ? -0.18 : -0.32
  const arc = head(opening), cut = [[x-w,b], ...arc, [x+w,b]]
  // Recess and glazing, with a solid leaf below each door's fanlight.
  for (let i = 0; i < cut.length; i++) {
    const a = cut[i], c = cut[(i+1) % cut.length]
    face([[...a,0], [...c,0], [...c,z], [...a,z]], vein, 0, 0.67)
  }
  for (let j = 0; j < arc.length-1; j++) {
    face([[...arc[j],z], [...arc[j+1],z], [x,spring,z]], 0x39333a, 9.375)
  }
  face([[x-w,b,z], [x+w,b,z], [x+w,spring,z], [x-w,spring,z]], entry ? bronze : 0x46424a, entry ? 0 : 9.375)
  box(x - 0.031, b, z, x + 0.031, spring + rise - 0.04, z + 0.07, iron)
  box(x-w, spring - 0.067, z, x+w, spring, z + 0.08, iron)
  if (entry) {
    for (const s of [-1,1]) {
      const mid = x + s*w/2
      for (const t of [b+0.16, b+(spring-b)*0.42]) {
        const top = t < b+0.2 ? b+(spring-b)*0.38 : spring-0.18
        box(mid-w*0.36, t, z, mid+w*0.36, top, z+0.051, 0x50352d)
      }
      box(x + s*0.114 - 0.022, b+0.79, z+0.05, x + s*0.114 + 0.022, b+1.21, z+0.123, 0xc29861)
    }
    box(x-w, b-0.12, z, x+w, b, 0.19, white)
  } else {
    box(x-w, b+(spring-b)*0.53, z, x+w, b+(spring-b)*0.53+0.039, z+0.045, dark)
  }
  if (!high && type !== 'base') {
    let inner = arc
    for (const [extra, depth, color] of [[0.089,0.109,dark], [main ? 0.47 : 0.392,0.132,white],
      [main ? 0.61 : 0.5,0.201,dark]]) {
      const outer = head(opening, extra)
      for (let i = 0; i < 12; i++) {
        const tint = color === white && i % 2 ? vein : color
        face([[...inner[i],depth], [...outer[i],depth], [...outer[i+1],depth], [...inner[i+1],depth]], tint)
        face([[...inner[i],0], [...inner[i],depth], [...inner[i+1],depth], [...inner[i+1],0]], dark, 0, 0.68)
        if (depth > 0.2) face([[...outer[i],0], [...outer[i],depth], [...outer[i+1],depth], [...outer[i+1],0]], dark)
      }
      inner = outer
    }
  }
  return cut
}

function oculus(f) {
  const y = 11.15, cut = []
  function point(i, radius, z) {
    const a = i*Math.PI/16
    return [axis + radius*Math.cos(a), y + radius*Math.sin(a), z]
  }
  for (let i = 0; i < 32; i++) {
    cut.push(point(i, 0.695, 0).slice(0,2))
    f.face([point(i,0.695,-0.25), point(i+1,0.695,-0.25), [axis,y,-0.25]], 0x4c494f, 9.375)
    f.face([point(i,0.695,-0.25), point(i+1,0.695,-0.25), point(i+1,0.695,0.13), point(i,0.695,0.13)], vein)
    f.face([point(i,0.695,0.13), point(i+1,0.695,0.13), point(i+1,0.826,0), point(i,0.826,0)], dark)
    if (i % 4 === 0) f.face([point(i,0.09,-0.16), point(i+1,0.09,-0.16), point(i+1,0.695,-0.16), point(i,0.695,-0.16)], dark)
  }
  return cut
}

function lancets(f, side) {
  const centers = side ? [1.74,4.24,6.84,9.36,11.75,14.24,16.81] : [1.96,5.44,8.33,16.61,19.44,21.93]
  const cuts = []
  for (const x of centers) {
    const door = !side && (x === 8.33 || x === 16.61)
    cuts.push({ x, w: side ? 0.6 : 0.69, b: door ? ledge : 3.36, spring: 5.31,
      rise: x === 1.96 ? 1.33 : x === 5.44 ? 1.50 : x === 8.33 ? 1.48 : 1.16, type: door ? 'entry' : 'window' })
    cuts.push({ x, w: side ? 0.497 : 0.603, b: 8.45, spring: 10.29, rise: side ? (x === 1.74 ? 0.8 : 0.67) : 0.75, type: 'high' })
  }
  if (side) cuts.push({ x: 21.11, w: 1.08, b: 2.94, spring: 8.31, rise: 3.92, type: 'window' })
  else {
    cuts.push({ x: axis, w: 1.99, b: ledge, spring: 5.31, rise: 2.54, type: 'entry' })
    for (const x of [1.89,18.94,21.02]) cuts.push({ x, w: 0.64, b: 0.045, spring: 0.93, rise: 0.716, type: 'base' })
  }
  return cuts.sort((a,b) => a.x-b.x)
}

function facade(f, side, height) {
  const { face, box, length: w } = f
  const openings = lancets(f, side)
  const pts = [[0,-1.4],[w,-1.4],[w,height],[0,height]], holes = []
  const shapes = openings.map(o => arch(f, o))
  if (!side) shapes.push(oculus(f))
  for (const cut of shapes) {
    holes.push(pts.length)
    pts.push(...cut)
  }
  const ix = earcut(pts.flat(), holes)
  const vertices = pts.map(p => [...p,0])
  for (let i = 0; i < ix.length; i += 3) {
    face([vertices[ix[i]], vertices[ix[i+1]], vertices[ix[i+2]]], side ? vein : stone)
  }
  // Restrict each course to uninterrupted wall; retain the open doorways.
  function course(y, h, depth, tint, extra = 0) {
    let l = 0
    for (const o of openings) {
      if (y+h <= o.b || y >= o.spring+o.rise+0.68) continue
      const r = o.x - o.w - extra
      if (!side && y > 10 && l < axis && r > axis) {
        box(l, y, -0.035, axis - 2.04, y+h, depth, tint)
        box(axis + 2.04, y, -0.035, r, y+h, depth, tint)
      } else if (l < r) box(l, y, -0.035, r, y+h, depth, tint)
      l = o.x + o.w + extra
    }
    if (l < w) box(l, y, -0.035, w, y+h, depth, tint)
  }
  course(2.896, 0.23, 0.162, dark)
  course(3.126, 0.13, 0.244, iron)
  for (const y of [3.72,4.45,5]) course(y, 0.24, 0.023, side ? dark : vein)
  course(5.268, 0.09, 0.13, dark)
  course(8.094, 0.217, 0.165, dark, side ? 0.45 : 0.13)
  course(8.311, 0.078, 0.241, iron, 0.14)
  course(10.31, 0.119, 0.028, side ? dark : vein)
  const mid = side ? 21.11 : axis
  for (const s of [-1,1]) {
    const at = (i, z) => [[mid + s*(2.59+i),8.43,z], [mid + s*(i+0.265),16.9,z]]
    const [a,b] = at(0.265,0.196), [c,d] = at(-0.265,0.196)
    face([a,b,d,c], dark)
    for (const e of [-0.265,0.265]) face([...at(e,0), ...at(e,0.196).reverse()], iron)
    box(mid + 2.59*s - 0.434, 8.364, -0.04, mid + 2.59*s + 0.434, 8.522, 0.285, dark)
  }
  crown(f, height, side)
}

function crown({ box, face, length: w }, top, side) {
  box(0, 16.79, -0.047, w, 16.93, 0.227, dark)
  box(0, 16.93, -0.26, w, top - 0.26, 0.069, iron)
  box(0, top - 0.26, -0.346, w, top - 0.087, 0.38, dark)
  box(0, top - 0.087, -0.376, w, top, 0.425, vein)
  const count = Math.round(w / 0.627)
  for (let i = 0; i < count; i++) {
    const x = (i+0.5) * w / count
    box(x-0.085, 17.044, 0.033, x+0.085, top-0.26, 0.217, vein)
    box(x-0.143, top-0.587, 0.134, x+0.143, top-0.308, 0.34, stone)
    // Pyramidal silhouette over a continuous cap.
    const rim = [[x-0.106,top,-0.035], [x,top,0.072], [x+0.106,top,-0.035], [x,top,-0.14]]
    for (let j = 0; j < 4; j++) face([rim[j], rim[(j+1)%4], [x,top+0.351,-0.035]], dark)
  }
  for (const x of side ? [w-0.13] : [0.13,w-0.13]) {
    box(x-0.102, top, -0.116, x+0.102, top+0.655, 0.134, vein)
    box(x-0.045, top+0.655, -0.04, x+0.045, top+1.16, 0.051, dark)
    box(x-0.117, top+0.746, -0.046, x+0.117, top+0.838, 0.052, dark)
  }
}

function steps({ box, face }) {
  const l = 6.665, r = 17.822, run = 0.284, depth = 0.995
  const count = 12, toe = depth + (count-1) * run
  box(l, -0.53, 0, r, ledge, depth, stone)
  for (let i = 1; i < count; i++) {
    const z = depth + (i-1)*run, y = ledge*(1-i/count)
    box(l, -0.47, z, r, y-0.055, z+run, vein)
    box(l, y-0.055, z, r, y, z+run+0.023, white)
  }
  function slope(x, width, top, thickness, color) {
    const rail = (z, y) => [[x-width,y,z], [x+width,y,z], [x+width,y-thickness,z], [x-width,y-thickness,z]]
    const a = rail(depth, ledge+top), b = rail(toe, top)
    for (let j = 0; j < 4; j++) {
      const k = (j+1)%4
      face([a[j], a[k], b[k], b[j]], color, 0, j === 0 ? 1.06 : 0.82)
    }
    face(a, color)
    face(b, color)
  }
  for (const x of [l-0.25,r+0.25]) {
    box(x-0.25, -0.42, 0, x+0.25, ledge+0.93, depth, vein)
    slope(x, 0.25, 0.92, 3.25, vein)
    slope(x, 0.286, 1.02, 0.101, white)
    box(x-0.307, -0.3, toe-0.34, x+0.307, 1.018, toe+0.328, vein)
    box(x-0.354, 1.018, toe-0.397, x+0.354, 1.143, toe+0.372, white)
  }
  for (const x of [7.411,9.694,14.591,17.1]) {
    slope(x, 0.031, 1.028, 0.061, iron)
    for (const i of [0,3,6,9,11]) {
      const z = depth + run*i, h = ledge*(1-i/11)
      box(x-0.024, h-0.073, z-0.025, x+0.024, h+1, z+0.025, iron)
    }
  }
}

export function draw(batch, spec) {
  const f = envelope(batch, spec)
  facade(f, false, spec.fit.front)
  facade(rowFrame(batch, spec.ring[1], spec.ring[2], -0.68), true, spec.fit.east)
  steps(f)
}
