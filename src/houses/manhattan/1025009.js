import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { panel } from '../../kit/panel.js'

// The map retains all six notches. Keep the 28.27 m roof behind a separate
// parapet rather than raising the whole building to the front edge return.
function roof(batch, ring, f, { deck, parapet, center, tower, peak }) {
  const ids = ring.map(([x, z]) =>
    batch.vertex(x * TILE / 4096, deck - 0.68, z * TILE / 4096, 0x807872, 1, 5))
  batch.indices.push(...earcut(ring.flat()).map(i => ids[i]))
  for (let i = 0; i < ring.length; i++) {
    const { box, length: w } = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    box(0, deck - 0.02, -0.34, w, parapet, 0, brick)
    box(-0.02, parapet - 0.08, -0.38, w + 0.02, parapet + 0.02, 0.04, stone)
  }
  f.box(21, deck - 0.1, -23.9, 32, center, -3.35, masonry)
  f.box(23.8, center, -12, 29.4, tower, -6.4, brick)
  f.box(24.1, center, -18.6, 29.2, tower, -15.1, brick)
  f.box(24.8, tower, -10.85, 28.15, peak, -7.7, metal)
}

const brick = 0xc8ae90, masonry = 0xb3997e, stone = 0xd5c7ae, pale = 0xebe0cf
const metal = 0x283e3d, recess = 0x715c4b, glass = 0x546472, dark = 0x354551

function opening(f, l, y, r, h, shade, side) {
  // Bring the dark green sash forward of both panes; preserve the different
  // rail positions in the narrower return lights.
  const z = -0.17, seat = -0.12
  const edge = side ? 0.06 : 0.05
  const low = side ? y + 0.8 : (y + h) / 2 - 0.03
  const high = side ? y + 0.87 : (y + h) / 2 + 0.03
  const rim = depth => [[l, y, depth], [r, y, depth], [r, h, depth], [l, h, depth]]
  const wall = rim(0), outer = rim(seat)
  const a = l + 0.05, b = r - 0.05
  const inner = [[a, y+edge, z], [b, y+edge, z], [b, h-edge, z], [a, h-edge, z]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const light = [1.15, 0.88, 0.65, 0.8][i]
    f.face([wall[i], wall[j], outer[j], outer[i]], i === 0 ? stone : recess, 0, light)
    f.face([outer[i], outer[j], inner[j], inner[i]], metal, 0, light)
  }
  panel(f, a, y + edge, b, low, z, dark, 9.375)
  panel(f, a, low, b, high, z, metal)
  panel(f, a, high, b, h - edge, z, shade, 9.375)
}

function grille(f, l, y, r, h) {
  const iron = 0x1c2326
  bars(f, { x: l, first: 1, span: r-l, count: 6, divisions: 7 }, [
    [0.014, y-0.01, h+0.01, -0.058, -0.03, iron],
  ])
  for (const t of [y+0.3, (y+h)/2, h-0.23]) f.box(l-0.01, t, -0.034, r+0.01, t+0.03, -0.01, iron)
}

function arch(f, x, y, r, w, z) {
  const p = (i, a, t) => [x - a*Math.cos(i*Math.PI/12), y + a*Math.sin(i*Math.PI/12), t]
  for (let i = 0; i < 12; i++) {
    f.face([p(i,r,z), p(i+1,r,z), p(i+1,r+w,z), p(i,r+w,z)], pale)
    f.face([p(i,r,0), p(i+1,r,0), p(i+1,r,z), p(i,r,z)], recess)
  }
}

function pair(f, a, b) {
  const x = (a+b)/2
  for (const t of [a-0.58, x, b+0.58]) {
    f.box(t-0.09, 0, 0, t+0.09, 5.21, 0.09, stone)
    f.box(t-0.07, 22.7, 0, t+0.07, 26.95, 0.075, stone)
    f.box(t-0.12, 26.83, 0, t+0.12, 26.99, 0.14, pale)
  }
  f.box(a-0.68, 4.94, 0, b+0.68, 5.48, 0.14, stone)
  f.box(a-0.55, 2.06, 0, b+0.55, 2.91, 0.105, stone)
  f.box(a-0.61, 2.85, 0, b+0.61, 2.99, 0.21, pale)
  panel(f, a-0.46, 2.18, b+0.46, 2.77, 0.12, masonry)
  panel(f, a-0.42, 2.22, b+0.42, 2.73, 0.13, stone)
  const p = (i, r, z) => [x+r*Math.cos(i*Math.PI/8), 2.48+r*Math.sin(i*Math.PI/8), z]
  for (let i = 0; i < 16; i++) {
    f.face([p(i,0.25,0.15), p(i+1,0.25,0.15), p(i+1,0.19,0.19), p(i,0.19,0.19)], recess)
    f.face([p(i,0.19,0.19), p(i+1,0.19,0.19), p(0,0,0.22)], pale)
  }
  for (const t of [a,b]) {
    // The smaller arches meet on the shared mullion inside one tall surround.
    arch(f, t, 26.94, 0.48, 0.13, 0.115)
    for (let i = 0; i < 8; i++) {
      const q = j => [t - 0.48*Math.cos(j*Math.PI/8), 26.94+0.48*Math.sin(j*Math.PI/8), 0.018]
      f.face([q(i),q(i+1),[t,26.94,0.018]],metal)
    }
  }
  arch(f, x, 26.94, 1.19, 0.15, 0.14)
}

function wall(f, i, { axes, sills, heads, base, belt, deck }) {
  const { box, length: w } = f
  // Only the two east-facing returns carry a recorded window stack.
  const side = i === 1 || i === 5
  const centers = side ? [w * 0.49] : axes[i/4]
  let bottom = -0.55
  for (const [floor, y] of sills.entries()) {
    const h = heads[floor]
    if (floor === 0 && !side) panel(f, 0, bottom, w, y, 0, masonry)
    else panel(f, 0, bottom, w, y, 0, brick, brickFace)
    let prev = 0
    for (const [j, x] of centers.entries()) {
      const single = !side && i !== 4 && (j === 0 || j === 5)
      const r = side ? 0.47 : single ? 0.59 : 0.45
      panel(f, prev, y, x-r, h, 0, brick, brickFace)
      const shade = side ? dark : (floor+j)%5 === 1 ? 0x78858a : glass
      opening(f, x-r, y, x+r, h, shade, side)
      if (!side && floor === 0) grille(f, x-r, y, x+r, h)
      if (single && floor === 1) box(x-r-0.08, y-0.12, 0, x+r+0.08, y, 0.14, pale)
      prev = x+r
    }
    panel(f, prev, y, w, h, 0, brick, brickFace)
    bottom = h
  }
  panel(f, 0, bottom, w, deck, 0, brick, brickFace)
  if (side) {
    for (const y of [base,belt]) box(0,y-0.17,0,w,y+0.06,0.14,stone)
    return
  }
  for (let j = i === 4 ? 0 : 1; j < 5; j+=2) pair(f, centers[j], centers[j+1])
  for (const h of [base, belt, 29.35]) {
    box(-0.07,h-0.23,-0.04,w+0.07,h-0.12,0.18,recess)
    box(-0.16,h-0.12,-0.08,w+0.16,h+0.065,0.31,stone)
    box(-0.2,h+0.06,-0.08,w+0.2,h+0.15,0.4,pale)
  }
  for (let x = 0.28; x < w-0.1; x+=0.52) box(x-0.1,28.8,0,x+0.1,29.14,0.24,stone)
}

function canopy(f) {
  const cloth = 0x235052
  const p = (i, z) => [35.96 - 1.07*Math.cos(Math.PI*i/10), 2.69 + 0.44*Math.sin(Math.PI*i/10), z]
  for (let i = 0; i < 10; i++) {
    f.face([p(i,3),p(i+1,3),p(i+1,-10.8),p(i,-10.8)], cloth, 0, 0.75+0.25*Math.sin(Math.PI*i/10))
    f.face([p(i,3),p(i+1,3),[35.96,2.69,3]], cloth)
  }
  f.box(34.89,2.43,-10.8,37.03,2.69,3,cloth)
}

export function draw(batch, { ring, fit }) {
  const frame = i => rowFrame(batch, ring[i], ring[(i+1)%ring.length], -0.68)
  const front = frame(0)
  roof(batch, ring, front, fit)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(i)
    if (i === 0 || i === 1 || i === 4 || i === 5 || i === 8) wall(f, i, fit)
    else panel(f, 0,-0.55,f.length,fit.deck,0,i < 9 ? brick : masonry)
  }
  batch.overhang(() => canopy(front))
  for (const x of [34.96,36.96]) front.box(x-0.035,0,-0.65,x+0.035,2.44,-0.58,metal)
}
