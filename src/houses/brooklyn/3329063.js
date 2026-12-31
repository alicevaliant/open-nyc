import { archHead } from '../../kit/arches.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0x9f5948, red = 0x824232, cream = 0xf1dcae, stone = 0xae9d8d
const slate = 0x38353d, shadow = 0x503733, dark = 0x28272b, oak = 0x532e25

// Northwest elevation. The photographed entry is to the left of the cross gable.
export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -2)
  const { box, face } = f
  const panel = (l,y,r,h,z,c,k=0) => face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,k)
  const center = { x: 6.7, sill: 2.36, spring: 6.09, radius: .96, top: 7.2 }
  const niche = { x: 6.7, sill: 9.16, spring: 10.06, radius: .24, top: 10.4 }
  function roof(l,r,peak,y,h,z,d,pierced=false) {
    for (const end of [l,r]) {
      face([[end,y,z],[peak,h,z],[peak,h,d],[end,y,d]],slate,5)
      face([[end,y,d],[peak,y,d],[peak,h,d]],brick,1)
      if (!pierced) face([[end,y,z],[peak,y,z],[peak,h,z]],brick,1)
      else {
        // Only the spandrels of the two heads fill the central strip at this level.
        const edge = t => [end+(peak-end)*(t-y)/(h-y),t,z]
        let base = y
        for (const { x, radius, top } of [center, niche]) {
          const jamb = x + Math.sign(end-peak)*radius
          face([edge(base),[jamb,base,z],[jamb,top,z],edge(top)],brick,1)
          base = top
        }
        face([edge(base),[peak,base,z],[peak,h,z]],brick,1)
      }
      const steps = Math.round(Math.abs(peak-end)/.32)
      const at = (s,b) => [end+(peak-end)*s, y+(h-y)*s+b,z+.058]
      face([at(0,-.44),at(1,-.44),at(1,.04),at(0,.04)],cream)
      for (let i=0;i<steps;i++) {
        const [x,Y] = at((i+.5)/steps,0)
        box(x-.09,Y-.41,z+.05,x+.09,Y-.21,z+.19,0xd7ba8d)
      }
      box(end-.27,y-.19,z-.21,end+.27,y+.02,z+.08,cream)
      box(end-.21,y-.37,z-.15,end+.21,y-.19,z+.04,stone)
    }
  }
  // Hipped, faceted end of the lower wing.
  const apse = [[.2,-12.85],[-1.45,-12.49],[-3.71,-10.23],[-3.89,-6.7],[-1.72,-3.8],[.18,-3.53],[4.5,-3.53],[4.5,-12.85]]
  for (let i=0;i<apse.length;i++) {
    const a = apse[i], b = apse[(i+1)%apse.length]
    const p = ([x,z],y) => [x,y,z]
    face([p(a,-.6),p(b,-.6),p(b,5.1),p(a,5.1)],brick,1)
    face([p(a,5.1),p(b,5.1),p(b,5.25),p(a,5.25)],cream)
    face([p(a,5.25),p(b,5.25),[2.2,9.6,-8.8]],slate,5)
  }
  box(.22,-.6,-16.7,1.35,5.08,-3.49,brick,1)
  box(1.26,-.6,-16.53,12.24,5.86,0,brick,1)
  roof(.65,12.71,6.69,5.31,11.57,.075,-16.95,true)
  panel(niche.x-niche.radius,center.top,niche.x+niche.radius,niche.sill,.075,brick,1)
  // Transverse ridge. The steeper front and back planes meet the lower side caps.
  box(8,-.6,-16.38,18.87,6.95,-3.45,brick,1)
  for (const [z,y] of [[-3.36,6.92],[-13.45,6.92]]) {
    face([[6.8,y,z],[19.12,y,z],[19.12,11.36,-8.79],[6.8,11.36,-8.79]],slate,5)
    face([[19.12,y,z],[19.12,11.36,-8.79],[19.12,y,-8.79]],brick,1)
  }
  box(10,-.4,-16.4,18.87,7.01,-13.42,brick,1)
  box(12,-.4,-17.41,15.86,7.05,-14,brick,1)
  box(16,6.78,-3.53,19.12,6.97,-3.25,cream)
  for(let i=0;i<9;i++) box(16+.34*i,6.61,-3.49,16.16+.34*i,6.78,-3.32,cream)
  // Small bay outside the simplified map edge. Returns persist to x=21.5 m.
  box(18.8,-.5,-14.7,21.31,4,-4.94,brick,1)
  box(18.84,4,-14.75,21.44,4.21,-4.78,cream)
  box(18.84,4.21,-14.66,21.34,4.35,-4.91,slate,5)
  for(const d of [4.86,14.75]) {
    face([[18.84,4.35,-d],[21.4,4.35,-d],[21.4,5.38,-8.47],[18.84,5.38,-8.47]],slate,5)
    face([[21.34,4.35,-d],[21.34,4.35,-8.47],[21.34,5.38,-8.47]],brick,1)
  }

  function pyramid(cx,cz,s,t,y,h,c=slate) {
    const corner = (i,r,Y) => [cx+([-1,1,1,-1][i%4])*r,Y,cz+([1,1,-1,-1][i%4])*r]
    for(let i=0;i<4;i++) face([corner(i,s,y),corner(i+1,s,y),corner(i+1,t,h),corner(i,t,h)],c,0,[1,.81,.73,.92][i])
  }
  box(6.26,10.9,-9.65,7.42,12.55,-8.48,shadow)
  pyramid(6.84,-9.07,.86,.08,12.55,13.22)
  box(11.98,-.6,-4.26,15.84,7.55,-.016,brick,1)
  box(12.13,7.55,-4.12,15.7,11.15,-.11,brick,1)
  for (const [y,h,w,c] of [[7.46,7.57,2.03,stone],[7.57,7.69,2.11,cream],[10.98,11.12,1.94,cream],[11.12,11.9,1.88,shadow],[11.87,12.02,2.21,cream]])
    box(13.91-w,y,-2.11-w,13.91+w,h,-2.11+w,c)
  for (const side of [-1,1]) for (let i=-4;i<=4;i++) {
    const p = i*.443
    box(13.84+p,11.09,-2.2+side*1.92,13.98+p,11.9,-2+side*1.92,cream)
    box(13.81+side*1.92,11.09,-2.18+p,14.01+side*1.92,11.9,-2.04+p,cream)
  }
  for (const x of [12.17,13.9,15.61]) box(x-.124,7.76,-.2,x+.124,10.97,.008,red)
  pyramid(13.91,-2.11,2.29,1.88,12.02,12.62)
  pyramid(13.91,-2.11,1.88,.089,12.62,17.24)
  box(13.875,17.19,-2.14,13.945,18.51,-2.08,dark)
  for(const y of [17.24,17.94]) pyramid(13.91,-2.11,.11,.19,y,y+.16,dark)

  // Tower and wing lights.
  function arc(x,y,r,w,z,c,full=false) {
    const n = full ? 32 : 16
    const p = (i,R) => [x+R*Math.cos(i*Math.PI/16),y+R*Math.sin(i*Math.PI/16),z]
    for(let i=0;i<n;i++) {
      const pts = [[x,y,z],p(i,r),p(i+1,r)]
      face(w===r ? pts : [p(i,r-w),p(i,r),p(i+1,r),p(i+1,r-w)],c)
    }
  }
  function light(x,y,s,r,z,paired=false) {
    const glass = 0x443b37
    panel(x-r,y,x+r,s,z+.032,glass,9.375)
    arc(x,s,r,r,z+.037,glass)
    arc(x,s,r*1.32,r*.31,z+.05,red)
    arc(x,s,r,.061,z+.061,cream)
    for(const t of [x-r,x+r]) box(t-.032,y,z+.01,t+.032,s,z+.085,cream)
    box(x-r-.09,y-.107,z-.02,x+r+.09,y,z+.16,stone)
    if (!paired) return
    for(const sign of [-1,1]) arc(x+sign*r*.49,s,r*.48,.057,z+.088,cream)
    arc(x,s+r*.632,r*.308,.065,z+.101,cream,true)
  }
  // A brick head over a narrower pair of jambs, with a dark return to the inset light.
  // The small blind arch has a masonry back instead of cream tracery and glazing.
  function gableArch({ x, sill, spring, radius, top }, width, glass) {
    const l = x-radius, r = x+radius, back = glass ? .032 : -.055
    const color = glass || 0x855143, kind = glass ? 9.375 : 1
    const shape = { x, spring, radius, segments: 16 }
    if (top) {
      const wall = { face: (pts,c) => face(pts.map(([u,v]) => [u,v,.075]),c,1) }
      archHead(wall,shape,({ spandrel }) => spandrel(top,brick))
    }
    panel(l,sill,r,spring,back,color,kind)
    archHead(f,shape,({ fan, band }) => {
      fan(back,color,kind)
      band(0,back,0,.18,shadow)
      band(0,.18,width,.18,red)
      band(width,.18,width,0,brick)
      if (glass) band(-.075,.09,0,.09,cream)
    })
    for (const side of [-1,1]) {
      const edge = x+side*radius, outer = edge+side*.19
      panel(edge,sill,outer,spring,.18,red)
      face([[outer,sill,0],[outer,spring,0],[outer,spring,.18],[outer,sill,.18]],brick)
      face([[edge,sill,back],[edge,spring,back],[edge,spring,.18],[edge,sill,.18]],shadow)
      face([[outer,spring,0],[edge+side*width,spring,0],
        [edge+side*width,spring,.18],[outer,spring,.18]],shadow)
    }
    box(l-.1,sill-.1,back-.02,r+.1,sill,.23,stone)
    if (!glass) return
    sashFrame(f,l,sill,r,spring,{ stiles: [.075,back,.09,cream] })
    box(x-.052,sill,back,x+.052,spring,.116,cream)
    for (const side of [-1,1]) arc(x+side*radius*.49,spring,radius*.48,.08,.104,cream)
    arc(x,spring+radius*.64,radius*.35,.1,.12,cream,true)
  }
  for (const x of [3.89,9.46]) {
    gableArch({ x, sill: 2.24, spring: 4.17, radius: .586 },.38,0x443b37)
    // Only the outer half of each flanking pair shows the short lower rail.
    const outer = x < center.x ? x-.52 : x+.05
    panel(outer,2.87,outer+.47,2.93,.082,stone)
  }
  gableArch(center,.4,0x364055)
  sashFrame(f,center.x-center.radius,center.sill,center.x+center.radius,center.spring,{
    rails: [.07,.032,.082,stone], at: [2.68,3.7,5.44], inset: .075,
  })
  gableArch(niche,.25)
  for(const x of [13.12,14.68]) light(x,8.03,9.72,.29,-.11)
  light(13.92,5.7,5.88,.925,-.016,true)
  light(15.05,2.31,3.21,.205,-.016)
  light(16.83,5.41,5.66,.55,-3.45)
  light(20.1,2.25,2.9,.57,-4.94)
  panel(16.29,2.33,17.35,4.53,-3.404,dark,9.375)
  for(const y of [2.32,3.23,4.51]) box(16.2,y,-3.49,17.44,y+.092,-3.34,stone)
  box(16.77,2.37,-3.44,16.84,4.56,-3.33,stone)
  box(1.25,.93,-.05,15.87,1.13,.068,stone)
  for(const x of [3.91,6.71,9.47]) {
    panel(x-.62,.16,x+.62,.85,.024,dark)
    for(let i=-5;i<=5;i++) panel(x+i*.11,.16,x+i*.11+.035,.85,.077,stone)
  }
  box(12.22,.18,.06,12.31,5.22,.16,stone)
  // Porch: a deeply shadowed door and landing behind the free-standing piers.
  box(-2.1,-.3,-3.72,1.28,3.64,-2.04,brick,1)
  panel(-1.52,.94,.78,3.45,-2.025,shadow)
  for(const x of [-1.32,-.36]) {
    box(x,.96,-2.04,x+.94,3.23,-1.98,oak)
    panel(x+.083,1.75,x+.85,3.08,-1.956,dark,9.375)
  }
  box(-2,-.3,-2.09,1.23,.96,-1.11,red)
  for(let i=0;i<6;i++) box(-1.8,-.21,-1.12+i*.28,1.08,.96-.16*i,-.84+i*.28,red)
  for(const x of [-1.98,1.11]) {
    box(x-.17,-.2,.2,x+.17,3.58,.56,red)
    box(x-.22,0,.16,x+.22,.26,.6,stone)
  }
  box(-2.23,3.55,-3.55,1.38,3.76,.68,cream)
  roof(-2.3,1.47,-.41,3.77,5.02,.72,-3.57)
  face([[-2.29,3.78,.744],[1.46,3.78,.744],[-.41,5.02,.744]],cream)
}
