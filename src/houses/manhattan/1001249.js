import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd9cdb6, light = 0xf0e1ca, ash = 0xb8b19f, shadow = 0x807466
const joint = 0x958875, sash = 0x38363a, glass = 0x506075
const copper = 0x729d91, oxidized = 0x49756f

function mass(m, frame, ring) {
  const [a,b] = ring, scale = TILE / 4096
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const plan = ring.map(([x, z]) => {
    const dx = (x - a[0]) * scale, dz = (z - a[1]) * scale
    return [dx * Math.cos(angle) + dz * Math.sin(angle), dz * Math.cos(angle) - dx * Math.sin(angle)]
  })
  const { face, box } = frame
  // Split the front bar from the lower, notched court wing.
  const split = [plan.at(-1)[0] * plan[2][1] / plan.at(-1)[1], plan[2][1]]
  function shell(outline, high) {
    const roof = outline.map(([x,z]) => [x, high, z])
    const ids = earcut(outline.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => roof[j]), 0x968e82)
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length
      const [x,z] = outline[i], [u,v] = outline[j]
      if (high < 100 && i === 0) continue
      face([[x,-0.45,z], [u,-0.45,v], roof[j], roof[i]], i === 0 ? stone : 0xb5a494)
    }
  }
  shell([...plan.slice(0,3), split], 102.17)
  shell([split, ...plan.slice(2)], 95.1)
  box(0.4,95,-22.4,16.4,102,-14.6,0x9a948b)
  box(1.5,101.9,-25,10,106.44,-15.1,0xa9a39c)
  box(17,95,-31.6,31.8,98.69,-22.6,0xa39a91)
  // Long, obliquely visible east return: a quieter rhythm than the front.
  const side = rowFrame(m, ring.at(-1), a, -0.68)
  for (const y of levels.slice(1)) {
    for (let i = 0; i < 14; i++) {
      if (y > 94 && i < 10) continue
      const x = side.length - 2.5 - i * 3.16
      side.face([[x-0.63,y-1,0.04], [x+0.63,y-1,0.04], [x+0.63,y+1,0.04], [x-0.63,y+1,0.04]], glass, 9.375)
    }
  }
}

// Centres from the rectified elevation. The two end strips are flush;
// paired windows in the middle are set behind continuous masonry piers.
const levels = [19.9,24,27.9,31.5,35.1,38.7,42.3,45.9,49.5,53.1,56.7,60.3,63.9,67.5,71.1,74.6,78.1,81.6,85.1,88.6,92.1,95.6,99.1]
const inner = [9.64,12.94,16.24,19.54,22.84]
const ends = [2.41,4.28,6.15,26.34,28.21,30.08]
const posts = [7.99,11.29,14.59,17.89,21.19,24.49]

function street({ box, face, length: w }) {
  function panel(x, y, width, height, z, color, kind = 0) {
    const l = x - width / 2, r = x + width / 2, b = y - height / 2, t = y + height / 2
    face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], color, kind)
  }
  const belt = (l,r,y,h,z,color) => box(l,y,0,r,y+h,z,color)
  for (const x of [0, w - 8]) box(x, -0.3, -0.25, x+8, 101.96, 0.33, stone)
  for (const x of posts) {
    for (const [b,h] of [[26,44],[44,54.5],[54.5,65],[69,83],[89,99]]) {
      box(x-0.46,b,0.04,x+0.46,h,0.43,ash)
      box(x-0.31,b+0.32,0.4,x+0.31,h-0.38,0.5,stone)
      box(x-0.55,h-0.32,0.33,x+0.55,h,0.56,light)
    }
  }
  function window(x,y,z,pair,height = 2.05) {
    const width = pair ? 2.28 : 1.23, b = y - height / 2
    panel(x,y,width+0.21,height+0.22,z+0.025,shadow)
    panel(x,y,width,height,z+0.058,glass,9.375)
    panel(x,y+0.18,width,0.095,z+0.084,sash)
    if (pair) panel(x,y,0.125,height,z+0.099,sash)
    panel(x,b-0.13,width+0.39,0.2,z+0.106,light)
    if (!pair) {
      panel(x,y+height/2+0.19,width+0.31,0.24,z+0.11,ash)
      panel(x,y+height/2+0.22,0.32,0.45,z+0.13,light)
    } else panel(x,b-0.55,width+0.08,0.43,z+0.06,ash)
  }
  for (const y of levels) {
    for (const x of ends) window(x,y,0.33,false,y<21?3.3:2.05)
    for (const x of inner) window(x,y,0,true,y<21?3.3:2.05)
  }
  // Below the crop carry dark openings between rusticated piers without lettering.
  for (const [l,r,z] of [[0,8,0.33],[8,w-8,0],[w-8,w,0.33]]) {
    for (let i = 1; i < 29; i++)
      panel((l+r)/2,i*0.78,r-l,0.052,z+0.015,joint)
  }
  for (const x of [...ends,...inner]) {
    const pair = inner.includes(x), z = pair ? 0 : 0.33
    for (const y of [8.2,12.1,16]) window(x,y,z,pair,2.75)
    const width = pair ? 2.38 : 1.43
    panel(x,2.73,width,5.52,z+0.07,sash)
    panel(x,2.84,width-0.26,4.84,z+0.1,glass,9.375)
    panel(x,2.84,0.11,4.84,z+0.13,sash)
    panel(x,3.55,width,0.2,z+0.15,sash)
  }
  for (const y of [5.55,17.65,22.05,26.25,43.84,82.96,101.45]) {
    belt(-0.06,w+0.06,y-0.27,0.25,0.65,shadow)
    belt(-0.12,w+0.12,y,0.25,0.84,light)
  }
  for (const y of [54.35,65.25,68.88,89.85,98.35]) {
    belt(7.95,24.55,y,0.27,0.68,ash)
    belt(7.95,24.55,y+0.27,0.13,0.78,light)
  }
  function balcony(left,right,y,count) {
    belt(left,right,y-0.36,0.36,1.53,ash)
    belt(left-0.12,right+0.12,y,0.19,1.65,light)
    box(left,y+1.12,1.28,right,y+1.35,1.63,stone)
    for (let i = 0; i <= count; i++) {
      const x = left+0.21+(right-left-0.42)*i/count
      box(x-0.17,y+0.18,1.24,x+0.17,y+1.16,1.63,stone)
      box(x-0.23,y-1.67,0.3,x+0.23,y-0.41,0.89,ash)
      box(x-0.31,y-0.76,0.35,x+0.31,y-0.34,1.42,light)
      if (i < count) for (let j = 1; j <= 5; j++) {
        const u = x+(right-left-0.42)*j/(6*count)
        panel(u,y+0.62,0.12,0.94,1.54,light)
      }
    }
  }
  for (const y of [39.16,69.8]) {
    balcony(1.18,7.33,y,3)
    balcony(w-7.33,w-1.18,y,3)
  }
  for (const y of [44,86.13]) balcony(8.05,24.43,y,5)
  // Colonnette crowns and projecting consoles under the great cornice.
  for (const x of posts.slice(1,-1)) {
    box(x-0.24,90,0.41,x+0.24,98.35,0.84,light)
    box(x-0.45,97.68,0.41,x+0.45,98.4,1.08,stone)
  }
  for (let i = 0; i < 32; i++) {
    const x = 0.75+i
    box(x-0.19,100.57,0.32,x+0.19,101.35,1.06,ash)
  }
  belt(-0.34,w+0.34,101.62,0.55,1.37,stone)
  belt(-0.42,w+0.42,102.17,0.19,1.52,light)
}

// Revolved sections around each measured centre. A dark drum beneath the
// copper ribs, then a much smaller open-looking lantern and cap.
function cupola({ face }, x, depth) {
  const n = 24
  const point = (i,r,y) => [x + 0.92*r*Math.sin(2*Math.PI*i/n), y, -depth + 0.92*r*Math.cos(2*Math.PI*i/n)]
  function zone(y,b,r,s,color) {
    for (let i = 0; i < n; i++) {
      const tint = i%3 === 0 && color === glass ? stone : color
      face([point(i,r,y), point(i+1,r,y), point(i+1,s,b), point(i,s,b)], tint, tint===glass?9.375:0)
    }
  }
  zone(102.12,102.88,4.86,4.85,stone)
  zone(102.88,102.88,4.85,4.54,ash)
  zone(102.88,107.46,4.54,4.54,glass)
  zone(107.46,107.46,4.54,4.93,ash)
  zone(107.46,108.16,4.93,4.93,light)
  zone(108.16,108.55,4.93,4.13,copper)
  zone(108.55,111.36,4.13,3.34,copper)
  zone(111.36,113,3.34,1.82,oxidized)
  zone(113,113.42,1.82,2.14,copper)
  zone(113.42,113.42,2.14,1.83,ash)
  zone(113.42,117.03,1.83,1.83,glass)
  zone(117.03,117.49,1.83,2.03,oxidized)
  zone(117.49,118.67,2.03,1.07,copper)
  for (let i = 0; i < n; i++) {
    face([point(i,1.07,118.67), point(i+1,1.07,118.67), [x,119,-depth]],copper)
    if (i%3) continue
    for (const [b,h,r,s,color] of [[102.8,107.74,4.8,4.8,light],[108.42,111.4,4.32,3.47,oxidized],[111.4,113.15,3.47,1.93,copper]])
      face([point(i,r,b),point(i+0.35,r,b),point(i+0.35,s,h),point(i,s,h)],color)
  }
}

export function draw(m, { ring }) {
  const frame = rowFrame(m, ring[0], ring[1], -0.68)
  mass(m, frame, ring)
  street(frame)
  // Keep the laser separation while centring the pair over the mapped wall.
  cupola(frame,4.56,5.12)
  cupola(frame,27.93,4.95)
}
