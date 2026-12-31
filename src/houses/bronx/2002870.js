import earcut from 'earcut'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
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

// Triangulate brick up to the actual opening edges, including on the oblique returns.
function wall({ face }, loops, z, color) {
  const points = loops.flat(), holes = []
  let start = loops[0].length
  for (const loop of loops.slice(1)) {
    holes.push(start)
    start += loop.length
  }
  const tri = earcut(points.flat(), holes)
  for (let i = 0; i < tri.length; i += 3) face(tri.slice(i, i + 3).map(j => [...points[j], z]), color)
}

function oriel(f, x) {
  const { face, box } = f
  // A broad back, two sloping cheeks and a short flat face; step the bracket
  // and cap around the same three sides. The rear edge dies into the wall.
  function band(y, top, back, front, z, color) {
    const path = [[x-back,0], [x-front,z], [x+front,z], [x+back,0]]
    const row = h => path.map(([a,b]) => [a,h,b])
    const low = row(y), high = row(top)
    face(low, color, 0, 0.58)
    face(high, color, 0, 1.06)
    for (let i = 0; i < 3; i++) face([low[i], low[i+1], high[i+1], high[i]], color, 0, [0.78,1,0.86][i])
  }
  band(4.46,4.66,0.48,0.24,0.4,shade)
  band(4.66,4.92,0.91,0.46,0.67,stone)
  band(4.92,5.13,1.43,0.69,0.94,shade)
  band(5.13,5.38,1.72,0.87,1.08,stone)
  band(8.19,8.33,1.68,0.84,1.02,shade)
  band(8.33,9.07,1.61,0.78,0.94,brick)
  band(9.07,9.19,1.68,0.84,1.02,stone)
  box(x-0.34,8.38,0.93,x+0.34,9.03,0.98,stone)

  const arc = contour(x,6.22,7.97,0.44,true), edge = contour(x,6.19,8.06,0.535,true)
  wall(f, [[[x-0.78,5.38],[x+0.78,5.38],[x+0.78,8.19],[x-0.78,8.19]], edge], 0.94, brick)
  for (let i = 0; i < arc.length; i++) {
    const j = (i+1) % arc.length
    face([[...arc[i],0.76],[...arc[j],0.76],[...arc[j],0.98],[...arc[i],0.98]], shade, 0, 0.7)
    face([[...arc[i],0.98],[...arc[j],0.98],[...edge[j],0.94],[...edge[i],0.94]],stone)
    if (i > 0 && j) face([[...arc[0],0.76],[...arc[i],0.76],[...arc[j],0.76]],0x36434a,9.25)
  }
  panel(f,x-0.44,6.88,x+0.44,6.94,0.79,stone)
  panel(f,x-0.023,6.22,x+0.023,7.97,0.791,shade)
  box(x-0.43,5.66,0.93,x+0.43,6.08,0.98,stone)
  box(x-0.51,6.08,0.88,x+0.51,6.22,1.04,stone)
  box(x-0.1,8,0.93,x+0.1,8.28,1.02,stone)

  // A dark circular opening sits on the visible cheek at about y=318 px.
  const width = Math.hypot(0.83,0.94), segments = 12
  for (const sign of [-1,1]) {
    const cheek = {
      face(points, color, kind, light = 1) {
        face(points.map(([u,y,d]) => [
          x + sign * 1.195 + (0.83*u + sign*0.94*d) / width,
          y, 0.47 + (0.83*d - sign*0.94*u) / width,
        ]), color, kind, light * 0.85)
      },
    }
    const rim = Array.from({ length: segments }, (_, i) => {
      const a = 2*Math.PI*i/segments
      return [0.25*Math.cos(a), 7.43 + 0.25*Math.sin(a)]
    })
    const w = width / 2
    wall(cheek, [[[-w,5.38],[w,5.38],[w,8.19],[-w,8.19]], rim], 0, brick)
    roundel(cheek, { x: 0, y: 7.43, segments }, s => {
      s.disc(0.25,-0.13,0x36434a,9.25)
      s.band(0.25,-0.13,0.25,0.04,shade,0,0.7)
      s.band(0.25,0.04,0.36,0,stone)
    })
  }
}

function front(f) {
  const { box, face, length: w } = f
  const holes = [[[0,-1],[w,-1],[w,15.35],[0,15.35]]]
  function opening(x, y, h, r, arch, role = 'light') {
    const loop = contour(x, y, h, r, arch), trim = contour(x, y, h + 0.09, r + 0.09, arch)
    const d = role === 'door' ? -0.48 : role === 'niche' ? -0.34 : -0.18
    holes.push(loop)
    let prev = loop.at(-1)
    for (const [i, p] of loop.entries()) {
      face([[...prev,0],[...p,0],[...p,d],[...prev,d]], shade, 0, 0.68)
      if (i && role !== 'blind') face([[...prev,0.044],[...p,0.044],[...trim[i],0.044],[...trim[i-1],0.044]], stone)
      prev = p
    }
    if (role !== 'light') {
      const color = role === 'blind' ? red : role === 'door' ? 0x204e89 : 0x574637
      for (let j = 2; j < loop.length; j++) face([[...loop[0],d],[...loop[j-1],d],[...loop[j],d]], color)
      return
    }
    if (arch && y > 12) {
      // The pale semicircle stops at a straight head above the upper sash.
      const spring = h-r, meeting = (spring+y)/2
      archHead(f, { x, spring, radius: r, segments: 10 }, s => {
        s.fan(-0.09, stone)
      })
      panel(f,x-r,y,x+r,spring,d,0x587281,9.375)
      box(x-r,spring-0.065,d,x+r,spring,-0.085,white)
      panel(f,x-r,meeting-0.035,x+r,meeting+0.035,d+0.04,stone)
    } else {
      for (let j = 2; j < loop.length; j++) face([[...loop[0],d],[...loop[j-1],d],[...loop[j],d]], 0x394e5b, 9.375)
      const bar = arch ? h-r : (y+h)/2
      panel(f,x-r,bar-0.035,x+r,bar+0.038,d+0.04,stone)
      panel(f,x-0.023,y,x+0.023,h,d+0.033,shade)
      panel(f,x-r,y+0.12,x+r,y+0.18,d+0.037,shade)
      if (arch) {
        for (const a of [-0.33,0.33]) panel(f,x+a-0.018,y,x+a+0.018,h-0.13,d+0.031,shade)
        panel(f,x-r,y+0.66,x+r,y+0.71,d+0.043,stone)
      }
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
    oriel(f, axis + side * 13.22)
  }
  // Recess the blind arch visible behind the middle stretch of balustrade.
  opening(axis,12.86,14.42,0.48,true,'blind')
  opening(axis,1.6,4.57,0.86,false,'door')
  opening(axis,5.48,8.4,0.81,true,'niche')
  wall(f, holes, 0, brick)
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
  box(axis-0.13,8.4,-0.03,axis+0.13,8.86,0.13,stone)
  // Keep the simplified silhouette but return it into the shadow of the niche.
  box(axis-0.39,5.47,-0.3,axis+0.39,5.72,0.17,stone)
  const relief = [[-0.34,5.72],[0.3,5.72],[0.23,6.32],[0.5,6.5],[0.32,7.39],[0.13,7.56],[0.18,7.83],[0.09,7.97],[-0.14,7.96],[-0.21,7.73],[-0.14,7.52],[-0.35,7.31],[-0.53,6.71],[-0.33,6.59]]
  const front = relief.map(([x,y]) => [axis+x,y,0.1])
  const back = relief.map(([x,y]) => [axis+x*0.85,y,-0.19])
  const tri = earcut(relief.flat())
  for (let i = 0; i < tri.length; i += 3) {
    const indices = tri.slice(i,i+3)
    face(indices.map(j => front[j]), white)
    face(indices.map(j => back[j]), shade)
  }
  for (let i = 0; i < relief.length; i++) {
    const j = (i+1) % relief.length
    face([front[i],front[j],back[j],back[i]], stone, 0, 0.85)
  }
  const fold = [axis-0.14,7.47,0.1], hem = [axis-0.08,5.72,0.17]
  face([front[0],hem,fold],stone)
  face([hem,front[1],fold],white)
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
