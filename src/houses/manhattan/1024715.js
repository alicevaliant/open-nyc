import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { sweptRail } from '../../kit/profiles.js'
import { ironScroll } from '../../kit/scrolls.js'
import { panel } from '../../kit/panel.js'

const cream = 0xe3d3b8, stucco = 0xd3bfa1, terra = 0xbfaa90, base = 0x785446
const brass = 0xb79761, brick = 0x92715b, glass = 0x394049, iron = 0x514d49
const dark = 0x302f31, rail = 0x796c5e, gold = 0xdeb574, relief = 0xb7a589

function shell(f, ring) {
  const [[x, z], [a, b]] = ring
  const span = Math.hypot(a - x, b - z), u = (a - x) / span, v = (b - z) / span
  const outline = ring.map(([p, q]) => [
    ((p - x) * u + (q - z) * v) * TILE / 4096,
    ((q - z) * u - (p - x) * v) * TILE / 4096,
  ])
  const { face, box } = f
  const p = (i, y) => [outline[i][0], y, outline[i][1]]
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    face([p(i, -0.46), p(j, -0.46), p(j, 12.39), p(i, 12.39)], i === 0 ? stucco : terra)
    if (i > 0 && j) face([p(0, 12.39), p(i, 12.39), p(j, 12.39)], 0x857e73, 5)
  }
  // The darker hall roof behind the entrance is much lower than the western block.
  box(4.25, 12.36, -29.36, 16.64, 13.16, -0.94, 0x80766d)
  box(5.64, 13.14, -28.83, 15.77, 13.90, -3.56, 0x746d68)
  const edge = (d) => f.length + d * (outline[2][0] - f.length) / -outline[2][1]
  function upper(left, front, back, bottom, height) {
    const polygon = [[left, -front], [edge(front), -front], [edge(back), -back], [left, -back]]
    const at = (i, h) => [polygon[i][0], h, polygon[i][1]]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([at(i, bottom), at(j, bottom), at(j, height), at(i, height)], terra, 0, [1, 0.8, 0.83, 0.9][i])
    }
    face(polygon.map(([x, z]) => [x, height, z]), 0x777068, 5)
  }
  upper(16.52, 0, 30.29, 12.39, 18.61)
  upper(17.76, 3.84, 30.29, 18.61, 20.76)
  box(19.51, 20.73, -19.85, 24.8, 23, -11.38, 0x857e74)
}

// A face frame with a return both to the wall and down into the pocket.
function surround(f, l, y, r, h, width, back, lip, recess, color) {
  if (back !== lip) rectReveal(f, l, y, r, h, { from: back, to: lip, color, light: [0.57, 0.85, 1, 0.73] })
  sashFrame(f, l, y, r, h, {
    stiles: [width, lip, color], rails: [width, lip, color], at: [y, h - width], inset: width,
  })
  rectReveal(f, l + width, y + width, r - width, h - width, {
    from: lip, to: recess, color, light: [0.87, 0.55, 0.42, 0.69],
  })
}

function doorBank(f) {
  const { box } = f
  box(0, -0.44, 0.006, 15.36, 0.72, 0.067, base)
  for (const [l, r] of [[0.015, 2.91], [8.47, 12.04], [13.98, 15.345]]) {
    box(l, 0.66, 0.0, r, 0.755, 0.128, base)
    box(l, 0.755, 0, r, 0.796, 0.105, terra)
  }
  const jambs = [3, 4.9, 6.63, 8.38]
  for (let i = 0; i < 3; i++) {
    const l = jambs[i], r = jambs[i + 1], w = (r - l - 0.16) / 2
    panel(f, l, -0.23, r, 3.13, 0.087, dark)
    for (const x of [l + 0.08, l + 0.08 + w]) {
      // Narrow meeting seam between the two bronze leaves; the pulls stand off the glass.
      surround(f, x + 0.006, 0.075, x + w - 0.006, 2.285, 0.065, 0.088, 0.168, 0.119, brass)
      panel(f, x + 0.071, 0.14, x + w - 0.071, 2.22, 0.119, glass, 9.375)
      box(x + 0.006, -0.22, 0.089, x + w - 0.006, 0.075, 0.152, brass)
      const a = x < l + 0.09 ? x + w - 0.14 : x + 0.11
      for (const y of [0.8, 1.18]) box(a + 0.006, y, 0.113, a + 0.03, y + 0.04, 0.2, brass)
      box(a, 0.78, 0.19, a + 0.036, 1.24, 0.226, gold)
    }
    surround(f, l + 0.09, 2.35, r - 0.09, 3.1, 0.055, 0.087, 0.17, 0.11, brass)
    panel(f, l + 0.145, 2.405, r - 0.145, 3.045, 0.11, 0x545657, 9.375)
  }
  box(jambs[0], 2.27, 0.08, jambs.at(-1), 2.35, 0.185, brass)
  for (const x of jambs) {
    box(x - 0.094, -0.4, 0.04, x + 0.094, 3.21, 0.23, terra)
    box(x - 0.123, 3.06, 0.04, x + 0.123, 3.23, 0.27, cream)
  }
  for (const x of [0.68, 2.01, 9.44, 11.06, 14.81]) {
    // Bare architectural frames. The contents are outside the study.
    surround(f, x - 0.51, 0.89, x + 0.51, 2.78, 0.09, 0, 0.205, 0.143, cream)
    surround(f, x - 0.42, 0.98, x + 0.42, 2.69, 0.05, 0.143, 0.143, 0.042, brass)
    panel(f, x - 0.37, 1.03, x + 0.37, 2.64, 0.042, 0x584a40)
    box(x - 0.55, 0.815, 0, x + 0.55, 0.89, 0.228, terra)
  }
  box(12.04, -0.36, 0.02, 13.98, 2.98, 0.114, base)
  for (const x of [12.08, 13.02]) {
    panel(f, x, -0.23, x + 0.92, 2.41, 0.124, terra)
    box(x + 0.42, 1, 0.116, x + 0.46, 1.08, 0.18, brass)
  }
  panel(f, 12.08, 2.45, 13.94, 2.93, 0.13, stucco)
  box(0, 3.15, 0.01, 15.34, 3.28, 0.22, cream)
}

function marquee(f) {
  const { box } = f
  const l = 1.55, r = 13.89
  box(l, 3.25, -0.04, r, 3.89, 3.78, dark)
  box(l - 0.035, 3.21, 0.01, r + 0.035, 3.29, 3.82, gold)
  box(l - 0.035, 3.84, 0.01, r + 0.035, 3.91, 3.82, gold)
  box(l + 0.06, 3.185, 0.1, r - 0.06, 3.22, 3.71, cream)
  for (const x of [1.81, 5.56, 9.18, 13.38]) {
    box(x - 0.09, 6.18, 0, x + 0.09, 6.36, 0.22, iron)
    box(x - 0.085, 3.89, 3.38, x + 0.085, 3.97, 3.62, iron)
    sweptRail(f, x, {
      path: [[0.15, 6.32], [3.5, 3.89]],
      section: [[-0.026, -0.032, dark], [0.026, -0.032, iron], [0.026, 0.032, rail], [-0.026, 0.032, iron]],
    })
  }
}

function roundel({ face }, x, y, z, w, h, color) {
  const point = (i, s) => [x + w*s*Math.cos(i*Math.PI/7), y + h*s*Math.sin(i*Math.PI/7), z]
  for (let i = 0; i < 14; i++) face([point(i, 1), point(i+1, 1), point(i+1, 0.7), point(i, 0.7)], color)
}

function badge(f, x, y, z) {
  const { face } = f
  const p = (a, b) => [x + a, y + b, z]
  face([p(-0.32, 0.24),p(0.32, 0.24),p(0.2, -0.16),p(-0.2, -0.16)], relief)
  face([p(-0.2, -0.16), p(0.2, -0.16), p(0, -0.31)], relief)
  roundel(f, x, y, z+0.017, 0.155, 0.18, terra)
  for (const side of [-1, 1]) {
    roundel(f, x+side*0.32, y+0.16, z+0.011, 0.12, 0.115, relief)
    roundel(f, x+side*0.25, y-0.15, z+0.014, 0.09, 0.08, relief)
  }
}

function canopyRelief(f, x) {
  // Paired curls on the upper fascia. The exact scroll path isn't resolved.
  roundel(f, x, 8.96, 1.77, 0.15, 0.17, terra)
  for (const side of [-1, 1]) {
    const curl = ironScroll({ radius: 0.12, segments: 12, start: Math.PI, sweep: 2.4 * Math.PI, taper: 0.75 },
      (a, b, r) => [r, r - 0.025].map(t => [x + side * (0.43 + 2.6 * t * a), 8.944 + b * t, 1.755]))
    const edge = (a, b) => f.face([a, b, [b[0], b[1], 1.689], [a[0], a[1], 1.689]], relief, 0, 0.71)
    edge(...curl[0])
    for (let i = 1; i < curl.length; i++) {
      const [a, b] = curl[i - 1], [c, d] = curl[i]
      f.face([a, b, d, c], cream)
      edge(a, c)
      edge(d, b)
    }
    edge(...curl.at(-1))
  }
}

function gallery(f) {
  const { box } = f
  // Projecting iron floor and slatted underside, separate from the low overhang.
  box(1.92, 6.26, -0.06, 16.43, 6.38, 1.69, iron)
  for (let i = 0; i <= 29; i++) {
    const x = 1.96 + 0.49*i
    box(x, 6.16, 0.01, x+0.076, 6.27, 1.68, rail)
  }
  for (const y of [6.39, 6.52, 7.15, 7.24]) box(1.92,y,1.62,16.44,y+0.043,1.71,relief)
  for (let i = 0; i < 103; i++) {
    const x = 1.942 + i*0.1414
    box(x, 6.37, 1.627, x+0.023, 7.265, 1.675, rail)
    if (i % 3 === 0) roundel(f,x+0.011,6.84,1.69,0.09,0.14,relief)
  }
  for (const dx of [1.81, 5.28, 8.85]) badge(f, 2.05+dx, 6.91, 1.75)
  for (const x of [2.05, 5.59, 9.24, 12.85]) {
    for (const a of [x-0.062, x+0.062]) box(a-0.019, 6.38, 1.53, a+0.019, 8.83, 1.61, iron)
    for (const y of [8.53, 8.74]) box(x-0.15,y,1.5,x+0.15,y+0.05,1.675,relief)
    for (const a of [x-0.15,x+0.11]) box(a,8.57,1.51,a+0.04,8.76,1.64,relief)
    for (const s of [-1,1]) roundel(f,x+0.197*s,8.685,1.64,0.084,0.09,relief)
  }
  box(1.92, 8.79, -0.03, 13.03, 9.08, 1.69, rail)
  for (const y of [8.8,9.055]) box(1.88,y,0,13.07,y+0.053,1.74,relief)
  // Two warm points in the soffit, not reflective storefront glass.
  for (const x of [3.1, 12.08]) {
    box(x - 0.15, 8.735, 0.67, x + 0.15, 8.8, 0.97, brass)
    box(x - 0.1, 8.675, 0.72, x + 0.1, 8.745, 0.92, 0xffcd84, 9)
  }
  for (const x of [3.76, 7.39, 10.92]) canopyRelief(f, x)
}

function facade(f) {
  const { box, face } = f
  panel(f, 1.52, 3.26, 13.63, 9.72, 0.015, brick)
  for (let i = 0; i < 57; i++) {
    const y = 3.38+i*0.108
    panel(f,1.54,y,13.61,y+0.012,0.028,0x755847)
    for (let j = 0; j < 36; j++) {
      const x = 1.55 + 0.33*j + 0.165*(i%2)
      panel(f,x,y+0.012,x+0.012,y+0.108,0.028,0x755847)
    }
  }
  for (const [l,r,y,h] of [[8.42,9.92,3.8,5.91],[10.41,11.84,3.8,5.91],[2.25,3.58,6.32,8.42],[11.57,12.99,6.32,8.42],[5.62,8.77,6.53,8.57]]) {
    panel(f,l-0.11,y,r+0.11,h+0.12,0.044,base)
    panel(f,l,y,r,h,0.062,glass,9.375)
    box(l-0.14,h,0.04,r+0.14,h+0.128,0.143,terra)
    if (r-l > 2) for (let i = 1; i <= 20; i++) {
      const x = l+i*0.15
      panel(f,x,y,x+0.029,h,0.105,iron)
    }
  }
  box(-0.05,9.62,0.004,15.59,10.34,0.214,cream)
  for (const y of [9.56,10.27,10.93,11.23]) box(-0.09,y,-0.12,15.66,y+0.095,0.34,terra)
  badge(f,7.36,9.97,0.25)
  for (const s of [-1,1]) for (let i = 0; i < 6; i++)
    roundel(f,7.36+s*(0.46+i*0.11),10-0.16*Math.sin(i*Math.PI/5),0.255,0.095,0.09,relief)
  // The pale outer lip overhangs a deep, dark soffit above the dentils.
  box(-0.19, 11.36, -0.29, 15.72, 11.59, 0.52, base)
  box(-0.23, 11.59, -0.4, 15.76, 11.68, 0.77, iron)
  box(-0.25, 11.68, -0.46, 15.78, 11.79, 0.82, cream)
  box(-0.21, 11.79, -0.4, 15.74, 11.89, 0.68, stucco)
  for (let i = 0; i < 83; i++) box(i*0.188,11.2,0.05,i*0.188+0.1,11.37,0.42,cream)
  // Rise and fall of the parapet read above the gallery. Close the back to the low roof.
  const crown = (i) => 12.92+0.81*Math.max(0,1-((i-8)/4.5)**2)
  for (let i = 0; i < 16; i++) {
    const p = (j,delta,z) => [j*0.98,crown(j)+delta,z]
    for (const z of [0.08,-0.36])
      face([[i*0.98,11.89,z],[(i+1)*0.98,11.89,z],p(i+1,0,z),p(i,0,z)],terra)
    face([p(i,0,0.13),p(i+1,0,0.13),p(i+1,0,-0.39),p(i,0,-0.39)],cream)
    face([p(i,0,0.13),p(i+1,0,0.13),p(i+1,-0.074,0.13),p(i,-0.074,0.13)],cream)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  facade(f)
  doorBank(f)
  marquee(f)
  gallery(f)
}
