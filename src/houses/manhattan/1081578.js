import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0xb0553f, brown = 0x654139, slate = 0x78818c, stone = 0x917663
const trim = 0xc2aa8e, sash = 0xe0d4c2, dark = 0x362f31, glass = 0x394650
const tau = 2 * Math.PI

// Each circular ward has its own laser center, skirt and crown. The two
// on the cross street have a continuous attic gallery instead of gables.
function ward(face, [x, d, radius, eave, peak], gallery, phase) {
  const point = (angle, r, y) => [x + r*Math.cos(angle), y, -d - r*Math.sin(angle)]
  const n = 24
  function course(y, r, top, R, color, kind = 0) {
    for (let i = 0; i < n; i++) {
      const a = tau*i/n, b = tau*(i+1)/n
      face([point(a,r,y),point(b,r,y),point(b,R,top),point(a,R,top)], color, kind,
        0.9 + 0.12 * Math.sin(a + 0.6))
    }
  }
  const r = radius, base = eave - (gallery ? 3.12 : 1.67)
  course(-0.4,r,5.83,r,stone)
  course(5.83,r,base,r,brick)
  course(base,r,eave,r,brown)
  for (const [y,h] of [[5.76,0.38],[10.61,0.22],[11.65,0.19],[base-0.38,0.5],[eave-0.32,0.35]]) {
    course(y,r,y+0.09,r+0.24,dark)
    course(y+0.09,r+0.24,y+h,r+0.21,stone)
  }
  course(eave,r+0.38,peak,0.13,slate,5)
  for (let i = 0; i < 8; i++) {
    face([point(i*tau/8,0.13,peak),point((i+1)*tau/8,0.13,peak),[x,peak+1.17,-d]],dark)
  }
  // Draw the openings on short arcs to keep the paired sashes on the drum.
  for (let k = 0; k < 6; k++) {
    const a = phase + k * tau / 6
    function p(t,y,z = 0.04) { return point(a+t/r,r+z,y) }
    function panel(l,y,b,h,z,color,kind=0) {
      face([p(l,y,z),p(b,y,z),p(b,h,z),p(l,h,z)],color,kind)
    }
    for (const [y,h] of [[2.16,5.39],[7.01,10.5],[12.06,base-0.56]]) {
      for (const side of [-1,1]) {
        const u = side * 1.19
        panel(0,y-0.14,u,h+0.09,0.068,trim)
        panel(side*0.107,y,u-side*0.18,h,0.103,glass,9.375)
        panel(side*0.07,h-0.99,u,h-0.88,0.144,sash)
      }
      if (gallery || y < 4) continue
      const v = (y+h)/2
      const eye = (i,r,z) => p(3.3+r*Math.cos(tau*i/8), v+r*Math.sin(tau*i/8), z)
      for (let i = 0; i < 8; i++) {
        face([eye(i,0.39,0.07),eye(i+1,0.39,0.07),p(3.3,v,0.07)],dark)
        face([eye(i,0.39,0.08),eye(i+1,0.39,0.08),eye(i+1,0.55,0.08),eye(i,0.55,0.08)],trim)
      }
    }
    if (gallery) {
      for (const t of [-2.18,0,2.18]) {
        panel(t-0.68,base+0.19,t+0.68,eave-0.6,0.087,dark,9.375)
        panel(t-0.68,base+0.19,t-0.56,eave-0.6,0.124,trim)
      }
      continue
    }
    // The pointed outer hood sits above a pair of round heads.
    for (const side of [-1,1]) {
      const edge = [p(1.42*side,base,0.28), p(1.42*side,eave+1.09,0.28), p(0,eave+2.95,0.28)]
      face([...edge,p(0,base,0.28)],stone)
      const rear = p(0,eave+2.95,-2.85)
      face([edge[1],edge[2],rear,p(1.42*side,eave+1.09,-2.85)],slate,5)
      face([edge[0],edge[1],p(1.42*side,eave+1.09,-2.85),p(1.42*side,base,-2.85)],brown)
      face([p(1.56*side,eave+1.06,0.42),p(0,eave+3.18,0.42),p(0,eave+2.89,0.42),p(1.56*side,eave+0.78,0.42)],trim)
      const c = side*0.58, y = eave+0.65
      panel(c-0.48,base+0.17,c+0.48,y,0.35,glass,9.375)
      const arc = (i,R) => p(c+R*Math.cos(i*Math.PI/6),y+R*Math.sin(i*Math.PI/6),0.36)
      for (let i = 0; i < 6; i++) {
        face([arc(i,0.48),arc(i+1,0.48),p(c,y,0.36)],glass,9.375)
        face([arc(i,0.48),arc(i+1,0.48),arc(i+1,0.59),arc(i,0.59)],trim)
      }
    }
  }
}

function apse({ face }) {
  const at = (i,y,r=3.67) => [40.54+r*Math.cos(tau*i/28),y,-44.02-r*Math.sin(tau*i/28)]
  for (let i=0; i<28; i++) {
    function strip(y,h,r,R,c) {
      face([at(i,y,r),at(i+1,y,r),at(i+1,h,R),at(i,h,R)],c)
    }
    strip(-0.5,5.78,3.67,3.67,stone)
    strip(5.78,16.58,3.67,3.67,brick)
    strip(16.11,16.58,3.88,3.88,brown)
    face([at(i,16.58,3.99),at(i+1,16.58,3.99),[40.54,21.4,-44.02]],slate,5)
  }
  for (let i=0; i<28; i+=4) {
    const l = i-1.21, r=i+1.21
    face([at(l,7.1,3.88),at(r,7.1,3.88),at(r,13.41,3.88),at(l,13.41,3.88)],glass,9.375)
    face([at(i-0.12,7.1,3.91),at(i+0.12,7.1,3.91),at(i+0.12,13.41,3.91),at(i-0.12,13.41,3.91)],trim)
    const p = (j,r) => at(i+1.21*r*Math.cos(j*Math.PI/8),13.41+r*Math.sin(j*Math.PI/8),3.88)
    for (let j=0;j<8;j++) {
      face([p(j,1),p(j+1,1),at(i,13.41,3.88)],glass,9.375)
      face([p(j,1),p(j+1,1),p(j+1,1.16),p(j,1.16)],trim)
    }
  }
}

function arcade({ box, face }) {
  // Set the wall behind the colonnade; the roof returns continue to the lot line.
  box(11.9,5.91,-59.63,29.55,6.3,-54.84,stone)
  for (let i=0; i<8; i++) {
    const x = 12.35 + i*2.08
    box(x-0.21,0.31,-59.55,x+0.21,4.36,-59.02,stone)
    box(x-0.31,4.1,-59.63,x+0.31,4.44,-58.91,trim)
    const arc = (t,z) => [x+1.04+0.84*Math.cos(t*Math.PI/8),4.31+0.84*Math.sin(t*Math.PI/8),z]
    for (let j=0; j<8; j++) {
      const a = arc(j,-59.54), b = arc(j+1,-59.54)
      face([a,b,[b[0],5.91,b[2]],[a[0],5.91,a[2]]],stone)
      face([a,b,arc(j+1,-59.04),arc(j,-59.04)],brown)
    }
    box(x-0.21,4.35,-59.54,x+0.21,5.91,-59.04,stone)
  }
}

// Axes are parallel to the western edge and the cross street. Positive d
// leads toward Central Park; the survey starts at the park-facing arcade.
export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch,ring[34],ring[35],-0.68), {face,box} = f
  const [[x,z],[X,Z]] = ring.slice(34), unit = TILE/4096
  const u=(X-x)*unit/f.length, v=(Z-z)*unit/f.length
  const p = [...ring.slice(34), ...ring.slice(0,34)].map(([a,b]) =>
    [unit*((a-x)*u+(b-z)*v),unit*((a-x)*v-(b-z)*u)])
  const at = ([x,d],h) => [x,h,-d]
  function solid(points, y, h, color) {
    const ids = earcut(points.flat())
    for (let i=0; i<ids.length; i+=3) face(ids.slice(i,i+3).map(j => at(points[j],h)),slate,5)
    points.forEach((a,i) => {
      const b = points[(i+1)%points.length]
      face([at(a,y),at(b,y),at(b,h),at(a,h)],color)
    })
  }
  solid(p,-0.7,0.36,stone)
  // The rear tower is part of the same map polygon as the low wings.
  const tower = 0xa85c4d
  solid([p[0],[22,0],[22,20.42], ...p.slice(72)],0.36,83.68,tower)
  solid([[22,0],...p.slice(1,9),[39.26,19.55],...p.slice(68,72),[22,20.42]],0.36,75.51,tower)
  box(10,83.65,-12,18,86.1,-6,stone)
  for (let i=0; i<24; i++) {
    const h = 2.12+i*3.35
    for (let j=0; j<10; j++) {
      if (j>5 && i>21) continue
      const x = 5.04+j*3.5, d = j<6 ? 20.61 : 19.66
      const window = (l,r,y,t,c,kind=0) => face([[l,y,-d],[r,y,-d],[r,t,-d],[l,t,-d]],c,kind)
      window(x,x+2.15,h,h+2.2,glass,9.375)
      face([[x+1,h,-d-0.03],[x+1.1,h,-d-0.03],[x+1.1,h+2.2,-d-0.03],[x+1,h+2.2,-d-0.03]],trim)
    }
    if (i<22) for (const d of [2.38,6.49,10.3,16.84]) {
      face([[39.47,h,-d],[39.47,h,-d-1.99],[39.47,h+2.2,-d-1.99],[39.47,h+2.2,-d]],glass,9.375)
    }
  }
  for (const x of [4.53,11.54,18.53,21.99,25.54,32.52]) {
    box(x-0.22,0.4,x<22?-20.77:-19.94,x+0.22,x<22?83.68:75.51,-19.36,0x964837)
  }
  // The wings turn around a narrow courtyard.
  solid([[4.4,38.1],[12.3,40.03],p[64], ...p.slice(65,68),[37.13,40.18],[37.13,55.24],[4.4,55.24]],0.36,16.39,brick)
  box(4.41,16.32,-51.9,37.11,23.19,-42.07,slate)
  for (const [d,t] of [[55.24,51.9],[40.04,42.07]]) {
    face([[4.4,16.39,-d],[37.13,16.39,-d],[37.13,23.2,-t],[4.4,23.2,-t]],slate,5)
  }
  solid([[33.62,19.53],[44.55,19.53],[44.55,44.02],[33.62,44.02]],0.36,16.21,brick)
  for (const side of [33.61,44.55]) {
    face([[side,16.21,-19.52],[side,16.21,-44.02],[39.16,21.46,-44.02],[39.16,21.46,-19.52]],slate,5)
  }
  solid([p[8],p[9],[56.4,11.58],p[18],p[19],[56.84,30.38],p[30],p[31],[39.26,29.8]],0.36,19.02,brick)
  box(43.4,18.97,-28.92,54.96,24.2,-13.61,slate)
  face([[56.82,19.02,-12],[56.82,19.02,-30],[54.96,24.21,-28.92],[54.96,24.21,-13.61]],slate,5)
  for (const y of [7.3,12.74]) {
    for (let i=0; i<4; i++) {
      const d = 16.22+2.14*i
      face([[56.94,y,-d],[56.94,y,-d-1.34],[56.94,y+3.4,-d-1.34],[56.94,y+3.4,-d]],glass,9.375)
    }
  }
  face([[33.61,16.21,-44.02],[44.55,16.21,-44.02],[39.16,21.46,-44.02]],brick)
  face([[33.61,16.21,-19.52],[44.55,16.21,-19.52],[39.16,21.46,-19.52]],brick)
  // Paired light and pointed hood on the lower link, between the round ends.
  face([[37.12,16.39,-51.9],[37.12,16.39,-42.07],[37.12,23.19,-42.07],[37.12,23.19,-51.9]], slate,5)
  face([[37.12,16.39,-51.9],[37.12,16.39,-55.24],[37.12,23.19,-51.9]], slate,5)
  face([[4.4,16.39,-51.9],[4.4,16.39,-55.24],[4.4,23.19,-51.9]], slate,5)
  box(36.28,14.31,-51.70,38.13,18.59,-47.95,brick)
  face([[38.13,18.59,-51.70],[38.13,18.59,-47.95],[38.13,20.13,-49.82]],brick)
  for (const d of [47.95,51.70]) {
    face([[38.22,18.59,-d],[38.22,20.25,-49.82],[36.28,20.25,-49.82],[36.28,18.59,-d]], slate,5)
  }
  box(38.11,15.2,-51.22,38.22,18.53,-48.46,trim)
  for (const d of [48.61,49.93]) box(38.21,15.32,-d-1.14,38.26,18.35,-d,glass,9.375)
  for (const h of [6.26,11.34]) {
    box(11.84,h-0.33,-55.38,29.53,h-0.08,-55.11,stone)
    for (let i=0; i<7; i++) {
      const x = 13.4+i*2.42
      box(x-0.88,h,-55.3,x+0.88,h+3.4,-55.12,trim)
      for (const l of [x-0.76,x+0.06]) box(l,h+0.14,-55.34,l+0.7,h+3.24,-55.26,glass,9.375)
    }
  }
  // Repeat the link's narrow round-headed lights where foliage interrupts the view.
  for (const [x,centers] of [[44.55,[31.92,34.71,37.5,40.29]],[37.13,[47.88,50.38]]]) {
    for (const d of centers) {
      const arc = (i,r) => [x+0.11,13.31+r*Math.sin(i*Math.PI/8),-d+r*Math.cos(i*Math.PI/8)]
      box(x-0.11,6.32,-d-1.01,x+0.06,13.31,-d+1.01,stone)
      box(x+0.04,6.52,-d-0.84,x+0.1,13.31,-d+0.84,glass,9.375)
      box(x+0.08,6.36,-d-0.07,x+0.17,13.31,-d+0.07,trim)
      box(x+0.06,9.76,-d-0.98,x+0.14,9.97,-d+0.98,brown)
      for (let i=0;i<8;i++) {
        face([arc(i,0.84),arc(i+1,0.84),[x+0.11,13.31,-d]],glass,9.375)
        face([arc(i,0.84),arc(i+1,0.84),arc(i+1,1.02),arc(i,1.02)],stone)
      }
    }
  }
  arcade(f)
  apse(f)
  fit.wards.forEach((w,i) => ward(face,w,i<2,i<2?0.52:0))
}
