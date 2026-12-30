import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const slate = 0x4b5268, edge = 0x313441, masonry = 0xaea59a, light = 0xe1dacf
const ochre = 0xc1996d, gray = 0x89858b, steel = 0x252a36, pale = 0xc0bbb8

// Street and auditorium axes differ by about 16 degrees. Keep both: the
// long, double-slope roof runs with the side wall, not the front elevation.
function shell({ face, length }, ring, fit) {
  const [a, b, c] = ring, k = TILE / 4096
  const u = (b[0]-a[0])*k/length, v = (b[1]-a[1])*k/length
  const plan = ring.map(([x,z]) => [((x-a[0])*u + (z-a[1])*v)*k, ((x-a[0])*v - (z-a[1])*u)*k])
  const side = Math.hypot(c[0]-b[0], c[1]-b[1]) * k
  const sin = (plan[2][0]-length)/side, cos = plan[2][1]/side
  const at = (x, d) => [cos*x+sin*d, cos*d-sin*x]
  const pt = ([x,d], h) => [x,h,-d]
  function wall(a, b, low, high, color) {
    face([pt(a,low),pt(b,low),pt(b,high),pt(a,high)],color,0,0.9)
  }
  function prism(points, low, high, color, skip = -1) {
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3) {
      face(ids.slice(i,i+3).map(j => pt(points[j],high)), 0x878380, 5)
    }
    for (let i = 0; i < points.length; i++) {
      if (i !== skip) wall(points[i], points[(i+1)%points.length], low, high, color)
    }
  }
  const block = (l, d, r, end, y, h, color) => prism([at(l,d),at(r,d),at(r,end),at(l,end)],y,h,color)
  const [left,right] = fit.span
  prism(plan,-1.4,fit.right,0x918979,0)
  // Narrow low roof at left opens into the broad wing around the rear corner.
  const back = cos*plan[3][1] + sin*plan[3][0]
  const backX = cos*plan[3][0] - sin*plan[3][1]
  const rearD = back + (3.15-backX) * (side+sin*length-back) / (cos*length-backX)
  prism([plan[0],[left,0],at(3.15,14),at(3.15,rearD),...plan.slice(3)],fit.right,fit.left,0xc38849,0)
  wall(plan[0],[left,0],-1.4,fit.left,0xba8449)
  wall([right,0],plan[1],-1.4,fit.right,0x998b7e)
  const front = [left,8.04,26.14,right], rear = [3.15,7.9,23.1,28.05]
  for (let i = 0; i < 3; i++) {
    const base = i === 1 ? fit.front : fit.shoulder
    const a = [front[i],0], b = [front[i+1],0], c = at(rear[i+1],14), d = at(rear[i],14)
    face([a,b,c,d].map(p => pt(p,base)), 0x8a8583, 5)
    if (i === 0) wall(a,d,fit.left,base,masonry)
    if (i === 2) wall(b,c,fit.right,base,masonry)
    if (i === 1) {
      wall(a,d,fit.shoulder,base,masonry)
      wall(b,c,fit.shoulder,base,masonry)
    }
  }
  // Seven measured knots include narrow level gutters on either side.
  const { vault } = fit
  for (let i = 0; i+1 < vault.length; i++) {
    const [x,h] = vault[i], [r,t] = vault[i+1]
    const p = (d,y=h) => pt(at(x,d),y), q = (d,y=t) => pt(at(r,d),y)
    face([p(14),q(14),q(47.6),p(47.6)], 0x807e80, 5, x < 15.6 ? 1 : 0.86)
    const top = i < 2 || i > 3 ? fit.shoulder : fit.front
    // Where crest and shoulder exchange heights, split the vertical return
    // at their intersection rather than leaving a twisted face.
    for (const [d,high] of [[14,top],[47.6,fit.rear]]) {
      if ((h-high)*(t-high)<0) {
        const crossing = pt(at(x+(high-h)*(r-x)/(t-h),d),high)
        face([p(d),p(d,high),crossing],masonry)
        face([q(d),q(d,high),crossing],masonry)
      } else face([p(d),q(d),q(d,high),p(d,high)],masonry)
    }
    if (!i) wall(at(x,14),at(x,47.6),fit.left,h,0xb68c6c)
    if (i === vault.length-2) wall(at(r,14),at(r,47.6),fit.right,t,0xaa8a6d)
  }
  prism([at(3.15,47.6),at(28.05,47.6),at(28.05,57.8),at(3.15,57.8)],fit.right,fit.rear,0x9f826a,0)
  block(3.15,57.8,27.9,61.4,fit.right,7.47,0x877566)
  block(3.15,57.8,10,61.4,7.47,14.75,0x907965)
  block(12.8,48.9,19.1,55.6,fit.rear,18.47,0x696564)
  for (const [x,d,r,t,h] of [[13,21,17.8,27,21.62],[8,41.6,12.1,46.6,20.86],[19.8,41.5,23.2,46,20.63]]) {
    block(x,d,r,t,15.9,h,0x68666a)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  shell(f,ring,fit)
  const { box, face } = f
  const { span: [l,r], axes, piers, rows } = fit
  const plane = (x,y,u,v,z,c,kind=0) => face([[x,y,z],[u,y,z],[u,v,z],[x,v,z]],c,kind)
  function diamond(x,y,rx,ry,z,c) {
    face([[x-rx,y,z],[x,y+ry,z],[x+rx,y,z],[x,y-ry,z]],c)
  }
  // A glass-block grid between conventional divided lights. Both courses
  // have deep jambs, but the end bays have no openings in the upper row.
  function course(y, upper) {
    const b = y-0.945, t = y+0.945, half = 0.93, reveal = -0.21
    let prev = l
    for (const [i,x] of axes.entries()) {
      const end = i === 0 || i === 7
      if (upper && end) continue
      const a = x-half, e = x+half, grid = !upper && !end
      plane(prev,b,a,t,0,slate)
      for (const dx of [a,e]) face([[dx,b,0],[dx,t,0],[dx,t,reveal],[dx,b,reveal]],edge)
      face([[a,t,0],[e,t,0],[e,t,reveal],[a,t,reveal]],edge)
      face([[a,b,0],[e,b,0],[e,b,reveal],[a,b,reveal]],gray)
      box(a-0.07,b-0.068,reveal,e+0.07,b,0.096,edge)
      box(a-0.04,t,-0.05,e+0.04,t+0.056,0.05,steel)
      plane(a,b,e,t,reveal,grid ? 0x717c79 : 0x415866,9.375)
      const n = grid ? 9 : 2, bar = grid ? 0.019 : 0.046
      for (let j=0; j<=n; j++) {
        const u = a + (e-a)*j/n, v = b + (t-b)*j/n
        plane(u-bar,b,u+bar,t,-0.17,grid ? pale : steel)
        plane(a,v-bar,e,v+bar,-0.15,grid ? pale : steel)
      }
      if (grid) {
        for (let j=0; j<9; j++) for (let k=0; k<9; k++) {
          const u = a + (e-a)*j/9, v = b + (t-b)*k/9
          plane(u+0.033,v+0.031,u+0.061,v+0.169,-0.186,0x96a19a)
        }
      }
      prev=e
    }
    plane(prev,b,r,t,0,slate)
  }
  plane(l,5.19,r,rows[0]-0.945,0,slate)
  course(rows[0],false)
  plane(l,rows[0]+0.945,r,rows[1]-0.945,0,slate)
  course(rows[1],true)
  plane(l,rows[1]+0.945,r,fit.shoulder,0,slate)
  box(l,fit.shoulder,-0.37,r,15.44,0,slate)
  box(8.04,15.44,-0.38,26.14,16.65,0.017,slate)
  box(14.17,16.65,-0.38,20.31,17.23,0.04,slate)
  // End panels are full height. The middle triptych breaks around the
  // two upper lights with small separate panels above and below them.
  function relief(x,b,t) {
    box(x-0.508,b,0,x+0.508,t,0.061,pale)
    plane(x-0.456,b+0.048,x+0.456,t-0.048,0.076,light)
    const n = Math.max(1, Math.round((t-b)/0.82)), step = (t-b)/n
    for (let i=0; i<n; i++) {
      const y = b + (i+0.5)*step
      diamond(x,y,0.443,0.47*step,0.089,masonry)
      diamond(x,y,0.391,0.418*step,0.105,light)
      diamond(x,y,0.089,0.115*step,0.118,pale)
    }
  }
  for (const x of [6.13,11.06,17.22,23.45,28.13]) relief(x,8.13,13.1)
  for (const x of [16.11,18.34]) {
    relief(x,8.13,9.43)
    relief(x,11.66,13.1)
  }
  for (const [x,y,a,b] of [[l,13.83,r,14.07],[l,15.12,r,15.4],[8.04,16.39,26.14,16.69],
    [14.17,17,20.31,17.26]]) {
    box(x,y,-0.045,a,b,0.142,pale)
    box(x,b-0.075,-0.046,a,b,0.188,light)
  }
  for (const x of [6.11,11.06,17.22,23.45,28.13]) {
    diamond(x,14.59,0.31,0.29,0.061,light)
    diamond(x,14.59,0.18,0.17,0.071,pale)
  }
  box(8.1,15.51,0,26.05,16.23,0.077,pale)
  for (let i=0; i<36; i++) diamond(8.42+i*0.49,15.86,0.23,0.255,0.092,light)
  function crest(x,b,s) {
    box(x-0.63*s,b,-0.24,x+0.63*s,b+0.16*s,0.31,light)
    box(x-0.31*s,b+0.15*s,-0.18,x+0.31*s,b+0.34*s,0.23,pale)
    for (const dx of [-0.47,0,0.47]) {
      const r = (dx ? 0.153 : 0.31)*s, h = b+(dx ? 0.15 : 0.34)*s
      const pt = (i,z) => [x+dx*s+r*Math.cos(i*Math.PI/10),h+r*Math.sin(i*Math.PI/10),z]
      for (let i=0; i<10; i++) {
        face([[x+dx*s,h,0.24],pt(i,0.24),pt(i+1,0.24)],light)
        face([[x+dx*s,h,-0.16],pt(i,-0.16),pt(i+1,-0.16)],pale)
        face([pt(i,0.24),pt(i+1,0.24),pt(i+1,-0.16),pt(i,-0.16)],pale)
      }
    }
  }
  for (const [i,x] of piers.entries()) {
    const cap = [15.44,16.65,17.23,17.23,16.65,15.44][i]
    box(x-0.556,5.19,-0.055,x+0.556,cap,0.238,gray)
    // Alternating shallow facets suggest the rough stone on the wider piers.
    for (let j=0; j<33; j++) {
      const y = 5.23+j*0.258
      for (let k=0; k<3; k++) {
        const a = x-0.532+k*0.355, shift = ((k+j)%3)*0.046
        face([[a,y+0.046,0.242],[a+0.32,y,0.244],[a+0.344,y+0.185,0.243],
          [a+shift,y+0.241,0.269]], (j+2*k)%4 ? masonry : 0x97918c)
      }
    }
    box(x-0.474,14,0.2,x+0.474,15.27,0.279,ochre)
    for (const y of [13.86,15.11]) box(x-0.598,y,-0.04,x+0.598,y+0.177,0.313,light)
    crest(x,cap,0.97)
  }
  crest(17.24,17.26,1.28)
  // Neutral glazed arcade, preserving the two structural spans. No signs.
  box(l-0.06,4.72,-0.66,r+0.06,5.19,0.334,edge)
  box(l-0.06,5.12,-0.08,r+0.06,5.21,0.411,steel)
  for (const [a,b] of [[l,l+0.92],[23.45,24.85],[r-0.5,r]]) {
    box(a,-1.4,-0.64,b,4.72,0,gray)
    box(a,0,-0.05,a+0.17,4.72,0.044,light)
  }
  for (const [a,b,n] of [[l+0.92,23.45,13],[24.85,r-0.5,4]]) {
    plane(a,-1.4,b,0.29,-0.56,steel)
    plane(a,0.29,b,3.59,-0.56,0x2e3942,9.375)
    box(a,3.59,-0.57,b,4.72,0,edge)
    for (let i=0; i<=n; i++) {
      const x = a+(b-a)*i/n
      box(x-0.048,0.04,-0.58,x+0.048,3.61,-0.436,steel)
    }
    box(a,2.55,-0.57,b,2.66,-0.436,steel)
  }
}
