import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { trimBands } from '../../kit/trim.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { TILE } from '../../geo.js'

// Kingsbridge Avenue. +z points out from the front doors, x toward the right tower.
const brick = 0xb6a694, side = 0xa99888, light = 0xdbd2c0, trim = 0xeee9dc
const ash = 0x8a8079, slate = 0x625d60, iron = 0x27272c, pane = 0x283143

// Elliptical heads: in addition to the visible band, close the projecting soffit.
function head({ face }, x, y, w, h, z, width, color, depth = 0) {
  const p = (i,r,d) => [x+(w+r)*Math.cos(i*Math.PI/16),y+(h+r)*Math.sin(i*Math.PI/16),z-d]
  for (let i = 0; i < 16; i++) {
    face([p(i,0,0),p(i,width,0),p(i+1,width,0),p(i+1,0,0)],color)
    if (depth) face([p(i,0,0),p(i+1,0,0),p(i+1,0,depth),p(i,0,depth)],ash)
  }
}

function headFill(f, x, spring, radius, rise, z, color) {
  archHead(f,{x,spring,radius,rise,segments:16},({fan})=>fan(z,color))
}

function gable({ face }, l,r,a,b,peak,pitch,leftRidge,rightRidge) {
  const point = (x,z,c) => [x,peak-pitch*Math.abs(x-c),z]
  const front = [l,leftRidge,r].map(x=>point(x,a,leftRidge))
  const rear = [l,rightRidge,r].map(x=>point(x,b,rightRidge))
  const base = p => [p[0],-1.38,p[2]]
  for (let i=0;i<2;i++) {
    face([front[i],front[i+1],rear[i+1],rear[i]],slate,5,0.86+0.12*i)
    for (const row of [front,rear]) {
      face([base(row[i]),base(row[i+1]),row[i+1],row[i]],side,-1)
    }
    const f=front[2*i], t=rear[2*i]
    face([base(f),base(t),t,f],brick,-1)
  }
}

function nave(f, batch, ring) {
  const { face, box } = f
  // Stop short of the lower right octagon at the front. Continuing to the full
  // eave here would put pitched roof above the scanned 13 m tower platform.
  gable(f,1.0,16.19,-0.04,-4.03,17.98,0.572,9.9,9.85)
  gable(f,1.0,18.19,-3.98,-39.03,17.98,0.572,9.85,9.44)
  gable(f,4.55,14.41,-39,-44.4,15.8,0.56,9.41,9.41)
  box(-1.56,-1.39,-44.27,4.56,6.39,-38.5,brick,-1)
  box(14.39,-1.39,-44.53,20.58,6.72,-38.82,brick,-1)
  box(-3.18,-1.4,-38.67,1.48,6.63,-34.39,side,-1)
  box(18.13,-1.4,-38.86,22.14,6.62,-34.45,side,-1)
  // High rectangular cluster on the northeast shoulder of the low wing.
  box(14.52,6.48,-40.52,18.15,18.13,-38.45,side,-1)
  box(14.41,18.13,-40.61,18.26,18.32,-38.34,ash,5)
  for (const [l,r] of [[-3.3,2.5],[17.1,22.24]]) {
    const at = (x,z) => [x,13.72 - 0.345*Math.abs(z+29.19),z]
    const low = ([x,,z]) => [x,-1.36,z]
    for (const [a,b] of [[-23.83,-29.19],[-29.19,-34.51]]) {
      const p=at(l,a), q=at(r,a), s=at(r,b), t=at(l,b)
      face([p,q,s,t],slate,5)
      for (const [v,w] of [[p,t],[q,s]]) face([low(v),low(w),w,v],side,-1)
      if (a===-23.83) face([low(p),low(q),q,p],brick,-1)
      else face([low(s),low(t),t,s],brick,-1)
    }
  }
  box(-3.34,-1.41,-23.85,1.55,4.64,-20.82,brick,-1)
  box(-3.39,4.64,-23.86,1.56,4.74,-20.77,light)
  // Four tall lights visible down the left return. The tower hides the first bay edge.
  // The ribs stand outboard of the map wall line by about half a metre.
  const [a,b] = ring.slice(16,18)
  const dx = b[0]-a[0], dz = b[1]-a[1]
  const k = 0.475*4096/TILE/Math.hypot(dx,dz)
  const offset = ([x,z]) => [x-dz*k,z+dx*k]
  const wall = rowFrame(batch,offset(a),offset(b),-0.68)
  wall.box(-2.47,-1.38,-0.47,16.9,12.8,0.015,brick,-1)
  for (const x of [-1.07,2.93,6.93,10.93]) {
    panel(wall,x-0.85,4.04,x+0.85,10.47,0.14,pane,9.375)
    headFill(wall,x,10.47,0.85,0.32,0.14,pane)
    head(wall,x,10.47,0.85,0.32,0.23,0.16,trim,0.10)
    wall.box(x-0.04,4,0.12,x+0.04,10.77,0.2,ash)
    wall.box(x-1,3.91,0,x+1,4.06,0.29,trim)
    for (const u of [x-0.95,x+0.95]) wall.box(u-0.09,4,0,u+0.09,10.47,0.24,light)
    for (let j=1;j<=5;j++) panel(wall,x-0.85,4+j*1.2,x+0.85,4.055+j*1.2,0.18,ash)
    wall.box(x-1.49,2.35,-0.1,x-1.19,11.99,0.38,light,-1)
  }
  for (const y of [1.3,2.41,11.55,12.77]) wall.box(-2.46,y,-0.18,16.9,y+0.15,0.21,light)
}

// Two lower slits on adjacent faces of the left octagon, with another
// tall narrow opening on the return. Split the wall for actual reveals.
function towerLights(f, i, top) {
  const edge = 2.265*Math.sin(Math.PI/8), depth = 2.265*Math.cos(Math.PI/8)
  const shade = 0.91+0.09*Math.cos(i*Math.PI/4)
  const wall = (l,b,r,t) => panel(f,l,b,r,t,depth,brick,-1,shade)
  const openings = [[3.47,4.58]]
  if (i===6) openings.push([8.74,10.54])
  const u = i===6 ? 0.12 : 0.2, l = u-0.31, r = u+0.31
  let y = -1.39
  for (const [b,t] of openings) {
    wall(-edge,y,edge,b)
    wall(-edge,b,l,t)
    wall(r,b,edge,t)
    panel(f,l,b,r,t,depth-0.16,pane)
    rectReveal(f,l,b,r,t,{from:depth-0.16,to:depth,color:light,light:[1,0.82,0.46,0.69]})
    for (const [lo,hi] of [[b-0.11,b],[t,t+0.14]]) {
      panel(f,l-0.08,lo,r+0.08,hi,2.19,trim)
      rectReveal(f,l-0.08,lo,r+0.08,hi,{from:depth,to:2.19,color:light,light:[0.58,0.86,1,0.76]})
    }
    y = t
  }
  wall(-edge,y,edge,top)
}

function tower(f, x, left) {
  const { face, box } = f
  const ray = (i,r,h) => [x+r*Math.sin((i-0.5)*Math.PI/4),h,-2+r*Math.cos((i-0.5)*Math.PI/4)]
  function tier(a,r,b,R,color,kind=0,faces=8) {
    for (let i=0;i<faces;i++) {
      const points = [ray(i,r,a),ray(i+1,r,a),ray(i+1,R,b)]
      if (R) points.push(ray(i,R,b))
      face(points,color,kind,0.91+0.09*Math.cos(i*Math.PI/4))
    }
  }
  const top = left ? 16.12 : 13.05
  tier(-1.39,2.265,top,2.265,brick,-1,left ? 6 : 8)
  tier(top,2.265,top,0,ash,5)
  const courses = left ? [1.12,2.24,5.29,13.71,top-0.24] : [1.12,2.52,5.51,9.74,12.11,top-0.24]
  const stripes = left ? [3.01,4.58,8.28,10.54,11.68,12.65] : [3.4,10.8,12.42]
  for (const h of courses) tier(h,2.29,h+0.16,2.29,light)
  for (const h of stripes) tier(h,2.28,h+0.46,2.28,0xcfc2ae,-1)
  if (!left) return
  tier(16.1,2.27,16.38,1.91,trim)
  tier(16.38,1.91,19.74,1.91,0xd6dce2)
  tier(19.74,1.96,19.93,1.96,trim)
  tier(19.93,1.96,20.06,1.01,ash)
  for (let i=0;i<8;i++) {
    const angle = i*Math.PI/4
    const p = ([u,h,d]) => [x+Math.sin(angle)*d+Math.cos(angle)*u,h,-2+Math.cos(angle)*d-Math.sin(angle)*u]
    const facet = {face: (points,...args) => face(points.map(p),...args)}
    panel(facet,-0.47,17.12,0.47,18.67,1.79,iron)
    headFill(facet,0,18.67,0.47,0.48,1.79,iron)
    head(facet,0,18.67,0.47,0.48,1.82,0.083,trim)
    for (let j=0;j<10;j++) {
      const y=17.17+0.193*j, w=j===9 ? 0.36 : 0.47
      panel(facet,-w,y,w,y+0.075,1.84,trim)
    }
    for (const h of [16.7,17.04,19.36]) panel(facet,-0.58,h,0.58,h+0.07,1.81,trim)
    for (const u of [-0.61,0.61]) panel(facet,u-0.07,16.37,u+0.07,19.74,1.81,trim)
    for (const u of [-0.36,0,0.36]) panel(facet,u-0.1,19.47,u+0.1,19.63,1.81,slate)
    const [u,,z] = ray(i,1.9,16.4)
    box(u-0.07,16.4,z-0.07,u+0.07,20.16,z+0.07,trim)
    if (i>=6) towerLights(facet,i,top)
  }
  // Chevron bars wrap the eight facets. Break the repeat at each dark collar.
  const radius = h => 0.99-0.095*(h-20)
  tier(20,0.99,29.5,radius(29.5),0x483e38)
  for (let j=0;j<6;j++) {
    const y = 20+j*1.58
    tier(y,radius(y)+0.045,y+0.11,radius(y)+0.045,iron)
    for (let i=0;i<8;i++) {
      const edge = (k,h) => ray(k,radius(h)+0.025,h)
      for (let n=0;n<3;n++) {
        const h = y+0.19+n*0.41
        const mid = a => edge(i+0.5,a+0.32).map((v,b)=> b===1 ? v : v*0.924+(b===0 ? x : -2)*0.076)
        for (const k of [i,i+1]) face([edge(k,h),edge(k,h+0.081),mid(h+0.081),mid(h)],light)
      }
    }
  }
  tier(29.46,0.21,29.67,0.08,iron)
  box(x-0.052,29.64,-2.052,x+0.052,31.13,-1.948,iron)
  box(x-0.47,30.64,-2.057,x+0.47,30.75,-1.943,iron)
}

// The glass stays behind both lips of the arch. The brick spandrels meet
// the outer edge of the hood, not the spring line across the opening.
function greatWindow(f, c) {
  const { box, face } = f
  const spring = 12.84, radius = 3.48, rise = 1.42, glass = 0.086
  const arch = { x:c, spring, radius, rise, segments:20 }
  panel(f,c-radius,5.1,c+radius,spring,glass,pane,9.375)
  archHead(f,arch,({ fan, band }) => {
    fan(glass,pane,9.375)
    band(0,glass,0,0.35,ash)
    band(0,0.35,0.08,0.38,light)
    band(0.08,0.38,0.08,0.86,side)
    band(0.08,0.86,0.14,0.9,light)
    band(0.14,0.9,0.14,0.98,ash)
    band(0.14,0.98,0.22,0.98,trim)
    band(0.22,0.98,0.22,0.56,light)
  })
  const wall = { face: (points,color) => face(points.map(([x,y])=>[x,y,0.56]),color,-1) }
  archHead(wall,{...arch,radius:radius+0.22,rise:rise+0.22},({ spandrel }) => {
    spandrel(14.7,brick)
  })

  // Two continuous bars divide the centre into thirds. Heavier transoms
  // separate groups of three panes; the last light runs into the curve.
  for (const dx of [-2.58,-0.51,0.51,2.58]) {
    const top = spring + rise*Math.sqrt(1-(dx/radius)**2)
    box(c+dx-0.045,6.06,0.06,c+dx+0.045,top,0.195,ash)
  }
  for (let i=0;i<=10;i++) {
    const major = i%3===0, y = 6.97+i*0.64
    const r = y < spring ? radius : radius*Math.sqrt(1-((y-spring)/rise)**2)
    const half = major ? 0.055 : 0.033
    box(c-r,y-half,0.06,c+r,y+half,major ? 0.22 : 0.16,major ? ash : slate)
  }
}

function screenPier(f, x, inner) {
  const { box, face } = f
  const h = inner ? 17.93 : 16.34
  box(x-0.305,5.5,0.02,x+0.305,10.62,1.01,brick,-1)
  box(x-0.36,10.6,0.01,x+0.36,10.82,1.08,trim)
  // Both the front and the deep stone cheeks narrow above the ledge.
  const lo = (s,z) => [x+s*0.25,10.82,z]
  const hi = (s,z) => [x+s*0.086,h,z]
  face([lo(-1,1.1),lo(1,1.1),hi(1,1.02),hi(-1,1.02)],trim)
  for (const s of [-1,1]) {
    face([lo(s,0.02),lo(s,1.1),hi(s,1.02),hi(s,0.02)],light,0,s<0 ? 0.73 : 0.85)
  }
  box(x-0.19,h-0.07,0.53,x+0.19,h+0.08,1.06,trim)
  if (!inner) {
    // Hooded drops at the two outside stops; the small recesses read dark.
    trimBands(f,x,x,[
      [10.12,10.26,0.23,0.93,1.27,ash],
      [10.26,10.65,0.2,0.91,1.23,light],
      [10.65,10.75,0.25,0.92,1.31,trim],
    ])
    for (const u of [-0.1,0.1]) panel(f,x+u-0.048,10.33,x+u+0.048,10.57,1.25,slate)
  }
}

function screen(f) {
  const { face, box } = f
  const c = 9.86
  // The shoulders step up in front of the pitched nave and over the small octagon.
  for (const s of [-1,1]) {
    const slab = (a,b,y,h,z) => {
      const u=c+s*a, v=c+s*b
      box(Math.min(u,v),y,-1.22,Math.max(u,v),h,z,brick,-1)
      box(Math.min(u,v),h,-1.24,Math.max(u,v),h+0.105,z+0.051,light)
    }
    slab(3.47,6.73,-1.4,15.97,0.33)
    slab(6.12,9.16,-1.4,12.98,0.41)
    slab(4.05,6.77,-1.4,10.77,0.58)
    slab(6.49,9.5,-1.4,10.41,0.55)
    for (const dx of [3.69,4.66,5.89,6.61]) {
      const u=c+dx*s
      trimBands(f,u,u,[[10.57,15.88,0.088,0.32,0.58,light],[15.81,15.93,0.123,0.31,0.61,trim]])
    }
    for (const dx of [4.25,5.69,6.73]) {
      const u=c+s*dx, h=dx>6 ? 12.94 : 10.72
      box(u-0.136,1.42,0.51,u+0.136,h,0.735,light,-1)
      box(u-0.165,h-0.11,0.37,u+0.165,h+0.08,0.78,trim)
    }
    const end=c+s*3.75
    for (const z of [-0.14,0.56]) {
      const bottom = z < 0 ? 12.8 : 14.7
      face([[c,bottom,z],[end,bottom,z],[end,16,z],[c,18.42,z]],brick,-1)
    }
    face([[c,18.42,-0.14],[end,16,-0.14],[end,16,0.6],[c,18.42,0.6]],light)
    face([[c,18.42,0.6],[end,16,0.6],[end,15.86,0.6],[c,18.28,0.6]],trim)
    for (const y of [1.2,2.5,8.33,10.25]) {
      const x = s===1 ? 13.92 : 0.34
      box(x,y,0.28,x+5.42,y+0.15,0.61,light)
    }
  }
  greatWindow(f,c)
  for (const dx of [-3.53,-1.77,1.77,3.53]) screenPier(f,c+dx,Math.abs(dx)<2)
  // A narrow canopied recess interrupts the centre fin above the arch.
  box(c-0.44,14.79,0.54,c+0.44,18.55,0.89,light)
  panel(f,c-0.34,15.09,c+0.34,17.65,0.907,ash)
  for (const h of [14.91,17.65,18.55]) box(c-0.53,h,0.45,c+0.53,h+0.19,1.19,trim)
  box(c-0.2,15.1,0.92,c+0.2,16.82,1.068,light)
  box(c-0.13,16.82,0.92,c+0.13,17.12,1.068,trim)
  for (const x of [8.86,9.86]) box(x-0.20,18.01,-0.21,x+0.20,18.86,0.61,trim)
}

function porch(f) {
  const { face, box } = f
  const doors = [6.42,9.86,13.3]
  box(4.12,4.63,-0.13,15.61,5.95,1.58,side,-1)
  box(4.02,5.95,0.14,15.7,6.11,1.67,light)
  box(4.07,5.07,0.17,15.64,5.17,1.65,trim)
  for (const x of doors) {
    panel(f,x-1.47,1.3,x+1.47,4.78,0.64,ash)
    panel(f,x-1.03,1.32,x+1.03,4.01,1.11,0x5e3021)
    headFill(f,x,4.01,1.03,0.26,1.11,0x5e3021)
    head(f,x,4.14,1.41,0.49,1.57,0.17,light,0.94)
    head(f,x,4.14,1.19,0.35,1.11,0.18,ash,0.46)
    panel(f,x-0.02,1.42,x+0.02,4.26,1.14,iron)
    for (const s of [-1,1]) {
      for (let j=0;j<4;j++) {
        const u=x+s*(0.123+0.24*j)
        box(u-0.093,1.53,1.10,u+0.093,3.98,1.141,0x774331,-1)
      }
      const u=x+s*0.108
      box(u-0.018,2.27,1.136,u+0.018,2.72,1.206,light)
    }
  }
  for (const x of [4.7,8.14,11.58,15.02]) {
    box(x-0.33,1.31,0.08,x+0.33,5.08,1.59,brick,-1)
    box(x-0.34,1.3,1.02,x+0.34,1.63,1.66,light)
    box(x-0.125,5.07,1.54,x+0.125,6.03,1.82,light)
    box(x-0.17,4.97,1.47,x+0.17,5.09,1.88,trim)
    if (x>5 && x<15) {
      box(x-0.13,3.61,1.56,x+0.13,4.47,1.93,iron)
      box(x-0.075,3.73,1.93,x+0.075,4.31,1.955,0xffefc7,9)
      box(x-0.19,4.45,1.57,x+0.19,4.53,2,iron)
    }
  }
  box(4.03,1.32,0.37,4.44,5.1,1.57,light)
  box(15.28,1.32,0.37,15.66,5.1,1.57,light)
  box(4.29,2.29,1.58,5.07,3.96,1.69,trim)
  panel(f,4.33,2.34,5.03,3.91,1.705,iron)
  box(4.12,-1.4,0,15.61,1.39,1.87,light)
  for (let j=0;j<9;j++) {
    const z=1.87+j*0.29
    box(4.62,-1.36,z,15.11,1.39-(j+1)*0.139,z+0.29,0xc5baad,-1)
  }
  for (const u of [4.37,15.36]) {
    box(u-0.25,-1.4,1.48,u+0.25,1.42,4.52,brick,-1)
    box(u-0.28,1.42,1.48,u+0.28,1.53,4.56,light)
  }
  for (const x of [4.96,7.24,9.87,12.48,14.75]) {
    for (const z of [1.9,3.12,4.36]) box(x-0.025,0.07,z-0.025,x+0.025,2.24-0.49*(z-1.9),z+0.025,iron)
    face([[x-0.038,2.25,1.84],[x+0.038,2.25,1.84],[x+0.038,1,4.42],[x-0.038,1,4.42]],iron)
    face([[x,2.25,1.84],[x,2.18,1.84],[x,0.93,4.42],[x,1,4.42]],iron)
  }
}

export function draw(batch,{ring}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  nave(f,batch,ring)
  tower(f,0.87,true)
  tower(f,17.86,false)
  screen(f)
  porch(f)
}
