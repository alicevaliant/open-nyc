import earcut from 'earcut'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'
import { curtainGrid } from '../../kit/curtain.js'

const frame = 0xdce4e0, enamel = 0xf0eee4, shade = 0x768c92, trim = 0x45606c
const glass = [0x668389, 0x90aaaa, 0x4c6875, 0x708e98, 0x425864, 0x90a4aa, 0x8faca9]
const sky = [0x95b6b4, 0x779b9e, 0x88afaf, 0x6c8e95, 0x94b2b0]
const blue = [0x557782, 0x3c5561, 0x68888c, 0x47616b, 0x739597]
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

// Keep adjacent lights in the same value range; the west elevation
// catches much more sky than the shaded glass behind the balcony fronts.
function pane(col, row, west) {
  const tones = west ? sky : blue
  return tones[(Math.floor(col / 3) + row * 2) % tones.length]
}

function floorRail(f, l, r, h, z) {
  f.box(l, h - 0.22, z - 0.032, r, h + 0.062, z + 0.117, frame)
  f.box(l, h - 0.26, z, r, h - 0.22, z + 0.088, shade)
}

function curtain(f, bays, z, bottom, levels, west = false) {
  const l = bays[0], r = bays.at(-1)
  curtainGrid(f, {
    bays, levels, bottom, z,
    glass(col, row) {
      const i = col + 1
      if (bottom === base && !row) return glass[(i * 3 + Math.floor(i / 3)) % glass.length]
      return pane(col, row, west)
    },
    rail(h) { floorRail(f, l, r, h, z) },
    mullion: {
      half: i => i % 3 === 0 || i === bays.length - 1 ? 0.06 : 0.029,
      back: -0.022, front: 0.077, color: frame,
    },
  })
}

function balcony({face,box}, l, r, z, depth, levels, panes, screen = false) {
  const d=z+depth
  for (const y of levels) {
    box(l,y-0.19,z+0.035,r,y+0.015,d,enamel)
    box(l,y+1.03,d-0.061,r,y+1.09,d,screen ? frame : trim)
    if (!screen) panel({face},l,y+0.095,r,y+0.39,d,0x8eafae)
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

// The west balcony runs break the window wall. Keep the floor courses
// continuous, but return the glass behind each shaded opening.
function westPodium(w, levels) {
  // Depth from the parkway, first and last floor indices, projecting rails.
  const cuts = [
    [3.5, 9.35, 2, 4, [3, 4]],
    [19.7, 25.6, 5, 5, []],
    [49, 56, 1, 5, [1, 2, 3, 4]],
  ]
  const seams = [0, 1.75, 3.5, 5.45, 7.4, 9.35, 12, 14.6, 17.2, 19.7, 21.7,
    23.6, 25.6, 28, 30, 33, 36, 39, 42, 45, 47, 49, 51.3, 53.6, 56, 59, 61.5, 63.903]
  const bays = [-63.903,-60,-57,-54,-51,-48,-45,-42,-39,-36,-33,-30,-27,-24,-21,-18,-15,-12,-9,-6,-4,-2,0]
  curtain(w,bays,0,base,[levels[0]])
  for (const d of [6,12,21,30,39,48,57]) {
    w.box(-d-0.11,base,0.02,-d+0.11,levels[0],0.198,enamel)
  }
  for (const h of levels.slice(1)) floorRail(w, -63.903, 0, h, 0)
  for (const [col, d] of seams.entries()) {
    const cut = cuts.find(([a, b]) => d >= a && d < b)
    const post = [3.5, 9.35, 12, 19.7, 25.6, 30, 39, 49, 56].includes(d)
    const half = post ? 0.1 : 0.04
    function upright(y, h) {
      w.box(-d-half, y, -0.022, -d+half, h, post ? 0.198 : 0.077, post ? enamel : frame)
    }
    if (cut && d > cut[0]) {
      upright(levels[0], levels[cut[2]])
      if (cut[3] < 5) upright(levels[cut[3]+1], levels.at(-1))
    } else upright(levels[0], levels.at(-1))
    if (col === seams.length - 1) break
    for (const [row, h] of levels.entries()) {
      if (!row) continue
      const y = levels[row-1]
      if (cut && row > cut[2] && row <= cut[3]+1) continue
      panel(w, -seams[col+1], y, -d, h, 0, pane(col, row, true), 9.375)
    }
  }
  for (const [a, b, first, last, projecting] of cuts) {
    const l = -b + 0.1, r = -a - 0.1
    for (let i = first; i <= last; i++) {
      const y = levels[i], h = levels[i+1] - 0.26
      rectReveal(w, l, y+0.062, r, h, { to: -1.45, color: shade, light: [0.95, 0.75, 0.6, 0.8] })
      panel(w, l, y+0.062, r, h, -1.45, 0x304854, 9.375)
      for (const t of [1/3, 2/3]) {
        const x = l + (r-l)*t
        panel(w, x-0.05, y+0.062, x+0.05, h, -1.39, shade)
      }
      if (projecting.includes(i)) balcony(w, l, r, 0, 0.75, [y], 3)
      else {
        panel(w, l, y+0.062, r, y+1.04, 0, 0x739594, 9.375)
        w.box(l, y+1.04, -0.06, r, y+1.11, 0.02, trim)
      }
    }
  }
  w.box(-43,3.13,0.015,-13.3,3.32,1.49,frame)
}

function podium(f, w, { baseLevels: levels }) {
  const h=levels.at(-1)
  mass(f, [[0,0],[30.327,0],[30.3,1.81],[34.38,1.418],[35.933,18.642],
    [23.708,18.912],[26.349,54.258],[33.596,53.914],[26.984,72.373],[5.383,63.903]], base,h,[0,9])
  curtain(f,[0,1.28,2.14,3.94,5.31,6.09,7.14,8.74,11,12.22,13.68,15.67,17.58,
    19.38,21.09,22.74,24.12,25.8,27.03,28.89,30.327],0,base,levels)
  // Short dark crosspieces only in the two narrow lights near the corner.
  for (const [l, r] of [[1.41,2.14],[5.31,6.09]]) {
    sashFrame(f, l, levels[1], r, h, {
      rails: [0.095, 0, 0.068, 0x2f4851], at: [7.62,10.58,13.44,16.38,19.42],
    })
  }
  f.box(1.1,base,0.02,1.41,22.07,0.29,enamel)
  balcony(f,12.31,22.76,0,1.34,levels.slice(1,6),5)
  // Terrace screen above the white coping, just behind the outer post.
  balcony(f,0.09,22.91,-0.51,0.83,[h+0.062],13,true)
  for (const [l,r] of [[2.1,8.76],[15.4,22.65]]) {
    f.box(l,2.95,0.005,r,3.13,0.59,enamel)
    for (let x=l; x<r; x+=1.16) f.box(x-0.045,base,0,x+0.045,2.96,0.153,trim)
  }
  westPodium(w, levels)
}

function tower(f,w,{ upperLevels: levels, baseLevels }) {
  const bottom=baseLevels.at(-1), top=levels.at(-1)
  // The masonry neighbour is not part of the east end. Follow the deep
  // notch in the mapped courtyard rather than bridging the whole podium.
  mass(f, [[4.54,7.6],[23.84,7.6],[23.708,18.912],[26.349,54.258],
    [27,59.9],[8.95,59.9]], bottom,top,[0,5])
  curtain(f,[4.54,6.8,8.79,10.86,12.78,14.51,16.35,17.94,18.69,20.05,21.97,23.84],-7.6,bottom,levels)
  sashFrame(f, 17.94, levels[0], 18.69, levels[4], {
    rails: [0.095, -7.6, -7.532, 0x2f4851], at: [23.65,27.02,30.57,34.11],
  })
  balcony(f,4.47,14.53,-7.6,1.58,levels.slice(0,6),5)
  balcony(f,4.52,23.77,-7.6,0.68,[top+0.06],10,true)
  const side = [-59.9,-56,-52,-48,-44,-40,-36,-32,-28,-24,-20,-16,-12,-10,-7.6]
  curtain(w,side,-3.9,bottom,levels,true)
  // West projecting bay near the stacked balconies, lower than the core.
  const shoulder = [22.86,26.04,29.2,32.42,36.38]
  curtain(w,[-19.7,-16.9,-14.2,-11.4,-9.06],-1.35,bottom,shoulder,true)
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
