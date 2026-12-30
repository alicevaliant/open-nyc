import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'

const ashlar = 0xcbb49c, cap = 0xe3d0b9, buff = 0xbca085, shade = 0x93755e
const joint = 0xa78b72, dark = 0x423735, iron = 0x2e2a28, glass = 0x40505b

function windows(f) {
  const x = 3.85, spring = 8.68, r = 0.96
  // Arched lattice: carry the four concentric curves down into the grid.
  dividedLight(f,x-r,7.24,x+r,spring,0.033,glass,{trim:iron,
    bars:[{columns:8,half:0.022,z:0.067},{rows:6,half:0.018,z:0.071}]})
  archHead(f,{ x, spring, radius:r, rise:0.99, segments:24 },({ fan, band }) => {
    fan(0.033,glass,9.375)
    for (const t of [0,-0.24,-0.48,-0.72]) band(t-0.024,0.069,t+0.024,0.069,iron)
    band(0.024,0.069,0.078,0.12,shade)
    band(0.078,0.12,0.18,0.08,ashlar)
  })
  for (let i = 1; i < 12; i++) {
    const a = i*Math.PI/12
    const p = (v,t) => [x+v*Math.cos(a)-t*Math.sin(a),spring+v*Math.sin(a)+t*Math.cos(a),0.081]
    const start = i%3 ? 0.48 : 0.24
    f.face([p(start,-0.017),p(0.96,-0.017),p(0.96,0.017),p(start,0.017)],iron)
  }
  for (const [a,b] of [[0,2.8],[4.9,f.length]]) f.box(a,8.56,0,b,8.77,0.128,buff)
  f.box(0.9,7.06,0,6.89,7.24,0.2,cap)
  for (const [centers,width,y,h,rows] of [
    [[1.6,6.14],0.78,7.24,8.52,1], [[1.6,6.14],0.78,8.79,9.81,1],
    [[1.79,3.15,4.54,5.92],1.04,11.4,13.1,2],
  ]) {
    for (const c of centers) {
      const l = c-width/2, b = c+width/2
      panel(f,l-0.087,y,b+0.087,h+0.092,0.015,shade)
      dividedLight(f,l,y,b,h,0.04,glass,{ trim:dark,
        bars:[{columns:1,half:0.048,z:0.071},{rows,half:0.043,z:0.077}],
      })
      if (rows === 2) {
        f.box(l-0.16,y-0.099,0,b+0.16,y,0.14,cap)
        f.box(l-0.13,h+0.05,0,b+0.13,h+0.19,0.124,buff)
      }
    }
  }
}

export function draw(batch, { ring }) {
  const [a,b] = ring, f = rowFrame(batch,a,b,-0.68), w = f.length
  const dx = b[0]-a[0], dz = b[1]-a[1], s = TILE / 4096 / Math.hypot(dx,dz)
  const [l,r,c,d] = ring.map(([u,v]) => {
    const x = u-a[0], z = v-a[1]
    return [(x*dx+z*dz)*s,(z*dx-x*dz)*s]
  })
  const split = (p,q) => [p[0] - 16.4*(q[0]-p[0])/q[1],-16.4]
  const left = split(l,d), right = split(r,c)
  function section(outline,height,first) {
    const top = roofCap(f,outline,height,0x756e65)
    for (let i = first; i < 4; i++) {
      const j = (i+1)%4
      const foot = k => [top[k][0],-1.32,top[k][2]]
      f.face([foot(i),foot(j),top[j],top[i]],joint)
    }
  }
  section([l,r,right,left],(_,z)=>15.23+z*0.0575,1)
  section([left,right,c,d],10.43,1)
  // Leave the existing storefront on the original wall plane.
  panel(f,0,-1.32,w,15.23,0,ashlar)
  windows(f)
  corniceBands(f,0,w,13.92,[
    [14.06,0,0.13,buff],[14.17,0,0.21,cap],[14.69,0,0.15,joint],
    [14.8,0,0.23,cap],[14.96,0,0.26,buff],[15.1,0,0.38,shade],[15.55,-0.19,0.33,dark],
  ])
}
