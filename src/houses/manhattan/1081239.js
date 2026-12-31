// Saint Catherine of Siena: an East 68th Street front and setback belfry.
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { turned } from '../../kit/profiles.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { panel } from '../../kit/panel.js'
import { wallPlan } from '../../facades.js'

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
function lancet(f,brick,x,b,w,t,rise,z,depth,frame,fill,kind = 0,head = fill) {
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
    f.face([[x,spring,z-depth],curve(i,last,-depth),curve(i+1,last,-depth)],head,kind)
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
  const b = 7.78, r = w-0.165, spring = t-rise
  const middle = w > 0.8
  lancet(f,brick,x,b,w,t,rise,0,0.216,voussoirs,0x303b47,9.375,0x20212a)
  // The heads read dark under the deep outer order. Let the shade die
  // into the rectangular glass with a shallow arc, not a straight stripe.
  for (const s of [-1,1]) {
    const p = [x+s*r,spring,-0.209], q = [x,spring,-0.209]
    f.face([p,q,[x,spring-0.13,-0.209],[x+s*r*0.6,spring-0.19,-0.209]],0x282630)
    f.face([p,[x+s*r*0.6,spring-0.19,-0.209],[x+s*r,spring-0.37,-0.209]],0x282630)
  }
  // Four common saddle bars. The lower tier splits only at the sides;
  // the broad middle light continues one full tier above the others.
  const levels = [b,8.87,9.96,11.06,12.14]
  if (middle) levels.push(13.22)
  else levels.splice(1,0,8.32)
  for (const h of levels.slice(1)) {
    f.box(x-r,h-0.033,-0.21,x+r,h+0.033,-0.14,iron)
  }
  if (middle) for (const s of [-1,1]) {
    const u = x+s*0.36
    f.box(u-0.03,b,-0.212,u+0.03,spring+0.48,-0.164,iron)
  }
  // Suggest the pale broken leads in the glass, without drawing the scenes.
  const strips = middle ? 4 : 2
  for (let i=1;i<levels.length;i++) {
    const bottom = levels[i-1], pitch = (levels[i]-bottom)/(!middle && i<3 ? 2 : 4)
    for (let j=0;j<strips;j++) {
      const left = x-r+2*r*j/strips, right = left+2*r/strips
      for (let h=bottom;h<levels[i]-0.1;h+=pitch) {
        const a = j%2 ? h : h+pitch, c = j%2 ? h+pitch : h
        traceryBar(f,[left,a],[right,c],0.026,-0.192,0x717b81)
      }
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
  // A continuous pale spring course reappears on the narrow middle pier.
  const [a,b] = axes
  for (const [p,q] of [[l,a-0.62],[a+0.62,b-0.62],[b+0.62,r]]) {
    f.box(p,20.31,z,q,20.549,z+0.164,pale)
  }
  f.box(l,17.71,z-0.1,r,17.95,z+0.192,pale)
  f.box(x-0.81,16.65,z,x+0.81,17.71,z+0.195,stone)
  f.box(x-0.49,16.805,z,x+0.49,17.645,z+0.224,pale)
  roundel(f,{x,y:17.095,segments:12},({disc,band}) => {
    disc(0.204,z+0.26,stone)
    band(0.204,z+0.26,0.26,z+0.325,pale)
    band(0.26,z+0.325,0.302,z+0.22,shadow)
  })
  f.face([[x-0.174,17.307,z+0.313],[x+0.174,17.307,z+0.313],
    [x+0.332,17.569,z+0.316],[x-0.332,17.569,z+0.316]],stone)
  for (const u of [x-0.369,x+0.369]) {
    panel(f,u-0.179,15.92,u+0.179,16.51,z+0.012,iron)
    f.face([[u-0.179,16.51,z+0.012],[u+0.179,16.51,z+0.012],
      [u+0.241,16.65,z+0.172],[u-0.241,16.65,z+0.172]],shadow)
    for (const s of [-1,1]) {
      const p = u+s*0.179
      f.face([[p,15.92,z+0.012],[p,16.51,z+0.012],
        [p+s*0.062,16.65,z+0.172],[p+s*0.062,15.92,z+0.172]],stone)
    }
  }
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
  // Broad limestone tablet under the winged relief. Omit the inscription.
  f.face([[x-0.804,high+0.104,-0.238],[x+0.804,high+0.104,-0.238],
    [x+0.569,high+0.315,-0.254],[x-0.569,high+0.315,-0.254]],stone)
  medallion(f,x,high+0.55,-0.23,0.161,pale)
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
    const p = (dx,h,d) => [x+side*dx,high+h,d]
    f.face([p(0,0.3,-0.25),p(0.57,0.3,-0.25),p(0.31,0.505,-0.23),p(0,0.47,-0.23)],shadow)
    f.face([p(0.15,0.44,-0.177),p(0.32,0.4,-0.155),p(0.31,0.531,-0.192),p(0.174,0.549,-0.173)],pale)
    f.face([p(0.32,0.4,-0.155),p(0.536,0.339,-0.184),p(0.31,0.531,-0.192)],stone)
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
  // Opposing slopes share their start section. No internal end caps.
  for (let i=0;i<3;i++) {
    const j = (i+1)%4
    f.face([a[i],a[j],b[j],b[i]],color,0,i===2 ? 1 : 0.68)
  }
}

function niche(f,x,middle) {
  // Deep shade below the three small projecting hoods. The carving is
  // reduced to the folds and silhouette visible from across the street.
  const crown = middle ? 7.62 : 6.3, y = middle ? 6.85 : 6.16
  const z = middle ? 0.47 : 0.34, width = middle ? 0.205 : 0.153
  const hood = crown+0.09
  f.box(x-width,crown,z-0.18,x+width,hood+0.15,z+0.14,iron)
  f.box(x-width-0.035,hood+0.13,z-0.2,x+width+0.035,hood+0.21,z+0.183,pale)
  for (const s of [-1,1]) {
    traceryBar(f,[x+s*width,hood+0.14],[x,crown],0.043,z+0.157,stone)
  }
  const foot = 5.02
  f.box(x-width,foot-0.13,0.145,x+width,foot,z+0.147,stone)
  turned(f,x,z,{profile:[[foot-0.32,width*0.56],[foot-0.13,width]],segments:6,color:shadow})
  const hem = middle ? 0.092 : width
  turned(f,x,z,{profile:[[foot,hem],[5.25,hem*0.89],[5.77,width*0.8],[y-0.38,width*0.67],
    [y-0.19,width],[y-0.09,width*0.52]],segments:7,color:pale})
  turned(f,x,z,{profile:[[y-0.1,0.068],[y,0.111],[y+0.106,0.075],[y+0.13,0.025]],segments:7,color:pale})
  traceryBar(f,[x-width*0.7,y-0.31],[x+width*0.68,y-0.18],0.065,z+width,stone)
}

function shrine(f,x) {
  const { box } = f
  // The narrow pier below the figures steps out into the portal shoulders.
  box(x-0.435,3.39,0,x+0.435,5.04,0.054,stone)
  for (const h of [3.39,4.23]) box(x-0.672,h,0,x+0.672,h+0.242,0.076,pale)
  box(x-0.985,4.99,0,x+0.985,7.098,0.157,pale)
  panel(f,x-0.74,5.02,x+0.74,6.92,0.168,0x685448)
  box(x-0.11,4.44,0.154,x+0.11,7.76,0.347,0x58483e)
  box(x-0.9,6.58,0.158,x+0.9,6.79,0.358,0x58483e)
  // Pediment, stepped lip and dark soffit over the crucifix.
  f.face([[x-1.04,7.036,0.324],[x+1.04,7.036,0.324],[x,7.674,0.324]],stone)
  box(x-0.976,6.618,0.147,x+0.976,6.98,0.31,0x695245)
  box(x-1.031,6.93,0.124,x+1.031,7.045,0.461,pale)
  for (const s of [-1,1]) {
    incline(f,x,7.634,x+s*1.06,7.003,0.463,0.117,pale)
    incline(f,x,7.519,x+s*0.83,7.036,0.37,0.068,shadow)
    incline(f,x,6.52,x+s*0.805,6.746,0.58,0.112,pale)
    niche(f,x+s*0.522,false)
  }
  niche(f,x,true)
  // A dark lantern below the central corbel, clear of the door reveals.
  box(x-0.13,3.88,0.054,x+0.13,4.34,0.298,iron)
  panel(f,x-0.084,3.951,x+0.084,4.237,0.313,shadow)
  box(x-0.147,4.29,0.051,x+0.147,4.382,0.343,iron)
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
    const inner = x+s*1.144, outer = x+s*2.92
    box(inner-0.204,12.055,0,inner+0.204,12.49,0.087,pale)
    medallion(f,inner,12.281,0.094,0.136,shadow)
    // The outer winged panels span nearly twice the inner squares.
    box(outer-0.36,12.055,0,outer+0.36,12.49,0.087,pale)
    for (const j of [-1,1]) {
      const tip = outer+j*0.312
      f.face([[outer,12.134,0.123],[tip,12.316,0.11],[tip,12.436,0.135],[outer,12.321,0.184]],shadow)
    }
    medallion(f,outer,12.28,0.14,0.106,stone)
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
