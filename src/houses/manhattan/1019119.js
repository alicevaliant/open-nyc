import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Looking across Park Avenue. Local x goes south; positive z faces the street.
const limestone = 0xdeceb9, light = 0xf3e6ce, ash = 0xb5a895, shade = 0x796b61
const tile = 0x9c503b, slate = 0x796e62, bronze = 0x403932, copper = 0x769a84

function arch({ face }, x, sill, spring, radius, z, color, kind = 0, rings = []) {
  const point = (i, r, d) => [x - r * Math.cos(Math.PI * i / 16), spring + r * Math.sin(Math.PI * i / 16), d]
  const leg = (a, b, c, d, tint, material = 0) =>
    face([[...a, c], [...b, d], [b[0], spring, d], [a[0], spring, c]], tint, material)
  leg([x - radius, sill], [x + radius, sill], z, z, color, kind)
  for (let i = 0; i < 16; i++)
    face([point(i, radius, z), point(i + 1, radius, z), [x, spring, z]], color, kind)
  for (const [width, depth, tint] of rings) {
    const r = radius + width
    for (const s of [-1, 1]) leg([x + s * radius, sill], [x + s * r, sill], z, depth, tint)
    for (let i = 0; i < 16; i++)
      face([point(i, radius, z), point(i + 1, radius, z), point(i + 1, r, depth), point(i, r, depth)], tint)
    radius = r
    z = depth
  }
}

function cross({ box }, x, y, z, h, tint) {
  box(x - .065, y, z - .06, x + .065, y + h, z + .06, tint)
  box(x - .34 * h, y + h * .62, z - .07, x + .34 * h, y + h * .62 + .14, z + .07, tint)
}

function nave({ box, face }, { ridge, slope, axis }) {
  const eave = 22, r = (ridge - eave) / slope
  const l = axis - r, q = axis + r, front = -7.5, rear = -29.14
  box(l, 15.09, rear, q, eave, front, limestone)
  box(l - .16, eave - .32, rear - .15, q + .16, eave - .18, front + .14, shade)
  box(l - .12, eave - .18, rear - .09, q + .12, eave, front + .11, light)
  const a = [l,eave,front], b = [q,eave,front], c = [q,eave,rear], d = [l,eave,rear]
  const p = [axis,ridge,front-r], t = [axis,ridge,rear+r]
  for (const section of [[a,b,p],[b,c,t,p],[c,d,t],[d,a,p,t]]) face(section, tile, 5)
  // Lower transverse shoulders sit below the main ridge.
  for (const [x,y] of [[.38,l],[q,16.81]]) {
    box(x,15.09,-28.87,y,22,-20.48,limestone)
    for (const s of [-1,1]) {
      const z = -24.675 + s * 4.195
      face([[x,22,z],[y,22,z],[y,23.75,-24.675],[x,23.75,-24.675]],tile,5)
    }
    face([[y,22,-28.87],[y,22,-20.48],[y,23.75,-24.675]], limestone)
  }
  for (const x of [5.48,6.27,8.34,9.13,9.92,11.85,12.64]) {
    arch({ face }, x, 18.5, 20.83, .29, front + .046, 0x47413b, 9.375, [[.09,front+.11,ash]])
    box(x-.34,20.13,front,x+.34,20.24,front+.14,light)
  }
}

function entrance(f) {
  const { box, face } = f
  const x = 8.8
  box(3.57,4.76,-1.01,14.03,17.5,.02,limestone)
  face([[4.12,17.5,.025],[13.48,17.5,.025],[x,19.23,.025]],light)
  for (const side of [-1,1]) {
    const l = x + side * 4.68
    face([[l,17.5,.1],[x,19.23,.1],[x,19.06,-.94],[l,17.38,-.94]],tile,5)
    for (const [h,c] of [[0,shade],[.13,light]])
      face([[l,17.37+h,.18],[x,19.1+h,.18],[x,19.23+h,.18],[l,17.5+h,.18]],c)
    box(l-.55,4.76,-4.4,l+.55,18.15,.24,limestone)
    for (const s of [-1,1])
      face([[l+s*.55,18.15,.24],[l,18.76,.24],[l,18.76,-4.4],[l+s*.55,18.15,-4.4]],slate,5)
    face([[l-.55,18.15,.24],[l+.55,18.15,.24],[l,18.76,.24]],light)
    box(l-.61,14.56,-4.47,l+.61,14.73,.31,light)
    for (let j=0;j<3;j++) {
      const z = -.64 - j * .83, sideX = l + side * .57
      face([[sideX,15.51,z],[sideX,15.51,z-.47],[sideX,16.97,z-.47],[sideX,16.97,z]],shade)
    }
  }
  cross(f,x,19.28,.02,1.52,ash)
  cross(f,x,17.88,.09,.72,shade)
  for (const [y,c] of [[14.39,shade],[14.57,light],[17.22,shade],[17.39,light]])
    box(4.48,y,-.1,13.12,y+.17,.28,c)
  for (let i=-9;i<=9;i++) box(x+i*.42-.11,14.2,.02,x+i*.42+.11,14.4,.22,ash)
  // The five pale niches between the paired shafts are simplified in relief.
  for (let i=-2;i<=2;i++) {
    const m=x+i*1.43
    arch(f,m,14.78,16.49,.53,.08,shade,0,[[.11,.19,ash]])
    arch(f,m,14.79,16.46,.27,.13,light)
    for (const t of [m-.6,m+.6]) {
      box(t-.07,14.74,.08,t+.07,16.59,.23,light)
      box(t-.1,16.36,.13,t+.1,16.53,.27,ash)
    }
  }
  // The tree canopy masks most of the entry. Keep the doors plain.
  arch(f,x,0,8.79,2.72,.054,0xb9a996,0,[[.19,.21,ash],[.16,.27,light],[.16,.13,shade],
    [.2,.29,limestone],[.14,.36,light],[.18,.21,shade],[.18,.36,ash],[.18,.4,light]])
  for (const t of [x-.88,x+.88]) {
    box(t-.83,0,.06,t+.83,3.45,.13,0x681f21)
    box(t-.04,0,.12,t+.04,3.45,.19,bronze)
  }
  box(x-2.72,3.45,.06,x+2.72,3.67,.25,light)
  for (const u of [x-1.92,x+1.92]) box(u-.16,0,.06,u+.16,3.45,.25,light)
}

export function draw(batch, { ring, fit }) {
  const [a,b] = ring
  const f = rowFrame(batch,a,b,-.68), { face, box } = f
  const points = ring.map(([x,z]) => {
    const dx=b[0]-a[0], dz=b[1]-a[1], scale=TILE/4096/Math.hypot(dx,dz)
    return [((x-a[0])*dx+(z-a[1])*dz)*scale, ((z-a[1])*dx-(x-a[0])*dz)*scale]
  })
  function mass(path, low, top) {
    const at = (i,h) => [path[i][0],h,path[i][1]]
    path.forEach((_,i) => {
      const j=(i+1)%path.length
      face([at(i,low),at(j,low),at(j,top),at(i,top)],limestone,0,i===0?1:.94)
    })
    const tris = earcut(path.flat())
    for(let i=0;i<tris.length;i+=3) face(tris.slice(i,i+3).map(j=>at(j,top)),slate,5)
  }
  mass(points,-1.36,4.76)
  mass([[0,-4.1],[18.02,-4.1], ...points.slice(2,6),[19.9,-29.17],[14.61,-29.17],
    [14.61,-34.2],[3.6,-34.2],[3.6,-29.17],[.35,-29.17],[.35,-20.23],[-4.66,-20.23],
    [-4.66,-11.34],points[11]],4.76,15.09)
  box(0,4.76,-4.1,18.02,10.42,0,limestone)
  box(3.58,10.42,-4.1,14.02,15.09,0,limestone)
  for(const x of [0,14.02]) {
    const r=x===0?3.58:18.02
    face([[x,10.42,0],[r,10.42,0],[r,11.87,-4.1],[x,11.87,-4.1]],slate,5)
    for(const t of [x,r]) face([[t,10.42,0],[t,11.87,-4.1],[t,10.42,-4.1]],limestone)
    box(x,10.23,-.1,r,10.44,.21,light)
    for (let i=0;i<3;i++) arch(f,x+.8+i,6.82,9.02,.26,.04,bronze,9.375,[[.09,.13,ash]])
    box(x,13.12,-4.22,r,13.32,-3.94,light)
    for (let i=0;i<3;i++) arch(f,x+.75+i,13.48,14.48,.28,-4.05,ash,0,[[.09,-3.98,light]])
  }
  arch(f,-1.5,0,2.54,.96,-.95,0x752728,0,[[.15,-.81,ash],[.16,-.69,light]])
  box(-2.49,2.45,-.94,-.51,2.59,-.72,limestone)
  box(-1.54,0,-.94,-1.46,2.46,-.82,bronze)
  box(-4.67,4.56,-1.12,.02,4.78,-.86,ash)
  // The corner wing projects to the north at the back of the low portal.
  // Leave the entire belfry to the embedded OFM part: city height lifts it.
  box(-4.66,15.09,-12.22,.05,17.79,-11.34,limestone)
  box(-4.77,17.79,-12.28,.07,17.97,-11.2,slate)
  for (const h of [13.25,14.4]) {
    box(-4.77,h,-12.18,.02,h+.11,-11.23,shade)
    box(-4.84,h+.11,-12.26,.06,h+.32,-11.16,light)
  }
  for (const t of [-3.47,-2.21,-.95]) {
    arch(f,t,5.31,10.37,.43,-11.29,0x413f39,9.375,[[.15,-11.14,ash]])
    box(t-.52,5.18,-11.38,t+.52,5.31,-11.06,light)
  }
  for(let i=0;i<7;i++) box(-4.65,5.32+i,-11.34,-4.1,5.64+i,-11.27,light)
  entrance(f)
  nave(f,fit)
}
