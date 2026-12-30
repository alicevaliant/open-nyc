import { rowFrame } from '../../row-frame.js'

const stone = 0xbcaca0, light = 0xe1d5bf, shadow = 0x8c7d6d, brick = 0xbfa080
const bronze = 0x3c3934, pane = 0x526570, trim = 0x917e67

// x runs from the back corner along the first Pearl St edge, d inward.
// Interpolate through all four corner vertices before joining Beaver St.
function corner(f, plan) {
  const { face } = f
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const lengths = [0]
  for (let i = 2; i <= 5; i++) lengths.push(lengths.at(-1) + distance(plan[i], plan[i+1]))
  const tangents = [2, 3, 4, 5].map(i => {
    const a = plan[i-1], b = plan[i+1], span = distance(a, b)
    return b.map((v, j) => (v-a[j])/span)
  })
  const nose = lengths[3], end = lengths[4]
  function position(s) {
    const i = s < lengths[1] ? 0 : s < lengths[2] ? 1 : s < nose ? 2 : 3
    const len = lengths[i+1] - lengths[i], t = (s - lengths[i])/len
    return plan[i+2].map((a, j) => {
      const b = plan[i+3][j]
      if (i === 3) return a + (b-a)*t
      return a + (b-a)*t*t*(3-2*t) + len*t*(1-t)*((1-t)*tangents[i][j] - t*tangents[i+1][j])
    })
  }
  function p(s, y, z) {
    const [x, d] = position(s), a = position(s-0.01), b = position(s+0.01)
    const k = z / distance(a, b)
    return [x + k*(b[1]-a[1]), y, -d + k*(b[0]-a[0])]
  }
  const cuts = lengths.slice(0, 3).flatMap((l, i) => [l, (l+lengths[i+1])/2]).concat(nose, end)
  function strip(l, r, y, h, z, c, kind = 0) {
    const lines = [l, ...cuts.filter(t => t>l && t<r), r]
    for (let n=1; n<lines.length; n++) {
      const a=lines[n-1], b=lines[n]
      face([p(a, y, z), p(b, y, z), p(b, h, z), p(a, h, z)], c, kind)
    }
  }
  function band(l, r, y, h, z, c, back = -0.05) {
    strip(l, r, y, h, z, c)
    const lines = [l, ...cuts.filter(t => t>l && t<r), r]
    for (let n=1; n<lines.length; n++) {
      const a=lines[n-1], b=lines[n]
      for (const H of [y, h]) face([p(a, H, back), p(b, H, back), p(b, H, z), p(a, H, z)], c, 0, H===y ? 0.58 : 1.08)
    }
    for (const s of [l, r]) face([p(s, y, back), p(s, h, back), p(s, h, z), p(s, y, z)], c, 0, 0.81)
  }
  return {strip, band, cuts, p, nose, end}
}

// Punched openings: attach the stone returns to the glass plane, keeping
// the two sides of each pair distinct even around the curved corner.
function row(f, wall, centers, y, h, width, color, head = h, start = 0, end = wall.end) {
  const { p, strip } = wall
  let prev = start
  for (const x of centers) {
    const l=x-width/2, r=x+width/2
    strip(prev, l, y, head, 0, color)
    if (head>h) strip(l, r, h, head, 0, color)
    for (const s of [l, r]) f.face([p(s, y, 0), p(s, h, 0), p(s, h, -0.25), p(s, y, -0.25)], shadow)
    for (const Y of [y, h]) f.face([p(l, Y, 0), p(r, Y, 0), p(r, Y, -0.25), p(l, Y, -0.25)], stone, 0, Y===h ? 0.6 : 1)
    strip(l, r, y, h, -0.25, pane, 9.375)
    const rail = y + (h-y)*0.48
    strip(l, r, rail, rail+0.095, -0.16, bronze)
    for (const s of [l, r-0.068]) strip(s, s+0.068, y, h, -0.18, bronze)
    prev=r
  }
  strip(prev, end, y, head, 0, color)
}

function upper(f, w, { floors, bays }) {
  const { strip, band, end, nose } = w
  const paired = bays.flatMap(x=>[nose+x-1.07, nose+x+1.07])
  const axes = [3.89, 5.61, 9.03, ...paired]
  let prev = 11.43
  for (const [i, [y, h]] of floors.entries()) {
    const color = i === 0 || i >= 10 ? stone : brick
    strip(0, end, prev, y, 0, color)
    row(f, w, axes, y, h, i === 0 ? 1.27 : 1.24, color)
    band(0, end, y-0.22, y-0.07, 0.095, light)
    prev=h
  }
  strip(0, end, prev, 61.8, 0, stone)
  for (const [y, h, z, c] of [[15.04, 15.23, 0.21, shadow], [15.23, 15.5, 0.38, light],
    [48.36, 48.68, 0.35, light], [48.68, 48.86, 0.38, trim], [56.41, 56.62, 0.3, light],
    [59.88, 60.27, 0.24, shadow], [60.27, 60.68, 0.74, light], [60.68, 61.48, 0.17, stone], [61.48, 61.84, 0.45, light]]) {
    band(0, end, y, h, z, c)
  }
  for (let x=0.11; x<end-0.18; x+=0.38) {
    strip(x, x+0.14, 14.84, 15.04, 0.1, trim)
    strip(x, x+0.14, 59.89, 60.24, 0.29, light)
  }
  // Paneled piers rising through two floors to the narrower attic band.
  const piers=[2.24, 6.84, 10.38, ...bays.slice(1).map(x=>nose+x-2.76)]
  for (const x of piers) {
    band(x-0.47, x+0.47, 48.87, 59.82, 0.21, light)
    strip(x-0.34, x+0.34, 49.05, 56.3, 0.25, trim)
    for (let y=49.16; y<56; y+=0.67) strip(x-0.27, x+0.27, y, y+0.35, 0.31, stone)
    for (const y of [49.02, 56.23, 59.58]) band(x-0.61, x+0.61, y, y+0.23, 0.38, light)
  }
}

function base(f, w, { bays }) {
  const { strip, band, nose, end, p } = w
  const mid = 5.27
  strip(0, end, -0.52, 0.77, 0, shadow)
  band(0, end, 0.71, 0.99, 0.14, light)
  const tall = [8.75, ...bays.map(x=>x+nose)]
  strip(0, 2.14, 0.77, 11.43, 0, stone)
  row(f, w, tall.slice(0, 1), 0.77, 9.89, 1.84, stone, 11.43, 7.58, nose)
  row(f, w, tall.slice(1), 0.77, 9.89, 2.38, stone, 11.43, nose, end)
  for (const [i, x] of tall.entries()) {
    const r = i<1 ? 0.89 : 1.19
    band(x-r, x+r, 6.08, 6.43, 0.08, bronze, -0.24)
    strip(x-0.08, x+0.08, 1, 9.89, -0.07, bronze)
    for (const h of [6.5, 6.74]) band(x-r, x+r, h, h+0.14, 0.21, trim, -0.24)
  }
  for (const x of [nose+0.55, ...bays.slice(1).map(s=>nose+s-2.76)]) {
    band(x-0.46, x+0.46, 1, 10.71, 0.22, stone)
    band(x-0.66, x+0.66, 0.76, 1.28, 0.29, shadow)
    for (const [y, r] of [[9.65, 0.59], [10.16, 0.73], [10.44, 0.98]]) band(x-r, x+r, y, y+0.25, 0.39, light)
  }
  band(0, end, 10.86, 11.14, 0.26, shadow)
  band(0, end, 11.14, 11.44, 0.39, light)
  // Wider divided transom above the portal; no lettering or trade emblems.
  strip(2.14, 7.58, 0.77, 7.19, 0, stone)
  row(f, w, [mid], 7.19, 10.08, 3.1, stone, 11.43, 2.14, 7.58)
  for (const x of [mid-0.61, mid+0.61]) strip(x-0.06, x+0.06, 7.2, 10.09, -0.04, bronze)
  band(mid-2.38, mid+2.38, 6.84, 7.08, 0.54, light)
  band(mid-2.16, mid+2.16, 6.11, 6.84, 0.22, stone)
  strip(mid-1.48, mid+1.48, 6.23, 6.72, 0.25, shadow)
  strip(mid-1.2, mid+1.2, 0.04, 5.89, 0.16, bronze)
  for (const y of [3.14, 4.5]) strip(mid-0.98, mid+0.98, y, y+1.05, 0.19, pane, 9.375)
  for (const side of [-1, 1]) {
    const cx=mid+side*0.53
    strip(cx-0.46, cx+0.46, 0.53, 2.86, 0.22, 0x283337, 9.375)
    strip(cx-0.31, cx+0.31, 1.46, 1.54, 0.3, trim)
    const x=mid+side*1.73
    band(x-0.41, x+0.41, 0.24, 5.87, 0.47, stone)
    band(x-0.16, x+0.16, 1.08, 5.6, 0.51, light)
    for (const y of [0.88, 5.62, 5.93]) band(x-0.5, x+0.5, y, y+0.17, 0.58, light)
    const at = mid+side*2.29
    const mark = (j, r, z) => p(at+r*Math.cos(j*Math.PI/8), 10.23+1.24*r*Math.sin(j*Math.PI/8), z)
    for (let i=0;i<16;i++) {
      f.face([p(at, 10.23, 0.57), mark(i, 0.38, 0.34), mark(i+1, 0.38, 0.34)], stone)
      f.face([mark(i, 0.38, 0.34), mark(i+1, 0.38, 0.34), mark(i+1, 0.61, 0.29), mark(i, 0.61, 0.29)], light)
    }
    for (let i=-1;i<=1;i++) {
      const s = at+i*0.29
      f.face([p(s-0.16, 9.57, 0.28), p(s+0.16, 9.57, 0.28), p(s, 8.94+Math.abs(i)*0.22, 0.46)], trim)
    }
  }
  band(mid-1.57, mid+1.57, 5.79, 5.98, 0.47, light)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[5], ring[6], -0.68)
  const [x, z] = ring[5], dx = ring[6][0]-x, dz = ring[6][1]-z
  const k = f.length / (dx*dx+dz*dz)
  const plan = [...ring.slice(5), ...ring.slice(0, 5)].map(([a, b]) => [
    ((a-x)*dx+(b-z)*dz)*k, ((a-x)*dz-(b-z)*dx)*k,
  ])
  const w = corner(f, plan)
  const peak = 61.8
  // The two unseen walls retain the footprint, with the strong belts returned.
  for (const i of [0, 1, 6]) {
    const q = (j, y) => [plan[j%7][0], y, -plan[j%7][1]]
    for (const [y, h, c] of [[-0.52, 15.27, stone], [15.27, 15.49, light], [15.49, 48.5, brick],
      [48.5, 48.73, light], [48.73, 60.27, stone], [60.27, peak, light]]) {
      f.face([q(i, y), q(i+1, y), q(i+1, h), q(i, h)], c)
    }
  }
  // Back the curved reveals where the window chords meet the wall courses.
  w.strip(0, w.end, -0.52, peak, -0.41, shadow)
  const roof = [0, 1].map(i=>[plan[i][0], peak, -plan[i][1]])
  roof.push(...w.cuts.map(s=>w.p(s, peak, 0)))
  for (let i=1;i<roof.length-1;i++) f.face([roof[0], roof[i], roof[i+1]], 0x726960, 5)
  f.box(5, 61.77, -17.3, 12.4, 65.47, -4.91, shadow)
  f.box(12.4, 61.77, -12.4, 21.9, 65.47, -6.09, shadow)
  f.box(21.9, 61.77, -9.8, 26.4, 65.47, -6.15, shadow)
  f.box(5.04, 65.46, -16.6, 9.66, 69.38, -6.77, trim)
  base(f, w, fit)
  upper(f, w, fit)
}
