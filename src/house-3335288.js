import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Victory, Throop Avenue. Frontage coordinates, positive depth east into the lot.
const rock = 0x625c56, slate = 0x515254, ash = 0xbab3a1, cream = 0xded6c5
const deep = 0x322f30, metal = 0x50463c, glass = 0x554248, red = 0x912936
const point = (x, d, h) => [x, h, -d]

function volumes(f, ring) {
  const { face, box } = f
  const [[ax, az], [bx, bz]] = ring, scale = TILE / 4096 / Math.hypot(bx - ax, bz - az)
  const plan = ring.map(([x, z]) => [
    ((x - ax) * (bx - ax) + (z - az) * (bz - az)) * scale,
    ((x - ax) * (bz - az) - (z - az) * (bx - ax)) * scale,
  ])
  const level = 7.5
  for (let i = 0; i < ring.length; i++) {
    const a = plan[i], b = plan[(i + 1) % ring.length]
    face([point(...a, -0.5), point(...b, -0.5), point(...b, level), point(...a, level)], rock)
  }
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3)
    face(tris.slice(i, i + 3).map((j) => point(...plan[j], level)), slate, 5)

  // Sweep the asymmetric aisle section down the nave. The two tall roofs
  // intersect on the common 25.95 m ridge rather than adding their heights.
  function section(start, end, profile, cross = false) {
    const at = (offset, h, s) => cross ? point(s, offset, h) : point(offset, s, h)
    for (let i = 1; i < profile.length; i++) {
      const [l, y] = profile[i - 1], [r, h] = profile[i]
      const steep = r === l
      face([at(l, y, start), at(r, h, start), at(r, h, end), at(l, y, end)],
        steep ? rock : slate, steep ? 0 : 5)
      if (!steep) for (const s of [start, end])
        face([at(l, level, s), at(r, level, s), at(r, h, s), at(l, y, s)], rock)
    }
  }
  section(0, 39.6, [[0,level],[0,10.15],[4.95,12.96],[4.95,17.7],[11.15,25.95],
    [17.35,17.7],[17.35,12.96],[f.length,10.15],[f.length,level]])
  section(-4.55, 25.65, [[22.15,level],[22.15,17.7],[28.1,25.95],[34.36,17.7],[34.36,level]], true)
  section(-3.55, 17.45, [[45.85,level],[45.85,8.1],[51.9,14.58],[58.45,7.74],[58.45,level]], true)
  box(17.5,level,-39.72,25.62,11.81,-34.36,rock)

  // High, narrowing returns immediately south of the crossing. The tower
  // back edge and octagonal transition are approximations within the plan.
  box(20,level,-23,25.67,33.1,-16.6,rock)
  for (const h of [23.7,32.7]) box(19.9,h,-23.12,25.8,h+0.46,-16.46,ash)
  const outline = (i) => [22.88 + 3.03 * Math.cos(i * Math.PI / 4), 33.14,
    -19.8 + 3.21 * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++)
    face([outline(i), outline(i+1), [23.8,49.3,-19.7]], 0x43464a, 0, i % 2 ? 0.85 : 1)
}

function line(f, a, b, width, z, color) {
  const u = b[0]-a[0], v = b[1]-a[1], t = width / (2 * Math.hypot(u,v))
  const at = ([x,y], sign) => [x + sign*v*t, y - sign*u*t, z]
  f.face([at(a,1), at(b,1), at(b,-1), at(a,-1)], color)
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], color, kind)
}

function arch(f, x, r, spring, rise, z, color, band = 0) {
  const p = (side, i, t) => {
    const s = i / 8
    return [x + side*(r+t)*(Math.sqrt(4-3*s*s)-1),spring+(rise+t)*s,z]
  }
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
    const a = p(side,i,0), b = p(side,i+1,0)
    f.face(band ? [a,p(side,i,band),p(side,i+1,band),b] : [[x,spring,z],a,b], color)
  }
}

function lancet(f, x, bottom, spring, r, z, vent = false) {
  const rise = 1.42 * r
  panel(f,x-r,bottom,x+r,spring,z,vent ? deep : glass,vent ? 0 : 9.375)
  arch(f,x,r,spring,rise,z,vent ? deep : glass)
  arch(f,x,r,spring,rise,z+0.08,cream,0.14)
  for (const sign of [-1,1]) {
    const a = x+sign*(r+0.07)
    f.box(a-0.07,bottom,0,a+0.07,spring,z+0.08,ash)
  }
  panel(f,x-r*0.38,bottom,x+r*0.38,spring+rise*0.56,z+0.03,vent ? deep : red)
  if (!vent) for (const side of [-1,1]) {
    const u = x + side*r*0.75
    for (let y = bottom+0.15; y < spring; y+=0.44)
      panel(f,u-0.085,y,u+0.085,y+0.12,z+0.04,ash)
  }
  if (vent) for (let y = bottom+0.22; y < spring; y+=0.25)
    panel(f,x-r,y,x+r,y+0.07,z+0.05,ash)
  f.box(x-r-0.16,bottom-0.13,0,x+r+0.16,bottom,z+0.15,cream)
}

function rose(f) {
  const x = 11.2, y = 15.33, r = 3.03
  const p = (i,radius) => [x+radius*Math.cos(i*Math.PI/24),y+radius*Math.sin(i*Math.PI/24)]
  for (let i = 0; i < 48; i++) {
    const at = (j,r,z) => [...p(j,r),z]
    f.face([[x,y,0.09],at(i,r,0.09),at(i+1,r,0.09)],0x918879)
    f.face([at(i,r,0.09),at(i,r,0.29),at(i+1,r,0.29),at(i+1,r,0.09)],metal)
    f.face([at(i,r,0.29),at(i,r+0.32,0.29),at(i+1,r+0.32,0.29),at(i+1,r,0.29)],cream)
    line(f,p(i,1.52),p(i+1,1.52),0.082,0.17,deep)
  }
  for (let i = 4; i < 52; i+=8) line(f,p(i,r),p(i+16,r),0.085,0.16,deep)
  for (const dy of [-0.44,0.44]) line(f,[x-1.45,y+dy],[x+1.45,y+dy],0.06,0.19,deep)
  for (const dx of [-0.55,0.55]) line(f,[x+dx,y-0.44],[x+dx,y+0.44],0.06,0.19,deep)
}

function portal(f) {
  const { box } = f
  const x = 11.2, spring = 4.67
  for (let i = 0; i < 5; i++) {
    const t = 0.15*i
    box(x-2-t,0.13*i,0.02,x+2+t,0.13*(i+1),1.95-0.26*i,ash)
  }
  panel(f,x-1.92,0.64,x+1.92,spring,0.18,deep)
  arch(f,x,1.92,spring,2.8,0.19,ash)
  for (const side of [-1,1]) {
    const c = x+0.92*side
    box(c-0.71,0.65,0.19,c+0.71,spring,0.23,0x721b24)
    box(c-0.035,0.65,0.23,c+0.035,spring,0.25,deep)
    arch(f,c,0.79,4.93,1,0.22,metal,0.078)
    arch(f,c,0.6,4.93,0.81,0.23,cream,0.11)
    line(f,[x,10.2],[x+side*3.35,5.31],0.28,0.75,cream)
  }
  for (let i = 0; i < 5; i++) {
    const radius = 1.92+i*0.162, z = 0.37+i*0.082
    arch(f,x,radius,spring,2.8+i*0.247,z,i%2 ? metal : cream,0.17)
    for (const side of [-1,1]) {
      const a = x+side*(radius+0.082)
      box(a-0.08,0.6,0,a+0.08,spring,z,i%2 ? rock : cream)
      for (const y of [0.63,1.27,4.5]) box(a-0.115,y,0.02,a+0.115,y+0.16,z+0.08,ash)
    }
  }
  box(x-0.16,0.6,0.2,x+0.16,4.6,0.6,cream)
  box(x-2.6,4.5,0.26,x+2.6,4.71,0.73,cream)
  box(x-0.1,9.9,0.31,x+0.1,11.36,0.8,cream)
  box(x-0.42,10.82,0.43,x+0.42,10.98,0.82,cream)
}

export function draw(batch, spec) {
  const [a,b,c] = spec.ring, f = rowFrame(batch,a,b,-0.68), { box } = f
  volumes(f,spec.ring)
  // Staggered shallow joints in the dark masonry. Keep them behind the ashlar.
  for (let i = 1; i <= 66; i++) {
    const y = 0.38*i
    const left = y < 10.15 ? 0 : y < 12.96 ? 1.77*(y-10.15) : y < 17.7 ? 4.96 : 4.96 + 0.753*(y-17.7)
    const right = 22.3-left
    panel(f,left,y,right,y+0.016,0.01,0x4b4542)
    for (let x = left + 0.18 + (i % 3)*0.38; x < right - 0.36; x+=1.17)
      panel(f,x,y,x+0.017,y+0.37,0.012,0x49433f)
  }
  for (const x of [0.48,4.97,17.39,21.93]) {
    const high = x > 3 && x < 20
    const h = high ? 19.14 : 11.26
    box(x-0.44,-0.45,0,x+0.44,h,0.27,rock)
    for (const [y,z,t] of [[0,0.69,8.25],[8.25,0.47,h]]) {
      box(x-0.41,y,0.22,x+0.41,t,z,rock)
      box(x-0.44,t-0.44,0.26,x+0.44,t,z+0.05,ash)
    }
    for (let y = 0.38; y < h - 0.5; y+=0.38) {
      const z = y < 8.25 ? 0.705 : 0.49
      panel(f,x-0.41,y,x+0.41,y+0.023,z,deep)
    }
    if (high) {
      for (let i = 0; i < 4; i++) {
        const y = 10.14 + i*0.4
        box(x-0.41,y,0.23,x+0.41,y+0.38,0.69-i*0.05,ash)
      }
      box(x-0.48,18.14,0.22,x+0.48,18.31,0.54,ash)
    }
  }
  for (const side of [-1,1]) {
    lancet(f,11.2+side*8.72,2.21,8.29,0.91,0.17)
    lancet(f,11.2+side*4.09,2.88,4.8,0.65,0.15)
    for (const dx of [1.65,3.06,4.47]) lancet(f,11.2+side*dx,7.05,9.26,0.55,0.135)
    lancet(f,11.2+side*1.24,19.98,22.13,0.45,0.14)
    line(f,[11.15,26.07],[11.15+side*6.24,17.78],0.24,0.28,ash)
  }
  lancet(f,11.2,19.98,22.52,0.62,0.16,true)
  box(6.08,10.84,0,16.35,11.31,0.32,cream)
  box(6.66,18.72,0,15.66,18.92,0.34,ash)
  for (let x = 6.89; x < 15.5; x+=0.49) box(x-0.1,18.45,0,x+0.1,18.72,0.25,ash)
  box(11.02,25.78,-0.17,11.3,27.23,0.18,ash)
  box(10.74,26.66,-0.2,11.58,26.9,0.2,ash)
  rose(f)
  portal(f)
  const side = rowFrame(batch,b,c,-0.68)
  const step = (p) => p.map((n,i) => n + (a[i]-b[i]) * (f.length-17.35) / f.length)
  const high = rowFrame(batch,step(b),step(c),-0.68)
  for (const x of [1.28,2.93,5.95,7.66,10.67,12.35]) {
    lancet(side,x,2.7,8.01,0.69,0.17)
    lancet(high,x,13.43,15.78,0.6,0.2)
  }
  for (const x of [0.28,4.43,9.15,13.87]) {
    side.box(x-0.27,0,0,x+0.27,9.99,0.45,rock)
    side.box(x-0.3,8.23,0,x+0.3,9.65,0.53,ash)
  }
  side.box(0,9.93,-0.05,16.39,10.2,0.2,ash)
}
