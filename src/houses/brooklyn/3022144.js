import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { lettering } from '../../lettering.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

// Prospect Branch, Sixth Avenue. The first edge is the open portico.
const grade = -0.68
const stone = 0xd1c6af, limestone = 0xeee3d0, joint = 0x948674, shade = 0x685e56
const frame = 0x332d2e, iron = 0x363337, brick = 0x9c5244, roof = 0x7a7778

function bay(f, x) {
  const { box, face } = f
  const l = x - 1.1, r = x + 1.1, y = 2.63, h = 6.18
  rectReveal(f, l, y, r, h, { to: -0.31, color: 0x672e26 })
  // A dark, uninterrupted lower light under six small panes. The two
  // vertical muntins line up with those in the three-light transom.
  panel(f, x - 0.45, y, x + 0.45, 4, -0.22, 0x303843, 9.375)
  const thirds = { columns: 3, z: -0.198, half: 0.019 }
  dividedLight(f, x - 0.45, 4, x + 0.45, 5.24, -0.26, 0x655f5c, {
    trim: frame, edges: false, bars: [thirds, { rows: 2, z: -0.21, half: 0.019 }],
  })
  dividedLight(f, x - 0.45, 5.24, x + 0.45, h, -0.26, 0x46505c, {
    trim: frame, edges: false, bars: [thirds],
  })
  for (const side of [-1, 1]) {
    const u = x + side * 0.775
    dividedLight(f, u - 0.325, y, u + 0.325, h, -0.26, 0x39434c, {
      trim: frame, edges: false, bars: [{ columns: 2, z: -0.21, half: 0.018 }],
    })
    for (const v of [4, 4.62]) panel(f, u - 0.2, v - 0.02, u + 0.2, v + 0.02, -0.2, frame)
  }
  sashFrame(f, l, y, r, h, {
    stiles: [0.105, -0.29, -0.12, frame],
    rails: [0.12, -0.28, -0.1, frame], at: [y, 5.22, 6.06],
  })
  sashFrame(f, x - 0.65, y, x + 0.65, h, {
    stiles: [0.22, -0.29, -0.115, frame],
    rails: [0.075, -0.28, -0.14, frame], at: [3.96],
  })
  box(l - 0.15, y - 0.16, -0.32, r + 0.15, y, 0.14, stone)

  // Splayed stone shoulders flank the pendant, interrupting the brick fan.
  for (const side of [-1, 1]) {
    for (let i = 2; i <= 8; i++) {
      const b = x + side * i * 0.136, t = x + side * i * 0.161
      face([[b-0.064,h,0.018],[b+0.064,h,0.018],[t+0.075,h+0.51,0.018],[t-0.075,h+0.51,0.018]],0xac594b)
    }
    const foot = x + side * 0.27, head = x + side * 0.35
    face([[x,h,0.08],[foot,h,0.08],[head,6.94,0.08],[x,6.94,0.08]], stone)
    face([[foot,h,0],[foot,h,0.08],[head,6.94,0.08],[head,6.94,0]], joint)
    face([[x,6.94,0],[head,6.94,0],[head,6.94,0.08],[x,6.94,0.08]], limestone)
    face([[x,h,0],[foot,h,0],[foot,h,0.08],[x,h,0.08]], shade)
  }
  box(x - 0.16, 6.12, -0.07, x + 0.16, 7.26, 0.16, stone)
  box(x - 0.095, 6.27, 0.15, x + 0.095, 7.19, 0.23, joint)
  box(x - 0.063, 6.4, 0.21, x + 0.063, 7.08, 0.26, limestone)
  box(x - 0.15, 6.21, 0.14, x + 0.15, 6.31, 0.27, limestone)
  // Pale tablet between the belt and the underside of the wing cornice.
  box(x - 0.89, 7.26, -0.03, x + 0.89, 7.92, 0.105, 0xbdb6a9)
  sashFrame(f, x - 0.89, 7.26, x + 0.89, 7.92, { stiles: [0.12, 0.08, 0.15, stone] })
  box(x - 0.98, 7.89, 0.1, x + 0.98, 7.98, 0.23, stone)
}

function wall(m, a, b, height, windows, cornice) {
  const f = rowFrame(m, a, b, grade)
  const { length: w, box } = f
  const kind = wallPlan(w, height, 1, w, 3, 1906, 'blank').code
  const vertex = (x, y) => {
    const coord = i => (a[i] + (b[i] - a[i]) * x / w) * TILE / 4096
    return m.vertex(coord(0), y + grade, coord(1), brick, 3, kind, x / 2.39)
  }
  const panel = (l, y, r, t) => m.quad(vertex(l,y), vertex(r,y), vertex(r,t), vertex(l,t))
  if (windows) {
    // The photograph cuts through the inner left bay. Continue its module
    // symmetrically across the two equal wings, not the unseen rear walls.
    panel(0, -0.5, w, 2.63)
    let l = 0
    for (let i = 0; i < 4; i++) {
      const x = 2.28 + i * (w - 4.56) / 3
      panel(l, 2.63, x - 1.1, 6.18)
      bay(f, x)
      l = x + 1.1
    }
    panel(l, 2.63, w, 6.18)
    panel(0, 6.18, w, height)
  } else panel(0, -0.5, w, height)
  box(0, -0.52, -0.1, w, 1.32, 0.089, joint)
  box(0, 1.31, -0.1, w, 1.51, 0.18, stone)
  if (cornice) {
    trimBands(f, 0, w, [
      [7.05, 7.27, 0, 0, 0.13, stone],
      [7.87, 8.06, 0, 0, 0.18, joint],
      [8.04, 8.17, 0, 0, 0.22, stone],
      [8.15, 8.36, 0, 0, 0.2, shade],
      [8.34, 8.5, 0, 0, 0.27, stone],
    ])
    box(0, 8.49, 0, w, 8.61, 0.35, shade)
    box(0, 8.6, -0.14, w, height + 0.01, 0.086, stone)
  }
}

function column(f, x) {
  const p = (i, h, radius) => [x + radius * Math.cos(i * Math.PI / 8), h, -0.21 + radius * Math.sin(i * Math.PI / 8)]
  const section = [[1.59,0.464],[1.73,0.464],[1.8,0.412],[1.87,0.45],[1.99,0.386],
    [3.64,0.375],[7.06,0.327],[7.13,0.365],[7.18,0.337],[7.23,0.404],[7.34,0.436],[7.39,0.48]]
  for (let i = 0; i < 16; i++) {
    for (let j = 1; j < section.length; j++) {
      const a = section[j-1], b = section[j]
      f.face([p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b)], j <= 5 ? 0xbdb3a4 : limestone, 0, 0.9 + 0.16 * Math.sin((i-2)*Math.PI/8))
    }
  }
  for (const [y, h, r, c] of [[1.26,1.6,0.48,stone],[7.39,7.46,0.474,joint],[7.46,7.56,0.516,limestone]]) {
    f.box(x-r,y,-0.21-r,x+r,h,r-0.21,c)
  }
}

// Simplify the carved bands to shallow folded ridges and a diagonal tie.
// Keep the four fluted divisions on the same axes as the two column pairs.
function entablature(f, axes) {
  const { box, face, length: w } = f
  trimBands(f, 0, w, [
    [7.53, 7.88, 0.07, -1.53, 0.18, stone],
    [7.85, 7.93, 0.09, -1.5, 0.27, limestone],
    [7.9, 8.57, 0, -1.53, 0.096, joint],
    [7.91, 8.05, 0, 0.07, 0.173, stone],
    [8.45, 8.55, 0.03, 0.08, 0.19, stone],
    [8.52, 8.72, 0.12, -1.46, 0.28, stone],
  ])
  for (const u of axes) {
    box(u - 0.194, 7.89, 0, u + 0.194, 8.54, 0.22, stone)
    for (const i of [-1, 0, 1]) {
      panel(f, u + i * 0.1 - 0.023, 7.94, u + i * 0.1 + 0.023, 8.5, 0.227, 0xafa48f)
    }
    trimBands(f, u, u, [
      [7.77, 7.86, 0.2, 0.16, 0.257, limestone],
      [7.68, 7.78, 0.17, 0.16, 0.216, joint],
    ])
  }
  for (let i = 1; i < axes.length; i++) {
    const l = axes[i - 1] + 0.18, r = axes[i] - 0.18, mid = (l + r) / 2
    for (const y of [8.07, 8.24]) {
      face([[l,y,0.096],[r,y,0.096],[r,y+0.09,0.154],[l,y+0.09,0.154]], joint)
      face([[l,y+0.09,0.154],[r,y+0.09,0.154],[r,y+0.17,0.096],[l,y+0.17,0.096]], stone)
    }
    const tie = (u, z) => [[mid + u - 0.11, 8.05, z], [mid + u + 0.11, 8.45, z]]
    const [a, b] = tie(0, 0.18)
    for (const side of [-1, 1]) {
      const [c, d] = tie(side * 0.12, 0.096)
      face([a, b, d, c], side === 1 ? stone : limestone)
    }
  }
  bars(f, { x: 0, count: 8, span: w, divisions: 7 }, [
    [0.18, 8.72, 8.82, 0, 0.41, stone],
    [0.21, 8.8, 9.04, 0, 0.49, joint],
  ])
}

function porch(f) {
  const { box, length: w } = f, x = w / 2
  box(0, -0.54, -1.6, w, 1.33, 0.38, stone)
  for (let i=0; i<8; i++) box(x-1.88, -0.23, 0.36, x+1.88, 1.33*(8-i)/8, 0.62+i*0.286, joint)
  const axes = [0.45, 1.51, w - 1.51, w - 0.45]
  for (const axis of axes) column(f, axis)
  // Door plane behind the colonnade, with two stepped frames and high transom.
  box(-0.69,-0.5,-2.14,w+0.65,9.15,-1.42,stone)
  for (const [r,z,c] of [[1.64,-1.37,joint],[1.55,-1.3,limestone],[1.4,-1.24,joint],[1.31,-1.19,stone]]) {
    for (const s of [-1,1]) box(x+s*r-0.052,1.31,-1.46,x+s*r+0.052,4.73+r,z,c)
    box(x-r,4.66+r,-1.46,x+r,4.77+r,z,c)
  }
  box(x-1.14,1.32,-1.43,x+1.14,5.12,-1.37,frame)
  for (const s of [-1,1]) {
    const u = x + s * 0.54
    box(u-0.427,1.79,-1.38,u+0.427,3.65,-1.34,0x43515c,9.375)
    box(u-0.43,3.88,-1.38,u+0.43,4.76,-1.34,0x37363b,9.375)
    box(u-0.46*s-0.033,2.13,-1.34,u-0.46*s+0.033,2.67,-1.24,0xc09a59)
  }
  box(x-1.18,4.78,-1.4,x+1.18,5.14,-1.15,iron)
  box(x-1.12,5.29,-1.44,x+1.12,5.79,-1.31,joint)
  lettering(f, '431', x, 4.15, -1.319, 0.51, 0.228, 0xd7b986, 0.85, 0)
  lettering(f, 'PROSPECT BRANCH', x, 5.425, -1.291, 1.92, 0.16, limestone, 0.66, 0)
  box(x-0.163,5.94,-1.42,x+0.163,7.29,-1.11,limestone)
  box(x-0.094,6.03,-1.13,x+0.094,7.23,-1.06,joint)
  entablature(f, axes)
  box(-0.23,8.98,-1.45,w+0.23,9.13,0.52,joint)
  box(-0.3,9.12,-1.45,w+0.3,9.28,0.61,limestone)
  box(0,9.28,-1.48,w,10.37,0.045,stone)
  box(0.44,9.53,0.028,w-0.44,10.29,0.067,limestone)
  lettering(f, 'BROOKLYN PUBLIC LIBRARY', x, 9.8, 0.09, 5.37, 0.32, joint, 0.77, 0)
}

function roofs({ face, box }) {
  // The long, shallow ridge behind the entrance continues across both wings.
  const left = [[-17.76,9.8,-5.54],[-17.73,11.34,-9.48],[-17.7,9.55,-14.08]]
  const right = [[24.55,9.77,-5.01],[24.58,11.34,-9.06],[24.61,9.59,-13.55]]
  function skirt(p, q, y) {
    face([p,q,[q[0],y,q[2]],[p[0],y,p[2]]], joint)
  }
  for (let i=1; i<=2; i++) {
    face([left[i-1],left[i],right[i],right[i-1]],roof,5)
    for (const e of [left, right]) skirt(e[i-1],e[i],9.41)
  }
  skirt(left[0],right[0],9.41)
  skirt(left[2],right[2],9.41)
  box(-0.69,9.13,-6.9,7.61,10.19,-1.41,roof,5)
  // The roof over the rear arm falls both away from its axis and away from the street.
  function arm(l, r, near, far, h, fall, pitch, base) {
    for (const x of [l,r]) {
      const b = h-pitch*Math.abs(x-3.71)
      const p = [x,b,-near], q = [3.71,h,-near]
      const u = [x,b-fall,-far], v = [3.71,h-fall,-far]
      face([p,q,v,u],roof,5)
      skirt(p,u,base)
      skirt(p,q,base)
      skirt(u,v,base)
    }
  }
  arm(-6.52,13.82,13.46,21.13,11.13,1.46,0.12,8.38)
  arm(-0.84,8.38,20.96,27.1,10.28,1.14,0.187,8.33)
}

export function draw(m, { ring }) {
  for (let i=2; i<=18; i++) {
    const front = i<=6 || i>=14
    wall(m,ring[i],ring[i+1],front ? 9.47 : 8.41,i===4 || i===16,front)
  }
  const f = rowFrame(m,ring[0],ring[1],grade)
  roofs(f)
  porch(f)
}
