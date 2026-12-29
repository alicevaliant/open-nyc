import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xb8afa1, cap = 0xd2c9ba, shade = 0x887c71, warm = 0xad9a86
const iron = 0x342f31, voidColor = 0x393437, glass = 0x465361, tile = 0x8a4336
const pi = Math.PI

// A separate wall basis for each return and each facet of the open loggias.
function along(f, x, z, endX, endZ) {
  const length = Math.hypot(endX-x,endZ-z)
  const a = (endX-x)/length, b = (endZ-z)/length
  const face = (pts,...args) => f.face(pts.map(([s,y,t]) => [x+a*s-b*t,y,z+b*s+a*t]),...args)
  return { face, length }
}

function rect({ face }, l, y, r, h, z, col, kind = 0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],col,kind)
}

// Round heads with a projecting outer rim and shaded reveal.
function arch(f, x, y, spring, r, z, pane, rim = cap, w = 0.09) {
  const { face } = f, kind = pane === glass ? 9.375 : 0
  rect(f,x-r,y,x+r,spring,z,pane,kind)
  for (const u of [x-r,x+r]) {
    const v = u < x ? u-w : u+w
    rect(f,Math.min(u,v),y,Math.max(u,v),spring,z+0.1,rim)
    face([[u,y,z],[u,spring,z],[u,spring,z+0.1],[u,y,z+0.1]],shade)
  }
  const p = (i,b,t) => [x+b*Math.cos(pi*i/8),spring+b*Math.sin(pi*i/8),t]
  for (let i = 0; i < 8; i++) {
    face([[x,spring,z],p(i,r,z),p(i+1,r,z)],pane,kind)
    face([p(i,r,z),p(i+1,r,z),p(i+1,r,z+0.1),p(i,r,z+0.1)],shade)
    face([p(i,r,z+0.1),p(i+1,r,z+0.1),p(i+1,r+w,z+0.1),p(i,r+w,z+0.1)],rim)
  }
}

function roundel({ face }, x, y, r, z, col, frame, kind = 0) {
  const p = (i,b,t) => [x+b*Math.cos(pi*i/8),y+b*Math.sin(pi*i/8),t]
  for (let i = 0; i < 16; i++) {
    face([[x,y,z],p(i,r,z),p(i+1,r,z)],col,kind)
    face([p(i,r,z+0.027),p(i+1,r,z+0.027),p(i+1,r+0.08,z+0.027),p(i,r+0.08,z+0.027)],frame)
  }
}

function vestibule(f) {
  const { box, face } = f
  // The two-stage wall behind the archivolts. The door pair is not a
  // continuous glazed floor below the rosette.
  box(2.01,0,-1.07,9.17,8.75,-0.7,shade)
  box(2.69,3.27,-0.72,8.49,5.54,-0.55,stone)
  for (const y of [3.32,3.59,5.28,5.49]) box(2.64,y,-0.56,8.54,y+0.1,-0.39,cap)
  for (const x of [4.1,7.08]) {
    box(x-1.22,0.36,-0.69,x+1.22,3.28,-0.48,0x802d29)
    for (let j = -5; j <= 5; j++) rect(f,x+j*0.2-0.016,0.37,x+j*0.2+0.016,3.27,-0.45,0x521f1e)
    for (const u of [x-1.31,x+1.31]) {
      box(u-0.09,0.35,-0.64,u+0.09,3.29,-0.25,cap)
      box(u-0.16,3.04,-0.62,u+0.16,3.28,-0.21,shade)
    }
    for (const u of [x-0.12,x+0.12]) box(u-0.03,1.34,-0.47,u+0.03,1.75,-0.37,0xb89559)
  }
  roundel(f,5.59,4.42,0.37,-0.49,warm,cap)
  for (let j = 0; j < 3; j++) box(2.42,0,-0.51+j*0.36,8.76,0.42-0.14*j,-0.15+j*0.36,shade)
  rect(f,2.65,5.57,8.53,8.75,-0.63,iron)
  for (const x of [3.62,7.56]) arch(f,x,5.67,7.67,0.66,-0.54,glass,iron)
  for (const x of [4.72,5.59,6.46]) arch(f,x,5.67,6.78,0.38,-0.54,glass,iron,0.05)
  roundel(f,5.59,8.57,1.31,-0.53,glass,iron,9.375)
  for (let i = 0; i < 5; i++) {
    const t = (i+1)*pi/6
    roundel(f,5.59+2.12*Math.cos(t),8.34+2.12*Math.sin(t),0.5,-0.51,i%2 ? 0x51525a : 0x4e6778,iron,9.375)
  }
  for (const y of [6.37,8.05,8.93]) rect(f,2.85,y,8.33,y+0.055,-0.42,iron)
  for (const x of [5.02,6.16]) rect(f,x,7.42,x+0.047,9.75,-0.42,iron)
  // Successive recessed, carved and smooth rings share a single spring.
  const p = (j,r,z) => [5.59+r*Math.cos(j*pi/32),8.75+r*Math.sin(j*pi/32),z]
  const profile = [[2.92,-0.58,shade],[2.92,-0.27,shade],[3.16,-0.17,cap],
    [3.29,-0.18,warm],[3.39,-0.03,stone],[3.54,0.02,cap],[3.68,0.13,shade],
    [3.8,0.24,cap],[4.06,0.29,warm],[4.18,0.29,cap],[4.37,0.03,shade],
    [4.57,0.2,stone],[4.75,0.27,cap],[4.75,0.02,stone]]
  for (let j = 0; j < 32; j++) {
    face([[5.59,8.75,-0.63],p(j,3.08,-0.63),p(j+1,3.08,-0.63)],iron)
    for (let k = 1; k < profile.length; k++) {
      const [r,z] = profile[k-1], [s,t,c] = profile[k]
      face([p(j,r,z),p(j+1,r,z),p(j+1,s,t),p(j,s,t)],k===11 && j%2 ? shade : c)
    }
    if (!(j%2)) face([p(j,2.78,-0.22),p(j+0.54,2.78,-0.22),p(j+0.64,3.08,-0.12),p(j,3.08,-0.12)],stone)
    const a = p(j,4.75,0.02), b = p(j+1,4.75,0.02)
    face([a,b,[b[0],16.3,0.02],[a[0],16.3,0.02]],stone)
  }
  for (const side of [-1,1]) {
    const cx = 5.59 + side*4.17
    box(cx-1.4,-0.36,-1.05,cx+1.4,8.75,0,stone)
    box(cx-1.44,8.36,-0.92,cx+1.44,8.73,0.23,cap)
    box(cx-1.3,8.14,-0.42,cx+1.3,8.34,0.08,shade)
    box(cx-1.4,0,-0.62,cx+1.4,0.68,0.14,shade)
    const left = side===-1 ? 0 : 10.34
    box(left,8.72,-1.05,left+0.84,16.29,0.018,stone)
    for (let j = 0; j < 3; j++) {
      const x = cx-side*(1.17-j*0.19)
      box(x-0.075,0.66,-0.41,x+0.075,8.22,0.05+j*0.066,j%2 ? warm : cap)
    }
    for (const x of [cx-0.31,cx+0.31]) roundel(f,x,14.96,0.275,0.08,warm,cap)
    for (const y of [14.42,15.53]) box(cx-1.25,y,0.02,cx+1.25,y+0.095,0.11,cap)
    roundel(f,cx,5.12,0.38,0.07,shade,iron)
    box(cx-0.08,4.76,0.11,cx+0.08,5.77,0.44,iron)
    for (const dx of [-0.31,0.31]) box(cx+dx-0.11,5.36,0.32,cx+dx+0.11,5.74,0.53,0xead9af)
    box(cx-0.66,1.58,0,cx+0.66,3.34,0.13,iron)
    rect(f,cx-0.53,1.76,cx+0.53,3.17,0.153,stone)
    face([[cx-0.85,3.33,0.16],[cx+0.85,3.33,0.16],[cx,3.91,0.16]],iron)
  }
  for (const [y,h,z,c] of [[16.18,16.44,0.2,cap],[16.44,16.82,0.1,shade],[16.82,17,0.31,cap],
    [17,17.44,0.04,stone],[17.44,17.63,0.22,cap]]) box(-0.06,y,-1.02,11.24,h,z,c)
  for (let i = 0; i < 30; i++) box(0.03+i*0.377,16.47,0.09,0.26+i*0.377,16.84,0.31,stone)
}

function drum({ face }, x, z, y, r, h, b, c, n = 16) {
  const p = (i,a,t) => [x+a*Math.cos(i*2*pi/n),t,z+a*Math.sin(i*2*pi/n)]
  for (let i = 0; i < n; i++) {
    face([p(i,r,y),p(i+1,r,y),p(i+1,b,h),p(i,b,h)],c,0,0.95+0.08*Math.cos(2*pi*i/n))
    face([[x,h,z],p(i,b,h),p(i+1,b,h)],c)
  }
}

// Octagonal bell stages, with daylight through the arch openings.
function lantern(f, x, z, y, h, r) {
  const p = i => [x+r*Math.sin(i*pi/4),z+r*Math.cos(i*pi/4)]
  drum(f,x,z,y,r+0.09,y+0.24,r+0.15,cap,8)
  for (let i = 0; i < 8; i++) {
    const [u,v] = p(i), g = along(f,u,v,...p(i+1)), a = g.length/2
    drum(f,u,v,y+0.21,0.095,h-0.91,0.09,stone,6)
    drum(f,u,v,h-1.08,0.14,h-0.85,0.155,cap,6)
    const edge = j => [a+(a-0.09)*Math.cos(j*pi/6),h-0.96+0.43*Math.sin(j*pi/6),0]
    for (let j = 0; j < 6; j++) {
      const b = edge(j), c = edge(j+1)
      g.face([b,c,[c[0],h-0.21,0],[b[0],h-0.21,0]],stone)
    }
  }
  drum(f,x,z,h-0.32,r+0.05,h,r+0.12,cap,8)
}

function gallery(f) {
  const { box } = f
  box(0.04,17.55,-3.31,11.14,21.35,-0.63,stone)
  for (let i = 0; i < 5; i++) {
    const x = 3.35 + 1.12*i
    arch(f,x,17.89,20.1,0.42,-0.57,i===2 ? voidColor : shade)
  }
  for (let i = 0; i < 6; i++) {
    const x = 2.79+1.12*i
    box(x-0.078,17.59,-0.64,x+0.078,20.06,-0.34,cap)
    box(x-0.15,19.83,-0.65,x+0.15,20.13,-0.28,warm)
  }
  box(-0.05,21.28,-3.44,11.23,21.48,-0.16,cap)
  box(8.39,17.54,-0.68,11.13,21.37,-0.28,stone)
  for (const x of [9,9.77,10.54]) arch(f,x,17.9,20.19,0.24,-0.21,voidColor)
  lantern(f,9.72,-1.83,21.47,25.37,1.34)
  box(0.03,17.56,-3.36,2.77,25.17,-0.19,stone)
  for (const y of [21.43,22.15,23.33,24.44,25.08]) box(-0.06,y,-3.44,2.85,y+0.16,-0.08,cap)
  arch(f,1.4,21.94,24.02,0.27,0,voidColor)
  drum(f,1.38,-1.68,25.22,1.11,29.17,1.06,warm,8)
  for (let i = 0; i < 8; i++) {
    const t = i*pi/4
    drum(f,1.38+1.03*Math.sin(t),-1.68+1.03*Math.cos(t),25.3,0.103,28.8,0.11,cap,6)
  }
  drum(f,1.38,-1.68,28.65,1.2,29.63,1.16,stone,8)
  lantern(f,1.38,-1.68,29.62,32.93,1.07)
  drum(f,1.38,-1.68,32.91,1.12,33.29,1.05,shade)
  drum(f,1.38,-1.68,33.28,1.11,36.33,0.038,0x80a99f)
}

function turret(f, x, z, r, peak) {
  const level = peak-5.05, base = level-3.67
  drum(f,x,z,-0.39,r,base,r,stone)
  drum(f,x,z,base-0.25,r+0.12,base,r+0.16,cap)
  drum(f,x,z,base,r*0.92,level,r*0.92,shade)
  for (let i = 0; i < 10; i++) {
    const pos = j => [x+r*Math.sin(j*pi/5),z+r*Math.cos(j*pi/5)]
    const g = along(f,...pos(i),...pos(i+1))
    arch(g,g.length/2,base+0.12,level-1.28,g.length*0.344,0.02,voidColor,cap)
    drum(f,...pos(i),base,0.096,level-0.83,0.103,stone,6)
    drum(f,...pos(i),level-1.36,0.16,level-1.15,0.17,cap,6)
    if (!(i%3)) {
      rect(g,0.35,5.5,g.length-0.35,6.88,0.12,iron)
      rect(g,0.39,5.58,g.length-0.39,6.83,0.13,glass,9.375)
    }
  }
  drum(f,x,z,level-0.59,r+0.07,level-0.22,r+0.16,stone)
  drum(f,x,z,level-0.21,r+0.24,level,r+0.26,cap)
  drum(f,x,z,level,r+0.12,peak-0.35,0.14,tile)
  drum(f,x,z,peak-0.35,0.17,peak,0.03,0x91a299)
}

function aisle(g, count) {
  for (let i = 0; i < count; i++) {
    const x = (i+0.5)*g.length/count
    arch(g,x,1.07,6.03,0.64,0.063,glass,cap,0.17)
    for (const y of [2.16,3.78,5.62]) rect(g,x-0.62,y,x+0.62,y+0.095,0.11,iron)
    rect(g,x-0.035,1.12,x+0.035,6.57,0.12,iron)
    rect(g,x-0.78,5.85,x-0.56,6.1,0.21,warm)
  }
  rect(g,0,0,g.length,0.92,0.086,shade)
  rect(g,0,7.11,g.length,7.26,0.23,cap)
}

function annex(f) {
  // Broadway wing beyond the right-hand turret.
  const g = along(f,11.18,0,26.13,-12.13)
  rect(g,8.69,7.21,19.26,8.86,0.01,stone)
  for (let j = 0; j < 4; j++) {
    const x = 10.88+2.19*j
    arch(g,x,5.08,7.36,0.68,0.084,glass,cap,0.16)
    rect(g,x-0.83,4.02,x+0.83,4.83,0.108,shade)
    rect(g,x-0.61,0.79,x+0.61,3.78,0.09,j===1 ? 0x782f2a : glass,j===1 ? 0 : 9.375)
    rect(g,x-0.035,0.8,x+0.035,3.76,0.11,iron)
    rect(g,x-0.035,5.1,x+0.035,7.9,0.12,iron)
  }
  for (const h of [0.51,3.84,4.89,8.65]) rect(g,9.34,h,19.29,h+0.18,0.21,cap)
}

function nave(f) {
  const { face } = f
  // Shorten the eaves at the front where both shoulders turn onto streets.
  const a = [5.45,21.1,-2.45], b = [5.2,21.1,-27.17]
  for (const [l,t,r,h,end,d] of [[0.1,15.87,-3.32,12.54,-3.57,-5.42],
    [11.06,15.63,14.29,12.48,14.04,-6.06]]) {
    const u = [l,t,-2.45], v = [r,h,d], w = [end,h,-27.17]
    face([a,u,v],tile)
    face([a,b,w,v],tile)
    face([u,v,[r,7.2,d],[l,7.2,-2.45]],stone)
    face([v,w,[end,7.2,-27.17],[r,7.2,d]],stone)
    face([b,w,[end,7.2,-27.17],[5.2,7.2,-27.17]],stone)
    face([a,u,[l,7.2,-2.45],[5.45,7.2,-2.45]],stone)
  }
}

function wing(g, start, eave, peak, depth) {
  const { face, length } = g
  const ridge = -depth/2
  for (const z of [0,-depth]) {
    face([[start,eave,z],[length,eave,z],[length,peak,ridge],[start,peak,ridge]],tile)
    if (eave>7.23) rect(g,start,7.21,length,eave,z,stone)
  }
  for (const x of [start,length]) {
    face([[x,eave,0],[x,peak,ridge],[x,eave,-depth]],stone)
    face([[x,7.2,0],[x,eave,0],[x,eave,-depth],[x,7.2,-depth]],stone)
  }
}

export function draw(batch, spec) {
  const [a,b] = spec.ring, f = rowFrame(batch,a,b,-0.68), { face, length } = f
  const k = TILE/4096, u = (b[0]-a[0])*k/length, v = (b[1]-a[1])*k/length
  const plan = spec.ring.map(([i,j])=>[(u*(i-a[0])+v*(j-a[1]))*k,(u*(j-a[1])-v*(i-a[0]))*k])
  const point = (i,y) => [plan[i][0],y,plan[i][1]]
  for (let i = 1; i < plan.length; i++) {
    const j = (i+1)%plan.length
    face([point(i,-0.39),point(j,-0.39),point(j,7.22),point(i,7.22)],stone)
  }
  // Instead of capping the recessed portal through the glass, notch the lid.
  plan.splice(1,0,[0,-1.14],[length,-1.14])
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i,i+3).map(j=>point(j,7.22)),shade,5)
  wing(along(f,-23.11,-21.68,-7.17,-2.8),0,7.28,11.45,13.68)
  wing(along(f,11.18,0,26.13,-12.13),6.8,8.86,12.4,10.92)
  nave(f)
  for (const [l,z,r,d] of [[-4.14,-3.08,0,0],[11.18,0,15.19,-3.25]]) {
    const g = along(f,l,z,r,d)
    aisle(g,3)
    g.face([[0,7.24,0],[g.length,7.24,0],[g.length,9.52,-3.43],[0,9.52,-3.43]],tile)
    for (const x of [0,g.length]) g.face([[x,7.24,0],[x,9.52,-3.43],[x,7.24,-3.43]],stone)
  }
  annex(f)
  turret(f,-6.36,-4.87,2.07,18.41)
  turret(f,15.49,-6.37,1.94,18.08)
  vestibule(f)
  gallery(f)
}
