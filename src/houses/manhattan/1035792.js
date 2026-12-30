import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

// Fifth Avenue entrance in the 2005 photograph. The ground-based 54 m
// part behind this narrow apron, and the shop on E 57th, stay independent.
const shell = 0xb7ac91, joint = 0x756863, stone = 0xc3b4ac, jamb = 0xa77867
const nickel = 0xb6b8b5, pale = 0xe5dfd0, shadow = 0x382e2c, bronze = 0x6c5340

function apron(batch, ring, l, r) {
  const scale = TILE / 4096, level = 37.88 - .68
  const rim = ring.map(([x,z]) => batch.vertex(x*scale, level, z*scale, 0xf0e5d8, 1, 5))
  batch.quad(...rim)
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i+1)%4]
    const dx = (b[0]-a[0])*scale, dz = (b[1]-a[1])*scale
    const len = Math.hypot(dx,dz)
    // Preserve map-wall treatment outside the photographed area, including
    // the unbroken supporting plane at the East 57th Street sign.
    const plan = wallPlan(len,level,1,i === 0 || i === 3 ? 20 : 0,10,1940,undefined,'retail')
    const sun = (dz*.86 + dx*.51)/len, light = .74+.25*Math.max(0,sun)+.09*sun
    function point(t, h) {
      const k = t / len
      return batch.vertex(a[0]*scale+k*dx, h, a[1]*scale+k*dz, shell,
        light*(.75+.25*(h+2)/(level+2)), plan.code, plan.left+plan.bays*(1-k))
    }
    function wall(start, end, y, h) {
      batch.quad(point(end,y),point(start,y),point(start,h),point(end,h))
    }
    if (i === 0) {
      wall(0,l,-2,level)
      wall(r,len,-2,level)
      wall(l,r,7.2,level)
    } else wall(0,len,-2,level)
  }
}

function stonework({ box }, x) {
  const left = x-2, right = x+2
  // Two ashlar flanks interrupted at the head by one broad lintel.
  for (const l of [x-3.64,right]) {
    box(l,-1.32,-.182,l+1.64,7.88,.008,joint)
    for (const [i,a,b] of [[0,-.28,.68],[1,.68,2.31],[2,2.31,3.97],[3,3.97,5.48],[4,5.48,6.91],[5,6.91,7.88]]) {
      box(l+.009,a+.01,-.037,l+1.632,b-.009,.056,i%2 ? stone : 0xbfb0a8)
    }
  }
  box(left,6.91,-.26,right,7.88,.052,stone)
  box(left,7.832,-.06,right,7.852,.058,joint)
  // Reveals step inward to the tall fixed light, deeper than the lintel face.
  for (const [l,r,depth,top,c] of [[2,1.89,.285,6.91,jamb],[1.89,1.78,.51,6.69,0x976353],
    [1.78,1.69,.705,6.45,0xb4846c],[1.69,1.605,.847,6.23,nickel]]) {
    for (const s of [-1,1]) {
      const edge = x+s*l, inner = x+s*r
      box(Math.min(edge,inner),-.14,-depth-.09,Math.max(edge,inner),top,-depth+.292,c)
      const p = s === 1 ? inner : inner-.023
      box(p,0,-depth+.267,p+.023,top-.164,-depth+.305,pale)
    }
    box(x-r,top-.24,-depth-.09,x+r,top,-depth+.29,c)
    box(x-r,top-.209,-depth+.27,x+r,top-.187,-depth+.309,pale)
  }
  box(left,-1.32,-1.58,right,.009,.054,0xc2a585)
}

function transom({ box }, x) {
  box(x-1.614,2.79,-.966,x+1.614,6.015,-.845,shadow)
  box(x-1.472,2.949,-.85,x+1.472,5.861,-.807,0x50606a,9.375)
  for (const a of [-1.595,1.467]) {
    box(x+a,2.86,-.88,x+a+.128,5.98,-.735,0x65584f)
    for (let i=0; i<4; i++) box(x+a+.03*i,3,-.75,x+a+.03*i+.012,5.86,-.719,nickel)
  }
  box(x-1.62,2.805,-.851,x+1.62,2.977,-.629,nickel)
  box(x-1.675,2.47,-.847,x+1.675,2.835,-.39,0x616064)
  for (let j=0; j<5; j++) {
    const y = 2.483 + .071*j
    box(x-1.64,y,-.42,x+1.64,y+.043,-.349,nickel)
    box(x-1.64,y+.032,-.359,x+1.64,y+.047,-.341,pale)
  }
  for (const a of [-1.642,-.891,.891,1.642]) box(x+a-.028,2.47,-.48,x+a+.028,2.84,-.323,0xc2bba8)
}

function vestibule({ face, box }, x) {
  box(x-1.62,0,-1.614,x+1.62,2.49,-1.578,shadow)
  box(x-1.61,2.413,-1.59,x+1.61,2.478,-.406,bronze)
  for (const a of [-1.12,0,1.12]) {
    box(x+a-.217,2.394,-.953,x+a+.217,2.415,-.622,0xffe4b3)
    box(x+a-.17,2.382,-.921,x+a+.17,2.4,-.655,0xfff4c4)
  }
  for (const s of [-1,1]) {
    const l = s < 0 ? x-1.626 : x+1.455
    box(l,.005,-1.6,l+.17,2.42,-.638,bronze)
    box(l+.029,.011,-.68,l+.143,2.41,-.593,nickel)
    // Recessed, illuminated side case, no copy or display contents.
    const a = x+s*1.434
    box(a-.026,.21,-1.52,a+.026,2.21,-.732,0xe8cc9a)
    for (const y of [.21,2.163]) box(a-.032,y,-1.55,a+.032,y+.041,-.69,nickel)
    const p = x+s*.811
    box(p-.043,0,-1.28,p+.043,2.35,-.754,nickel)
    box(p-.064,2.274,-1.32,p+.064,2.37,-.721,pale)
  }
  // Two angled leaves meet at the shaft. Side lights return to the drum.
  const path = [[-1.46,1.45],[-.86,1.554],[-.67,1.399],[0,.928],[.67,1.399],[.86,1.554],[1.46,1.45]]
  for (let i=1; i<path.length; i++) {
    const [a,b]=path[i-1], [c,d]=path[i]
    const panel = (lo,hi,bias,color,kind=0) => face([[x+a,lo,bias-b],[x+c,lo,bias-d],
      [x+c,hi,bias-d],[x+a,hi,bias-b]],color,kind)
    panel(.018,2.311,0,0x333c40,9.25)
    panel(.018,.16,.015,bronze)
    panel(2.178,2.31,.015,nickel)
    panel(.929,.984,.043,pale)
    box(x+c-.029,0,-d-.036,x+c+.029,2.34,.066-d,nickel)
  }
  box(x-.052,.009,-1.06,x+.052,2.39,-.815,pale)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch,ring[0],ring[1],-.68)
  const x = f.length/2
  apron(batch,ring,x-3.64,x+3.64)
  f.box(.05,37.874,-.25,f.length-.05,39.01,.048,shell)
  stonework(f,x)
  transom(f,x)
  vestibule(f,x)
}
