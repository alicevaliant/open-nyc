import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const brick = 0xb55e43, warm = 0xcd7554, clay = 0x954432, recess = 0x70362c
const iron = 0x302a30, ash = 0xc28e70, slate = 0x474959, copper = 0x69a99c
const base = -0.46

// Two bowed halves meet in a point. Keep spring height fixed across the
// nested orders of the porch, rather than scaling the whole opening.
function lancet(x, y, top, r, offset = 0) {
  const w = r + offset, spring = top - r * 1.45
  const half = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5
    return [w * (1 - t * t), spring + t * w * (1.9 - t * 0.45)]
  })
  return [[x + w, y], ...half.map(([u, h]) => [x + u, h]),
    ...half.slice(0, -1).reverse().map(([u, h]) => [x - u, h]), [x - w, y]]
}

function wall(f, outline, z, color, lights, open = false) {
  const points = [...outline], holes = []
  for (const [x, y, top, r, type] of lights) {
    const arch = (w) => lancet(x, y, top, r, w)
    const inner = arch(0), deep = z - (type === 'portal' ? 0.44 : 0.23)
    holes.push(points.length)
    points.push(...inner)
    const strip = (a, b, p, q, tint, start, end) => {
      for (let i = start; i < end; i++) {
        const j = (i + 1) % a.length
        f.face([[...a[i], p], [...a[j], p], [...b[j], q], [...b[i], q]], tint)
      }
    }
    strip(inner, inner, z, deep, recess, 0, inner.length)
    if (!open) {
      const spring = top - r * 1.45
      for (let i = 1; i < inner.length - 1; i++) {
        f.face([[...inner[0], deep], [...inner[i], deep], [...inner[i + 1], deep]],
          type === 'vent' ? iron : 0x5d707b, type === 'vent' ? 0 : 9.375)
      }
      if (type !== 'vent') {
        f.box(x-r-0.055, y-0.09, z-0.05, x+r+0.055, y, z+0.09, ash)
        for (let h = y + 1; h < spring; h += 1.32) {
          f.box(x-r, h, deep, x+r, h+0.053, deep+0.047, iron)
        }
        if (r > 0.46) f.box(x-0.037, y, deep, x+0.037, top-0.06, deep+0.06, iron)
      }
    }
    const portal = type === 'portal'
    const orders = portal ? 5 : r > 0.45 ? 2 : 1
    for (let n = 0; n < orders; n++) {
      const a = arch(n * 0.125), b = arch(n * 0.125 + 0.094)
      const out = z + (portal ? 0.1 + n * 0.072 : 0.085 + n * 0.047)
      const start = portal || type === 'long' ? 0 : 1, end = a.length - 1 - start
      strip(a, a, z, out, recess, start, end)
      strip(a, b, out, out, warm, start, end)
      strip(b, b, out, z, clay, start, end)
    }
  }
  const ids = earcut(points.flat(), holes)
  for (let i = 0; i < ids.length; i += 3) f.face(ids.slice(i, i+3).map(j => [...points[j], z]), color)
}

function cross({ box }, x, y, z, size) {
  const bar = (u, h, w, t) => box(x+(u-w)*size, y+h*size, z-0.045, x+(u+w)*size, y+(h+t)*size, z+0.045, copper)
  bar(0, 0, 0.045, 1)
  bar(0, 0.6, 0.28, 0.067)
  bar(0, 0.82, 0.16, 0.055)
  bar(0, 0.22, 0.12, 0.17)
}

function belfry({ box, face }) {
  const x = 9.44, z = -2.31, r = 2.125
  box(x-r-0.11, 20.22, z-r-0.09, x+r+0.1, 20.53, z+r+0.27, clay)
  box(x-r-0.18, 20.45, z-r-0.13, x+r+0.18, 20.61, z+r+0.34, warm)
  for (const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const pt = (a,h,b) => [x + a*u - b*v, h, z + a*v + b*u]
    const frame = { face: (pts, c) => face(pts.map(p => pt(...p)), c) }
    wall(frame, [[-r,20.6],[r,20.6],[r,24.15],[-r,24.15]], r, brick,
      [-1.32,0,1.32].map(a => [a,20.74,23.08,0.51]), true)
    const apex = pt(0,31.6,0)
    face([pt(-2.34,24.15,2.34),pt(2.34,24.15,2.34),apex],0x45536b,0,1-0.1*v+0.11*u)
    for (let i=-3; i<=3; i++) {
      face([pt(i*0.585-0.037,24.15,2.37),pt(i*0.585+0.037,24.15,2.37),apex],iron)
    }
  }
  box(x-2.34,23.96,z-2.34,x+2.34,24.15,z+2.34,iron)
  box(x-0.17,31.16,z-0.17,x+0.17,31.71,z+0.17,copper)
  cross({ box }, x, 31.7, z, 2.04)
}

function mass(f, plan, height) {
  const roof = plan.map(([x,d]) => [x,height(x,d),-d])
  // Leave the street edge to the window wall.
  const ids = earcut(plan.flat())
  for (let i=0; i<ids.length; i+=3) f.face(ids.slice(i,i+3).map(j => roof[j]), slate, 5)
  for (let i=1; i<roof.length; i++) {
    const a=roof[i], b=roof[(i+1)%roof.length]
    f.face([a,b,[b[0],base,b[2]],[a[0],base,a[2]]],clay)
  }
}

function east(f, fit) {
  const { box, face } = f
  // An inclined roof from Avenue A runs into a flat upper section.
  const edge = [[0,14.06], [3.42,18.67], [7.315,18.67], [11.565,15.8]]
  for (let i=1;i<edge.length;i++) {
    const [l,y] = edge[i-1], [r,h] = edge[i]
    const rear = x => -15.604 - 0.039*x
    const depth = r > 7.32 ? -4.5 : 0
    face([[l,y,depth],[r,h,depth],[r,h,rear(r)],[l,y,rear(l)]],slate)
    face([[l,y,rear(l)],[r,h,rear(r)],[r,base,rear(r)],[l,base,rear(l)]],clay)
  }
  face([[0,base,0],[0,14.06,0],[0,14.06,-15.604],[0,base,-15.604]],brick)
  face([[11.565,base,-4.5],[11.565,15.8,-4.5],[11.565,15.8,-16.055],[11.565,base,-16.055]],clay)
  box(11.5,base,-16.07,13.12,15.79,-13.09,clay)
  const lights = []
  for (const x of [1.74,5.14]) lights.push([x,1.96,5.15,0.64],[x,7.35,10.38,0.49])
  for (const x of [1.08,5.8]) lights.push([x,12.91,15.01,0.43])
  wall(f, [[0,base],[7.315,base],[7.315,18.67],[3.42,19.3],[0,14.06]], 0, brick, lights)
  for (const y of [1.49,7.06,11.77,15.75]) {
    const start = y > 14 ? 1.22 : 0
    box(start,y,-0.06,7.31,y+0.13,0.098,clay)
    if (y > 14) for (let x=1.31; x<7.2; x+=0.24) box(x,y-0.12,0,x+0.128,y,0.081,warm)
  }
  face([[0,14.06,0],[3.42,19.3,0],[3.42,18.67,-0.17],[0,14.06,-0.17]],clay)
  face([[3.42,19.3,0],[7.315,18.67,0],[7.315,18.67,-0.17],[3.42,18.67,-0.17]],clay)
  box(2.22,11.62,-0.18,4.64,17.66,0.39,brick)
  box(2.72,13.26,0.38,4.15,15.38,0.5,clay)
  box(2.83,13.39,0.49,4.04,15.24,0.56,warm)
  for (const x of [2.99,3.89]) {
    box(x-0.43,17.49,-0.63,x+0.43,18.25,0.32,brick)
    box(x-0.32,18.24,-0.52,x+0.32,23.01,0.22,clay)
    box(x-0.4,22.64,-0.57,x+0.4,22.96,0.28,brick)
    box(x-0.34,22.96,-0.5,x+0.34,23.15,0.23,iron)
  }
  wall(f, [[7.315,base],[11.565,base],[11.565,20.5],[7.315,20.5]],0,brick,
    [...fit.lancets.map(row => [...row,0.355]),[8.42,16.9,19.04,0.36],[10.46,16.9,19.04,0.36]])
  box(7.315,base,-4.51,11.565,20.32,-0.3,brick)
  for (const x of [7.315,11.565]) face([[x,base,0],[x,20.4,0],[x,20.4,-0.32],[x,base,-0.32]],brick)
  for (const y of [1.29,15.78,16.82,20.19]) box(7.28,y,-0.06,11.62,y+0.11,0.115,clay)
  for (let x=7.4;x<11.55;x+=0.225) box(x,15.65,0,x+0.106,15.78,0.09,warm)
  box(8.04,2.05,-0.05,8.74,3.36,0.11,iron)
  box(8.13,2.17,0.09,8.65,3.2,0.15,ash)
  belfry(f)
}

function west(f) {
  const { face, box } = f
  mass(f, [[11.36,3.02],[19.27,2.98],[29.99,3.52],[34.024,3.808],[33.776,13.124],
    [29.74,12.84],[18.95,13.3],[13.28,13.11],[11.36,13.08]], () => 15.8)
  const ridge = x => 19.366 - 1.46 * Math.abs(x-24.85)
  for (const [l,r] of [[19.25,24.85],[24.85,30.198]]) {
    const rear = x => -16.33 - (x-19.25)*0.014
    face([[l,ridge(l),-0.4],[r,ridge(r),-0.4],[r,ridge(r),rear(r)],[l,ridge(l),rear(l)]],slate)
    face([[l,base,rear(l)],[r,base,rear(r)],[r,ridge(r),rear(r)],[l,ridge(l),rear(l)]],clay)
  }
  for (const x of [19.25,30.198]) {
    const d = -16.33 - (x-19.25)*0.014
    face([[x,base,-0.4],[x,ridge(x),-0.4],[x,ridge(x),d],[x,base,d]],clay)
  }
  const vents = [-2,-1,0,1,2].map(i => [24.85+i*0.62,16.09,17.27-0.17*Math.abs(i),0.18,'vent'])
  wall(f,[[19.25,base],[30.198,base],[30.198,ridge(30.198)],[24.85,19.7],[19.25,ridge(19.25)]],-0.4,warm,
    [[22.46,2.86,10.66,0.86,'long'],[24.85,2.86,13.1,0.95,'long'],[27.24,2.86,10.66,0.86,'long'],...vents])
  for (const y of [0.92,1.09]) box(19.21,y,-0.48,30.23,y+0.08,-0.28,clay)
  box(23.02,15.89,-0.45,26.68,16.04,-0.27,clay)
  cross(f,24.85,19.6,-0.64,2.35)
  wall(f,[[11.34,base],[19.29,base],[19.29,15.8],[11.34,15.8]],-3,brick,
    Array.from({ length: 6 }, (_,i) => [12.04+i*1.31,8.65,12.01,0.486]))
  box(11.34,12.39,-3.15,19.29,12.56,-2.84,warm)
  box(11.34,12.57,-3.02,19.29,15.81,-2.989,slate)
}

function porch(f) {
  const { face, box } = f, x=15.53
  const a=x-2.33, b=x+2.33
  for (const side of [a,b]) {
    face([[side,base,0],[side,5.36,0],[side,5.36,-3],[side,base,-3]],brick)
    face([[side,5.36,0],[x,8.19,0],[x,8.19,-3],[side,5.36,-3]],slate)
    box(side-0.13,base,-0.19,side+0.13,5.38,0.29,clay)
    for (let i=0; i<5; i++) {
      const u=side+(x-side)*i/5
      box(u-0.13,5.21+i*0.58,-0.16,u+0.13,5.57+i*0.58,0.21,clay)
    }
  }
  wall(f, [[a,base],[b,base],[b,5.37],[x,8.21],[a,5.37]],0,warm,[[x,0.75,5.92,1.37,'portal']])
  cross(f,x,8.13,-0.09,2.19)
  for (const s of [-1,1]) {
    const u=x+0.666*s
    box(u-0.664,0.71,-0.42,u+0.664,3.16,-0.31,0x472a24)
    for (const y of [1.08,2.13]) for (const k of [-0.3,0.3]) {
      box(u+k-0.227,y,-0.32,u+k+0.227,y+0.73,-0.257,0x653f34)
    }
    for (const shift of [0.39,0.91]) {
      const center=x+s*shift
      box(center-0.039,3.16,-0.44,center+0.039,5.96-shift*0.9,-0.36,iron)
    }
  }
  box(x-1.37,3.1,-0.43,x+1.37,3.29,-0.19,iron)
  for (let i=0;i<5;i++) box(x-1.6,base,i?0.66+i*0.29:-0.48,x+1.6,0.75-i*0.15,0.95+i*0.29,clay)
  for (const [l,r] of [[0,13.69],[17.21,30.25]]) {
    for (const y of [0.22,1.18,1.34]) box(l,y,1.76,r,y+0.047,1.813,iron)
    for (let u=l;u<r;u+=0.165) box(u,base,1.77,u+0.031,1.44,1.8,iron)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  east(f, spec.fit)
  west(f)
  porch(f)
}
