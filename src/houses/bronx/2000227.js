import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { cappedSteps } from '../../kit/entrances.js'
import { sweptRail } from '../../kit/profiles.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xb99a70, footer = 0x9d7e65, common = 0x9b8065
const brown = 0x5b483f, brownLight = 0x8c705a, shadow = 0x463831
const sash = 0x342f2d, glass = 0x273945, glazing = 9.375
const iron = 0x292726, wornIron = 0x51433d

const pi = Math.PI
const curve = ({ x, spring, radius, rise }, i, n, offset = 0) => {
  const a = pi * i / n
  return [x + (radius + offset) * Math.cos(a), spring + (rise + offset) * Math.sin(a)]
}
const segment = (head, bottom, n = 14) => [
  [head.x - head.radius, bottom], [head.x + head.radius, bottom],
  ...Array.from({ length: n + 1 }, (_, i) => curve(head, i, n)),
]
const rectangle = (l, b, r, h) => [[l, b], [r, b], [r, h], [l, h]]

// Triangulate the elevation, with actual openings rather than appliqués.
function elevation(f, outline, holes, z, color, kind = 0, light = 1) {
  const rings = [outline, ...holes]
  const starts = []
  const pts = []
  for (const ring of rings) {
    if (pts.length) starts.push(pts.length)
    pts.push(...ring)
  }
  const indices = earcut(pts.flat(), starts)
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map(j => [...pts[j], z]), color, kind, light)
  }
}

function reveal(f, opening, back, material) {
  opening.forEach((a, i) => {
    const b = opening[(i + 1) % opening.length]
    f.face([[...a, 0], [...b, 0], [...b, back], [...a, back]], material, 0, i === 0 ? 0.91 : 0.7)
  })
}

const sub = (a, b) => a.map((q, i) => q - b[i])
const cross = ([a,b,c], [d,e,f]) => [b*f-c*e, c*d-a*f, a*e-b*d]
const unit = a => { const l = Math.hypot(...a); return a.map(q => q/l) }

// Small bars use a continuous section so curved ironwork still casts a shadow.
function rod(f, path, radius, color, sides = 6) {
  const alongX = Math.abs(path.at(-1)[0] - path[0][0]) > Math.abs(path.at(-1)[1] - path[0][1]) + Math.abs(path.at(-1)[2] - path[0][2])
  const guide = alongX ? [0, 1, 0] : [1, 0, 0]
  const rings = path.map((p, i) => {
    const tangent = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]))
    const u = unit(cross(tangent, guide)), v = cross(tangent, u)
    return Array.from({ length: sides }, (_, j) => {
      const a = 2 * pi * j/sides
      return p.map((q, k) => q + radius * (u[k] * Math.cos(a) + v[k] * Math.sin(a)))
    })
  })
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides
    f.face([rings[i-1][j], rings[i-1][k], rings[i][k], rings[i][j]], color, 0, 0.83 + 0.17 * Math.sin(j * 2 * pi/sides))
  }
  // Each end is a convex planar ring; fan from the rim rather than adding a center.
  const start = rings[0], end = rings.at(-1)
  for (let j = 1; j < sides - 1; j++) {
    f.face([start[0], start[j + 1], start[j]], color)
    f.face([end[0], end[j], end[j + 1]], color)
  }
}

function brickArch(f, head, width, color = [0xac885d, 0xbf9d6c, 0xb49268, 0xb79870]) {
  const n = head.segments
  const mortar = 0x74604c
  archHead(f, head, a => a.band(0, 0.024, width, 0.024, mortar))
  for (let i = 0; i < n; i++) {
    const a = i + 0.035, b = i + 0.965
    const p = curve(head, a, n), q = curve(head, b, n)
    const r = curve(head, b, n, width - 0.012), s = curve(head, a, n, width - 0.012)
    f.face([[...p, 0.039], [...s, 0.052], [...r, 0.052], [...q, 0.039]], color[i % color.length])
    f.face([[...p, 0.024], [...p, 0.039], [...q, 0.039], [...q, 0.024]], color[i % color.length], 0, 0.75)
  }
}

function stair(f) {
  const { box } = f
  const x0 = 0.09, x1 = 2.30, start = 0.91, landing = 2.38
  const riseCount = 13, run = 0.244, stone = 0xa38276, pink = 0xb39587
  box(x0, -0.44, -0.03, x1, landing - 0.094, start, stone)
  box(x0 - 0.026, landing - 0.094, -0.04, x1 + 0.026, landing, start + 0.039, pink)
  const foot = cappedSteps(f, {
    start, height: landing, risers: riseCount, run, bottom: -0.44,
    thickness: 0.065, nosing: 0.039, body: [x0, x1, stone], tread: [x0 - 0.026, x1 + 0.026, pink],
  })
  for (let i = 1; i < riseCount; i++) {
    const z = start + i * run
    const y = landing * (riseCount - i) / riseCount
    f.box(x0 + 0.052, y - 0.055, z + 0.039, x1 - 0.052, y - 0.045, z + 0.046, 0xbf9f91)
  }
  for (const x of [x0 + 0.035, x1 - 0.035]) {
    const path = [[0.125, 3.275], [start + 0.035, 3.275], [foot + 0.015, 0.91]]
    const cap = sweptRail(f, x, { path, section: [
      [-0.036,-0.029,iron], [0.036,-0.029,iron], [0.036,0,0x554942], [-0.036,0,iron],
    ] })
    const posts = [0.15, start + 0.035, foot - 0.015]
    for (const [i,z] of posts.entries()) {
      const b = i === 2 ? 0.14 : landing
      box(x-0.04,b-0.015,z-0.043,x+0.04,cap(z)+0.055,z+0.043,iron)
      box(x-0.05,cap(z)+0.027,z-0.053,x+0.05,cap(z)+0.064,z+0.053,wornIron)
    }
    sweptRail(f, x, { path: path.map(([z,y]) => [z,y-0.715]), section: [
      [-0.022,-0.022,iron], [0.022,-0.022,iron], [0.022,0,wornIron], [-0.022,0,iron],
    ] })
    for (let i = 0; i < 15; i++) {
      const z = 0.24 + i * (foot - 0.34) / 15
      box(x-0.012,cap(z)-0.721,z-0.013,x+0.012,cap(z)-0.022,z+0.013,iron)
      for (const sign of [-1, 1]) {
        const scroll = Array.from({length: 9}, (_, j) => {
          const a = j * pi / 8
          const q = z + sign * 0.086 * Math.sin(a)
          return [x,q > path[0][0] ? cap(q) - 0.365 + 0.22 * Math.cos(a) : cap(z) - 0.365, q]
        })
        rod(f, scroll, 0.010, wornIron, 5)
      }
    }
  }
}

function entry(f, head, bottom) {
  const { box } = f
  const l = head.x - head.radius, r = head.x + head.radius, transom = 4.73
  reveal(f, segment(head, bottom, head.segments), -0.305, 0x75604f)
  brickArch(f, head, 0.185)
  box(l-0.122, bottom, -0.008, l-0.085, head.spring, 0.034, brownLight)
  box(r+0.085, bottom, -0.008, r+0.122, head.spring, 0.034, brownLight)
  panel(f,l,bottom,r,head.spring,-0.305,0x352a26)
  archHead(f, head, a => a.fan(-0.305,0x252826,glazing))
  archHead(f, head, a => a.band(0,-0.267,0.042,-0.225,sash))
  panel(f,l+0.08,transom,r-0.08,head.spring,-0.283,0x272d2d,glazing)
  sashFrame(f,l+0.025,bottom,r-0.025,head.spring,{
    stiles:[0.070,-0.305,-0.243,brown], rails:[0.076,-0.295,-0.221,brown],
    at:[bottom, transom-0.025],
  })
  const sill = bottom + 0.11
  box(l+0.11,sill,-0.303,r-0.11,transom-0.09,-0.272,0x51403c)
  const narrow = (r-l-0.38)/2
  for (let col=0;col<2;col++) for (let row=0;row<3;row++) {
    const [b,h] = [[2.56,3.12],[3.20,3.81],[3.89,4.57]][row]
    const p=l+0.16+col*(narrow+0.058), q=p+narrow
    rectReveal(f,p,b,q,h,{from:-0.193,to:-0.253,color:0x635048,light:[1.0,0.79,0.58,0.95]})
    panel(f,p,b,q,h,-0.251,0x433335)
    trimBands(f,p,q,[[b-0.028,b,0.028,-0.268,-0.193,0x624e48],[h,h+0.028,0.028,-0.268,-0.193,0x624e48]])
    for (const side of [p-0.028,q]) box(side,b,-0.268,side+0.028,h,-0.193,0x58454a)
  }
  box(r-0.168,3.42,-0.205,r-0.114,3.60,-0.170,0x554638)
  box(r-0.192,3.47,-0.172,r-0.105,3.502,-0.128,0x918274)
}

function parlor(f, head, bottom) {
  const { box } = f
  const l = head.x - head.radius, r = head.x + head.radius, x = head.x
  const frame = 0x5a5b56, wire = 0xd5d2bf, carving = 0xc9bda1
  reveal(f, segment(head, bottom, head.segments), -0.232, 0x8d7153)
  brickArch(f, head, 0.169)
  trimBands(f,l,r,[[bottom-0.112,bottom+0.015,0.071,-0.04,0.140,brownLight]])
  panel(f,l,bottom,r,head.spring,-0.232,glass,glazing)
  archHead(f, head, a => {
    a.fan(-0.230,0x343336)
    a.band(0,-0.150,0.055,-0.101,shadow)
  })
  sashFrame(f,l+0.027,bottom,r-0.027,head.spring,{
    stiles:[0.073,-0.233,-0.153,frame], rails:[0.059,-0.232,-0.147,frame],
    at:[bottom+0.019, 4.185, head.spring-0.064],
  })
  box(x-0.064,bottom,-0.233,x+0.064,head.spring,-0.148,frame)
  for (const dx of [-1,1]) {
    const scroll = Array.from({length: 16}, (_, i) => {
      const t = i/15, a = t * pi * 2.6, radius = (1-t)*0.125+0.024
      return [x+dx*(0.39+0.29*t+Math.cos(a)*radius),head.spring+0.16+Math.sin(a)*radius*0.52,-0.139]
    })
    rod(f,scroll,0.018,carving)
    rod(f,[[x,head.spring+0.166,-0.139],[x+dx*0.21,head.spring+0.255,-0.139],scroll[0]],0.018,carving)
  }
  rod(f,[[x,head.spring+0.095,-0.131],[x,head.spring+0.295,-0.131]],0.028,carving)
  const anchors = [l+0.079,r-0.079], n = 13
  for (let i=0;i<n;i++) {
    const t=i/(n-1), q=anchors[0]*(1-t)+anchors[1]*t
    const h=head.spring+head.rise*Math.sqrt(1-((q-x)/head.radius)**2)-0.045
    rod(f,[[q,bottom+0.100,0.012],[q,bottom+0.126,0.201],[q,bottom+0.267,0.361],
      [q,bottom+0.483,0.372],[q,bottom+0.765,0.319],[q,bottom+1.106,0.198],[q,h,0.043]],0.017,wire)
  }
  for (const [y,z] of [[bottom+0.27,0.354],[bottom+0.76,0.319],[4.78,0.129]]) {
    rod(f,[[anchors[0]-0.01,y,z],[anchors[1]+0.01,y,z]],0.015,wire)
  }
}

function cellar(f, head, bottom) {
  const { box } = f
  const l=head.x-head.radius, r=head.x+head.radius
  reveal(f,segment(head,bottom,head.segments),-0.18,0x665244)
  panel(f,l,bottom,r,head.spring,-0.18,0x262723,glazing)
  archHead(f,head,a=>a.fan(-0.18,0x2b2522,glazing))
  trimBands(f,l,r,[[bottom-0.046,bottom+0.01,0.016,-0.02,0.038,brownLight]])
  bars(f,{x:l,count:7,span:r-l,divisions:8,first:1},(_,x)=> [[
    0.013,bottom+0.016,head.spring+head.rise*Math.sqrt(1-((x-head.x)/head.radius)**2),-0.077,-0.040,iron,
  ]])
  for (const y of [bottom+0.14,bottom+0.58]) box(l,y,-0.065,r,y+0.029,-0.023,iron)
}

function airConditioner(f, x, y) {
  const {box} = f
  const body=0xc2bdb1, bezel=0xddd6c8
  box(x-0.326,y-0.003,-0.218,x+0.326,y+0.061,-0.120,0x9c998c)
  box(x-0.254,y,-0.23,x+0.254,y+0.363,0.092,body)
  box(x-0.241,y+0.028,0.092,x+0.241,y+0.349,0.110,bezel)
  panel(f,x-0.204,y+0.064,x+0.101,y+0.313,0.111,0x514f48)
  for (let i=0;i<7;i++) {
    const h=y+0.07+0.034*i
    box(x-0.201,h,0.111,x+0.097,h+0.010,0.122,0x9f9d91)
  }
  box(x+0.143,y+0.216,0.109,x+0.213,y+0.279,0.124,0x817b70)
}

function sashBay(f,{x,bottom,top,half,center,upper}) {
  const {box} = f
  const l=x-half, r=x+half, meeting=bottom+(top-bottom)*0.48
  rectReveal(f,l,bottom,r,top,{to:-0.204,color:0x8d735a,light:[1.01,0.78,0.52,0.85]})
  panel(f,l,bottom,r,meeting,-0.196,center ? 0x313a3e : 0x34454c,glazing)
  panel(f,l,meeting,r,top,-0.212,upper ? 0x32414d : 0x233845,glazing)
  sashFrame(f,l,bottom,r,top,{
    stiles:[0.054,-0.212,-0.117,sash],rails:[0.045,-0.199,-0.114,sash],
    at:[bottom,meeting-0.015,top-0.045],
  })
  trimBands(f,l,r,[
    [bottom-0.071,bottom+0.013,0.061,-0.018,0.101,brownLight],
    [top,top+0.065,0.050,-0.015,0.058,brown],
  ])
  if (center) airConditioner(f,x,bottom+0.105)
  if (!center) return
  const spring=top+0.12, offset=0.60
  box(x-offset,spring-0.062,-0.033,x+offset,spring,0.17,brown)
  if (!upper) {
    const crest=9.258
    f.face([[x-offset,spring,0.107],[x+offset,spring,0.107],[x,crest,0.107]],brownLight)
    for (const [a,b] of [[[x-offset,spring],[x,crest]],[[x,crest],[x+offset,spring]]]) {
      rakeBands(f,a,b,[[-0.017,0.015,0.186,brown], [0.015,0.055,0.213,0x927461]],{back:-0.023})
    }
    return
  }
  const fan={x,spring,radius:0.51,rise:0.428,segments:16}
  archHead(f,fan,a=>{
    a.fan(0.061,0x816049)
    a.band(0,0.061,0.055,0.151,0x513c30)
    a.band(0.055,0.151,0.142,0.174,brownLight)
    a.band(0.142,0.174,0.168,0.019,0xa48466)
  })
  for (let i=1;i<10;i++) {
    const a=pi*i/10
    traceryBar(f,[x+Math.cos(a)*0.10,spring+Math.sin(a)*0.082],
      [x+Math.cos(a)*0.46,spring+Math.sin(a)*0.39],0.023,0.074,0xb09273,{back:0.062,shade:0x5c473b})
  }
  archHead(f,{x,spring,radius:0.107,rise:0.09,segments:8},a=>a.fan(0.101,0xb09273))
}

// Each opening is a pointed recess between projecting corbels, not a painted arch.
function crown(f, w, crest) {
  const {face,box}=f
  const pitch=w/12, b=13.27, spring=13.46, top=13.91
  panel(f,0,b,w,top,0.011,0x8e715b)
  for (let j=0;j<12;j++) {
    const l=j*pitch,r=l+pitch,x=(l+r)/2
    const arch=[[x-0.119,b],[x-0.119,spring],[x-0.102,spring+0.105],
      [x-0.057,spring+0.19],[x,spring+0.255],[x+0.057,spring+0.19],
      [x+0.102,spring+0.105],[x+0.119,spring],[x+0.119,b]]
    const z=0.159
    elevation(f,[[l,b],...arch,[r,b],[r,top],[l,top]],[],z,brick,brickFace)
    for (let i=1;i<arch.length;i++) {
      const a=arch[i-1],q=arch[i]
      face([[...q,z],[...a,z],[...a,0.011],[...q,0.011]],brownLight,0,i<5?0.68:0.87)
    }
    for (const [a,c] of [[l+0.008,x-0.123],[x+0.123,r-0.008]]) {
      box(a,b-0.055,0,c,b+0.032,z+0.023,0x9b7b60)
      box(a,b+0.076,0,c,b+0.124,z+0.038,0xb5936e)
    }
  }
  corniceBands(f,0,w,13.86,[
    [13.946,-0.025,0.195,0xa68865],[14.005,-0.030,0.230,0x6b5443],
    [14.185,-0.027,0.164,0x725948],[14.240,-0.045,0.230,0xba976f],
    [14.295,-0.043,0.208,0x745b48],[14.385,-0.045,0.171,0xad8d6c],
    [14.464,-0.035,0.215,0x514239],[crest-0.052,0.000,0.132,0x4a403b],
    [crest,0.000,0.164,0x3f3835],
  ])
  const check=w/38
  for (let row=0;row<2;row++) for (let j=row;j<38;j+=2) {
    const y=14.018+row*0.079,x=j*check
    box(x+0.008,y,0.163,x+check-0.010,y+0.069,0.211,row?0xbb986d:0xab8760)
  }
}

export function draw(batch, spec) {
  const plan=frontPlan(spec.ring), f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const {face, length:w}=f
  const {plane:[intercept,slope],crest}=spec.fit
  const height=(_x,z)=>intercept-slope*z
  const floor=-0.56
  const roof=roofCap(f,plan,height,0x4e4a46)
  for(let i=1;i<4;i++) {
    const j=(i+1)%4
    face([[plan[i][0],floor,plan[i][1]],[plan[j][0],floor,plan[j][1]],roof[j],roof[i]],common,0,i===1?0.81:0.72)
  }
  face(plan.slice().reverse().map(([x,z])=>[x,floor,z]),common)
  const parapetDepth=0.25
  const parapetPlan=plan.map(([x,z],i)=>i<2?[x,z]:[
    plan[3-i][0]+(x-plan[3-i][0])*parapetDepth/-z,-parapetDepth,
  ])
  const coping=parapetPlan.map(([x,z])=>[x,crest,z])
  face(coping,0x49413b)
  for(let i=1;i<4;i++) {
    const j=(i+1)%4, at=k=>[parapetPlan[k][0],height(...parapetPlan[k]),parapetPlan[k][1]]
    face([at(i),at(j),coping[j],coping[i]],common,0,0.85)
  }

  const door={x:1.08,spring:5.056,radius:0.685,rise:0.254,segments:16}
  const parlorHead={x:3.71,spring:5.24,radius:1.095,rise:0.35,segments:22}
  const cellars=[3.07,4.31].map(x=>({x,spring:1.725,radius:0.438,rise:0.135,segments:12}))
  const bays=[false,true].flatMap(upper=>[0.99,2.56,4.13].map((x,i)=>({
    x,upper,center:i===1,bottom:upper?10.04:6.74,top:upper?11.87:8.70,half:upper?0.448:0.454,
  })))
  const cellarSill=0.53
  elevation(f,rectangle(0,floor,w,2.01),cellars.map(head=>segment(head,cellarSill,head.segments)),0,footer,brickFace)
  elevation(f,rectangle(0,2.01,w,crest),[
    segment(door,2.38,door.segments),segment(parlorHead,3.06,parlorHead.segments),
    ...bays.map(({x,bottom,top,half})=>rectangle(x-half,bottom,x+half,top)),
  ],0,brick,brickFace)
  corniceBands(f,0,w,1.982,[
    [2.086,-0.027,0.112,shadow],[2.348,-0.027,0.093,0x9b7d66],[2.415,-0.027,0.148,0xab8b73],
  ])
  corniceBands(f,0,w,6.623,[
    [6.666,-0.025,0.113,shadow],[6.742,-0.025,0.151,brown],
  ])
  stair(f)
  entry(f,door,2.38)
  parlor(f,parlorHead,3.06)
  for (const head of cellars) cellar(f,head,cellarSill)
  for (const bay of bays) sashBay(f,bay)
  crown(f,w,crest)
}
