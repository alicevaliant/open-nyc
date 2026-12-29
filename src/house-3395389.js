import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const frame = 0xdce4e0, enamel = 0xf0eee4, shade = 0x768c92, trim = 0x45606c
const glass = [0x668389, 0x90aaaa, 0x4c6875, 0x708e98, 0x425864, 0x90a4aa, 0x8faca9]
const roof = 0x929b99, base = -0.45

// The glazing follows two different street grids. The west wing sweeps
// 5.38 m east over its 64 m run; offsets on that wall are westward.
function westFrame(f) {
  const pt = ([x,y,z]) => [0.08424*(-x) - z, y, x]
  const face = (points, color, kind, light) => f.face(points.map(pt), color, kind, light)
  const box = (l,y,z,r,h,d,color) => {
    const quad = t => [[l,y,t],[r,y,t],[r,h,t],[l,h,t]]
    const a=quad(d), b=quad(z)
    face(a,color)
    face(b,color,0,0.8)
    for (let i=0;i<4;i++) {
      const j=(i+1)%4
      face([a[i],a[j],b[j],b[i]],color,0,[0.55,0.77,1.05,0.9][i])
    }
  }
  return {face,box}
}

function mass(f, plan, y, h, omitted = []) {
  const top = plan.map(([x,d]) => [x,h,-d])
  const ids = earcut(plan.flat())
  for (let i=0;i<ids.length;i+=3) f.face(ids.slice(i,i+3).map(k => top[k]),roof,5)
  for (let i=0;i<plan.length;i++) {
    if (omitted.includes(i)) continue
    const a=top[i], b=top[(i+1)%top.length]
    f.face([a,b,[b[0],y,b[2]],[a[0],y,a[2]]],shade)
  }
}

function curtain(f, bays, z, bottom, levels) {
  const {face,box} = f
  const l=bays[0], r=bays.at(-1), top=levels.at(-1)
  for (const [j,h] of levels.entries()) {
    const y = j ? levels[j-1] : bottom
    for (let i=1;i<bays.length;i++) {
      const a=bays[i-1], b=bays[i]
      const tint = glass[(i*3+j*2+Math.floor(i/3)) % glass.length]
      face([[a,y,z],[b,y,z],[b,h,z],[a,h,z]],tint,9.375)
    }
    box(l,h-0.22,z-0.032,r,h+0.062,z+0.117,frame)
    box(l,h-0.26,z,r,h-0.22,z+0.088,shade)
  }
  for (const [i,x] of bays.entries()) {
    const w = i%3 === 0 || x===r ? 0.06 : 0.029
    box(x-w,bottom,z-0.022,x+w,top,z+0.077,frame)
  }
}

function balcony({face,box}, l, r, z, depth, levels, panes) {
  const d=z+depth
  for (const y of levels) {
    box(l,y-0.19,z+0.035,r,y+0.015,d,enamel)
    box(l,y+1.03,d-0.061,r,y+1.09,d,frame)
    for (let i=0; i<=panes; i++) {
      const a=l+(r-l)*i/panes, b=l+(r-l)*(i+1)/panes
      if (i<panes) face([[a,y,d-0.038],[b,y,d-0.038],[b,y+1.05,d-0.038],[a,y+1.05,d-0.038]],0x5b777c,9.375)
      box(a-0.025,y,d-0.074,a+0.025,y+1.047,d+0.012,frame)
    }
    for (const x of [l,r]) {
      face([[x,y,z],[x,y,d],[x,y+1.044,d],[x,y+1.044,z]],0x84a2a1,9.375)
      box(x-0.028,y+1.04,z,x+0.028,y+1.09,d,frame)
    }
  }
}

function podium(f, w, { baseLevels: levels }) {
  const h=levels.at(-1)
  mass(f, [[0,0],[30.327,0],[30.3,1.81],[34.38,1.418],[35.933,18.642],
    [23.708,18.912],[26.349,54.258],[33.596,53.914],[26.984,72.373],[5.383,63.903]], base,h,[0,9])
  curtain(f,[0,1.28,2.14,3.94,5.31,6.09,7.14,8.74,11,12.22,13.68,15.67,17.58,
    19.38,21.09,22.74,24.12,25.8,27.03,28.89,30.327],0,base,levels)
  f.box(1.1,base,0.02,1.41,22.07,0.29,enamel)
  balcony(f,12.31,22.76,0,1.34,levels.slice(1,6),5)
  // Terrace screen above the white coping, just behind the outer post.
  balcony(f,0.09,22.91,-0.51,0.83,[h+0.062],13)
  for (const [l,r] of [[2.1,8.76],[15.4,22.65]]) {
    f.box(l,2.95,0.005,r,3.13,0.59,enamel)
    for (let x=l; x<r; x+=1.16) f.box(x-0.045,base,0,x+0.045,2.96,0.153,trim)
  }
  const bays = [-63.903,-60,-57,-54,-51,-48,-45,-42,-39,-36,-33,-30,-27,-24,-21,-18,-15,-12,-9,-6,-4,-2,0]
  curtain(w,bays,0,base,levels)
  for (const d of [6,12,21,30,39,48,57]) {
    w.box(-d-0.11,base,0.02,-d+0.11,h,0.198,enamel)
  }
  w.box(-43,3.13,0.015,-13.3,3.32,1.49,frame)
  for (const d of [11.9,17.9]) balcony(w,-d,-d+4.85,0,0.88,[9.11,12.12],3)
}

function tower(f,w,{ upperLevels: levels, baseLevels }) {
  const bottom=baseLevels.at(-1), top=levels.at(-1)
  // The masonry neighbour is not part of the east end. Follow the deep
  // notch in the mapped courtyard rather than bridging the whole podium.
  mass(f, [[4.54,7.6],[23.84,7.6],[23.708,18.912],[26.349,54.258],
    [27,59.9],[8.95,59.9]], bottom,top,[0,5])
  curtain(f,[4.54,6.8,8.79,10.86,12.78,14.51,16.35,17.94,18.69,20.05,21.97,23.84],-7.6,bottom,levels)
  balcony(f,4.47,14.53,-7.6,1.58,levels.slice(0,6),5)
  balcony(f,4.52,23.77,-7.6,0.68,[top+0.06],10)
  const side = [-59.9,-56,-52,-48,-44,-40,-36,-32,-28,-24,-20,-16,-12,-10,-7.6]
  curtain(w,side,-3.9,bottom,levels)
  // West projecting bay near the stacked balconies, lower than the core.
  const shoulder = [22.86,26.04,29.2,32.42,36.38]
  curtain(w,[-19.7,-16.9,-14.2,-11.4,-9.06],-1.35,bottom,shoulder)
  w.box(-19.7,36.27,-3.93,-9.06,36.38,-1.43,frame)
  for (const d of [9.06,19.7]) {
    const x=1.35+0.08424*d
    curtain(f,[x,x+1.14,x+2.55],-d,bottom,shoulder)
  }
  balcony(w,-42,-27.5,-3.9,1.64,levels.slice(0,5),7)
  balcony(w,-59.8,-51,-3.9,1.37,levels.slice(0,4),4)
  mass(f,[[8.92,59.88],[26.84,59.88],[26.7,67.01],[12.32,65.86],[9.11,63.65]],bottom,42.085)
  f.box(17.01,top-0.06,-39.19,24,52.395,-29.36,shade)
  f.box(17.18,top-0.06,-48.35,22.71,50.72,-39.18,shade)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const w = westFrame(f)
  podium(f,w,spec.fit)
  tower(f,w,spec.fit)
}
