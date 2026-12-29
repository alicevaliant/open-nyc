import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xe1d7c6, buff = 0xc8a07f, trim = 0xf2dfc2, shade = 0x966e56
const dark = 0x453c39, glass = 0x48596a, bronze = 0x456360, iron = 0x343237

function panel({ face }, x, y, X, Y, d, color, kind = 0) {
  face([[x,y,d], [X,y,d], [X,Y,d], [x,Y,d]], color, kind)
}

// The fanlights and their archivolts share a curve; fill up to the next course.
function arch(f, x, r, spring, top, wall, small) {
  const n = small ? 8 : 12, rise = r * (small ? 1.1 : 0.98)
  const point = (i, depth, w = 0) => [x - (r+w)*Math.cos(Math.PI*i/n),
    spring + (rise+w)*Math.sin(Math.PI*i/n), depth]
  for (let i = 0; i < n; i++) {
    const a = point(i,0), b = point(i+1,0), p = point(i,-0.28), q = point(i+1,-0.28)
    f.face([a,b,[b[0],top,0],[a[0],top,0]], wall)
    f.face([p,q,[x,spring,-0.28]], glass, 9.375)
    f.face([p,q,point(i+1,0.13),point(i,0.13)], shade)
    f.face([point(i,0.13),point(i+1,0.13),point(i+1,0.13,0.16),point(i,0.13,0.16)], trim)
    f.face([point(i,0.13,0.16),point(i+1,0.13,0.16),point(i+1,0,0.16),point(i,0,0.16)], buff)
  }
  if (!small) {
    for (const u of [-0.42,0.42]) panel(f,x+r*u-0.06,spring,x+r*u+0.06,spring+rise*0.88,-0.22,dark)
    f.box(x-0.22,spring+rise-0.08,0.01,x+0.22,spring+rise+0.45,0.34,stone)
  }
}

function opening(f, c, r, sill, spring, top, color, small = false) {
  arch(f,c,r,spring,top,color,small)
  for (const x of [c-r,c+r]) f.face([[x,sill,0],[x,spring,0],[x,spring,-0.28],[x,sill,-0.28]], shade)
  f.face([[c-r,sill,0],[c+r,sill,0],[c+r,sill,-0.28],[c-r,sill,-0.28]], stone)
  panel(f,c-r,sill,c+r,spring,-0.28,glass,9.375)
  panel(f,c-r,spring-0.13,c+r,spring+0.01,-0.2,dark)
}

function spandrel(f,x,r,y,h) {
  panel(f,x-r,y,x+r,h,-0.16,dark)
  panel(f,x-r+0.13,y+0.12,x+r-0.13,h-0.12,-0.09,trim)
  panel(f,x-r+0.23,y+0.22,x+r-0.23,h-0.22,-0.06,buff)
}

function arcade(f, x, a, b, reserved) {
  const r = 2.39, l = x-r, t = x+r, y0 = reserved ? 4.9 : 0.27
  for (const [L,R] of [[a,l],[t,b]]) {
    panel(f,L,0,R,11.32,0,stone)
    panel(f,L,11.32,R,29.8,0,buff)
  }
  // The separate Broadway shop remains attached to a flush, unbroken plane.
  panel(f,l,0,t,y0,0,stone)
  opening(f,x,r,y0,7.88,11.32,stone)
  opening(f,x,r,11.32,25.1,29.8,buff)
  for (const u of [-0.99,0.99]) {
    panel(f,x+u-0.07,y0,x+u+0.07,7.88,-0.22,dark)
    panel(f,x+u-0.07,11.32,x+u+0.07,25.1,-0.22,dark)
  }
  if (!reserved) panel(f,l,3.92,t,4.23,-0.16,dark)
  panel(f,l,5.15,t,5.78,-0.16,dark)
  for (const [s,h] of [[15,16.25],[19.25,20.6],[23.82,25.03]]) spandrel(f,x,r,s,h)
  for (const y of [13.52,17.8,22.21]) panel(f,l,y,t,y+0.092,-0.19,dark)
  for (const u of [l-0.21,t]) f.box(u,11.74,-0.04,u+0.21,25.13,0.15,trim)
  for (const u of [x-1.48,x+1.48]) {
    opening(f,u,0.89,29.8,36.04,38,buff,true)
    spandrel(f,u,0.89,32.85,34.05)
    panel(f,u-0.89,31.38,u+0.89,31.48,-0.18,dark)
    panel(f,u-0.89,35.13,u+0.89,35.22,-0.18,dark)
  }
  for (const [L,R] of [[a,x-2.37],[x-0.59,x+0.59],[x+2.37,b]]) panel(f,L,29.8,R,38,0,buff)
  for (const u of [-2.14,2.14]) {
    const X = x+u
    f.face([[X-0.25,27.55,0.04],[X,27.28,0.04],[X+0.25,27.55,0.04],[X,27.82,0.04]], dark)
  }
}

function endStrip(f, a, b) {
  const x = (a+b)/2
  panel(f,a,0,b,38,0,stone)
  for (const y of [12,16.25,20.6,24.95,29.91,34.1]) {
    for (const X of [x-0.95,x+0.95]) {
      panel(f,X-0.63,y,X+0.63,y+2.84,0.025,glass,9.375)
      panel(f,X-0.63,y+1.36,X+0.63,y+1.48,0.055,dark)
    }
  }
  // The small round opening near the end of the Broadway return.
  for (let i=0; i<12; i++) {
    const p = j => [x+1.2*Math.cos(j*Math.PI/6),8.7+1.8*Math.sin(j*Math.PI/6),0.06]
    f.face([p(i),p(i+1),[x,8.7,0.06]], glass,9.375)
  }
}

function cornice(f) {
  const w = f.length
  panel(f,0,38,w,40.15,0,buff)
  for (const [y,h,d,c] of [[11.18,11.48,0.45,trim],[11.48,11.92,0.23,buff],[11.92,12.03,0.31,trim],
    [28.72,29.46,0.21,shade],[29.46,29.85,0.51,trim],[37.61,38.03,0.36,trim],
    [39.05,39.56,0.72,dark],[39.56,39.84,1.06,bronze],[39.84,40.15,0.87,bronze]]) {
    f.box(0,y,-0.03,w,h,d,c)
  }
  const n = Math.round(w/1.4)
  for (let i=0;i<n;i++) {
    const x = (i+0.5)*w/n
    f.box(x-0.14,38.63,0,x+0.14,39.05,0.48,shade)
    const v = [x,40.15+(i%3===1?0.82:0.53),0.71]
    for (const z of [0.62,0.79]) f.face([[x-0.19,40.15,z],[x+0.19,40.15,z],v],bronze)
  }
}

function escape(f, x) {
  const levels = [5.28,11.9,16.25,20.6,24.96,29.84,34.12,38.05]
  levels.forEach((y,i) => {
    f.box(x-2.93,y-0.15,0,x+2.93,y,1.42,iron)
    f.box(x-2.93,y+0.97,1.33,x+2.93,y+1.05,1.42,iron)
    for (let j=-9;j<=9;j++) panel(f,x+0.32*j-0.025,y,x+0.32*j+0.025,y+1,1.38,iron)
    if (!i) return
    const Y = levels[i-1]
    for (const d of [0.46,1.23]) f.face([[x-1.6,y,d],[x-1.41,y,d],[x+1.5,Y,d],[x+1.31,Y,d]],iron)
    for (let j=0;j<14;j++) {
      const X=x-1.58+j*2.94/14, h=y+(Y-y)*(j+0.5)/14
      f.face([[X,h,0.46],[X+0.25,h,0.46],[X+0.25,h,1.23],[X,h,1.23]],iron)
    }
  })
}

function roof(f, ring, h) {
  const [a,b] = ring, scale = TILE/4096, u = (b[0]-a[0])*scale/f.length, v = (b[1]-a[1])*scale/f.length
  const outline = ring.map(([x,z]) => [scale*(u*(x-a[0])+v*(z-a[1])),scale*(v*(x-a[0])-u*(z-a[1]))])
  const wells = [[13,17,23,27,15.91],[26.8,17,37,27,12.99]]
  const points = [...outline], holes = []
  for (const [l,d,r,D,y] of wells) {
    holes.push(points.length)
    const w = [[l,d],[r,d],[r,D],[l,D]]
    points.push(...w)
    f.face(w.map(([X,Z])=>[X,y,-Z]),0x776862,5)
    w.forEach(([X,Z],i) => {
      const [U,V] = w[(i+1)%4]
      f.face([[X,y,-Z],[U,y,-V],[U,h,-V],[X,h,-Z]],shade)
    })
  }
  const ids = earcut(points.flat(),holes)
  for (let i=0;i<ids.length;i+=3) f.face(ids.slice(i,i+3).map(j=>[points[j][0],h,-points[j][1]]),0x766a65,5)
  for (const [x,d,X,D,H] of [[27,7,49,16.2,43.1],[38,16.2,49,28,43],[12,33,32,35.8,42.97],
    [39,31,45,34,43.38],[47,31,52,34,45.24]]) f.box(x,h-0.1,-D,X,H,-d,0x91867a,5)
}

export function draw(batch, { ring, fit }) {
  ring.forEach((p,i) => {
    const f = rowFrame(batch,p,ring[(i+1)%ring.length],-0.68)
    if (i>2) return panel(f,0,-0.8,f.length,fit.roof,0,buff)
    panel(f,0,-0.8,f.length,0,0,stone)
    const axes = fit.axes[i]
    axes.forEach((x,j) => {
      const a = j ? (x+axes[j-1])/2 : 0
      const b = j+1<axes.length ? (x+axes[j+1])/2 : f.length
      if (i===2 && j===4) endStrip(f,a,b)
      else arcade(f,x,a,b,i===2 && j===1)
    })
    cornice(f)
    if (!i) {
      escape(f,axes[3])
      roof(f,ring,fit.roof)
    }
  })
}
