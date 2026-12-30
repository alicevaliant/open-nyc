import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const brick = 0xb7a58a, stone = 0xe2d5bb, trim = 0xcebea4, dark = 0x423d39, glass = 0x47525a

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: width } = f, mid = width / 2
  const pane = (x, y, w, h, z, color, kind = 0) =>
    face([[x-w,y,z],[x+w,y,z],[x+w,h,z],[x-w,h,z]], color, kind)
  // The scan rises from both eaves toward a shallow transverse crown.
  const left = [[0,11.6,0],[0,11.87,-15],[0,11.53,-36.44]]
  const right = [[width,11.6,0],[54.62,11.87,-15],[54.55,11.53,-36.88]]
  const foot = ([x,,z]) => [x,-0.6,z]
  for (const edge of [left, right]) {
    for (let i = 0; i < 2; i++) {
      const a = edge[i], b = edge[i+1]
      face([foot(a),foot(b),b,a], brick, 0, 0.82)
    }
  }
  for (let i = 0; i < 2; i++) face([left[i],right[i],right[i+1],left[i+1]], 0x827f76, 5)
  face([foot(right[2]),foot(left[2]),left[2],right[2]], brick)
  for (const [l, r, d, h] of [[12,27,18,13.5],[30,42,18,13.5],[12,16,28,14.3],[24,28,29,14.5],[37,44,25,12.8]]) {
    box(l,11.3,-d-4,r,h,-d,0x938f82)
  }
  box(0,-0.6,-0.25,width,11.59,0,brick)
  for (const [lo,hi,z,col] of [[-0.5,1.35,0.1,trim],[1.35,1.48,0.15,stone],[10,10.24,0.1,trim],[10.24,11.1,0.04,stone],[11.1,11.43,0.28,trim],[11.43,11.62,0.4,stone],[11.62,12,0.04,trim],[12.93,13.05,0.12,stone]]) {
    box(0,lo,-0.29,width,hi,z,col)
  }
  for (let i = 0; i <= 15; i++) {
    const x = i * width / 15
    box(Math.max(0,x-0.53),12,-0.28,Math.min(width,x+0.53),12.93,0.09,trim)
    if (i === 15) break
    for (let k = 0; k < 6; k++) {
      const s = x + 0.77 + 0.42*k
      box(s-0.073,12,-0.17,s+0.073,12.93,0,stone)
      box(s-0.12,12.18,-0.2,s+0.12,12.54,0.035,stone)
    }
  }
  for (let i = -7; i <= 7; i++) {
    const x = mid + width * i / 15, door = Math.abs(i) < 2
    for (const [y,h] of [[door ? 1.14 : 2.42,5.63],[7.02,9.58]]) {
      pane(x,y,0.9,h,0.055,dark)
      pane(x,y+0.11,0.78,h-0.12,0.067,glass,9.5)
      for (const t of [y+0.53,h-0.78]) pane(x,t,0.81,t+0.08,0.083,dark)
      if (door && y < 2) pane(x,y,0.052,h,0.092,trim)
      box(x-1,y-0.1,-0.06,x+1,y,0.17,stone)
      if (y > 2 && y < 3) {
        pane(x,1.5,0.86,y-0.1,0.03,stone)
        box(x-1,h,-0.07,x+1,h+0.28,0.15,stone)
      }
    }
  }
  for (let i = 0; i < 7; i++) box(mid-6.4,-0.4,0.12,mid+6.4,1.16-i*0.165,2.2+i*0.31,stone)
  for (const n of [-1.5,-0.5,0.5,1.5]) {
    const x = mid + 3.55*n
    box(x-0.86,1.16,0.62,x+0.86,1.54,2.17,trim)
    const point = (i,y,r) => [x+r*Math.sin(i*Math.PI/8),y,1.42+r*Math.cos(i*Math.PI/8)]
    for (let i=0;i<16;i++) face([point(i,1.54,0.67),point(i+1,1.54,0.67),point(i+1,10,0.53),point(i,10,0.53)],stone,0,0.91+0.11*Math.cos(i*Math.PI/8))
    box(x-0.87,9.9,0.6,x+0.87,10.32,2.25,trim)
    for (const s of [-0.69,0.69]) box(x+s-0.19,9.75,2.03,x+s+0.19,10.19,2.32,stone)
  }
  box(mid-6.38,10.32,-0.1,mid+6.38,11.96,2.27,stone)
  box(mid-6.59,11.96,-0.24,mid+6.59,12.2,2.52,trim)
  lettering(f,'UNITED STATES POST OFFICE',mid,11,2.29,10.8,0.57,dark)
  lettering(f,'11101',mid,10.46,2.29,1.6,0.33,dark)
  const tri = z => [[mid-6.6,12.2,z],[mid+6.6,12.2,z],[mid,14.31,z]]
  const a = tri(2.5), b = tri(-0.33)
  face(a,trim)
  face(b,trim)
  for (const i of [0,1,2]) {
    const j = (i+1)%3
    face([a[i],a[j],b[j],b[i]],stone)
  }
  face([[mid-5.4,12.43,2.54],[mid+5.4,12.43,2.54],[mid,14.02,2.54]],stone)
}
