import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const ashlar = 0xd6c6ab, edge = 0xebe0c9, sill = 0xb6a78f, brick = 0x8e4537
const shadow = 0x443d37, glass = 0x435456, copper = 0x75a69a

// The two low wings, the court and the annex share one deeply notched outline.
export function draw(batch, { ring }) {
  const { face, box } = rowFrame(batch, ring[0], ring[1], -0.68)
  const u = -87 / Math.hypot(87,45), v = 45 / Math.hypot(87,45)
  const floor = ring.map(([x,z]) => {
    const dx = (x-ring[0][0])*TILE/4096, dz = (z-ring[0][1])*TILE/4096
    return [dx*u + dz*v, dz*u - dx*v]
  })
  const at = (i,h) => [floor[i][0],h,floor[i][1]]
  const tris = earcut(floor.flat())
  for (let i=0;i<tris.length;i+=3) face(tris.slice(i,i+3).map(j => at(j,5.16)),0x817970,5)
  for (let i=0;i<ring.length;i++) {
    const j = (i+1)%ring.length
    face([at(i,-0.53),at(j,-0.53),at(j,5.16),at(i,5.16)],brick)
  }
  box(15.4,5.14,-38.92,41.98,21.65,0,brick)
  box(41.96,5.14,-12.34,44.09,21.58,0,brick)
  box(42,5.13,-39.14,43.58,21.46,-27.79,brick)
  box(26.51,5.14,-50.57,33.31,21.79,-38.88,brick)
  box(26.56,5.13,-52.64,32.88,22.91,-50.54,brick)
  box(33.32,5.12,-50.48,43.57,10.58,-39,brick)
  box(18.36,21.62,-36.82,41.6,25.77,-10,0x857d72)
  box(16.6,21.61,-37.7,18.36,23.26,-10,sill)
  box(23.08,21.6,-14.7,36.69,26.88,-4.68,brick)
  box(22.73,26.6,-15,37,27.18,-4.35,copper)
  // Copper top contracts in both axes, then a flat ventilator above it.
  function rim(t) {
    const w = 5.07 + 1.64*Math.cos(t), h = 27.18 + 2.83*Math.sin(t)
    const d = 2.41 + 2.57*Math.cos(t)
    return [[29.86-w,h,-9.83+d],[29.86+w,h,-9.83+d],[29.86+w,h,-9.83-d],[29.86-w,h,-9.83-d]]
  }
  for (let i=0;i<10;i++) {
    const a = rim(i*Math.PI/20), b = rim((i+1)*Math.PI/20)
    for (let k=0;k<4;k++) {
      const j = (k+1)%4
      face([a[k],a[j],b[j],b[k]],copper,0,0.87+i/56)
    }
    for (let x=25;x<35;x+=0.46) {
      const p = (r,dx) => [x+dx,r[0][1],r[0][2]+0.027]
      face([p(a,0),p(a,0.047),p(b,0.047),p(b,0)],0x9ec2af)
    }
  }
  face(rim(Math.PI/2),copper)
  box(25.74,30,-11.95,33.94,31.55,-7.8,0x598277)
  box(25.42,31.55,-12.23,34.26,31.94,-7.46,copper)

  function pane(x,y,w,h,z,color,kind=0) {
    face([[x-w,y,z],[x+w,y,z],[x+w,h,z],[x-w,h,z]],color,kind)
  }
  function window(x,y,w,h,z) {
    pane(x,y-0.16,w+0.18,h+0.21,z,ashlar)
    pane(x,y,w,h,z+0.023,shadow)
    pane(x,y+0.1,w-0.09,h-0.1,z+0.043,glass,9.5)
    for (const s of [-1,1]) pane(x+s*w/3,y,0.034,h,z+0.063,sill)
    pane(x,h-1.05,w,h-0.98,z+0.072,sill)
    box(x-w-0.24,y-0.2,z-0.1,x+w+0.24,y-0.04,z+0.15,edge)
  }
  for (const start of [0.44,46.98]) {
    const z = start < 1 ? 0.06 : -0.28
    for (let n=0;n<4;n++) window(start+1.49+n*3.14,1.24,0.83,3.81,z)
    box(start,4.99,z-0.66,start+12.72,5.53,z+0.17,ashlar)
  }
  const mid = 29.76
  for (const [y,h,z] of [[0,3.28,0.19],[11.31,11.74,0.29],[15.94,16.32,0.33],[16.32,16.54,0.44],[19.82,20.49,0.34],[20.49,20.83,0.57],[20.83,22.06,0.12]]) {
    box(15.32,y,-0.24,44.15,h,z,ashlar)
  }
  for (const s of [-1,1]) {
    for (const dx of [5,8.61,11.99]) {
      const x = mid+s*dx
      for (const [y,h] of [[3.81,6.46],[8.23,10.96],[12.68,15.31],[17.27,19.48]]) window(x,y,0.95,h,0.09)
      for (const y of [3.36,12.17,16.84]) box(x-1.36,y,0,x+1.36,y+0.32,0.31,edge)
    }
    for (const dx of [3.58,6.43,10.07,13.59]) {
      const x = mid+s*dx
      box(x-0.37,3.28,0,x+0.37,19.82,0.49,ashlar)
      for (const y of [10.89,15.63,19.51,21.73]) box(x-0.54,y,0,x+0.54,y+0.31,0.61,edge)
      if (dx !== 10.07) box(x-0.36,22,-0.63,x+0.36,22.96,0.27,sill)
    }
    for (const dx of [3.63,6.39]) {
      const x = mid+s*dx
      box(x-0.75,2.89,0.06,x+0.75,3.86,1.58,ashlar)
      for (let i=0;i<16;i++) {
        const p = (n,y) => [x+0.52*Math.sin(n*Math.PI/8),y,0.87+0.52*Math.cos(n*Math.PI/8)]
        face([p(i,3.86),p(i+1,3.86),p(i+1,10.65),p(i,10.65)],edge,0,0.84+0.14*Math.cos(i*Math.PI/8))
      }
      box(x-0.7,10.65,0.14,x+0.7,11.22,1.6,sill)
    }
    box(mid+s*5-2.3,11.22,0,mid+s*5+2.3,12.58,1.65,edge)
  }
  pane(mid,3.29,3.3,19.82,0.04,ashlar)
  for (const dx of [-2.22,0,2.22]) window(mid+dx,12.69,0.7,15.23,0.11)
  window(mid,17.28,0.71,19.48,0.11)
  pane(mid,3.32,2.23,8.08,0.16,shadow)
  for (let i=0;i<24;i++) {
    const p = (k,r,z) => [mid+r*Math.cos(k*Math.PI/24),8.08+r*Math.sin(k*Math.PI/24),z]
    face([[mid,8.08,0.16],p(i,2.24,0.16),p(i+1,2.24,0.16)],glass,9.5)
    for (const [a,b,z] of [[2.24,2.43,0.39],[2.43,2.82,0.31],[2.82,3.02,0.48]]) {
      face([p(i,a,z),p(i,b,z),p(i+1,b,z),p(i+1,a,z)],a===2.43?sill:edge)
    }
  }
  for (let i=-4;i<=4;i++) {
    const dx = i*0.45
    pane(mid+dx,7.75,0.037,8.08+Math.sqrt(5-dx*dx),0.22,ashlar)
  }
  for (const s of [-1,1]) {
    box(mid+s*2.6-0.34,3.23,0,mid+s*2.6+0.34,8.14,0.48,edge)
    window(mid+s*0.68,3.33,0.59,6.51,0.22)
  }
  box(mid-1.84,6.52,0,mid+1.84,6.88,0.43,ashlar)
  for (let i=0;i<18;i++) box(mid-5.69,-0.4,0.22,mid+5.69,3.3-i*0.18,1.87+i*0.29,ashlar)
}
