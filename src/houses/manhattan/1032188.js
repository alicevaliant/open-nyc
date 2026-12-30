import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// West-Park: the long side is on 86th. Here d runs north, along Amsterdam.
const brown = 0x804c3c, band = 0x96583d, red = 0xad7051, dark = 0x57382e
const slate = 0x555455, copper = 0x61736a, glass = 0x484550, shadow = 0x382b2a

function envelope({ face, box, length }, { ring, fit }) {
  const [a, b] = ring
  const u = (b[0] - a[0]) / length, v = (b[1] - a[1]) / length
  const plan = ring.map(([x,z]) => {
    const k = (TILE/4096)**2
    return [k*((x-a[0])*u + (z-a[1])*v), k*((x-a[0])*v - (z-a[1])*u)]
  })
  const lift = ([x,d], y) => [x,y,-d]
  const { eave, ridge, wing, spire } = fit
  const cap = earcut(plan.flat())
  for (let i = 0; i < cap.length; i += 3) face(cap.slice(i,i+3).map(j => lift(plan[j], eave)), slate, 5)
  for (const [i,p] of plan.entries()) {
    const q = plan[(i+1)%plan.length]
    face([lift(p,-1.36),lift(q,-1.36),lift(q,eave),lift(p,eave)], brown, 0, i === 7 ? 0.81 : 1)
  }
  // Sanctuary ridge and a flat shoulder against the north party wall.
  const gable = x => [[x,eave,0],[x,ridge,-11.4],[x,eave,-22.6]]
  const roof = (a,b) => face([a[0],a[1],b[1],b[0]], slate, 5)
  for (const x of [0,28.2]) face(gable(x), brown, 0, 0.86)
  for (const i of [0,1]) roof(gable(0).slice(i), gable(28.2).slice(i))
  box(-0.08,9.54,-22.64,5.35,16.36,-16.6,brown)
  box(-0.17,16.26,-22.66,5.4,16.45,-16.6,slate,5)
  box(26.18,14,-13,27.62,23.28,-9,brown)
  box(26,23.26,-13.2,27.8,23.56,-8.8,dark)
  // Projecting cross gables in front of two quite different roof pitches.
  function cross(l,x,r,y,h,d,z=0) {
    const end = t => [[l,y,t],[x,h,t],[r,y,t]]
    for (const t of [z,-d]) face(end(t), brown)
    for (const i of [0,1]) {
      roof(end(z).slice(i),end(-d).slice(i))
      const [p,q] = end(z+0.1).slice(i)
      face([p,q,[q[0],q[1]+0.16,q[2]],[p[0],p[1]+0.16,p[2]]], red)
    }
  }
  cross(8.68,14.9,21.12,eave,16.59,7,0.01)
  // Eastern wing has a lower south gable and a high transverse roll behind it.
  box(27.15,9.56,-25.73,38.02,13.35,0,0x774839)
  cross(28.2,32.48,36.76,13.35,17.64,4.6,0.015)
  box(27.1,13.32,-25.7,38,16.84,-2.9,brown)
  cross(27.1,32.54,38.02,16.84,wing,25.7,-3.06)
  const hip = (d,y) => [[27.2,y,-d],[38,y,-d]]
  roof(hip(0,13.35),hip(4.8,20.32))
  roof(hip(4.8,20.32),hip(8,16.85))
  for (const x of [27.2,38]) face([[x,13.35,0],[x,20.32,-4.8],[x,13.35,-8]], brown)
  // Bell tower and smaller eastern turret.
  box(-0.05,9.58,-5.36,5.2,30.7,0.02,0x764436)
  box(24.23,9.58,-4.06,28.15,17,0.03,brown)
  function peak(x,d,y,h,r,t) {
    const ring = (r,y) => [[x-r,y,r-d],[x+r,y,r-d],[x+r,y,-r-d],[x-r,y,-r-d]]
    const a = ring(r,y), b = ring(t,h)
    for (let i=0; i<4; i++) {
      const j = (i+1)%4
      face([a[i],a[j],b[j],b[i]], 0x674646,5,0.76+i*0.08)
    }
    face(b,slate,5)
  }
  peak(2.55,2.66,30.68,spire,2.78,0.61)
  peak(26.19,1.99,16.99,20.83,2.15,0.1)
}

// The same belfry lights and engaged shafts turn the street corner.
function elevation(frame, west = false, off = 0) {
  const turn = ([x,y,z]) => west ? [-z+off,y,-x] : [x,y,z+off]
  const face = (points,...args) => frame.face(points.map(turn), ...args)
  const box = (l,b,z,r,h,t,c) => west ? frame.box(off-t,b,-r,off-z,h,-l,c) : frame.box(l,b,z+off,r,h,t+off,c)
  const flat = (l,b,r,h,z,c,k=0) => face([[l,b,z],[r,b,z],[r,h,z],[l,h,z]], c,k)
  function arch(x,b,h,r,width,clear=true,round=false) {
    const s = h-r, n = r>1 ? 16 : 8, foot = round ? b+r : b
    const arc = (i,R,z) => [x+R*Math.cos(i*Math.PI/n),s+R*Math.sin(i*Math.PI/n),z]
    const kind = clear ? 9.375 : 0, tint = clear ? glass : shadow
    if (!round) flat(x-r,b,x+r,s,0.047,tint,kind)
    for (let i=0; i<(round ? 2*n : n); i++) {
      face([[x,s,0.047],arc(i,r,0.047),arc(i+1,r,0.047)],tint,kind)
      face([arc(i,r,0.04),arc(i+1,r,0.04),arc(i+1,r,0.22),arc(i,r,0.22)],dark)
      const R = r+width
      face([arc(i,r,0.22),arc(i+1,r,0.22),arc(i+1,R,0.22),arc(i,R,0.22)],i%2 ? band : red)
      face([arc(i,R,0.22),arc(i+1,R,0.22),arc(i+1,R,0),arc(i,R,0)],brown)
    }
    if (!round) for (const a of [x-r-width*0.59,x+r+width*0.59]) {
      const w = width*0.5
      box(a-w,foot,0,a+w,s,0.2,band)
      box(a-w*1.4,s-width*0.6,0,a+w*1.4,s,0.26,red)
      flat(a-w*0.5,foot,a,s-width*0.6,0.215,red)
    }
    if (clear && r>0.55) {
      flat(x-0.042,b,x+0.042,h,0.074,shadow)
      for (let y=b+1.06;y<s+0.25;y+=1.09) {
        const w = round ? Math.sqrt(r*r-(s-y)**2) : r
        flat(x-w,y,x+w,y+0.075,0.076,shadow)
      }
    }
  }
  function course(l,r,h,t=0.15) { box(l,h-t,-0.05,r,h,0.27,red) }
  function tower() {
    const w = west ? 5.36 : 5.2
    const m = w/2
    for (const y of [11.18,11.42,12.93,13.2,24.94,25.58,26.13,29.58,30.52]) course(0,w,y)
    for (let i=0; i<50; i++) {
      const y = 0.43+i*0.59
      for (const x of [0,w-0.88]) flat(x,y,x+0.88,y+0.029,0.032,dark)
    }
    for (const x of [m-0.54,m+0.54]) {
      flat(x-0.34,7.86,x+0.34,8.72,0.05,shadow)
      arch(x,13.3,22.85,0.415,0.38,false)
      flat(x-0.3,13.46,x+0.29,22.19,0.09,band)
      for (const offset of [-0.22,0.08]) {
        box(x+offset,13.3,0.07,x+offset+0.145,22.28,0.25,red)
        box(x+offset-0.033,22.1,0.18,x+offset+0.18,22.32,0.29,band)
      }
    }
    course(m-1,m+1,7.86)
    for (const x of [m-0.84,m,m+0.84]) arch(x,26.28,28.55,0.325,0.16,false)
    for (let i=0; i<7; i++) box(0.72+i*0.56,29.1,0.01,1.02+i*0.56,29.5,0.17,dark)
  }
  return { face, box, flat, arch, course, tower }
}

function pinnacles({ face }) {
  for (const x of [0.28,4.87]) for (const d of [0.34,4.99]) {
    const at = (i,y,r) => [x+Math.cos(i*Math.PI/6)*r,y,-d+Math.sin(i*Math.PI/6)*r]
    let prev = [24.6,0.25]
    for (const [y,r,c] of [[25.4,0.8,band],[26.1,0.76,red],[26.3,0.82,dark],[28.6,0.76,brown],
      [29.1,0.86,red],[29.2,0.9,dark],[30.3,0.83,band],[30.6,0.94,dark],[32.1,0.12,slate]]) {
      for (let i=0; i<12; i++) face([at(i,...prev),at(i+1,...prev),at(i+1,y,r),at(i,y,r)],c,0,0.89+Math.sin(i*Math.PI/6)*0.2)
      prev = [y,r]
    }
  }
}

function south(f) {
  const { box, arch, course, face } = f
  f.tower()
  for (let i=1; i<22; i++) {
    const y = i*0.45
    f.flat(0,y,38.12,y+0.032,0.019,0x674335)
  }
  for (const end of [5.1,9.7,20.32,24.33,28.24,36.68]) {
    const height = end>28 ? 13.23 : 9.61
    f.box(end-0.17,0,-0.05,end+0.17,height,0.15,0x704335)
    for (let y=0.66; y<height; y+=0.93) f.flat(end-0.19,y,end+0.19,y+0.37,0.16,band)
  }
  for (const y of [0.46,1.08,4.85]) f.course(0,38.13,y)

  for (const [center,b,h] of [[7.45,5.2,7.67],[22.42,5.66,8.34]]) {
    for (const x of [center-0.58,center+0.58]) arch(x,b,h,0.43,0.28)
    course(center-1.32,center+1.32,b)
    box(center-2.2,9.44,-0.15,center+2.17,9.67,0.23,copper)
  }
  for (const x of [9.64,20.05]) box(x-0.18,0,-0.1,x+0.18,10.7,0.18,brown)
  arch(14.9,5.39,9.69,2.15,0.68,true,true)
  course(12.67,17.13,5.4)
  arch(14.9,12.44,13.82,0.24,0.28,false)
  // Tower doorway: only the upper pediment clears the construction canopy.
  face([[0.24,3.99,0.15],[2.6,6.49,0.15],[4.96,3.99,0.15]],red)
  face([[0.77,4.09,0.19],[2.6,6.03,0.19],[4.43,4.09,0.19]],brown)
  for (const x of [2.6,26.19]) {
    box(x-1.52,-0.2,-0.1,x+1.52,4.04,0.13,band)
    box(x-1.25,-0.2,0.12,x+1.25,3.73,0.15,shadow)
  }
  for (const x of [25.62,26.76]) arch(x,12.96,14.87,0.45,0.21)
  arch(26.19,5.3,10.01,0.65,0.26,false)
  for (const y of [5.34,10.62,12.96,16.86]) course(24.16,28.16,y)
  for (const [x,r,h] of [[30.42,0.56,11.61],[32.48,0.89,12.44],[34.43,0.56,11.61]]) arch(x,7.32,h,r,0.41)
  arch(32.48,14.05,15.06,0.28,0.17,false)
  course(29.18,35.78,7.32)
}

function avenue(f) {
  f.tower()
  for (let i=1; i<45; i++) {
    const y=i*0.45
    const border=Math.max(0,y-9.6)*0.985
    f.flat(Math.max(border,5.35),y,22.58-border,y+0.03,0.02,0x684338)
  }
  for (const d of [5.62,17.56,22.14]) {
    f.box(d-0.23,0,-0.2,d+0.23,15.06,0.19,0x794536)
    for (let y=0.56; y<14.85; y+=0.87) f.flat(d-0.24,y,d+0.24,y+0.36,0.215,band)
  }
  // d increases to the left in the photograph.
  for (const [d,r,h] of [[8.21,0.73,12.52],[11.05,1.02,13.1],[14.18,0.73,12.52]]) {
    f.arch(d,6.15,h,r,0.65)
    for (const x of [d-r-0.4,d+r+0.4]) {
      f.box(x-0.13,6.14,0.17,x+0.13,h-r,0.34,red)
      f.box(x-0.29,h-r-0.36,0.2,x+0.29,h-r,0.41,band)
    }
  }
  f.course(5.36,17.6,6.15,0.32)
  for (const d of [10.78,11.94]) f.arch(d,15.43,16.9,0.38,0.25,false)
  f.course(10.06,12.7,15.43)
  for (const x of [19.41,20.73]) {
    f.arch(x,12.05,14.24,0.46,0.29,false)
    f.flat(x-0.36,8.14,x+0.36,9.44,0.08,shadow)
  }
  for (const y of [8.15,12.05,15.91]) f.course(18.56,21.58,y)
  for (const x of [8.18,11.26,14.34]) f.arch(x,0,4.61,1.18,0.32,false)
}

export function draw(batch,spec) {
  const frame = rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  envelope(frame,spec)
  south(elevation(frame,false,0.023))
  avenue(elevation(frame,true,-0.106))
  const side = elevation(frame,true,24.23)
  for (const d of [1.36,2.58]) side.arch(d,12.96,14.87,0.45,0.21)
  for (const y of [12.96,16.86]) side.course(0,4.07,y)
  // Coping and small finials on each visible gable.
  const west = elevation(frame,true,-0.01)
  for (const [d,h] of [[5.34,15.11],[17.5,14.92]]) {
    west.face([[d,h,0.11],[11.4,21.28,0.11],[11.4,21.56,0.11],[d,h+0.28,0.11]], red)
  }
  for (const [x,y,z] of [[0,21.3,-11.4],[14.9,16.62,0],[32.48,17.64,0]]) {
    frame.box(x-0.14,y-0.18,z-0.14,x+0.14,y+0.63,z+0.14,band)
    frame.box(x-0.2,y+0.43,z-0.2,x+0.2,y+0.63,z+0.2,red)
  }
  pinnacles(frame)
}
