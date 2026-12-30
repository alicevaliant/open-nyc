import { rowFrame } from '../../row-frame.js'

const wall = 0xb98874, stripe = 0x966853, clay = 0xc4967d, pale = 0xecd6ae
const ash = 0x886453, shade = 0x684c42, glass = 0x263447, iron = 0x353239
const gold = 0xffd66d, copper = 0x68a99b, slate = 0x625960
const turn = Math.PI * 2

// Elevations use horizontal distance, height, projection. Rotate for the
// return on 55th Street and each facet of the two upper lanterns.
function frame(face, x, z, angle = 0) {
  const u = Math.cos(angle), v = Math.sin(angle)
  return (points, ...args) => face(points.map(([a, h, b]) => [x + a*u - b*v, h, z + a*v + b*u]), ...args)
}

function panel(f, l, y, r, h, t, c, k) {
  f([[l,y,t], [r,y,t], [r,h,t], [l,h,t]], c, k)
}

function strip(f, [x,y], [a,b], w, t, c) {
  const s = w / (2 * Math.hypot(a-x,b-y)), u = (b-y)*s, v = (x-a)*s
  f([[x+u,y+v,t], [a+u,b+v,t], [a-u,b-v,t], [x-u,y-v,t]], c)
}

function ring(f, x, y, r, width, t, c, n, half = false) {
  const p = (i, a) => [x + a*Math.cos(i*turn/n), y + a*Math.sin(i*turn/n), t]
  for (let i=0; i < (half ? n/2 : n); i++) {
    const outer = [p(i,r),p(i+1,r)]
    if (width === r) f([...outer,[x,y,t]],c)
    else f([...outer,p(i+1,r-width),p(i,r-width)], Array.isArray(c) ? c[i%2] : c)
  }
}

function arch(f,x,y,h,r,t,wide = false,door = false) {
  const b = wide ? 0.34 : 0.19, n = wide ? 20 : 12
  const jamb = wide ? pale : clay
  ring(f,x,h,r,r,t,glass,n,true)
  ring(f,x,h,r+b,b,t,[jamb,ash],n,true)
  ring(f,x,h,r+b+0.06,0.06,t,shade,n,true)
  panel(f,x-r,y,x+r,h,t,door ? 0x4e3028 : glass,door ? 0 : 9.375)
  for (const sign of [-1,1]) {
    const a = x+sign*r
    panel(f,a,y,a+sign*b,h,t+0.02,ash)
    panel(f,a-0.09,h-0.12,a+sign*b+0.09,h+0.04,t+0.05,pale)
    if (door) panel(f,x+sign*0.08,y+0.18,x+sign*r*0.86,h-0.88,t+0.02,0x744431)
  }
  panel(f,x-0.042,y,x+0.042,h+r,t+0.04,iron)
  panel(f,x-r-b,y-0.13,x+r+b,y,t+0.06,clay)
  if (door) {
    panel(f,x-r,h-0.77,x+r,h,t+0.05,shade)
    panel(f,x-r-0.18,h-0.84,x+r+0.18,h-0.64,t+0.08,pale)
    for (let i=0; i<=6; i++) {
      const a = turn*i/12
      strip(f,[x,h],[x+Math.cos(a)*r,h+Math.sin(a)*r],0.052,t+0.1,pale)
    }
    ring(f,x,h,0.5*r,0.06,t+0.12,pale,16,true)
  } else if (wide) {
    for(let i=y+0.74; i<h; i+=0.74) panel(f,x-r,i,x+r,i+0.035,t+0.05,iron)
  }
}

function rose(f,x,y,t) {
  const point = (i,r) => [x + r*Math.sin(i*turn/12), y + r*Math.cos(i*turn/12)]
  ring(f,x,y,2.28,2.28,t,glass,36)
  for (const [r,w,c] of [[2.35,0.08,ash],[2.6,0.25,clay],[2.73,0.13,pale],[2.79,0.06,shade],[0.52,0.12,pale]]) {
    ring(f,x,y,r,w,t+0.03,c,36)
  }
  for (let i=0; i<12; i++) {
    strip(f,point(i,0.44),point(i,2.32),0.105,t+0.09,pale)
    for(const sign of [-1,1]) strip(f,point(i,1.31),point(i+sign,2.32),0.094,t+0.07,pale)
    ring(f,...point(i+0.5,1.86),0.29,0.06,t+0.12,clay,8)
  }
  ring(f,x,y,2.3,0.1,t+0.14,pale,36)
}

function courses(f,l,r,h) {
  panel(f,l,0,r,2.14,0.035,0xb5947e)
  for (let y=2.2; y<h-0.45; y+=0.97) panel(f,l,y,r,y+0.43,0.027,stripe)
  for (const y of [2.23,9.24,h-0.58]) {
    panel(f,l,y-0.23,r,y+0.03,0.07,shade)
    panel(f,l,y+0.03,r,y+0.24,0.085,pale)
    panel(f,l,y+0.24,r,y+0.35,0.075,ash)
  }
}

function stairs({box,face},x,w) {
  for (let i=0;i<9;i++) box(x-w, -0.63, 0.01+i*0.21,x+w, 1.67-i*0.182,0.22+i*0.21,0xac9483)
  for (const a of [x-w,x+w]) {
    for (const i of [0,4,8]) box(a-0.045,1.5-i*0.18,0.16+i*0.21,a+0.045,2.55-i*0.18,0.25+i*0.21,iron)
    const f = frame(face,a,0,-turn/4)
    for (const z of [-0.045,0.045]) strip(f,[-0.13,2.55],[-1.97,1.02],0.084,z,iron)
    face([[a-0.045,2.59,0.13],[a+0.045,2.59,0.13],[a+0.045,1.06,1.97],[a-0.045,1.06,1.97]],iron)
  }
}

function lathe(face,x,z,n,rings) {
  const p = (i,y,r) => [x+Math.sin(turn*(i-0.5)/n)*r,y,z+Math.cos(turn*(i-0.5)/n)*r]
  for (let i=0;i<n;i++) {
    for (let j=1;j<rings.length;j++) {
      const [y,r] = rings[j-1], [h,s,c] = rings[j]
      const row = [p(i,y,r),p(i+1,y,r),p(i+1,h,s)]
      if (s) row.push(p(i,h,s))
      face(row,c,0,0.91 + 0.13*Math.cos(i*turn/n + 0.54))
    }
  }
}

function lantern(face,x) {
  const z = -0.82
  lathe(face,x,z,8,[[16.35,2.78],[20.95,2.78,wall],[21.14,2.87,shade],[21.31,2.87,pale],
    [21.46,2.61,clay],[22.3,2.61,stripe],[22.46,2.75,pale],[22.6,2.67,shade],
    [26.5,2.67,wall],[26.6,2.77,pale],[27.7,2.77,ash],[27.91,2.96,clay],
    [28.24,2.96,pale],[28.43,2.68,shade],[28.55,0,ash]])
  for (let i=0; i<8; i++) {
    const angle = turn*i/8
    const f = frame(face,x+2.5*Math.sin(angle),z+2.5*Math.cos(angle),-angle)
    arch(f,0,23.04,25.05,0.56,0.04)
    panel(f,-0.89,23.04,-0.75,25.1,0.09,pale)
    panel(f,0.75,23.04,0.89,25.1,0.09,pale)
    panel(f,-0.91,26.75,0.91,27.54,0.08,clay)
    for (const a of [-0.48,0.48]) ring(f,a,27.14,0.32,0.105,0.12,ash,8)
    panel(f,-0.77,18.1,0.77,20.18,0.13,shade)
    ring(f,0,19.15,0.72,0.13,0.15,pale,12)
    for (let j=0;j<4;j++) strip(f,[-0.65*Math.sin(turn*j/8),19.15-0.65*Math.cos(turn*j/8)],
      [0.65*Math.sin(turn*j/8),19.15+0.65*Math.cos(turn*j/8)],0.1,0.18,pale)
  }
  const dome = [[28.4,1.8],[29,1.65,gold],[29.7,1.94,copper],[30.6,2.09,copper],
    [31.5,1.99,0x70aa9a],[32.3,1.54,copper],[32.95,0.85,copper],[33.28,0.2,gold]]
  lathe(face,x,z,20,dome)
  for (let i=0; i<20; i++) {
    const angle = turn*(i-0.5)/20
    const f = frame(face,x,z,-angle)
    for (let j=1; j<dome.length; j++) {
      const [y,a] = dome[j-1], [h,b] = dome[j]
      f([[-0.046,y,a+0.021],[0.046,y,a+0.021],[0.046,h,b+0.021],[-0.046,h,b+0.021]],gold)
    }
    f([[-0.31,28.45,2.39],[0,29.05,2.39],[0.31,28.45,2.39]],pale)
  }
  lathe(face,x,z,8,[[33.15,0.16],[33.54,0.12,gold],[33.86,0.36,gold],[34.18,0.12,gold],
    [34.33,0.06,gold],[35.23,0.06,gold],[35.52,0,gold]])
}

function pinnacle(face,x,z) {
  lathe(face,x,z,8,[[14.25,0.12],[14.99,0.42,shade],[16.98,0.42,ash],[17.34,0.62,clay],
    [17.66,0.5,shade],[18.4,0.5,ash],[18.68,0.66,pale],[18.88,0.44,ash],
    [19.41,0.6,slate],[19.8,0.46,slate],[20.01,0.12,slate],[20.6,0,iron]])
}

function front(f) {
  const {box,face,length:w} = f, m = w/2
  for (const x of [7.49,w-7.49]) {
    box(x-2.45,-0.7,-2.9,x+2.45,16.92,1.28,wall)
    const front = frame(face,x,1.28)
    courses(front,-2.45,2.45,16.92)
    for (const u of [-0.57,0.57]) arch(front,u,3.89,6.11,0.39,0.14)
    arch(front,0,10.93,14.17,0.92,0.16,true)
    for (const y of [2.29,9.24,16.54]) box(x-2.58,y-0.16,-1.67,x+2.58,y+0.16,1.5,clay)
    lantern(face,x)
  }
  for(const x of [2.52,w-2.52]) {
    const side = frame(face,x,0)
    courses(side,-2.52,2.52,17.46)
    arch(side,0,1.67,6.54,1.01,0.14,true,true)
    arch(side,0,11.35,14.28,0.92,0.14,true)
    stairs(f,x,1.18)
  }
  courses(face,9.94,w-9.94,22.35)
  for(const x of [m-3.07,m,m+3.07]) {
    arch(face,x,1.67,5.95,1.12,0.16,true,true)
    stairs(f,x,1.48)
  }
  rose(face,m,14.17,0.13)
  for (const y of [9.17,10.69,17.41,21.32,22.16]) box(9.77,y,-0.1,w-9.77,y+0.18,0.31,pale)
  for (const dx of [-3.29,-1.64,0,1.64,3.29]) {
    panel(face,m+dx-0.72,18.56,m+dx+0.72,20.48,0.15,ash)
    ring(face,m+dx,19.53,0.64,0.16,0.17,pale,10)
    ring(face,m+dx,19.53,0.35,0.15,0.17,pale,8)
  }
  for(let i=0;i<19;i++) box(m-4.57+i*0.49,21.97,-0.19,m-4.3+i*0.49,22.79,0.2,clay)
  for (const [x,z] of [[0,0],[w,0],[29.16,-6.05]]) pinnacle(face,x,z)
  const right = frame(face,w,0,-turn/4-0.035)
  courses(right,0,6.07,17.46)
  arch(right,2.84,11.28,13.94,0.91,0.13,true)
  for(const t of [1.78,2.84,3.9]) arch(right,t,4.05,6.42,0.39,0.12)
  for(let i=0; i<11; i++) {
    const x = i*0.47+0.51
    panel(right,x-0.12,16.49,x+0.12,17.89,0.18,pale)
  }
}

// Long section in metres from the Lexington edge. The left shed steps
// down twice, before the boundary and again at the rear service range.
function envelope({face,box,length:w}) {
  function strip(l,r,h,H,d,D,c = slate) {
    const a = [l,h,-d], b = [r,H,-d], u = [l,h,-D], v = [r,H,-D]
    face([a,b,v,u],c,5)
    face([[l,-0.7,-d],[r,-0.7,-d],b,a],wall)
    face([[l,-0.7,-D],[r,-0.7,-D],v,u],ash)
  }
  // The wall edges track the notches in the map footprint.
  const boundary = [[0,0],[w,0],[29.16,6.07],[27.53,6.22],[27.5,36.59],
    [28.91,36.84],[28.77,40.89],[-1,40.67],[-0.82,35.62],[1.2,35.69],[0.98,6.72],[-0.03,6.68]]
  for(const [i,h,c] of [[1,17.46,wall],[2,17.46,ash],[3,13.76,wall],[4,14,ash],
    [5,14,ash],[7,9.42,ash],[8,9.42,ash],[9,2.39,ash],[10,17.46,ash],[11,17.46,ash]]) {
    const [a,b] = boundary[i], [u,v] = boundary[(i+1)%12]
    face([[a,-0.7,-b],[u,-0.7,-v],[u,h,-v],[a,h,-b]],c)
  }
  const side = (x,h,d,D,c) => face([[x,-0.7,-d],[x,-0.7,-D],[x,h,-D],[x,h,-d]],c)
  strip(8,14.91,19.82,24.3,3.22,38.18)
  strip(14.91,22,24.3,19.61,3.22,38.18)
  for(const x of [8,22]) side(x,x===8 ? 19.82 : 19.61,3.22,38.18,clay)
  strip(2.97,8,14.06,15.77,6.68,38.14)
  side(2.97,14.06,6.68,38.14,ash)
  face([[0.98,2.39,-6.72],[2.97,2.39,-6.68],[2.97,2.39,-35.69],[1.2,2.39,-35.69]],slate,5)
  strip(22,27.53,15.72,13.76,6.07,38.18)
  strip(8,15,16.44,19.46,38.18,40.8)
  strip(15,22,19.46,16.44,38.18,40.8)
  for (const x of [8,22]) side(x,16.44,38.18,40.8,ash)
  strip(-0.84,2.97,9.42,9.42,35.65,40.67)
  strip(2.97,8,11.03,11.03,38.14,40.8)
  side(2.97,11.03,38.14,40.8,ash)
  strip(22,28.81,15.46,14,38.18,40.81)
  strip(27.53,28.81,14,14,36.84,38.18)
  strip(0,8,17.46,17.46,0,6.68)
  strip(8,22,22.35,22.35,0,3.22)
  face([[22,17.46,0],[w,17.46,0],[29.16,17.46,-6.07],[22,17.46,-6.07]],slate,5)
  panel(face,22,-0.7,w,17.46,0,wall)
  panel(face,22,-0.7,29.16,17.46,-6.07,ash)
  for(const x of [8,22]) side(x,22.35,0,3.22,ash)
  // Short high clusters interrupt the ridge.
  for(const d of [11.8,21.6,31.65]) box(14.25,23.54,-d-0.53,15.53,25.96,-d+0.53,slate,5)
  // Only the first bay of the return behind the corner block is legible.
  const f = frame(face,27.53,-6.25,-turn/4)
  arch(f,2.26,8.49,10.82,1.04,0.09,true)
  arch(f,2.26,3.66,6.63,0.96,0.09,true)
  ring(f,2.26,13,0.57,0.57,0.09,glass,12)
  ring(f,2.26,13,0.6,0.09,0.12,pale,12)
}

export function draw(batch,spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  envelope(f)
  front(f)
}
