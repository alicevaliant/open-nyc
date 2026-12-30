import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xb7785a, red = 0x995f47, dark = 0x524844, sill = 0xb18d70
const stone = 0xdbc8ac, cream = 0xf8e6c7, shadow = 0xa7927c, rail = 0x61534a
const glazing = [0x557078, 0x5c757a, 0x444f55, 0x526469, 0x657d80]

// Local x along West 94th, z toward the opposite curb. Preserve the map
// chamfers and recesses at street level; derive the upper steps separately.
export function draw(batch, spec) {
  const [a] = spec.ring
  const t = 29*Math.PI/180, u = Math.cos(t), v = Math.sin(t)
  const { face } = rowFrame(batch,a,[a[0]+u,a[1]+v],-.68)
  const ring = spec.ring.map(([x,z]) => [
    ((x-a[0])*u + (z-a[1])*v)*TILE/4096,
    ((z-a[1])*u - (x-a[0])*v)*TILE/4096,
  ])

  // Segments run left-to-right as seen from outside.
  function wall([x,z],[X,Z]) {
    const width = Math.hypot(X-x,Z-z), c = (X-x)/width, s = (Z-z)/width
    const at = (p,y,d) => [x+c*p-s*d,y,z+s*p+c*d]
    const panel = (l,b,r,h,d,color,kind=0) =>
      face([at(l,b,d),at(r,b,d),at(r,h,d),at(l,h,d)],color,kind)
    function band(y,h,d,color,l=0,r=width) {
      panel(l,y,r,h,d,color)
      for (const q of [y,h]) face([at(l,q,0),at(r,q,0),at(r,q,d),at(l,q,d)],color,0,q===y ? .69 : 1)
      for (const p of [l,r]) face([at(p,y,0),at(p,h,0),at(p,h,d),at(p,y,d)],color,0,.82)
    }
    function window(x,b,h,w,n,seed,grille=false) {
      const l = x-w/2, r=x+w/2
      panel(l-.067,b-.035,r+.067,h+.108,.045,dark)
      panel(l,b,r,h,.071,glazing[seed%glazing.length],9.375)
      for (let i=1; i<n; i++) {
        const p = l+w*i/n
        panel(p-.027,b,p+.027,h,.094,dark)
      }
      panel(l,h-.464,r,h-.405,.101,dark)
      panel(l-.102,b-.1,r+.102,b,.113,b<8.6?shadow:sill)
      if (grille) {
        panel(l,b-.59,r,b-.12,.033,red)
        for (let j=0;j<4;j++) panel(l+.048,b-.56+.11*j,r-.048,b-.498+.11*j,.054,dark)
      }
    }
    return {width,panel,band,window}
  }

  function level(points,b,h,color) {
    const top = points.map(([x,z]) => [x,h,z])
    const tris = earcut(points.flat())
    for (let j=0;j<tris.length;j+=3)
      face([top[tris[j]],top[tris[j+1]],top[tris[j+2]]],0x776d67,5)
    return points.map((p,i) => {
      const f = wall(p,points[(i+1)%points.length])
      f.panel(0,b,f.width,h,0,color)
      return f
    })
  }

  const base = level(ring,-1.4,42.64,brick)
  // Center offset along each wall, clear width, vertical lights. The two
  // narrow single lights flank the last pair on the long projecting bay.
  const openings = new Map([
    [0,[[1.17,1.44,2]]],
    [1,[[1.19,1.07,2],[3.19,1.08,2],[5.55,.84,1],[7.26,1.04,2],[8.91,.83,1]]],
    [3,[[1.71,2.04,3],[5.04,2.04,3]]],
    [4,[[1.16,1.33,2]]],
    [5,[[1.67,2.05,3],[5.06,2.05,3]]],
    [24,[[1.1,1.18,2],[3.58,1.29,2],[5.89,1.12,2]]],

    [21,[[1.16,1.2,2]]],
    [20,[[.96,1.05,2]]],
    [19,[[1.13,1.23,2],[3.52,1.23,2]]],
  ])
  base.forEach(({panel,band,width,window},i) => {
    panel(0,-1.38,width,8.62,.009,stone)
    panel(0,-1.39,width,.46,.022,shadow)
    if (i>8 && i<18) return
    for (const [y,h,d,color] of [
      [2.48,2.68,.1,shadow],[2.68,2.78,.16,cream],
      [8.09,8.28,.093,shadow],[8.28,8.59,.164,stone],[8.59,8.69,.24,cream],
      [36.45,36.74,.145,cream],[36.81,37.07,.19,cream],
      [42.05,42.31,.155,stone],[42.31,42.64,.233,cream],
    ]) band(y,h,d,color)
    for (let y=.75;y<8.04;y+=.45) panel(0,y,width,y+.023,.026,shadow)
    const bays = openings.get(i)
    if (!bays) return
    for (const [j,[x,w,n]] of bays.entries()) {
      if (i===1 || i===24 || i===0 || i===4 || i===3 || i===5) {
        window(x,2.97,4.92,w, n,i+j)
        window(x,5.74,7.74,w, n,i+j+2)
      }
      for (let floor=0;floor<12;floor++) {
        const y = 8.91+floor*2.78+(floor>=10 ? .36 : 0)
        window(x,y,y+2.095,w,n,i*5+j+floor*3,i===1 && (j===1 || j===3))
        if ((i===0 || i===1 && j===3) && floor%2===0) {
          for (const dy of [.14,.5]) panel(x-w/2,y+dy,x+w/2,y+dy+.04,.13,rail)
          for (let k=-2;k<=2;k++) panel(x+.19*k,y,x+.19*k+.026,y+.5,.126,rail)
        }
      }
    }
  })

  // Curved glazing visible on the narrower Riverside return. The footprint
  // approximates it by a single chord; keep the ends tied to that chord.
  const bow = []
  for (let j=0;j<=5;j++) {
    const t = j/5
    bow.push([-1.48+1.14*t-.43*Math.sin(t*Math.PI), -11.08+2.99*t+.16*Math.sin(t*Math.PI)])
  }
  for (let i=0;i<5;i++) {
    const f = wall(bow[i],bow[i+1])
    f.panel(0,8.61,f.width,42.61,0,red)
    for (let k=0;k<12;k++) {
      const y = 8.91+k*2.78+(k>=10 ? .36 : 0)
      f.panel(.015,y,f.width-.015,y+2.09,.04,glazing[(k+i)%5],9.375)
      f.panel(0,y+1.72,f.width,y+1.78,.066,dark)
    }
    for (const y of [8.62,36.69,42.36]) f.band(y-.2,y+.23,.09,cream)
  }

  // Step boundaries from the return grid, not a scale of the ground ring:
  // the east wing ends two levels below the broad upper terrace.
  function terrace(points,b,h) {
    const walls = level(points,b,h,brick)
    walls.forEach(({width,window,band},i) => {
      band(h-.42,h-.21,.105,stone)
      band(h-.21,h,.17,cream)
      if (width<2.15 || (points[i][1]<-13 && points[(i+1)%points.length][1]<-13)) return
      const count = Math.max(1,Math.round(width/2.68))
      for (let j=0;j<count;j++) for (let k=0;k<2;k++) {
        const y = b+.47+k*(h-b)/2
        window(width*(j+.5)/count,y,y+2.04,Math.min(1.45,width/count-.54),2,i+j+k)
      }
    })
  }
  terrace([[2,-.82],[3,-.12],[12,-.12],[13.75,-1.7],[21,-1.7],[22.1,-.26],
    [29.55,-.26],[29.55,-4.68],[41.78,-4.68],[41.78,-13.66],[26.7,-13.66],
    [26.7,-19.86],[21.25,-19.86],[21.25,-15.7],[14.31,-15.7],[11.44,-14.96],
    [11.44,-20.76],[.08,-20.76],[.08,-13.45]],42.64,49.1)
  terrace([[4,-2.73],[5,-2.08],[12,-2.08],[13.7,-3.8],[21,-3.8],[22.4,-2.24],
    [29.21,-2.24],[29.21,-6.6],[41.68,-6.6],[41.68,-13.56],[26.6,-13.56],
    [26.6,-19.75],[21.32,-19.75],[21.32,-15.61],[14.31,-15.61],[11.36,-14.8],
    [11.36,-20.68],[2.28,-20.68],[2.28,-13.29]],49.1,55.44)
  terrace([[6.24,-4.69],[12,-4.69],[13.72,-6.34],[21.02,-6.34],[22.88,-4.78],
    [29.09,-4.78],[29.09,-13.45],[26.5,-13.45],[26.5,-19.63],[21.42,-19.63],
    [21.42,-15.51],[14.34,-15.51],[11.25,-14.66],[11.25,-20.59],[5.2,-20.59]],55.44,61.8)
  const rect = (l,r,b,f) => [[l,f],[r,f],[r,b],[l,b]]
  level(rect(12,21.32,-15.4,-8.52),61.8,67.82,red)
  level(rect(15,18.74,-12.86,-10.34),67.82,70.99,shadow)
  level(rect(20.7,22.66,-12.92,-11.01),61.8,72.36,shadow)
}
