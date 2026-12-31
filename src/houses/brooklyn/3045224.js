import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'

// 767 Putnam Avenue. In the frontage frame +z runs out toward the avenue.
const wall = 0x965d55, brick = 0x9a554b, dark = 0x64352c, buff = 0xc39470, pale = 0xd5c9b7
const stone = 0xada699, trim = 0xe3ddcf, gray = 0x868076, slate = 0x605d5b
const iron = 0x514d4a, gate = 0xa5a7a1, wood = 0x4f352e, glass = 0x394956

function arc({ face }, x, y, inner, outer, z, color) {
  const p = (i, r) => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    const points = [p(i, inner), p(i, outer), p(i + 1, outer)]
    if (inner) points.push(p(i + 1, inner))
    face(points, color)
  }
}

function nave({ face, box, length: w }, { ridge, ridgeAxis, fall }) {
  // Interpolate each side independently between the four mapped corners.
  const left = d => -0.20961 * d / 27.97602
  const right = d => w + 0.23756 * d / 27.90615
  const peak = d => ridgeAxis[0] + ridgeAxis[1] * d
  const foot = p => [p[0], -0.6, p[2]]
  const cross = d => [
    [left(d), ridge - (peak(d) - left(d)) * fall[0], -d],
    [peak(d), ridge, -d],
    [right(d), ridge - (right(d) - peak(d)) * fall[1], -d],
  ]
  const front = cross(0), back = cross(24.1)
  for (const i of [0, 1]) {
    face([front[i], front[i+1], back[i+1], back[i]], slate, 5, i ? 1 : 0.82)
    face([back[i], back[i+1], foot(back[i+1]), foot(back[i])], brick, 0, 0.79)
  }
  for (const i of [0, 2]) face([foot(front[i]), foot(back[i]), back[i], front[i]], brick, 0, 0.85)
  const edges = [[left(24.1), -0.20961, 27.97602], [3.5, 3.5, 27.959],
    [11.85, 11.85, 27.92], [right(24.1), 14.89632, 27.90615]]
  for (const [i, y] of [8.88, 12.88, 8.75].entries()) {
    const a = edges[i], b = edges[i+1]
    const band = [[a[0],y,-24.1],[b[0],y,-24.1],[b[1],y,-b[2]],[a[1],y,-a[2]]]
    face(band, slate, 5)
    for (const j of i === 1 ? [1,2,3] : [i ? 1 : 3,2]) {
      const p = band[j], q = band[(j+1)%4]
      face([p,q,foot(q),foot(p)], brick, 0, 0.8)
    }
  }
  box(0.79,13.96,-3.93,1.38,19.63,-3.28,brick)
  box(0.73,19.63,-3.99,1.44,19.76,-3.22,stone)
}

function pediment(f) {
  const { length: w, face, box } = f, cx = w/2
  const outline = [[0,18.08],[1,18.08],[1,17.99],[cx-0.91,20.39],[cx-0.91,20.77],
    [cx+0.91,20.77],[cx+0.91,20.39],[w-1,17.99],[w-1,18.08],[w,18.08]]
  const edge = (p,z) => [...p,z]
  for (let i=1; i<outline.length; i++) {
    const a = outline[i-1], b = outline[i]
    if (a[0] !== b[0]) for (const z of [-0.23,0.19]) {
      face([[a[0],13.7,z],[b[0],13.7,z],edge(b,z),edge(a,z)],brick)
    }
    face([edge(a,0.19),edge(b,0.19),edge(b,-0.23),edge(a,-0.23)],stone)
  }
  for (const x of [0,w]) face([[x,13.7,0.19],[x,18.08,0.19],[x,18.08,-0.23],[x,13.7,-0.23]],brick)
  panel(f,0,15.36,w,17.16,0.205,pale)
  for (const sign of [-1,1]) {
    const at = x => cx + x*sign
    face([[cx,17.16,0.205],[at(6.32),17.16,0.205],[cx,20.27,0.205]],pale)
    face([[cx,16.49,0.23],[at(4.42),16.49,0.23],[cx,18.52,0.23]],gray)
    face([[cx,16.55,0.25],[at(3.93),16.55,0.25],[cx,18.34,0.25]],buff)
    for (let i=1; i<26; i++) {
      const x = i * 0.147
      panel(f,at(x)-0.022,16.55,at(x)+0.022,18.34-0.46*x,0.26,pale)
    }
  }
  arc(f,cx,16.58,0,1.32,0.28,stone)
  arc(f,cx,16.58,0.97,1.06,0.3,gray)
  arc(f,cx,16.58,1.05,1.31,0.32,pale)
  panel(f,cx-0.31,16.58,cx+0.31,17.41,0.33,wood)
  panel(f,cx-0.24,16.61,cx+0.24,17.31,0.34,glass,9.375)
  panel(f,cx-0.24,16.95,cx+0.24,17.01,0.36,wood)
  box(cx-0.4,17.39,0.26,cx+0.4,17.48,0.4,pale)
}

function light(f, x) {
  const { box } = f, y = 11.69, r = 0.75
  // Four lights across, with the two heavy rails separating pairs of rows.
  const blue = 0x222e4a, smoke = 0x383644, ink = 0x21212e
  const levels = [7.19,8.08,8.97,9.8,10.62,y]
  const colors = [[ink,ink,ink,blue],[blue,smoke,blue,smoke],[smoke,blue,smoke,blue],
    [blue,smoke,blue,smoke],[smoke,blue,smoke,blue]]
  for (const [i,row] of colors.entries()) {
    for (const [j,color] of row.entries()) {
      const l = x-r+j*r/2
      panel(f,l,levels[i],l+r/2,levels[i+1],-0.14,color,9.375)
    }
  }
  archHead(f,{ x, spring:y, radius:r, segments:16 },({ fan, band, spandrel }) => {
    fan(-0.14,blue,9.375)
    spandrel(13.5,wall)
    band(0,-0.14,0,0.18,dark)
    band(0,0.18,0.23,0.18,pale)
    band(0.23,0.18,0.23,0.135,stone)
    band(0.23,0.135,0.32,0.135,buff)
    band(0.32,0.135,0.32,0,gray)
    band(-0.09,-0.09,0,-0.09,wood)
  })
  for (const l of [x-r-0.22,x+r]) {
    box(l,7.1,-0.14,l+0.22,y,0.18,pale)
    panel(f,l+0.06,7.14,l+0.16,y,0.19,buff)
    box(l-0.06,y-0.24,0,l+0.28,y,0.26,stone)
    box(l-0.07,y-0.05,0.26,l+0.29,y+0.025,0.31,trim)
  }
  // The two inner stiles turn into a small arch inside the head.
  const spring = 11.46
  archHead(f,{ x, spring, radius:0.35, segments:10 },({ band }) => {
    band(0,-0.06,0.05,-0.06,wood)
  })
  for (const sign of [-1,1]) {
    const u = x+sign*0.375
    panel(f,u-0.025,7.19,u+0.025,spring,-0.06,wood)
    traceryBar(f,[x+sign*0.27,spring+0.27],[x+sign*0.58,spring+0.58],0.046,-0.065,wood)
  }
  box(x-0.03,7.19,-0.13,x+0.03,y+0.68,-0.035,0x886451)
  for (const s of [8.08,8.97,9.8,10.62,11.43]) {
    const beam=s===8.97 || s===10.62
    box(x-r,s-0.026,-0.135,x+r,s+(beam ? 0.095 : 0.025),beam ? 0.045 : -0.05,beam ? iron : wood)
  }
  box(x-0.97,7.03,-0.16,x+0.97,7.19,0.28,trim)
}

function diamond({ face }, x, y, z, r, color) {
  face([[x-r,y,z],[x,y+r,z],[x+r,y,z],[x,y-r,z]],color)
}

// Diagonal pale brickwork in square fields, repeated in the frieze.
function diagonal(f, x, y, z) {
  const r = 0.22
  panel(f,x-r,y-r,x+r,y+r,z,0x845346)
  for (const i of [-1,0,1]) {
    const a = r+Math.min(i,0)*r, b = r-Math.max(i,0)*r
    traceryBar(f,[x-a,y-b],[x+b,y+a],0.068,z+0.012,pale)
  }
}

function pier(f, x) {
  const { box } = f
  trimBands(f,x,x,[
    [2.35,2.88,1.23,-0.02,0.51,stone],
    [2.24,2.38,1.34,-0.02,0.61,gray],
    [2.85,3.03,1.11,-0.02,0.47,pale],
  ])
  // Break the striped shaft at the slit, leaving the masonry either side unbroken.
  const foot = 7.9, head = 9.11
  box(x-0.81,3,0,x+0.81,15.33,0.055,buff)
  for (const i of [-1,1]) {
    const l=x+0.65*i
    box(l-0.24,3,0.05,l+0.24,15.34,0.29,buff)
    box(l-0.14,3,0.27,l+0.14,15.34,0.42,stone)
    box(l-0.05,3.1,0.42,l+0.05,14.1,0.47,pale)
    const jamb=x+0.305*i
    panel(f,jamb-0.105,3,jamb+0.105,15.33,0.29,brick,brickFace)
  }
  panel(f,x-0.2,3,x+0.2,foot,0.29,brick,brickFace)
  panel(f,x-0.2,head,x+0.2,15.33,0.29,brick,brickFace)
  rectReveal(f,x-0.2,foot,x+0.2,head,{ from:0.29, to:0.065, color:dark, light:[1,0.75,0.5,0.65] })
  panel(f,x-0.2,foot,x+0.2,head,0.065,iron)
  panel(f,x-0.13,foot+0.08,x+0.13,head-0.08,0.075,glass,9.375)
  for (const [bottom,top] of [[3.45,foot],[head,13.78],[14.45,15.02]]) {
    bars(f,{ x, first:-1, count:3, pitch:0.144 },[[0.061,bottom,top,0.28,0.33,pale]])
  }
  for (const y of [4.71,6.24,7.58,9.36,10.8,12.26,14.76]) diagonal(f,x,y,0.34)
  box(x-0.94,14.07,0.18,x+0.94,14.24,0.56,stone)
  box(x-0.88,15.29,0.16,x+0.88,15.45,0.49,stone)
  panel(f,x-0.65,0,x+0.65,1.73,0.16,wood)
  panel(f,x-0.55,0,x+0.55,1.61,0.17,iron)
  bars(f,{ x, first:-8, count:17, pitch:0.164 },[[0.018,-0.17,1.68,3.53,3.57,gate]])
  for (const y of [0.15,1.45]) box(x-1.39,y,3.52,x+1.39,y+0.053,3.6,gate)
  for (const dx of [-1.37,1.37]) box(x+dx-0.05,-0.15,3.47,x+dx+0.05,1.77,3.62,gray)
}

function door(f, x, r, bays) {
  panel(f,x-r,1.73,x+r,4.5,0.02,wood)
  panel(f,x-r+0.04,1.86,x+r-0.04,4.43,0.03,0x292224)
  bars(f,{ x:x-r, count:bays+1, span:2*r, divisions:bays },[[0.014,1.75,4.5,0.17,0.2,gate]])
  trimBands(f,x-r,x+r,[1.87,3.03,3.21,4.46].map(y => [y,y+0.047,0,0.156,0.21,gate]))
  for (const dx of bays===8 ? [-0.36,0.36] : [0]) {
    for (const y of [2.37,2.6,3.78,4.01]) {
      diamond(f,x+dx,y,0.218,0.14,gate)
      diamond(f,x+dx,y,0.225,0.091,iron)
    }
  }
}

function portal(f, x) {
  const { box } = f
  box(x-2.72,4.49,0,x+2.72,5.98,0.36,gray)
  for (const [cx,r,bars] of [[5.6,0.46,5],[7.38,0.76,8],[9.15,0.46,5]]) {
    door(f,cx,r,bars)
    panel(f,cx-r,4.68,cx+r,5.06,0.38,slate)
    for (let i=-bars; i<=bars; i++) diamond(f,cx+i*0.088,4.87,0.39,0.079,stone)
    box(cx-r-0.03,4.5,0.34,cx+r+0.03,4.63,0.44,stone)
  }
  for (const cx of [4.93,6.34,8.4,9.82]) {
    box(cx-0.205,1.68,0,cx+0.205,5.94,0.51,stone)
    box(cx-0.248,1.68,0,cx+0.248,2.08,0.62,trim)
    box(cx-0.25,2.08,0.29,cx+0.25,2.19,0.58,pale)
    panel(f,cx-0.142,2.25,cx+0.142,4.43,0.53,gray)
    box(cx-0.25,4.46,0.3,cx+0.25,4.61,0.59,gray)
  }
  trimBands(f,x,x,[
    [5.31,5.58,3.48,0,0.59,stone],
    [5.85,6.03,2.88,0,0.67,gray],
    [6.03,6.15,2.98,0,0.8,trim],
  ])
  // Two projecting rolls on the hood, with a recessed pale centre below them.
  archHead(f,{ x, spring:6.15, radius:0.96, segments:16 },({ fan, band }) => {
    fan(0.46,stone)
    band(0,0.46,0.04,0.66,slate)
    band(0.04,0.66,0.13,0.72,stone)
    band(0.13,0.72,0.21,0.66,gray)
    band(0.21,0.66,0.28,0.74,stone)
    band(0.28,0.74,0.36,0.74,pale)
    band(0.36,0.74,0.42,0.68,gray)
    band(0.42,0.68,0.47,0.68,trim)
    band(0.47,0.68,0.47,0.28,gray)
  })
  roundel(f,{ x, y:6.62, segments:24 },({ disc, radial }) => {
    disc(0.33,0.57,trim)
    radial(0.33,0.57,0.36,0.65,gray)
    radial(0.36,0.65,0.43,0.65,stone)
    radial(0.43,0.65,0.46,0.46,slate)
  })
  for (const dx of [-1.25,1.25]) {
    const rosette = { x:x+dx, y:6.32, segments:32 }
    roundel(f,rosette,({ disc }) => disc(0.23,0.71,pale))
    roundel(f,rosette,({ radial }) => radial(0.08,0.72,0.13,0.72,stone))
  }
  box(x-0.18,7.53,0.31,x+0.18,7.78,0.69,trim)
  box(x-0.054,7.77,0.41,x+0.054,8.36,0.59,trim)
  box(x-0.17,8.09,0.38,x+0.17,8.19,0.61,trim)
}

function stairs({ box, face }, x) {
  box(x-3.52,-0.25,0,x+3.52,1.745,1.85,dark)
  for (let i=0; i<10; i++) {
    const y=1.745-0.1745*i, z=1.85+0.224*i
    box(x-3.52,-0.24,z,x+3.52,y,z+0.224,brick)
    box(x-3.52,y-0.048,z+0.06,x+3.52,y+0.013,z+0.24,dark)
  }
  for (const side of [-1,1]) {
    const pier = x+side*3.64, rail = x+side*1.11
    const slope = (cx, r, y, h, material) => {
      const edge = dx => [[cx+dx,y,1.78],[cx+dx,h,4.09],[cx+dx,h+0.084,4.09],[cx+dx,y+0.084,1.78]]
      const a=edge(-r), b=edge(r)
      face(a,material)
      face(b,material)
      face([a[3],b[3],b[2],a[2]],material)
      face([a[0],b[0],b[1],a[1]],material)
    }
    for (let i=0; i<10; i++) {
      const z=1.78+0.231*i
      box(pier-0.19,-0.24,z,pier+0.19,2.5-i*0.165,z+0.231,stone)
    }
    box(pier-0.22,-0.24,0,pier+0.22,2.66,1.83,stone)
    box(pier-0.25,-0.24,3.76,pier+0.25,1.09,4.14,pale)
    slope(pier,0.222,2.57,0.94,pale)
    slope(rail,0.034,2.63,0.97,gate)
    for (const i of [0,5,10]) {
      const z=1.78+i*0.231
      box(rail-0.031,1.59-i*0.17,z-0.035,rail+0.031,2.65-i*0.166,z+0.035,gate)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { length: w, box } = f, cx=w/2
  nave(f,spec.fit)
  pediment(f)
  panel(f,0,-0.6,w,2.4,0,gray)
  panel(f,0,2.4,w,7.19,0,wall,brickFace)
  panel(f,0,13.5,w,13.7,0,wall,brickFace)
  let l=0
  for (const x of spec.fit.arches) {
    panel(f,l,7.19,x-0.75,13.5,0,wall,brickFace)
    light(f,x)
    l=x+0.75
  }
  panel(f,l,7.19,w,13.5,0,wall,brickFace)
  for (const x of [1.69,w-1.69]) pier(f,x)
  for (const y of [14.01,15.22]) box(2.52,y,0.18,w-2.52,y+0.16,0.37,stone)
  panel(f,2.54,14.43,w-2.54,14.92,0.24,pale)
  for (let i=-2; i<=2; i++) diagonal(f,cx+i*1.53,14.69,0.25)
  for (let i=-19; i<=19; i++) {
    const x=cx+i*0.151
    panel(f,x-0.018,6.16,x+0.018,7.04,0.09,buff)
  }
  portal(f,cx)
  stairs(f,cx)
}
