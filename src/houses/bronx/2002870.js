import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0x9c5f49, red = 0x88503a, stone = 0xe5d5bc, shade = 0xb59b7d, white = 0xf7e9d5
const axis = 16.4

// Distinct decks from 164th Street back through the low link to the north block.
function mass(f, ring) {
  const [[x, z], [u, v]] = ring, a = u - x, b = v - z
  const k = TILE / (4096 * Math.hypot(a, b))
  const p = ring.map(([i, j]) => [k * ((i - x) * a + (j - z) * b), k * ((j - z) * a - (i - x) * b)])
  function block(loop, h, open = false) {
    const pts = loop.map(([x, z]) => [x, h, z]), tri = earcut(loop.flat())
    for (let i = 0; i < tri.length; i += 3) f.face(tri.slice(i, i + 3).map(j => pts[j]), 0x736761)
    for (let i = open ? 1 : 0; i < loop.length; i++) {
      const [x, z] = loop[i], [u, v] = loop[(i + 1) % loop.length]
      f.face([[x, -1, z], [u, -1, v], [u, h, v], [x, h, z]], brick, 0, i % 2 ? 0.84 : 0.94)
    }
  }
  const left = [0.04, -11.4], right = [32.72, -11.4], neck = [18, -11.4]
  block([p[0], p[1], right, left], 15.35, true)
  block([left, neck, p[3], p[4], p[9]], 10.12)
  block([neck, [24.1, -11.4], [24.1, -22.48], p[3]], 1.77)
  block([[24.1, -11.4], right, p[2], [24.1, -22.48]], 5.41)
  block([p[8], p[9], p[4], p[5], p[6], p[7]], 14.93)
  f.box(0.1, 10.09, -14.62, 11.35, 13.68, -11.39, red)
  f.box(10.36, 15.32, -11.31, 15.7, 17.69, -9.14, red)
  f.box(10.27, 17.69, -11.4, 15.79, 17.79, -9.05, shade)
}

function contour(x, bottom, top, r, arch) {
  if (!arch) return [[x-r,bottom],[x-r,top],[x+r,top],[x+r,bottom]]
  const crown = Array.from({ length: 11 }, (_, i) => {
    const a = (i - 5) * Math.PI / 10
    return [x + r * Math.sin(a), top - r + r * Math.cos(a)]
  })
  return [[x-r,bottom], ...crown, [x+r,bottom]]
}

function front(f) {
  const { box, face, length: w } = f
  const holes = [[[0,-1],[w,-1],[w,15.35],[0,15.35]]]
  function rect(l, y, r, h, d, c) {
    face([[l,y,d],[r,y,d],[r,h,d],[l,h,d]], c)
  }
  function opening(x, y, h, r, arch, role = 'light') {
    const loop = contour(x, y, h, r, arch), trim = contour(x, y, h + 0.09, r + 0.09, arch)
    const d = role === 'door' ? -0.48 : role === 'niche' ? -0.34 : -0.18
    holes.push(loop)
    let prev = loop.at(-1)
    for (const [i, p] of loop.entries()) {
      face([[...prev,0],[...p,0],[...p,d],[...prev,d]], shade, 0, 0.68)
      if (i) face([[...prev,0.044],[...p,0.044],[...trim[i],0.044],[...trim[i-1],0.044]], stone)
      prev = p
    }
    const color = role === 'door' ? 0x204e89 : role === 'niche' ? 0x574637 : y > 10 ? 0x587281 : 0x394e5b
    for (let j = 2; j < loop.length; j++) face([[...loop[0],d],[...loop[j-1],d],[...loop[j],d]], color, role === 'light' ? 9.375 : 0)
    if (role !== 'light') return
    const bar = arch ? h-r : (y+h)/2
    rect(x-r, bar-0.035, x+r, bar+0.038, d+0.04, stone)
    rect(x-0.023, y, x+0.023, h, d+0.033, shade)
    rect(x-r, y+0.12, x+r, y+0.18, d+0.037, shade)
    if (arch && y < 3) {
      for (const a of [-0.33, 0.33]) rect(x+a-0.018, y, x+a+0.018, bar, d+0.031, shade)
      rect(x-r, y+0.66, x+r, y+0.71, d+0.043, stone)
    }
    box(x-r-0.13, y-0.105, -0.044, x+r+0.13, y, 0.145, stone)
    if (y < 12) face([[x-0.09,h+0.08,0.06],[x+0.09,h+0.08,0.06],[x+0.15,h+0.39,0.06],[x-0.15,h+0.39,0.06]], stone)
  }
  for (const side of [-1, 1]) {
    for (const offset of [14.64,11.27,7.61,5.32,2.32]) {
      const x = axis + side * offset
      opening(x,12.58,14.32,0.455,true)
      opening(x,9.42,offset === 2.32 ? 11.28 : 10.99,0.455,false)
      if (offset < 10) opening(x,6.23,7.96,0.455,false)
      if (offset > 3) {
        opening(x,2.43,4.52,0.595,true)
        box(x-0.56,1.84,0,x+0.56,2.21,0.05,stone)
      } else opening(x,2.74,3.86,0.205,false)
    }
    // Corbelled bays sit between the two outer axes rather than covering a sash.
    const x = axis + side * 13.22
    box(x-1.05,5.35,-0.02,x+1.05,8.19,0.74,red)
    for (const [y, h, width, depth, c] of [[4.46,4.66,0.33,0.31,shade],[4.66,4.92,0.65,0.52,stone],[4.92,5.13,0.99,0.86,shade],[5.13,5.38,1.24,0.98,stone],[8.19,8.33,1.09,0.8,stone],[8.33,9.19,1.16,0.84,shade]]) {
      box(x-width,y,0,x+width,h,depth,c)
    }
    const arc = contour(x,6.22,7.97,0.44,true), edge = contour(x,6.19,8.06,0.535,true)
    for (let i=1; i<arc.length; i++) {
      face([[...arc[i-1],0.82],[...arc[i],0.82],[...edge[i],0.82],[...edge[i-1],0.82]],stone)
      if (i>1) face([[...arc[0],0.76],[...arc[i-1],0.76],[...arc[i],0.76]],0x36434a,9.25)
    }
    rect(x-0.44,6.88,x+0.44,6.94,0.79,stone)
    rect(x-0.023,6.22,x+0.023,7.97,0.791,shade)
    rect(x-0.43,5.66,x+0.43,6.08,0.762,stone)
    for (const i of [-1,0,1]) rect(x+i*0.67-0.25,8.44,x+i*0.67+0.25,9.07,0.852,stone)
  }
  // The blocked central arch peeks out above the open balustrade.
  const blind = contour(axis,12.86,14.42,0.48,true)
  for (let i=2;i<blind.length;i++) face([[...blind[0],0.025],[...blind[i-1],0.025],[...blind[i],0.025]],red)
  opening(axis,1.6,4.57,0.86,false,'door')
  opening(axis,5.48,8.4,0.81,true,'niche')
  const tri = earcut(holes.flat(2), holes.slice(1).map((_,i) => holes.slice(0,i+1).flat().length))
  const pts = holes.flat()
  for (let i = 0; i < tri.length; i += 3) face(tri.slice(i,i+3).map(j => [...pts[j],0]),brick)
}

function portal({ face, box, length: w }) {
  const l = axis - 3.85, r = axis + 3.85
  for (const [y, h, z, c] of [[1.47,1.67,0.09,shade],[5.14,5.37,0.115,stone],[12.32,12.49,0.11,stone],[14.85,14.98,0.09,shade],[15.04,15.29,0.19,stone]]) {
    for (const [a,b] of [[0,l],[r,w]]) box(a,y,-0.02,b,h,z,c)
  }
  box(0,15.33,-0.37,w,16.23,0,brick)
  box(0,16.23,-0.41,w,16.32,0.082,stone)
  box(axis-2.12,16.32,-0.38,axis+2.12,16.68,0,brick)
  box(axis-2.17,16.68,-0.4,axis+2.17,16.76,0.06,stone)
  box(axis-0.4,15.28,0,axis+0.4,16.64,0.05,stone)
  for (const x of [1.77,5.18,27.62,31.03]) {
    box(x-0.74,15.56,0,x+0.74,16.22,0.02,0x465463)
    for (let i=-3;i<=3;i++) box(x+i*0.21-0.026,15.56,0.02,x+i*0.21+0.026,16.24,0.082,stone)
  }
  for (const s of [-1,1]) {
    const end = axis+s*3.54
    for (let j=0;j<12;j++) box(end-0.36,-0.21+j*0.447,0,end+0.36,0.226+j*0.447,0.205,stone)
    const jamb = axis+s*1.08
    box(jamb-0.21,1.55,0,jamb+0.21,5.08,0.24,stone)
    for (const x of [end, axis+s*1.22]) {
      box(x-0.315,5.35,0,x+0.315,11.86,0.31,stone)
      box(x-0.395,5.32,-0.02,x+0.395,5.69,0.4,white)
      box(x-0.39,11.62,0,x+0.39,11.94,0.415,white)
    }
  }
  box(l-0.1,5.13,0,r+0.1,5.39,0.45,stone)
  box(axis-1.25,4.62,0,axis+1.25,4.96,0.33,stone)
  box(axis-1.47,4.96,0,axis+1.47,5.17,0.52,white)
  box(axis-0.85,4.02,-0.47,axis+0.85,4.56,-0.41,0x1f303e)
  box(axis-0.027,4.02,-0.41,axis+0.027,4.56,-0.37,shade)
  box(axis-0.027,1.6,-0.47,axis+0.027,4.04,-0.4,shade)
  box(axis-0.68,9.55,0,axis+0.68,11.12,0.17,stone)
  box(axis-0.51,9.75,0.17,axis+0.51,10.94,0.22,white)
  // A simplified light sculptural silhouette against the arched shadow.
  box(axis-0.39,5.47,-0.3,axis+0.39,5.72,0.17,stone)
  const relief = [[-0.34,5.72],[0.3,5.72],[0.23,6.32],[0.5,6.5],[0.32,7.39],[0.13,7.56],[0.18,7.83],[0.09,7.97],[-0.14,7.96],[-0.21,7.73],[-0.14,7.52],[-0.35,7.31],[-0.53,6.71],[-0.33,6.59]]
  const tri = earcut(relief.flat())
  for (let i=0;i<tri.length;i+=3) face(tri.slice(i,i+3).map(j => [axis+relief[j][0],relief[j][1],0.1]), white)
  face([[axis-0.31,5.72,0.12],[axis+0.05,5.72,0.12],[axis-0.14,7.47,0.12]],stone)
  box(l,11.89,0,r,12.51,0.33,stone)
  box(l-0.23,12.51,-0.03,r+0.23,12.73,0.66,shade)
  box(l-0.13,12.73,0,r+0.13,12.87,0.57,white)
  box(l,13.63,0.3,r,13.75,0.58,stone)
  for (let j=0;j<=30;j++) {
    const x = l+j*(r-l)/30, d = j%10 ? 0.045 : 0.27
    box(x-d,12.87,0.34,x+d,13.64,0.53,stone)
  }
  box(axis-1.57,-0.71,0,axis+1.57,1.6,1.39,red)
  for (let j=1;j<=9;j++) box(axis-1.57,-0.48,1.39+(j-1)*0.254,axis+1.57,1.6-j*0.16,1.39+j*0.254, j%2 ? red : brick)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring)
  front(f)
  portal(f)
}
