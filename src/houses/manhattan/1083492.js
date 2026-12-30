import { rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel } from '../../kit/panel.js'
import { depthPlan, frontPlan } from '../../kit/plan.js'
import { dividedLight } from '../../kit/windows.js'
import { lettering } from '../../lettering.js'

const paint = {
  wall: 0xc6c4b9, pier: 0xccc9be, trim: 0xdad7cc, pale: 0xe0ded4,
  under: 0xa8a59a, joint: 0x939187, sash: 0x73766f, door: 0x807b6d,
  roof: 0x777671, party: 0x847c72, rail: 0xc9cbc3,
}
const panes = [0x343e3d, 0x3f4643, 0x48504f, 0x303937, 0x565b56]
const mix = (a, b, t) => a + (b - a) * t
const lerp = (a, b, t) => a.map((n, i) => mix(n, b[i], t))
const skin = 0.27

// A convex iron front outside the mapped chord, tangent to both streets.
function rounded(frame, next, previous) {
  const L = frame.length
  const m = previous[1] / previous[0], n = next[1] / (next[0] - L)
  const cx = -n * L / (m - n), cz = m * cx
  function map([x, y, z]) {
    const t = x / L, s = 1 - t
    const dx = s * cx + t * (L - cx), dz = (s - t) * cz
    const d = Math.hypot(dx, dz)
    return [2 * s * t * cx + t * t * L - z * dz / d, y, 2 * s * t * cz + z * dx / d]
  }
  const f = { length: L, curved: true, face(points, ...style) {
    frame.face(points.map(map), ...style)
  }, box(l, y, z, r, h, d, color) {
    for (const [a, b] of spans(f, l, r)) {
      panel(f, a, y, b, h, d, color)
      if (z > skin) f.face([[b,y,z],[a,y,z],[a,h,z],[b,h,z]], color, 0, 0.82)
      f.face([[b,y,d],[a,y,d],[a,y,z],[b,y,z]], color, 0, 0.62)
      f.face([[a,h,d],[b,h,d],[b,h,z],[a,h,z]], color, 0, 1.06)
    }
    f.face([[l,y,z],[l,y,d],[l,h,d],[l,h,z]], color, 0, 0.78)
    f.face([[r,y,d],[r,y,z],[r,h,z],[r,h,d]], color, 0, 0.86)
  } }
  return f
}

// Extend the profiles to the party plane but do not cross it at any depth.
function stopAtSeam(frame, side, slope) {
  const edge = side === 'left' ? 0 : frame.length
  const map = ([x, y, z]) => [x === edge ? x + slope * z : x, y, z]
  const f = { length: frame.length, side, face(points, ...style) {
    frame.face(points.map(map), ...style)
  }, box(l,y,z,r,h,d,color,kind = 0) {
    const ring = t => [[l,y,t],[r,y,t],[r,h,t],[l,h,t]]
    const a = ring(d), b = ring(z)
    f.face(a,color,kind)
    if (z > skin) f.face([...b].reverse(),color,kind,0.82)
    for (let i = 0; i < 4; i++) {
      if (i === 0 && y === 0) continue
      const j = (i + 1) % 4
      f.face([a[j],a[i],b[i],b[j]],color,kind,[0.56,0.83,1.06,0.74][i])
    }
  } }
  return f
}

function spans(f, l, r) {
  const n = f.curved ? Math.ceil((r - l) / 0.47) : 1
  return Array.from({ length: n }, (_, i) => [mix(l,r,i/n), mix(l,r,(i+1)/n)])
}
function strip(f, l, y, r, h, z, color, kind = 0) {
  for (const [a,b] of spans(f,l,r)) panel(f,a,y,b,h,z,color,kind)
}

function roofHeight(u,v) {
  return 27.30 - 0.00343846 * (18.35 - u) * v
}

// Subdivide the measured drainage surface and share the exact outside rim
// with the walls; all coordinates are in the Greene survey frame.
function mass(f, ring, base, height, wall, top, subdivisions, flat = false) {
  const n = subdivisions
  const center = ring.reduce(([u,v], [x,d]) => [u+x/ring.length,v+d/ring.length], [0,0])
  const at = ([x,v], h) => [x,h(x,v),-v]
  for (let i = 0; i < ring.length; i++) {
    const A = ring[i], B = ring[(i+1)%ring.length]
    for (let j = 0; j < n; j++) {
      const a = lerp(A,B,j/n), b = lerp(A,B,(j+1)/n)
      f.face([at(a,base),at(b,base),at(b,height),at(a,height)],wall)
      if (flat) {
        f.face([at(center,height),at(a,height),at(b,height)],top,5)
        continue
      }
      f.face([at(center,height),at(lerp(center,a,1/n),height),at(lerp(center,b,1/n),height)],top,5)
      for (let k = 1; k < n; k++) {
        f.face([at(lerp(center,a,k/n),height),at(lerp(center,a,(k+1)/n),height),
          at(lerp(center,b,(k+1)/n),height),at(lerp(center,b,k/n),height)],top,5)
      }
    }
  }
}

function clip(poly, axis, bound, sign) {
  const result = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i+1)%poly.length]
    const x = (a[axis] - bound) * sign, y = (b[axis] - bound) * sign
    if (x >= 0) result.push(a)
    if (x * y < 0) result.push(lerp(a,b,x/(x-y)))
  }
  return result
}

function turned(f, x, z, profile, color, sides, engaged = false) {
  const rings = profile.map(([y,r]) => Array.from({length:sides},(_,i) => {
    const t = 2 * Math.PI * i / sides
    return [x+r*Math.cos(t),y,z+r*Math.sin(t)]
  }))
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j-1], b = rings[j]
    for (let i = 0; i < sides; i++) {
      // Engaged shafts sink into the pier. The little freestanding spindles
      // keep the two outward facets of their triangular section.
      if (engaged && i >= Math.floor(sides/2)+1 && i < sides-1) continue
      if (sides === 3 && i === 2) continue
      const k = (i+1)%sides
      f.face([a[k],a[i],b[i],b[k]],color,0,0.91+0.12*Math.sin(2*Math.PI*(i+0.5)/sides))
    }
  }
}

// Flat-backed relief with two mirrored sides, used for the cast brackets.
function bracket(f,x,w,y,z,depth,height,color=paint.trim) {
  const profile = [[depth,0],[depth*0.73,-height*0.4],[0,-height]]
  const a = profile.map(([d,h]) => [x-w/2,y+h,z+d])
  const b = profile.map(([d,h]) => [x+w/2,y+h,z+d])
  f.face([a[0],a[1],b[1],b[0]],color)
  f.face([a[1],a[2],b[2],b[1]],color,0,0.83)
  f.face([a[0],a[2],a[1]],color,0,0.82)
  f.face([b[0],b[1],b[2]],color,0,0.9)
}

function relief(f,l,y,z,r,h,d,color) {
  strip(f,l,y,r,h,d,color)
  for (const [a,b] of spans(f,l,r)) f.face([[b,y,d],[a,y,d],[a,y,z],[b,y,z]],color,0,0.82)
}

function rustication(f, a, b, low, high) {
  const count = Math.round((high-low)/0.41), pitch = (high-low)/count
  for (let i = 0; i < count; i++) {
    const y = low + i*pitch, top = y + pitch - 0.032
    const color = i%3===0 ? paint.trim : paint.pier
    // Retain the soffits at shop height; above, keep each projected
    // stone and the same deep, narrow joint to the backing wall.
    if (low < 1) relief(f,a,y,skin,b,top,0.38,color)
    else strip(f,a,y,b,top,0.38,color)
  }
}

function capital(f,x,y,h,z) {
  const outline = [[0.125,0,0.05],[0.24,0.58,0.13],[0.27,0.92,0.16]]
  for (let i = 1; i < outline.length; i++) {
    const [a,t,d] = outline[i-1], [b,s,g] = outline[i]
    const A = x-a, B=x+a, C=x+b, D=x-b, lo=y+h*t, hi=y+h*s
    f.face([[A,lo,z+d],[B,lo,z+d],[C,hi,z+g],[D,hi,z+g]],paint.trim)
    f.face([[A,lo,z],[A,lo,z+d],[D,hi,z+g],[D,hi,z]],paint.under)
    f.face([[B,lo,z+d],[B,lo,z],[C,hi,z],[C,hi,z+g]],paint.pier)
  }
  for (const u of [-0.14,0,0.14]) {
    f.face([[x+u-0.025,y+h*0.33,z+0.126],[x+u+0.047,y+h*0.86,z+0.195],
      [x+u-0.045,y+h*0.88,z+0.184]],paint.pale)
  }
  relief(f,x-0.285,y+h*0.9,z,x+0.285,y+h,z+0.19,paint.pale)
}

const jamb = 0.155 // fraction of a straight bay at either side
function windowBay(f, l, r, low, high, tier, color) {
  const mid = (l+r)/2, width = (r-l)*(f.curved ? 0.72 : 1-2*jamb)
  const a = mid - width/2, b = mid + width/2
  const sill = low + (tier === 0 ? 0.23 : 0.4)
  const top = high - (tier === 4 ? 1.02 : 0.49)
  const rad = 0.14, spring = top-rad
  const head = [[a,spring],[a+rad,top],[b-rad,top],[b,spring]]
  const glassZ = 0.062
  if (f.curved) {
    strip(f,l,low,r,sill,skin,paint.wall)
    strip(f,l,sill,a,high,skin,paint.wall)
    strip(f,b,sill,r,high,skin,paint.wall)
  } else panel(f,a,sill,b,top,glassZ,color,9.375)
  for (let i = 1; i < head.length; i++) {
    const [A,Y] = head[i-1], [B,H] = head[i]
    const heightAt = x => mix(Y,H,(x-A)/(B-A))
    for (const [u,v] of spans(f,A,B)) {
      const p = heightAt(u), q = heightAt(v)
      if (f.curved) f.face([[u,sill,glassZ],[v,sill,glassZ],[v,q,glassZ],[u,p,glassZ]],color,9.375)
      f.face([[u,p,glassZ],[v,q,glassZ],[v,q,0.355],[u,p,0.355]],paint.under,0,0.8)
      f.face([[u,p,0.355],[v,q,0.355],[v,q+0.095,0.393],[u,p+0.095,0.393]],paint.pale)
      f.face([[u,p+0.095,0.393],[v,q+0.095,0.393],[v,high,skin],[u,high,skin]],paint.wall)
    }
  }
  f.face([[a,sill,skin],[a,sill,glassZ],[a,spring,glassZ],[a,spring,skin]],paint.under)
  f.face([[b,sill,glassZ],[b,sill,skin],[b,spring,skin],[b,spring,glassZ]],paint.pier)
  for (const x of [a,b]) {
    strip(f,x-0.023,sill,x+0.023,spring,0.12,paint.sash)
    strip(f,x-0.047,sill,x+0.047,spring+0.095,0.367,paint.trim)
  }
  const meeting = mix(sill,spring,0.51)
  relief(f,a,meeting-0.031,glassZ,b,meeting+0.031,0.132,paint.sash)
  strip(f,mid-0.018,sill,mid+0.018,top,0.105,paint.sash)
  relief(f,a-0.09,sill-0.09,0.04,b+0.09,sill,0.427,paint.trim)
}

function upperFront(f, bays, low, high, tier, tint, curve = false) {
  const {length:L} = f
  const left = bays[0], right = bays.at(-1)
  if (curve) {
    strip(f,0,low,left,high,skin,paint.wall)
    strip(f,right,low,L,high,skin,paint.wall)
  } else {
    const sill = low + (tier === 0 ? 0.23 : 0.4)
    panel(f,0,low,L,sill,skin,paint.wall)
    for (let i=0; i<bays.length; i++) {
      const a = i ? mix(bays[i],bays[i-1],jamb) : 0
      const b = i < bays.length-1 ? mix(bays[i],bays[i+1],jamb) : L
      panel(f,a,sill,b,high,skin,paint.wall)
    }
  }
  for (let i = 0; i < bays.length-1; i++) {
    windowBay(f,bays[i],bays[i+1],low,high,tier,panes[(tint+i*3+tier*2)%panes.length])
  }
  rustication(f,0,left+0.025,low+0.045,high-0.25)
  rustication(f,right-0.025,L,low+0.045,high-0.25)
  if (curve) return
  const base = low+0.37, crown = high-(tier===4 ? 1.05 : 0.48)
  for (const x of bays.slice(1,-1)) {
    relief(f,x-0.187,base,skin,x+0.187,base+0.1,0.5,paint.trim)
    turned(f,x,0.302,[[base+0.1,0.139],[crown-0.41,0.112],[crown-0.35,0.135]],paint.pier,5,true)
    capital(f,x,crown-0.37,0.38,skin)
  }
}

function shopFront(f, bays, y, tint) {
  const L = f.length, left = bays[0], right = bays.at(-1)
  const top = y - 0.7
  const sill = 0.65, transom = 3.51
  panel(f,0,0,L,sill,skin,paint.wall)
  for (let i=0; i<bays.length; i++) {
    panel(f,i ? bays[i]-0.25 : 0,sill,i < bays.length-1 ? bays[i]+0.25 : L,top,skin,paint.wall)
  }
  rustication(f,0,left+0.045,0.25,top)
  rustication(f,right-0.045,L,0.25,top)
  strip(f,0,top,L,y,skin,paint.wall)
  for (let i = 0; i < bays.length-1; i++) {
    const A = bays[i], B = bays[i+1], a = A+0.25, b = B-0.25
    f.box(a-0.035,sill-0.086,0.06,b+0.035,sill,0.41,paint.under)
    f.face([[a,sill,skin],[a,sill,0.061],[a,top,0.061],[a,top,skin]],paint.under)
    f.face([[b,sill,0.061],[b,sill,skin],[b,top,skin],[b,top,0.061]],paint.pier)
    dividedLight(f,a,sill,b,transom,0.061,panes[(i+tint)%panes.length],{
      trim: paint.sash, edges: false, bars: [{columns:2,z:0.094,half:0.022}],
    })
    dividedLight(f,a,transom,b,top,0.061,panes[(i+tint+2)%panes.length],{
      trim: paint.sash, edges: false, bars: [{columns:3,z:0.094,half:0.021}],
    })
    relief(f,a,transom-0.05,0.065,b,transom+0.05,0.181,paint.sash)
    const h = transom+0.05
    f.face([[a,h,0.181],[b,h,0.181],[b,h,0.065],[a,h,0.065]],paint.sash,0,1.06)
    for (const x of [a,b]) {
      panel(f,x-0.033,sill,x+0.033,top,0.15,paint.sash)
      const edge = x === a ? x+0.033 : x-0.033
      f.face([[edge,sill,0.15],[edge,sill,0.061],[edge,top,0.061],[edge,top,0.15]],paint.sash,0,x===a ? 0.83 : 0.74)
    }
  }
  for (const x of bays.slice(1,-1)) {
    f.box(x-0.263,0,0.075,x+0.263,0.2,0.56,paint.under)
    f.box(x-0.245,0.2,0.087,x+0.245,0.51,0.552,paint.pier)
    turned(f,x,0.326,[[0.51,0.242],[0.57,0.239],[0.65,0.179],
      [1.42,0.178],[top-0.41,0.139],[top-0.37,0.164]],paint.trim,8,true)
    capital(f,x,top-0.41,0.41,0.313)
  }
}

function cornerDoor(f, y) {
  const L = f.length, l = 0.27, r = L-l, mid = L/2
  const top = y-0.7, transom = 3.07
  strip(f,0,0,l,y,skin,paint.wall)
  strip(f,r,0,L,y,skin,paint.wall)
  strip(f,l,top,r,y,skin,paint.wall)
  rustication(f,0,l+0.045,0.25,top)
  rustication(f,r-0.045,L,0.25,top)
  f.box(l-0.028,0,0.02,r+0.028,0.105,0.38,paint.under)
  const jambs = [l,mid,r]
  for (let i = 0; i < 2; i++) {
    const a = jambs[i]+0.056, b = jambs[i+1]-0.056
    strip(f,a,0.105,b,transom,0.057,panes[1+i],9.375)
    f.box(a,0.105,0.057,b,0.39,0.114,paint.door)
    f.box(a,1.06,0.057,b,1.155,0.115,paint.door)
  }
  strip(f,l,transom,r,top,0.052,panes[2],9.375)
  for (const x of jambs) {
    f.box(x-0.056,0.105,0.051,x+0.056,transom,0.145,paint.door)
    f.box(x-0.034,transom,0.051,x+0.034,top,0.128,paint.sash)
  }
  for (const x of [l,r]) f.box(x-0.055,0.07,0.14,x+0.055,top,0.34,paint.trim)
  f.box(l,transom-0.072,0.05,r,transom+0.072,0.206,paint.door)
  f.box(l,top-0.053,0.052,r,top+0.032,0.35,paint.trim)
  for (const x of [mid-0.13,mid+0.13]) f.box(x-0.02,1.2,0.12,x+0.02,1.41,0.18,0xae9e7c)
}

function spindleRail(f, l, r, y) {
  const front = 0.49, d = 0.36
  corniceBands(f,l,r,y+0.022,[[y+0.105,0.27,front,paint.trim]])
  corniceBands(f,l,r,y+0.42,[[y+0.493,0.3,front,paint.pale]])
  const n = Math.floor((r-l)/0.38)
  for (let i = 0; i < n; i++) {
    const x = mix(l,r,(i+0.5)/n)
    turned(f,x,d,[[y+0.1,0.052],[y+0.203,0.067],[y+0.34,0.032],[y+0.42,0.056]],paint.trim,3)
  }
}

// Full-width courses meet the wall at their back, and continue around
// the corner. Only the outer steps and the two party returns show.
function steps(f, y, courses) {
  let i = 0
  corniceBands({box(l,low,z,r,high,d,color) {
    const prev = courses[i-1]?.[2] ?? z, next = courses[i+1]?.[2] ?? z
    i++
    for (const [a,b] of spans(f,l,r)) {
      panel(f,a,low,b,high,d,color)
      if (d > prev) f.face([[b,low,d],[a,low,d],[a,low,prev],[b,low,prev]],color,0,f.curved ? 0.62 : 0.56)
      if (d > next) f.face([[a,high,d],[b,high,d],[b,high,next],[a,high,next]],color,0,1.06)
    }
    if (f.side === 'left') f.face([[l,low,z],[l,low,d],[l,high,d],[l,high,z]],color,0,0.74)
    if (f.side === 'right') f.face([[r,low,d],[r,low,z],[r,high,z],[r,high,d]],color,0,0.83)
  }},0,f.length,y,courses)
}

function course(f, y, tier) {
  const L = f.length
  if (tier === 0) {
    steps(f,y-0.49,[
      [y-0.365,skin,0.42,paint.under],[y-0.19,skin,0.529,paint.pier],
      [y-0.097,skin,0.58,paint.trim],[y,0.18,0.52,paint.pale],
    ])
    const n = Math.floor(L/0.51)
    for (let i=0; i<n; i++) bracket(f,L*(i+0.5)/n,0.134,y-0.28,skin,0.234,0.26)
    spindleRail(f,0.11,L-0.11,y)
  } else {
    steps(f,y-0.285,[
      [y-0.193,skin,0.36,paint.under],[y-0.115,skin,0.448,paint.trim],
      [y-0.059,skin,0.506,paint.pale],[y,skin,0.477,paint.trim],
    ])
  }
}

function shelf(f,l,r,y) {
  corniceBands(f,l,r,y-0.293,[
    [y-0.165,0.36,0.831,paint.under],[y-0.07,0.35,0.942,paint.trim],
    [y+0.038,0.38,0.91,paint.pale],
  ])
  const n = Math.ceil((r-l)/1.65)
  for (let i = 0; i < n; i++) {
    bracket(f,mix(l+0.29,r-0.29,i/(n-1)),0.223,y-0.22,0.27,0.565,0.51)
  }
}

function crowningCornice(f,y,axes) {
  const L = f.length, back = f.curved ? -0.72 : -0.19
  steps(f,y-0.79,[
    [y-0.674,skin,0.404,paint.trim],[y-0.574,skin,0.51,paint.under],
    [y-0.294,skin,0.566,paint.pier],[y-0.19,skin,0.677,paint.trim],
    [y-0.084,back,0.78,paint.pale],[y,back,0.813,paint.trim],
  ])
  for (const x of axes) {
    bracket(f,x,0.224,y-0.255,0.305,0.421,0.612)
    f.box(x-0.143,y-0.293,0.52,x+0.143,y-0.213,0.761,paint.pale)
  }
  const n = Math.floor(L/0.35)
  for (let i = 0; i < n; i++) {
    const x = (i+0.5)*L/n
    if (axes.some(a => Math.abs(a-x) < 0.235)) continue
    relief(f,x-0.077,y-0.428,0.54,x+0.077,y-0.265,0.669,paint.trim)
  }
}

function volute(f,x,y,z,scale,sign) {
  const point = (i, w) => {
    const t = i/16, theta = 0.4 + t*Math.PI*2.13, R = scale*(1-0.77*t)+w
    return [x+sign*R*Math.cos(theta),y+R*Math.sin(theta),z]
  }
  for (let i=0; i<16; i++) {
    const q = [point(i,-0.021),point(i,0.021),point(i+1,0.021),point(i+1,-0.021)]
    f.face(sign < 0 ? q.reverse() : q, paint.pale)
  }
}

function nameTablet(f,y) {
  const mid = f.length/2, l = 0.066, r = f.length-l
  corniceBands(f,l,r,y-0.025,[
    [y+0.073,0.34,0.646,paint.under],[y+0.146,0.35,0.634,paint.pale],
    [y+0.557,0.28,0.56,paint.pier],[y+0.601,0.31,0.599,paint.trim],
  ])
  lettering(f,'GUNTHER BUILDING',mid,y+0.276,0.568,r-l-0.12,0.167,0x918e83,0.85,0)
  for (const s of [-1,1]) {
    volute(f,mid+s*0.318,y+0.67,0.578,0.119,s)
    volute(f,mid+s*0.151,y+0.725,0.59,0.143,-s)
  }
  bracket(f,mid,0.105,y+0.906,0.514,0.12,0.34,paint.trim)
}

function landing(f,l,r,y) {
  const back = 0.39, outer = 1.09
  for (const x of [l,r-0.05]) f.box(x,y-0.082,back,x+0.05,y,outer,paint.rail)
  f.box(l,y-0.09,outer-0.045,r,y,outer,paint.rail)
  f.box(l,y-0.075,back,r,y,back+0.035,paint.rail)
  const n = Math.floor((r-l)/0.14)
  for (let i=1; i<n; i++) {
    const x = mix(l,r,i/n)
    f.face([[x-0.013,y,back],[x-0.013,y,outer],[x+0.013,y,outer],[x+0.013,y,back]],paint.rail)
  }
  const postY = y+0.78
  for (const z of [back,outer]) {
    for (const x of [l,r]) {
      const ring = [[x-0.024,z-0.024],[x-0.024,z+0.024],[x+0.024,z+0.024],[x+0.024,z-0.024]]
      for (let i = 0; i < 4; i++) {
        const [a,b] = ring[i], [c,d] = ring[(i+1)%4]
        f.face([[a,y,b],[c,y,d],[c,postY,d],[a,postY,b]],paint.rail,0,[0.74,1,0.83,0.82][i])
      }
    }
  }
  for (let i = 1; i < 10; i++) {
    const x = mix(l,r,i/10)
    panel(f,x-0.014,y,x+0.014,postY,outer+0.014,paint.rail)
  }
  for (const x of [l,r]) {
    for (let i = 1; i < 4; i++) {
      const z = mix(back,outer,i/4)
      panel(f,x-0.014,y,x+0.014,postY,z+0.014,paint.rail)
      f.face([[x,y,z+0.014],[x,y,z-0.014],[x,postY,z-0.014],[x,postY,z+0.014]],paint.rail,0,0.83)
    }
    f.box(x-0.023,postY-0.031,back,x+0.023,postY+0.018,outer,paint.rail)
    bracket(f,x,0.061,y-0.073,back,outer-back-0.01,0.57,paint.rail)
  }
  f.box(l-0.024,postY-0.031,outer-0.023,r+0.024,postY+0.018,outer+0.023,paint.rail)
}

export function draw(batch, {ring,fit}) {
  const [greeneEnd, greeneCorner, broomeCorner, broomeEnd, seam] = ring
  const greeneFrame = rowFrame(batch,greeneEnd,greeneCorner,-0.68)
  const broomeFrame = rowFrame(batch,broomeCorner,broomeEnd,-0.68)
  const cornerFrame = rowFrame(batch,greeneCorner,broomeCorner,-0.68)
  const plan = depthPlan(ring)
  const [, , next, previous] = frontPlan([greeneCorner,broomeCorner,broomeEnd,greeneEnd])
  const [u,v] = plan[4]
  const [bx,bz] = frontPlan([broomeCorner,broomeEnd,seam])[2]
  const greene = stopAtSeam(greeneFrame,'left',-u/v)
  const broome = stopAtSeam(broomeFrame,'right',(bx-broomeFrame.length)/bz)
  const corner = rounded(cornerFrame,next,previous)

  mass(greeneFrame,plan,() => 0,roofHeight,paint.party,paint.roof,5)
  const rises = [
    [0,2.2,1,4.5,32.28,0x927267], [0,3,8,15,30.66,0x82746a],
    [6,10,12,15,36.24,0x7d7770], [3,10,3,7,27.72,0x797871],
  ]
  for (const [l,r,b,d,h,color] of rises) {
    const outline = [[0,l,1],[0,r,-1],[1,b,1],[1,d,-1]].reduce(
      (poly,[axis,bound,sign]) => clip(poly,axis,bound,sign),plan,
    )
    if (outline.length >= 3) mass(greeneFrame,outline,roofHeight,() => h,color,paint.roof,2,true)
  }

  const axes = (length,n,left,right) => Array.from({length:n+1},(_,i) => mix(left,length-right,i/n))
  const g = axes(greene.length,6,0.59,0.58), b = axes(broome.length,5,0.58,0.48)
  const c = [0.19,corner.length-0.19]
  const levels = fit.courses
  shopFront(greene,g,levels[0],0)
  shopFront(broome,b,levels[0],2)
  cornerDoor(corner,levels[0])
  for (let i=0; i<5; i++) {
    upperFront(greene,g,levels[i],levels[i+1],i,1)
    upperFront(broome,b,levels[i],levels[i+1],i,2)
    upperFront(corner,c,levels[i],levels[i+1],i,4,true)
    for (const facade of [greene,corner,broome]) course(facade,levels[i],i)
  }
  shelf(greene,g[2]-0.27,g[5]+0.2,levels[2])
  shelf(broome,b[0]+0.17,b[2]+0.25,levels[2])
  nameTablet(corner,levels[1])
  for (const y of levels.slice(1,5)) landing(broome,b[4]+0.32,b[5]-0.15,y)
  crowningCornice(greene,levels[5],g)
  crowningCornice(broome,levels[5],b)
  crowningCornice(corner,levels[5],[0.384,corner.length-0.384])
}
