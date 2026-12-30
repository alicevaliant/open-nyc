import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'

// Lafayette Avenue. Heights measured up from the sidewalk, not the raised yard.
const plaster = 0xe5e1da, lip = 0xf6f0e6, cut = 0xbebbb5, red = 0x5b3531
const iron = 0x443938, glass = 0x70685c, brick = 0xd5cec5

// Ring segment with a return to the supporting plane along its inner edge.
function band(f, x, y, r, width, z, color, from = 0, to = Math.PI, depth = 0.04) {
  const n = Math.ceil((to - from) * (r < 0.25 ? 2 : 5))
  const p = (i, radius, t) => {
    const a = from + (to - from) * i / n
    return [x + radius * Math.cos(a), y + radius * Math.sin(a), t]
  }
  for (let i = 0; i < n; i++) {
    f.face([p(i,r,z),p(i+1,r,z),p(i+1,r+width,z),p(i,r+width,z)], color)
    if (depth) f.face([p(i,r,z),p(i+1,r,z),p(i+1,r,z-depth),p(i,r,z-depth)], color, 0, 0.62)
  }
}

function light(f, x, y, h, r, { rise = r, blind = false, low = false, tall = false } = {}) {
  const bottom = blind ? brick : glass, z = 0.035
  panel(f,x-r,y,x+r,h,z,bottom,blind ? 0 : 9.375)
  for (const a of [x-r,x+r]) f.face([[a,y,z],[a,h,z],[a,h,0.21],[a,y,0.21]], cut)
  const p = (i, t) => [x + r * Math.cos(i * Math.PI / 12),h + rise * Math.sin(i * Math.PI / 12),t]
  for (let i = 0; i < 12; i++) {
    f.face([[x,h,z],p(i,z),p(i+1,z)],bottom,blind ? 0 : 9.375)
    f.face([p(i,z),p(i,0.21),p(i+1,0.21),p(i+1,z)],cut,0,0.65)
  }
  if (blind) return
  for (const a of [x-r,x+r]) f.box(a-0.03,y,0,a+0.03,h,0.23,lip)
  f.box(x-r-0.13,y-0.13,-0.02,x+r+0.13,y,0.255,red)
  for (const t of tall ? [y+0.88,y+2.12,h-0.72] : low ? [y+0.53,y+1.05] : [y+0.57]) {
    f.box(x-r,t,0.045,x+r,t+0.062,0.115,lip)
    panel(f,x-r,t-0.045,x+r,t,0.065,iron)
  }
}

function eyebrow(f, x, y, r, left = 0, right = 0) {
  band(f,x,y,r,0.2,0.215,lip,right,Math.PI-left,0.195)
  band(f,x,y,r+0.2,0.13,0.24,red,right,Math.PI-left,0.22)
  for (const s of [-1,1]) if (!(s === 1 ? right : left)) {
    const a = x + s * (r+0.16)
    f.box(a-0.17,y-0.095,0,a+0.17,y,0.255,red)
  }
}

function arcade(f, x, h) {
  const r = 0.18
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 6, b = (i+1) * Math.PI / 6
    f.face([[x,h,0.03],[x+r*Math.cos(a),h+r*Math.sin(a),0.03],
      [x+r*Math.cos(b),h+r*Math.sin(b),0.03]],cut)
  }
  band(f,x,h,r,0.094,0.151,lip,0,Math.PI,0.13)
  const t = x + 0.269
  panel(f,t-0.086,h-0.24,t+0.086,h,0.14,lip)
  for (const y of [h-0.24,h-0.32]) panel(f,t-0.092,y,t+0.092,y+0.054,0.166,cut)
}

function roundRim(f,x,y,r,width,z,color,depth = 0.04) {
  const segments = Math.ceil(2 * Math.PI * (r < 0.25 ? 2 : 5))
  roundel(f,{x,y,segments},({band}) => {
    band(r,z,r+width,z,color)
    if (depth) band(r,z,r,z-depth,color,0,0.62)
  })
}

function medallion(f,x,y) {
  f.box(x-0.684,y-0.7,0,x+0.684,y+0.73,0.106,cut)
  panel(f,x-0.52,y-0.535,x+0.52,y+0.535,0.121,red)
  panel(f,x-0.451,y-0.467,x+0.451,y+0.467,0.137,lip)
  const turn = 2 * Math.PI
  roundRim(f,x,y,0.335,0.071,0.17,red)
  for (let i = 0; i < 4; i++) {
    const a = i * turn / 4
    band(f,x+0.125*Math.cos(a),y+0.125*Math.sin(a),0.098,0.05,0.188,red,a-turn/4,a+turn/4)
  }
}

function facade(f) {
  const {box,length:w} = f, c = w/2
  panel(f,0,-0.34,w,13.15,0,plaster)
  f.face([[0,13.15,0],[w,13.15,0],[c,18.77,0]],plaster)
  for (const s of [-1,1]) {
    const a = c + s*4.69
    light(f,a,2.29,4.12,0.565,{rise:0.12,low:true})
    for (const [y,h] of [[6.11,7.76],[9.71,11.56]]) {
      light(f,a,y,h,0.541)
      eyebrow(f,a,h,0.65)
    }
    medallion(f,a,5.21)
    for (const [d,r,h] of [[2.56,0.2,15.31],[6.62,0.382,13.02]]) {
      const b = c+s*d
      box(b-r,-0.2,-0.02,b+r,h,0.116,plaster)
    }
    for (let j = 0; j < 6; j++) arcade(f,c+s*(3.15+0.536*j),15.08-0.406*j)
    for (let j = 1; j <= 3; j++) arcade(f,c+s*0.558*j,17.22-0.42*j)
    const rim = (d,h,z) => [c+s*d,h,z]
    for (const [y,z,t,color] of [[13.02,0.19,0.145,red],[13.165,0.29,0.174,iron],[13.339,0.35,0.09,red]]) {
      const a = rim(6.85,y,z), b = rim(1.51,y+4.05,z)
      f.face([a,b,rim(1.51,y+4.05+t,z),rim(6.85,y+t,z)],color)
      f.face([a,b,rim(1.51,y+4.05,-0.49),rim(6.85,y,-0.49)],color,0,0.72)
      const end = c+s*7.56
      box(Math.min(a[0],end),y,-0.51,Math.max(a[0],end),y+t,z,color)
    }
  }
  arcade(f,c,17.22)
  // A blind central arch separates the two glazed ones in the top triplet.
  for (const i of [-1,0,1]) {
    const a = c + i*1.254
    light(f,a,9.71,11.46,0.535,{blind:i===0})
    eyebrow(f,a,11.46,0.611,i===-1?0:0.735,i===1?0:0.735)
    light(f,c+i*1.073,6.11,i ? 7.36 : 7.84,i ? 0.29 : 0.41)
    eyebrow(f,c+i*1.073,i ? 7.36 : 7.84,i ? 0.39 : 0.482,i===-1?0:i===0?0.29:1.12,i===1?0:i===0?0.29:1.12)
  }
  trimBands(f,c,c,[
    [9.58,9.711,1.92,0,0.249,red],
    [5.53,6.015,2.24,0,0.185,lip],
    [5.51,5.51+0.109,2.3,0,0.246,red],
    [5.987,5.987+0.109,2.3,0,0.246,red],
  ])
  roundRim(f,c,14.48,1.26,0.138,0.179,red,0.165)
  roundRim(f,c,14.48,1.057,0.203,0.149,lip,0.134)
  box(c-0.52,13.93,0,c+0.52,15,0.1,cut)
  panel(f,c-0.436,14.038,c+0.436,14.93,0.125,iron)
  for (let i = 0; i < 8; i++) box(c-0.436,14.04+i*0.116,0.105,c+0.436,14.076+i*0.116,0.164,lip)
  box(c-1.58,17.14,-1,c+1.58,19.46,0.316,plaster)
  trimBands(f,c,c,[
    [18.3,18.3+0.135,1.69,-1.15,0.42,lip],
    [18.49,18.49+0.065,1.69,-1.15,0.42,red],
    [19.26,19.26+0.184,1.76,-1.15,0.42,red],
    [19.444,19.444+0.156,1.83,-1.15,0.42,iron],
  ])
  for (const x of [c-0.81,c+0.81]) roundRim(f,x,18.9,0.013,0.176,0.349,red)
}

function roof(f) {
  const {face,length:w} = f
  const a = [0,12.88,0], b = [w,12.93,0], c = [14.715,12.88,-23.812], d = [-0.014,12.78,-23.365]
  const e = [7.394,18.395,0], g = [7.447,18.34,-23.59]
  face([a,e,g,d],0x66636a,5)
  face([b,e,g,c],0x55535a,5)
  face([d,g,c],brick)
  for (const [p,q] of [[a,d],[d,c],[c,b]]) {
    face([p,q,[q[0],-0.35,q[2]],[p[0],-0.35,p[2]]],p===a ? plaster : brick)
  }
}

function west(f) {
  const {box,length:w} = f
  for (const [i,d] of [1.49,4.85,8.52,12.39,16.36,20.62].entries()) {
    const a = w-d
    light(f,a,2.26,4.12,0.55,{rise:0.145,low:true})
    light(f,a,5.94,i===0 ? 7.63 : 9.13,0.56,{tall:i!==0})
    for (let j = -2; j <= 2; j++) arcade(f,a+0.53*j,10.68)
    box(a+1.34,-0.2,-0.04,a+1.48,11.33,0.106,plaster)
  }
  for (const y of [11.38,11.59,12.14,12.32,12.56]) box(0,y,-0.04,w,y+0.139,0.188,plaster)
  for (let i = 0; i < 61; i++) {
    const a = w*(i+0.2)/61
    box(a,11.74,0,w*(i+0.7)/61,12.12,0.142,lip)
  }
}

function entry(f) {
  const {box,face,length:w} = f, c = w/2, canvas = 0x8d3e41
  box(0,-0.3,-0.01,w,1.36,5.12,0xa29483)
  box(c-1.68,-0.3,5.11,c+1.68,1.36,5.26,brick)
  for (let i = 1; i <= 8; i++) box(c-1.63,-0.26,5.26+(i-1)*0.293,c+1.63,1.36-0.161*i,5.26+i*0.293,cut)
  box(c-1.38,1.36,0,c+1.38,3.76,0.08,iron)
  for (const a of [c-1.31,c+0.045]) {
    panel(f,a,1.38,a+1.265,3.68,0.109,red)
    panel(f,a+0.08,2.43,a+1.186,3.61,0.121,glass,9.375)
    box(a+0.592,2.42,0.12,a+0.648,3.62,0.146,lip)
  }
  eyebrow(f,c,3.71,1.39)
  face([[c-0.135,5.08,0.32],[c+0.135,5.08,0.32],[c+0.23,5.64,0.32],[c-0.23,5.64,0.32]],red)
  const levels = [[0.15,5.45,4.28],[5,4.39,3.31],[8.67,4.21,3.1]]
  for (const s of [-1,1]) {
    const x = c+s*1.68
    for (let i = 0; i < 2; i++) {
      const [z,h,e] = levels[i], [t,k,u] = levels[i+1]
      face([[c,h,z],[x,e,z],[x,u,t],[c,k,t]],canvas,0,s===1 ? 0.85 : 1)
      face([[x,e,z],[x,u,t],[x,u-0.092,t],[x,e-0.092,z]],red)
      for (let j = 0; j < 24; j++) {
        const p = (v,r) => [x,e+(u-e)*v/24-r,z+(t-z)*v/24]
        face([p(j,0.092),p(j+0.5,0.154),p(j+1,0.092)],lip)
      }
    }
    for (const [z,,e] of levels.slice(1)) box(x-0.038,-0.2,z-0.038,x+0.038,e,z+0.038,iron)
  }
  face([[c-1.68,3.1,8.67],[c+1.68,3.1,8.67],[c,4.21,8.67]],canvas)
  box(c-1.68,3.023,8.61,c+1.68,3.1,8.71,lip)
}


function yard({box,face,length:w}) {
  const rail = 0x393337
  for (const l of [0.08,w/2+1.85]) {
    const r = l+w/2-1.93
    for (const y of [1.53,2.21]) box(l,y,5.02,r,y+0.041,5.07,rail)
    for (let i = 0; i <= 21; i++) {
      const x = l+(r-l)*i/21
      box(x-0.018,1.36,5.04,x+0.018,2.44,5.075,rail)
    }
    for (let j = 0; j < 3; j++) {
      const x = l+(r-l)*(j+0.5)/3, h = [2.58,2.41,2.61][j]
      const p = (i,f,y) => [x+0.98*f*Math.cos(i*Math.PI/5),y,4+0.86*f*Math.sin(i*Math.PI/5)]
      for (let i = 0; i < 10; i++) {
        face([p(i,0.74,1.36),p(i+1,0.74,1.36),p(i+1,1,2.16),p(i,1,2.16)],0x384426)
        face([p(i,1,2.16),p(i+1,1,2.16),p(i+1,0.55,h),p(i,0.55,h)],i%3 ? 0x566639 : 0x516034)
        face([p(i,0.55,h),p(i+1,0.55,h),[x,h+0.061,4]],0x667343)
      }
    }
  }
}

export function draw(batch, {ring}) {
  const [a,b,,d] = ring
  const f = rowFrame(batch,a,b,-0.9)
  roof(f)
  facade(f)
  west(rowFrame(batch,d,a,-0.9))
  entry(f)
  yard(f)
}
