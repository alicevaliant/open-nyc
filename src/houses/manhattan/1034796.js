import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'
import { rectReveal } from '../../kit/sash.js'
import { roofCap } from '../../kit/roofs.js'

const wall = 0xe1d6c7, pale = 0xf3e8d7, ochre = 0xc3b09d, shade = 0x958070
const frame = 0xbcb7ab, sash = 0x483f39, glass = 0x38424b, slate = 0x484748

// The three heads under the cornice have a shallow segmental brow.
// Below, the paired jamb blocks stop at a straight, stepped lintel.
function hood(f, l, r, head, tier) {
  const x = (l+r)/2
  if (tier === 'upper') {
    const radius = (r-l)/2+.12
    archHead(f,{x, spring:head, radius, rise:.11, segments:8}, ({fan,band}) => {
      fan(.08, wall)
      band(0,.08,0,.19,shade)
      band(0,.19,.13,.19,pale)
      band(.13,.19,.13,0,ochre)
    })
    for (const [a,b,z] of [[x-radius-.13,x-radius,.19],[x-radius,x+radius,.08],[x+radius,x+radius+.13,.19]]) {
      f.face([[a,head,0],[b,head,0],[b,head,z],[a,head,z]],shade)
    }
  } else {
    if (tier === 'middle') {
      for (const a of [l-.28,r]) {
        for (const y of [head-.9,head-.21]) f.box(a,y,-.01,a+.28,y+.22,.14,wall)
      }
    }
    const rise = tier === 'middle' ? .26 : .45
    corniceBands(f,l-.18,r+.18,head,[[head+rise,-.01,.12,wall],[head+rise+.09,-.01,.21,pale]])
  }
  // The key flares into a broader crest on the highest row.
  const half = tier === 'upper' ? .29 : .20
  const h = head + (tier === 'lower' ? .61 : .76)
  const edge = [[x-.09,head+.02,.22],[x+.09,head+.02,.22],[x+half,h,.32],[x-half,h,.32]]
  f.face(edge,pale)
  for (let i=0; i<4; i++) {
    const a = edge[i], b = edge[(i+1)%4]
    f.face([a,b,[b[0],b[1],0],[a[0],a[1],0]], i === 0 ? shade : ochre)
  }
  f.box(x-.104,h-.23,.23,x+.104,h+.075,.36,ochre)
  if (tier !== 'lower') for (const side of [-1,1]) {
    const u = x + side * (half+.04)
    f.box(u-.13,head+.34,-.01,u+.13,head+.57,.18,wall)
    f.box(u-.09,head+.39,.13,u+.09,head+.51,.23,ochre)
  }
}

// Local z projects south toward West 54th. The upper storeys have a shared plane.
function flat(f, bottom, top, sill, head, windows, tier) {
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
    dividedLight(f, l, sill, r, head, -.14, glass, { trim: frame, bars: [
      { rows: 2, z: -.115, half: .046 }, { columns: 1, z: -.11, half: .058 },
    ] })
    box(l-.16,sill-.103,-.02,r+.16,sill,.17,pale)
    hood(f, l, r, head, tier)
  }
  panel(f, start, sill, length, head, 0, wall)
}

// Four courses of projecting, rough-faced blocks on each of the bow's piers.
// One muted field stands in for the carved surface, not a pattern of cuts.
function pier(f, l, r) {
  for (let j = 0; j < 4; j++) {
    const y = 6.52 + j * .55
    rectReveal(f, l, y, r, y+.33, { from: 0, to: .12, color: wall, light: [.6,.83,1,.74] })
    panel(f, l, y, r, y+.33, .12, pale)
    panel(f, l+.055, y+.055, r-.055, y+.275, .135, ochre)
  }
}

// Sweep the lower bay over a shallow arc, including the shadow lines under its caps.
function bow(f) {
  const depth = x => .14 + .94 * (1 - ((x-5.01)/2.36)**2)
  const stations = [2.65,2.91,3.12,3.93,4.25,4.53,5.49,5.77,6.09,6.90,7.11,7.37]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i-1], b = stations[i]
    const bent = {face: (points,...args) => f.face(points.map(([x,y,z]) => [x,y,depth(x)+z]),...args)}
    const strip = (y,h,z,c) => panel(bent,a,y,b,h,z,c)
    if (i % 3 === 0) {
      for (const [y,h] of [[.48,4.51],[6.51,8.81]]) {
        dividedLight(bent,a,y,b,h,-.09,glass,{trim:y > 6 ? frame : sash,bars:[
          {rows:2,z:-.06,half:y > 6 ? .047 : .034},{columns:1,z:-.06,half:.05},
        ]})
        for (const x of [a,b]) bent.face([[x,y,-.09],[x,h,-.09],[x,h,0],[x,y,0]],shade)
        for (const t of [y,h]) bent.face([[a,t,-.09],[b,t,-.09],[b,t,0],[a,t,0]],ochre)
      }
      strip(-.08,.48,0,wall)
      strip(4.51,6.51,0,wall)
      strip(8.81,9.8,0,wall)
    } else {
      strip(-.08,9.8,0,wall)
      // Two facets between windows share a single pier.
      if (i % 3 === 2) pier(bent,stations[i-2],b)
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

// The bracket below the rail dips in two lobes around the arch crown.
// Retain the broad silhouette and the projecting lip, not the carving.
function bracket({ face, box }) {
  const contour = [[0,4.86],[.27,4.78],[.5,4.84],[.66,4.97],[.79,4.96],[.92,4.99]]
  for (const side of [-1, 1]) {
    let prev
    for (const [dx, y] of contour) {
      const x = 1.31 + dx * side
      const z = .79 - dx * dx * .18
      const section = [[x,y,0],[x,y,z-.31],[x,y+.1,z-.19],[x,5.1,z-.09],
        [x,5.19,z],[x,5.25,z-.02],[x,5.29,0]]
      if (prev) for (let i=1; i<section.length; i++) {
        const color = [shade,wall,ochre,shade,pale,wall][i-1]
        face([prev[i-1],prev[i],section[i],section[i-1]], color)
      }
      prev = section
    }
    const x = 1.31 + side * 1.04
    box(x-.13,4.88,0,x+.13,5.24,.56,ochre)
    box(x-.16,5.05,.43,x+.16,5.24,.66,wall)
  }
}

function balcony(f) {
  bracket(f)
  // The rail and the projecting lip beneath the feet bow out together.
  const offset = x => .16 * (.35 ** 2 - (x-1.35) ** 2)
  const stations = [0,.23,.58,1,1.35,1.7,2.12,2.47,2.7]
  function sweep(profile) {
    let prev
    for (const x of stations) {
      const section = profile.map(([y,z]) => [x,y,z === 0 ? 0 : z + offset(x)])
      if (prev) for (let i=1; i<section.length; i++) {
        f.face([prev[i-1],prev[i],section[i],section[i-1]], profile[i][2])
      }
      if (x === 0 || x === 2.7) {
        for (let i=2; i<section.length-1; i++) f.face([section[0],section[i-1],section[i]],wall)
      }
      prev = section
    }
  }
  sweep([[5.22,0],[5.22,.82,shade],[5.31,.94,ochre],[5.4,.94,wall],
    [5.43,1,shade],[5.5,1,pale],[5.54,.9,wall],[5.62,.9,wall],[5.62,0,pale],[5.22,0,wall]])
  sweep([[6.17,.59],[6.17,.9,shade],[6.24,.94,wall],[6.32,.94,pale],[6.32,.59,pale],[6.17,.59,wall]])
  for (const x of [0,2.47]) f.box(x,5.62,0,x+.23,6.17,.65,wall)
  const profile = [[5.62,.083],[5.69,.054],[5.77,.106],[5.84,.106],
    [5.96,.046],[6.09,.048],[6.17,.085]]
  for (let i=0; i<9; i++) {
    const x = .41 + .235*i
    turned(f,x,.75+offset(x),{ profile, color: pale, segments: 6 })
  }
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
  balcony(f)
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
  flat(f,6.28,9.91,6.36,8.1,[[.78,1.69]], 'lower')
  bow(f)
  flat(f,9.91,13.16,10.02,11.77,[[1.36,2.33],[3.4,4.31],[5.18,6.04]], 'middle')
  flat(f,13.16,16.56,13.58,15.21,[[1.35,2.24],[3.26,4.13],[5.18,5.99]], 'upper')
  corniceBands(f,0,w,13.14,[[13.24,0,.105,shade],[13.37,0,.195,pale]])
  for (const x of [.85,2.7,4.57,6.47]) {
    box(x-.117,13.37,0,x+.117,16.18,.123,wall)
    box(x-.21,13.38,0,x+.21,13.56,.19,pale)
    corniceBands(f,x-.25,x+.25,15.96,[[16.08,-.01,.17,ochre],[16.28,-.01,.23,pale],
      [16.56,-.01,.15,wall]])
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
