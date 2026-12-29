import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 164th Street, Jamaica. Metres along the inset central run. Only the lower
// entry is recorded in the close-up; use the scan for the projecting gable.
const brick = 0x944d3a, stone = 0xe8e4d9, edge = 0xf6f0df, shade = 0xb9b4ac
const slate = 0x685f56, bronze = 0x342e29, lite = 0x334044, muntin = 0xe3d6b9
const axis = 22.54

function shell(batch, ring, { box, face }) {
  const [[x, z], [b, d]] = ring
  const angle = Math.atan2(d - z, b - x)
  const u = Math.cos(angle) * TILE / 4096, v = Math.sin(angle) * TILE / 4096
  const plan = ring.map(([a, c]) => [(a - x) * u + (c - z) * v, (c - z) * u - (a - x) * v])
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(j => [plan[j][0], 13.17, plan[j][1]]), slate, 5)
  }
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const w = f.length
    f.face([[0,-0.57,0], [w,-0.57,0], [w,13.17,0], [0,13.17,0]], brick, 0, i === 0 ? 1 : 0.9)
    f.box(0, 13.15, -0.36, w, 14, 0, brick)
    f.box(-0.02, 14, -0.38, w + 0.02, 14.13, 0.038, shade)
    f.box(0, -0.55, -0.12, w, 1.42, 0.048, shade)
    f.box(0, 1.42, -0.12, w, 1.57, 0.09, stone)
    f.box(0, 12.22, -0.16, w, 12.36, 0.26, shade)
    f.box(0, 12.36, -0.16, w, 12.53, 0.34, stone)
  }
  // Distinct elevated clusters, not a uniform additional floor.
  for (const [l, r, near, far, h] of [
    [-0.9, 5, 13.6, 27, 16.61], [-0.6, 5, 8.6, 12, 15],
    [43, 50.4, 7, 12.5, 17.13], [46.7, 49, 26, 39.3, 17.07],
    [17.3, 21.3, 34, 37.6, 15.9], [35.4, 39, 28, 31, 15.41],
  ]) {
    box(l, 13.1, -far, r, h - 0.14, -near, 0x9a8172)
    box(l - 0.04, h - 0.14, -far - 0.04, r + 0.04, h, -near + 0.04, 0x82796e, 5)
  }
}

function portico({ box, face }) {
  const l = axis - 6.3, r = axis + 6.3
  box(l, -0.33, -0.02, r, 0.21, 2.99, 0x867e73)
  box(l + 0.48, 0.21, -0.04, r - 0.48, 12.14, 0.083, stone)
  for (const a of [l + 0.38, r - 1.42]) {
    box(a, 0.21, 0, a + 1.04, 11.18, 0.45, stone)
    box(a - 0.08, 0.21, 0, a + 1.12, 0.7, 0.51, shade)
    box(a - 0.12, 0.7, 0, a + 1.16, 0.83, 0.55, edge)
  }
  for (let i = 0; i <= 4; i++) {
    const y = 5.8 + i * 0.54
    box(l + 0.63, y, 0.076, r - 0.63, y + 0.014, 0.094, shade)
  }
  for (const offset of [-5, -1.73, 1.73, 5]) {
    const x = axis + offset
    box(x - 0.68, 0.21, 1.25, x + 0.68, 0.48, 2.61, shade)
    box(x - 0.68, 0.48, 1.25, x + 0.68, 0.63, 2.61, stone)
    const profile = [[0.63,0.63], [0.71,0.67], [0.79,0.66], [0.85,0.58], [0.98,0.56],
      [1.02,0.63], [1.09,0.63], [1.14,0.55], [1.18,0.53], [4.2,0.51], [4.215,0.51],
      [10.66,0.45], [10.73,0.51], [10.89,0.51], [11.09,0.65]]
    const p = (i, j) => {
      const [h, radius] = profile[j], a = Math.PI * i / 8
      return [x + radius * Math.sin(a), h, 1.93 + radius * Math.cos(a)]
    }
    for (let j = 1; j < profile.length; j++) {
      for (let i = 0; i < 16; i++) {
        face([p(i,j-1), p(i+1,j-1), p(i+1,j), p(i,j)], j === 10 || j === 4 ? shade : stone,
          0, 0.93 + 0.1 * Math.cos(i * Math.PI / 8 + 1))
      }
    }
    box(x - 0.7, 11.09, 1.23, x + 0.7, 11.29, 2.63, edge)
  }
  box(l, 11.29, 0, r, 12.22, 2.68, stone)
  box(l - 0.12, 12.22, 0, r + 0.12, 12.55, 2.86, edge)
  face([[l,12.55,2.58], [r,12.55,2.58], [axis,15.1,2.58]], shade)
  for (const x of [l, r]) {
    face([[x,12.55,0], [axis,15.1,0], [axis,15.1,2.83], [x,12.55,2.83]], slate, 5)
    face([[x,12.55,2.83], [axis,15.1,2.83], [axis,14.88,2.83], [x,12.33,2.83]], edge)
  }
  face([[l,12.55,0], [r,12.55,0], [axis,15.1,0]], stone)
}

function entrance({ box, face }, x) {
  const panel = (a, y, b, h, z, color, kind = 0) =>
    face([[x+a,y,z], [x+b,y,z], [x+b,h,z], [x+a,h,z]], color, kind)
  box(x - 0.98, 0.21, 0.08, x + 0.98, 3.2, 0.17, edge)
  panel(-0.81, 0.21, 0.81, 2.98, 0.185, bronze)
  panel(-0.76, 2.39, 0.76, 2.93, 0.2, lite, 9.375)
  for (const s of [-1, 1]) {
    const a = s * 0.395
    panel(a - 0.34, 0.48, a + 0.34, 2.28, 0.203, lite, 9.375)
    panel(a - 0.34, 1.21, a + 0.34, 1.28, 0.218, bronze)
    box(x + s * 0.059 - 0.014, 1.09, 0.205, x + s * 0.059 + 0.014, 1.52, 0.261, 0xd2b989)
    const j = x + s * 0.906
    box(j - 0.027, 0.21, 0.164, j + 0.027, 3.12, 0.211, shade)
  }
  box(x - 1.01, 3.09, 0.16, x + 1.01, 3.17, 0.25, stone)
  panel(-0.94, 3.18, 0.94, 3.5, 0.15, shade)
  box(x - 0.35, 3.23, 0.145, x + 0.35, 3.43, 0.191, stone)
  for (let j = -11; j <= 11; j++) {
    const a = j * 0.084
    panel(a - 0.027, 3.415, a + 0.027, 3.49, 0.196, edge)
  }
  box(x - 1.04, 3.49, 0.1, x + 1.04, 3.6, 0.31, stone)
  box(x - 0.99, 3.6, 0.08, x + 0.99, 5.19, 0.135, shade)
  panel(-0.94, 3.63, 0.94, 5.15, 0.147, muntin)
  panel(-0.83, 3.74, 0.83, 5.04, 0.157, lite, 9.375)
  for (const a of [-0.415, 0, 0.415]) panel(a - 0.019, 3.74, a + 0.019, 5.04, 0.18, edge)
  for (const y of [4.17, 4.6]) panel(-0.83, y - 0.017, 0.83, y + 0.017, 0.18, edge)
  for (const a of [-0.18, 0.18]) {
    face([[x+a-0.09,5.17,0.17], [x+a+0.09,5.17,0.17],
      [x+1.32*a+0.1,5.77,0.17], [x+1.32*a-0.1,5.77,0.17]], shade)
  }
  box(x - 0.17, 5.18, 0.16, x + 0.17, 5.82, 0.265, edge)
  box(x - 0.95, 5.98, 0.06, x + 0.95, 6.82, 0.1, shade)
  box(x - 0.922, 6, 0.1, x + 0.922, 6.79, 0.124, stone)
}

function arch({ box, face }, x) {
  const spring = 4.55, radius = 0.83
  box(x - 0.94, 1.57, 0, x + 0.94, spring, 0.087, muntin)
  face([[x-radius,1.69,0.102], [x+radius,1.69,0.102],
    [x+radius,spring,0.102], [x-radius,spring,0.102]], lite, 9.375)
  for (let i = -2; i <= 2; i++) {
    const a = x + i * radius / 3
    box(a - 0.017, 1.69, 0.095, a + 0.017, spring, 0.124, edge)
  }
  for (let i = 1; i <= 7; i++) {
    const h = 1.69 + i * (spring - 1.69) / 7
    box(x - radius, h - 0.022, 0.09, x + radius, h + 0.022, 0.133, edge)
  }
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 18), spring + r * Math.sin(i * Math.PI / 18), z]
  for (let i = 0; i < 18; i++) {
    face([p(i,0,0.102), p(i,radius,0.102), p(i+1,radius,0.102)], lite, 9.375)
    for (const [a,b,z,c] of [[radius,0.94,0.115,muntin], [0.94,1.17,0.051,0x844434]])
      face([p(i,a,z), p(i,b,z), p(i+1,b,z), p(i+1,a,z)], c)
    if (i > 0 && i % 3 === 0) {
      const a = p(i,radius,0.139), b = p(18-i,radius,0.139)
      face([a,[x,spring,0.139],[x+0.03,spring,0.139],[a[0]+0.03,a[1],0.139]], edge)
      if (i < 9) face([a,b,[b[0],b[1]+0.025,0.139],[a[0],a[1]+0.025,0.139]], edge)
    }
  }
  face([[x-0.18,5.49,0.15], [x+0.18,5.49,0.15], [x+0.24,6,0.15], [x-0.24,6,0.15]], stone)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(batch, ring, f)
  portico(f)
  for (const a of [-3.33, 0, 3.33]) entrance(f, axis + a)
  for (const a of [-6.65, 6.65]) arch(f, axis + a)
}
