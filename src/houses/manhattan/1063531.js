import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xb19b82, ashlar = 0xc3b5a2, cream = 0xe5dac6, shade = 0x76665a
const dark = 0x242930, roof = 0x67574f, brick = 0x97765c

function panel(face, l, y, r, h, z, tint, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind)
}

// A curved hood with a dark inset. Leave the lantern open to the sky behind it.
function arch(face, x, foot, spring, r, z, open = false) {
  if (!open) panel(face, x-r, foot, x+r, spring, z, dark)
  const p = (i, radius, dz) => [x + radius*Math.cos(i*Math.PI/16), spring + radius*Math.sin(i*Math.PI/16), z+dz]
  for (let i = 0; i < 16; i++) {
    if (!open) face([[x, spring, z], p(i,r,0), p(i+1,r,0)], dark)
    face([p(i,r,0), p(i+1,r,0), p(i+1,r,.16), p(i,r,.16)], shade)
    face([p(i,r,.16), p(i+1,r,.16), p(i+1,r+.2,.16), p(i,r+.2,.16)], i===7 || i===8 ? cream : ashlar)
    if (open) {
      const high = j => [p(j,r+.2,.16)[0], 32.45, z+.16]
      face([p(i,r+.2,.16), p(i+1,r+.2,.16), high(i+1), high(i)], stone)
    }
  }
  for (const s of [-1, 1]) panel(face, x+s*r, foot, x+s*(r+.2), spring, z+.16, ashlar)
}

function turn(face, x, z, profile, sides = 10) {
  const p = (i, [h,r]) => [x + r*Math.cos(2*Math.PI*i/sides), h, z + r*Math.sin(2*Math.PI*i/sides)]
  for (let i = 0; i < sides; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j-1], b = profile[j]
      const strip = [p(i,a), p(i+1,a), p(i+1,b)]
      if (b[1]) strip.push(p(i,b))
      face(strip, b[2], 0, .89+.18*Math.sin(2*Math.PI*(i+.5)/sides))
    }
  }
}

function dial(face, z) {
  const p = (i, r, depth) => [r*Math.cos(i*Math.PI/12), 26.12+r*Math.sin(i*Math.PI/12), z+depth]
  for (let i = 0; i < 24; i++) {
    face([[0,26.12,z],p(i,.84,0),p(i+1,.84,0)], cream)
    face([p(i,.84,0),p(i+1,.84,0),p(i+1,.97,0),p(i,.97,0)], shade)
    if (i%2 === 0) face([p(i,.52,.02),p(i+.48,.52,.02),p(i+.48,.83,.02),p(i,.83,.02)], dark)
  }
  panel(face,-.04,26.07,.04,26.8,z+.04,dark)
  panel(face,-.45,26.08,.04,26.16,z+.04,dark)
}

function tower({ face, box }) {
  // Local axes are parallel to the Wadsworth portico. The belfry is broader
  // along the avenue; above its ledge the clock and lantern are nearly square.
  const slab = (a,b,y,h,c) => box(5.7-a,y,-5.1-b,5.7+a,h,-5.1+b,c)
  slab(4.25,10/3,10,15.2,stone)
  // Recessed tablets below the belfry.
  box(2.27,12.53,-1.78,9.13,14.72,-1.71,shade)
  box(2.43,12.66,-1.73,8.97,14.57,-1.66,ashlar)
  box(9.94,12.53,-7.41,10,14.72,-2.79,shade)
  box(9.99,12.66,-7.27,10.06,14.57,-2.93,ashlar)
  slab(4.45,3.48,15.2,15.38,shade)
  slab(4.74,3.58,15.38,15.65,ashlar)
  slab(3.65,2.5,15.65,23.15,stone)
  slab(4,2.72,22.98,23.24,shade)
  slab(4.35,2.95,23.24,23.51,ashlar)
  slab(4.41,3,23.51,23.67,shade)
  slab(4.62,3.22,23.67,23.95,cream)
  slab(2.6,2.32,23.95,27.28,stone)
  slab(2.83,2.62,27.28,27.6,ashlar)
  slab(2.55,2.39,27.6,28.45,stone)
  slab(2.35,2.17,28.45,28.74,ashlar)
  slab(2.14,2.12,32.45,32.72,shade)
  slab(2.32,2.3,32.72,33.08,ashlar)
  for (const i of [-1,1]) {
    for (const j of [-1,1]) {
      const x = 5.7+i*3.78, z = -5.1+j*2.48
      turn(face,x,z,[[15.65,.49],[16.42,.49,ashlar],[16.72,.32,stone],
        [22.33,.28,ashlar],[22.49,.39,shade],[22.69,.43,cream],[22.8,.37,shade],[23.26,.52,ashlar]])
      turn(face,x,z,[[23.95,.32],[24.28,.32,ashlar],[24.64,.18,shade],
        [24.92,.36,ashlar],[25.32,.26,ashlar],[25.75,0,stone]],8)
      const u = 5.7+i*1.68, v = -5.1+j*1.66
      box(u-.45,28.74,v-.45,u+.45,32.45,v+.45,ashlar)
    }
  }
  for (let i = 0; i < 4; i++) {
    const u = [1,0,-1,0][i], v = [0,-1,0,1][i]
    const wall = (pts, tint) => face(pts.map(([x,y,z]) => [5.7+u*x-v*z,y,-5.1+v*x+u*z]), tint)
    const grille = (pts, tint) => wall(pts.map(([x,y,z]) => [x-(i%2 ? .29 : 0),y,z]), tint)
    const z = i%2 ? 3.68 : 2.53
    const r = i%2 ? 1.26 : 1.43, spring = 22.26-r
    arch(grille,0,16.15,spring,r,z)
    panel(grille,-r-.24,15.99,r+.24,16.17,z+.21,ashlar)
    // Closely spaced, light-edged louvers stop inside the round head.
    for (let t = 16.42; t < 22.22; t += .29) {
      const w = Math.sqrt(r*r-Math.max(0,t-spring)**2)
      grille([[-w,t-.13,z+.1],[w,t-.13,z+.1],[w,t,z+.088],[-w,t,z+.088]], 0xc2d0c9)
    }
    panel(grille,-.054,16.2,.054,22.18,z+.155,cream)
    dial(wall,i%2 ? 2.65 : 2.37)
    arch(wall,0,28.74,30.77,1.04,1.97,true)
    panel(wall,-.085,28.74,.085,31.56,1.99,cream)
    panel(wall,-.94,30.32,.94,30.46,2,cream)
  }
  turn(face,5.7,-5.1,[[33.08,2.34],[33.42,2.34,shade],[34.4,1.85,stone],
    [34.66,1.9,ashlar],[35.6,1.84,0x5d877e],[36.4,1.16,0x75a39a],[37.02,0,0x82aca4]],16)
}

function nave({face}, ring) {
  const [a,b] = ring
  const dx = b[0]-a[0], dz = b[1]-a[1]
  const scale = TILE / (4096*Math.hypot(dx,dz))
  const plan = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*scale, ((z-a[1])*dx-(x-a[0])*dz)*scale])
  // Recess the wall behind the columns. Keep the low block on the east corner.
  const field = [[0,-1.53], [plan[1][0],-1.53], ...plan.slice(2)]
  const annex = [field[4],field[5],field[6],[10.3,-31.82],[10.3,-29.18]]
  field.splice(5,2,annex[4],annex[3])
  const ridge = 5.62
  const height = x => x < -1 ? 11.466 + Math.min(0, x+8.6)*.48 : 14.16-.407*Math.abs(x-ridge)
  function fill(poly, h) {
    const tris = earcut(poly.flat())
    for (let i = 0; i < tris.length; i += 3) {
      face(tris.slice(i,i+3).map(k => [poly[k][0],h(poly[k][0]),poly[k][1]]), roof, 0, .91)
    }
  }
  function section(poly, left, right, h) {
    const top = [], at = ([x,z],y) => [x,y,z]
    for (let i = 0; i < poly.length; i++) {
      const [x,z] = poly[i], [X,Z] = poly[(i+1)%poly.length]
      if (Math.max(x,X) < left || Math.min(x,X) > right) continue
      const edge = u => {
        const s = Math.max(left,Math.min(right,u))
        return [s,z+(Z-z)*(s-x)/(X-x)]
      }
      const a = x===X ? [x,z] : edge(x), b = x===X ? [X,Z] : edge(X)
      if (Math.hypot(b[0]-a[0],b[1]-a[1]) < .001) continue
      top.push(a,b)
      face([at(a,-.8),at(b,-.8),at(b,h(b[0])),at(a,h(a[0]))],brick,0,.88)
    }
    fill(top,h)
  }
  const breaks = [-20,-8.6,-1,ridge,20]
  for (let i = 1; i < breaks.length; i++) section(field,breaks[i-1],breaks[i],height)
  section(annex,0,20,() => 5.52)
}

function portico({box,face}) {
  for (const x of [.55,2.52,4.49,6.46,8.43,10.4]) {
    box(x-.48,0,-.85,x+.48,.62,.1,ashlar)
    turn(face,x,-.34,[[.62,.46],[.89,.49,cream],[1.04,.396,ashlar],[8.17,.33,cream],
      [8.23,.424,stone],[8.4,.36,shade],[8.62,.51,ashlar]],12)
    box(x-.52,8.61,-.86,x+.52,8.86,.19,cream)
  }
  box(-.03,8.85,-1.77,11,9.62,.12,stone)
  box(-.12,9.6,-1.8,11.1,9.8,.26,shade)
  box(-.24,9.8,-1.82,11.21,10.15,.35,ashlar)
  face([[0,10.14,.04],[10.95,10.14,.04],[5.48,12.18,.04]],shade)
  face([[1.21,10.39,.055],[9.75,10.39,.055],[5.48,11.95,.055]],stone)
  for (const x of [-.29,11.25]) {
    face([[x,10.08,.36],[5.48,12.18,.36],[5.48,12.43,.36],[x,10.33,.36]],ashlar)
    face([[x,10.33,.36],[5.48,12.43,.36],[5.48,12.43,-1.89],[x,10.33,-1.89]],roof)
  }
  // The crosswalk signal hides most of the space between the columns.
  box(4.56,.07,-1.51,6.4,3.87,-1.47,dark)
  for (const x of [-5.25,10.96]) {
    const end = x+5.28
    box(x,9.24,-1.92,end,9.64,-1.09,stone)
    box(x-.07,9.63,-1.95,end+.07,9.8,-.92,shade)
    box(x-.16,9.8,-1.99,end+.16,10.21,-.81,ashlar)
    box(x,10.19,-1.68,end,10.36,-1.13,stone)
    for (let i=0;i<16;i++) box(x+.07+i*.33,10.35,-1.56,x+.21+i*.33,11.19,-1.26,ashlar)
    box(x,11.18,-1.67,end,11.37,-1.13,cream)
    for (const u of [x,end-.68]) {
      box(u,-.18,-1.82,u+.68,9.32,-1,ashlar)
      box(u-.09,8.8,-1.83,u+.77,9.03,-.9,cream)
      box(u,10.32,-1.68,u+.68,11.25,-1.12,stone)
    }
  }
  // Right-hand door and the narrow arched sash above it.
  const cx = 13.02
  box(cx-1.13,0,-1.65,cx+1.13,4.7,-1.32,cream)
  box(cx-.8,.02,-1.35,cx+.8,4.24,-1.2,0x782f28)
  for (const s of [-1,1]) {
    const x = cx+.4*s
    for (const y of [.41,2.2]) box(x-.31,y,-1.22,x+.31,y+1.56,-1.16,0x632b23)
    box(x-.12,1.37,-1.17,x-.06,1.83,-1.07,stone)
  }
  box(cx-1.2,4.56,-1.33,cx+1.2,4.77,-1.04,cream)
  box(cx-.25,4.77,-1.33,cx+.25,4.95,-1.12,cream)
  arch(face,cx,5.68,7.34,.67,-1.46)
  box(cx-.98,5.49,-1.53,cx+.98,5.68,-1.06,cream)
  for (const x of [cx-.32,cx+.32]) panel(face,x-.03,5.7,x+.03,7.85,-1.38,ashlar)
  panel(face,cx-.66,6.6,cx+.66,6.7,-1.36,ashlar)
}

function street({face,box,length:w}) {
  box(0,-.18,-.05,w,.95,.11,ashlar)
  box(0,.95,-.03,w,1.09,.19,cream)
  box(0,9.14,-.03,w,9.63,.18,stone)
  box(0,9.63,-.03,w,9.81,.33,shade)
  box(0,9.81,-.03,w,10.13,.52,ashlar)
  for (const x of [.04,6.62,w-.48]) {
    box(x,1,-.04,Math.min(w,x+.84),9.17,.17,ashlar)
    box(x-.1,8.65,.12,Math.min(w,x+.94),8.9,.24,cream)
  }
  box(0,10.12,-.22,7.52,10.37,.18,stone)
  for (let i=0;i<22;i++) box(i*.34+.06,10.36,-.11,i*.34+.21,11.19,.07,ashlar)
  box(0,11.18,-.22,7.52,11.37,.16,cream)
  for (const x of [0,6.65]) box(x,10.36,-.22,x+.87,11.19,.16,stone)
  for (const x of [3.75,10.13,14.23,18.33,22.43,26.2]) {
    const small = x < 5, r = small ? .54 : 1.04, y = small ? 3.59 : 2.08, h = small ? 5.5 : 6.64
    panel(face,x-r-.11,y,x+r+.11,h+.12,.03,shade)
    panel(face,x-r,y,x+r,h,.06,0x374041,9.375)
    for (const dx of [-r/2,0,r/2]) panel(face,x+dx-.025,y,x+dx+.025,h,.1,small?cream:shade)
    for (let k=1;k<5;k++) panel(face,x-r,y+(h-y)*k/5,x+r,y+.05+(h-y)*k/5,.12,shade)
    box(x-r-.21,y-.15,-.03,x+r+.21,y,.29,ashlar)
    box(x-r-.22,h+.12,-.04,x+r+.22,h+.35,.21,stone)
  }
}

export function draw(batch,spec) {
  const [a,b,,c,d] = spec.ring
  const frame = rowFrame(batch,a,b,-.68)
  nave(frame,spec.ring)
  portico(frame)
  street(rowFrame(batch,c,d,-.68))
  tower(frame)
}
