import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Our Lady of Peace. The high gable ends just behind the street wall.
const brick = 0x9e5245, side = 0x855046, slate = 0x676365, base = 0xa9a295
const white = 0xe9e3d7, stone = 0xd0c8bb, shade = 0x958d84, dark = 0x302929, iron = 0x302f33
const glass = 0x34404e, axis = 7.64

function shell({ face, length }, ring) {
  const [a, b] = ring, k = TILE / 4096
  const u = (b[0]-a[0])*k/length, v = (b[1]-a[1])*k/length
  const plan = ring.map(([i,j]) => {
    const x = (i-a[0])*k, z = (j-a[1])*k
    return [x*u+z*v, x*v-z*u]
  })
  const [A,B,C,D,E,F,G,H,I,J,K,L] = plan
  const along = ([x,d],[X,t],y) => [x+(X-x)*(y-d)/(t-d),y]
  const p = ([x,d],h) => [x,h,-d]
  function wall(l,r,h,t=h,low=-1.36) {
    face([p(l,low),p(r,low),p(r,t),p(l,h)],side,0,0.82)
  }
  function sheet(l,r,R,L,y,h=y,t=h,Y=y) {
    face([p(l,y),p(r,h),p(R,t),p(L,Y)],slate,5)
  }
  const l = along(A,L,4.1), r = along(B,C,4.1)
  sheet(A,B,r,l,7.83,7.83,9.35,9.35)
  wall(A,l,7.83,9.35)
  wall(B,r,7.83,9.35)
  for (const x of [3.92,11.36]) {
    const y = 14.59-1.28*Math.abs(x-axis)
    sheet([x,0],[axis,0],[axis,4.1],[x,4.1],y,14.59,14.59,y)
    wall([x,0],[x,4.1],y,y,7.83)
    wall([x,4.1],[axis,4.1],y,14.59,9.35)
  }
  // Follow both jogs of each light well: the inner and outer corners
  // do not fall on the same transverse line in the map polygon.
  const seam = (p,q,t) => [t[0],p[1]+(q[1]-p[1])*(t[0]-p[0])/(q[0]-p[0])]
  const nearL = seam(l,r,K), nearR = seam(l,r,D)
  sheet(l,nearL,K,L,9.35,9.35,8.8,8.8)
  sheet(nearL,nearR,D,K,9.35,9.35,8.8,8.8)
  sheet(nearR,r,C,D,9.35,9.35,8.8,8.8)
  sheet(K,D,E,J,8.8,8.8,9.15,9.15)
  wall(l,L,9.35,8.8)
  wall(r,C,9.35,8.8)
  wall(L,K,8.8)
  wall(D,C,8.8)
  wall(K,J,8.8,9.15)
  wall(D,E,8.8,9.15)
  // The far corners are low, not continuations of the nave.
  const left = along(I,H,24.9), right = along(F,G,24.9)
  const s = [3.58,24.9], t = [11.3,24.9], S = [3.58,28.61], T = [11.3,28.71]
  sheet(I,J,s,left,9.15,9.15,9.5,9.5)
  sheet(J,E,t,s,9.15,9.15,9.5,9.5)
  sheet(E,F,right,t,9.15,9.15,9.5,9.5)
  sheet(s,t,T,S,9.5,9.5,9.74,9.74)
  wall(S,T,9.74)
  for (const [corner, notch, q, end, n, N] of [[I,J,left,H,s,S],[F,E,right,G,t,T]]) {
    wall(corner,notch,9.15)
    wall(corner,q,9.15,9.5)
    wall(q,n,9.5,9.5,4.8)
    wall(n,N,9.5,9.74,4.8)
    sheet(q,n,N,end,4.8)
    wall(q,end,4.8)
    wall(end,N,4.8)
  }
}

// The pointed archivolts return in successive steps to the leaf or glass plane.
function pointed({ face, box }, x, y, spring, top, radius, z, layers, fill, kind = 0) {
  const at = (i,a,d) => {
    const q = i/10-1
    const arc = Math.sqrt(1-(0.52+0.48*Math.abs(q))**2)/Math.sqrt(1-0.52**2)
    return [x+(radius+a)*q, spring+(top+a-spring)*arc,d]
  }
  let r = 0, out = z
  for (let i=0;i<20;i++) face([[x,spring,z],at(i,0,z),at(i+1,0,z)],fill,kind)
  face([[x-radius,y,z],[x+radius,y,z],[x+radius,spring,z],[x-radius,spring,z]],fill,kind)
  for (const [a,d,c] of layers) {
    for (let i=0;i<20;i++) face([at(i,r,out),at(i+1,r,out),at(i+1,a,d),at(i,a,d)],c)
    for (const sign of [-1,1]) {
      const q=x+sign*(radius+r), t=x+sign*(radius+a)
      box(Math.min(q,t),y,z-0.01,Math.max(q,t),spring,d,c)
    }
    r=a
    out=d
  }
}

function aisle(f,x) {
  const { box } = f
  box(x-1.07,0,0,x+1.07,2.6,0.09,white)
  box(x-0.89,0,0.09,x+0.89,2.54,0.11,dark)
  box(x-0.021,0,0.11,x+0.021,2.5,0.14,iron)
  box(x-1.24,0,0,x+1.24,0.16,0.44,base)
  box(x-1.14,2.51,0,x+1.14,2.67,0.21,stone)
  box(x-1.09,2.67,0,x+1.09,3.97,0.09,white)
  for (const a of [x-0.66,x,x+0.66]) {
    box(a-0.27,2.68,0.09,a+0.27,3.77,0.11,dark)
    box(a-0.213,2.73,0.11,a+0.213,3.66,0.13,glass,9.375)
    box(a-0.21,2.93,0.13,a+0.21,2.97,0.15,iron)
    pointed(f,a,5.13,6.31,6.68,0.235,0.04,[[0.04,0.09,dark],[0.085,0.12,shade],[0.22,0.16,white]],glass,9.375)
    box(a-0.29,5.02,0,a+0.29,5.14,0.22,stone)
  }
}

function round({ face },x,y,r,z,width,fill,rim) {
  const pt = (i,t,d) => [x+t*Math.cos(i*Math.PI/16),y+t*Math.sin(i*Math.PI/16),d]
  for (let i=0;i<32;i++) {
    face([[x,y,z],pt(i,r,z),pt(i+1,r,z)],fill)
    face([pt(i,r,z),pt(i+1,r,z),pt(i+1,r+width,z+0.046),pt(i,r+width,z+0.046)],rim)
  }
}

function rose(f) {
  const { face, box } = f, y = 9.46
  pointed(f,axis,7.89,y,11.62,1.46,0.07,[[0.19,0.16,shade],[0.55,0.23,white]],stone)
  box(axis-1.62,7.69,0,axis+1.62,7.97,0.29,white)
  round(f,axis,y,1.36,0.17,0.084,0x232733,shade)
  for (let j=0;j<8;j++) {
    const a = Math.PI*j/4, u = Math.cos(a), v = Math.sin(a)
    const p = (t,w,z) => [axis+t*u-w*v,y+t*v+w*u,z]
    const tint = [0x455876,0x63505a,0x3e6163,0x574763][j%4]
    face([p(0.12,0,0.18),p(0.88,-0.32,0.18),p(1.02,0,0.18),p(0.88,0.32,0.18)],tint,9.375)
    round(f,axis+u,y+v,0.294,0.19,0.066,tint,stone)
    face([p(0.12,0,0.25),p(0.85,0.295,0.25),p(0.84,0.383,0.25),p(0.12,0.08,0.25)],white)
    round(f,axis+u*0.78,y+v*0.78,0.067,0.26,0.025,0xad8158,shade)
  }
  round(f,axis,y,0.219,0.27,0.09,glass,white)
  for (const s of [-1,1]) round(f,axis+s*1.18,8.28,0.157,0.235,0.07,glass,white)
}

function porch(f) {
  const { face, box } = f
  const x = axis
  box(x-2.02,0,0,x+2.02,1.08,2.17,base)
  for (let i=0;i<6;i++) box(x-1.69,0,2.17+i*0.3,x+1.69,1.08-0.18*i,2.47+i*0.3,stone)
  for (const shift of [-1.67,0,1.67]) {
    const a = x+shift
    for (let i=0;i<=6;i++) {
      const z = 2.17+0.3*i
      box(a-0.022,0.98-i*0.18,z-0.023,a+0.022,2.02-i*0.18,z+0.023,iron)
    }
    for (const sign of [-1,1]) {
      const r = a+0.026*sign
      face([[r,2,2.15],[r,0.92,3.99],[r,0.98,3.99],[r,2.06,2.15]],iron)
    }
    face([[a-0.026,2.06,2.15],[a+0.026,2.06,2.15],[a+0.026,0.98,3.99],[a-0.026,0.98,3.99]],iron)
  }
  for (const s of [-1,1]) {
    const a = x+s*1.73
    box(a-0.28,1.08,0,a+0.28,4.49,1.77,brick)
    box(a-0.31,1.08,1.77,a+0.31,1.99,2,brick)
    box(a-0.31,1.99,1.77,a+0.31,2.14,2.08,white)
    box(a-0.33,3.88,1.77,a+0.33,4.11,1.95,white)
    box(a-0.134,3.32,1.77,a+0.134,3.79,1.99,iron)
    box(a-0.093,3.43,1.99,a+0.093,3.72,2.01,0xb2a488)
    box(a-0.168,3.76,1.77,a+0.168,3.81,2.05,iron)
    for (const off of [-0.13,0.13]) {
      const r = a+s*0.13+off
      face([[r,0,1.97],[r,0,3.99],[r,0.23,3.99],[r,1.35,1.97]],base)
    }
    const r = a+s*0.13
    face([[r-0.13,1.35,1.97],[r+0.13,1.35,1.97],[r+0.13,0.23,3.99],[r-0.13,0.23,3.99]],stone)
  }
  box(x-1.51,1.08,0,x+1.51,4.48,0.39,dark)
  box(x-2,4.48,0,x+2,4.64,0.38,brick)
  // The triangular hood is cut around the outer arch, not across it.
  for (let i=0;i<20;i++) {
    const edge = j => {
      const q = j/10-1
      return [x+1.47*q,3.81+1.97*Math.sqrt(1-(0.52+Math.abs(q)*0.48)**2)/Math.sqrt(1-0.52**2),1.72]
    }
    const roof = ([a]) => [a,7.02-Math.abs(a-x)*2.64/2.14,1.72]
    const l=edge(i), r=edge(i+1)
    face([l,r,roof(r),roof(l)],brick)
  }
  for (const s of [-1,1]) {
    const e=x+2.14*s
    face([[e,4.38,1.72],[x+s*1.47,4.38,1.72],[x+s*1.47,5.206,1.72]],brick)
    face([[e,4.38,0],[e,4.38,1.72],[x,7.02,1.72],[x,7.02,0]],slate,5)
    face([[e,4.27,1.82],[e,4.47,1.82],[x,7.14,1.82],[x,6.94,1.82]],white)
    box(x+s*0.46-0.41,1.16,0.43,x+s*0.46+0.41,3.58,0.47,0x47342e)
    box(x+s*0.11-0.022,1.98,0.47,x+s*0.11+0.022,2.31,0.54,stone)
  }
  pointed(f,x,1.08,3.81,5.31,1.01,0.44,[[0.08,0.66,dark],[0.16,1.09,shade],[0.22,1.52,stone],[0.31,1.74,shade],[0.47,1.8,white]],dark)
  round(f,x,6.17,0.196,1.74,0.101,iron,white)
}

export function draw(batch,{ ring }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const { box, face, length: w } = f
  shell(f,ring)
  box(0,-1.36,-0.27,w,8.85,0,brick)
  box(0,0,0,w,1.21,0.043,base)
  box(0,1.19,0,w,1.31,0.07,stone)
  for (const y of [1.81,4.87]) box(0,y,0,w,y+0.32,0.034,white)
  for (const [l,r] of [[0,3.92],[11.36,w]]) {
    box(l,7.46,0,r,7.68,0.088,stone)
    box(l,7.74,0,r,7.86,0.18,white)
    box(l,8.78,0,r,8.87,0.09,shade)
  }
  box(3.92,8.78,-0.34,11.36,10.24,0,brick)
  box(3.92,9.28,0,11.36,9.61,0.06,white)
  face([[3.92,10.24,0],[11.36,10.24,0],[axis,15.11,0]],brick)
  face([[axis-1.59,13,0.02],[axis+1.59,13,0.02],[axis,15.11,0.02]],stone)
  for (const s of [-1,1]) {
    const e=axis+3.84*s
    face([[e,10.04,0.1],[e,10.26,0.1],[axis,15.29,0.1],[axis,15.07,0.1]],white)
    face([[e,10.26,0.11],[e,10.26,-0.35],[axis,15.29,-0.35],[axis,15.29,0.11]],stone)
    face([[e,10.26,-0.35],[axis,15.29,-0.35],[axis,14.47,-0.35],[e,9.65,-0.35]],side)
  }
  for (const x of [5.05,10.43]) {
    box(x-0.096,5.86,0,x+0.096,6.83,0.034,dark)
    box(x-0.11,5.78,0,x+0.11,5.87,0.09,white)
  }
  aisle(f,1.96)
  aisle(f,13.38)
  rose(f)
  porch(f)
}
