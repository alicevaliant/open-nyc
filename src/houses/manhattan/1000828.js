import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xcebfaa, trim = 0xe7d9bf, cut = 0x94826b, brick = 0xc2ae90
const bronze = 0x655849, iron = 0x373639, glass = 0x547184

function light(f, x, y, w, h, cols, rows, color = glass) {
  const r = w / 2
  panel(f, x-r-.08, y-.08, x+r+.08, y+h+.08, .016, iron)
  dividedLight(f, x-r, y, x+r, y+h, .04, color, {
    trim: iron, edges: false,
    bars: [{ columns: cols, z: .064, half: .031 }, { rows, z: .075, half: .045 }],
  })
}

// Shaded bosses stand for the relief within the roundels, not a reading of its subject.
function roundel(f, x) {
  const p = (i, r, z) => [x+r*Math.cos(i*Math.PI/8), 15.04+r*Math.sin(i*Math.PI/8), z]
  for (let i = 0; i < 16; i++) {
    const j = i+1
    for (const [r,z,s,d,c] of [[.81,.01,.71,.19,cut],[.71,.19,.58,.17,trim],[.58,.17,.5,.1,cut]])
      f.face([p(i,r,z),p(j,r,z),p(j,s,d),p(i,s,d)], c, 0, .93+.17*Math.sin(i*Math.PI/8))
    f.face([p(i,.5,.1),p(j,.5,.1),p(i,0,.29)], stone, 0, i%2 ? .92 : 1.07)
  }
}

function shaft(f, x, pitch) {
  panel(f, x-.97, 17.15, x+.97, 56.25, .008, bronze)
  for (let i = 0; i < 11; i++) {
    const y = 17.32 + i*pitch
    light(f, x, y, 1.7, 2.13, 3, 2, i%4 === 2 ? 0x799299 : 0x708892)
    for (let j = -3; j <= 3; j++) {
      const t = x+j*.25
      panel(f, t-.028, y+2.3, t+.028, y+pitch-.17, .048, cut)
    }
  }
}

function entrance(f) {
  const x = f.length/2
  light(f,x,0,2.28,3.54,2,1,0x32434c)
  light(f,x,9.85,1.66,2.5,3,2)
  light(f,x,14.1,1.71,1.85,3,2)
  f.box(x-1.12,8.45,0,x+1.12,9.75,.17,stone)
  for (let i = -4; i <= 4; i++) panel(f,x+i*.19-.045,8.8,x+i*.19+.045,9.49,.18,cut)
  for (const t of [-1,0,1]) f.box(x+t*.87-.14,7.96,0,x+t*.87+.14,8.45,.21,cut)
  f.box(x-1.19,9.62,.14,x+1.19,9.8,.27,trim)
  for (const d of [-1,1]) {
    const t=x+d*1.29
    f.box(t-.12,0,0,t+.12,3.69,.16,stone)
    f.box(t-.17,3.54,0,t+.17,3.71,.22,trim)
  }
  f.box(x-1.57,3.69,0,x+1.57,3.89,.32,trim)
  f.face([[x-1.55,3.89,.12],[x+1.55,3.89,.12],[x,4.81,.12]],cut)
  f.face([[x-1.06,3.96,.14],[x+1.06,3.96,.14],[x,4.6,.14]],stone)
  for (const a of [-1,1]) {
    const t=x+a*1.57
    f.face([[x,4.67,.32],[t,3.77,.32],[t,3.97,.32],[x,4.87,.32]],trim)
    f.face([[x,4.87,.32],[t,3.97,.32],[t,3.97,0],[x,4.87,0]],stone)
  }
}

function facade(f, side, fit) {
  const w = f.length
  corniceBands(f,0,w,12.8,[[12.94,0,.19,trim],[13.07,0,.09,cut],[13.21,0,.23,trim]])
  corniceBands(f,0,w,16.55,[[16.69,0,.17,trim],[17,0,.13,bronze],[17.15,0,.28,trim]])
  const count = Math.round(w/.42)
  for (let i=0;i<count;i++) {
    const x=(i+.5)*w/count
    f.box(x-.144,16.69,.12,x+.144,17,.22,stone)
  }
  const pitch = fit.sashPitch
  if (side === 1) {
    entrance(f)
    shaft(f,w/2,pitch)
    return
  }
  const { bays, piers } = side === 0 ? fit.wall : fit.hanover
  // Existing independent shop meshes on Wall, 4 m wide. Leave them clear through sign height.
  const aboveShop = (x,r) => side === 0 && [6.61,27.71].some(c => Math.abs(c-x) < 2+r)
  for (const x of piers) {
    roundel(f,x)
    const low = aboveShop(x,.9) ? 4.48 : .27
    f.box(x-.81,low,0,x+.81,12.8,.09,stone)
    for (let j=-4;j<=4;j++) {
      const t=x+j*.17
      panel(f,t-.049,low+.36,t+.049,12.54,.1,cut)
      panel(f,t-.024,low+.36,t+.049,12.54,.11,0xbfac92)
    }
    for (const y of [low,12.57]) f.box(x-.9,y,0,x+.9,y+.2,.17,trim)
  }
  for (const x of bays) {
    const last = w-x < 1.6
    const width = last ? 2 : 2.94
    const reserved = aboveShop(x,width/2+.08)
    const sill = reserved ? 4.58 : .46
    light(f,x,sill,width,12.36-sill,last ? 3 : 5,reserved ? 6 : 9,0x405461)
    panel(f,x-width/2,8.25,x+width/2,9.67,.09,bronze)
    for (let j=-2;j<=2;j++) {
      const t=x+j*width/6
      panel(f,t-.032,8.25,t+.032,9.67,.12,cut)
    }
    light(f,x,14.1,width,1.85,last ? 3 : 4,2)
    for (const dx of last ? [0] : [-1.11,1.11]) shaft(f,x+dx,pitch)
  }
}

export function draw(batch, { ring, fit }) {
  const frames = ring.map((p,i) => rowFrame(batch,p,ring[(i+1)%ring.length],-.68))
  frames.forEach((f,i) => {
    panel(f,0,-1.32,f.length,17.15,0,stone)
    panel(f,0,17.15,f.length,fit.height,0,brick)
    if (i<3) facade(f,i,fit)
  })
  const [[x,z],[b,d]]=ring, dx=b-x, dz=d-z, k=TILE/4096/Math.hypot(dx,dz)
  const rim=ring.map(([u,v]) => [((u-x)*dx+(v-z)*dz)*k,((v-z)*dx-(u-x)*dz)*k])
  roofCap(frames[0],rim,fit.height,0x857e73)
}
