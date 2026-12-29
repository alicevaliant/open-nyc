import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const ashlar = 0xada9a1, pale = 0xd4cfc1, shade = 0x88837f, stone = 0xbbb6ad
const slate = 0x575861, edge = 0x44474f, iron = 0x30323c, pane = 0x354353

function panel({face}, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function mass(f, { ring, fit }) {
  const { face, box } = f
  const [[a,b],[c,d]] = ring, k = TILE/4096/Math.hypot(c-a,d-b)
  const outline = ring.map(([x,z]) => [((x-a)*(c-a)+(z-b)*(d-b))*k, ((x-a)*(d-b)-(z-b)*(c-a))*k])
  const wall = ([x,z],[X,Z],y,h,base=7.7) =>
    face([[x,base,-z],[X,base,-Z],[X,h,-Z],[x,y,-z]],ashlar,0,0.87)
  const rear = t => 12.66 - 0.83 * (t-32.4)
  // Keep the little jogs in the party walls and the open notch in the south wall.
  for (let i=1; i<outline.length; i++) {
    const p=outline[i], q=outline[(i+1)%outline.length]
    wall(p,q,7.7,7.7,-0.62)
    if (i>=2 && i<=7) wall(p,q,rear(p[1]),rear(q[1]))
    if (i>=9 && i<=12) wall(p,q,14.24,14.24)
  }
  const end = [outline[8],[2.115,37.05]]
  wall(...end,rear(end[0][1]),rear(end[1][1]))
  const annex = [end[1], ...outline.slice(9,14)]
  const cap = earcut(annex.flat())
  for (let i=0; i<cap.length; i+=3)
    face(cap.slice(i,i+3).map(j=>[annex[j][0],14.24,-annex[j][1]]),edge,5)
  wall(annex[0],annex[1],14.24,14.24)
  wall(annex.at(-1),annex[0],14.24,14.24)
  const slope = (x,y,z) => [x,y,-z]
  const roof = (...ps) => face(ps,slate,5)
  const right = t => f.length + 0.244*t/37.89
  // Two pitches on either side of the nave. Cut down the far end at the hip.
  const p = fit.nave
  for (let i=0; i<4; i++) {
    const [x,y]=p[i], [X,Y]=p[i+1]
    const limit = h => Math.min(30,25.4 + (16.82-h)/1.11)
    const s = limit(y), t = limit(Y)
    const left = (z) => slope(x,y,z), rightEdge = z => slope(i===3 ? right(z) : X,Y,z)
    if (i === 0) {
      roof(left(0),rightEdge(0),rightEdge(24.31),left(24.31))
      const u = slope(2.02,9.27,24.39), v = slope(2.115,9.33,27.03)
      roof(left(24.31),rightEdge(24.31),u)
      roof(u,rightEdge(24.31),rightEdge(t),v)
      roof(v,rightEdge(t),slope(2.115,9.33,t))
      wall(outline[15],outline[14],8.02,9.27)
      wall(outline[14],outline[13],9.27,9.33)
    } else roof(left(0),rightEdge(0),rightEdge(t),left(s))
    if (i===1 || i===2)
      roof(left(s),rightEdge(t),slope(X,11.71,30),slope(x,11.71,30))
  }
  wall(outline[15],outline[0],8.02,8.02)
  wall(outline[1],[right(30),30],8,8)
  // Shorter rear ridge, with the valley returned to the aisle eaves.
  const r = right(30)
  roof([2.115,9.33,-29.72],[6.47,12.03,-29.72],[6.47,11.71,-30],[2.115,11.71,-30])
  roof([18.06,11.92,-29.81],[r,8,-29.81],[r,11.71,-30],[18.06,11.71,-30])
  face([[r,8,-29.81],[r,8,-30],[r,11.71,-30]],ashlar)
  wall([r,30],[right(32.4),32.4],11.71,12.66)
  wall([right(32.4),32.4],outline[2],12.66,rear(outline[2][1]))
  roof([2.115,11.71,-30],[r,11.71,-30],[right(32.4),12.66,-32.4],[2.115,12.66,-32.4])
  const back = [...outline.slice(2,9),end[1]]
  for (let i=0;i<back.length-1;i++) {
    const [x,z]=back[i], [X,Z]=back[i+1]
    roof([x,rear(z),-z],[X,rear(Z),-Z],[X,12.66,-32.4],[x,12.66,-32.4])
  }
  // Transverse roof meets the nave inside the crossing; close the exposed gables.
  for (let i=0; i<2; i++) {
    const [z,y]=fit.cross[i], [Z,h]=fit.cross[i+1]
    roof([0,y,-z],[right(z),y,-z],[right(Z),h,-Z],[0,h,-Z])
    wall([right(z),z],[right(Z),Z],y,h,8)
    wall([0,z],[0,Z],y,h,8.02)
  }
  for (const z of [14.54,24.31]) {
    const y = z>20 ? 11.72 : 11.34
    wall([0,z],[6.3,z],y,y,8)
    wall([18.1,z],[right(z),z],y,y,8)
  }
  box(11.24,15.4,-20.62,13.16,18.92,-18.69,shade)
  for (const [p,q] of [[[11.24,18.69],[13.16,18.69]],[[13.16,18.69],[13.16,20.62]],
    [[13.16,20.62],[11.24,20.62]],[[11.24,20.62],[11.24,18.69]]])
    roof([p[0],18.92,-p[1]],[q[0],18.92,-q[1]],[12.2,21.19,-19.65])
}

// Pointed arch in section: two curved halves and a narrow ridge at the apex.
function arch(f, x, r, sill, spring, rise, top, width, depth, color, wall = ashlar) {
  const { face } = f
  const n = r > 1 ? 12 : 6
  const path = i => {
    const t = (i/n-0.5)*Math.PI
    return [x+r*Math.sin(t), spring+rise*Math.cos(t)*(1-0.22*Math.abs(Math.sin(t)))]
  }
  panel(f,x-r,sill,x+r,spring,-depth,color,color===pane ? 9.375 : 0)
  face([[x-r,sill,0],[x+r,sill,0],[x+r,sill,-depth],[x-r,sill,-depth]],stone)
  for (const a of [x-r,x+r]) {
    face([[a,sill,0],[a,spring,0],[a,spring,-depth],[a,sill,-depth]],shade)
    f.box(a-0.086,sill,-0.15,a+0.086,spring,0.11,pale)
  }
  for (let i=0; i<n; i++) {
    const [a,y]=path(i), [b,h]=path(i+1)
    const pair=(z,v)=>[[a,y+v,z],[b,h+v,z]]
    const strip=(z,v,Z,V,c)=>face([...pair(z,v),...pair(Z,V).reverse()],c)
    face([[x,spring,-depth],...pair(-depth,0)],color,color===pane ? 9.375 : 0)
    strip(-depth,0,-0.15,0,edge)
    strip(-0.15,0,0.06,0.4*width,shade)
    strip(0.06,0.4*width,0.11,0.65*width,pale)
    strip(0.11,0.65*width,0,width,stone)
    face([...pair(0,width),[b,top,0],[a,top,0]],wall)
  }
}

function row(f, centers, r, y, spring, rise, top, w, depth, color, l, end, wall) {
  for (const x of centers) {
    panel(f,l,y,x-r,top,0,wall)
    arch(f,x,r,y,spring,rise,top,w,depth,color,wall)
    l=x+r
  }
  panel(f,l,y,end,top,0,wall)
}

function roundel({face}, x, y, z, r) {
  for(let i=0;i<16;i++) {
    const p=(j,R)=>[x+R*Math.cos(j*Math.PI/8),y+R*Math.sin(j*Math.PI/8),z]
    face([[x,y,z],p(i,r),p(i+1,r)],edge)
    face([p(i,r),p(i+1,r),p(i+1,r*1.21),p(i,r*1.21)],pale)
  }
}

function pinnacle(f,x,y,z,r,h) {
  f.box(x-r,y,z-r,x+r,y+h*0.51,z+r,pale)
  f.box(x-r*1.16,y+h*0.47,z-r*1.16,x+r*1.16,y+h*0.55,z+r*1.16,stone)
  const a=[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]]
  for(let j=0;j<4;j++) {
    const [u,v]=a[j], [U,V]=a[(j+1)%4]
    f.face([[u,y+h*0.55,v],[U,y+h*0.55,V],[x,y+h,z]],pale,0,0.78+0.06*j)
  }
}

function buttress(f,x,top) {
  let low=-0.55
  for (const [y,d,r] of [[1.2,0.66,0.55],[5.41,0.52,0.46],[9.06,0.42,0.39],[top,0.28,0.32]]) {
    f.box(x-r,low,-0.15,x+r,y,d,stone)
    f.box(x-r-0.08,y-0.16,-0.19,x+r+0.08,y,d+0.13,pale)
    low=y
  }
  pinnacle(f,x,top,0.05,0.31,1.52)
}

function tracery(f,x,r,y,spring,rise,n,z) {
  const w = 2*r/n
  for (let i=0;i<n;i++) {
    const a=x-r+i*w, t=Math.asin((a+w/2-x)/r)
    const h=spring + rise*Math.cos(t)*(1-0.22*Math.abs(Math.sin(t))) - 0.52
    const p=(j,v)=>[a+w/2-Math.cos(j*Math.PI/8)*(w/2-0.045),h+0.47*Math.sin(j*Math.PI/8)+v,z]
    for(let j=0;j<8;j++) f.face([p(j,0),p(j+1,0),p(j+1,0.07),p(j,0.07)],shade)
    if (i) {
      const s=Math.asin((a-x)/r), H=spring+rise*Math.cos(s)*(1-0.22*Math.abs(Math.sin(s)))
      const b = i%2 ? 0.048 : 0.086
      f.box(a-b,y,z-0.09,a+b,H,z+0.06,shade)
      panel(f,a-b/2,y,a+b/2,H,z+0.084,stone)
    }
  }
  for (let h=y+0.82;h<spring;h+=0.87) panel(f,x-r,h,x+r,h+0.047,z-0.03,edge)
}

function entrance(f) {
  const { box,face }=f
  const l=6.47, r=18.75
  const portals=[[9.46,1.09,3.14,0.76],[12.52,1.66,3.35,1.08],[15.59,1.08,3.14,0.76]]
  let last=l
  for(const [x,a,h,rise] of portals) {
    panel(f,last,-0.61,x-a,5.43,0,ashlar)
    arch(f,x,a,-0.61,h,rise,5.43,0.42,0.61,iron)
    panel(f,x-a+0.08,0.14,x+a-0.08,h,-0.53,0x503c32)
    for (const t of [-1,1]) {
      const j=x+t*(a+0.09)
      box(j-0.08,0,-0.42,j+0.08,5.32,0.15,pale)
      box(j-0.16,0.05,-0.41,j+0.16,0.54,0.21,stone)
      panel(f,x+t*a/2-0.22,1.02,x+t*a/2+0.22,2.48,-0.51,edge)
    }
    panel(f,x-0.04,0.14,x+0.04,h,-0.49,iron)
    pinnacle(f,x,h+rise+0.31,0.07,0.085,0.62)
    last=x+a
  }
  panel(f,last,-0.61,r,5.43,0,ashlar)
  for (let i=0;i<15;i++) {
    const x=8.27+i*0.6
    roundel(f,x,5.08,0.085,0.14)
  }
  arch(f,12.49,3.93,5.43,8.94,3.32,13.34,0.89,0.48,pane)
  for (const [a,b,y] of [[l,8.56,12.03],[r,16.42,11.37]])
    face([[a,5.43,0],[b,5.43,0],[b,13.34,0],[a,y,0]],ashlar)
  tracery(f,12.49,3.93,5.43,8.94,3.32,8,-0.28)
  box(8.22,5.32,-0.15,16.68,5.51,0.27,pale)
  // Coupled gable slopes, slate edge and raised stone coping.
  const peak=12.21
  for (const [a,b,y,c] of [[l,peak,12.03,8.56],[r,peak,11.37,16.42]]) {
    const e=[a,y,0], h=[b,16.82,0]
    face([e,h,[c,13.34,0]],ashlar)
    face([[b,13.34,0],h,[c,13.34,0]],ashlar)
    face([[a,y,0.35],[b,16.82,0.35],h,e],slate,5)
    face([[a,y,0.35],[b,16.82,0.35],[b,17.06,0.35],[a,y+0.24,0.35]],pale)
  }
  buttress(f,6.41,11.15)
  buttress(f,18.49,11.86)
}

function aisle(f) {
  panel(f,0,-0.61,6.47,2.1,0,ashlar)
  row(f,[2.54],0.22,2.1,3.52,0.27,5.84,0.12,0.2,pane,0,6.47,ashlar)
  row(f,[1.2,2.46,3.73,5],0.44,5.76,7.35,0.49,8.17,0.19,0.24,pane,0,6.47,ashlar)
  for (const y of [1.2,5.66,8.02]) f.box(0,y,-0.15,6.47,y+0.15,0.22,pale)
  // Short slope, returning to the taller nave behind the lower row of lights.
  f.face([[0,8.17,0.12],[6.47,8.17,0.12],[6.47,10.98,-2.8],[0,10.98,-2.8]],slate,5)
  f.face([[0,8.17,0.12],[0,10.98,-2.8],[0,8,-2.8]],ashlar)
  f.face([[0,8.02,0],[6.47,8.02,0],[6.47,12.03,0]],slate,5)
}

// South return visible behind the nave uses the same paired mouldings.
function belfry(f,l,w,x,h) {
  const {box}=f
  row(f,[x],1.09,15.18,20.62,1.8,h,0.74,0.76,pane,l,w,stone)
  tracery(f,x,1.09,15.18,20.62,1.8,3,-0.53)
  for (let y=15.32;y<21.46;y+=0.24) {
    const a=y>20.74 ? 0.69 : 1.06
    panel(f,x-a,y,x+a,y+0.057,-0.59,shade)
  }
  for (const a of [x-1.18,x+1.18]) {
    box(a-0.12,14.8,-0.13,a+0.12,20.63,0.18,pale)
    box(a-0.22,20.45,-0.18,a+0.22,20.68,0.25,stone)
  }
}

function tower(f,h) {
  const { face, box, length: w }=f, l=18.75, x=(l+w)/2
  face([[w,7.67,0],[w,7.67,-5.68],[w,h,-5.68],[w,h,0]],stone)
  const side = {
    face: (points,...args) => face(points.map(([u,y,v])=>[l-v,y,u-5.68]),...args),
    box: (a,y,z,b,Y,Z,...args) => box(l-Z,y,a-5.68,l-z,Y,b-5.68,...args),
  }
  panel(side,0,7.67,5.68,15.18,0,stone)
  belfry(side,0,5.68,2.84,h)
  panel(f,l,7.68,w,h,-5.68,shade)
  panel(f,l,-0.61,w,1.5,0,ashlar)
  row(f,[x],0.64,1.5,3.58,0.69,5.42,0.27,0.26,pane,l,w,ashlar)
  row(f,[x],0.22,6.16,7.14,0.39,8.63,0.21,0.24,pane,l,w,ashlar)
  panel(f,l,8.63,w,14.49,0,ashlar)
  roundel(f,x,10.21,0.06,0.73)
  belfry(f,l,w,x-0.16,h)
  for (const a of [l+0.23,w-0.32]) {
    buttress(f,a,12.84)
    box(a-0.25,12.83,-0.3,a+0.25,h,0.2,pale)
  }
  for (const y of [1.27,5.21,8.49,13.53,14.2,24.39]) box(l-0.11,y,-5.78,w+0.11,y+0.15,0.31,pale)
  box(l-0.16,h-0.34,-5.88,w+0.16,h,0.21,slate,5)
  for (const a of [l+0.36,w-0.36]) {
    for (const z of [-5.28,-0.31]) pinnacle(f,a,h,z,0.38,a>x ? 3.39 : 2.35)
    box(a-0.18,h,-5.28,a+0.18,h+0.69,-0.31,stone)
  }
  for (const z of [-5.29,-0.31]) {
    box(l+0.42,h,z-0.1,w-0.42,h+0.82,z+0.1,stone)
    for (let i=0;i<5;i++) {
      const a=x+(i-2)*0.86
      face([[a-0.33,h,z+0.14],[a+0.33,h,z+0.14],[a+0.33,h+0.44,z+0.14],[a-0.33,h+0.44,z+0.14]],edge)
      face([[a-0.33,h+0.44,z+0.14],[a+0.33,h+0.44,z+0.14],[a,h+0.72,z+0.14]],edge)
    }
  }
}

function approach(f) {
  const { box, face }=f
  const blue=0x1a54a1, trim=0x173c75
  for (const [l,r] of [[0,8.07],[17.02,f.length]]) {
    for (const y of [0.23,1.14,1.27]) box(l,y,1.52,r,y+0.05,1.575,iron)
    for (let x=l+0.09;x<r;x+=0.157) box(x-0.017,-0.12,1.53,x+0.017,1.39,1.56,iron)
  }
  for (const x of [9.85,15.19]) box(x-0.049,0,4.57,x+0.049,2.75,4.668,iron)
  for (let i=0;i<3;i++) box(8.07,-0.43,-0.58,17,0.43-i*0.14,0.39+i*0.31,shade)
  const a=t=>[12.52-1.61*Math.cos(t),3.08+1.18*Math.sin(t),0.04]
  const b=t=>[12.52-2.79*Math.cos(t),2.54+0.92*Math.sin(t),4.71]
  for (let i=0;i<16;i++) {
    const t=i*Math.PI/16,u=t+Math.PI/16
    face([a(t),a(u),b(u),b(t)],blue,0,0.72+0.3*Math.sin(t))
    face([[12.52,2.54,4.71],b(t),b(u)],trim)
  }
  box(9.73,2.42,4.6,15.31,2.54,4.73,trim)
  panel(f,12.49,2.69,12.55,3.29,4.74,pale)
  panel(f,12.3,3.04,12.74,3.11,4.75,pale)
}

// Broken joints in the rough masonry, confined to the photographed solid piers.
function courses(f) {
  const stones = [0xa6a29c,0xb7b3ad,0xb2afa7,0xbebab2,0xaaa6a0]
  for (const [l,r,b,t] of [[0,2.16,1.4,5.66],[2.92,5.93,1.4,5.66],
    [6.89,8.22,1.26,9.26],[16.77,18.06,1.26,9.26],[19.57,23.5,11.27,13.43]]) {
    for (let i=0;i<(t-b)/0.255-1;i++) {
      const y=b+i*0.255
      for (let a=l-(i%2)*0.36,j=0; a<r; a+=0.73,j++) {
        const u=Math.max(a,l), v=Math.min(a+0.706,r)
        if (v-u>0.06) panel(f,u,y,v,y+0.23,0.025,stones[(i*3+j*7)%5])
      }
    }
  }
}

export function draw(m,spec) {
  const f=rowFrame(m,spec.ring[0],spec.ring[1],-0.68)
  mass(f,spec)
  entrance(f)
  aisle(f)
  tower(f,spec.fit.tower)
  approach(f)
  courses(f)
}
