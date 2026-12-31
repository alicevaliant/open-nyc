import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'

const brick = 0x955848, pale = 0xe4d8c1, stone = 0xcdbca4, sand = 0xad9982
const reveal = 0x887561, black = 0x302c2a, glass = 0x404243, roof = 0x838685
const wood = 0x784334, inset = 0x522e24

function medallion(f, x, y, z, r, color, ring, scaleX = 1) {
  roundel(f, { x, y, segments: 20, scaleX }, ({ disc, band }) => {
    disc(r, z, color)
    band(r, z, r * 1.18, z, ring)
  })
}

// Open to the wall plane behind the arch. For windows the back is glazed;
// in the belfry the opening passes right through the tower.
function arch(f, x, y, spring, r, t, d, color, fill, kind = 0) {
  const { face, box } = f
  if (fill) panel(f, x-r, y, x+r, spring, 0.024, fill, kind)
  for (const s of [-1,1]) {
    const a = x + r*s
    box(Math.min(a,a+t*s), y, 0, Math.max(a,a+t*s), spring, d, color)
  }
  const p = (i, radius, z) => [x - radius * Math.cos(i * Math.PI / 14),
    spring + radius * Math.sin(i * Math.PI / 14), z]
  for (let i = 0; i < 14; i++) {
    const a = p(i,r,d), b = p(i+1,r,d)
    if (fill) face([p(i,r,0.024),p(i+1,r,0.024),[x,spring,0.024]],fill,kind)
    face([a,b,p(i+1,r+t,d),p(i,r+t,d)],color)
    face([a,b,p(i+1,r,0),p(i,r,0)],reveal)
    face([p(i,r+t,d),p(i+1,r+t,d),p(i+1,r+t,0),p(i,r+t,0)],sand)
  }
}

function column({ face, box }, x, z, y, h, r) {
  const point = (i, height, radius) => [x + radius * Math.cos(i*Math.PI/6),height,
    z + radius * Math.sin(i*Math.PI/6)]
  const rings = [[y+0.2*r,1.18*r],[y+0.45*r,1.18*r],[y+0.72*r,r],
    [h-0.9*r,0.86*r],[h-0.7*r,1.03*r],[h-0.43*r,1.04*r],[h-0.24*r,1.29*r]]
  for (let j = 1; j < rings.length; j++) {
    for (let i = 0; i < 12; i++) {
      const a = rings[j-1], b = rings[j]
      face([point(i,...a), point(i+1,...a), point(i+1,...b), point(i,...b)],
        j === 3 ? pale : stone, 0, 0.79 + 0.19 * Math.sin((i+0.2)*Math.PI/6))
    }
  }
  box(x-r*1.23,y,z-r*1.23,x+r*1.23,y+0.2*r,z+r*1.23,stone)
  box(x-r*1.3,h-0.24*r,z-r*1.3,x+r*1.3,h,z+r*1.3,pale)
}

// The figure stands back inside the arch. Cut the end wall around the
// opening rather than drawing a silhouette on the brick face.
function niche(f, l, r, x, lean) {
  const { box, face } = f
  const radius = 0.68, spring = 10.41, back = -0.54
  const a = x-radius, b = x+radius
  box(l,-1.35,-1.68,r,14,back,brick)
  for (const edge of [l,r]) {
    face([[edge,-1.35,back],[edge,14,back],[edge,14,0],[edge,-1.35,0]],brick)
  }
  panel(f,l,-1.35,a,14,0,brick)
  panel(f,b,-1.35,r,14,0,brick)
  panel(f,a,-1.35,b,7.2,0,brick)
  panel(f,a,7.2,b,spring,back+0.01,sand)
  archHead(f, { x, spring, radius, segments: 14 }, ({ fan, band, spandrel }) => {
    spandrel(14,brick)
    fan(back+0.01,sand)
    band(0,back,0,0.16,reveal)
    band(0,0.16,0.17,0.16,pale)
    band(0.17,0.16,0.17,0,stone)
  })
  for (const s of [-1,1]) {
    const u = x + s*(radius+0.085)
    box(u-0.085,7.2,back,u+0.085,spring,0.16,pale)
    box(x+s*radius-0.09,11.8,0,x+s*radius+0.09,11.98,0.14,sand)
  }
  box(x-0.86,7.04,back,x+0.86,7.2,0.19,pale)
  box(x-0.83,11.98,0,x+0.83,12.87,0.12,stone)
  box(x-0.44,7.2,-0.47,x+0.44,7.56,0.09,stone)

  // Broad folds and offset shoulders only; the faces are unresolved.
  const robe = (y, dx, width, depth) => [
    [x-width+dx*lean,y,-0.36], [x-width+dx*lean,y,-0.06],
    [x+dx*lean,y,depth], [x+width+dx*lean,y,-0.06], [x+width+dx*lean,y,-0.36],
  ]
  const rows = [robe(7.56,0,0.32,0.08), robe(8.58,-0.08,0.24,0.06),
    robe(9.38,0.05,0.34,0.11), robe(9.59,0.07,0.13,0)]
  for (let j = 1; j < rows.length; j++) {
    const low = rows[j-1], high = rows[j]
    for (let i = 0; i < 4; i++) {
      face([low[i],low[i+1],high[i+1],high[i]],pale,0,[0.71,0.86,1,0.76][i])
    }
  }
  turned(f,x+0.07*lean,-0.14,{ segments: 8, color: pale,
    profile: [[9.55,0.11],[9.73,0.2],[9.89,0.18],[10,0.06]] })
  if (lean > 0) traceryBar(f,[x-0.39,9.39],[x+0.33,7.54],0.095,0.15,stone,{ back: -0.08, shade: reveal })
}

function boss(f,x,y,back,z,r,scaleX = 1) {
  roundel(f,{ x, y, scaleX, segments: 12 },({ disc,band }) => {
    disc(0.72*r,z,sand)
    band(0.72*r,z,r,z+0.06,pale)
    band(r,z+0.06,r,back,reveal)
  })
}

function cartouche(f, c) {
  // A pale raised lip around a recessed oval, standing clear of the wings.
  roundel(f,{ x: c, y: 18.87, scaleX: 0.73, segments: 20 },({ disc,band }) => {
    disc(0.86,0.47,stone)
    band(0.86,0.47,0.95,0.62,reveal)
    band(0.95,0.62,1.16,0.62,pale)
    band(1.16,0.62,1.32,0.46,stone)
    band(1.32,0.46,1.32,0.16,reveal)
  })
  // Sections of the paired wings, from the high shoulder to the swept
  // outer tip and the low, flared tail. Return each edge to the pediment.
  for (const s of [-1,1]) {
    const sections = [
      [0.8,18.48,19.31,0.36], [1.43,18.33,19.77,0.44],
      [1.92,17.8,19.77,0.41], [2.48,17.91,19.49,0.34],
      [3.16,17.74,19.26,0.31],
    ]
    const edge = ([u,low,high,z]) => [[c+s*u,low,0.16],[c+s*u,low,z],
      [c+s*u,high,z],[c+s*u,high,0.16]]
    for (let i = 1; i < sections.length; i++) {
      const a = edge(sections[i-1]), b = edge(sections[i])
      for (let j = 0; j < 3; j++) {
        f.face([a[j],b[j],b[j+1],a[j+1]],[reveal,stone,pale][j])
      }
    }
    f.face(edge(sections.at(-1)),sand)
    for (let i = 0; i < 3; i++) {
      traceryBar(f,[c+s*1.56,19.69-i*0.35],[c+s*(3.95-i*0.35),18.92-i*0.37],
        0.19,0.49-i*0.025,pale,{ back: 0.16, shade: reveal })
    }
    boss(f,c+1.4*s,19.28,0.33,0.53,0.34)
    boss(f,c,18.92+1.37*s,0.16,0.51,0.28,1.16)
  }
}

function facade(f) {
  const { box, face, length: w } = f, c = w / 2
  // Full-height returns flank a portico, not doors painted on its leading edge.
  niche(f,0,4.79,2.64,-1)
  niche(f,18.4,w,20,1)
  box(4.79, -1.35, -1.68, 18.4, 14, -1.53, sand)
  box(0, -1.35, -0.25, w, 1.43, 0.08, stone)
  for (let i = 0; i < 8; i++) {
    box(4.34, -0.65, i ? 0.29 + (i-1)*0.262 : -1.53, 18.82, 1.51 - 0.215*i, 0.29 + i*0.262, i % 2 ? sand : stone)
  }
  for (const x of [0.52, 5.3, 17.9, w-0.53]) {
    box(x-0.52, 1.43, -1.54, x+0.52, 13.95, 0.23, stone)
    for (const y of [1.5,13.56]) box(x-0.62, y, -0.23, x+0.62, y+0.31, 0.33, pale)
  }
  for (const x of [9.5,13.7]) column(f,x,-0.36,1.51,13.95,0.67)
  for (const x of [7.4,11.6,15.8]) {
    panel(f,x-0.81,1.51,x+0.81,5.39,-1.49,wood)
    for (const a of [x-0.41,x+0.41]) {
      for (const y of [1.72,2.94,4.15]) panel(f,a-0.305,y,a+0.305,y+1.02,-1.46,inset)
    }
    for (const a of [x-0.95,x+0.95]) box(a-0.14,1.53,-1.53,a+0.14,5.82,-1.33,pale)
    box(x-1.1,5.39,-1.53,x+1.1,6.44,-1.32,stone)
    box(x-1.16,5.55,-1.33,x+1.16,5.72,-1.24,pale)
    box(x-1.23,6.22,-1.33,x+1.23,6.4,-1.18,reveal)
    box(x-1.3,6.4,-1.53,x+1.3,6.63,-1.07,stone)
    boss(f,x,6.18,-1.32,-1.02,0.44,0.76)
    box(x-0.71,7.62,-1.53,x+0.71,8.79,-1.445,stone)
    panel(f,x-0.7,9.57,x+0.7,12.93,-1.49,glass,9.375)
    for (const s of [-1,1]) {
      const u = x + s*0.77
      box(u-0.07,9.57,-1.53,u+0.07,12.93,-1.31,stone)
    }
    box(x-0.84,12.93,-1.53,x+0.84,13.09,-1.31,stone)
    box(x-0.84,9.44,-1.53,x+0.84,9.57,-1.26,pale)
  }
  box(0,13.95,-1.57,w,16.43,0.265,stone)
  for (const y of [13.95,14.32,15.88,16.23]) box(-0.11,y,-0.1,w+0.11,y+0.13,0.46,pale)
  lettering(f,'BEATI QVI AMBVLANT IN LEGE DOMINI',c,14.79,0.306,14.5,0.69,reveal,0.7,0)
  bars(f, { x: 0, count: 44, span: w, first: 0.5 }, [[0.114, 16.08, 16.25, 0.24, 0.436, pale]])
  face([[0,16.43,0.16],[w,16.43,0.16],[c,22.1,0.16]],stone)
  for (const s of [-1,1]) {
    const end = c + s * (c+0.45)
    rakeBands(f, [end, 16.18], [c, 22.1], [
      [-0.49, -0.23, 0.34, reveal], [-0.23, 0.36, 0.6, pale], [0.36, 0.47, 0.64, sand],
    ], { plumbFirst: true })
    face([[end,16.65,0.64],[c,22.57,0.64],[11.8,20.23,-1],[end,15.73,-1]],roof)
    face([[end,16.18,0.6],[c,22.1,0.6],[c,22.1,0.16],[end,16.18,0.16]],sand)
  }
  cartouche(f,c)
}

function side(f) {
  const { box, length: w } = f
  for (const y of [1.53,7.61,9.17,15.59]) {
    box(0,y,-0.26,w,y+0.26,0.064,stone)
  }
  for (let i = 0; i < 5; i++) {
    const x = 3.8 + i * 4.45
    box(i ? x-3.4 : 0,13.96,-0.1,x-1.05,14.2,0.064,stone)
    arch(f,x,9.4,14.15,0.93,0.135,0.22,stone,glass,9.375)
    box(x-1.12,9.21,-0.1,x+1.12,9.43,0.33,pale)
    for (let j = 1; j < 6; j++) {
      const y = 9.4 + j * 0.79
      panel(f,x-0.92,y,x+0.92,y+0.055,0.073,black)
    }
    panel(f,x-0.035,9.43,x+0.035,15.08,0.081,black)
  }
  box(22.65,13.96,-0.1,w,14.2,0.064,stone)
  medallion(f,4,5.25,0.124,0.8,glass,pale,0.92)
  corniceBands(f, 0, w, 15.89, [
    [16.33, -0.47, 0.32, pale], [17.45, -0.4, 0.04, stone], [17.64, -0.46, 0.17, sand],
  ])
  for (let i = 0; i < 9; i++) {
    const a = w * i/9
    panel(f,a+0.37,16.75,a+2.34,17.31,0.062,reveal)
    for (let j = 0; j < 5; j++) {
      const x = a+0.64+j*0.35
      panel(f,x-0.072,16.75,x+0.072,17.31,0.088,stone)
    }
  }
}

function returnWall(f) {
  const { box, length: w } = f, c = w/2
  box(0,1.44,-0.12,c-1.0,1.70,0.16,stone)
  box(c+1.0,1.44,-0.12,w,1.70,0.16,stone)
  box(0,13.76,-0.12,w,14.09,0.18,stone)
  box(0,14.09,-0.35,w,16.36,0.08,stone)
  box(0,15.79,-0.21,w,15.96,0.23,pale)
  box(0,16.29,-0.30,w,16.49,0.29,pale)
  panel(f,c-0.83,0.12,c+0.83,3.74,0.043,wood)
  for (const x of [c-0.9,c+0.9]) box(x-0.11,0,-0.08,x+0.11,3.76,0.21,pale)
  box(c-1.27,3.72,0,c+1.27,4.04,0.35,stone)
  box(c-1.66,5.1,0,c+1.66,6.08,0.14,pale)
  arch(f,c,7.2,10.43,0.8,0.19,0.19,pale,sand)
  panel(f,c-0.58,7.5,c+0.58,10.02,0.061,glass,9.375)
}

function belfry(f) {
  const { box, face } = f, c = 11.66, d = -3.67
  function tier(y, h, a, b, color) {
    box(c-a,y,d-b,c+a,h,d+b,color)
  }
  tier(17.8,23.71,3.03,2.22,stone)
  tier(21.25,21.44,3.1,2.3,pale)
  tier(23.27,23.52,3.17,2.34,sand)
  tier(23.71,24.18,2.82,2.12,pale)
  const low = 24.18, high = 30.94, spring = 28.69, r = 1.02
  for (const s of [-1,1]) {
    const z = d + 1.98*s, inner = z-0.29*s
    for (const t of [-1,1]) {
      const a = c+t*r, b = c+t*2.36
      box(Math.min(a,b)-0.004, low, Math.min(z,inner), Math.max(a,b), high, Math.max(z,inner),stone)
      column(f,c+2.3*s,d+t*1.87,low,high,0.37)
    }
    const arc = (i,z) => [c - r * Math.cos(i*Math.PI/16),spring+r*Math.sin(i*Math.PI/16),z]
    for (let i = 0; i < 16; i++) {
      const a = arc(i,z), b = arc(i+1,z)
      face([a,b,[b[0],high,z],[a[0],high,z]],stone)
      face([a,b,arc(i+1,inner),arc(i,inner)],black)
    }
    const x = c+s*2.31
    box(x-0.15,29.19,d-1.79,x+0.15,high,d+1.79,sand)
  }
  tier(high,31.45,2.95,2.26,pale)
  tier(31.45,31.79,3.22,2.48,sand)
  tier(31.79,34.05,2.18,1.62,stone)
  tier(34.05,34.23,2.29,1.74,pale)
  const eaves = [[c-2.29,34.23,d-1.74],[c+2.29,34.23,d-1.74],
    [c+2.29,34.23,d+1.74],[c-2.29,34.23,d+1.74]]
  for (let i = 0; i < 4; i++) {
    face([eaves[i],eaves[(i+1)%4],[c,35.25,d]],roof,0,0.7+0.11*i)
    const x = c+2.53*(i<2 ? 1 : -1), z = d+1.99*(i%2 ? -1 : 1)
    box(x-0.14,31.79,z-0.14,x+0.14,33.25,z+0.14,sand)
    box(x-0.24,32.33,z-0.24,x+0.24,32.84,z+0.24,reveal)
  }
  tier(34.92,35.81,0.3,0.3,stone)
  tier(35.6,36.17,0.39,0.39,sand)
  tier(36.1,40.04,0.085,0.085,reveal)
  tier(38.55,38.72,1.03,0.095,reveal)
}

export function draw(batch, { ring }) {
  const wall = i => rowFrame(batch, ring[i], ring[(i+1)%ring.length], -0.68)
  const f = wall(0), { face, length: w } = f
  const [a,b] = ring, dx = b[0]-a[0], dz = b[1]-a[1], scale = w/(dx*dx+dz*dz)
  const plan = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*scale,
    ((z-a[1])*dx-(x-a[0])*dz)*scale])
  const point = (i,y) => [plan[i][0], y, plan[i][1]]
  const peak = 11.586, high = 21.412
  const top = i => high - 0.434*Math.abs(plan[i][0]-peak)
  const porch = i => 20.22 - 0.39*Math.abs(plan[i][0]-11.8)
  const wallPanel = (i,j,h,H) => face([point(i,-1.35),point(j,-1.35),point(j,H),point(i,h)],brick)
  for (const i of [1,14,15]) {
    const j = (i+1)%ring.length
    wallPanel(i,j,porch(i),porch(j))
  }
  // Two transverse planes above the portico, below the standing pediment.
  const ridge = [11.8,20.22,-5.58]
  face([point(0,porch(0)),point(15,porch(15)),ridge,[11.8,20.22,0]],roof)
  face([point(1,porch(1)),point(2,porch(2)),ridge,[11.8,20.22,0]],roof)
  for (const i of [2,3,4,5,7,8,9,13]) wallPanel(i,i+1,top(i),top(i+1))
  for (const i of [10,11,12]) wallPanel(i,i+1,9.27,9.27)
  face([point(10,9.27),point(11,9.27),point(12,9.27),point(13,9.27)],roof)
  face([point(10,9.27),point(13,9.27),point(13,top(13)),point(10,top(10))],brick)
  function slope(chain, start, finish, light) {
    const ridge = [peak,high,start]
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i-1], b = chain[i]
      face([point(a,top(a)),point(b,top(b)),ridge],roof,0,light)
    }
    const end = chain.at(-1)
    face([point(end,top(end)),[peak,high,finish],ridge],roof,0,light)
  }
  const front = -5.58, back = -29.49, end = -35.415
  slope([3,4],front,back,1)
  slope([14,13,10,9],front,back,0.86)
  slope([5,6],back,end,1)
  slope([8,7],back,end,0.86)
  for (const [a,b,d] of [[14,3,front],[7,6,end]]) {
    wallPanel(a,b,top(a),top(b))
    face([point(a,top(a)),point(b,top(b)),[peak,high,d]],brick)
  }
  facade(f)
  returnWall(wall(1))
  side(wall(3))
  belfry(f)
}
