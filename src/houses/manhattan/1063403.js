import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rectReveal } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

// Fort Washington end; depth runs into the block from the shorter canopy wall.
const buff = 0xb8a289, brown = 0x94806a, pale = 0xc5af99, cap = 0xd2bea1
const metal = 0x352f2d, dark = 0x211f22, stone = 0x938373, sill = 0x5c4b43
const apron = 3.94

function blocks(m, f, ring) {
  // The one-storey extensions are part of the map ring; the tall walls aren't
  // flush with those edges. Keep the exact low footprint under the setbacks.
  const ids = []
  for (let i = 0; i < ring.length; i++) {
    const [x,z] = ring[i], wall = rowFrame(m,ring[i],ring[(i+1)%ring.length],-0.68)
    wall.face([[0,-0.55,0],[wall.length,-0.55,0],[wall.length,apron,0],[0,apron,0]],brown)
    ids.push(m.vertex(x*TILE/4096,apron-0.68,z*TILE/4096,stone,1,5))
  }
  for (const i of earcut(ring.flat())) m.indices.push(ids[i])
  const { box } = f
  // Ordered front to back. Low returns on the left of the two open courts
  // step up again against the sides of the main spine.
  box(1.45,apron,-8.56,11.6,32.36,0,buff)
  box(1.45,32.36,-0.26,11.6,33.4,0,pale)
  for (const x of [1.45,11.37]) box(x,32.36,-8.56,x+0.23,33.4,-0.26,pale)
  box(-12.48,apron,-17.18,-6.12,30.01,-8.52,brown)
  box(-6.12,apron,-17.27,0.1,35.49,-8.5,buff)
  box(0.1,apron,-49.5,13.31,45.86,-8.56,buff)
  box(4.12,45.86,-45.15,13.24,49.97,-12.22,brown)
  box(4.25,49.97,-20.04,13.1,58.17,-13.61,buff)
  box(4.2,49.97,-44.86,13.16,58.21,-38.06,buff)
  box(13.31,apron,-56.48,20.47,7.31,-13.36,stone)
  box(13.31,7.31,-49.41,19.95,49.12,-37.55,brown)
  box(13.39,49.12,-49.29,19.83,56.11,-40.45,buff)
  box(-12.94,apron,-49.36,-6.32,28.86,-39.33,brown)
  box(-6.32,apron,-49.43,0.1,35.54,-39.31,buff)
  box(-18.22,apron,-45.81,-12.94,29.13,-41.04,brown)
  box(0.12,apron,-56.65,12.94,32.35,-49.5,buff)
}

// The photographed lights have a narrow dark surround and a small upper sash.
function light(f, x, y, w, h, z, ac = false) {
  const l = x-w/2, r = x+w/2
  panel(f,l-0.07,y-0.07,r+0.07,y+h+0.07,z,metal)
  panel(f,l,y,r,y+h,z+0.021,0x71808a,9.375)
  for (const dy of [0.47,0.78])
    panel(f,l,y+h*dy-0.04,r,y+h*dy+0.04,z+0.04,dark)
  if (ac) {
    f.box(l-0.06,y+h-0.47,z,r+0.07,y+h+0.03,z+0.4,0x9b9990)
    panel(f,l,y+h-0.39,r-0.24,y+h-0.04,z+0.41,metal)
    for (let i = 1; i <= 3; i++)
      panel(f,l,y+h-0.4+i*0.09,r-0.24,y+h-0.38+i*0.09,z+0.425,stone)
  }
}

// The channels run uninterrupted past the spandrels. Line the recess once,
// not with separate projecting surrounds around each window.
const pier = 0.23
function channels(f, left, right, w, stacks) {
  const edge = w/2+0.07
  rectReveal(f,left,4.54,right,32.03,{ from: 0, to: pier, color: buff })
  let last = left
  for (const [x,units] of stacks) {
    const l = x-edge, r = x+edge
    panel(f,last,4.54,l,32.03,pier,buff,brickFace)
    panel(f,l,4.54,r,4.63,pier,brown)
    rectReveal(f,l,4.63,r,31.33,{ from: pier, to: 0.05, color: brown, light: [1,0.81,0.6,0.66] })
    for (let i = 0; i < 8; i++) {
      const y = 4.7 + i*3.52
      light(f,x,y,w,1.92,0.05,units.includes(i))
      if (i > 0) f.box(l,y-0.16,0.03,r,y-0.07,0.21,sill)
      if (i < 7) flutes(f,l,r,y+1.99,y+3.36)
    }
    panel(f,l,31.33,r,32.03,pier,pale,brickFace)
    last = r
  }
  panel(f,last,4.54,right,32.03,pier,buff,brickFace)
}

// Compress the closely spaced ridges into seven shallow folds, lit more
// softly than the sash rails. The two slopes meet inside the channel.
function flutes(f, l, r, bottom, top) {
  const pitch = (top-bottom)/7
  const row = (y,z) => [[l,y,z],[r,y,z]]
  for (let j = 0; j < 7; j++) {
    const y = bottom+j*pitch
    const [a,b] = row(y,0.05), [c,d] = row(y+pitch*0.4,0.13), [e,g] = row(y+pitch,0.05)
    f.face([a,b,d,c],brown,0,0.78)
    f.face([c,d,g,e],buff)
  }
}

function entry(f) {
  const { box } = f
  for (const x of [4.16,9.04]) {
    light(f,x,0.78,0.88,2.64,0.08,x === 9.04)
    box(x-0.59,0,0.04,x+0.59,0.81,0.24,sill)
  }
  box(5.77,0,0,7.43,3.43,0.12,dark)
  // Broad stepped jambs flank the door; the sidelights have narrower outer jambs.
  for (const side of [-1,1]) {
    const x = 6.6+side*1.32, end = 6.6+side*3.18
    box(end-0.23,0,0,end+0.23,3.45,0.3,pale)
    box(x-0.55,0,0,x+0.55,3.45,0.26,pale)
    box(x-0.37,0,0.24,x+0.37,3.45,0.43,cap)
    box(x-0.58,0,0.03,x+0.58,0.31,0.5,stone)
    const leaf = 6.6+side*0.39
    panel(f,leaf-0.37,0.07,leaf+0.37,3.11,0.15,0x312b2c)
    panel(f,leaf-0.29,0.58,leaf+0.29,2.87,0.16,0x25252b)
  }
  // Suspended slab, not a sidewalk column arcade. Laser median 3.88 m.
  box(3,3.51,-0.02,10.3,3.88,4.86,metal)
  box(2.94,3.79,0,10.36,3.89,4.93,dark)
  box(3.02,3.45,0.02,10.28,3.51,4.85,stone)
  for (const x of [3.03,5.44,7.85,10.26]) {
    box(x-0.11,5.83,0.21,x+0.11,6.14,0.36,metal)
    for (const d of [2.47,4.82]) {
      const a = [x,5.95,0.34], b = [x,3.89,d]
      const shift = ([u,y,z],t) => [u+t,y,z]
      f.face([shift(a,-0.025),shift(a,0.025),shift(b,0.025),shift(b,-0.025)],metal)
      f.face([a,[x,5.99,0.34],[x,3.93,d],b],dark)
    }
  }
}

function frieze(f, w) {
  const { box } = f
  box(0,3.29,0,w,4.45,0.11,pale)
  box(0,4.45,0,w,4.56,0.18,cap)
  for (let i = 0; i < w/0.28-1; i++) {
    const x = 0.07+i*0.28
    for (const h of [3.35,3.89]) {
      const y = h + 0.14*(i%2)
      panel(f,x,y,x+0.098,y+0.33,0.14,brown)
    }
  }
}

function tallerWalls(f, wing, end) {
  // Partial: narrow vertical reveals on the long elevation, and a pair of
  // sash stacks near the blind corner of the remote cross wing.
  for (const x of [1.19,3.48,5.77,9.43,11.7])
    for (let i = 0; i < 12; i++)
      light(f,x,4.72+i*3.52,1.02,1.73,0.11,i === 10 && x === 9.43)
  f.box(0,44.91,0,13.18,45.24,0.23,pale)
  for (const x of [8.94,10.12,11.3]) panel(f,x,44,x+0.84,44.59,0.11,metal)
  for (let i = 0; i < 10; i++) {
    const x = 1.32 + i*2.79
    for (let j = 0; j < 12; j++) light(wing,x,4.72+j*3.52,1.02,1.73,0.12)
    if (i < 2 || i > 8) continue
    wing.box(x-0.98,7.38,0,x-0.46,32.03,0.33,pale)
    wing.box(x-1.13,31.91,0,x-0.31,32.43,0.43,cap)
  }
  for (const h of [32.45,37.13,44.83]) wing.box(5.8,h,0,25.31,h+0.32,0.31,pale)
  for (const x of [2.11,3.86])
    for (let i = 0; i < 11; i++) light(end,x,8.32+i*3.52,1.21,1.89,0.15)
  for (const y of [11.9,22.46,33.02,43.58,48.62])
    end.box(0,y,0,6.63,y+0.17,0.21,pale)
}

export function draw(m, spec) {
  const [a,b] = spec.ring, front = rowFrame(m,a,b,-0.68)
  const at = (x,d) => [a[0] + ((b[0]-a[0])*x + (b[1]-a[1])*d)/front.length,
    a[1] + ((b[1]-a[1])*x - (b[0]-a[0])*d)/front.length]
  const right = (x,d) => rowFrame(m,at(x,d),at(x,d+1),-0.68)
  const across = (x,d) => rowFrame(m,at(x,d),at(x+1,d),-0.68)
  blocks(m,front,spec.ring)
  channels(front,1.45,11.6+pier,0.95,[[4.16,[]],[6.6,[1]],[9.04,[1]]])
  channels(right(11.6,0),0,8.56,0.92,[[1.72,[2,5,6]],[4.09,[0,3,4]],[6.46,[2,4]]])
  for (const x of [1.6,11.39]) front.box(x-0.075,4.08,0,x+0.075,32.48,0.29,pale)
  front.box(1.42,32.44,0,11.63,32.59,0.15,cap)
  front.box(1.43,33.36,0,11.62,33.49,0.14,pale)
  // The outer apron is visible below and in front of the upper setbacks.
  front.box(11.6,apron,-8.56,front.length,4.53,0,brown)
  const outer = right(front.length,0)
  for (const x of [2.09,5.65]) light(outer,x,0.57,1.05,2.19,0.08,true)
  frieze(outer,8.68)
  frieze(across(10.39,0),2.92)
  entry(front)
  // Low dark connection at the right of the photograph. Its far end is
  // screened by foliage; only continue the observed rhythm into the corner.
  const link = across(13.31,13.23)
  link.box(0,2.61,-0.16,7.13,7.28,0.1,0x373539)
  for (const x of [1.35,3.56,5.77]) light(link,x,3.73,1.24,2.4,0.14)
  link.box(0,2.33,-0.15,7.13,2.61,0.25,stone)
  tallerWalls(across(0.1,8.56),right(13.31,8.56),across(13.31,37.55))
}
