import { rowFrame } from './row-frame.js'

const iron = 0xe3d5bf, light = 0xf7ebd4, shade = 0x948577, wall = 0xc3b19e
const roof = 0x656267, pane = 0x5a626b, deep = 0x403939

function panel(f, l, y, r, t, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

// Low line of the roof behind the cornice; two raised back strips and
// the shallow transverse gable over the central Bond Street bays.
function shell(f) {
  const plan = [[0, 0], [f.length, 0], [30.309, -7.427], [0.18, -7.154]]
  for (let i = 0; i < plan.length; i++) {
    const [a, d] = plan[i], [b, e] = plan[(i+1)%4]
    f.face([[a, -1.44, d], [b, -1.44, e], [b, 23.73, e], [a, 23.73, d]], i < 2 ? wall : shade)
  }
  f.face(plan.map(([x, z]) => [x, 23.73, z]), roof, 5)
  f.box(0.21, 23.7, -7.13, 12.94, 24.1, -0.1, roof, 5)
  f.box(7.45, 23.68, -7.19, 17.76, 26.8, -5.02, shade)
  f.box(17.72, 23.68, -7.27, 22.57, 25.92, -4.69, shade)
  for (const x of [12.85, 19.75]) {
    f.box(Math.min(x, 16.3), 23.64, -5.04, Math.max(x, 16.3), 25.04, 0, wall)
    for (const z of [0, -5.04])
      f.face([[x, 25.04, z], [16.3, 26.25, z], [16.3, 25.04, z]], wall)
    f.face([[x, 25.04, 0], [16.3, 26.25, 0], [16.3, 26.25, -5.04], [x, 25.04, -5.04]], roof, 5)
  }
}

function shaft(f, x, a, b, r) {
  // Five facets only on the exposed half. Dark joint halfway up the shafts.
  for (let i = 0; i < 5; i++) {
    const p = (k, y) => [x+r*Math.cos(k*Math.PI/5), y, 0.094+r*Math.sin(k*Math.PI/5)]
    f.face([p(i, a), p(i+1, a), p(i+1, b), p(i, b)], iron, 0, [0.67, 0.85, 1, 1.08, 0.8][i])
  }
  for (const y of [a, b-0.125]) f.box(x-r-0.05, y, 0, x+r+0.05, y+0.125, r+0.16, light)
  const joint = (a+b)/2
  panel(f, x-r, joint, x+r, joint+0.042, r+0.108, shade)
}

function windowBay(f, x, a, b, r, arch) {
  const h = arch ? b-r : b, l = x-r, u = x+r
  panel(f, l-0.05, a, u+0.05, h, 0.028, deep)
  panel(f, l, a+0.07, u, h, 0.046, pane, 9.25)
  if (arch) {
    for (let i = 0; i < 10; i++) {
      const p = (j, radius, z) => [x+radius*Math.cos(j*Math.PI/10), h+radius*Math.sin(j*Math.PI/10), z]
      f.face([[x, h, 0.046], p(i, r, 0.046), p(i+1, r, 0.046)], pane, 9.25)
      for (const [dr, dz, color] of [[0, 0.076, shade], [0.067, 0.13, light]])
        f.face([p(i, r+dr, dz), p(i+1, r+dr, dz), p(i+1, r+dr+0.072, dz), p(i, r+dr+0.072, dz)], color)
    }
  } else panel(f, l-0.11, b, u+0.11, b+0.095, 0.14, shade)
  const y = a+(b-a)*0.54
  panel(f, l, y, u, y+0.064, 0.088, light)
  panel(f, x-0.031, a, x+0.031, b, 0.096, iron)
  for (const j of [l, u]) panel(f, j-0.041, a, j+0.041, h, 0.104, light)
  f.box(l-0.09, a-0.091, 0.01, u+0.09, a, 0.21, iron)
}

function pier(f, x, a, b) {
  f.box(x-0.31, a, -0.08, x+0.31, b, 0.17, shade)
  const n = Math.round((b-a)/0.33)
  for (let i = 0; i < n; i++) {
    const y = a+i*(b-a)/n
    panel(f, x-0.305, y, x+0.305, y+(b-a)/n-0.045, 0.202, iron)
  }
}

function pediment(f, x, radius, y, rise) {
  f.face([[x-radius, y, 0.39], [x, y+rise, 0.39], [x+radius, y, 0.39]], shade)
  for (const k of [-1, 1]) {
    const a = x+radius*k
    f.face([[a, y, 0.52], [x, y+rise, 0.52], [x, y+rise, -0.01], [a, y, -0.01]], shade)
    for (const [dy, thickness, z] of [[0, 0.11, 0.52], [-0.17, 0.055, 0.43]])
      f.face([[a, y+dy, z], [x, y+rise+dy, z], [x, y+rise+dy-thickness, z], [a, y+dy-thickness, z]], light)
  }
}

function course(f, a, b, y, teeth) {
  f.box(a, y-0.44, -0.02, b, y, 0.31, shade)
  for (const dy of [-0.52, -0.18, 0.03]) f.box(a-0.04, y+dy, -0.03, b+0.04, y+dy+0.092, 0.42, iron)
  if (teeth) for (let x = a; x < b-0.12; x += 0.245)
    panel(f, x, y-0.41, x+0.115, y-0.19, 0.355, light)
}

function upper(f, bond) {
  const bays = bond ? [1.98, 5.77, 8.12, 11.36, 13.71, 16.28, 18.92, 21.5, 25.25, 27.59, 31.01] : [1.47, 3.64, 5.86]
  const piers = bond ? [0.34, 4.04, 9.48, 23.54, 29.09, 32.69] : [0.34, 7.55]
  for (const [low, sill, head, top] of [[7.91, 8.25, 11.34, 11.62], [12.53, 13.02, 16.1, 16.26],
    [16.97, 17.19, 19.65, 20.02], [20.84, 20.93, 22.43, 22.84]]) {
    for (const x of piers) pier(f, x, low, top)
    for (const x of bays) {
      const middle = !bond && x===3.64
      const r = bond ? 0.669 : middle ? 0.44 : 0.594
      windowBay(f, x, sill, head, r, low>20)
      if (middle) for (const dx of [-0.794, 0.794]) windowBay(f, x+dx, sill, head-0.17, 0.124, low>20)
    }
    const columns = bond ? [0.93, 3.04, 6.94, 10.35, 12.54, 14.96, 17.56, 20.21, 22.68, 26.43, 30.02, 32.04] : [0.746, 2.37, 4.859, 6.8]
    for (const x of columns) shaft(f, x, low, top, bond ? 0.168 : 0.136)
  }
  for (const y of [7.82, 12.41, 16.83, 20.68]) course(f, 0, f.length, y, y!==12.41)
  f.box(-0.11, 22.81, -0.23, f.length+0.12, 24.25, 0.37, iron)
  course(f, -0.17, f.length+0.18, 24.19, bond)
  f.box(-0.16, 22.82, 0, f.length+0.17, 23.01, 0.42, light)
  if (bond) for (let x = 0.3; x < f.length; x += 0.72) f.box(x-0.11, 23.02, 0.3, x+0.11, 23.65, 0.53, light)
  if (bond) pediment(f, 15.86, 2.21, 12.87, 0.96)
  else pediment(f, 4.13, 1.88, 12.28, 0.76)
}

export function draw(batch, {ring}) {
  const bond = rowFrame(batch, ring[0], ring[1], -0.68)
  const bowery = rowFrame(batch, ring[1], ring[2], -0.68)
  shell(bond)
  upper(bond, true)
  upper(bowery, false)
  pediment(bond, 16.3, 3.48, 25.075, 1.175)
  // Leave the Bowery shop and the western end of Bond to the existing
  // storefront meshes. Only the higher architectural bands cross their spans.
  for (const f of [bowery, bond]) {
    f.box(0, 6.33, -0.03, f.length, 6.49, 0.24, light)
    f.box(0, 6.92, -0.03, f.length, 7.12, 0.26, iron)
  }
  windowBay(bowery, 3.94, 4.54, 6.03, 1.06, true)
  for (const x of [1.42, 6.1]) windowBay(bowery, x, 4.57, 6.22, 0.61, false)
  for (const x of [2.48, 5.31]) shaft(bowery, x, 4.49, 6.35, 0.192)
  for (const x of [0.34, 7.55]) pier(bowery, x, 4.48, 7.32)
  for (let x = 2.62; x < 5.45; x += 0.297) {
    bowery.box(x-0.046, 7.34, 0.285, x+0.046, 7.82, 0.434, light)
    bowery.box(x-0.083, 7.5, 0.33, x+0.083, 7.64, 0.461, iron)
  }
  for (const x of [9.48, 23.54, 29.09, 32.69]) pier(bond, x, 0, 7.27)
  for (const x of [5.77, 8.12, 11.36, 13.71, 18.92, 21.5, 25.25, 27.59, 31.01]) {
    windowBay(bond, x, 2.05, 6.22, 0.723, x===31.01)
    bond.box(x-0.82, 0.35, -0.02, x+0.82, 1.9, 0.108, iron)
    bond.box(x-0.86, 1.71, 0, x+0.86, 1.87, 0.254, light)
    panel(bond, x-0.62, 0.55, x+0.62, 1.48, 0.125, wall)
  }
  for (const x of [6.94, 12.54, 15.02, 17.52, 20.21, 26.43, 30.02, 32.04]) {
    bond.box(x-0.38, -1.4, -0.04, x+0.38, 1.91, 0.4, iron)
    shaft(bond, x, 1.88, 6.93, 0.216)
  }
  panel(bond, 15.25, 0, 17.28, 6.32, 0.04, deep)
  for (let i = 0; i < 7; i++) bond.box(15.14, -1.4, 0, 17.42, 1.55-i*0.214, 0.27+i*0.264, shade)
}
