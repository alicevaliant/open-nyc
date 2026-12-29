import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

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

function pane({ face }, l, y, r, h, z, tint, kind = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], tint, kind)
}

function opening(f, l, y, r, h, floor, shade) {
  const { face } = f
  for (const x of [l, r]) face([[x,y,0], [x,h,0], [x,h,-0.19], [x,y,-0.19]], recess)
  for (const t of [y, h]) face([[l,t,0], [r,t,0], [r,t,-0.19], [l,t,-0.19]], t === y ? stone : recess)
  pane(f, l, y, r, h, -0.19, metal)
  const mid = (y+h)/2
  pane(f, l+0.05, y+0.05, r-0.05, mid-0.03, -0.17, dark, 9.375)
  pane(f, l+0.05, mid+0.03, r-0.05, h-0.05, -0.17, shade, 9.375)
  if (floor === 0) {
    for (let i = 1; i < 7; i++) {
      const x = l + (r-l)*i/7
      pane(f, x-0.014, y, x+0.014, h, -0.03, 0x1c2326)
    }
    for (const t of [y+0.3, mid, h-0.23]) pane(f, l, t, r, t+0.03, -0.02, 0x1c2326)
  }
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
  pane(f, a-0.46, 2.18, b+0.46, 2.77, 0.12, masonry)
  pane(f, a-0.42, 2.22, b+0.42, 2.73, 0.13, stone)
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

function wall(f, axes, { sills, heads, base, belt, deck }, center) {
  const { box, length: w } = f
  let bottom = -0.55
  for (const [i, y] of sills.entries()) {
    const h = heads[i]
    pane(f, 0, bottom, w, y, 0, i === 0 ? masonry : brick)
    let prev = 0
    for (const [j, x] of axes.entries()) {
      const single = !center && (j === 0 || j === 5)
      const r = single ? 0.59 : 0.45
      pane(f, prev, y, x-r, h, 0, brick)
      opening(f, x-r, y, x+r, h, i, (i+j)%5 === 1 ? 0x78858a : glass)
      if (single && i === 1) box(x-r-0.08, y-0.12, 0, x+r+0.08, y, 0.14, pale)
      prev = x+r
    }
    pane(f, prev, y, w, h, 0, brick)
    bottom = h
  }
  pane(f, 0, bottom, w, deck, 0, brick)
  for (let i = center ? 0 : 1; i < 5; i+=2) pair(f, axes[i], axes[i+1])
  for (const h of [base, belt, 29.35]) {
    box(-0.07,h-0.23,-0.04,w+0.07,h-0.12,0.18,recess)
    box(-0.16,h-0.12,-0.08,w+0.16,h+0.065,0.31,stone)
    box(-0.2,h+0.06,-0.08,w+0.2,h+0.15,0.4,pale)
  }
  for (let x = 0.28; x < w-0.1; x+=0.52) box(x-0.1,28.8,0,x+0.1,29.14,0.24,stone)
}

function court(f, w, { sills, heads, base, belt }) {
  for (const y of [base,belt]) f.box(0,y-0.17,0,w,y+0.06,0.14,stone)
  for (const [i, y] of sills.entries()) {
    const x = w * 0.49
    pane(f, x-0.47,y,x+0.47,heads[i],0.02,metal)
    pane(f, x-0.42,y+0.06,x+0.42,heads[i]-0.06,0.035,dark,9.375)
    pane(f, x-0.47,y+0.8,x+0.47,y+0.87,0.05,metal)
  }
}

function canopy(f) {
  const cloth = 0x235052
  const p = (i, z) => [35.96 - 1.07*Math.cos(Math.PI*i/10), 2.69 + 0.44*Math.sin(Math.PI*i/10), z]
  for (let i = 0; i < 10; i++) {
    f.face([p(i,3),p(i+1,3),p(i+1,-10.8),p(i,-10.8)], cloth, 0, 0.75+0.25*Math.sin(Math.PI*i/10))
    f.face([p(i,3),p(i+1,3),[35.96,2.69,3]], cloth)
  }
  f.box(34.89,2.43,-10.8,37.03,2.69,3,cloth)
  for (const x of [34.96,36.96]) f.box(x-0.035,0,-0.65,x+0.035,2.44,-0.58,metal)
}

export function draw(batch, { ring, fit }) {
  const frame = i => rowFrame(batch, ring[i], ring[(i+1)%ring.length], -0.68)
  const front = frame(0)
  roof(batch, ring, front, fit)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(i)
    if (i === 0 || i === 4 || i === 8) wall(f, fit.axes[i/4], fit, i === 4)
    else {
      pane(f, 0,-0.55,f.length,fit.deck,0,i < 9 ? brick : masonry)
      if (i === 1 || i === 5) court(f, f.length, fit)
    }
  }
  canopy(front)
}
