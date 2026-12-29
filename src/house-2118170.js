import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xd2bc9f, light = 0xeee1cc, shade = 0xaa957a, trim = 0xbfab90
const bronze = 0x726859, frame = 0x756853, glass = 0x536571, roof = 0x716359
const grade = -1.56

// Split only at the backs of the wings. The right-hand extension sits on
// lower ground; its local grade difference is folded into the flat viewer.
function mass(f, ring) {
  const [[a,b],[c,d]] = ring, unit = TILE/4096
  const u = (c-a)*unit/f.length, v = (d-b)*unit/f.length
  const p = ring.map(([x,z]) => [unit*((x-a)*u+(z-b)*v), unit*((z-b)*u-(x-a)*v)])
  const at = (i,h) => [p[i][0],h,p[i][1]]
  function deck(ids,h) {
    const ix = earcut(ids.flatMap(i => p[i]))
    for (let j=0; j<ix.length; j+=3) f.face(ix.slice(j,j+3).map(n => at(ids[n],h)),roof,5)
  }
  function wall(i,j,lo,h) {
    f.face([at(i,lo),at(j,lo),at(j,h),at(i,h)],stone,0,0.94)
  }
  const sequence = (i,j) => Array.from({ length: j-i+1 }, (_,k) => i+k)
  p.push([25.28,-19.49])
  deck([...sequence(0,8),...sequence(15,19),34,...sequence(24,33)],21.75)
  deck(sequence(8,15),2.43)
  deck([19,20,21,22,34],13.37)
  deck([34,22,23,24],19.53)
  wall(8,15,2.43,21.75)
  wall(19,34,13.37,21.75)
  wall(34,24,19.53,21.75)
  wall(34,22,13.37,19.53)
  for (let i=0; i<34; i++) {
    const h = i>=8 && i<15 ? 2.43 : i>=19 && i<22 ? 13.37 : i===22 || i===23 ? 19.53 : 21.75
    wall(i,(i+1)%34,-0.75,h)
  }
  f.box(0,21.74,-6.94,f.length,23.05,0,stone)
  f.box(0.2,21.73,-22.8,15.93,23.39,-6.94,trim)
  // Feature 3349655452 still supplies y=32..40. The lidar dome curves
  // inward, but ending in a point would strand the much wider map cap.
  const drum = [[0.88,14.14],[2.08,17.11],[3.61,18.84],[7.71,19.6],[10.29,18.62],
    [12.02,17.1],[13.29,14.78],[13.33,12.15],[11.91,8.79],[9.99,7.29],[5.1,6.98],
    [2.2,9.19],[1.09,10.88]]
  for (let j=0; j<drum.length; j++) {
    const q = (i,h,r) => {
      const [x,d] = drum[i%drum.length]
      return [7.3+r*(x-7.3),h,-13.3-r*(d-13.3)]
    }
    for (const [lo,h,r,s,color] of [[23,25,1.15,1.15,stone],[25,26,1.15,1.1,light],
      [26,26.42,1.1,1.11,trim],[26.42,33.57,1.11,1.003,0x83a598]]) {
      f.face([q(j,lo,r),q(j+1,lo,r),q(j+1,h,s),q(j,h,s)],color)
    }
  }
}

function sheet(f,l,y,r,h,z,color,kind=0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function panes(f,x,y,w,h,n,door=false) {
  const l=x-w/2,r=x+w/2
  sheet(f,l,y,r,h,0.056,frame)
  sheet(f,l+0.09,y+0.08,r-0.09,h-0.08,0.084,door ? 0x313334 : glass,door ? 9.25 : 9.375)
  for (let i=1; i<n; i++) {
    const p = l+w*i/n
    sheet(f,p-0.044,y,p+0.044,h,0.111,door ? light : frame)
  }
  const transom = h-(h-y)*0.28
  sheet(f,l,transom-0.065,r,transom+0.065,0.118,door ? light : frame)
  if (door) {
    for (const p of [l,r]) f.box(p-0.13,y,0,p+0.13,h,0.212,light)
  }
}

function arch(f,x,y,r,top) {
  const spring=top-r
  panes(f,x,y,r*2,spring,3)
  const p = (j,r,z) => [x+r*Math.cos(j*Math.PI/14), spring+r*Math.sin(j*Math.PI/14),z]
  for (let j=0; j<14; j++) {
    f.face([[x,spring-0.01,0.062],p(j,r,0.062),p(j+1,r,0.062)],glass,9.375)
    f.face([p(j,r,0.19),p(j+1,r,0.19),p(j+1,r+0.25,0.19),p(j,r+0.25,0.19)],j%2 ? trim : shade)
    f.face([p(j,r,0.032),p(j,r,0.19),p(j+1,r,0.19),p(j+1,r,0.032)],bronze)
    if (j===3 || j===7 || j===11) {
      f.face([[x,spring,0.108],p(j,r,0.108),p(j+0.19,r,0.108)],frame)
    }
  }
  f.box(x-0.14,top-0.07,0,x+0.14,top+0.4,0.252,light)
  for (const dx of [-r,r]) f.box(x+dx-0.084,y,0,x+dx+0.084,spring,0.17,trim)
  f.box(x-r-0.2,y-0.17,0,x+r+0.2,y,0.21,light)
  for (let i=0; i<=12; i++) {
    const p=x+r*(i/6-1)
    sheet(f,p-0.026,y,p+0.026,y+0.49,0.23,frame)
  }
  f.box(x-r,y+0.46,0.19,x+r,y+0.54,0.261,bronze)
}

function pilaster(f,x) {
  const { box } = f
  box(x-0.35,3.81,0,x+0.35,14.8,0.24,trim)
  for (const h of [4.18,8.31,14.36,14.81,15.23]) box(x-0.46,h,0,x+0.46,h+0.21,0.35,light)
  for (const dx of [-0.3,0,0.3]) box(x+dx-0.11,14.89,0.21,x+dx+0.11,15.35,0.41,shade)
}

function pediment(f,x,y,w,h,z) {
  const r=w/2
  f.face([[x-r,y,z],[x+r,y,z],[x,y+h,z]],trim)
  for (const dx of [-r,r]) {
    f.face([[x+dx,y,z+0.05],[x,y+h,z+0.05],[x,y+h+0.25,z+0.05],[x+dx,y+0.25,z+0.05]],light)
    f.face([[x+dx,y+0.25,z+0.05],[x,y+h+0.25,z+0.05],[x,y+h+0.25,-0.92],[x+dx,y+0.25,-0.92]],trim)
  }
  f.box(x-r,y-0.12,0,x+r,y+0.1,z+0.09,light)
}

function cornice(f,y,depth) {
  f.box(-0.09,y-0.54,0,f.length+0.09,y-0.32,depth-0.13,trim)
  f.box(-0.17,y-0.14,0,f.length+0.17,y+0.12,depth,light)
  for (let x=0.28; x<f.length; x+=0.49) {
    sheet(f,x-0.104,y-0.35,x+0.104,y-0.123,depth-0.039,light)
  }
}

function wing(f,n,attic) {
  const { length:w, box } = f, step=w/n
  for (const y of [3.74,8.38,15.48]) box(0,y-0.18,0,w,y+0.13,0.21,light)
  cornice(f,17.33,0.49)
  if (attic) {
    sheet(f,0,17.41,w,21.77,0.015,roof)
    for (let x=0.15; x<w; x+=0.68) sheet(f,x,17.45,x+0.042,21.74,0.036,bronze)
  }
  for (let i=0; i<n; i++) {
    const x = step*(i+0.5)
    arch(f,x,9.12,1.48,14.39)
    panes(f,x,4.2,2.94,7.93,3)
    box(x-1.57,4.02,0,x+1.57,4.21,0.23,light)
    if (attic && (i===0 || i===n-1)) continue
    if (attic) {
      for (const t of [-0.89,0.89]) box(x+t-0.14,17.38,0,x+t+0.14,20.86,0.32,light)
      panes(f,x,17.53,1.65,20.7,2)
      pediment(f,x,20.71,2.78,0.55,0.37)
    } else {
      const offsets = n===3 && i!==1 ? [-0.88,0.88] : [0]
      for (const dx of offsets) panes(f,x+dx,17.86,1.4,20.54,2)
    }
  }
  for (let i=0; i<=n; i++) pilaster(f,Math.max(0.39,Math.min(w-0.39,i*step)))
  if (!attic) {
    cornice(f,21.57,0.54)
    if (n===3) pediment(f,w/2,21.63,6.84,1.22,0.58)
  }
}

function column(f,x) {
  const { box,face }=f
  const z=1.86
  box(x-0.78,3.96,z-0.78,x+0.78,5.15,z+0.78,trim)
  box(x-0.8,5.15,z-0.8,x+0.8,5.32,z+0.8,light)
  const p = (i,h,r) => [x+r*Math.cos(i*Math.PI/7),h,z+r*Math.sin(i*Math.PI/7)]
  const section = [[5.32,0.74],[5.49,0.71],[5.56,0.61],[5.75,0.63],[5.89,0.58],
    [14.54,0.49],[14.69,0.58],[14.81,0.52],[15.48,0.77],[15.62,0.81]]
  for (let j=1; j<section.length; j++) {
    for (let i=0; i<14; i++) {
      const a=section[j-1],b=section[j]
      face([p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b)],j===8 ? trim : light)
      if (j===8) face([p(i,...a),p(i+1,...a),p(i+0.5,15.43,0.87)],shade)
    }
  }
  box(x-0.85,15.59,z-0.85,x+0.85,15.85,z+0.85,light)
}

function portico(f) {
  const { box, length:w } = f, c=w/2
  box(0,-0.62,0,w,4,3.94,trim)
  // Steps extrapolated to flat park grade.
  for (let i=0; i<24; i++) {
    const z=3.94+0.34*i
    const t = 4*(24-i)/25
    box(0.56,-0.56,z,w-0.56,t,z+0.34,light)
    sheet(f,0.56,t-0.151,w-0.56,t-0.022,z+0.345,shade)
  }
  for (const x of [0.47,w-0.47]) {
    for (let i=0; i<4; i++) {
      box(x-0.47,0,3.88+2.04*i,x+0.47,4.22-i,5.92+2.04*i,trim)
      box(x-0.51,4.2-i,3.88+2.04*i,x+0.51,4.39-i,5.92+2.04*i,light)
    }
  }
  for (const dx of [-5.01,-0.15,4.75]) {
    const x=c+dx
    arch(f,x,9.31,Math.abs(dx)>1 ? 1.39 : 1.95, dx>1 ? 14.22 : dx < -1 ? 14.67 : 15.27)
    panes(f,x,4,Math.abs(dx)>1 ? 2.74 : 3.58,8.34,Math.abs(dx)>1 ? 2 : 3,true)
    if (Math.abs(dx)>1) pediment(f,x,9.6,1.74,0.33,0.32)
  }
  for (const x of [0.87,5.04,11.12,15.35]) column(f,x)
  box(-0.07,15.83,0,w+0.07,17.03,2.78,trim)
  box(-0.18,16.08,0,w+0.18,16.31,2.92,light)
  box(-0.18,17.02,0,w+0.18,17.27,3.02,light)
  cornice(f,17.71,3.14)
  box(-0.13,17.25,0,w+0.13,17.58,2.91,trim)
  for (const x of [0.87,5.04,11.12,15.35]) box(x-0.81,17.8,1.98,x+0.81,18.56,2.98,stone)
  box(0.02,18.54,2.5,w-0.02,18.68,3.02,light)
  for (let i=0;i<33;i++) {
    const x=0.26+i*0.49
    box(x-0.068,17.8,2.7,x+0.068,18.57,2.86,light)
  }
  for (const dx of [-5.59,-4.07,-1.68,0,1.68,4.07,5.59]) {
    const x=c+dx
    panes(f,x,18.93,1.19,21.55,2)
    box(x-0.73,21.51,0,x+0.73,21.72,0.245,light)
  }
  for (const x of [0.83,5.05,11.17,15.39]) box(x-0.43,18,0,x+0.43,22.38,0.28,trim)
  cornice(f,22.83,0.47)
  pediment(f,c,22.59,7.36,2.06,0.54)
}

export function draw(batch,{ ring }) {
  const side = i => rowFrame(batch,ring[i],ring[i+1],grade)
  const f=side(0)
  mass(f,ring)
  portico(f)
  for (const i of [2,32]) wing(side(i),5,true)
  for (const i of [4,30]) wing(side(i),3,false)
  for (const i of [3,31]) wing(side(i),2,false)
}
