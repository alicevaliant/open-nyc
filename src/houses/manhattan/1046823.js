import { rowFrame } from '../../row-frame.js'
import { lancetHalf } from '../../kit/lancet.js'
import { traceryBar } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'

const rubble = 0x77645d, trim = 0xc8b69f, dark = 0x41383a, sill = 0xa49081
const slate = 0x505566, iron = 0x403940, pane = 0x544754, door = 0x502b26
const axis = 21.65

// Locally x runs along the opening. Two curved halves meet at a point.
function arch(f, x, y, spring, rise, width, back, depth, color, wall, lights) {
  const half = width / 2
  const steps = lights > 3 ? 12 : 8
  const curve = (i, outset, z) => {
    const t = i / steps - 1
    return [x + Math.sin(t * Math.PI / 2) * (half + outset),
      spring + (rise + outset) * Math.cos(t * Math.PI / 2) * (1 - .33 * Math.abs(t)), z]
  }
  const bands = [[0,back],[0,back+depth*.6],[.12,back+depth*.72],[.16,back+depth*.69],
    [.24,back+depth*.89],[.29,back+depth*.85],[.39,back+depth]]
  const colors = [sill,trim,dark,sill,dark,trim]
  for (let i = 0; i < steps * 2; i++) {
    const a = curve(i, 0, back), b = curve(i+1, 0, back)
    f.face([[x,spring,back], a, b], color, lights ? 9.375 : 0)
    if (wall) {
      const [u,v,z] = curve(i,0,0), [r,h] = curve(i+1,0,0)
      f.face([[u,v,z],[r,h,z],[r,wall,z],[u,wall,z]], rubble)
    }
    for (let k = 0; k < bands.length-1; k++) {
      const a = bands[k], b = bands[k+1]
      f.face([curve(i,...a),curve(i+1,...a),curve(i+1,...b),curve(i,...b)], colors[k])
    }
  }
  for (const side of [-1,1]) {
    for (let k = 0; k < bands.length-1; k++) {
      const p = (j,Y) => [x+side*(half+bands[j][0]),Y,bands[j][1]]
      f.face([p(k,y),p(k+1,y),p(k+1,spring),p(k,spring)], colors[k])
    }
  }
  if (lights === 6) return greatWindow(f, x, y, width, spring, back)
  panel(f,x-half,y,x+half,spring,back,color,lights ? 9.375 : 0)
  if (!lights) {
    const face = back+.04
    panel(f,x-.035,y,x+.035,spring,face,iron)
    for (const t of [y+.25,spring-.8,spring-.18]) panel(f,x-half,t,x+half,t+.095,face+.02,iron)
    return
  }
  const w = width/lights
  for (let j = 1; j < lights; j++) {
    const u = x-half+j*w
    const end = spring+rise*(.91-Math.abs(j/lights-.5))
    f.box(u-.052,y,back,u+.052,end,back+.16,j%2 ? sill : trim)
  }
  // Small lancets beneath paired branching heads.
  for (let j = 0; j < lights; j++) {
    const u = x-half+(j+.5)*w
    for (const s of [-1,1]) {
      for (const [t,offset] of [[spring-1.52,0],[spring-.25,j%2 ? -1 : 1]]) {
        const a = u+s*w*.5, b = u+offset*w*.43, z = back+.2
        f.face([[a,t,z],[b,t+.56,z],[b,t+.68,z],[a,t+.12,z]], sill)
        panel(f,u+s*w*.25-.025,t-.95,u+s*w*.25+.025,t+.24,z-.02,iron)
      }
    }
  }
  for (const t of [y+2.12,spring-4.48,spring-3.2]) panel(f,x-half,t,x+half,t+.08,back+.18,iron)
}

// The Park window has a dark foot, a broad transom, then six lights.
// The central pair carries an extra tier above the little pointed heads.
function greatWindow(f, x, y, width, spring, back) {
  const l = x-width/2, r = x+width/2, w = width/6
  panel(f,l,y,r,9.4,back,0x2b283e,9.375)
  panel(f,l,9.4,x+w,spring,back,0x8c695b,9.375)
  panel(f,x+w,9.4,r,spring,back,0x675968,9.375)
  f.box(l,9.3,back,r,9.49,back+.19,sill)
  for (const h of [11,12.6]) panel(f,l,h,r,h+.075,back+.04,iron)
  for (const side of [-1,1]) {
    const u = x+side*w
    f.box(u-.08,y,back,u+.08,18.2,back+.25,trim)
  }
  for (const j of [-1,0,1]) {
    const center = x+2*j*w, head = j ? 15.48 : 15.8
    f.box(center-.06,y,back,center+.06,head+.13,back+.2,sill)
    for (const side of [-1,1]) {
      const u = center+side*w/2
      f.box(u-.045,14.4,back,u+.045,head+.29,back+.14,iron)
      for (const h of [14.14,head]) {
        for (const s of [-1,1]) {
          lancetHalf(f,{x:u,spring:h,side:s,radius:w/2-.08,rise:.27,segments:3},section => {
            section.band(0,back,0,back+.17,dark)
            section.course(0,.095,back+.17,sill)
            section.band(.095,back+.17,.095,back,dark)
          })
        }
      }
    }
    // Reduce the lobed, pierced stems to linked diamonds in relief.
    for (let k=0; k<(j ? 2 : 3); k++) {
      const h = head+.09+.68*k
      for (const side of [-1,1]) {
        const shoulder = [center+side*.31,h+.34]
        for (const t of [h,h+.68]) {
          traceryBar(f,[center,t],shoulder,.125,back+.24,sill,{back,shade:dark})
        }
      }
    }
  }
}

function gable(f, x) {
  // The left reveal is visible in both narrow slots, not a central mullion.
  const foot = 20.58, lintel = 23.11
  const edge = h => 5.8*(26.4-h)/(26.4-19.49)
  f.face([[x-5.8,19.49,0],[x+5.8,19.49,0],[x+edge(foot),foot,0],[x-edge(foot),foot,0]],rubble)
  f.face([[x-edge(lintel),lintel,0],[x+edge(lintel),lintel,0],[x,26.4,0]],rubble)
  panel(f,x-.58,foot,x+.58,lintel,0,rubble)
  for (const sign of [-1,1]) {
    const u = x+sign*.85, p = x+sign*1.12
    f.face([[p,foot,0],[x+sign*edge(foot),foot,0],[x+sign*edge(lintel),lintel,0],[p,lintel,0]],rubble)
    panel(f,u-.27,foot,u+.27,lintel,-.28,0x262334)
    for (const s of [-1,1]) {
      const v = u+s*.27
      f.face([[v,foot,-.28],[v,foot,.09],[v,lintel,.09],[v,lintel,-.28]],sill)
      panel(f,v,foot,v+s*.13,lintel,.09,trim)
    }
    for (const [h,w] of [[21.04,.41],[22.4,.34]]) {
      panel(f,p+sign*.13,h,p+sign*w,h+.27,.04,sill)
    }
    f.box(x+sign*.37-.085,20.25,.01,x+sign*.37+.085,25.5,.22,trim)
  }
  panel(f,x-.285,20.69,x+.285,23.15,.03,sill)
  panel(f,x-.285,23.15,x+.285,25.42,.03,dark)
  f.box(x-.52,23.16,.01,x+.52,23.38,.31,sill)
  for (const [h,w] of [[20.43,4.85],[lintel,2.45]]) f.box(x-w,h,-.28,x+w,h+.15,.1,trim)
}

function front(f) {
  const x = axis
  for (const sign of [-1,1]) {
    const edge = x+sign*5.8
    const flank = (a,b,y,h,z,c) => panel(f,...(sign<0 ? [x-b,y,x-a] : [x+a,y,x+b]),h,z,c)
    flank(1.74,5.8,-.45,6.87,0,rubble)
    flank(2.31,5.8,6.87,19.49,0,rubble)
    for (let j=0; j<44; j++) {
      const y = .3+j*.429
      // Broken courses of darker and lighter fieldstone inside the gable piers.
      const inner = y<6.8 ? 2.2 : 2.77
      for (let k=0; k<3; k++) {
        const a = inner+(5.8-inner)*k/3
        flank(a,a+(5.8-inner)/3-.025,y,y+.4,.01,[0x76605a,0x705e58,0x887268,0x695750,0x806a5e][(j*7+k*3+j*k)%5])
      }
    }
    for (const [y,h] of [[.88,1.04],[1.66,1.86]]) flank(2.2,5.8,y,h,.33,trim)
    const u=x+sign*4.68
    f.box(u-.95,-.4,-.1,u+.95,18.9,.26,rubble)
    for (const t of [1,1.83,6.65,13.1,17.3,18.8]) f.box(u-1,t,.24,u+1,t+.12,.39,trim)
    for (const v of [u-.65,u+.65]) f.box(v-.09,13.14,.26,v+.09,18.87,.45,trim)
    panel(f,u-.5,13.38,u+.5,18.79,.29,sill)
    for (const v of [u-.27,u,u+.27]) {
      panel(f,v-.072,17.8,v+.072,18.6,.32,dark)
      f.face([[v-.13,18.28,.34],[v,18.5,.34],[v+.13,18.28,.34]],trim)
    }
    const v = x+sign*2.28
    f.box(v-.23,1,-.03,v+.23,6.98,.24,trim)
    for (const t of [1.16,3.49,6.1,6.78]) f.box(v-.32,t,.2,v+.32,t+.12,.33,sill)
    f.face([[edge,19.49,.035],[edge,19.14,.035],[x,26.05,.035],[x,26.4,.035]],trim)
  }
  gable(f,x)
  arch(f,x,1.08,3.57,2.22,3.48,-1.07,1.31,door,6.87,0)
  arch(f,x,7.28,15.79,2.6,4.62,-1.11,1.37,pane,19.49,6)
  f.box(x-2.44,6.87,-1.14,x+2.44,7.28,.2,sill)
  for (let j=0; j<6; j++) f.box(x-2.21,-.15,j ? .14+.29*(j-1) : -1.08,x+2.21,1.08-j*.18,.14+.29*j,rubble)
}

function roof(f) {
  const x = axis, eave = 18.35
  for (const sign of [-1,1]) {
    const u = x+sign*5.8
    f.face([[u,19.49,0],[u,eave,-.5],[x,26.28,-.5],[x,26.4,0]],trim)
    f.face([[u,18.2,0],[u,eave,-.5],[u,19.49,0]],rubble)
    f.face([[u,18.2,0],[u,18.2,-.5],[u,eave,-.5]],rubble)
    f.face([[u,eave,-.5],[u,eave,-33.15],[x,26.28,-33.15],[x,26.28,-.5]],slate,5,sign < 0 ? .9 : 1)
    f.box(u-.15,18.13,-33.15,u+.15,eave,-.5,sill)
  }
  // Half polygon at the far end: the ridge stops before the envelope does.
  const edge = i => [x+5.8*Math.cos(i*Math.PI/6),eave,-33.15-5.8*Math.sin(i*Math.PI/6)]
  for (let i=0; i<6; i++) {
    const a=edge(i), b=edge(i+1)
    f.face([a,b,[x,26.28,-33.15]],slate,5,.79+i*.04)
    f.face([a,b,[b[0],5.24,b[2]],[a[0],5.24,a[2]]],rubble,0,.8+i*.03)
  }
  const cross = d => [[13.9,16.24,-d],[29.89,16.24,-d],[29.89,19.53,-23.6],[13.9,19.53,-23.6]]
  f.box(13.9,4,-26.65,29.89,16.24,-20.55,rubble)
  for (const d of [20.55,26.65]) f.face(cross(d),slate,5)
  for (const u of [13.9,29.89]) f.face([[u,16.24,-20.55],[u,16.24,-26.65],[u,19.53,-23.6]],rubble)
}

function spire(f) {
  const point = (i,r,y) => [21.55+r*Math.cos(i*Math.PI/4), y, -23.6+r*Math.sin(i*Math.PI/4)]
  function tier(y,b,h,t,c) {
    for (let i=0; i<8; i++) {
      const quad = [point(i,b,y),point(i+1,b,y),point(i+1,t,h),point(i,t,h)]
      f.face(quad,c,0,.89+.12*Math.sin(i*Math.PI/4))
    }
  }
  tier(24.3,1.36,32.4,1,slate)
  tier(32.4,1,35,.83,iron)
  for (const [h,r] of [[28,1.24],[30,1.15],[32.34,1.12],[35,1],[37,.78],[39,.53],[41,.35]]) tier(h,r,h+.15,r,iron)
  for (let i=0; i<8; i++) {
    const p = (j,y) => point(j,1.35-(y-26)*.073,y)
    f.face([p(i-.07,26),p(i+.07,26),p(i+.07,35),p(i-.07,35)],sill)
    for (let j=0; j<3; j++) {
      const a=35+j*2, r=1-.23*j
      for (const k of [0,1]) {
        const u=i+k, v=i+1-k
        f.face([point(u-.09,r,a),point(u+.09,r,a),point(v+.09,r-.23,a+2),point(v-.09,r-.23,a+2)],iron)
      }
    }
  }
  tier(41,.34,44.21,.035,slate)
}

// Local horizontal axis now runs west down East 85th Street.
function side(f, at) {
  return {
    face: (points,...style) => f.face(points.map(([d,y,z]) => [at+z,y,-d]),...style),
    box: (l,y,z,r,h,w,c) => f.box(at+z,y,-r,at+w,h,-l,c),
  }
}

function aisle(f) {
  const north = side(f,27.45), low = side(f,29.9)
  panel(north,0,5.3,33.15,8.2,0,rubble)
  panel(north,0,18.06,33.15,18.2,0,rubble)
  panel(north,20.55,8.2,33.15,18.06,0,rubble)
  panel(north,0,8.2,2.18,18.06,0,rubble)
  for (let k=0; k<4; k++) {
    const u=2.18+k*4.59
    panel(north,u,8.2,u+.76,18.06,0,rubble)
    panel(north,u+3.83,8.2,u+4.59,18.06,0,rubble)
    arch(north,u+2.295,8.2,15,2.13,3.07,-.29,.51,pane,18.06,3)
    north.box(u+.76,8.05,-.32,u+3.83,8.2,.05,sill)
    north.box(u-.4,6.1,-.04,u+.4,18.55,.5,rubble)
    for (const [y,h,w] of [[6,10,.95],[10,13,.72],[13,16,.59]]) {
      north.box(u-.38,y,.46,u+.38,h,w,rubble)
      north.box(u-.45,h,.38,u+.45,h+.13,w+.09,sill)
    }
    if (k>0) panel(low,u+2,2,u+2.6,4.68,.02,dark)
  }
  for (const d of [2.18,6.77,11.36,15.95,20.54,26.65]) {
    low.box(d-.36,0,-.4,d+.36,7.01,.28,rubble)
    low.box(d-.41,5.64,-.25,d+.41,5.8,.37,sill)
    low.face([[d-.37,7,.29],[d+.37,7,.29],[d,7.94,.29]],trim)
  }
  arch(low,4.42,.55,3.57,1.63,2.21,.05,.32,door,0,0)
  const gable = side(f,29.89)
  arch(gable,23.6,7.03,14.13,2.61,3.8,.05,.29,pane,0,3)
  for (const d of [20.55,26.65]) gable.box(d-.28,6,-.11,d+.28,16.56,.17,rubble)
  for (const h of [1,1.83]) low.box(2.28,h,-.4,39.5,h+.12,.12,trim)
}

function wing(f) {
  // The adjoining mass shares the map feature. Only a sliver of its warm
  // wall is visible; the setback, shed and equipment rooms are scan readings.
  const clay = 0x9a7762
  const a = [-.18,10.65,.01], b = [15.85,10.65,.01]
  const c = [15.84,16.95,-6.8], d = [-.18,16.95,-6.8]
  f.face([a,b,c,d],slate,5)
  f.face([a,d,[-.18,10.65,-6.8]],clay)
  f.face([b,c,[15.84,10.65,-6.8]],clay)
  f.box(-.18,-.41,-6.8,15.84,10.65,.01,clay)
  f.box(-.18,-.41,-24.31,13.85,16.98,-6.8,clay)
  f.box(-1.25,-.43,-36.62,13.85,17.08,-24.31,clay)
  f.box(7.3,-.41,-40.44,13.85,19.63,-36.62,clay)
  f.box(1,16.87,-10.12,5.88,19.62,-6.83,sill)
  f.box(5.89,16.88,-12.04,12.57,24.41,-6.83,clay)
  f.box(5.81,24.32,-12.1,12.64,24.48,-6.75,sill)
  // Part of a dark divided opening at the photograph's left crop.
  panel(f,7.99,18.37,9.05,19.49,-6.8,dark,9.375)
  panel(f,8.48,18.37,8.56,19.49,-6.76,iron)
  panel(f,7.99,18.91,9.05,18.98,-6.76,iron)
}

export function draw(batch,spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-.68)
  wing(f)
  // Low aisles stop short of the front gable. The return on the corner
  // leaves the small notch in the mapped plan.
  f.box(13.79,-.46,-40.4,29.9,5.57,-2.29,rubble)
  f.box(27.42,-.44,-2.29,28.61,6.16,-.01,rubble)
  for (const [a,b] of [[13.79,15.9],[29.9,27.45]]) {
    const e = [[a,5.57,-2.29],[b,7.3,-2.29],[b,7.3,-33.15],[a,5.57,-33.15]]
    f.face(e,slate,5)
    f.face([e[0],e[1],[b,5.57,-2.29]],sill)
    f.face([e[2],e[3],[b,5.57,-33.15]],sill)
  }
  f.face([[15.85,-.45,0],[15.85,-.45,-33.15],[15.85,18.2,-33.15],[15.85,18.2,0]],rubble)
  panel(side(f,27.45),0,-.44,2.29,5.3,0,rubble)
  roof(f)
  front(f)
  aisle(f)
  spire(f)
}
