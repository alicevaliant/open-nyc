import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0x924d45, edge = 0x7b3d36, stone = 0xd5c6b1, trim = 0xeae0ce
const copper = 0x60918d, bronze = 0x375b5b, rail = 0x363231, shade = 0x887368
const front = 7.78, back = 19.03, top = 41.69, width = 61.8
const bays = [3.22,5.68,8.10,10.57,13.01,15.49, 19.99,22.44,24.85,
  27.7,30.18,32.46,34.85, 37.66,40.11,42.66, 46.65,49.08,51.53,53.94,56.43,58.81]

function surface(f, points, color, kind = 0) {
  const ids = earcut(points.map(([x,y])=>[x,y]).flat())
  for (let i=0; i<ids.length; i+=3) f.face(ids.slice(i,i+3).map(j=>points[j]),color,kind)
}

function shell(f, { ring, fit }) {
  const [a,b] = ring, unit = TILE/4096
  const u = (b[0]-a[0])*unit/f.length, v = (b[1]-a[1])*unit/f.length
  const plan = ring.map(([x,z]) => {
    const i = (x-a[0])*unit, j = (z-a[1])*unit
    return [i*u+j*v, i*v-j*u]
  })
  const base = 7.25
  const cap = earcut(plan.flat())
  for (let i=0; i<cap.length; i+=3) {
    const points = cap.slice(i,i+3).map(j=>[plan[j][0],base,-plan[j][1]])
    f.face(points,shade,5)
  }
  const wall = ([x,d],[a,b],lo,hi,color) =>
    f.face([[x,lo,-d],[a,lo,-b],[a,hi,-b],[x,hi,-d]],color)
  for (let i=0; i<8; i++) if (i !== 4) wall(plan[i],plan[(i+1)%8],-1.4,base,stone)
  const [H,,B,W,L,R,D] = fit.hip
  const w = (H-top)/W, rear = Math.min(plan[6][1],18.7+(H-top)/B)
  // Rise from the continuous north eave to the ridge before splitting into two returns.
  const peak = (x,d) => [x,H,-d], eave = (x,d) => [x,top,-d]
  const pitch = (points,light) => f.face(points,copper,5,light)
  pitch([eave(0,front),eave(width,front),peak(R,D),peak(L,D)],1)
  pitch([eave(L+w,back),eave(R-w,back),peak(R,D),peak(L,D)],0.82)
  wall([L+w,back],[R-w,back],base,top,brick)
  for (const [x,outer,inner] of [[L,0,L+w],[R,width,R-w]]) {
    const p = peak(x,D), q = peak(x,18.7)
    pitch([p,q,eave(outer,rear),eave(outer,front)],0.9)
    pitch([p,q,eave(inner,rear),eave(inner,back)],0.79)
    pitch([q,eave(inner,rear),eave(outer,rear)],0.96)
    wall([inner,back],[inner,rear],base,top,brick)
    wall([inner,rear],[outer,rear],base,top,brick)
    if (!outer) wall([outer,front],[outer,rear],base,top,brick)
  }
  return rear
}

function curve(x,y,r) {
  return Array.from({length:9},(_,i)=>[x-r*Math.cos(i*Math.PI/8), y+r*Math.sin(i*Math.PI/8)])
}

// A pierced wall, not decals. Use a single broad reveal under the tall arched head.
function elevation(f, span, centers, side = false) {
  const holes = [], points = [[0,7.25],[span,7.25],[span,top],[0,top]]
  function plate(l,r,b,t,z,color) {
    f.face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],color)
  }
  function opening(x,y,radius,round = false) {
    const l=x-radius, r=x+radius, low=y-0.94, spring=round ? y+0.61 : y+0.94
    const head = round ? curve(x,spring,radius) : [[l,spring],[r,spring]]
    const cut = [[l,low],...head,[r,low]]
    holes.push(points.length); points.push(...cut)
    surface(f,cut.map(([x,y])=>[x,y,-0.18]),0x46515e,9.375)
    for (let i=0; i<cut.length; i++) {
      const a=cut[i], b=cut[(i+1)%cut.length]
      f.face([[...a,-0.18],[...b,-0.18],[...b,0],[...a,0]],i===cut.length-1?trim:shade)
    }
    plate(l,r,y-0.04,y+0.025,-0.124,trim)
    plate(l,r,low-0.09,low,0.068,trim)
    plate(l-0.045,l,low-0.1,spring,0.038,stone)
    plate(r,r+0.045,low-0.1,spring,0.038,stone)
    if (round) {
      const rim=curve(x,spring,radius+0.18)
      for (let i=0; i<8; i++) {
        f.face([[...head[i],0.01],[...head[i+1],0.01],[...rim[i+1],0.08],[...rim[i],0.08]],i===3||i===4?stone:edge)
      }
      plate(l,r,spring-0.06,spring,-0.11,trim)
      plate(x-0.33,x+0.33,37.93,38.14,0.08,stone)
    } else plate(l-0.10,r+0.10,spring,spring+0.11,0.08,trim)
  }
  for (const x of centers) {
    opening(x,39.25,0.575,true)
    opening(x,36.44,0.55)
    opening(x,33.53,0.51)
    if (!side) for (const h of [30.57,27.65,24.71,21.74,18.77,15.77,12.78,9.78]) opening(x,h,0.525)
  }
  const ids=earcut(points.flat(),holes)
  for (let i=0; i<ids.length; i+=3) f.face(ids.slice(i,i+3).map(j=>[...points[j],0]),brick)
  for (const x of [0,span-0.96]) f.box(x,7.26,-0.01,x+0.96,top,0.13,stone)
  for (const x of centers) f.box(x-1.32,35,-0.02,x-1.04,41.26,0.12,stone)
  for (const [y,h,d,color] of [[10.86,11.29,0.05,stone],[32.24,32.54,0.045,stone],
    [34.62,34.77,0.25,shade],[34.77,34.94,0.56,trim],[41.26,41.49,0.24,trim],[41.49,41.73,0.43,bronze]]) {
    f.box(-d,y,-0.04,span+d,h,d,color)
  }
  if (side) return
  for (const x of [17.66,26.25,36.27,44.66]) {
    f.box(x-0.45,7.26,-0.03,x+0.45,41.33,0.092,stone)
    for (let i=0; i<32; i++) plate(x-0.44,x+0.44,8+i*0.81,8.041+i*0.81,0.103,shade)
  }
}

function dormer(f,x) {
  const y = 43.43
  f.box(x-0.58,41.61,-2.04,x+0.58,y,-0.45,bronze)
  f.face([[x-0.58,y,-0.44],[x,y+0.34,-0.44],[x+0.58,y,-0.44]],stone)
  f.face([[x-0.455,42.17,-0.41],[x-0.455,y-0.12,-0.41],[x+0.455,y-0.12,-0.41],[x+0.455,42.17,-0.41]],0x344457,9.375)
  f.box(x-0.46,42.64,-0.46,x+0.46,42.71,-0.37,trim)
  for (const s of [-1,1]) {
    const a=x+s*0.72
    f.face([[a,y,-0.28],[x,y+0.38,-0.28],[x,y+0.38,-2.9],[a,y,-2.9]],copper,5,s===1?0.83:1.05)
  }
}

function balcony(f,l,r,h,depth,count) {
  f.box(l,h-0.14,-0.12,r,h,depth,rail)
  f.box(l,h+0.77,depth-0.06,r,h+0.84,depth+0.04,rail)
  for (let i=0; i<=count; i++) {
    const x=l+(r-l)*i/count
    f.face([[x-0.028,h,depth],[x+0.028,h,depth],[x+0.028,h+0.8,depth],[x-0.028,h+0.8,depth]],rail)
  }
  for (const x of [l,r]) f.box(x-0.04,h+0.77,-0.02,x+0.04,h+0.84,depth-0.06,rail)
}

function balustrade(f) {
  const { length:w, box }=f
  box(-0.12,6.55,-0.24,w+0.12,7.24,0.21,shade)
  box(-0.18,7.17,-0.31,w+0.18,7.35,0.32,trim)
  box(-0.1,8.01,-0.23,w+0.1,8.17,0.18,stone)
  const n=Math.round(w/0.37)
  for(let i=0;i<=n;i++) {
    const x=w*i/n, r=i%10===0?0.17:0.068
    const outline=[[x-r,-0.14],[x-r,0.08],[x+r,0.08],[x+r,-0.14]]
    for (let j=1;j<4;j++) {
      const [a,z]=outline[j-1], [b,t]=outline[j]
      f.face([[a,7.34,z],[b,7.34,t],[b,8.02,t],[a,8.02,z]],stone)
    }
  }
}

function arcade(f) {
  const holes=[], points=[[0,-1.4],[f.length,-1.4],[f.length,7.25],[0,7.25]]
  for (const x of [7.36,10.16,14.7]) {
    const head=curve(x,5.02,1.15), rim=curve(x,5.02,1.35)
    const cut=[[x-1.15,0.46],...head,[x+1.15,0.46]]
    holes.push(points.length); points.push(...cut)
    surface(f,cut.map(([x,y])=>[x,y,-0.36]),rail)
    for (let i=0;i<cut.length;i++) {
      const a=cut[i],b=cut[(i+1)%cut.length]
      f.face([[...a,0],[...b,0],[...b,-0.36],[...a,-0.36]],shade)
    }
    for(let i=0;i<8;i++)f.face([[...head[i],0],[...head[i+1],0],[...rim[i+1],0.06],[...rim[i],0.06]],trim)
    f.box(x-1.14,4.96,-0.36,x+1.14,5.08,-0.29,bronze)
  }
  const ids=earcut(points.flat(),holes)
  for(let i=0;i<ids.length;i+=3) f.face(ids.slice(i,i+3).map(j=>[...points[j],0]),stone)
}

export function draw(batch,spec) {
  const {ring}=spec, frame=i=>rowFrame(batch,ring[i],ring[i+1],-0.9)
  const f=frame(0), rear=shell(f,spec)
  const [a,b]=ring,u=(b[0]-a[0])/f.length,v=(b[1]-a[1])/f.length
  const from=(x,d)=>[a[0]+x*u+d*v,a[1]+x*v-d*u]
  const face=rowFrame(batch,from(0,front),from(width,front),-0.9)
  const right=rowFrame(batch,from(width,front),from(width,rear),-0.9)
  elevation(face,width,bays)
  elevation(right,rear-front,[2.94,5.41,7.97,10.53,13.12],true)
  for (const i of [1,2,3,4,5,6,7,8,10,11,13,14,15,16,17,18,19,20]) dormer(face,bays[i]+(i>15 ? 0.49 : 0.25))
  face.box(6.91,43.93,-6.94,8.66,47.15,-5.72,edge)
  for (const [l,r] of [[4.95,14.96],[24,35.49],[46,57.34]]) balcony(face,l,r,35.22,0.71,42)
  for (const h of [17.52,26.45]) balcony(face,28.6,33.78,h,1.12,25)
  for (let i=0;i<5;i++) balustrade(frame(i))
  arcade(frame(4))
}
