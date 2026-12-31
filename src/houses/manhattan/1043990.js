import { rowFrame, brickFace } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { ironScroll } from '../../kit/scrolls.js'

const brick = 0x936450, stone = 0xc9ab85, cap = 0xe3d3b5, iron = 0x302c30

// A narrow grille with a solid foot and paired curls along the middle rail.
// In the photograph the right leaf turns into the vestibule.
function gate(f, hinge, open) {
  const leaf = {
    face(points, color) {
      f.face(points.map(([x, y, z]) => open
        ? [hinge - .45*x + .89*z, y, .07 - .89*x - .45*z]
        : [hinge + x, y, .07 + z]), color)
    },
  }
  panel(leaf, 0, .06, 1, .35, 0, iron)
  for (const y of [.52, 1.48, 2.47]) panel(leaf, 0, y, 1, y+.04, .01, iron)
  for (let j=0; j<=5; j++) {
    const x = j/5, width = j===0 || j===5 ? .08 : .052
    traceryBar(leaf, [x,.06], [x,2.52], width, .02, iron, {back:-.024, shade:iron})
    if (!j || j===5) continue
    for (const s of [-1,1]) {
      const curl = ironScroll({radius:.088, segments:8, start:-s*Math.PI/2, sweep:s*1.65*Math.PI, taper:.78},
        (u,v,r) => [x+.082+u*r, 1.5+s*.088+v*r])
      for (let i=1; i<curl.length; i++) traceryBar(leaf, curl[i-1], curl[i], .024, .03, iron)
    }
  }
}

function vestibule(f, c) {
  const {box, face} = f, l = c-1.04, r = c+1.04, back = -1.3
  // Cut the front plane only. Line both jambs and the curved soffit.
  panel(f, 0, -1, l, 28, 0, brick, 1)
  panel(f, r, -1, f.length, 28, 0, brick, 1)
  panel(f, l, -1, r, 0, 0, brick, 1)
  panel(f, l, 2.99, r, 28, 0, brick, 1)
  archHead(f, {x:c, spring:2.52, radius:1.04, rise:.19, segments:12}, arch => {
    arch.spandrel(2.99, brick)
    arch.band(0, back, 0, .23, 0x604536)
    arch.band(0, .23, .1, .23, iron)
    arch.band(.1, .23, .23, .29, stone)
    arch.band(.23, .29, .23, 0, 0x886049)
  })
  for (const s of [-1,1]) {
    const x = c+s*1.04
    box(c+s*1.18-.14, 0, 0, c+s*1.18+.14, 2.52, .23, stone)
    face([[x,0,0],[x,0,back],[x,2.52,back],[x,2.52,0]], 0xdfad90)
  }
  box(l, 0, back, r, .06, .23, 0x745649)
  panel(f, l, 0, r, 2.72, back, 0xffcdad, 9.25)
  panel(f, l, .06, r, .88, back+.02, 0xcf9678)
  box(l, .88, back, r, .94, back+.05, 0xf3cdb2)
  gate(f, l+.04, false)
  gate(f, r-.04, true)
}

function planter(f, x) {
  turned(f, x, .78, {segments:10, color:0xb6a585,
    profile:[[0,.29],[.11,.29],[.14,.32],[.54,.38],[.56,.43],[.66,.43],[.66,.34]]})
  turned(f, x, .78, {segments:9, color:0x435536,
    profile:[[.64,.35],[.75,.44],[.92,.32],[1.32,.29],[1.91,.15],[2.16,.02]]})
}

export function draw(batch, { ring }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { face, box, length: w } = f
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = w / (dx * dx + dz * dz)
  const plan = ring.map(([x,z]) => [scale*((x-a[0])*dx+(z-a[1])*dz), scale*((z-a[1])*dx-(x-a[0])*dz)])
  const roof = roofCap(f, plan, 28, 0x827977)
  vestibule(f, w/2)
  for (let i = 1; i < roof.length; i++) {
    const p = roof[i], q = roof[(i+1)%roof.length]
    face([[p[0],-1,p[2]],[q[0],-1,q[2]],q,p], brick, 1)
  }
  box(3,28,-9,27,31.55,-2,brick)
  box(9,28,-23,22,31.55,-9,brick)
  box(7,28,-23,9,31.55,-17,brick)
  box(22,28,-23,25,31.55,-17,brick)
  box(12,31.55,-16,18,34.7,-12,0x837370)
  const c = w/2
  function sash(x,y,r,cols,z=0) {
    panel(f,x-r-.08,y-.06,x+r+.08,y+1.83,z+.04,iron)
    dividedLight(f,x-r,y,x+r,y+1.77,z+.06,0x42535a,{trim:iron,bars:[
      {columns:cols,z:z+.09,half:.042},{rows:2,z:z+.10,half:.035}]})
    box(x-r-.14,y-.11,z,x+r+.14,y,z+.17,stone)
  }
  for (let i=-4;i<=4;i++) {
    const x=c+i*3.3
    for(let j=0;j<9;j++) {
      if (!i && j<2) continue
      sash(x,.89+j*3.05,1,2)
      if (!j) {
        for (let k=-6;k<=6;k++) panel(f,x+.15*k-.018,.9,x+.15*k+.018,2.66,.16,iron)
        for (const y of [1,2.38]) panel(f,x-1,y,x+1,y+.05,.18,iron)
        box(x-.19,2.63,.12,x+.19,3.01,.19,stone)
      }
    }
    if(Math.abs(i)<=3) sash(x,28.42,1,2,-2)
  }
  for(const y of [2.86,6.63,27.8]) box(0,y,0,w,y+.13,.14,stone)
  // Projecting piers frame the tall paired lights and their pale tympana.
  for (const s of [-1,1]) {
    const x=c+1.82*s
    planter(f, x)
    for(let j=0;j<14;j++) box(x-.51,j*.57,0,x+.51,j*.57+.55,.22,j%3===0?0xb79975:stone)
    // Quoins flank the exposed strip of brick below each pale tablet.
    panel(f,x-.34,.27,x+.34,6.89,.23,0x9e735a,brickFace)
    for (let j=0;j<12;j++) {
      const edge = x + (j%2 ? .29 : -.29)
      traceryBar(f, [edge,j*.57], [edge,j*.57+.55], .18, .26, stone, {back:.21, shade:0xb79975})
    }
    panel(f,x-.21,6.89,x+.21,7.56,.25,cap)
    archHead(f, {x, spring:7.56, radius:.21, segments:8}, arch => {
      arch.fan(.25,cap)
      arch.band(0,.25,.05,.3,stone)
    })
    for(const side of [-1,1]) {
      const edge = x+.54*side
      box(x+side*.235-.025,6.89,.22,x+side*.235+.025,7.56,.3,stone)
      face([[x,7.96,.22],[edge,7.96,.22],[x,8.26,.22]],stone)
      face([[edge,7.95,.22],[x,8.25,.22],[x,8.25,.31],[edge,7.95,.31]],stone)
      rakeBands(f,[edge,7.95],[x,8.25],[[0,.14,.31,cap]],{back:0})
    }
    box(x-.18,2.71,.22,x+.18,3.39,.48,iron)
    for(let k=-1;k<=1;k++) panel(f,x+k*.1-.04,2.79,x+k*.1+.04,3.31,.50,0xffdfa9,9.25)
    const h=c+s*.63
    sash(h,3.85,.48,1,.12)
    for(let j=0;j<12;j++) {
      const p=(i,r,z)=>[h+r*Math.cos(i*Math.PI/12),5.71+r*Math.sin(i*Math.PI/12),z]
      face([[h,5.71,.21],p(j,.52,.21),p(j+1,.52,.21)],cap)
      face([p(j,.52,.24),p(j,.65,.24),p(j+1,.65,.24),p(j+1,.52,.24)],j%2?stone:brick)
    }
    box(h-.08,5.8,.22,h+.08,6.04,.26,stone)
  }
  box(c-.09,3.7,0,c+.09,5.83,.29,cap)
  for (const y of [3.64,6.57]) box(c-1.36,y,0,c+1.36,y+.14,.34,cap)
  for(let j=-8;j<=8;j++) box(c+j*.15-.017,6.7,.28,c+j*.15+.017,7.34,.33,iron)
  box(c-1.32,7.32,.27,c+1.32,7.39,.36,iron)
  for(const s of [-1,1]) {
    const x=c+s*1.29
    box(x-.035,0,2.93,x+.035,2.91,3,0x967844)
  }
  for (const x of [c-1.44,c+1.44]) box(x-.016,2.68,0,x+.016,2.94,3,iron)
  for(let j=0;j<16;j++) {
    const p=(i,z)=>[c+1.44*Math.cos(i*Math.PI/16),2.91+.5*Math.sin(i*Math.PI/16),z]
    face([p(j,0),p(j+1,0),p(j+1,3),p(j,3)],iron)
    face([[p(j,3)[0],2.68,3],[p(j+1,3)[0],2.68,3],p(j+1,3),p(j,3)],iron)
  }
}
