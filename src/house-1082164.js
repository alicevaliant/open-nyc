import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { lettering } from './lettering.js'
import { TILE } from './geo.js'

const grade = -0.9
const brick = 0x87493f, ashlar = 0xbba994, cream = 0xeadbc3, stone = 0xd1c1ae
const shadow = 0x574b40, iron = 0x302f32, pane = 0x546979, roof = 0x71857c

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

function sash(f, x, y, h, w, hood = false) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l,y,r,h,-0.19,pane,9.375)
  for (const j of [l,r-0.084]) panel(f,j,y,j+0.084,h,-0.13,cream)
  for (const b of [y, h - 0.12, y + (h - y) * 0.58]) panel(f,l,b,r,b+0.10,-0.108,stone)
  f.box(l-0.2,y-0.12,-0.21,r+0.2,y,0.17,cream)
  if (hood) {
    for (const j of [l-0.24,r]) f.box(j,y,0,j+0.24,h,0.11,stone)
    f.box(l-0.24,h,0,r+0.24,h+0.28,0.19,ashlar)
    f.box(l-0.41,h+0.28,0,r+0.41,h+0.46,0.35,cream)
  }
  if (y < 2) for (let i = 0; i < 7; i++) {
    const j = l + (i + 0.5) * w / 7
    panel(f,j-0.022,y,j+0.022,h,0.02,iron)
  }
}

function arch(f, x, divided) {
  const { face, box } = f
  const radius = 1.44, spring = 11.88, sill = 6.78
  const l = x - radius, r = x + radius
  panel(f,l,sill,r,spring,-0.21,pane,9.375)
  const at = (i, a, z) => [x + a * Math.cos(i*Math.PI/16), spring + a * Math.sin(i*Math.PI/16), z]
  for (let i = 0; i < 16; i++) {
    const a = at(i,radius,0), b = at(i+1,radius,0)
    face([a,b,[b[0],13.43,0],[a[0],13.43,0]], divided ? ashlar : brick)
    face([a,b,at(i+1,radius,-0.22),at(i,radius,-0.22)],shadow)
    face([at(i,radius,0.12),at(i+1,radius,0.12),at(i+1,1.68,0.12),at(i,1.68,0.12)], i%2 ? cream : stone)
    face([at(i,1.68,0.12),at(i+1,1.68,0.12),at(i+1,1.68,0),at(i,1.68,0)],ashlar)
    face([at(i,0,-0.21),at(i,radius,-0.21),at(i+1,radius,-0.21)], divided ? pane : 0xa2afa9,9.375)
    if (i % 2 === 0) face([at(i,0,-0.13),at(i,radius,-0.13),at(i+0.21,radius,-0.13)],stone)
  }
  for (const j of [l-0.24,r]) box(j,sill,-0.03,j+0.24,spring,0.12,stone)
  for (const j of [l,x-0.077,r-0.12]) panel(f,j,sill,j+0.12,spring,-0.09,cream)
  for (const y of [sill,9.2,11.74]) panel(f,l,y,r,y+0.14,-0.06,cream)
  if (divided) box(l,9.03,-0.2,r,9.57,0.08,stone)
}

function courtyard(batch, f, ring, axes) {
  // The low wing west of the portico is a tall contiguous neighbour in the
  // bundled map. Keep all projecting work clear of that independent ring.
  const openings = []
  for (const [i,x] of axes.entries()) {
    if (i < 3) continue
    const middle = i >= 4 && i <= 6
    if (!middle) openings.push([x,1.54,4.27,1.33])
    openings.push([x,6.78,13.43,2.88], [x,14.4,17.23,1.43], [x,19.13,22.37,1.54], [x,23.52,25.35,1.48])
    if (middle) {
      for (const j of [x-1.92,x+1.28]) {
        panel(f,j,19,j+0.64,25.61,0.049,stone)
        for (let k = 1; k < 13; k++) panel(f,j,19+k*0.5,j+0.64,19.035+k*0.5,0.063,shadow)
      }
    }
  }
  const [a,b] = ring
  const code = wallPlan(f.length,26.94,1,f.length,6,1912,'blank').code
  function vertex(x,y) {
    const position = i => (a[i] + (b[i] - a[i]) * x/f.length) * TILE/4096
    return batch.vertex(position(0),y+grade,position(1),brick,3,code,x/2.4)
  }
  const cuts = [-0.55,1.54,4.27,6.78,13.43,14.4,17.23,19.13,22.37,23.52,25.35,26.94]
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i-1], h = cuts[i], ends = [0,f.length]
    for (const [x,low,top,w] of openings) if (y >= low && h <= top) ends.push(x-w/2,x+w/2)
    ends.sort((a,b) => a-b)
    for (let k = 0; k < ends.length; k += 2) {
      const l = ends[k], r = ends[k+1]
      if (h <= 6.78) {
        panel(f,l,y,r,h,0,shadow)
        const rows = Math.ceil((h-y)/0.57), step = (h-y)/rows
        for (let j = 0; j < rows; j++) {
          panel(f,Math.max(l,18.67),y+step*j,r,y+step*(j+1)-0.044,0.076,ashlar)
          for (let t = 18.93+(j%2)*0.77; t < r-0.04; t += 1.54) {
            if (t > l) panel(f,t,y+step*j,t+0.034,y+step*(j+1)-0.044,0.086,shadow)
          }
        }
      } else batch.quad(vertex(l,y),vertex(r,y),vertex(r,h),vertex(l,h))
    }
  }
  for (const [x,y,h,w] of openings) {
    const round = y === 6.78, l = x-w/2, r = x+w/2
    const points = [[l,y],[r,y],[r,round ? 11.88 : h],[l,round ? 11.88 : h]]
    for (let j = 0; j < 4; j++) {
      if (round && j === 2) continue
      const p = points[j], q = points[(j+1)%4]
      f.face([[...p,-0.21],[...q,-0.21],[...q,0.076],[...p,0.076]],shadow)
    }
    if (round) arch(f,x,x < 40)
    else sash(f,x,y,h,w,y === 19.13)
  }
  for (const [y,h,z,col] of [[0.12,0.72,0.17,stone],[4.71,5.15,0.25,cream],[6.4,6.77,0.32,ashlar],
    [18.35,18.73,0.2,ashlar],[18.73,19.01,0.43,cream],[25.56,26.12,0.24,stone],
    [26.12,26.52,0.49,shadow],[26.52,26.78,0.82,stone],[26.78,26.94,0.84,roof]]) {
    f.box(18.67,y,0.015,f.length,h,z,col)
  }
}

function column({ face, box }, x) {
  const point = (i,r,y) => [x+r*Math.cos(i*Math.PI/24), y, 1.79+r*Math.sin(i*Math.PI/24)]
  for (let i = 0; i < 48; i++) {
    const u = i%2 ? 0.048 : 0, v = 0.048-u
    face([point(i,0.62-u,7.38),point(i+1,0.62-v,7.38),point(i+1,0.51-v,16.98),point(i,0.51-u,16.98)],stone,0,i%2 ? 0.81 : 1.02)
    if (i%3) continue
    for (const [y,h,r,s] of [[7.02,7.38,0.82,0.62],[16.98,17.23,0.53,0.74]]) {
      face([point(i,r,y),point(i+3,r,y),point(i+3,s,h),point(i,s,h)],cream)
    }
  }
  box(x-0.83,6.79,0.95,x+0.83,7.02,2.63,stone)
  box(x-0.88,17.23,1.06,x+0.88,17.49,2.52,cream)
  for (const s of [-1,1]) for (let i = 0; i < 12; i++) {
    const scroll = (j,r) => [x + s*0.66 + r*Math.cos(j*Math.PI/6),17.17 + r*Math.sin(j*Math.PI/6),2.56]
    face([scroll(i,0.29),scroll(i+1,0.29),scroll(i+1,0.17),scroll(i,0.17)],cream)
    face([scroll(i,0),scroll(i,0.17),scroll(i+1,0.17)],shadow)
  }
}

function portico(f, columns) {
  const { box,face } = f
  for (let j = 0; j < 4; j++) box(22.63,-0.26,0,39,0.55-j*0.137,3.77+j*0.33,stone)
  box(23.39,0.55,0,38.83,6.35,1.43,shadow)
  for (let j = 0; j < 11; j++) {
    const y = 0.55 + j*0.527
    box(23.36,y,1.41,38.84,y+0.494,1.65,stone)
  }
  for (const [i,x] of [26.12,30.77,35.35].entries()) {
    box(x-1.4,0.55,1.64,x+1.4,5.36,1.87,iron)
    for (const s of [-1,1]) {
      const j = x + s*1.31
      box(j-0.13,0.55,1.76,j+0.13,5.27,2.24,cream)
    }
    box(x-1.45,5.24,1.64,x+1.45,5.47,2.27,cream)
    if (i !== 1) continue
    for (const j of [x-1.03,x+0.02]) {
      box(j,0.56,1.84,j+1.01,4.77,2.03,0x723922)
      panel(f,j+0.12,1.23,j+0.89,3.73,2.07,0x343a39,9.375)
      panel(f,j+0.12,3.89,j+0.89,4.63,2.07,pane,9.375)
    }
    face([[x-1.98,5.7,2.62],[x+1.98,5.7,2.62],[x,6.37,2.62]],cream)
    box(x-1.92,5.47,1.63,x+1.92,5.73,2.75,shadow)
  }
  for (const x of [23.71,28.55,33.09,37.73]) {
    box(x-0.08,2.52,1.62,x+0.08,4.54,2.16,iron)
    box(x-0.23,3.32,2.12,x+0.23,4.19,2.58,iron)
    panel(f,x-0.14,3.44,x+0.14,4.09,2.59,0xa79f84)
  }
  box(23.18,6.31,0,38.98,6.83,2.69,stone)
  for (const x of columns) column(f,x)
  box(23.3,17.49,0,38.84,18.31,2.54,ashlar)
  lettering(f,'JOURNALISM',31.1,17.63,2.564,4.73,0.53,shadow,0.78,0)
  box(23.25,18.31,0,38.92,18.92,2.61,shadow)
  for (let i = 0; i < 32; i++) {
    const x = 23.41 + i*0.49
    box(x,18.43,2.59,x+0.27,18.89,2.77,stone)
  }
  box(23.01,18.92,0,39.18,19.36,2.84,stone)
  box(22.93,19.36,0,39.24,19.65,2.97,ashlar)
}

function roofscape(f, ring, axes) {
  const { face, box } = f
  const [a,b] = ring, dx = b[0]-a[0], dz = b[1]-a[1]
  const scale = f.length / (dx*dx + dz*dz)
  const edge = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*scale,26.94,((z-a[1])*dx-(x-a[0])*dz)*scale])
  const left = [8.02,30.835,-8.15], right = [54.47,30.835,-8.06]
  face([edge[0],edge[1],right,left],roof,5)
  face([edge[1],edge[2],right],roof,5,0.82)
  face([edge[2],edge[3],left,right],roof,5,0.93)
  face([edge[3],edge[0],left],roof,5,0.77)
  for (const x of axes.slice(0,-1)) {
    box(x-1.46,27.31,-5.67,x+1.46,29.87,-1.38,roof)
    panel(f,x-1.31,27.89,x+1.31,29.66,-1.35,0x86a7b1,9.375)
    panel(f,x-0.055,27.89,x+0.055,29.68,-1.32,iron)
    box(x-1.54,29.87,-5.76,x+1.54,30.01,-1.25,shadow)
    if (Math.abs(x-40.57) > 2) box(x-1.44,27.37,-14.59,x+1.44,29.97,-10.81,roof)
  }
  // Mixed returns near the high rear patch; only its coarsest envelope.
  box(38.62,27.17,-14.4,42.88,33.77,-9.16,0x726e68,5)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0],ring[1],grade)
  for (let i = 1; i < 4; i++) {
    const edge = rowFrame(batch,ring[i],ring[(i+1)%4],grade)
    panel(edge,0,-0.55,edge.length,6.78,0,ashlar)
    panel(edge,0,6.78,edge.length,26.94,0,brick)
  }
  courtyard(batch,f,ring,fit.axes)
  portico(f,fit.columns)
  roofscape(f,ring,fit.axes)
}
