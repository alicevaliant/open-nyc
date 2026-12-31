import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { roundel } from '../../kit/roundels.js'
import { bars } from '../../kit/bars.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

const stone = 0xe6d4b5, trim = 0xffedcd, buff = 0xd7ba89, shade = 0xb09a7c
const gray = 0x988d82, lead = 0x4f5052, wood = 0x794528, roof = 0x766e68

// Radii in metres. Revolve each horizontal course, closing a dome with triangles.
function turned({ face }, x, z, profile, n, c) {
  function p(i, [y, r]) {
    const t = i * 2 * Math.PI / n
    return [x + r * Math.sin(t), y, z + r * Math.cos(t)]
  }
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], b = profile[j]
    for (let i = 0; i < n; i++) {
      const points = [p(i, a), p(i + 1, a), p(i + 1, b)]
      if (b[1]) points.push(p(i, b))
      face(points, c, 0, 0.92 - 0.14 * Math.sin(i * 2 * Math.PI / n))
    }
  }
}

function dome(f, x, d, y, r) {
  const profile = [[21.39, r], [y, r]]
  for (let i = 1; i <= 7; i++) {
    const a = i * Math.PI / 14
    profile.push([y + r * Math.sin(a), i === 7 ? 0 : r * Math.cos(a)])
  }
  turned(f, x, -d, profile, 24, 0x8ab6a4)
}

// Each arched light is cut into a full bay, not painted over the brickwork.
function bay(f, l, r, z, x, w, entry) {
  const { face, box } = f
  const b = entry ? 3.44 : 9.63, top = entry ? 8.28 : 16.91
  const spring = (entry ? 7.29 : 16.21) - w, back = z - (entry ? 0.56 : 0.18)
  const c = entry ? stone : buff, fill = entry ? wood : 0x526776
  for (const [a, t] of [[l, x - w], [x + w, r]]) panel(f, a, b, t, top, z, c)
  for (const a of [x - w, x + w]) {
    face([[a,b,back],[a,b,z],[a,spring,z],[a,spring,back]], shade)
    if (!entry) box(a - 0.066, b, z - 0.03, a + 0.066, spring, z + 0.11, stone)
  }
  panel(f, x-w, b, x+w, spring, back, fill, entry ? 0 : 9.25)
  const point = (i, radius, depth) => [x + radius * Math.cos(i*Math.PI/14), spring + radius * Math.sin(i*Math.PI/14), depth]
  for (let i = 0; i < 14; i++) {
    const p = point(i,w,z), q = point(i+1,w,z), a = point(i,w,back), t = point(i+1,w,back)
    face([p,q,[q[0],top,z],[p[0],top,z]], c)
    face([a,t,q,p], shade, 0, 0.73)
    face([a,t,[x,spring,back]], entry ? 0xa89a78 : 0x637783, 9.375)
    face([point(i,w,z+0.024), point(i+1,w,z+0.024), point(i+1,w+0.17,z+0.024), point(i,w+0.17,z+0.024)], i%2 ? stone : trim)
    if (!(i%2)) face([point(i,w,back+0.024),point(i+0.14,w,back+0.024),[x,spring,back+0.024]],entry ? wood : shade)
  }
  box(x-0.1, spring+w-0.04, z, x+0.1, spring+w+0.32, z+0.1, trim)
  if (entry) {
    panel(f,x-0.034,b,x+0.034,spring,back+0.024,lead)
    for (const a of [x-0.9,x+0.09]) for (const h of [3.64,4.88]) panel(f,a,h,a+0.81,h+1,back+0.03,0x925331)
    return
  }
  const e = back + 0.037, broad = w > 1.2
  const rails = broad ? [b, 10.75, 13.39, spring] : [b, 10.4, 11.19, 13.88, 14.68]
  for (const a of [x-w+0.14,x+w-0.14,x-0.56*w,x+0.56*w]) panel(f,a-0.043,b,a+0.043,spring,e,stone)
  for (const [i, y] of rails.entries()) {
    panel(f,x-w,y-0.047,x+w,y+0.047,e+0.012,stone)
    if (!i) continue
    for (const a of [x-w*0.77,x+w*0.77]) {
      const h = (y + rails[i-1]) / 2, dy = (y - rails[i-1]) * 0.4
      face([[a-0.12,h,e+0.018],[a,h+dy,e+0.018],[a+0.12,h,e+0.018],[a,h-dy,e+0.018]], 0xb2aca0)
    }
  }
  // The tall centre panel has one dark medallion. Only the narrower arches
  // have a second one above it; the broad lights have a blue half-round.
  function medallion(y, r, rim, color) {
    roundel(f, { x, y, segments: 12 }, section => {
      section.disc(r, e + 0.024, color)
      section.band(r, e + 0.024, rim, e + 0.068, 0xc5b696)
    })
  }
  medallion(broad ? 12.4 : 12.94, 0.34, 0.42, 0x704f48)
  if (broad) {
    archHead(f, { x, spring, radius: 0.73, segments: 10 }, section => {
      section.fan(e + 0.024, 0x455e76, 9.375)
      section.band(0, e + 0.024, 0.12, e + 0.068, 0xc5b696)
    })
  } else {
    medallion(15.22, 0.39, 0.54, 0x494354)
  }
  box(x-w-0.12,b-0.12,z-0.2,x+w+0.12,b,z+0.13,trim)
}

function portico(f) {
  const { box } = f
  for (let i=0;i<3;i++) {
    const l = 12.81+i*3.67
    bay(f,l,l+3.67,0.69,l+1.835-i*0.16,1.04,false)
    bay(f,l,l+3.67,1.64,l+1.835,1.045,true)
  }
  box(12.81,-0.4,-0.1,23.82,3.44,1.63,gray)
  box(12.81,8.28,-0.1,23.82,9.63,0.69,stone)
  box(12.81,16.91,-0.1,23.82,21.42,0.69,buff)
  // Paired round-topped tablets just below the upper course.
  for (const x of [18.01,18.61]) {
    box(x-0.29,18.68,1,x+0.29,20.24,1.16,trim)
    for(let i=0;i<8;i++) {
      const arc=j=>[x+0.29*Math.cos(j*Math.PI/8),20.24+0.29*Math.sin(j*Math.PI/8),1.16]
      f.face([[x,20.24,1.16],arc(i),arc(i+1)],trim)
    }
  }
  for (const a of [12.81,23.82]) {
    f.face([[a,3.44,0.52],[a,3.44,1.64],[a,8.28,1.64],[a,8.28,0.52]],stone)
  }
  for (let i=0;i<4;i++) {
    const x = 12.81+i*3.67
    turned(f,x,1.25,[[8.28,0.59],[8.56,0.59],[8.68,0.51],[15.84,0.43],[16.08,0.51],[16.55,0.64],[16.72,0.68]],14,trim)
    box(x-0.67,16.7,0.53,x+0.67,16.9,1.97,stone)
    for (let j=-2;j<=2;j++) box(x+j*0.22-0.064,16.22,1.64,x+j*0.22+0.064,16.61,1.91-Math.abs(j)*0.045,trim)
  }
  for (const [y,h,z,c] of [[8.15,8.36,1.95,trim],[16.88,17.16,2,trim],[17.16,17.94,1.79,stone],[17.94,18.09,1.98,trim],[18.09,18.42,1.72,shade],[18.42,18.59,2.16,trim],[18.59,20.4,1.03,stone],[20.4,20.52,1.13,trim]]) box(12.17,y,0.58,24.44,h,z,c)
  for (let i=0;i<17;i++) box(12.5+i*0.7,18.07,1.71,12.74+i*0.7,18.43,2.06,trim)
  lettering(f,'EAST MIDWOOD JEWISH CENTER',18.31,17.36,1.81,10.53,0.38,shade,0.83,0)
}

// Lower storey: two single lights on each wing and a triplet under each dome.
function lowerWindow(f, l, r, z, x, tower) {
  const w = tower ? 1.54 : 0.62
  const a = x - w, b = x + w, back = z - 0.24
  for (const [left, right] of [[l, a], [b, r]]) {
    panel(f, left, 2.91, right, 8.23, z, stone)
    // Quiet bed joints in the pale ashlar, not across the window or its apron.
    for (let i = 1; i <= 10; i++) {
      const y = 3.03 + i * 0.44
      panel(f, left, y, right, y + 0.055, z + 0.012, 0xcbbaa1)
    }
  }
  panel(f, a, 2.91, b, 4.53, z, stone)
  panel(f, a, 7.22, b, 8.23, z, stone)
  rectReveal(f, a, 4.53, b, 7.22, { from: z, to: back, color: shade, light: [1, 0.86, 0.61, 0.78] })
  panel(f, a, 4.53, b, 6.47, back, tower ? 0x968777 : 0xb9a989, 9.375)
  panel(f, a, 6.47, b, 7.22, back, 0x736e65, 9.375)
  sashFrame(f, a, 4.53, b, 7.22, {
    stiles: [0.08, back + 0.04, gray], rails: [0.1, back + 0.06, gray], at: [4.53, 6.42, 7.12],
  })
  if (tower) bars(f, { x: x - 0.52, count: 2, pitch: 1.04 }, [[0.066, 4.53, 7.22, back, z - 0.09, stone]])

  // Brackets drop from the hood outside the jambs. A framed apron sits below the sill.
  for (const side of [-1, 1]) {
    const edge = x + side * (w + 0.1), corbel = edge + side * 0.16
    f.box(edge - 0.1, 4.53, z - 0.02, edge + 0.1, 7.22, z + 0.13, trim)
    f.box(corbel - 0.085, 6.79, z, corbel + 0.085, 7.43, z + 0.18, stone)
  }
  trimBands(f, a, b, [
    [4.33, 4.53, 0.29, z - 0.09, z + 0.26, trim],
    [7.22, 7.43, 0.2, z - 0.06, z + 0.13, trim],
    [7.43, 7.58, 0.42, z - 0.03, z + 0.35, trim],
  ])
  sashFrame(f, a, 3.32, b, 4.33, {
    stiles: [0.14, z + 0.063, trim], rails: [0.14, z + 0.063, trim], at: [3.32, 4.19], inset: 0.14,
  })
}

function wing(f,l,r,z,x,tower) {
  const {box} = f
  bay(f,l,r,z,x,tower ? 1.49 : 0.99,false)
  box(l,-0.4,-0.31,r,2.91,z,gray)
  lowerWindow(f, l, r, z, x, tower)
  box(l,8.23,-0.31,r,9.63,z,buff)
  box(l,16.91,-0.31,r,tower ? 21.42 : 19.82,z,buff)
  for (const [h,y,p,c] of [[2.87,3.03,0.07,shade],[8.16,8.36,0.17,trim],[16.89,17.08,0.09,trim],[17.08,18.09,0.06,stone],[18.1,18.22,0.16,shade],[18.22,18.52,0.3,trim],[18.52,18.63,0.37,stone]]) box(l,h,z-0.03,r,y,z+p,c)
  panel(f,x-0.66,0.83,x+0.66,2.49,z+0.022,lead,9.375)
  if (!tower) return
  box(l,18.64,z-0.05,r,21.48,z+0.04,stone)
  box(l,21.4,z-0.06,r,21.65,z+0.23,trim)
  for (let j=0;j<4;j++) {
    const a=x-0.99+j*0.66
    panel(f,a-0.21,18.89,a+0.21,20.07,z+0.064,lead,9.375)
    for(let i=0;i<6;i++) {
      const p=k=>[a+0.21*Math.cos(k*Math.PI/6),20.07+0.21*Math.sin(k*Math.PI/6),z+0.064]
      f.face([[a,20.07,z+0.064],p(i),p(i+1)],lead,9.375)
    }
  }
}

function terrace(f) {
  const {box} = f
  box(12,-0.4,0.54,24.6,3.44,5.91,gray)
  box(11.93,3.3,0.42,24.67,3.44,6.02,stone)
  box(16.08,-0.42,5.6,20.52,4.81,6.36,shade)
  box(16.03,4.81,5.58,20.57,4.94,6.49,trim)
  box(16.46,0,6.36,20.14,2.57,6.4,wood)
  for(const x of [16.4,17.39,18.3,19.21,20.19]) panel(f,x-0.035,0,x+0.035,2.58,6.42,0x4a342a)
  lettering(f,'EAST MIDWOOD',18.3,3.61,6.39,3.35,0.3,lead,1,0)
  lettering(f,'JEWISH CENTER',18.3,3.13,6.39,3.35,0.3,lead,1,0)
  for(const dir of [-1,1]) {
    const lamp = 18.3 + dir * 1.52
    box(lamp-0.045,4.92,5.71,lamp+0.045,6.31,5.79,lead)
    for (const side of [-1,1]) for (let i=1;i<=3;i++) {
      const x=lamp+side*i*0.147, b=5.91-i*0.137
      f.face([[lamp,b,5.78],[x,5.99,5.78],[x,6.06,5.78],[lamp,b+0.07,5.78]],lead)
      box(x-0.023,5.98,5.73,x+0.023,6.32,5.8,lead)
    }
    const outer = d=>18.3+dir*d
    function step(a,b,h,z,c) {
      const x=outer(a), r=outer(b)
      box(Math.min(x,r),-0.38,2.17,Math.max(x,r),h,z,c)
    }
    for(let j=0;j<4;j++) step(10.91,13.85,0.15*(j+1),6.44-j*0.31,gray)
    for(let j=0;j<16;j++) {
      const t=6.3+0.289*j,y=3.44-(j+1)*2.84/16
      step(t,t+0.289,y,5.68,gray)
      box(outer(t+0.146)-0.055,y,5.56,outer(t+0.146)+0.055,y+0.94,5.76,stone)
    }
    const x=outer(6.3),r=outer(10.924)
    for(const z of [5.53,5.8]) f.face([[x,4.21,z],[r,1.37,z],[r,1.53,z],[x,4.37,z]],trim)
    f.face([[x,4.37,5.53],[r,1.53,5.53],[r,1.53,5.8],[x,4.37,5.8]],stone)
    const mid=outer(4.22)
    box(mid-2.09,4.21,5.52,mid+2.09,4.37,5.98,trim)
    for(let j=0;j<10;j++) {
      const xx=mid-1.84+j*0.407
      box(xx-0.07,3.44,5.67,xx+0.07,4.21,5.86,stone)
    }
    for (const a of [outer(6.3),outer(11),outer(13.84)]) {
      const h=Math.abs(a-18.3)<7?4.38:1.58
      box(a-0.19,-0.39,5.46,a+0.19,h,5.99,shade)
      box(a-0.23,h,5.42,a+0.23,h+0.095,6.03,trim)
    }
    panel(f,mid-0.53,1.09,mid+0.53,2.42,5.93,lead,9.375)
    for(const a of [mid-0.26,mid,mid+0.26]) panel(f,a-0.018,1.09,a+0.018,2.42,5.95,shade)
  }
}

export function draw(batch,spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const {box} = f
  box(0,-0.43,-22.75,15.9,18.12,-0.28,buff)
  box(15.9,-0.43,-22.75,37,18.36,-0.28,buff)
  box(37,-0.43,-2.8,41.17,11.79,0.2,buff)
  box(37,-0.43,-15.87,41.12,18.72,-6.03,buff)
  box(8,17.9,-4,28.82,21.42,-0.26,stone)
  box(10,18,-13.67,14.02,21.5,-7.58,roof)
  box(14.4,18,-22.12,30.4,21.51,-15.89,roof)
  box(15.87,18,-15.64,36.8,20.14,-6.32,roof)
  turned(f,26.4,-11,[[20.09,5.83],[20.72,4],[21.14,2],[21.28,0]],24,roof)
  dome(f,10.47,1.87,22.3,2)
  dome(f,26.19,1.71,22.24,2.08)
  wing(f,0,4,0.14,2.38,false)
  wing(f,4,8,0.14,5.72,false)
  wing(f,8,12.81,0.52,10.12,true)
  wing(f,23.82,28.82,0.52,26.23,true)
  wing(f,28.82,33,0.35,31.08,false)
  wing(f,33,37,0.35,34.46,false)
  // Return only the exposed offsets, not both full sides of adjoining bays.
  for (const [x, back, front] of [[0,-0.29,0.14], [8,0.14,0.52], [12.81,0.52,0.69],
                                  [23.82,0.52,0.69], [28.82,0.35,0.52], [37,-0.29,0.35]]) {
    f.face([[x,9.63,back],[x,9.63,front],[x,16.91,front],[x,16.91,back]], buff, 0, 0.81)
    if (front === 0.69) continue // portico returns alongside its own entry bays
    const lower = x === 37 ? 0.2 : back
    f.face([[x,2.91,lower],[x,2.91,front],[x,8.23,front],[x,8.23,lower]], stone, 0, 0.81)
  }
  portico(f)
  terrace(f)
}
