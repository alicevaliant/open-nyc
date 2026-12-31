import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'

const buff = 0xb58b69, clay = 0x86634d, stone = 0xd1ae88, earth = 0x795947
const gold = 0xc89958, bronze = 0x58483e, cream = 0xd9c6a7, shadow = 0x453833

function diamond(f, x, y, w, h, z, color) {
  f.face([[x-w,y,z], [x,y+h,z], [x+w,y,z], [x,y-h,z]], color)
}

function mass(f, ring, fit) {
  const [a,b,c,d] = ring, unit = TILE / 4096
  const u = (b[0]-a[0])*unit/f.length, v = (b[1]-a[1])*unit/f.length
  function corner([x,z]) {
    return [((x-a[0])*u+(z-a[1])*v)*unit, ((x-a[0])*v-(z-a[1])*u)*unit]
  }
  const [lx,ld] = corner(d), [rx,rd] = corner(c)
  const left = d => [lx*d/ld,d], right = d => [f.length+(rx-f.length)*d/rd,d]
  const t = fit.towerWidth
  function section(points, h) {
    const roof = points.map(([x,d])=>[x,h,-d])
    f.face(roof, 0x837973, 5)
    for (let i=0; i<4; i++) {
      const a = roof[i], b = roof[(i+1)%4]
      f.face([a,b,[b[0],-1,b[2]],[a[0],-1,a[2]]], clay)
    }
  }
  // The balcony cuts into both the tall west stack and the lower hall.
  const depth = 1.72
  section([left(depth),[t,depth],[t,12],left(12)], 19.31)
  section([left(12),[t,12],[t,26.9],left(26.9)], 19.45)
  section([[t,depth],right(depth),right(5),[t,5]], 13.74)
  section([[t,5],[14.2,5],[14.2,25],[t,25]], 15.19)
  section([[14.2,5],right(5),right(25),[14.2,25]], 13.63)
  section([[t,25],right(25),right(26.9),[t,26.9]], 13.63)
  section([left(26.9),right(26.9),[rx,rd],[lx,ld]], 11.94)
  f.box(1.55,19.39,-18.16,6.16,22.32,-12.16,0x8e8272)
  const [l,r,y,h] = fit.loggia, [tall,low] = fit.parapets
  f.box(0,-1,-depth,f.length,y,0,buff)
  f.box(0,y,-depth,l,h,0,buff)
  f.box(r,y,-depth,f.length,h,0,buff)
  for(const [x,end,cap,deck] of [[0,t,tall,19.31],[t,f.length,low,13.74]]) {
    f.box(x,h,-depth,end,deck,0,buff)
    f.box(x,deck,-.42,end,cap,0,buff)
    f.box(x,cap-.11,-.47,end,cap,.05,stone)
  }
}

function brickwork(f) {
  function tile(x,y,size) {
    diamond(f,x,y,size,size*1.25,.064,earth)
    diamond(f,x,y,size-.055,size*1.25-.06,.073,buff)
    diamond(f,x,y,.09,.11,.082,earth)
  }
  // Narrow returns beside the loggia and a separate patterned field high left.
  for (let i=0; i<36; i++) tile(2.3+i*.574,11.69,.31)
  for (const x of [2.3,22.36]) for (let j=0; j<8; j++) tile(x,5+j*.84,.35)
  f.box(1.12,16.26,-.01,6.63,19.19,.037,clay)
  panel(f,1.23,16.39,6.52,19.06,.046,buff)
  for (let j=0; j<5; j++) for(let i=0; i<11-j%2; i++) {
    tile(1.48+i*.48+(j%2)*.24,16.64+j*.55,.23)
  }
  for(let i=0; i<10; i++) {
    const x = .28+i*2.36
    panel(f,x,14.31,x+1.92,14.99,.028,earth)
    panel(f,x+.056,14.31,x+1.92,14.92,.037,buff)
  }
  f.box(0,13.01,-.02,f.length,13.57,.11,clay)
  for (let i=0; i<153; i++) {
    const x = .12+i*.155
    panel(f,x,13.1,x+.068,13.56,.138,stone)
    if (i%2===0) f.box(x,12.93,.02,x+.115,13.16,.19,stone)
  }
  for(const [y,h,z] of [[13.08,13.17,.2],[13.56,13.69,.27],[13.76,13.9,.33],[13.91,14.05,.18]]) {
    f.box(0,y,-.03,f.length,h,z,stone)
  }
  f.box(.45,4,-.04,1.21,11.62,.09,earth)
  f.box(.53,4.14,.075,1.21,11.51,.13,buff)
}

function rail(f, spans, y) {
  const l = spans[0], r = spans.at(-1)
  for(const h of [0,.99,1.26]) f.box(l,y+h,.01,r,y+h+.043,.11,cream)
  for(let j=1; j<spans.length; j++) {
    const a = spans[j-1], b = spans[j], mid = (a+b)/2
    for (let i=1; i<25; i++) {
      const x = a+(b-a)*i/25, bottom = Math.abs(x-mid)<.42 ? 1.01 : .02
      traceryBar(f,[x,y+bottom],[x,y+1.27],.032,.064,cream,{back:.024,shade:stone})
    }
    // Circular wrought panels set within squared frames.
    const ring = (i,r) => [mid+r*Math.cos(i*Math.PI/8),y+.5+r*Math.sin(i*Math.PI/8),.075]
    for(let i=0; i<16; i++) f.face([ring(i,.366),ring(i+1,.366),ring(i+1,.398),ring(i,.398)],cream)
    for(const side of [-1,1]) panel(f,mid+side*.42-.02,y,mid+side*.42+.02,y+1,.078,cream)
  }
}

function gallery(f, fit) {
  const { spans, loggia: [l,r,y,h] } = fit
  f.box(l,7.81,-1.72,r,7.98,.17,stone)
  f.box(l,10.62,-.03,r,h,.14,stone)
  rail(f,spans,7.98)
  rail(f,spans.slice(0,4),y)
  for (let i=0; i<spans.length; i++) {
    const x = spans[i]
    const base = i<=3 ? y : 7.98
    for(const side of [-1,1]) {
      const a = x+.112*side
      f.box(a-.023,base,-.02,a+.023,h,.14,cream)
    }
    // Cross between the two uprights, leaving the diamonds open to the loggia.
    for(let t=base+.15; t+.4<h; t+=.4) {
      traceryBar(f,[x-.112,t],[x+.112,t+.4],.032,.12,cream,{back:.09,shade:stone})
      traceryBar(f,[x+.112,t],[x-.112,t+.4],.032,.09,cream,{back:.06,shade:stone})
    }
    for(const z of [7.81,10.62]) {
      f.box(x-.075,z-.12,-1.72,x+.075,z,.02,bronze)
      f.face([[x,z,-1.72],[x,z,-.51],[x,z-.94,-1.72]],bronze)
      f.face([[x+.02,z-.17,-1.63],[x+.02,z-.17,-.87],[x+.02,z-.74,-1.63]],clay)
    }
  }
  for (const [base,centers] of [[4.01,[5.04,7.56,9.83,12.66,16.48,19.72]],
                               [7.98,[5.04,7.56,9.83,12.66,16.48,19.72]]]) {
    for (const [j,x] of centers.entries()) {
      const door = j===0 || j===3, w = door ? .62 : .46
      const top = base===4.01 ? 7.06 : 10.17, bottom = door ? base : top-1.74
      f.box(x-w-.08,bottom,-1.73,x+w+.08,top+.1,-1.56,stone)
      panel(f,x-w,bottom,x+w,top,-1.54,door ? bronze : 0x364251,door ? 0 : 9.375)
      if(!door) {
        panel(f,x-.025,bottom,x+.025,top,-1.51,stone)
        for(const dy of [.36,1.16]) panel(f,x-w,top-dy,x+w,top-dy+.055,-1.51,stone)
      }
    }
  }
}

function entry(f, fit) {
  f.box(0,-.8,-.07,f.length,.52,.045,clay)
  for (const [l,r,n] of fit.doorBanks) {
    const step = (r-l)/n
    f.box(l-.08,-.06,.02,r+.08,2.48,.12,gold)
    f.box(l-.14,2.44,.05,r+.14,2.56,.26,stone)
    for(const x of [l,r]) f.box(x-.04,0,.06,x+.04,2.48,.21,cream)
    for(let i=0; i<n; i++) {
      const x = l+i*step
      panel(f,x+.04,.18,x+step-.04,2.33,.13,0x34303c,9.375)
      for (const h of [.64,1.09,1.56,1.97]) panel(f,x,h,x+step,h+.053,.16,gold)
      panel(f,x+step*.48,.16,x+step*.52,2.33,.154,stone)
      f.box(x+.05,1.05,.135,x+step-.05,1.1,.225,cream)
    }
  }
  f.box(3.25,0,0,4.67,2.46,.09,earth)
  f.box(3.83,2.56,-.01,4.09,2.8,.29,bronze)
  f.box(3.87,2.61,.24,4.05,2.75,.36,0xffce76)
  panel(f,3.32,.14,4.59,2.1,.11,0x996a43)
  panel(f,3.32,2.16,4.59,2.38,.11,shadow)
  for(const [l,r,split] of [[.47,2.97],[5.84,7.9],[9.15,12.75,10.81],[18.04,18.61],[21.94,23.68]]) {
    f.box(l,.81,-.06,r,2.56,.16,bronze)
    f.box(l,.82,.09,r,2.53,.18,gold)
    // The touching cases share the backing; keep the two blank recesses separate.
    panel(f,l+.09,.92,(split ?? r)-.09,2.45,.19,0x59463b)
    if (split) panel(f,split+.09,.92,r-.09,2.45,.19,0x59463b)
    f.box(l,2.51,.06,r,2.61,.21,bronze)
    f.box(l,.7,.03,r,.82,.25,stone)
  }
}

// Join two square sections, whether parallel to the street or to the soffit.
function sides(f, a, b, color) {
  for(let i=0; i<4; i++) {
    const j = (i+1)%4
    f.face([a[i],a[j],b[j],b[i]],color)
  }
}

function canopy(f) {
  const l = 7.5, r = 22.24, z = 3.24
  f.box(l,3.23,-.11,r,3.69,z,bronze)
  f.box(l-.06,3.6,0,r+.06,3.74,z+.075,shadow)
  for(let i=0; i<49; i++) {
    const x = l+.17+.3*i
    const lamp = d => [[x-.085,3.29,d],[x+.085,3.29,d],[x+.085,3.46,d],[x-.085,3.46,d]]
    sides(f,lamp(z),lamp(z+.08),gold)
    f.face(lamp(z+.08),0xffcf77,9)
    if(i%2===0) {
      const tip = (k,scale,depth) => {
        const angle = k*Math.PI/6
        return [x+Math.cos(angle)*.21*scale,3.73+Math.sin(angle)*.34*scale,depth]
      }
      for (let j=0; j<6; j++) {
        f.face([[x,3.73,z],tip(j,1,z),tip(j+1,1,z)],shadow)
        f.face([tip(j,1,z),tip(j+1,1,z),tip(j+1,1,z+.04),tip(j,1,z+.04)],bronze)
        f.face([tip(j,1,z+.04),tip(j+1,1,z+.04),tip(j+1,.9,z+.04),tip(j,.9,z+.04)],stone)
      }
      f.box(x-.04,3.1,.01,x+.04,3.23,z,0xd29849)
    }
  }
  for(let i=0; i<48; i++) {
    // Centre the existing pairs between the ribs; the old squares cut into them by 3 cm.
    const x = l+.32+i*.30
    for(const d of [.37,1.19,2.01,2.83]) {
      const lamp = y => [[x-.09,y,d-.09],[x+.09,y,d-.09],[x+.09,y,d+.09],[x-.09,y,d+.09]]
      sides(f,lamp(3.23),lamp(3.16),gold)
      f.face(lamp(3.16),0xffde93,9)
    }
  }
  for(const x of [9.15,14.6,20.83]) {
    const stay = (d,y,h) => [[x-.03,y,d],[x+.03,y,d],[x+.03,h,d],[x-.03,h,d]]
    sides(f,stay(z-.10,3.62,3.72),stay(-.09,7.86,7.97),bronze)
  }
}

export function draw(batch, {ring, fit}) {
  const f = rowFrame(batch, ring[0], ring[1], -.68)
  mass(f, ring, fit)
  brickwork(f)
  gallery(f, fit)
  entry(f, fit)
  batch.overhang(() => canopy(f))
}
