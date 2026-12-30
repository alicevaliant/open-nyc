import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Calvary Church. Park Avenue South is z = 0, East 21st is on the right.
const ashlar = 0x99695d, coping = 0xbc8a77, shadow = 0x593e42, iron = 0x322934
const slate = 0x87919e, trim = 0xb9b7ae, grade = -0.68

function strip(f, x, y, u, v, z, width, color) {
  const scale = 0.5 * width / Math.hypot(x - u, v - y)
  const a = (v - y) * scale, b = (x - u) * scale
  f.face([[x - a, y - b, z], [u - a, v - b, z], [u + a, v + b, z], [x + a, y + b, z]], color)
}

function arch(f, x, foot, head, w, door = false) {
  const { face, box } = f
  const rise = w * (door ? 0.72 : 0.83), y = head - rise, r = w / 2
  const curve = (i, t, z) => {
    const s = i / 6 - 1
    return [x + (r + t) * s * (1.64 - 0.64 * Math.abs(s)), y + (rise + t * 1.1) * (1 - Math.abs(s)), z]
  }
  const pane = door ? 0x9b3652 : 0x374053
  face([[x-r,foot,0.024],[x+r,foot,0.024],[x+r,y,0.024],[x-r,y,0.024]], pane, door ? 0 : 9.375)
  for (let i = 0; i < 12; i++) face([[x,y,0.024],curve(i,0,0.024),curve(i+1,0,0.024)], pane, door ? 0 : 9.375)
  const rings = door ? [[0,0.09,0.19,iron],[0.09,0.23,0.32,shadow],[0.23,0.36,0.44,coping],[0.36,0.48,0.49,ashlar]]
    : [[0,0.07,0.12,iron],[0.07,0.14,0.2,coping]]
  let depth = 0.023
  for (const [a,b,z,c] of rings) {
    for (let i = 0; i < 12; i++) {
      face([curve(i,a,depth),curve(i+1,a,depth),curve(i+1,a,z),curve(i,a,z)],shadow)
      face([curve(i,a,z),curve(i+1,a,z),curve(i+1,b,z),curve(i,b,z)],c)
      if (b === rings.at(-1)[1]) face([curve(i,b,z),curve(i+1,b,z),curve(i+1,b,0),curve(i,b,0)],ashlar)
    }
    for (const s of [-1,1]) {
      const left = x + s * r + (s < 0 ? -b : a)
      box(left,foot,0,left+b-a,y,z,c)
      if (door) box(left-0.02,y-0.12,z-0.08,left+b-a+0.02,y,z+0.03,coping)
    }
    depth = z
  }
  if (door) {
    box(x-0.026,foot,0.025,x+0.026,y,0.06,iron)
    const corner = r + 0.51
    const peak = head + 1.03
    for (const s of [-1,1]) {
      const a0 = [x+s*corner,y+0.07,0.52], a1 = [x,peak,0.52]
      face([a0,a1,[x,peak,0],[x+s*corner,y+0.07,0]],coping)
      face([a0,a1,[x,head+0.55,0.4]],ashlar)
      for (const level of [foot+0.28,y-0.17]) strip(f,x+s*r,level,x+s*0.21,level,0.065,0.07,iron)
      const a = x+s*0.13
      box(a-0.035,foot+0.91,0.027,a+0.035,foot+1.2,0.125,iron)
      strip(f,x+s*(r+0.51),y-0.05,x,head+0.91,0.51,0.18,shadow)
      strip(f,x+s*(r+0.51),y+0.07,x,head+1.03,0.52,0.09,coping)
    }
    for (let i=0;i<3;i++) box(x-r-0.57,-0.18,0,x+r+0.57,foot*(3-i)/3,0.68+i*0.29,0x886f65)
  } else {
    for (let i=1;i<=3;i++) {
      const h = foot+(y-foot)*i/3
      strip(f,x-r,h,x+r,h,0.043,0.062,iron)
    }
    box(x-r-0.17,foot-0.12,0,x+r+0.17,foot,0.26,coping)
  }
}

function rose(f, x, h, radius) {
  const p = (i,r,z) => [x + r*Math.cos(i*Math.PI/12), h + r*Math.sin(i*Math.PI/12), z]
  for (let i=0;i<24;i++) {
    f.face([[x,h,0.025],p(i,radius,0.025),p(i+1,radius,0.025)],0x302638,9.375)
    for (const [a,b,d,z,c] of [[0.19,0.25,0.1,0.1,coping],[radius, radius+0.06,0.022,0.18,shadow],
      [radius+0.06,radius+0.19,0.18,0.18,coping],[radius+0.19,radius+0.2,0.18,0,ashlar]]) {
      f.face([p(i,a,d),p(i+1,a,d),p(i+1,b,z),p(i,b,z)],c)
    }
    if (!(i%2)) {
      const [u,v] = p(i,radius*0.71,0)
      strip(f,x,h,u,v,0.084,0.052,0xb28b81)
      for (const s of [-1,1]) {
        const [l,b] = p(i+s,radius,0)
        strip(f,u,v,l,b,0.085,0.043,0xb28b81)
      }
    }
  }
}

function gable(f, x, half, top, depth, base = 10.92) {
  const peak = [x,top,0]
  f.face([[x-half,base,0],[x+half,base,0],peak],ashlar)
  for (const s of [-1,1]) {
    const pt = (t,z,drop=0) => [x+s*t*half, top+(base-top)*t-drop,z]
    f.face([pt(0,0),pt(1,0),pt(1,-depth),pt(0,-depth)],slate,5)
    f.face([pt(0,0.22),pt(1,0.22),pt(1,0.22,0.34),pt(0,0.22,0.34)],coping)
    f.face([pt(0,0.22),pt(1,0.22),pt(1,0),pt(0,0)],trim)
    // Stepped corbels under both rakes.
    for(let i=1;i<13;i++) {
      const [u,h] = pt(i/14,0,0.28)
      f.box(u-0.102,h-0.26,0,u+0.102,h+0.04,0.15,shadow)
      f.box(u-0.122,h-0.1,0.12,u+0.122,h,0.18,coping)
    }
  }
  f.face([[x-half,base,-depth],[x+half,base,-depth],[x,top,-depth]],ashlar)
}

function roof(f) {
  // Crossed roofs, with a change to a steep fall above each aisle.
  function run(profile, a, b, cross, drift) {
    const point = ([u,h],t) => cross ? [t,h,-u-drift*t] : [u+drift*t,h,-t]
    for (let i=1;i<profile.length;i++) {
      const p=profile[i-1],q=profile[i]
      f.face([point(p,a),point(q,a),point(q,b),point(p,b)],slate,5,i<=2?0.91:1.06)
      for (const t of [a,b]) f.face([point(p,t),point(q,t),point([q[0],10.8],t),point([p[0],10.8],t)],ashlar)
    }
  }
  run([[0,10.9],[2.55,15.1],[10.03,18.61],[17.34,15.18],[19.59,10.9]],3.3,39.78,false,0.021)
  run([[19.38,10.91],[22.31,15.1],[27.62,18.58],[32.95,15.1],[35.43,10.91]],-4.35,25.18,true,-0.015)
  // Surviving south tower stump and the small vent cap.
  function drum(radius, y, h, color, n) {
    const p = (i,v) => [16.81 + radius*Math.cos(i*2*Math.PI/n),v,-3.47+radius*Math.sin(i*2*Math.PI/n)]
    for(let i=0;i<n;i++) {
      f.face([p(i,y),p(i+1,y),p(i+1,h),p(i,h)],color,0,0.9+0.15*Math.sin(i))
      f.face([[16.81,h,-3.47],p(i,h),p(i+1,h)],slate,5)
    }
  }
  drum(2.61,11,18.13,0xb57d69,6)
  drum(2.7,18.1,18.25,iron,6)
  drum(1.04,18.25,19.32,0x4a545b,12)
}

export function draw(m,spec) {
  const { ring }=spec
  const edge = i => rowFrame(m,ring[i],ring[(i+1)%ring.length],grade)
  const front=edge(0), side=edge(1), wing=edge(3)
  const coordinates = ring.flat(), triangles = earcut(coordinates)
  const vertices=ring.map(([x,z])=>m.vertex(x*TILE/4096,10.9+grade,z*TILE/4096,slate,1,5))
  for(const i of triangles) m.indices.push(vertices[i])
  for(let i=0;i<ring.length;i++) {
    const {face,length:w,box}=edge(i)
    face([[0,-0.56,0],[w,-0.56,0],[w,10.92,0],[0,10.92,0]],ashlar,0,i===0?1:0.87)
    if (i !== 0) box(0,10.74,-0.1,w,10.91,0.12,shadow)
    if(i!==0) {
      box(0,1.86,0,w,2,0.19,coping)
      box(0,0,0,w,0.59,0.12,shadow)
    }
  }
  roof(front)
  for(const [x,w,top,r,h,door] of [[3.05,3.05,17.05,0.82,11.96,4.17],[9.91,3.81,19.26,1.18,14.02,4.76],[16.53,2.91,17.05,0.82,11.96,4.17]]) {
    gable(front,x,w,top,4.22)
    rose(front,x,h,r)
    arch(front,x,0.49,door,x===9.91?2.42:1.8,true)
  }
  for(const [x,head,w] of [[2.2,10.59,1.06],[3.96,10.59,1.06],[7.57,11.68,1.35],[9.91,12.07,1.48],[12.21,11.68,1.35],[15.6,10.59,1.06],[17.42,10.59,1.06]]) {
    arch(front,x,5.19,head,w)
  }
  for(const x of [0.31,6.08,13.72,19.17]) {
    for (let j=0;j<24;j++) {
      const h=0.22+j*0.48
      front.face([[x-0.322,h,0.56],[x+0.322,h,0.56],[x+0.322,h+0.2,0.56],[x-0.322,h+0.2,0.56]],0xaa7864)
    }
    front.box(x-0.32,-0.4,0,x+0.32,11.8,0.55,ashlar)
    for(const y of [0.52,2,4.84,7.12,10.86,11.72]) front.box(x-0.37,y,0,x+0.37,y+0.13,0.62,coping)
  }
  // East 21st: smaller paired lights next to the corner gable, then long bays.
  gable(side,3.03,3,16.95,4.1)
  rose(side,3.03,11.97,0.79)
  for(const x of [2.21,3.88,7.77,11.85,15.84,18.38]) arch(side,x,2.19,x<5?9.72:9.55,x<5||x>18?0.91:1.36)
  for(const x of [0.42,5.91,9.86,13.87,17.51]) {
    side.box(x-0.25,-0.23,0,x+0.25,10.91,0.31,ashlar)
    side.box(x-0.29,10.78,0,x+0.29,10.99,0.36,coping)
  }
  for(let i=0;i<30;i++) side.box(6.18+i*0.43,10.34,0,6.32+i*0.43,10.75,0.21,shadow)
  const returnWall=edge(2)
  for (const x of [1.36,3.89]) arch(returnWall,x,2.27,9.34,1.27)
  for(const x of [2.72,4.73,10.91,13.12]) arch(wing,x,2.23,9.55,1.14)
}
