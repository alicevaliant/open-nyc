import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal } from '../../kit/sash.js'

const brick = 0x93574d, red = 0x83473d, shadow = 0x673631, coping = 0xcdad91
const copper = 0x75a098, seam = 0x466563, metal = 0xb9b2a0, iron = 0x423e3b, glass = 0x364957

// Cut through a single wall plane, leaving the masonry between openings intact.
function roundLight(f, x, sill, spring, radius, top) {
  const back = -0.26
  panel(f,x-radius,sill,x+radius,spring,back,glass,9.375)
  for (const side of [x-radius,x+radius]) {
    f.face([[side,sill,0],[side,spring,0],[side,spring,back],[side,sill,back]],shadow)
  }
  f.face([[x-radius,sill,0],[x+radius,sill,0],[x+radius,sill,back],[x-radius,sill,back]],red)
  archHead(f, {x, spring, radius, segments: 6}, arc => {
    arc.spandrel(top, brick)
    arc.band(0,0,0,back,shadow)
    arc.fan(back,glass,9.375)
  })
}

// Facet index measured from the front, then [offset along chord, sill, head].
// The low round head on the far shaft is below the ascending line of slits.
const westLights = {
  '-7': [[-0.1,13.2,15.2],[-0.18,20.5,22.7]],
  '-5': [[0.38,17,19.2]],
  '-3': [[0.38,13.4,15.4]],
  '-2': [[0,13.4,15.4]],
  '-1': [[-0.38,13.4,15.4]],
}
const eastLights = {
  '-6': [[0.4,24,25.8]],
  '-4': [[0.18,9,11.3,true],[0.4,20.5,22.6]],
  '-2': [[-0.14,17,19.1]],
}

function shaftFacet(f, a, b, lights, light) {
  const span = Math.hypot(b[0]-a[0], b[2]-a[2])
  const u = (b[0]-a[0])/span, v = (b[2]-a[2])/span
  const facet = {
    face(points, color, kind) {
      f.face(points.map(([x,y,z]) => [a[0]+(x+span/2)*u-z*v,y,a[2]+(x+span/2)*v+z*u]),color,kind,light)
    },
  }
  let base = a[1]
  for (const [x,y,h,round] of lights) {
    const radius = round ? 0.42 : 0.2
    const l = x-radius, r = x+radius, top = round ? h+0.3 : h
    panel(facet,-span/2,base,span/2,y,0,brick)
    panel(facet,-span/2,y,l,top,0,brick)
    panel(facet,r,y,span/2,top,0,brick)
    if (round) roundLight(facet,x,y,h-radius,radius,top)
    else {
      rectReveal(facet,l,y,r,h,{to:-0.2,color:shadow})
      panel(facet,l,y,r,h,-0.2,glass,9.375)
    }
    base = top
  }
  panel(facet,-span/2,base,span/2,b[1],0,brick)
}

// Revolve the two-stage collar and cap, carrying the thin copper seams up the cone.
function turret(f, x, z, minor = false) {
  const scale = minor ? 0.6 : 1
  const p = (i, r, y) => [x + scale*r*Math.sin(i*Math.PI/12), y*scale, z + scale*r*Math.cos(i*Math.PI/12)]
  const profile = [
    [5.12, -1], [5.12, 2.2, minor ? coping : 0x927368], [5.02, 2.35, coping], [5.02, 26, brick],
    [5.48, 26.98, shadow], [5.48, 27.36, red], [5.36, 27.42, brick], [5.36, 29.88, brick],
    [5.58, 30, iron], [4.28, 31.55, copper], [4.28, 33.65, brick], [4.58, 33.96, shadow],
    [4.58, 35.55, red], [4.67, 35.72, coping], [3.12, 35.78, iron], [0.13, 42.7, copper],
  ]
  for (let i = 0; i < 24; i++) {
    const light = 0.95 + 0.08*Math.sin(i*Math.PI/12)
    const lights = !minor && (x < 0 ? westLights : eastLights)[i-24]
    for (let j = 1; j < profile.length; j++) {
      const [r, y] = profile[j-1], [s, h, color] = profile[j]
      if (lights && h === 26) {
        shaftFacet(f,p(i,r,y),p(i+1,s,h),lights,light)
        continue
      }
      f.face([p(i,r,y), p(i+1,r,y), p(i+1,s,h), p(i,s,h)], color, 0, light)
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
  panel(f,0,-1,w,3,0,brick)
  panel(f,0,7,w,9,0,brick)
  panel(f,0,12,w,13.8,0,brick)
  box(0,12.7,-0.1,w,12.92,0.24,coping)
  for (let i=0; i<12; i++) {
    const x=(i+0.5)*w/12
    box(x-1.05,13.74,-0.44,x+1.05,14.56,0.04,brick)
    box(x-1.1,14.56,-0.48,x+1.1,14.7,0.1,coping)
    for (const dx of [-1.25,1.25]) box(x+dx-0.15,12,-0.1,x+dx+0.15,12.7,0.18,red)
    const left = i*w/12, right = (i+1)*w/12
    if (i % 2 === 0) {
      const l = x-0.66, r = x+0.66
      panel(f,left,3,l,7,0,brick)
      panel(f,r,3,right,7,0,brick)
      rectReveal(f,l,3,r,7,{to:-0.32,color:shadow})
      panel(f,l,3,r,7,-0.32,glass,9.375)
      for (let j=1;j<=4;j++) panel(f,l,3+j*0.78,r,3.09+j*0.78,-0.28,iron)
      panel(f,x-0.045,3,x+0.045,7,-0.26,iron)
      box(x-0.72,2.88,-0.34,x+0.72,3.03,0.17,coping)
    } else panel(f,left,3,right,7,0,brick)
    panel(f,left,9,x-0.44,12,0,brick)
    panel(f,x+0.44,9,right,12,0,brick)
    roundLight(f,x,9,11.07,0.44,12)
    box(x-0.52,8.9,-0.28,x+0.52,9.03,0.19,coping)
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
    if (i===2 || i===30) wing(wall)
    else panel(wall,0,-1,wall.length,13.8,0,brick)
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
