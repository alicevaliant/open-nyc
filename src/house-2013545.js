import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { roofCap } from './kit/roofs.js'
import { panel } from './kit/panel.js'

const mortar = 0x937767, brick = 0x874d3e, slate = 0x655e59, stone = 0xc3b9ad
const edge = 0x827166, dark = 0x393338, paint = 0xe1dcd5

// Ridge of the narrow northern section, then the broad, hipped south roof.
function shell(f, ring) {
  const [a, b] = ring, u = TILE / 4096
  const dx = (b[0] - a[0]) * u / f.length, dz = (b[1] - a[1]) * u / f.length
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * u,
    ((z - a[1]) * dx - (x - a[0]) * dz) * u,
  ])
  const c = f.length / 2
  const heights = [3.08, 3.08, 3.04, 3.71, 2.67, 2.8, 2.7, 2.7, 2.8, 2.65, 3.7, 3.04]
  const pt = i => [plan[i][0], heights[i], plan[i][1]]
  for (let i = 0; i < plan.length; i++) {
    const l = pt(i), r = pt((i + 1) % plan.length)
    f.face([[l[0], -.5, l[2]], [r[0], -.5, r[2]], r, l], i ? brick : mortar, 0, i === 1 || i === 11 ? .72 : 1)
  }
  const front = [c, 3.66, 0], ridge = [c, 3.66, -21.6]
  f.face([pt(0), pt(1), front], mortar)
  const gable = x => 3.66 - .089 * Math.abs(x - c)
  const left = [3, 3.96, -34.5], right = [9, 3.96, -34.5]
  const L = [3, 3.96, -26], R = [9, 3.96, -26]
  for (const [i, j, k, n, hip, end] of [[0,11,10,9,L,left], [1,2,3,4,R,right]]) {
    const out = [c + Math.sign(i - .5) * 6, gable(c + 6), -21.6]
    const A = pt(i), B = pt(j), C = pt(k), D = pt(n)
    f.face([A, B, C, out], slate, 5)
    f.face([A, out, ridge, front], slate, 5)
    f.face([C, D, out], slate, 5)
    f.face([out, D, hip], slate, 5)
    f.face([out, hip, ridge], slate, 5)
    const side = pt(n === 9 ? 8 : 5)
    f.face([D, side, end], slate, 5)
    f.face([D, end, hip], slate, 5)
    f.face([side, pt(n === 9 ? 7 : 6), end], slate, 5)
  }
  f.face([L, R, ridge], slate, 5)
  f.face([L, left, right, R], slate, 5)
  roofCap(f, [plan[7], plan[6], [9,-34.5], [3,-34.5]], (_, z) => 3.96 + .109 * (z + 34.5), slate)
}

function masonry(f, c) {
  const fired = [brick, 0x794839, 0x945543, 0x693e36, 0x9a6251, 0x815043, 0x75433a]
  for (let row = 0; row < 46; row++) {
    const y = .08 * row
    for (let j = 0; j < 56; j++) {
      const x = (j - (row % 2) / 2) * .216
      const l = Math.max(0, x), r = Math.min(2*c, x + .207)
      const top = 3.66 - .098 * Math.abs(x + .1 - c)
      if (r - l < .02 || y + .07 > top) continue
      const tint = fired[(row * 13 + j * 17 + j * row * 3 + Math.floor(j * j / 3)) % fired.length]
      panel(f, l, y, r, y + .071, .012, tint)
    }
  }
  for (const sign of [-1, 1]) {
    const p = (x, h, z) => [c + sign*x, 3.66 - .098*x + h, z]
    f.face([p(0,-.02,.08), p(c,-.02,.08), p(c,.074,.08), p(0,.074,.08)], edge)
    f.face([p(0,.074,.08), p(c,.074,.08), p(c,.074,-.25), p(0,.074,-.25)], stone)
    if (sign === -1) {
      f.face([p(.48,.07,.04),p(c,.07,.04),p(c,.36,.04),p(.48,.36,.04)], 0xb1bcca)
      for (const x of [.48,1.97,3.46,4.95]) f.face([p(x,0,.06),p(x+.038,0,.06),p(x+.038,.36,.06),p(x,.36,.06)], 0x818b94)
    }
  }
  const { box } = f
  box(c-.45, 3.56, -.37, c+.45, 3.77, .13, stone)
  box(c-.101, 3.76, -.22, c+.101, 4.97, .018, stone)
  for (const x of [c-.39, c+.101]) box(x, 4.43, -.22, x+.289, 4.62, .018, stone)
  // Paired surface conduits and the slim fixing descending from the cross.
  box(c-.16, 3.13, .13, c-.126, 3.78, .17, 0x767378)
  for (const [height, length, color] of [[2.56,c+.42,stone],[2.4,c,0xbb8c38]]) {
    box(0, height, .045, length, height+.045, .108, color)
    for (let x = .24; x < length; x += 1.42) box(x,height-.016,0,x+.049,height+.061,.12,dark)
  }
}

function canopy({ face, box }, c) {
  const z = -2.8
  for (const x of [c-1.04,c+1.04]) for (const d of [z-.92,z+.92]) {
    box(x-.094, 3.49, d-.094, x+.094, 4.95, d+.094, paint)
    box(x-.13, 4.78, d-.13, x+.13, 4.95, d+.13, stone)
  }
  box(c-1.31, 4.9, z-1.2, c+1.31, 4.98, z+1.2, dark)
  box(c-1.4, 4.98, z-1.29, c+1.4, 5.06, z+1.29, paint)
  const base = [[-1.45,-1.34],[1.45,-1.34],[1.45,1.34],[-1.45,1.34]].map(([x,d])=>[c+x,5.06,z+d])
  for (let i = 0; i < 4; i++) face([base[i],base[(i+1)%4],[c,5.58,z]],0x646975,5)
}

// Keep the ironwork vertical so at-grade rails do not form walking surfaces.
function fence(f) {
  const z = 3.91
  const iron = 0x352f31
  f.box(.35, -.08, z-.09, f.length+.35, .112, z+.09, edge)
  for (const y of [.135, 1.41]) panel(f, .35, y, f.length+.35, y+.038, z, iron)
  for (let i = 0; i <= 90; i++) {
    const x = .35 + i*f.length/90, w = i%15 ? .012 : .024
    panel(f, x-w, .11, x+w, 1.56, z+.016, iron)
    panel(f, x-w, 1.53, x+w, 1.555, z+.019, edge)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -.68)
  shell(f, spec.ring)
  masonry(f, f.length / 2)
  canopy(f, f.length / 2)
  fence(f)
}
