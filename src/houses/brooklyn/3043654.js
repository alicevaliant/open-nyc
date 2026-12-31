import { rowFrame } from '../../row-frame.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'
import { TILE } from '../../geo.js'

const stone = 0xc5ae97, pale = 0xe5d3b7, brown = 0x806450, ashlar = 0x99795e
const iron = 0x302c2c, glass = 0x566878, lead = 0x414454, slate = 0x48424a, copper = 0x669389
const grade = -0.68

function arc({ face }, x, h, inner, r, z, col, n = 14, joint = false) {
  const p = (i, t) => [x + t * Math.cos(Math.PI * i/n), h + t * Math.sin(Math.PI * i/n), z]
  for (let i = 0; i < n; i++) {
    const j = joint ? i + 0.94 : i + 1
    face(inner ? [p(i,inner),p(i,r),p(j,r),p(j,inner)] : [[x,h,z],p(i,r),p(j,r)],
      joint && i % 3 === 1 ? ashlar : col)
  }
}

// Alternating end blocks, radiating voussoirs and a proud drip sill.
function light(f, x, foot, crown, r, tint = glass, band = 0.34) {
  const h = crown - r, l = x - r, right = x + r
  panel(f,l,foot,right,h,0.062,tint,tint === glass ? 9.375 : 0)
  arc(f,x,h,0,r,0.062,tint)
  arc(f,x,h,r,r+band,0.135,brown,11,true)
  panel(f,x-0.025,foot,x+0.025,h,0.09,iron)
  for (let y = foot + 0.67; y < h; y += 0.67) panel(f,l,y,right,y+0.032,0.1,iron)
  for (let i = 0; foot + i*0.34 < h; i++) {
    const y = foot + i*0.34, b = band * (i%2 ? 0.72 : 1), top = Math.min(y+0.32,h)
    panel(f,l-b,y,l,top,0.13,brown)
    panel(f,right,y,right+b,top,0.13,ashlar)
  }
  f.box(l-0.14,foot-0.12,-0.04,right+0.14,foot,0.21,pale)
}

// The front window bay hugs the first fold; a strip of plain wall adjoins the nave.
function stairLight(f, x, foot, halfBay, upper) {
  const r = upper ? 0.35 : 0.255, spring = upper ? 10.84 : foot + 1.46
  const l = x - r, right = x + r, pane = upper ? 0x42515d : 0x292931
  panel(f,l,foot,right,spring,0.025,pane)
  rectReveal(f,l,foot,right,spring,{ from: 0.025, to: 0.135, color: brown, light: [1,0.68,0.55,0.8] })
  archHead(f,{ x, spring, radius: r, segments: 12 },({ fan, band }) => {
    fan(0.025,pane)
    band(0,0.025,0,0.135,0x594639)
    if (upper) band(halfBay-r-0.07,0.135,halfBay-r,0.20,pale)
  })
  arc(f,x,spring,r,upper ? halfBay-0.07 : halfBay,0.135,brown,upper ? 9 : 7,true)
  const courses = upper ? 7 : 4
  for (let i = 0; i < courses; i++) {
    const pitch = (spring-foot)/courses, y = foot + i*pitch
    panel(f,x-halfBay,y,l,y+pitch-0.026,0.135,brown)
    panel(f,right,y,x+halfBay,y+pitch-0.026,0.135,brown)
  }
  if (upper) {
    sashFrame(f,l,foot,right,spring,{
      stiles: [0.055,0.058,iron], rails: [0.045,0.059,iron], at: [8.62,9.36,10.1], inset: 0.055,
    })
    for (const end of [x-halfBay,x+halfBay-0.15])
      f.box(end,spring-0.08,0.02,end+0.15,spring+0.09,0.2,stone)
  } else f.box(l-0.1,foot-0.09,-0.02,right+0.1,foot,0.19,pale)
}

function roseWindow(f) {
  for (const x of [1.49,7.71]) light(f,x,9.06,13.54,0.55,glass,0.49)
  const mid = 4.6
  // Dark spandrels separate the wheel from the three glazed heads below it.
  const shadow = 0x242836, rim = 0x687281
  panel(f,3.14,9.06,6.06,14.27,0.018,shadow)
  arc(f,mid,14.27,0,1.46,0.018,shadow)
  arc(f,mid,14.27,1.46,2.08,0.14,brown,21,true)
  for (let i = 0; i < 15; i++) {
    const y = 9.06 + i*0.347, b = i%2 ? 0.47 : 0.57
    panel(f,3.14-b,y,3.14,y+0.33,0.14,brown)
    panel(f,6.06,y,6.06+b,y+0.33,0.14,ashlar)
  }
  for (const x of [3.64,4.6,5.56]) {
    panel(f,x-0.424,9.06,x+0.424,12.06,0.065,glass,9.375)
    archHead(f,{ x, spring: 12.06, radius: 0.424, segments: 12 },({ fan, band }) => {
      fan(0.065,glass,9.375)
      band(0,0.065,0,0.155,lead)
      band(0,0.155,0.056,0.155,rim)
    })
    for (let i = 1; i < 4; i++) panel(f,x-0.44,9.06+0.73*i,x+0.44,9.09+0.73*i,0.11,lead)
  }
  for (const x of [3.16,4.12,5.08,6.04]) f.box(x-0.056,9,-0.04,x+0.056,12.06,0.155,lead)
  roundel(f,{x:mid,y:14.25,segments:38},({radial}) => {
    radial(1.32,0.04,1.32,0.15,lead)
    radial(1.32,0.15,1.48,0.15,rim)
  })
  function eye(x,y,r,segments) {
    roundel(f,{x,y,segments},({disc, radial}) => {
      disc(r,0.065,glass)
      radial(r,0.065,r,0.175,lead)
      radial(r,0.175,r+0.068,0.175,rim)
    })
  }
  eye(mid,14.25,0.47,20)
  for (let i = 0; i < 8; i++) {
    const a = (i+0.5)*Math.PI/4, x = mid+0.95*Math.cos(a), y = 14.25+0.95*Math.sin(a)
    eye(x,y,0.295,14)
  }
  for (const x of [3.52,5.68]) eye(x,12.84,0.16,10)
  f.box(0.63,8.87,-0.08,8.71,9.06,0.26,pale)
}

function porch(f) {
  const { box, face } = f
  panel(f,-0.21,-0.47,10.25,7.67,-0.8,stone)
  const width = 2.89
  for (const [i, word] of ['RUGGED CROSS','BAPTIST','CHURCH'].entries()) {
    const x = 4.68 + (i-1)*width
    // Deep soffit joins the shadowed inner doors to the archivolt.
    panel(f,x-1.06,2.52,x+1.06,5.43,-0.69,iron)
    arc(f,x,5.43,0,1.06,-0.69,0x211e20)
    for (const dx of [-0.47,0.47]) panel(f,x+dx-0.44,2.68,x+dx+0.44,4.95,-0.65,0x463533)
    const p = (j,z) => [x+1.06*Math.cos(j*Math.PI/18),5.43+1.06*Math.sin(j*Math.PI/18),z]
    for (let j = 0; j < 18; j++) {
      face([p(j,0.19),p(j,-0.69),p(j+1,-0.69),p(j+1,0.19)],brown)
      const a = p(j,0), b = p(j+1,0)
      face([a,b,[b[0],7.58,0],[a[0],7.58,0]],stone)
    }
    arc(f,x,5.43,1.06,1.22,0.2,pale,18)
    arc(f,x,5.43,1.22,1.26,0.21,brown,18)
    arc(f,x,5.43,1.26,1.69,0.216,pale,18)
    arc(f,x,5.43,1.69,1.76,0.23,ashlar,18)
    const curve = pts => face(pts.map(([s,r,z]) => [x+r*Math.sin(s/1.46),5.43+r*Math.cos(s/1.46),z]),iron)
    lettering({face: curve},word,0,1.31,0.24,i ? 2.08 : 3.22,0.29,iron,1.25,0)
  }
  for (let i = 0; i <= 3; i++) {
    const x = 4.68 + (i-1.5)*width
    box(x-0.385,2.48,-0.73,x+0.385,5.43,0.19,stone)
    box(x-0.435,2.44,-0.22,x+0.435,2.87,0.32,ashlar)
    box(x-0.43,5.17,-0.28,x+0.43,5.45,0.34,pale)
    for (const dx of [-0.207,0.207]) box(x+dx-0.144,2.86,0.16,x+dx+0.144,5.17,0.265,pale)
    for (const z of [0.55,1.9,3.34,4.48]) {
      const h = 2.52 - Math.max(0,z-0.78)*0.65
      box(x-0.034,h-0.14,z-0.034,x+0.034,h+0.92,z+0.034,iron)
    }
    for (const q of [-0.028,0.028]) face([[x+q,3.44,0.55],[x+q,0.98,4.55],[x+q,1.05,4.55],[x+q,3.51,0.55]],iron)
  }
  for (const x of [0.03,9.31]) {
    for (const q of [-0.14,0.14]) face([[x+q,0,0.81],[x+q,0,4.58],[x+q,0.55,4.58],[x+q,3.02,0.81]],ashlar)
    face([[x-0.14,0.55,4.58],[x+0.14,0.55,4.58],[x+0.14,3.02,0.81],[x-0.14,3.02,0.81]],pale)
  }
  box(0,-0.47,-0.81,9.43,2.52,0.82,stone)
  for (let i = 0; i < 13; i++) {
    const z = 0.82 + i*0.28
    box(0.13,-0.47,z,9.23,2.34-0.18*i,z+0.28,i%2 ? 0xc8b8a7 : 0xd7cabb)
  }
}

function towerWall(f, side) {
  const { box, length: w } = f
  panel(f,0,-0.47,w,25.42,0,stone)
  box(0,-0.46,-0.04,w,2.93,0.046,brown)
  trimBands(f,0,w,[2.93,7.63,19.92,20.19,24.96].map(h => [h,h+0.17,0.06,-0.11,0.2,pale]))
  for (let i = 0; i < 52; i++) {
    const y = 2.96 + i*0.42, b = i%2 ? 0.54 : 0.78
    panel(f,0,y,b,y+0.39,0.057,ashlar)
    panel(f,w-b,y,w,y+0.39,0.057,brown)
  }
  if (!side) {
    for (const x of [1.35,w-1.35]) {
      light(f,x,3.56,6.47,0.41,glass,0.23)
      panel(f,x-0.43,0.81,x+0.43,2.6,0.06,iron)
    }
    light(f,w/2,7.83,10.28,0.53)
    light(f,w/2,12.14,18.14,0.56)
  }
  for (const x of [w/2-1.23,w/2,w/2+1.23]) {
    panel(f,x-0.45,20.46,x+0.45,23.65,0.072,0x221f24)
    arc(f,x,23.65,0,0.45,0.072,0x221f24)
    arc(f,x,23.65,0.45,0.7,0.22,pale,12,true)
  }
  bars(f,{x:w/2,count:4,pitch:1.23,first:-1.5},[
    [0.16,20.37,23.64,-0.04,0.19,pale], [0.235,23.32,23.67,-0.06,0.245,stone],
  ])
  box(-0.11,25.13,-0.21,w+0.11,25.46,0.23,copper)
  for (let i = 0; i < 14; i++) panel(f,w*i/14,25,w*(i+0.53)/14,25.13,0.215,iron)
}

export function draw(batch, { ring }) {
  const wall = (a,b) => rowFrame(batch,a,b,grade)
  const f = wall(ring[0],ring[1]), { face, box } = f
  const p = ring.map(([x,z]) => {
    const u = x-ring[0][0], v = z-ring[0][1], k = TILE/4096/Math.hypot(28,4)
    return [(-28*u+4*v)*k,0,(-4*u-28*v)*k]
  })
  const at = (i,y) => [p[i][0],y,p[i][2]]
  // Two nearly 1:1 slopes. The rear widens into short level shoulders.
  const peak = [4.55,20,0], back = [4.37,19.97,p[8][2]-0.19]
  const heights = [15.5,12.9,12.9,12.9,11.3,11.3,11.92,11.92,11.92,11.92,11.36,11.53]
  for (let i = 4; i < 11; i++) {
    const j = i+1
    face([at(i,-0.48),at(j,-0.48),at(j,heights[j]),at(i,heights[i])],ashlar,0,0.86)
  }
  const left = [-3.6,11.92,p[8][2]-0.037], right = [12.46,11.92,p[7][2]+0.034]
  const ridge = [4.4,19.98,-24.6]
  const heel = [10.25,14.4,0]
  face([at(0,15.5),peak,ridge,at(10,11.36)],slate,5)
  face([at(0,15.5),at(10,11.36),at(11,11.53)],slate,5)
  face([peak,heel,at(4,11.3),ridge],slate,5,0.87)
  face([ridge,at(4,11.3),at(5,11.3)],slate,5,0.87)
  face([at(10,11.36),ridge,back,left],slate,5)
  face([ridge,at(5,11.3),right,back],slate,5,0.87)
  face([at(5,11.3),at(6,11.92),at(7,11.92),right],slate,5)
  face([at(10,11.36),left,at(8,11.92),at(9,11.92)],slate,5)
  face([right,left,back],ashlar)
  face([heel,at(4,11.3),at(4,-0.47),[10.25,-0.47,0]],stone)
  face([at(11,11.53),at(0,15.5),at(0,-0.47),at(11,-0.47)],stone)

  // Projecting square belfry and the small polygonal stair turret.
  const corners = [ring[13],ring[14],[14034,5314],ring[12]]
  const cap = [[-5.47,25.46,1.48],[-0.09,25.46,1.48],[-0.09,25.46,-3.9],[-5.47,25.46,-3.9]]
  box(-5.47,25.32,-4.16,-0.09,25.46,1.48,copper)
  for (let i = 0; i < 4; i++) {
    const j = (i+1)%4
    towerWall(wall(corners[i],corners[j]),i!==0)
    face([cap[i],cap[j],[-2.78,32.9,-1.21]],0x873c36,0,i%2 ? 0.74 : 1)
  }
  const turret = [[10.24,12.84,0],at(1,12.84),at(2,12.84),at(3,12.84),at(4,12.84),[10.24,12.84,-4.03]]
  for (let i = 0; i < turret.length; i++) {
    const a = turret[i], b = turret[(i+1)%turret.length]
    face([a,b,[11.58,16.31,-2.06]],slate,0,i%2 ? 0.76 : 1)
    face([[a[0],-0.48,a[2]],[b[0],-0.48,b[2]],b,a],stone)
    if (i>3) continue
    const side = i ? wall(ring[i],ring[i+1]) : f
    const l = i ? 0 : 10.24, w = side.length
    side.box(l,-0.42,-0.02,w,3.13,0.03,brown)
    trimBands(side,l,w,[3.13,7.66,12.67].map(y => [y,y+0.17,0.056,-0.09,0.16,y>12 ? copper : pale]))
    if (i === 0) {
      panel(f,10.54,0.08,12.13,2.79,0.07,iron)
      panel(f,10.61,0.1,12.06,2.64,0.09,0x536578)
      panel(f,11.31,0.1,11.37,2.68,0.11,iron)
    }
    if (i === 1) panel(side,0.26,0.52,w-0.26,2.75,0.085,iron)
    for (let j = 1; j < 9; j++) panel(side,l,j*0.34,w,j*0.34+0.02,0.055,ashlar)
    if (i < 3) {
      const halfBay = i === 0 ? 0.81 : w/2, x = w - halfBay
      // The two visible lower sills climb to the right. The third is hidden.
      if (i < 2) stairLight(side,x,i === 0 ? 4.31 : 5.13,0.615,false)
      else light(side,x,4,6.28,0.385,iron,0.3)
      trimBands(side,l,w,[
        [7.83,8.04,0.035,-0.03,0.10,ashlar],
        [8.04,8.23,0.06,-0.04,0.19,pale],
      ])
      stairLight(side,x,8.23,halfBay,true)
    }
  }
  for (const [x,y,z] of [[-2.78,32.86,-1.21],[11.58,16.26,-2.06]]) {
    box(x-0.048,y-0.18,z-0.056,x+0.048,y+1.02,z+0.056,copper)
    box(x-0.31,y+0.56,z-0.056,x+0.31,y+0.69,z+0.056,copper)
  }

  panel(f,-0.21,7.53,10.25,14.7,0,stone)
  face([[-0.21,14.7,0],[10.25,14.7,0],[4.55,20.85,0]],stone)
  face([[-0.21,14.7,0],[4.55,20.85,0],[0,16.06,0]],stone)
  panel(f,9.32,-0.48,10.25,7.57,0,stone)
  panel(f,-0.19,0,0.13,7.56,0,stone)
  box(-0.1,7.55,-0.07,10.29,7.81,0.25,pale)
  box(4.47,17.35,-0.04,4.62,18.74,0.11,brown)
  for (const edge of [[0,16.06],[10.25,14.7]])
    rakeBands(f,edge,[4.55,20.85],[[0,0.2,0.12,pale]])
  box(4.4,20.7,-0.18,4.7,21.43,0.28,ashlar)
  roseWindow(f)
  porch(f)
}
