import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xe2c394, light = 0xf4dfb4, clay = 0x974f3e, red = 0x753b37
const glass = 0x25323c, dark = 0x352420, copper = 0x74aca0, slate = 0x626564

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  face([[x,y,z], [x+w,y,z], [x+w,y+h,z], [x,y+h,z]], color, kind)
}

// A fan with an independent projecting ring of wedge stones.
function arch(f, x, base, spring, r, z, fill = glass, edge = clay, trim = 0.1) {
  panel(f, x-r, base, 2*r, spring-base, z, fill)
  const at = (i, radius, depth) => [x + radius*Math.cos(i*Math.PI/16),
    spring + radius*Math.sin(i*Math.PI/16), depth]
  for (let i = 0; i < 16; i++) {
    f.face([[x,spring,z], at(i,r,z), at(i+1,r,z)], fill)
    const a = at(i,r,z+0.12), b = at(i+1,r,z+0.12)
    f.face([a, b, at(i+1,r+trim,z+0.12), at(i,r+trim,z+0.12)], i%2 ? edge : light)
    f.face([at(i,r,z), at(i+1,r,z), b, a], red)
  }
  for (const l of [x-r-trim,x+r]) f.box(l,base,z-0.01,l+trim,spring,z+0.12,edge)
}

function taper({ face }, x, y, z, a, b, top, r, color, sides = 4) {
  const at = (i, w, d, h) => {
    const angle = (2*i+1)*Math.PI/sides
    return [x+w*Math.sin(angle)/Math.cos(Math.PI/sides), h, z+d*Math.cos(angle)/Math.cos(Math.PI/sides)]
  }
  for (let i = 0; i < sides; i++) {
    const p = [at(i,a,b,y), at(i+1,a,b,y), at(i+1,r,r,top)]
    if (r) p.push(at(i,r,r,top))
    face(p,color,0,0.77+0.23*Math.cos(2*i*Math.PI/sides))
  }
}

function roof(f, ring) {
  const { box, face } = f
  const [[a,b],[u,v]] = ring, k = TILE/4096/Math.hypot(u-a,v-b)
  const plan = ring.map(([x,z]) => [k*((x-a)*(u-a)+(z-b)*(v-b)),k*((z-b)*(u-a)-(x-a)*(v-b))])
  const at = (i,h) => [plan[i][0], h, plan[i][1]]
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i+=3) face(tris.slice(i,i+3).map(j=>at(j,5.34)), slate, 5)
  for (let i=0; i<plan.length; i++) {
    const j = (i+1)%plan.length
    face([at(i,-0.65),at(j,-0.65),at(j,5.34),at(i,5.34)],stone)
  }
  // Rear service roofs and the apse below the long ridge.
  box(-8.46,5.3,-33.7,-3.7,8.33,-19.6,0xbd8967)
  box(14.6,5.27,-40.87,24.21,8.49,-31.78,0xbd8967)
  box(14.1,5.28,-32,18.5,10.9,-25.25,0xb88b6d)
  box(1.86,5.31,-39.56,10.75,14.62,-34,stone)
  box(4,5.3,-41.02,8.75,14.58,-39.24,stone)
  taper(f,6.25,14.62,-37.55,4.47,3.49,16.44,0,slate)
  const ridge = (d,i) => [5.1+0.02*d+i*9.01,17.32-0.593*Math.abs(i)*9.01,-d]
  for (const i of [-1,1]) {
    face([ridge(4.25,0),ridge(4.25,i),ridge(35.4,i),ridge(35.4,0)],slate,5)
    const a = ridge(4.25,i), b = ridge(35.4,i)
    face([a,b,[b[0],5.3,b[2]],[a[0],5.3,a[2]]],0xd2a97c)
  }
  for (const d of [4.25,35.4]) {
    const a = ridge(d,-1), b = ridge(d,1)
    face([a,b,ridge(d,0)],stone)
    panel(f,a[0],5.3,b[0]-a[0],a[1]-5.3,-d,stone)
  }
  box(4.76,16,-22.76,6.24,20.32,-21.26,red)
  taper(f,5.5,20.32,-22.01,0.94,0.94,24.25,0,copper,8)
}

function tower(f) {
  const { box } = f
  box(1.23,5.31,-6.13,8.4,18.63,-0.92,stone)
  for (const h of [7.27,12.32,15.43,18.54]) box(1.12,h,-6.17,2.27,h+0.14,-0.77,clay)
  box(2.23,5.32,-1.17,8.33,19.32,0.06,stone)
  box(2.32,19.02,-5.37,7.99,23.44,0,stone)
  for (const [y,l,r] of [[15.57,2,8.57],[19.6,1.8,8.48],[23.65,2.05,8.22],[27.1,2.23,8.04]]) {
    box(l+0.16,y-0.53,-5.42,r-0.16,y-0.21,0.28,red)
    box(l,y-0.22,-5.52,r,y,0.43,clay)
    box(l-0.03,y-0.26,0.34,r+0.03,y-0.18,0.48,light)
    for (let i=1; i<=13; i++) {
      const x = l+i*(r-l)/14
      box(x-0.07,y-0.64,0.15,x+0.07,y-0.37,0.33,clay)
    }
  }
  for (let y=15.9; y<23; y+=0.51) for (const x of [2.31,7.16]) box(x,y,0,x+0.82,y+0.11,0.13,clay)
  // Oval relief below the triple opening.
  panel(f,3.38,15.6,3.76,3.22,0.09,0xbf8471)
  for (let i=0; i<28; i++) {
    const at = (j,r) => [5.27+r*Math.cos(j*Math.PI/14),16.92+1.25*r*Math.sin(j*Math.PI/14),0.2]
    f.face([at(i,0.88),at(i+1,0.88),at(i+1,1.14),at(i,1.14)], i%2 ? clay : red)
    f.face([[5.27,16.92,0.2],at(i,0.88),at(i+1,0.88)],0x798481)
  }
  box(5.18,16.51,0.21,5.33,17.93,0.26,light)
  box(4.84,17.32,0.26,5.68,17.46,0.29,light)
  arch(f,5.16,19.61,20.95,1.11,0.03,0xb78460,light,0.18)
  for (const i of [-1,0,1]) arch(f,5.16+i*0.73,19.62,i===0?21.47:20.82,0.29,0.17,dark,light,0.074)
  // Open sides at the top stage; the central double arch sits forward of the spire.
  for (const z of [-5.26,-0.44]) for (const x of [2.48,7.25]) {
    box(x,23.64,z,x+0.48,26.68,z+0.48,light)
    taper(f,x+0.24,27.1,z+0.24,0.18,0.18,27.96,0,red)
  }
  box(4.26,23.57,-0.63,6.02,26.68,0.06,stone)
  arch(f,5.14,23.65,25.12,0.63,0.08,dark,clay,0.12)
  box(5.09,23.63,0.09,5.19,25.72,0.24,light)
  taper(f,5.14,27.1,-0.03,1.04,0.56,27.76,0,red)
  taper(f,5.13,23.46,-2.56,1.94,1.94,41.14,0,copper,8)
  box(5.05,40.56,-2.66,5.21,42.47,-2.46,red)
  box(4.51,41.94,-2.62,5.75,42.1,-2.41,red)
}

function portals(f) {
  const { box, face } = f
  // Recessed shoulders carry the tall lights above the outer doors.
  for (const left of [true,false]) {
    const edge = left ? -4 : 14.4, dir = left ? 1 : -1
    const l = left ? edge : 8.34, r = left ? 2.18 : edge
    box(l,5.3,-5.45,r,11.78,-4.12,stone)
    box(l-0.09,11.42,-4.35,r+0.09,11.86,-3.73,red)
    box(l-0.14,11.73,-4.34,r+0.14,11.97,-3.65,clay)
    for (let i=0; i<5; i++) {
      const a = edge+dir*(i+0.48), b = edge+dir*(i+1.5), y = 12+i*0.71
      face([[a,11.89,-4.03],[b,11.89,-4.03],[b,y+0.71,-4.03],[a,y,-4.03]],stone)
      face([[a,y,-4.02],[b,y+0.71,-4.02],[b,y+0.86,-4.02],[a,y+0.15,-4.02]],clay)
    }
    for (let i=0; i<5; i++) {
      const a = edge+dir*(i+0.5), b = a+dir
      const y = 11.93+0.61*i+0.14*Math.sin(i*2.4)
      const h = 11.93+0.61*(i+1)+0.14*Math.sin((i+1)*2.4)
      face([[a,y,-3.98],[b,h,-3.98],[b,h+0.2,-3.98],[a,y+0.2,-3.98]],red)
      if (i===0 || i===3) taper(f,a,y,-4,0.15,0.2,y+1.13,0,clay)
    }
    const door = edge+1.79*dir
    for (const x of [door,door+dir*3.23]) {
      arch(f,x,5.84,9.16,0.76,-4.06,glass,red)
      box(x-0.03,5.83,-4.05,x+0.03,9.89,-4,dark)
      for (let i=0; i<3; i++) panel(f,x-0.76,6.9+i*1.02,1.52,0.04,-3.99,dark)
    }
    const z = left ? -2.24 : -2.19
    box(door-1.28,0,z-1.1,door+1.28,5.44,z,stone)
    panel(f,door-0.79,1.77,1.58,3.05,z+0.04,dark)
    box(door-1.34,5.1,z-0.25,door+1.34,5.47,z+0.33,clay)
    for (let i=1; i<=10; i++) box(door-1,0,z,door+1,i*0.18,z+(11-i)*0.31,0xb5a795)
    const bay = left ? 1.11 : 9.94
    box(bay-1.39,2.4,-4.33,bay+1.39,6.03,-0.04,stone)
    box(bay-1.58,5.91,-3.86,bay+1.58,6.13,0.18,clay)
    taper(f,bay,6.13,-1.7,1.57,1.85,7.65,0,copper)
    arch(f,bay,3.23,5.21,0.27,0.02,glass,red,0.06)
    // Statues are indicated only by light relief against dark backing.
    for (const [x,y,z0] of [[bay,3.27,0.16],[left ? 2.6 : 8.0,8.48,0.37]]) {
      box(x-0.27,y-0.17,z0-0.35,x+0.27,y,z0+0.17,red)
      taper(f,x,y,z0,0.21,0.14,y+1.44,0.12,light,8)
      box(x-0.12,y+1.43,z0-0.1,x+0.12,y+1.75,z0+0.1,light)
    }
  }
  for (const y of [7.27,12.32]) box(2.21,y,-0.1,8.34,y+0.12,0.09,clay)
  arch(f,5.3,7.37,12.22,1.31,0.13,0x899ca0,light,0.14)
  panel(f,4.03,7.38,2.54,0.93,0.16,0x50423b)
  for (let i=0; i<6; i++) arch(f,4.26+0.418*i,7.41,7.96,0.146,0.18,dark,light,0.04)
  face([[4.85,9.78,0.18],[5.68,9.84,0.18],[5.41,11.77,0.18],[5.13,11.77,0.18]],0x603e36)
  for (const i of [-1,1]) face([[5.29,11.51,0.2],[5.29+i*0.87,11.99,0.2],
    [5.29+i*0.8,11.74,0.2],[5.29,11.12,0.2]],0x745647)
  arch(f,5.28,11.6,11.9,0.19,0.23,0xe5bb83,0xddbe73,0.05)
  box(5.24,13.88,0.1,5.36,14.62,0.21,red)
  box(5.03,14.34,0.11,5.57,14.42,0.22,red)

  // Raised portico: landing, paired parapets with basement openings, and handrails.
  arch(f,5.3,2.45,4.26,1.19,0.08,dark,red,0.16)
  for (const x of [4.76,5.84]) panel(f,x-0.45,2.52,0.9,1.85,0.104,0x513027)
  for (const x of [3.54,7.06]) {
    box(x-0.19,2.54,-0.16,x+0.19,5.72,1.21,light)
    for (const y of [2.52,5.4]) box(x-0.29,y,0.64,x+0.29,y+0.29,1.31,red)
  }
  box(3.14,5.62,-0.13,7.46,6.11,1.42,clay)
  face([[3.05,6.11,1.43],[7.55,6.11,1.43],[5.3,7.32,1.43]],red)
  for (const x of [3.05,7.55]) face([[x,6.11,-0.06],[x,6.11,1.43],
    [5.3,7.32,1.43],[5.3,7.32,-0.06]],clay)
  face([[3.48,6.17,1.45],[7.12,6.17,1.45],[5.3,7.14,1.45]],0x3b4654)
  for (const l of [-0.81,6.72]) {
    box(l,-0.6,-0.19,l+4.69,2.71,2.82,0xcfb49e)
    box(l-0.07,2.66,-0.08,l+4.76,2.91,2.88,clay)
    panel(f,l+0.59,0.26,1.52,1.69,2.84,dark)
    for (let i=1; i<6; i++) box(l+0.58+i*0.25,0.26,2.85,l+0.62+i*0.25,1.95,2.9,slate)
  }
  for (let i=1; i<=14; i++) box(3.84,-0.43,0,6.77,2.52*i/14,4.3-i*0.265,0xbaa38e)
  for (const x of [3.94,5.28,6.64]) {
    for (const i of [1,7,14]) box(x-0.03,2.52*i/14,4.19-i*0.265,x+0.03,2.52*i/14+0.84,4.25-i*0.265,slate)
    face([[x,1.01,3.96],[x,3.35,0.51],[x,3.42,0.51],[x,1.08,3.96]],slate)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  roof(f,spec.ring)
  tower(f)
  portals(f)
}
