import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { lettering } from '../../lettering.js'

const sand = 0xcab79b, rock = 0xb6a58e, pale = 0xe6d5b5, shade = 0x89725b
const bronze = 0x547c71, frame = 0x56544a, iron = 0x292b2c, roof = 0x545a56
const grade = -0.68

// Turn the shafts and the short stone balusters about their vertical axes.
function turned({ face }, x, z, rings, n) {
  function point(i, [y,r]) {
    const angle = i * Math.PI * 2 / n
    return [x + r * Math.sin(angle), y, z + r * Math.cos(angle)]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j-1], b = rings[j]
      face([point(i,a),point(i+1,a),point(i+1,b),point(i,b)], b[2], 0,
        0.89 + 0.11 * Math.cos((i+1)*Math.PI*2/n))
    }
  }
}

function medallion({ face }, x, y, z, r, color) {
  const p = i => [x + r * Math.cos(i*Math.PI/7), y + r * Math.sin(i*Math.PI/7), z]
  for (let i = 0; i < 14; i++) face([[x,y,z],p(i),p(i+1)],color)
}

function column(f, x) {
  const z = -0.69
  f.box(x-0.56,2.27,z-0.56,x+0.56,2.54,z+0.56,rock)
  turned(f,x,z,[[2.54,0.56],[2.62,0.56,pale],[2.68,0.45,shade],[2.76,0.5,pale],
    [2.83,0.47,rock],[5.05,0.446,0xd7c2a3],[9.37,0.4,sand],[9.43,0.46,pale],[9.54,0.46,rock]],14)
  f.box(x-0.61,9.54,z-0.55,x+0.61,9.72,z+0.55,pale)
  for (const dx of [-0.49,0.49]) {
    medallion(f,x+dx,9.46,z+0.56,0.186,rock)
    medallion(f,x+dx,9.46,z+0.57,0.126,pale)
    medallion(f,x+dx,9.46,z+0.58,0.066,shade)
  }
}

function cornice(f, l, r, detailed = false) {
  const { box } = f
  box(l,9.67,-0.13,r,9.78,0.17,pale)
  box(l,9.78,-0.13,r,9.87,0.11,rock)
  box(l,9.87,-0.13,r,10.04,0.19,pale)
  box(l,10.04,-0.12,r,10.88,0.056,sand)
  box(l,10.88,-0.07,r,11.14,0.17,shade)
  const count = Math.floor((r-l)/0.177)
  for (let i = 0; i < count; i++) {
    const x = l + (i+0.5)*(r-l)/count
    panel(f,x-0.051,10.93,x+0.051,11.14,0.229,pale)
  }
  box(l-0.12,11.14,-0.21,r+0.12,11.31,0.35,pale)
  box(l-0.19,11.31,-0.1,r+0.19,11.68,0.44,bronze)
  box(l-0.24,11.68,-0.18,r+0.24,11.78,0.49,0x669b88)
  if (!detailed) return
  for (const x of [1.04,2.18,11.51,12.65]) {
    medallion(f,x,10.42,0.081,0.29,rock)
    medallion(f,x,10.45,0.11,0.26,pale)
  }
  lettering(f,'MVNICIPAL COVRT',6.84,10.24,0.094,5.94,0.41,shade,0.7,0)
}

function parapet(f, l, r, z, groups) {
  const { box } = f
  box(l,11.17,z-0.29,r,11.91,z+0.26,rock)
  box(l,13.2,z-0.27,r,13.39,z+0.27,pale)
  box(l,13.39,z-0.31,r,13.45,z+0.31,bronze)
  const w = (r-l)/groups
  for (let i = 0; i <= groups; i++) {
    const x = l+i*w
    box(Math.max(l,x-0.39),11.89,z-0.24,Math.min(r,x+0.39),13.2,z+0.24,sand)
    if (i === groups) break
    const n = Math.floor((w-0.78)/0.38)
    for (let j = 0; j < n; j++) {
      const cx = x + 0.39 + (j+0.5)*(w-0.78)/n
      turned(f,cx,z,[[11.9,0.154],[12.16,0.1,rock],[12.64,0.144,pale],[13.01,0.073,sand],[13.2,0.154,pale]],6)
    }
  }
}

// The two large rails on the tall wing sash leave a shallow transom over
// two double-row sashes. The upper sash has one broad meeting rail instead.
function light(f, x, y, h, width, split) {
  const l = x-width/2, r = x+width/2
  rectReveal(f,l,y,r,h,{ from: -0.025, to: -0.18, color: rock, light: [1,0.72,0.5,0.65] })
  const tall = h-y > 2, top = tall ? h-0.49 : h
  const trim = 0x716e60
  const upright = { columns: split ? 4 : 3, z: -0.164, half: 0.031 }
  dividedLight(f,l,y,r,top,-0.18,tall ? 0x41535b : 0x536367,{
    trim, edges: false,
    bars: [upright, { rows: 4, z: -0.15, half: i => i === 2 ? 0.05 : 0.027 }],
  })
  if (tall) {
    dividedLight(f,l,top,r,h,-0.18,0x39484e,{ trim, edges: false, bars: [upright] })
    panel(f,l,top-0.06,r,top+0.06,-0.135,frame)
  }
  sashFrame(f,l,y,r,h,{ stiles: [0.062,-0.12,frame], rails: [0.062,-0.12,frame],
    at: [y,h-0.062], inset: 0.062 })
  if (split) f.box(x-0.082,y,-0.19,x+0.082,h,0.1,pale)
  sashFrame(f,l-0.14,y,r+0.14,h,{ stiles: [0.14,-0.025,0.082,0xd8c7a9] })
  f.box(l-0.19,y-0.14,-0.025,r+0.19,y,0.18,pale)
  f.box(l-0.15,h,-0.025,r+0.15,h+0.15,0.13,rock)
}

// Cut each tier separately: the back wall has narrower openings above
// the entrance. Keep a continuous masonry face between adjacent reveals.
function windowWall(f, bays, color = sand) {
  for (const [tier,bottom,top] of [[1,-0.48,7],[2,7,11.18]]) {
    let start = 0
    for (const bay of bays) {
      const x = bay[0], [y,h,width,split] = bay[tier]
      const l = x-width/2, r = x+width/2
      panel(f,start,bottom,l,top,0,color)
      panel(f,l,bottom,r,y,0,color)
      panel(f,l,h,r,top,0,color)
      light(f,x,y,h,width,split)
      start = r
    }
    panel(f,start,bottom,f.length,top,0,color)
  }
}

function quoin(f, x, w) {
  panel(f,x,2.64,x+w,9.65,0.1,shade)
  for (let i = 0; i < 14; i++) {
    const y = 2.68 + 0.49*i
    panel(f,x,y,x+w,y+0.451,0.13,i%3 === 0 ? sand : 0xc4b195)
  }
  f.box(x,2.43,-0.1,x+w,2.69,0.21,rock)
}

function wing(f, right) {
  const w = f.length, x = right ? 1.58 : w-1.58
  windowWall(f,[[x,[3.49,6.2,1.21],[7.78,9.32,1.21]]])
  f.box(x-1.04,7.47,-0.08,x+1.1,7.71,0.151,pale)
  quoin(f,right ? w-1.76 : 0,1.76)
  cornice(f,0,w)
  parapet(f,0,w,-0.79,1)
}

function avenue(f) {
  const w = f.length
  windowWall(f,[3.85,7,10.1].map((x,i) =>
    [x,[3.46,6.12,1.84,i === 1],[7.53,9.05,1.84,i === 1]]))
  for (const x of [2.35,5.51,8.61,11.66]) {
    f.box(x-0.2,2.42,-0.07,x+0.2,9.5,0.14,pale)
    f.box(x-0.27,2.42,-0.08,x+0.27,2.79,0.22,rock)
    f.box(x-0.28,9.39,-0.09,x+0.28,9.63,0.24,pale)
  }
  quoin(f,0,1.74)
  quoin(f,w-1.82,1.82)
  for (let i = 0; i < 8; i++) {
    const x = 1.14+i*1.91
    panel(f,x-0.36,0.15,x+0.36,1.67,0.13,frame)
    panel(f,x-0.29,0.21,x+0.29,1.58,0.15,0x5c7180,9.375)
  }
  cornice(f,0,w)
  f.box(0,11.16,-0.94,w,13.36,-0.61,sand)
  f.box(0,13.36,-1,w,13.45,-0.53,bronze)
}

// The two broad end blocks sit beneath the higher longitudinal pitched roof.
function roofs(f) {
  const { face, box } = f
  for (const [x, d, direction] of [[6.81,4,1], [6.46,53.95,-1]]) {
    const end = d+direction*14.45
    box(x-10.57,11.12,-Math.max(d,end),x+10.57,15.69,-Math.min(d,end),rock)
    const point = (dx,h,t) => [x+dx,h,-(d+direction*t)]
    const ring = [point(-10.57,15.69,0),point(10.57,15.69,0),
      point(10.57,15.69,14.45),point(-10.57,15.69,14.45)]
    const a = point(-3.85,18.24,7.1), b = point(3.85,18.24,7.1)
    face([ring[0],ring[1],b,a],roof,5)
    face([ring[1],ring[2],b],roof,5,0.86)
    if (direction > 0) {
      const c = point(-3.85,18.22,14.45), e = point(3.85,18.22,14.45)
      face([a,b,e,c],roof,5)
      face([ring[3],a,c],roof,5,0.91)
      face([ring[2],e,b],roof,5,0.86)
      box(4.47,18.12,-15.89,9.09,19.44,-13.98,roof,5)
    } else {
      face([ring[2],ring[3],a,b],roof,5)
    }
    face([ring[3],ring[0],a],roof,5,0.91)
    box(x-10.72,15.39,-Math.max(d,end)-0.12,x+10.72,15.67,-Math.min(d,end)+0.12,pale)
    box(x-10.8,15.67,-Math.max(d,end)-0.15,x+10.8,15.76,-Math.min(d,end)+0.15,bronze)
  }
  panel(f,13.01,13.52,14.19,14.53,-3.92,frame)
  for (let i = 0; i < 6; i++) panel(f,13.01,13.6+0.15*i,14.19,13.65+0.15*i,-3.89,iron)
  box(-1.71,11.12,-40.88,14.46,19.03,-17.53,sand)
  const end = z => [[-1.71,19.03,z],[6.53,22.49,z],[14.46,19.21,z]]
  const a = end(-17.53), b = end(-40.88)
  for (const points of [a,b]) {
    face(points,rock)
    face([points[0],[14.46,19.03,points[0][2]],points[2]],rock)
  }
  face([a[0],a[1],b[1],b[0]],roof,5)
  face([a[1],a[2],b[2],b[1]],roof,5,0.84)
  face([a[2],b[2],[14.46,19.03,-40.88],[14.46,19.03,-17.53]],rock)
  box(-3.03,15.4,-19.31,-1.24,23.16,-17.59,shade)
  box(4.54,21.17,-30.28,6.13,23.77,-27.23,roof,5)
}

function entrance(back, port) {
  const { box, face } = port
  windowWall(back,[3.89,7.13,10.37].map(x =>
    [x,[x === 7.13 ? 2.33 : 3.1,6.25,1.65,true],[7.77,9.28,1.36]]),0xa6937f)
  back.box(5.92,6.27,-0.04,8.34,6.52,0.27,pale)
  for (const x of [5.5,8.77]) {
    back.box(x-0.077,5.24,0.02,x+0.077,5.41,0.62,iron)
    back.box(x-0.196,5.37,0.34,x+0.196,6.65,0.75,iron)
    panel(back,x-0.135,5.52,x+0.135,6.55,0.77,0x39706a)
    back.box(x-0.26,6.62,0.29,x+0.26,6.73,0.8,bronze)
  }
  box(0,-0.48,-3.27,13.86,2.32,0.04,rock)
  for (const x of [1.27,2.49,5.19,8.6,11.27,12.56]) column(port,x)
  box(0,9.69,-3.25,13.86,11.21,0,sand)
  cornice(port,0,13.86,true)
  parapet(port,0.47,13.16,-0.73,3)
  for (const x of [0.54,13.08]) box(x-0.16,11.18,-3.96,x+0.16,13.37,-0.67,sand)
  for (let i = 0; i < 13; i++) {
    const z = i*0.274, y = 2.32*(13-i)/14
    box(2.23,-0.46,z,11.62,y,z+0.274,i%2 ? rock : sand)
  }
  for (const x of [1.99,11.86]) {
    for (const s of [-0.24,0.24]) {
      face([[x+s,-0.46,0],[x+s,-0.46,3.61],[x+s,0.63,3.61],[x+s,2.82,0]],rock)
    }
    face([[x-0.24,0.63,3.61],[x+0.24,0.63,3.61],[x+0.24,2.82,0],[x-0.24,2.82,0]],pale)
    panel(port,x-0.24,-0.46,x+0.24,0.63,3.61,rock)
  }
  for (const x of [5.19,8.6]) {
    for (let i = 0; i < 5; i++) {
      const z = 0.88*i, y = 2.32-i*0.54
      box(x-0.039,y-0.22,z-0.04,x+0.039,y+0.85,z+0.04,iron)
    }
    for (const dx of [-0.036,0.036]) {
      face([[x+dx,3.12,0],[x+dx,0.93,3.56],[x+dx,1.02,3.56],[x+dx,3.21,0]],iron)
    }
  }
}

export function draw(batch, { ring }) {
  const wall = (i,j) => rowFrame(batch,ring[i],ring[j],grade)
  const port = wall(0,2)
  // Omit the projection from the enclosing wall: it is an open colonnade.
  const body = ring.slice(3)
  const idx = earcut(body.flat())
  for (let i = 0; i < idx.length; i += 3) {
    const ids = idx.slice(i,i+3).map(j => {
      const [x,z] = body[j]
      return batch.vertex(x*TILE/4096,grade+11.18,z*TILE/4096,roof,1,5)
    })
    batch.indices.push(...ids)
  }
  for (let i = 3; i < ring.length; i++) {
    const f = wall(i,i === 20 ? 3 : i+1), w = f.length
    if (![3,4,7,19,20].includes(i)) panel(f,0,-0.48,w,11.18,0,sand)
    if (i !== 20) {
      f.box(0,-0.48,-0.05,w,2.14,0.072,rock)
      f.box(0,2.14,-0.05,w,2.38,0.17,pale)
      for (let j = 1; j < 4; j++) panel(f,0,0.52*j,w,0.52*j+0.029,0.085,shade)
    }
    if (i >= 5 && i <= 18) {
      f.box(0,10.89,-0.04,w,11.57,0.23,rock)
      f.box(0,11.57,-0.17,w,11.75,0.29,bronze)
    }
  }
  wing(wall(3,4),true)
  wing(wall(19,20),false)
  avenue(wall(4,5))
  const far = wall(7,8)
  windowWall(far,[[1.18,[3.47,6.12,1.09],[7.68,9.23,1.09]]])
  quoin(far,1.97,0.91)
  parapet(far,0,far.length,-0.66,1)
  entrance(wall(20,3),port)
  roofs(port)
}
