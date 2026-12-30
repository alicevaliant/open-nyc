import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

// The straight centre of the Nostrand wall sets x=0..9.15; +z is toward the avenue.
const brick = 0xa85e44, band = 0xd19670, ashlar = 0xe0b08a, dark = 0x844535
const cornice = 0x746963, slate = 0x494650, iron = 0x493f39, reveal = 0x47332d
const sash = 0xb9afa4, pane = 0x526777, plinth = 0xb57e60

function panel(face, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arch(face, x, spring, radius, z, width) {
  const p = (i, r, d) => [x + Math.cos(i * Math.PI / 14) * r, spring + Math.sin(i * Math.PI / 14) * r, z + d]
  for (let i = 0; i < 14; i++) {
    face([[x, spring, z], p(i, radius, 0), p(i+1, radius, 0)], pane, 9.375)
    face([p(i, radius-.095, .041), p(i+1, radius-.095, .041), p(i+1, radius, .042), p(i, radius, .042)], reveal)
    if (radius > 1) {
      face([p(i, radius+.04, .166), p(i+1, radius+.04, .166), p(i+1, radius+.16, .166), p(i, radius+.16, .166)], plinth)
      face([p(i, radius+width-.05, .16), p(i+1, radius+width-.05, .16), p(i+1, radius+width, .16), p(i, radius+width, .16)], ashlar)
      if (i%2) face([[x,spring,z+.024],p(i,radius-.09,.024),p(i+.16,radius-.09,.024)],iron)
    }
    face([p(i, radius, 0), p(i+1, radius, 0), p(i+1, radius, .13), p(i, radius, .13)], reveal)
    face([p(i, radius, .13), p(i+1, radius, .13), p(i+1, radius+width, .14), p(i, radius+width, .14)], i%2 ? band : brick)
    face([p(i, radius+width, .14), p(i+1, radius+width, .14), p(i+1, radius+width, -.08), p(i, radius+width, -.08)], dark)
  }
}

function light(face, x, y, top, w, z, round = false, frame = reveal) {
  const l = x-w/2, r = x+w/2, mid = (y+top)/2
  panel(face, l-.09, y-.07, r+.09, top+.065, z, frame)
  panel(face, l, y, r, top, z+.018, y < 3 ? 0x303644 : pane, 9.375)
  panel(face, l, mid-.035, r, mid+.035, z+.031, frame)
  panel(face, l-.13, y-.11, r+.13, y-.04, z+.05, plinth)
  if (round) arch(face, x, top, w/2, z+.021, .29)
  else if (frame === reveal) {
    for (let j = -2; j <= 2; j++) {
      const p = (k,h) => [x+(k-.5)*(w+.19+h*.44)/5, top+.075+h*.42, z+.04]
      face([p(j,0), p(j+1,0), p(j+1,1), p(j,1)], j%2 ? brick : band)
    }
  }
}

function turret({face}, x, z, r, rear = false) {
  const n = rear ? 16 : 24
  const point = (i,h,radius) => [x+radius*Math.sin(2*Math.PI*i/n), h, z+radius*Math.cos(2*Math.PI*i/n)]
  function course(y, h, lo, hi, color) {
    for (let j = 0; j < n; j++)
      face([point(j,y,lo), point(j+1,y,lo), point(j+1,h,hi), point(j,h,hi)], color)
  }
  course(-1,1.95,r,r,plinth)
  course(1.95,17.73,r,r,brick)
  if (!rear) {
    for (let y = 2; y < 17.3; y += .64) {
      // Only the exposed arc has the contrasting sandstone stripes.
      for (let i = -7; i < 8; i++)
        face([point(i,y,r+.016), point(i+1,y,r+.016), point(i+1,y+.31,r+.016), point(i,y+.31,r+.016)], band)
    }
    for (const i of [-5,-2,1,4]) {
      const a = (i+.5)*Math.PI/12
      const tangent = (pts,...args) => face(pts.map(([u,h,d]) => [x+u*Math.cos(a)+(r+d)*Math.sin(a),h,z-u*Math.sin(a)+(r+d)*Math.cos(a)]),...args)
      light(tangent,0,2.19,4.05,.96,.035)
      light(tangent,0,5.8,7.65,.96,.035)
      light(tangent,0,9.09,10.81,.96,.035)
      light(tangent,0,12.18,13.47,.96,.035,true)
      light(tangent,0,15.4,16.55,.94,.035)
    }
  }
  for (const [h,t,d,c] of [[1.92,.16,.1,ashlar],[5.18,.18,.16,dark],[5.36,.14,.18,band],[14.85,.19,.1,dark],[17.36,.37,.18,cornice],[17.73,.42,.35,reveal],[18.15,.18,.48,cornice]]) {
    if (rear && h < 17) continue
    course(h,h+.04,r,r+d,c)
    course(h+.04,h+t,r+d,r+d,c)
    course(h+t,h+t+.02,r+d,r,c)
  }
  const apex = rear ? 22.65 : 23.9
  for (let i=0; i<n; i++) {
    face([point(i,18.33,r+.22),point(i+1,18.33,r+.22),[x,apex,z]], slate)
    face([point(i,17.74,r+.36),point(i+.52,17.74,r+.36),point(i+.52,18.13,r+.41),point(i,18.13,r+.41)],band)
  }
}

function body(f) {
  const {face,box} = f
  // Keep the open slot in the west wall. The two roof strips turn behind the south turret.
  const plan = [[-9.09,-18.75],[-9.02,-2.52],[-3.42,-2.52],[-3.42,-4.12],[13.4,-4.12],
    [13.4,-2.8],[16.96,-2.8],[16.9,-15.6],[16.96,-18.51],[.51,-18.69],[.38,-8.64],[-1.03,-8.39],[-1.34,-18.51]]
  const roof = plan.map(([x,z])=>[x,18.39,z]), ids = earcut(plan.flat())
  for (let i=0; i<ids.length; i+=3) face(ids.slice(i,i+3).map(j=>roof[j]),cornice)
  roof.forEach((p,i)=>{
    const q = roof[(i+1)%roof.length]
    face([[p[0],-1,p[2]],[q[0],-1,q[2]],q,p],brick)
  })
  turret(f,-6.08,-2.38,3.19)
  turret(f,15.48,-2.73,3.19)
  turret(f,15.57,-15.53,3.03,true)
  box(.96,18.36,-10.25,7.36,21.32,-6,plinth)
  // Break the mansard behind the tall central attic, with a narrow flat crown.
  for (const [l,r,eave,z,top,peak] of [[-5.7,.6,15.41,-.71,21.05,-3.8],[8.65,14,15.41,-.67,21.05,-3.8],[0,9.15,18.1,0,23.95,-3.72]]) {
    const a = [l,eave,z], b = [r,eave,z], c = [r,top,peak], d = [l,top,peak]
    face([a,b,c,d],slate)
    const rear = top > 22 ? -6.62 : -5.5
    face([d,c,[r,18.39,rear],[l,18.39,rear]],slate)
    for (const x of [l,r]) {
      face([[x,eave,z],[x,top,peak],[x,18.39,rear],[x,15,rear]],brick)
    }
  }
  box(3.48,21.25,-5.47,6.14,23.95,-3.71,slate)
  box(.34,18,-3.54,1.08,22.32,-2.32,band)
  box(.22,22.3,-3.66,1.2,22.58,-2.2,ashlar)
}

function entablature({box,face}, l, r, h, z) {
  box(l,h-.64,z-.13,r,h-.44,z+.23,band)
  box(l,h-.44,z-.13,r,h-.14,z+.26,reveal)
  box(l-.12,h-.14,z-.25,r+.12,h,z+.44,cornice)
  for (let x=l+.12; x<r-.16; x+=.48) panel(face,x,h-.41,x+.19,h-.14,z+.3,ashlar)
}

function portal({box,face}) {
  // The entrance opens behind the two supports rather than sitting on the wall line.
  box(0,-1,-4.24,9.15,5.08,-1.4,ashlar)
  box(0,4.63,-4.21,9.15,18.02,0,brick)
  for (const l of [0,7.62]) {
    box(l,-1,-1.5,l+1.53,4.65,0,band)
    for (let y=2; y<4.6; y+=.64) panel(face,l,y,l+1.53,y+.31,.02,ashlar)
  }
  box(1.49,-1,-1.55,7.66,1.11,.7,plinth)
  box(1.48,4.51,-1.43,7.65,4.67,.26,ashlar)
  panel(face,3.4,1.11,5.78,4.49,-1.37,reveal)
  for (const x of [4.06,5.12]) {
    panel(face,x-.45,1.13,x+.45,3.58,-1.33,iron)
    panel(face,x-.38,1.81,x+.38,3.47,-1.3,pane,9.375)
    panel(face,x-.38,3.7,x+.38,4.32,-1.3,pane,9.375)
  }
  for (let i=0;i<6;i++) box(2.96,-.21,.7+i*.29,6.19,1.11-i*.185,1+i*.29,ashlar)
  for (const x of [2.55,6.6]) {
    box(x-.44,-.3,-1.43,x+.44,2.02,.56,band)
    box(x-.49,1.92,-.14,x+.49,2.16,.6,ashlar)
    box(x-.34,2.16,-.13,x+.34,2.33,.49,plinth)
    for (let i=0;i<10;i++) {
      const p = (j,y,r)=>[x+r*Math.sin(Math.PI*j/5),y,.16+r*Math.cos(Math.PI*j/5)]
      face([p(i,2.33,.27),p(i+1,2.33,.27),p(i+1,4.23,.21),p(i,4.23,.21)],0xf0dbc0)
    }
    box(x-.38,4.21,-.2,x+.38,4.54,.54,ashlar)
    for (let i=0;i<6;i++) box(x-.27,-.18,.56+i*.31,x+.27,1.76-i*.22,.88+i*.31,band)
  }
}

function balcony({box,face}, x) {
  const l=x-1.99, r=x+1.99
  for (const a of [l,r]) panel(face,a-.035,5.5,a+.035,13.32,.64,iron)
  for (const y of [5.51,8.97,12.02]) {
    box(l,y-.12,-.69,r,y,.59,iron)
    box(l,y,.54,r,y+.045,.64,band)
    panel(face,l,y+.87,r,y+.94,.61,iron)
    for (let i=0; i<=17; i++) panel(face,l+i*.232,y,l+i*.232+.029,y+.9,.62,iron)
    for (const a of [l,r]) {
      face([[a,y+.87,-.62],[a,y+.87,.63],[a,y+.94,.63],[a,y+.94,-.62]],iron)
      for(let j=0;j<6;j++) {
        const d = -.57+j*.2
        face([[a,y,d],[a,y,d+.036],[a,y+.91,d+.036],[a,y+.91,d]],iron)
      }
    }
    const up=y===5.51?3.46:3.05
    const step = (s,u,v)=>[x+1.53-s*1.66+u,y+s*up+v,.48]
    for (const u of [-.36,.36]) face([step(0,u,0),step(0,u+.09,0),step(1,u+.09,0),step(1,u,0)],iron)
    for(let j=1;j<12;j++) face([step(j/12,-.36,0),step(j/12,.36,0),step(j/12,.36,.05),step(j/12,-.36,.05)],iron)
  }
}

function wing(f,x,z) {
  const {face,box}=f
  box(x-2.03,-1,-4.45,x+2.03,15.27,z,brick)
  box(x-2.03,-1,z-.1,x+2.03,1.95,z+.05,plinth)
  for(let y=2; y<5.1;y+=.64) panel(face,x-2.03,y,x+2.03,y+.31,z+.016,band)
  for(const dx of [-.82,.82]) light(face,x+dx,2.12,4.06,.88,z+.04)
  for(const y of [5.72,9.18,12.21]) {
    light(face,x,y,y+(y>12?.77:1.91),2.32,z+.048,y>12,sash)
    for(const a of [x-.58,x+.58]) panel(face,a-.07,y,a+.07,y+(y>12?.77:1.91),z+.11,sash)
  }
  entablature(f,x-2.04,x+2.04,15.45,z)
  box(x-.96,15.41,-2.65,x+.96,17.26,z-.08,sash)
  light(face,x,15.57,17.04,1.12,z-.046,false,reveal)
  face([[x-1.14,17.24,z],[x+1.14,17.24,z],[x,18.35,z]],sash)
  face([[x-.86,17.33,z+.03],[x+.86,17.33,z+.03],[x,18.14,z+.03]],cornice)
  for(const a of [x-1.14,x+1.14]) face([[a,17.24,z],[x,18.35,z],[x,18.35,-2.79],[a,17.24,-2.79]],slate)
  balcony(f,x)
}

export function draw(batch,{ring}) {
  const f=rowFrame(batch,ring[0],ring[1],-.68)
  const {box,face}=f
  body(f)
  wing(f,-1.74,-.69)
  wing(f,10.88,-.62)
  portal(f)
  box(0,4.67,-.08,9.15,5.24,.14,band)
  box(-.1,5.25,-.08,9.25,5.45,.29,dark)
  for(const x of [1.66,7.49]) {
    for(const y of [5.76,9.14,12.37]) light(face,x,y,y+1.76,.91,.04)
    for(const dx of [-.94,.94]) {
      box(x+dx-.17,5.45,-.02,x+dx+.17,12.09,.23,plinth)
      box(x+dx-.29,11.72,-.04,x+dx+.29,12.1,.33,band)
    }
  }
  box(3.23,5.49,-.09,5.92,11.79,.14,sash)
  for(const y of [5.69,9.13,12.01]) light(face,4.57,y,y+(y>12?.82:1.89),2.04,.19,false,iron)
  for(const y of [7.79,11.34]) box(3.16,y,.13,5.99,y+.15,.31,cornice)
  arch(face,4.57,12.83,1.61,.22,.43)
  for(const x of [3.79,5.35]) {
    panel(face,x-.055,12,x+.055,14.13,.27,iron)
    for (const y of [5.69,9.13]) panel(face,x-.07,y,x+.07,y+1.93,.26,sash)
  }
  box(3.01,12.78,.2,6.13,12.88,.31,iron)
  for(const x of [2.89,6.25]) box(x-.13,11.67,-.08,x+.13,12.93,.39,band)
  box(0,14.93,-.08,9.15,15.11,.15,band)
  for(const x of [1.59,3.58,5.57,7.56]) light(face,x,15.49,16.88,.96,.06)
  entablature(f,0,9.15,18.14,0)
}
