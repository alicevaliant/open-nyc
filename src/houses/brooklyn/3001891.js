import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lancetHalf } from '../../kit/lancet.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'

// Zion, Henry Street. +z faces the street. The exposed tower returns run along −z.
const brick = 0xbb6043, red = 0x9b4936, light = 0xd17a55, shadow = 0x60382f
const slate = 0x605c5c, stone = 0x958576, cap = 0xcbbba1, iron = 0x352e2d
const copper = 0xa4c2af, oak = 0x573927, dark = 0x302628

function turn({ face, box }, x) {
  return {
    face: (p, ...args) => face(p.map(([u, y, z]) => [x + z, y, -u]), ...args),
    box: (l, b, z, r, t, out, ...args) => box(x + z, b, -r, x + out, t, -l, ...args),
  }
}

// The inner order of the middle portal steps back inside the cut. Use the
// same section at the jamb and around the arch so the two meet at spring.
function innerOrder(band, z) {
  band(0, 0, 0, -0.115, shadow)
  band(0, -0.115, -0.11, -0.115, stone)
  band(-0.11, -0.115, -0.18, -0.19, cap)
  band(-0.18, -0.19, -0.18, z, shadow)
}

function centerLight(f, x, b, z, r) {
  // The two long pale bars stop at a transom, short of the round light.
  const spring = 10.72
  for (const h of [8.04, 9.04, 10.04]) panel(f,x-r,h,x+r,h+0.045,z+0.055,stone)
  for (const dx of [-0.72,0.72]) f.box(x+dx-0.048,b,z,x+dx+0.048,spring,z+0.124,cap)
  f.box(x-r,spring-0.08,z,x+r,spring,z+0.136,cap)
  for (const dx of [-0.71,0.71]) for (const side of [-1,1]) {
    lancetHalf(f, { x:x+dx, spring, side, radius:0.635, rise:0.88, segments:5, bow:0.4 }, ({ band }) => {
      band(0,z,0,z+0.092,iron)
      band(0,z+0.092,0.075,z+0.092,stone)
      band(0.075,z+0.092,0.075,z,iron)
    })
  }
  roundel(f, { x, y:11.95, segments:16 }, ({ band }) => {
    band(0.51,z,0.51,z+0.14,iron)
    band(0.51,z+0.14,0.6,z+0.14,stone)
    band(0.6,z+0.14,0.6,z,iron)
  })
}

function lancet(f, x, b, t, w, style) {
  const { face, box } = f, r = w / 2
  const center = style === 'center', alley = style === 'alley'
  const door = center || alley || style === 'door', vent = style === 'vent', rose = style === 'tracery'
  const z = door ? -0.47 : -0.205, shoulder = t - r * (rose ? 1.27 : 1.43)
  const fill = vent ? dark : door ? 0x293039 : 0x526568, kind = vent ? 0 : 9.375
  panel(f, x-r, b, x+r, shoulder, z, fill, kind)
  face([[x-r,b,0], [x+r,b,0], [x+r,b,z], [x-r,b,z]], stone)
  for (const sign of [-1,1]) {
    const a = x + sign*r
    function jamb(offset, back, next, depth, color) {
      const l = a + sign*offset, r = a + sign*next
      face([[l,b,back],[r,b,depth],[r,shoulder,depth],[l,shoulder,back]],color)
    }
    if (center) innerOrder(jamb,z)
    else jamb(0,0,0,z,sign < 0 ? light : shadow)
    const molding = center ? 0.355 : door ? 0.29 : 0.153
    lancetHalf(f, { x, spring: shoulder, side: sign, radius: r, rise: t-shoulder, segments: 8, bow: 0.35 },
      ({ band, spandrel, fan }, i) => {
        if (center) innerOrder(band,z)
        else band(0,0,0,z,shadow)
        spandrel(t,0,brick,true)
        fan(z,fill,kind,true)
        if (door && !alley) {
          band(0,0,0,0.112,shadow)
          band(0,0.112,molding-0.075,0.112,i%2 ? 0xa79885 : stone)
          band(molding-0.075,0.112,molding,0.052,cap)
          band(molding,0.052,molding,0,shadow)
        } else {
          band(0,0.073,molding,0.073,alley ? light : i%2 ? light : red)
          band(0,0,0,0.073,shadow)
          band(molding,0.073,molding,0,red)
        }
      })
    if (!door) {
      const edge = a + sign*0.065
      box(edge-0.065,b,-0.02,edge+0.065,shoulder,0.073,sign < 0 ? light : red)
      panel(f,a-sign*0.051,b,a,shoulder,z+0.075,iron)
    }
    if (door) {
      const edge = a+sign*0.14
      box(edge-0.14,b-0.05,-0.02,edge+0.14,shoulder,0.094,light)
      if (!alley) {
        box(edge-0.185,shoulder-0.16,-0.04,edge+0.185,shoulder,0.18,stone)
        box(edge-0.075,b,0.094,edge+0.075,shoulder-0.16,0.153,brick)
      }
      const leaf = x + sign*r/2
      panel(f,leaf-r/2,b,leaf+r/2,shoulder,z+0.02,oak)
      for (const y of [b+0.14, b+1.07]) {
        const head = y < b+1 ? b+0.96 : shoulder-0.14
        panel(f,leaf-r*0.39,y,leaf+r*0.39,head,z+0.045,dark)
        panel(f,leaf-r*0.34,y+0.06,leaf+r*0.34,head-0.06,z+0.059,0x694431)
      }
      box(x+sign*0.11-0.025,b+0.95,z,x+sign*0.11+0.025,b+1.31,z+0.14,0xcca769)
    }
  }
  if (door) {
    box(x-r,shoulder-0.12,z,x+r,shoulder,z+0.17,iron)
    for (const sign of [-1,1]) face([[x,shoulder,z+0.04], [x+sign*0.07,shoulder,z+0.04],
      [x+sign*r*0.7,shoulder+r*0.72,z+0.04], [x+sign*r*0.64,shoulder+r*0.72,z+0.04]], iron)
    return
  }
  box(x-r-0.084,b-0.127,-0.04,x+r+0.084,b,0.14,stone)
  if (vent) {
    for (let y = b+0.055; y < shoulder; y += 0.208) {
      face([[x-r,y,-0.04], [x+r,y,-0.04], [x+r,y+0.136,z], [x-r,y+0.136,z]], slate)
    }
  } else if (rose) {
    centerLight(f,x,b,z,r)
  } else {
    for (let y = b+0.96; y < shoulder; y += 0.96) panel(f,x-r,y,x+r,y+0.045,z+0.055,iron)
  }
}

// Each solid field stops at the actual cut; reveals and tympana close it.
function field(f,l,r,b,t,openings) {
  let left = l
  for (const [x,y,h,w,style] of openings) {
    const a=x-w/2, d=x+w/2
    panel(f,left,b,a,t,0,brick)
    panel(f,a,b,d,y,0,brick)
    panel(f,a,h,d,t,0,brick)
    lancet(f,x,y,h,w,style)
    left=d
  }
  panel(f,left,b,r,t,0,brick)
}

function gable(f,l,r,y,x,h,z=0) {
  const {face}=f
  face([[l,y,z], [r,y,z], [x,h,z]], brick)
  for (const a of [l,r]) {
    for (const [b,t,out,c] of [[-0.37,-0.22,0.075,red],[-0.18,0,0.13,shadow],[0,0.13,0.19,cap]]) {
      const band = d => [[a,y+b,d],[x,h+b,d],[x,h+t,d],[a,y+t,d]]
      const front = band(z+out), back = band(z-0.3)
      face(front,c)
      face([front[2],front[3],back[3],back[2]],c,0,1.06)
      face([front[0],front[1],back[1],back[0]],c,0,0.65)
    }
  }
}

function spire({face},x,z,b,r,h,tip) {
  const p = (i,y,s) => [x+s*Math.cos((i+0.5)*Math.PI/4), y, z+s*Math.sin((i+0.5)*Math.PI/4)]
  for (let i=0;i<8;i++) {
    const c=[0x75978b,0x9ebcad,copper,0x86a596][i%4]
    face([p(i,b,r),p(i+1,b,r),p(i+1,h,r*0.31),p(i,h,r*0.31)],c,5)
    face([p(i,h,r*0.31),p(i+1,h,r*0.31),[x,tip,z]],c,5)
  }
}

function nave({face,length:w}, {ridge,slopes}) {
  const [x,h]=ridge, a=1.549, b=20.726
  const y=h-(x-a)*slopes[0], t=h-(w-x)*slopes[1]
  const peak=[x,h,-25.88], edge=[x,h,-0.3]
  const l=[a,y,-25.688], r=[b,t,-26.063]
  face([[a,y,-0.3],l,peak,edge],slate,5)
  face([edge,peak,r,[w,t,-0.3]],slate,5,0.87)
  face([l,peak,r],red)
  face([l,r,[b,-0.5,r[2]],[a,-0.5,l[2]]],red)
  face([l,[a,y,-4.92],[a,-0.5,-4.92],[a,-0.5,l[2]]],red)
  face([r,[w,t,-3.08],[w,-0.5,-3.08],[b,-0.5,r[2]]],red)
  // Raised front gable is steeper than the roof behind it.
  face([[5,12.99,-0.3],[11.65,16.6,-0.3],[17.4,12.99,-0.3]], red)
}

function belfry(f) {
  const {box,face}=f, side=turn(f,5.02)
  field(f,0,5.02,12.99,16.7,[[2.05,13.1,14.62,0.36],[3.02,13.1,14.62,0.36]])
  field(f,0,5.02,16.7,21.36,[[1.94,16.89,20.26,0.69,'vent'],[3.2,16.89,20.26,0.69,'vent']])
  field(side,0,4.92,12.99,21.36,[[1.81,16.89,20.26,0.7,'vent'],[3.09,16.89,20.26,0.7,'vent']])
  face([[0,-0.5,0],[0,21.36,0],[0.118,21.36,-4.87],[0.118,-0.5,-4.87]], red)
  panel(f,0.118,-0.5,5.02,21.36,-4.92,red)
  face([[0,20.74,0],[5.02,20.74,0],[5.02,20.74,-4.92],[0.118,20.74,-4.87]],slate,5)
  for (const wall of [f,side]) {
    const w=wall===f ? 5.02 : 4.92
    gable(wall,0,w,21.36,w/2,22.16)
    for (const [y,col] of [[15.65,red],[16.56,shadow],[16.75,cap]]) wall.box(0,y,0,w,y+0.13,0.17,col)
  }
  for (const x of [0.31,4.71]) for (const z of [-0.24,-4.67]) {
    box(x-0.32,16.1,z-0.32,x+0.32,21.46,z+0.32,light)
    box(x-0.36,21.38,z-0.36,x+0.36,21.57,z+0.36,cap)
    spire(f,x,z,21.57,0.6,22.27,22.9)
  }
}

function steps({box,face},l,r,z,run,h,n) {
  for (let i=0;i<n;i++) {
    const a=z+i*run/n, b=a+run/n, y=h*(1-i/n)
    box(l,-0.42,a,r,y,b,stone)
    box(l,y-0.045,a,r,y+0.01,b+0.023,cap)
  }
  for (const x of [l+0.065,r-0.065]) {
    for (let i=0;i<=n;i++) {
      const y=h*(1-i/n), a=z+i*run/n
      box(x-0.029,y-0.09,a-0.029,x+0.029,y+0.98,a+0.029,iron)
    }
    for (const y of [0.4,0.95]) {
      const p = (dx,t) => [[x+dx,y+h+t,z],[x+dx,y+t,z+run]]
      const [a,b]=p(-0.04,0), [c,d]=p(0.04,0), [e,g]=p(-0.04,0.07), [j,k]=p(0.04,0.07)
      face([a,b,g,e],iron); face([c,d,k,j],iron); face([e,g,k,j],iron)
    }
  }
}

function spireTower(f) {
  const {box,length:w}=f, side=turn(f,w)
  panel(f,17.4,12.99,w,15.15,0,brick)
  field(side,0,3.08,-0.5,6.79,[[1.55,1.51,5.59,1.74,'alley']])
  field(side,0,3.08,6.79,15.15,[[1.55,7.4,11.43,0.9]])
  side.box(0,6.56,0,3.08,6.79,0.2,cap)
  panel(f,17.4,11.91,w,15.15,-3.08,red)
  panel(turn(f,17.4),0,11.91,3.08,15.15,0,red)
  box(17.4,15,-3.08,w,15.18,0,slate)
  gable(f,17.4,w,15.15,19.09,16.9)
  gable(side,0,3.08,15.15,1.54,16.9)
  spire(f,19.09,-1.5,15.18,1.51,18.9,21.6)
  // The return stair climbs along the alley, not across the narrow gap.
  box(w,-0.5,-2.85,w+1.68,1.51,-0.51,stone)
  steps(f,w,w+1.68,-0.51,2.23,1.51,9)
}

export function draw(m,spec) {
  const f=rowFrame(m,spec.ring[0],spec.ring[1],-0.68)
  const {box,length:w}=f
  nave(f,spec.fit)
  field(f,0,w,-0.5,6.79,[[1.62,2.61,5.2,0.7],[3.05,2.61,5.2,0.7],
    ...spec.fit.entries.map((x,i)=>[x,1.04,i===1 ? 5.8 : 5.65,i===1 ? 1.88 : 1.69,i===1 ? 'center' : 'door']),
    [19.18,3,5.58,0.79]])
  field(f,0,w,6.79,12.99,[[2.48,7,11.44,1.33],[8.36,6.87,11.47,0.86],
    [11.78,6.87,12.84,2.94,'tracery'],[15.25,6.87,11.47,0.86],[19.18,7.53,11.38,0.95]])
  gable(f,5.02,17.4,12.99,11.65,16.6)
  belfry(f)
  spireTower(f)
  for (const [l,r] of [[0,7],[16.5,w]]) box(l,-0.47,-0.01,r,1.17,0.09,stone)
  for (const x of [0.2,4.82,17.56,w-0.16]) {
    box(x-0.23,1.15,-0.03,x+0.23,12.9,0.152,light)
    box(x-0.27,12.9,-0.03,x+0.27,13.04,0.23,cap)
  }
  trimBands(f, 0, w, [[6.53,6.67,0.06,-0.015,0.222,shadow], [6.67,6.79,0.08,-0.015,0.263,cap]])
  for (const x of [10.1,13.38]) {
    box(x-0.055,5,0,x+0.055,5.15,0.63,iron)
    box(x-0.22,5.08,0.31,x+0.22,5.16,0.75,iron)
    box(x-0.175,5.16,0.355,x+0.175,5.63,0.705,0xf7eac2)
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]]
    const rim = ([a,b]) => [x+0.23*a,5.63,0.53+0.23*b]
    for (const [i,[dx,dz]] of corners.entries()) {
      const u=x+dx*0.175, v=0.53+dz*0.175
      box(u-0.024,5.16,v-0.024,u+0.024,5.63,v+0.024,iron)
      f.face([rim(corners[i]),rim(corners[(i+1)%4]),[x,5.88,0.53]],copper)
    }
    box(x-0.22,5.59,0.31,x+0.22,5.63,0.75,iron)
    box(x-0.03,5.84,0.5,x+0.03,5.98,0.56,iron)
  }
  for (const [l,r] of [[0.2,6.97],[16.51,w-0.09]]) {
    for (let x=l;x<r;x+=0.225) box(x,-0.18,1.68,x+0.034,1.12,1.718,iron)
    for (const y of [0.19,0.96]) box(l,y,1.67,r,y+0.052,1.73,iron)
  }
  box(7,-0.44,0,16.5,1.04,0.51,stone)
  for (const x of spec.fit.entries) steps(f,x-1.27,x+1.27,0.51,1.54,1.04,6)
}
