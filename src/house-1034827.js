import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// The sloping nave, not the separate towers. x runs north along Fifth Avenue.
const stone = 0x926959

function nave({ face }, { ring, fit }) {
  const [[a, b], [p, q]] = ring
  const unit = TILE / 4096 / Math.hypot(p - a, q - b)
  const plan = ring.map(([x, z]) => [
    ((x - a) * (p - a) + (z - b) * (q - b)) * unit,
    ((x - a) * (q - b) - (z - b) * (p - a)) * unit,
  ])
  const axis = d => fit.axis + fit.drift * d
  const roof = ([x, d]) => {
    const off = x - axis(d)
    return [x, fit.ridge + Math.min(fit.southSlope * off, -fit.northSlope * off), -d]
  }
  const [aX, aD] = plan[5], [bX, bD] = plan[4]
  const t = (axis(aD) - aX) / (bX - aX - fit.drift * (bD - aD))
  const back = aD + t * (bD - aD)
  const vertex = plan.map(roof)
  // Split the end walls at the two ridge intersections and each plane at the tower jog.
  vertex.push(roof([axis(0), 0]), roof([axis(back), back]))
  for (const [i, j] of [[1,2], [2,3], [3,4], [4,9], [9,5], [5,6], [6,7], [7,0]]) {
    const l = vertex[i], r = vertex[j]
    face([[l[0], -1.4, l[2]], [r[0], -1.4, r[2]], r, l], stone, 0, 0.81)
  }
  for (const [i, j, k, light] of [
    [8,1,2,0.81], [8,2,9,0.81], [2,3,4,0.81], [2,4,9,0.81],
    [8,0,7,1.05], [8,7,9,1.05], [7,6,5,1.05], [7,5,9,1.05],
  ]) face([vertex[i], vertex[j], vertex[k]], 0x7d9e88, 5, light)
  return [vertex[0], vertex[8], vertex[1]]
}

const ashlar = 0xac806b, cap = 0xc69c82, shade = 0x684b42, iron = 0x30262a
const pane = 0x36404a, dark = 0x211b20, timber = 0x563a33

function wall({ face, box }) {
  function panel(l, y, r, h, z, tint, kind = 0) {
    face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], tint, kind)
  }
  function bar(x, y, X, Y, w, z, color) {
    const s = w / (2 * Math.hypot(X - x, Y - y))
    const a = (Y - y) * s, b = (x - X) * s
    face([[x+a,y+b,z], [X+a,Y+b,z], [X-a,Y-b,z], [x-a,y-b,z]], color)
  }
  function ring(cx, y, radius, width, z, tint, n = 12) {
    const pt = (i, r) => [cx + r * Math.cos(2*Math.PI*i/n), y + r * Math.sin(2*Math.PI*i/n), z]
    for (let i = 0; i < n; i++) {
      face([pt(i,radius), pt(i+1,radius), pt(i+1,radius-width), pt(i,radius-width)], tint)
    }
  }
  // Two arcs meet at the crown. Return the piecewise arch for the stone casing
  // and for the spandrels above it: no solid wall across the glazing or door.
  function pointed(cx, y, r, spring, apex, z, back, color, kind, n = 16) {
    const rise = apex - spring
    const radius = (r*r + rise*rise) / (2*r)
    const angle = Math.atan2(rise, radius-r)
    function point(i, t, depth) {
      const side = i <= n/2 ? -1 : 1
      const a = Math.min(i,n-i) * 2*angle/n
      return [cx + side * (r+t)*(1-(1-Math.cos(a))/(1-Math.cos(angle))),
        spring + (radius+t)*Math.sin(a), depth]
    }
    panel(cx-r, y, cx+r, spring, back, color, kind)
    for (const s of [-1,1]) {
      const x = cx+s*r
      face([[x,y,z], [x,spring,z], [x,spring,back], [x,y,back]], shade, 0, 0.68)
    }
    for (let i=0; i<n; i++) {
      const a = point(i,0,back), b = point(i+1,0,back)
      face([a,b,[cx,spring,back]], color, kind)
      face([a,b,point(i+1,0,z),point(i,0,z)], shade, 0, 0.61)
    }
    function molding(t, width, depth, tint) {
      for (let i=0; i<n; i++) face([point(i,t,depth),point(i+1,t,depth),
        point(i+1,t+width,depth), point(i,t+width,depth)], tint)
      for (const s of [-1,1]) {
        const x=cx+s*(r+t)
        panel(x,y,x+s*width,spring,depth,tint)
      }
    }
    function surround(l, rgt, top, tint) {
      panel(l,y,cx-r,top,z,tint)
      panel(cx+r,y,rgt,top,z,tint)
      for (let i=0; i<n; i++) {
        const a=point(i,0,z), b=point(i+1,0,z)
        face([a,b,[b[0],top,z],[a[0],top,z]],tint)
      }
    }
    return { molding, surround }
  }
  return { face, box, panel, bar, ring, pointed }
}

function wheel({ ring, bar }, x, y, r, z, count) {
  ring(x,y,r,0.11,z,ashlar,24)
  ring(x,y,r*0.34,0.085,z+0.016,cap)
  for (let i=0; i<count; i++) {
    const a = 2*Math.PI*i/count
    const u = Math.cos(a), v = Math.sin(a)
    ring(x+r*0.627*u,y+r*0.627*v,r*0.26,0.078,z+0.03,ashlar)
    bar(x+r*0.91*u,y+r*0.91*v,x+r*u,y+r*v,0.09,z+0.02,cap)
  }
}

function tracery(f, x, front, w) {
  const { box, bar, ring, pointed } = f
  const lower = pointed(x,9.93,3.63,15.58,21.25,front,front-0.39,pane,9.375,24)
  lower.surround(0,w,22.37,stone)
  lower.molding(0,0.19,front+0.07,ashlar)
  lower.molding(0.19,0.14,front+0.04,shade)
  lower.molding(0.33,0.15,front+0.13,cap)
  for (let i=-3; i<=3; i++) {
    const l=x+i*1.21
    box(l-0.089,9.93,front-0.39,l+0.089,15.58,front-0.11,ashlar)
    if (i===3) continue
    for (const s of [0,1]) bar(l+s*1.21,15.56,l+0.605,16.24,0.12,front-0.08,cap)
  }
  for (const y of [11.75,13.23,14.7]) bar(x-3.63,y,x+3.63,y,0.055,front-0.34,iron)
  wheel(f,x,17.94,1.98,front-0.14,8)
  for (const s of [-1,1]) {
    const l=x+s*2.54
    ring(l,16.82,0.82,0.13,front-0.09,ashlar)
    ring(l,16.82,0.46,0.09,front-0.07,cap)
    bar(x+s*3.58,15.56,x+s*1.95,18.73,0.14,front-0.04,ashlar)
    bar(x+s*1.95,18.73,x,20.98,0.15,front-0.04,ashlar)
    const p=x+s*3.86
    box(p-0.36,15.3,front,p+0.36,15.59,front+0.26,ashlar)
  }
  ring(x,20.29,0.38,0.096,front-0.08,cap)
}

function gable(f, [left, top, right]) {
  const { panel, box, face, bar, ring, pointed } = f
  const x = top[0], w = right[0]
  // The front course crosses above the two towers' shoulders.
  box(0,22.37,-0.65,w,23.64,0.13,ashlar)
  box(0,22.27,-0.12,w,22.5,0.35,cap)
  box(0,23.42,-0.16,w,23.68,0.31,shade)
  for (let i=0; i<19; i++) {
    const p = (i+0.5)*w/19
    panel(p-0.19,22.71,p+0.19,23.22,0.15,shade)
    ring(p,22.965,0.33,0.083,0.19,cap,8)
  }
  const high = pointed(x,23.64,2.15,24.94,28.32,0,-0.26,pane,9.375)
  high.surround(x-2.46,x+2.46,28.5,stone)
  high.molding(0,0.13,0.08,ashlar)
  high.molding(0.13,0.14,0.11,shade)
  wheel(f,x,25.67,1.13,-0.12,6)
  for (const s of [-1,1]) {
    bar(x+s*1.46,23.64,x+s*1.46,25.42,0.13,-0.11,cap)
    bar(x+s*1.46,25.42,x,27.75,0.17,-0.11,ashlar)
    ring(x+s*1.33,24.41,0.42,0.094,-0.09,ashlar)
  }
  const peak = top[1]+0.98
  for (const e of [left,right]) {
    const dx = x + Math.sign(e[0]-x)*2.46
    const y = 23.64 + (peak-23.64)*(e[0]-dx)/(e[0]-x)
    face([[e[0],23.64,0],[dx,23.64,0],[dx,y,0]],stone)
    face([[dx,28.5,0],[x,28.5,0],[x,peak,0],[dx,y,0]],stone)
    face([[e[0],23.64,0],[x,peak,0],[x,peak,-0.52],[e[0],23.64,-0.52]],ashlar)
    face([[e[0],23.64,-0.52],[x,peak,-0.52],[x,top[1]-0.4,-0.52],[e[0],e[1]-0.3,-0.52]],stone)
    bar(e[0],23.64,x,peak,0.28,0.18,shade)
    bar(e[0],23.84,x,peak+0.2,0.17,0.23,cap)
    bar(e[0],22.89,x,peak-0.75,0.17,0.13,ashlar)
  }
  box(x-0.26,peak-0.35,-0.46,x+0.26,peak+0.48,0.29,ashlar)
  box(x-0.14,peak+0.48,-0.33,x+0.14,peak+0.91,0.1,shade)
}

function porch(f, x, w) {
  const { panel, box, pointed, bar } = f
  box(0,-1.4,-1.48,w,1.02,0.56,stone)
  const high = pointed(x,1.02,2.7,5.45,8.22,0.56,-1.32,dark,0,20)
  high.surround(x-3.64,x+3.64,9.58,stone)
  high.molding(0,0.19,0.61,shade)
  high.molding(0.19,0.13,0.69,ashlar)
  for (let i=0; i<13; i++) {
    const a=x-3+0.5*i
    panel(a-0.12,8.95,a+0.12,9.26,0.585,shade)
    bar(a-0.13,9.26,a,9.44,0.057,0.62,cap)
    bar(a+0.13,9.26,a,9.44,0.057,0.62,cap)
  }
  for (const s of [-1,1]) {
    const p=x+s*5.28
    const door=pointed(p,1.02,1.06,3.45,4.93,0.56,-0.44,dark,0)
    door.surround(s<0 ? 0 : x+3.64,s<0 ? x-3.64 : w,9.58,stone)
    door.molding(0,0.18,0.63,shade)
    door.molding(0.18,0.14,0.74,ashlar)
    panel(p-0.86,1.02,p+0.86,3.39,-0.37,timber)
    panel(p-0.054,1.02,p+0.054,3.39,-0.32,iron)
    const j=x+s*3.54
    box(j-0.34,0,-0.04,j+0.34,10.86,0.95,stone)
    for (const y of [1.18,5.72,9.47,10.5]) box(j-0.46,y,0.29,j+0.46,y+0.21,1.08,ashlar)
    box(j-0.18,10.86,0.08,j+0.18,11.67,0.73,ashlar)
    const l=x+s*0.89
    panel(l-0.86,1.02,l+0.86,4.28,-1.27,timber)
    for (const y of [1.31,2.79]) {
      panel(l-0.66,y,l+0.66,y+1.16,-1.24,iron)
      panel(l-0.54,y+0.09,l+0.54,y+1.07,-1.2,timber)
    }
    for (let i=0; i<6; i++) {
      const z=1.07+0.295*i
      box(j-0.28,-0.08,z,j+0.28,1.39-0.17*i,z+0.295,ashlar)
    }
  }

  // Horizontal beds on the broad flanks and stone hoods over the side doors.
  for (let i=0; i<28; i++) {
    const y=10.14+i*0.43
    const width = y<15.65 ? 4.21 : 4.21-0.076*(y-15.65)**2
    panel(0.04,y,x-width,y+0.023,0.022,0x805a4d)
    panel(x+width,y,w-0.04,y+0.023,0.022,0x805a4d)
  }
  for (const s of [-1,1]) {
    const p=x+s*5.28
    for (let i=0; i<10; i++) {
      const y=5.42+i*0.4
      panel(p-1.14,y,p+1.14,y+0.02,0.578,0x805a4d)
    }
    box(p-1.44,5.35,0.55,p+1.44,5.59,0.83,ashlar)
    for (const offset of [-1.21,1.21]) {
      const t=p+offset
      box(t-0.14,1.04,0.56,t+0.14,3.46,0.83,ashlar)
      box(t-0.22,3.35,0.59,t+0.22,3.6,0.89,cap)
    }
    const l=x+s*2.53
    for (let i=0; i<6; i++) {
      const z=0.91+i*0.295, h=1.97-i*0.17
      box(l-0.032,h-1.12,z,l+0.032,h,z+0.057,iron)
    }
    for (const offset of [0,0.42]) {
      const h=2.02-offset
      const rail=(z,d) => [l+d,h-0.576*(z-0.91),z]
      f.face([rail(0.8,-0.041),rail(2.62,-0.041),rail(2.62,0.041),rail(0.8,0.041)],iron)
    }
  }
  box(0,9.58,-0.56,w,9.93,0.81,ashlar)
  for (let i=0; i<6; i++) box(0.21,-0.14,0.54,w-0.21,1.02-0.17*i,1.09+0.295*i,0xa39383)
}

function south({ panel, box, pointed, ring, bar }, w) {
  // Return spacing suggests a six-bay run, only the first bays are clear in the view.
  box(0,16,-0.06,w,17.91,0.16,stone)
  box(0,17.76,-0.06,w,18.03,0.24,ashlar)
  box(0,16.89,-0.06,w,17.06,0.24,shade)
  box(0,1.28,-0.06,w,1.48,0.26,ashlar)
  const bay = 5.16
  for (let i=0; i<=6; i++) {
    const x=w-1.96-i*bay
    box(x-0.42,0,0,x+0.42,18.48,0.56,stone)
    box(x-0.51,18.35,0,x+0.51,18.65,0.68,ashlar)
    box(x-0.62,0,0,x+0.62,5.41,1.14,stone)
    for (let j=0; j<3; j++) {
      box(x-0.55,5.41+j*0.38,0,x+0.55,5.79+j*0.38,1.03-j*0.17,ashlar)
    }
    if (i===6) continue
    const a=x-bay/2
    for (let j=-2; j<=2; j++) {
      const t=a+0.8*j
      panel(t-0.19,17.24,t+0.19,17.64,0.18,shade)
      ring(t,17.44,0.3,0.079,0.2,ashlar,8)
    }
    box(a-1.54,6.92,0,a+1.54,7.16,0.26,ashlar)
    const win=pointed(a,7.16,1.19,13.27,15.14,0.16,0.025,pane,9.375)
    win.molding(0,0.15,0.17,shade)
    win.molding(0.15,0.095,0.2,ashlar)
    ring(a,13.86,0.5,0.09,0.12,ashlar)
    box(a-0.09,7.16,0.03,a+0.09,13.23,0.14,ashlar)
    for (const s of [-1,1]) bar(a,13.23,a+s*0.55,13.82,0.13,0.15,ashlar)
    for (const y of [8.76,10.36,11.96]) bar(a-1.19,y,a+1.19,y,0.055,0.06,iron)
  }
}

export function draw(batch, spec) {
  const { ring } = spec
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  const top = nave(frame, spec), f = wall(frame)
  gable(f, top)
  tracery(f, spec.fit.axis, 0, frame.length)
  porch(f, spec.fit.axis, frame.length)
  const aisle = rowFrame(batch, ring[5], ring[6], -0.68)
  south(wall(aisle), aisle.length)
}
