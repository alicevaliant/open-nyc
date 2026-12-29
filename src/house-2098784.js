import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x9e5748, red = 0x8b463e, shadow = 0x673631, coping = 0xcdad91
const copper = 0x75a098, seam = 0x466563, metal = 0xb9b2a0, iron = 0x423e3b, glass = 0x364957

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Revolve the two-stage collar and cap, carrying the thin copper seams up the cone.
function turret(f, x, z, minor = false) {
  const scale = minor ? 0.6 : 1
  const p = (i, r, y) => [x + scale*r*Math.sin(i*Math.PI/12), y*scale, z + scale*r*Math.cos(i*Math.PI/12)]
  const profile = [
    [5.12, -1], [5.12, 2.2, coping], [5.02, 2.35, coping], [5.02, 26, brick],
    [5.48, 26.98, shadow], [5.48, 27.36, red], [5.36, 27.42, brick], [5.36, 29.88, brick],
    [5.58, 30, iron], [4.28, 31.55, copper], [4.28, 33.65, brick], [4.58, 33.96, shadow],
    [4.58, 35.55, red], [4.67, 35.72, coping], [3.12, 35.78, iron], [0.13, 42.7, copper],
  ]
  for (let i = 0; i < 24; i++) {
    for (let j = 1; j < profile.length; j++) {
      const [r, y] = profile[j-1], [s, h, color] = profile[j]
      f.face([p(i,r,y), p(i+1,r,y), p(i+1,s,h), p(i,s,h)], color, 0, 0.95 + 0.08*Math.sin(i*Math.PI/12))
      if (color === copper) f.face([p(i,r+0.05,y), p(i+0.09,r+0.05,y), p(i+0.09,s+0.025,h), p(i,s+0.025,h)], seam)
    }
    f.face([p(i,0.13,42.7), p(i+1,0.13,42.7), p(0,0,43)], iron)
    for (const a of [i, i+0.5]) {
      f.face([p(a,5.1,25.58), p(a+0.26,5.1,25.58), p(a+0.26,5.58,27.02), p(a,5.58,27.02)], red)
      f.face([p(a,5.1,25.58), p(a,5.58,27.02), p(a,5.04,27.02)], shadow)
    }
    if (i % 3 === 0) {
      f.face([p(i,4.32,32.2), p(i+0.4,4.32,32.2), p(i+0.4,4.32,33), p(i,4.32,33)], shadow)
    }
  }
  if (minor) return
  // Slit lights rise in steps on the two shafts; only the nearer has the visible triplet.
  const lights = x < 0 ? [[-6.4,13], [-1.87,15], [-1.28,15], [-0.69,15], [-4,17], [-6.7,20.5]]
    : [[-1,15], [-2.8,18.3], [-5,21.6]]
  for (const [a,y] of lights) {
    const h = y === 15 ? 2 : 2.32
    f.face([p(a-0.22,5.09,y), p(a+0.22,5.09,y), p(a+0.22,5.09,y+h), p(a-0.22,5.09,y+h)], shadow)
    f.face([p(a-0.135,5.12,y+0.1), p(a+0.135,5.12,y+0.1), p(a+0.135,5.12,y+h-0.1), p(a-0.135,5.12,y+h-0.1)], glass, 9.375)
  }
}

function hall(f) {
  // Depth into the lot and height above the gate pavement. The breaks at 27 and 92 m
  // are steps in the laser section, not facets of the barrel.
  const section = [[14.5,13.72],[14.7,18],[16,20.92],[18,23.46],[20,25],[23,26.5],[27,28.1],
    [27,30.85],[59.7,39.13],[92.2,30.9],[92.2,28.2],[96,26.66],[100,24.63],[102,22.9],[103.6,20],[103.65,13.72]]
  for (let i=1; i<section.length; i++) {
    const [d,y] = section[i-1], [e,h] = section[i]
    const strip = (x,r,lift,color) => f.face([[x,y+lift,-d+lift],[r,y+lift,-d+lift],[r,h+lift,-e+lift],[x,h+lift,-e+lift]],color)
    strip(-82.8,87.1,0,d===e ? iron : metal)
    for (const x of [-82.8,87.1]) {
      if (e>d) f.face([[x,13.68,-d],[x,y,-d],[x,h,-e],[x,13.68,-e]],brick)
    }
    if (i<=6) for (let x=-82; x<87; x+=5.6) strip(x,x+0.13,0.08,iron)
  }
  for (let x=-82; x<83; x+=5.6) {
    for (let j=0; j<6; j++) {
      const a=x+0.8*j
      panel(f,a,28.33,a+0.67,30.47,-26.93,0x688597,9.375)
    }
    panel(f,x,29.42,x+4.8,29.51,-26.88,iron)
    f.box(x,30.78,-27.12,x+0.08,31.65,-26.9,iron)
  }
  f.box(-82.8,30.68,-27.08,87.1,30.91,-26.78,iron)
}

function wing(f) {
  const {length:w, box} = f
  box(0,12.7,-0.1,w,12.92,0.24,coping)
  for (let i=0; i<12; i++) {
    const x=(i+0.5)*w/12
    box(x-1.05,13.74,-0.44,x+1.05,14.56,0.04,brick)
    box(x-1.1,14.56,-0.48,x+1.1,14.7,0.1,coping)
    for (const dx of [-1.25,1.25]) box(x+dx-0.15,12,-0.1,x+dx+0.15,12.7,0.18,red)
    if (i % 2 === 0) {
      panel(f,x-0.66,3,x+0.66,7,0.04,shadow)
      panel(f,x-0.53,3.12,x+0.53,6.88,0.07,glass,9.375)
      for (let j=1;j<=4;j++) panel(f,x-0.54,3+j*0.78,x+0.54,3.07+j*0.78,0.1,iron)
      panel(f,x-0.045,3,x+0.045,7,0.11,iron)
      box(x-0.72,2.88,-0.08,x+0.72,3,0.17,coping)
    }
    panel(f,x-0.44,9,x+0.44,11.07,0.06,glass,9.375)
    const p = (j,r,z) => [x+r*Math.cos(j*Math.PI/6),11.07+r*Math.sin(j*Math.PI/6),z]
    for (let j=0;j<6;j++) {
      f.face([p(j,0.44,0.06),p(j+1,0.44,0.06),p(0,0,0.06)],glass,9.375)
      f.face([p(j,0.44,0.12),p(j+1,0.44,0.12),p(j+1,0.73,0.12),p(j,0.73,0.12)],red)
    }
    box(x-0.52,8.9,-0.1,x+0.52,9.04,0.19,coping)
  }
}

export function draw(m, spec) {
  const r=spec.ring, [a,b]=r, f=rowFrame(m,a,b,-0.68)
  // The round shafts replace the coarse octagonal lobes at the entry. Close
  // the ground shell across their chords instead of drawing a second skin.
  const shell = [a,b,...r.slice(9,39)]
  const ids=shell.map(([x,z])=>m.vertex(x*TILE/4096,13.12,z*TILE/4096,0x71665e,1,0))
  for (const i of earcut(shell.flat())) m.indices.push(ids[i])
  for (let i=0;i<shell.length;i++) {
    const wall=rowFrame(m,shell[i],shell[(i+1)%shell.length],-0.68)
    panel(wall,0,-1,wall.length,13.8,0,brick)
    if (i===2 || i===30) wing(wall)
  }
  hall(f)
  f.box(-3,13.78,-11.5,17,17.95,0.1,brick)
  f.box(-3,16.58,-0.14,17,16.84,0.37,coping)
  for (let x=-3;x<16;x+=3) f.box(x,17.92,-0.4,x+1.65,18.64,0.16,brick)
  for (const x of [-48,52]) f.box(x,13.76,-14,x+10,17.5,-3,brick)
  for (const x of [-2.2,16.55]) turret(f,x,4.4)
  turret(f,-54.6,-8.6,true)
  turret(f,68.7,-8.5,true)
}
