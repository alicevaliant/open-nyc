import { rowFrame } from '../../row-frame.js'

const brick = 0x874740, course = 0xa35c50, slate = 0x615c5e, stone = 0x958f88
const white = 0xfaf8ef, shade = 0xd1d2ce, pane = 0x394957

// Metres from the outer corner of the mapped porch, looking southeast.
// A single surveyed axis keeps the octagons independent of tile rounding.
export function draw(batch, spec) {
  const [a] = spec.ring
  const angle = 220 * Math.PI / 180
  const { face } = rowFrame(batch, a, [a[0] + Math.cos(angle), a[1] + Math.sin(angle)], -1.78)

  // The rear roof falls almost a metre over the last five metres. Each
  // wing has a taller flat cap and a separate lower extension.
  function block(l, r, back, front, h, rise = 0) {
    const corners = [[l,front], [r,front], [r,back], [l,back]]
    const top = corners.map(([x,z]) => [x, h + (z - back) * rise, z])
    face(top, slate, 5)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const base = ([x,z]) => [x, -.35, z]
      face([base(corners[i]), base(corners[j]), top[j], top[i]], brick, 0, [1,.81,.74,.88][i])
    }
  }
  block(-11.1,-5.3,-24.95,-7.3,10.36)
  block(11.25,17.2,-17.35,-7.25,10.41)
  block(-13.4,-11.1,-18.95,-13.1,4.38)
  block(-5.3,-1.7,-24.9,-20.75,3.86)
  block(-5.3,11.25,-20.75,-15,6.63,.197)
  block(-5.3,11.25,-15,-4.2,9.54)
  block(1,4.9,-14,-11.2,10.95)

  // Along-wall distance and outward relief on one facet, relative to its midpoint.
  function facet(cx, cz, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle)
    const point = ([x,y,d]) => [cx + x*c - d*s, y, cz + x*s + d*c]
    const patch = (points, ...args) => face(points.map(point), ...args)
    function panel(l,y,r,h,d,color,kind = 0) {
      patch([[l,y,d],[r,y,d],[r,h,d],[l,h,d]], color, kind)
    }
    function solid(l,y,r,h,d,color,back = -.02) {
      panel(l,y,r,h,d,color)
      const corners = [[l,y],[r,y],[r,h],[l,h]]
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i+1)%4]
        patch([[...a,d],[...b,d],[...b,back],[...a,back]], color, 0, [.59,.82,1,.74][i])
      }
    }
    return {patch, panel, solid}
  }

  function sash({panel,solid}, x, b, h, w = 1) {
    const l = x - w/2, r = x + w/2
    panel(l-.1,b-.1,r+.1,h+.12,.035,shade)
    panel(l,b,r,h,.061,pane,9.375)
    panel(x-.021,b,x+.021,h,.085,white)
    const mid = (b+h)/2
    panel(l,mid-.027,r,mid+.027,.091,white)
    for (const j of [l-.083,r]) panel(j,b,j+.083,h,.107,white)
    solid(l-.18,h,r+.18,h+.24,.164,white)
    panel(l-.12,h+.025,r+.12,h+.063,.17,shade)
    solid(l-.137,b-.095,r+.137,b,.125,white)
  }

  function courses({panel}, l, r, h) {
    for (let y = .87; y < h; y += .198) panel(l,y,r,y+.021,.009,course)
  }

  function quoin({panel}, x, s, height) {
    for (let i = 0; .77 + .248*i < height; i++) {
      const b = .77 + .248*i, w = i%2 ? .2 : .33
      panel(x,b,x+s*w,Math.min(b+.233,height),.049,i%2 ? white : shade)
    }
  }

  function battlements(wall,l,r,h,n) {
    const {solid,panel} = wall
    solid(l,.52,r,.77,.085,white)
    panel(l,h-1.74,r,h-1.695,.03,white)
    solid(l,h-1.41,r,h-1.19,.129,shade)
    solid(l,h-1.22,r,h-1.085,.22,white)
    solid(l,h-1.09,r,h-.966,.268,shade)
    solid(l,h-.98,r,h-.89,.32,white)
    const pitch = (r-l)/n
    for (let i = 0; i < n; i++) {
      const a = l+i*pitch, b = a+pitch*.51
      solid(a,h-.51,b,h,.035,brick,-.25)
      panel(a,h-.51,b,h,-.25,brick)
      solid(a-.025,h-.04,b+.025,h+.018,.068,shade,-.26)
      panel(a,h-.27,b,h-.243,.044,course)
    }
  }

  function turret(cx,cz) {
    const half = 3.49 * Math.tan(Math.PI/8)
    for (let i = -4; i < 4; i++) {
      const a = i*Math.PI/4
      const wall = facet(cx-3.49*Math.sin(a), cz+3.49*Math.cos(a), a)
      const {panel,patch} = wall
      panel(-half,-.35,half,.56,0,stone)
      panel(-half,.55,half,12.37,0,brick)
      patch([[-half,11.9,0],[half,11.9,0],[0,11.9,-3.49]],slate,5)
      patch([[-half,12.37,0],[half,12.37,0],[half-.12,12.37,-.29],[-half+.12,12.37,-.29]],brick)
      panel(-half+.12,11.9,half-.12,12.37,-.29,brick)
      courses(wall,-half,half,12.36)
      for (const s of [-1,1]) quoin(wall,s*half,-s,11.46)
      battlements(wall,-half,half,12.86,3)
      if (Math.abs(i) <= 2) for (const [b,t] of [[1.45,3.26],[4.95,6.87],[7.85,9.76]]) sash(wall,0,b,t)
    }
  }
  turret(-8.86,-4.91)
  turret(14.32,-4.69)

  for (const x of [-2.75,8.08]) {
    const wall = facet(x,-4.2)
    wall.solid(-2.7,9.49,2.7,9.72,.012,brick,-.24)
    courses(wall,-2.7,2.7,9.69)
    battlements(wall,-2.7,2.7,10.22,5)
    for (const u of [-1.07,1.07]) {
      sash(wall,u,1.27,3.14)
      sash(wall,u,4.8,6.66)
    }
  }

  block(-.35,5.45,-5.35,-2.98,11.26)
  const center = facet(2.55,-2.98)
  courses(center,-2.9,2.9,11.23)
  battlements(center,-2.9,2.9,11.76,6)
  for (const s of [-1,1]) {
    quoin(center,2.9*s,-s,10.36)
    const cheek = facet(2.55+2.9*s,-4.165,-s*Math.PI/2)
    battlements(cheek,-1.185,1.185,11.76,2)
    sash(center,.25+s*1.04,5.17,6.59,1.13)
  }

  const wing = facet(17.2,-12.38,-Math.PI/2)
  wing.solid(-4.95,10.36,4.95,10.64,.008,brick,-.22)
  courses(wing,-4.95,4.95,10.35)
  battlements(wing,-4.95,4.95,11.14,10)
  quoin(wing,4.95,-1,9.78)
  for (const x of [-2.65,1.28]) {
    sash(wing,x,5,6.59)
    sash(wing,x,7.55,9.21)
  }
  sash(wing,2.04,1.26,3.17)

  // Similar white porches; the outer one is narrower and has an open rail.
  function porch(wall, width, depth, side) {
    const {solid,panel,patch} = wall
    const l = -width/2, r = width/2, door = side ? .83 : 1.07
    solid(l,-.35,r,.62,depth,stone)
    solid(l-.045,.57,r+.045,.69,depth+.045,shade)
    solid(l,3.88,r,4.46,depth,white)
    solid(l-.07,4.33,r+.07,4.43,depth+.07,shade)
    solid(l-.129,4.42,r+.129,4.54,depth+.129,white)
    if (side) {
      solid(l,4.54,r,4.76,depth,brick,depth-.18)
      for (let i = 0; i < 5; i++) {
        const x = l + i*(width-.42)/4
        solid(x,4.76,x+.42,5,depth,brick,depth-.18)
      }
      for (const x of [l,r-.18]) for (let i = 0; i < 3; i++)
        solid(x,4.54,x+.18,5,i*.72+.54,brick,i*.72+.19)
    }
    solid(-door-.16,.69,door+.16,3.54,.17,white)
    for (const s of [-1,1]) {
      const x = s*(r-.22), q = s*door/2
      panel(q-door/2+.02,.7,q+door/2-.02,3.34,.19,side ? shade : 0x3a3531)
      for (const b of [1,2.07]) panel(q-door*.34,b,q+door*.34,b+.88,.207,side ? white : 0x534942)
      solid(.1*s-.026,1.58,.1*s+.026,1.85,.247,0xc7ad75,.19)
      for (const d of [.27,depth]) {
        solid(x-.141,.68,x+.141,3.9,d,white,d-.29)
        panel(x-.141,.68,x+.141,3.9,d-.29,shade)
        for (const h of [.69,3.65]) solid(x-.202,h,x+.202,h+.21,d+.06,shade,d-.35)
      }
      patch([[x,3.15,depth],[x,3.89,depth],[x-s*1.18,3.89,depth]],shade)
      if (side) {
        solid(x-.05,1.47,x+.05,1.55,depth,white,0)
        for (let i = 1; i < 13; i++) solid(x-.024,.69,x+.024,1.48,i*.18,white,i*.18-.044)
      }
    }
    for (let j = 0; j < 4; j++) {
      const d = depth + (j+1)*.305, h = .69*(1-j/4)
      solid(-1.33,-.16,1.33,h,d,brick,d-.315)
      solid(-1.35,h-.035,1.35,h,d+.025,0xae796d,d-.03)
    }
  }
  porch(center,5.74,2.87,false)
  porch(facet(17.2,-9.88,-Math.PI/2),4.12,2.49,true)
}
