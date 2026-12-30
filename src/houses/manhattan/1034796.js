import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { roofCap } from '../../kit/roofs.js'

const wall = 0xe1d6c7, pale = 0xf3e8d7, ochre = 0xc3b09d, shade = 0x958070
const sash = 0x483f39, glass = 0x38424b, slate = 0x484748

// Local z projects south toward West 54th. The upper storeys have a shared plane.
function flat(f, bottom, top, sill, head, windows) {
  const { length, face, box } = f
  panel(f, 0, bottom, length, sill, 0, wall)
  panel(f, 0, head, length, top, 0, wall)
  let start = 0
  for (const [l, r] of windows) {
    panel(f, start, sill, l, head, 0, wall)
    start = r
    for (const x of [l, r]) {
      face([[x,sill,0],[x,head,0],[x,head,-.14],[x,sill,-.14]], ochre)
      const a = x === l ? l - .086 : r
      box(a, sill, 0, a + .086, head, .08, pale)
    }
    for (const y of [sill, head]) face([[l,y,0],[r,y,0],[r,y,-.14],[l,y,-.14]], shade)
    dividedLight(f, l, sill, r, head, -.14, glass, { trim: sash, bars: [
      { rows: 2, z: -.115, half: .036 }, { columns: 1, z: -.11, half: .048 },
    ] })
    box(l-.16,sill-.103,-.02,r+.16,sill,.17,pale)
    box(l-.14,head,0,r+.14,head+.16,.134,ochre)
    box(l-.21,head+.16,0,r+.21,head+.24,.195,pale)
    const x = (l+r)/2
    face([[x-.11,head+.06,.21],[x+.11,head+.06,.21],
      [x+.21,head+.51,.265],[x-.21,head+.51,.265]], pale)
    for (const u of [-.28,-.17,0,.17,.28]) {
      const y = head+.43-Math.abs(u)*.5
      box(x+u-.061,y-.11,.08,x+u+.061,y+.09,.23,ochre)
    }
    box(x-.07,head+.31,.245,x+.07,head+.49,.29,shade)
  }
  panel(f, start, sill, length, head, 0, wall)
}

// Sweep the lower bay over a shallow arc, including the shadow lines under its caps.
function bow(f) {
  const depth = x => .14 + .94 * (1 - ((x-5.01)/2.36)**2)
  const stations = [2.65,2.91,3.12,3.93,4.25,4.53,5.49,5.77,6.09,6.90,7.11,7.37]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i-1], b = stations[i]
    const bent = {face: (points,...args) => f.face(points.map(([x,y,z]) => [x,y,depth(x)+z]),...args)}
    const strip = (y,h,z,c) => panel(bent,a,y,b,h,z,c)
    if ([3,6,9].includes(i)) {
      for (const [y,h] of [[.48,4.51],[6.51,8.81]]) {
        dividedLight(bent,a,y,b,h,-.09,glass,{trim:sash,bars:[
          {rows:2,z:-.06,half:.034},{columns:1,z:-.06,half:.05},
        ]})
        for (const x of [a,b]) bent.face([[x,y,-.09],[x,h,-.09],[x,h,0],[x,y,0]],shade)
        for (const t of [y,h]) bent.face([[a,t,-.09],[b,t,-.09],[b,t,0],[a,t,0]],ochre)
      }
      strip(-.08,.48,0,wall)
      strip(4.51,6.51,0,wall)
      strip(8.81,9.8,0,wall)
    } else {
      strip(-.08,9.8,0,wall)
      for (let j=0;j<4;j++) strip(6.56+j*.58,6.87+j*.58,.018,ochre)
    }
    const profile = [[4.62,0],[4.67,.12],[4.75,.12],[4.78,.02],[4.95,.02],[4.99,.14],
      [5.08,.14],[5.08,0],[6.26,0],[6.26,.15],[6.37,.15],[6.44,0],[9.14,0],
      [9.17,.08],[9.3,.08],[9.31,.17],[9.39,.17],[9.41,.1],[9.62,.1],[9.65,.21],[9.8,.21],[9.8,-1.1]]
    for (let j=1;j<profile.length;j++) {
      const [y,z] = profile[j-1], [h,t] = profile[j]
      if (z === 0 && t === 0) continue
      bent.face([[a,y,z],[b,y,z],[b,h,t],[a,h,t]],t>z ? shade : pale)
    }
  }
  for (const x of [2.65,7.37]) f.face([[x,-.08,0],[x,-.08,.14],[x,9.8,.14],[x,9.8,0]],ochre)
}

function entry(f) {
  const { box } = f
  panel(f,0,-1.38,f.length,6.28,0,wall)
  panel(f,.53,0,2.03,3.89,.03,sash)
  archHead(f,{x:1.28,radius:.75,spring:3.89,segments:24},({fan,band})=>{
    fan(.03,sash)
    band(0,.08,.08,.16,shade)
    band(.08,.16,.23,.16,pale)
    band(.23,.16,.23,0,ochre)
  })
  for (const x of [.30,2.03]) box(x,0,0,x+.23,3.89,.16,pale)
  corniceBands(f,0,2.73,4.8,[[5.02,0,.34,ochre],[5.19,0,.69,pale],
    [5.32,0,.91,shade],[5.49,0,.98,pale],[5.62,0,.89,wall]])
  for (const x of [.22,1.24,2.37]) box(x-.16,4.63,.18,x+.16,5.06,.62,ochre)
  for (let i=0;i<10;i++) {
    const x = .23+.238*i
    box(x-.052,5.62,.69,x+.052,6.17,.80,pale)
    box(x-.092,5.71,.65,x+.092,5.89,.84,ochre)
    box(x-.073,6.03,.67,x+.073,6.13,.82,wall)
  }
  for (const x of [0,2.49]) box(x,5.62,0,x+.18,6.17,.88,wall)
  box(0,6.17,.56,2.7,6.32,.94,pale)
}

export function draw(batch,spec) {
  const [a,b] = spec.ring, f = rowFrame(batch,a,b,-.68)
  const {length:w,face,box} = f
  const rim = spec.ring.map(([x,z]) => [((x-a[0])*15+(z-a[1])*8)*w/289,((z-a[1])*15-(x-a[0])*8)*w/289])
  const at = (i,d) => {
    const [x,z] = rim[3-i]
    return [rim[i][0]+(x-rim[i][0])*d/-z,-d]
  }
  const deck = [at(0,1.94), at(1,1.94), rim[2], rim[3]]
  const top = roofCap(f,deck,19.81,slate)
  for (let i=1;i<4;i++) {
    const j = (i+1)%4
    face([top[i],top[j],[deck[j][0],-1.38,deck[j][1]],[deck[i][0],-1.38,deck[i][1]]],ochre)
  }
  box(.46,19.79,-14.15,4.83,23.85,-11.22,ochre)
  const ridge = [0,1].map(i => [at(i,1.48)[0],20.44,-1.48])
  face([[0,17.8,0],[w,17.8,0],ridge[1],ridge[0]],slate)
  face([ridge[0],ridge[1],top[1],top[0]],slate)
  for (const i of [0,1]) {
    const p = [rim[i][0],-1.38,0]
    face([p,[rim[i][0],17.8,0],ridge[i]],ochre)
    face([p,ridge[i],top[i],[deck[i][0],-1.38,deck[i][1]]],ochre)
  }
  entry(f)
  flat(f,6.28,9.91,6.36,8.1,[[.78,1.69]])
  bow(f)
  flat(f,9.91,13.16,10.02,11.77,[[1.36,2.33],[3.4,4.31],[5.18,6.04]])
  flat(f,13.16,16.56,13.58,15.21,[[1.35,2.24],[3.26,4.13],[5.18,5.99]])
  corniceBands(f,0,w,13.14,[[13.24,0,.105,shade],[13.37,0,.195,pale]])
  for (const x of [.85,2.7,4.57,6.47]) {
    box(x-.117,13.37,0,x+.117,16.18,.123,wall)
    for (const y of [13.38,16.02]) box(x-.21,y,0,x+.21,y+.18,.19,pale)
  }
  corniceBands(f,0,w,16.56,[[16.72,-.03,.24,pale],[17.11,-.03,.19,wall],
    [17.35,-.03,.33,shade],[17.53,-.03,.52,pale],[17.7,-.03,.43,ochre],[17.8,-.03,.56,pale]])
  for (let x=.09;x<w-.06;x+=.18) box(x-.058,17.14,.31,x+.058,17.35,.44,wall)
  for (const x of [1.7,3.61,5.48]) {
    box(x-.71,17.8,-1.27,x+.71,18.46,-.18,slate)
    archHead(f,{x,spring:18.46,radius:.71,rise:.14,segments:12},({fan,band})=>{
      fan(-.18,slate)
      band(0,-.13,.085,-.13,shade)
      band(.085,-.13,.085,-.74,slate)
    })
  }
}
