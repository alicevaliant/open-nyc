// Saint Catherine of Siena: an East 68th Street front and setback belfry.
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const red = 0xb55f46, mortar = 0x794133, pale = 0xe5d4b8, shadow = 0x8c7665
const stone = 0xc2a888, iron = 0x312e32, wood = 0x774127, slate = 0x6b5450

function shell(f, fit) {
  const { face, length } = f
  const [a,b,c,e,g,h] = fit.planes
  const roof = (x,d) => [x, Math.min(a+b*x+c*d, e+g*x+h*d), -d]
  const ridge = d => roof((e-a + (h-c)*d)/(b-g),d)
  const wall = (p,q) => face([[p[0],-0.47,p[2]], [q[0],-0.47,q[2]], q,p], mortar)
  const row = (l,r,d) => [roof(l,d),ridge(d),roof(r,d)]
  function slope(p,q) {
    for (let i=0; i<2; i++) face([p[i],p[i+1],q[i+1],q[i]], slate,5)
    wall(p[0],q[0])
    wall(p[2],q[2])
  }
  // Corners in the front frame, short returns squared to the closest strip.
  const start = row(0,length,0), step = row(-0.11,10.83,5.67)
  const wide = row(-2.13,12.67,5.67), end = row(-2.92,11.88,45.1)
  const neck = row(-0.67,11.88,45.1), apse = row(-0.84,11.73,55.18)
  slope(start,step)
  slope(wide,end)
  slope(neck,apse)
  wall(step[0],wide[0])
  wall(step[2],wide[2])
  wall(end[0],neck[0])
  const rear = [[-0.84,15.38,-55.18],[2.64,15.38,-58.33],[6.68,15.38,-58.55],[9.71,15.38,-55.07]]
  face(rear, slate,5)
  for (let i=1;i<4;i++) wall(rear[i-1],rear[i])
  for (let i=0;i<2;i++) wall(apse[i],apse[i+1])
  const lower = [[11.96,39.18],[18.3,39.13],[17.85,54.51],[16.45,57.88],[13.42,57.71],[11.73,55.18]]
    .map(([x,d]) => [x,6.74,-d])
  for (let i=1;i<lower.length;i++) {
    wall(lower[i-1],lower[i])
    if (i > 1) face([lower[0],lower[i-1],lower[i]],slate,5)
  }
}

// Blank masonry: keep shader bond but cut all the lights here. Both front
// planes use the same wall direction so recesses and joint depths stay local.
function mason(m, [a,b], length) {
  const unit = TILE/4096, dx = (b[0]-a[0])*unit/length, dz = (b[1]-a[1])*unit/length
  const code = wallPlan(length,17.5,1,length,5,0,'blank').code
  return function brick(points) {
    const ids = points.map(([x,y,z]) => m.vertex(a[0]*unit+dx*x-dz*z, y-0.68, a[1]*unit+dz*x+dx*z, red,3,code,x/2.39))
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
}

function panel(f,l,b,r,t,z,color,kind = 0) {
  f.face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],color,kind)
}

function wall(brick,l,r,t,z,holes) {
  const levels = [...new Set([-0.47,t,...holes.flatMap(([,b,,h]) => [b,h])])].sort((a,b) => a-b)
  for (let i=1; i<levels.length; i++) {
    const b = levels[i-1], h = levels[i], edges = [l,r]
    for (const [x,low,w,high] of holes) if (low<=b && h<=high) edges.push(x-w,x+w)
    edges.sort((a,b) => a-b)
    for (let j=0; j<edges.length; j+=2) {
      const a = edges[j], c = edges[j+1]
      brick([[a,b,z],[c,b,z],[c,h,z],[a,h,z]])
    }
  }
}

// Two circular arcs meeting at a point. Stitch the wall spandrel to the
// outer profile, then step the archivolts down into the reveal.
function lancet(f,brick,x,b,w,t,rise,z,depth,frame,fill,kind = 0) {
  const spring = t-rise
  const curve = (i, inset, d) => {
    const u = (i-10)/10, dy = Math.sqrt(Math.max(0,1-(0.3+0.7*Math.abs(u))**2))/Math.sqrt(0.91)
    return [x+u*(w-inset),spring+dy*(rise-inset),z+d]
  }
  for (let i=0;i<20;i++) {
    const p = curve(i,0,0), q = curve(i+1,0,0), spandrel = [p,q]
    if (i!==9) spandrel.push([q[0],t,z])
    if (i!==10) spandrel.push([p[0],t,z])
    brick(spandrel)
    let last = 0, d = 0
    for (const [inset,step,color] of frame) {
      f.face([curve(i,last,d),curve(i+1,last,d),curve(i+1,inset,step),curve(i,inset,step)],color,0,i%2 ? 1 : 0.925)
      last = inset
      d = step
    }
    f.face([[x,spring,z-depth],curve(i,last,-depth),curve(i+1,last,-depth)],fill,kind)
  }
  for (const s of [-1,1]) {
    let u = x+s*w, d = z
    for (const [inset,step,color] of frame) {
      const v = x+s*(w-inset), e = z+step
      f.face([[u,b,d],[u,spring,d],[v,spring,e],[v,b,e]],color)
      u = v
      d = e
    }
  }
  const radius = w - frame.at(-1)[0]
  panel(f,x-radius,b,x+radius,spring,z-depth,fill,kind)
  f.face([[x-w,b,z],[x+w,b,z],[x+radius,b,z-depth],[x-radius,b,z-depth]],shadow)
}

const voussoirs = [[0.048,0.041,red],[0.107,-0.046,mortar],[0.135,-0.123,red],[0.165,-0.216,mortar]]
function light(f,brick,x,w,t,rise) {
  const b = 7.78, r = w-0.165, top = t-rise
  lancet(f,brick,x,b,w,t,rise,0,0.216,voussoirs,0x56606b,9.375)
  for (let h=b+0.465; h<top; h+=1.013) panel(f,x-r,h-0.024,x+r,h+0.024,-0.173,iron)
  for (let j=-1;j<=1;j++) {
    const u = x+j*r*0.5
    panel(f,u-0.013,b,u+0.013,top+0.31,-0.186,iron)
  }
  // A pale zig-zag between the leads, not a claim about the scenes in the glass.
  for (let j=0;j<4;j++) {
    const u = x-r+j*r*0.5
    for (let h=b;h<top-0.23;h+=0.27) {
      const k = j%2 ? h : h+0.236, y = j%2 ? h+0.236 : h
      f.face([[u,k,-0.195],[u+0.5*r,y,-0.195],[u+0.5*r,y+0.017,-0.195],[u,k+0.017,-0.195]],0xb3b4aa)
    }
  }
  f.box(x-w-0.08,7.64,-0.1,x+w+0.08,b,0.124,pale)
}

function belfry(f,brick) {
  const l = 11.84, r = 17.39, x = (l+r)*0.5, z = -5.84, rear = -10.99
  const axes = [x-0.795, x+0.795]
  const holes = axes.map(u => [u,17.95,0.62,21.28])
  wall(brick,l,r,22.45,z,holes)
  panel(f,l,17.91,r,21.29,z-0.41,iron)
  panel(f,l,-0.47,r,22.45,rear,mortar)
  for (const u of [l,r]) {
    f.face([[u,-0.47,z],[u,-0.47,rear],[u,22.45,rear],[u,22.45,z]],red,0,0.81)
    f.box(u===l ? u : u-1.07,5,z,u===l ? u+1.07 : u,22.33,z+0.123,red)
  }
  for (const u of axes) {
    lancet(f,brick,u,17.95,0.62,21.28,0.826,z,0.216, voussoirs,0x171419)
    for (let j=-3; j<4; j++) f.box(u+j*0.121-0.017,17.95,z-0.14,u+j*0.121+0.017,18.61,z-0.096,iron)
    f.box(u-0.45,18.58,z-0.15,u+0.45,18.63,z-0.08,iron)
  }
  for (const u of [l,r-1.07]) f.box(u,20.35,z,u+1.07,20.548,z+0.164,pale)
  f.box(l,17.71,z-0.1,r,17.95,z+0.192,pale)
  f.box(x-0.81,16.65,z,x+0.81,17.71,z+0.195,stone)
  f.box(x-0.49,16.805,z,x+0.49,17.645,z+0.224,pale)
  for (const u of [x-0.369,x+0.369]) f.box(u-0.175,15.92,z,u+0.175,16.65,z+0.222,iron)
  f.box(l-0.124,22.19,rear-0.114,r+0.124,22.39,z+0.245,shadow)
  f.box(l-0.185,22.39,rear-0.148,r+0.185,22.56,z+0.307,pale)
  const base = [[l,22.56,z],[r,22.56,z],[r,22.56,rear],[l,22.56,rear]]
  for (let i=0; i<4; i++) f.face([base[i],base[(i+1)%4],[14.46,24.15,-8.1]],slate,5)
}

function medallion(f,x,y,z,r,color) {
  const p = i => [x+r*Math.cos(i*Math.PI/6), y+r*Math.sin(i*Math.PI/6), z]
  for (let i=0;i<12;i++) f.face([p(i),p(i+1),[x,y,z+0.08]],color,0,0.89+0.14*Math.sin(i*Math.PI/6))
}

function portal(f,brick,x,b,w,t,rise) {
  const steps = [[0.04,0.063,shadow],[0.132,0.128,pale],[0.202,0.079,stone],[0.237,0.106,pale],
    [0.273,0.045,shadow],[0.358,-0.066,pale],[0.416,-0.33,stone]]
  lancet(f,brick,x,b,w,t,rise,0,0.33,steps,shadow)
  const high = t-rise
  f.box(x-0.895,b,-0.34,x+0.895,high,-0.26,iron)
  f.box(x-0.89,high,-0.322,x+0.89,high+0.112,-0.174,pale)
  medallion(f,x,high+0.556,-0.313,0.184,pale)
  for (const side of [-1,1]) {
    const u = x + side*0.433
    f.box(u-0.417,b,-0.269,u+0.417,high-0.036,-0.226,wood)
    for (let j=-2;j<=2;j++) panel(f,u+j*0.154-0.006,b,u+j*0.154+0.006,high-0.036,-0.22,0x462c25)
    panel(f,u-0.079,2.446,u+0.079,2.828,-0.211,0x29242a,9.375)
    f.box(u-0.01,2.443,-0.218,u+0.01,2.83,-0.196,stone)
    panel(f,u-0.079,2.536,u+0.079,2.552,-0.203,stone)
    for (const h of [1.49,3.308]) {
      f.box(u-0.343,h,-0.23,u+0.343,h+0.065,-0.16,iron)
      for (const j of [-1,0,1]) medallion(f,u+j*0.314,h+0.033,-0.158,0.051,iron)
    }
    f.box(x+side*0.132-0.083,2.006,-0.23,x+side*0.132+0.083,2.203,-0.153,iron)
    medallion(f,x+side*0.132,2.095,-0.141,0.053,stone)
    for (let i=0;i<4;i++) {
      const a = x+side*(0.163+i*0.117)
      f.face([[a,high+0.187,-0.185],[a+side*0.122,high+0.284,-0.181],
        [x+side*0.181,high+0.515-i*0.046,-0.147]],pale)
    }
  }
  for (let h=1.43; h<3.61; h+=0.485) for (const s of [-1,1]) {
    const u = x+s*1.157
    panel(f,u-0.091,h,u+0.091,h+0.012,0.135,shadow)
  }
}

function incline(f,x,y,u,v,z,w,color) {
  const p = d => [[x,y,d],[u,v,d],[u,v+w,d],[x,y+w,d]]
  const a = p(z), b = p(z-0.14)
  f.face(a,color)
  for (let i=0;i<4;i++) {
    const j = (i+1)%4
    f.face([a[i],a[j],b[j],b[i]],color,0,i===2 ? 1 : 0.68)
  }
}

function shrine(f,x) {
  f.box(x-0.568,3.39,0,x+0.568,7.65,0.054,stone)
  f.box(x-0.985,4.606,0,x+0.985,7.098,0.157,pale)
  panel(f,x-0.772,4.867,x+0.772,6.843,0.168,shadow)
  f.box(x-0.11,4.59,0.154,x+0.11,7.59,0.347,shadow)
  f.box(x-0.903,6.532,0.158,x+0.903,6.745,0.358,shadow)
  f.face([[x-0.994,7.098,0.163],[x+0.994,7.098,0.163],[x,7.682,0.163]],stone)
  for (const s of [-1,1]) {
    incline(f,x,7.558,x+s*1.06,6.977,0.403,0.117,pale)
    incline(f,x,6.249,x+s*0.721,6.606,0.474,0.126,pale)
  }
  for (const j of [-1,0,1]) {
    const u = x+j*0.522, y = j===0 ? 6.564 : 6.04
    f.box(u-0.166,4.752,0.152,u+0.166,4.95,0.469,stone)
    f.face([[u-0.128,4.955,0.398],[u+0.12,4.955,0.405],[u+0.153,y-0.164,0.412],[u-0.119,y-0.146,0.412]],pale)
    f.face([[u-0.128,4.955,0.398],[u-0.015,y-0.165,0.474],[u+0.121,5.205,0.438]],stone)
    medallion(f,u,y,0.439,0.134,pale)
  }
}

function front(f,brick,fit) {
  const { length, box } = f, x = length/2
  wall(brick,0,length,15,0,fit.openings)
  brick([[0,15,0],[x,17.59,0],[length,15,0]])
  for (const [i,hole] of fit.openings.entries()) {
    if (i<2) portal(f,brick,...hole)
    else light(f,brick,hole[0],...hole.slice(2))
  }
  for (const s of [-1,1]) {
    const end = x+s*x
    incline(f,x,17.51,end,14.93,0.12,0.151,pale)
    box(Math.min(end,end-0.55*s),14.89,-0.15,Math.max(end,end-0.55*s),15.044,0.153,pale)
    const u = x+s*1.92
    box(u-0.674,6.708,0,u+0.674,6.93,0.128,pale)
    box(u-0.296,7.025,0,u+0.296,7.564,0.073,pale)
    medallion(f,u,7.312,0.076,0.177,shadow)
    for (const d of [1.144,2.928]) {
      const a = x+s*d
      box(a-0.195,12.103,0,a+0.195,12.531,0.087,pale)
      medallion(f,a,12.321,0.099,0.123,shadow)
    }
    const a = x+s*4.455
    box(a-0.459,1.874,0,a+0.459,3.316,0.119,iron)
    panel(f,a-0.406,1.968,a+0.406,3.239,0.13, s < 0 ? pale : 0x48554c)
  }
  // Four dark pierced corners around the head of the stone cross.
  box(x-0.109,16.91,-0.213,x+0.109,18.383,0.186,stone)
  box(x-0.445,17.596,-0.213,x+0.445,17.812,0.184,stone)
  for (let i=0;i<24;i++) {
    const at = (j,r) => [x+r*Math.cos(j*Math.PI/12),17.7+r*Math.sin(j*Math.PI/12),0.121]
    f.face([at(i,0.293),at(i+1,0.293),at(i+1,0.439),at(i,0.439)],stone)
  }
  shrine(f,x)
  box(x-0.459,2.197,0,x+0.459,3.107,0.127,iron)
  panel(f,x-0.396,2.311,x+0.396,3.055,0.133,pale)
  for (let i=0;i<7;i++) box(x-3.364,-0.23,-0.42,x+3.364,1.12-0.16*i,0.76+0.292*i,pale)
  for (const u of [x-3.22,x,x+3.22]) {
    const height = d => 2.039-0.553*(d-0.71)
    for (let i=0;i<12;i++) {
      const d = 0.71+i*0.162, h = height(d)
      box(u-0.021,h-1.12,d-0.022,u+0.021,h,d+0.022,iron)
    }
    const beam = (d,j) => [u+j*0.037,height(d),d]
    f.face([beam(0.71,-1),beam(0.71,1),beam(2.52,1),beam(2.52,-1)],iron)
    for (const s of [-1,1]) f.face([beam(0.71,s),beam(2.52,s),[u+s*0.037,height(2.52)-0.047,2.52],
      [u+s*0.037,height(0.71)-0.047,0.71]],iron)
  }
}

export function draw(m, {ring,fit}) {
  const f = rowFrame(m,ring[0],ring[1],-0.68), brick = mason(m,ring,f.length)
  shell(f,fit)
  front(f,brick,fit)
  belfry(f,brick)
}
