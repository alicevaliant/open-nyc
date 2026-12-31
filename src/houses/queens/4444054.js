import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { lettering } from '../../lettering.js'

const metal = 0xa6a7a4, light = 0xced0cb, joint = 0x686a6d, frame = 0x34383c
const blue = 0x82a7b3, dark = 0x242a31, sill = 0x9b968a

function cladding(f, a, b, y, h, count, rows) {
  f.box(a, y, -0.31, b, h, 0.431, joint)
  for (let i = 0; i < count; i++) {
    const x = a + i * (b - a) / count
    for (let j = 0; j < rows; j++) {
      const t = y + j * (h - y) / rows
      panel(f, x + 0.009, t + 0.01, x + (b - a) / count - 0.009, t + (h - y) / rows - 0.01, 0.445, light)
    }
  }
}

// The middle panes sit forward of the blue glass but behind black sash edges.
function stripSash(f, l, r) {
  const stile = [0.064, -0.052, dark]
  sashFrame(f, l + 0.036, 2.24, r - 0.036, 3.06, {
    stiles: stile, rails: stile, inset: stile[0], at: [2.24, 2.996],
  })
  rectReveal(f, l + 0.1, 2.304, r - 0.1, 2.996, { from: -0.052, to: -0.133, color: frame })
  panel(f, l + 0.1, 2.304, r - 0.1, 2.996, -0.133, 0x587180, 9.25)
}

// Only the 194th Street wing has undivided blue lights before the sash run.
function ribbon(f, a, b, { start = a, end = b, plain = 0, count }) {
  const { box } = f
  box(a, -0.56, -0.43, b, 0.34, -0.03, sill)
  box(a, 3.68, -0.43, b, 4.19, 0.122, metal)
  box(a - 0.03, 4.12, -0.43, b + 0.03, 4.22, 0.161, light)
  if (end < b) box(end, 0.34, -0.43, b, 3.68, 0.011, metal)
  const seam = i => i < 0 ? start + i * (start - a) / plain : start + i * (end - start) / count
  for (let i = -plain; i <= count; i++) {
    const x = seam(i)
    box(x - 0.038, 0.34, -0.205, x + 0.038, 3.68, -0.039, joint)
    if (i === count) break
    const r = seam(i + 1)
    panel(f, x, 0.34, r, 3.68, -0.176, blue, i % 3 === 0 ? 9.25 : 9.375)
    if (i >= 0) stripSash(f, x, r)
    if (i > -plain) panel(f, x - 0.015, 3.68, x + 0.015, 4.12, 0.14, joint)
  }
  for (const y of [2.2, 3.1]) box(start, y - 0.044, -0.16, end, y + 0.044, -0.022, frame)
}

function corner(f, a, l, r, b, side) {
  const { box } = f
  cladding(f, a, b, 3.4, 4.38, side ? 3 : 6, 1)
  box(a, 4.38, -0.4, b, 4.44, 0.474, joint)
  cladding(f, a, b, -0.18, 1.171, side ? 3 : 6, 2)
  box(a, -0.6, -0.28, b, -0.18, 0.41, frame)
  const start = side ? r : a, end = side ? b : l
  cladding(f, start, end, 1.17, 3.4, side ? 2 : 3, 3)
  box(l, 1.16, -0.21, r, 1.239, 0.499, sill)
  panel(f, l, 1.239, r, 3.4, 0.334, blue, 9.375)
  const x = side ? r : l
  box(x - 0.034, 1.216, 0.219, x + 0.034, 3.4, 0.446, frame)
  if (side) box(l, 1.233, 0.321, l + 0.069, 3.4, 0.41, joint)
}

function sign(f, a, b) {
  f.box(a, 2.36, 0.4, b, 2.922, 0.503, frame)
  lettering(f, 'QUEENS LIBRARY', (a + b) / 2, 2.49, 0.522, b - 1.12 - a, 0.323, 0xf1eee2, 1, 0)
}

function entry(f) {
  const { box, face } = f
  box(18.1, -0.48, -0.5, 21.74, 0.165, 1.98, sill)
  box(18.1, 0.165, -0.45, 19.57, 3.125, 0.049, joint)
  box(19.57, 0.165, -0.46, 21.74, 3.125, -0.24, dark)
  panel(f, 19.58, 0.238, 21.72, 2.863, -0.187, dark, 9.25)
  for (const x of [19.58, 20.65, 21.72]) box(x - 0.06, 0.167, -0.209, x + 0.06, 2.866, -0.105, metal)
  for (const y of [0.245, 1.114, 2.438, 2.87]) box(19.57, y - 0.053, -0.209, 21.74, y + 0.053, -0.088, light)
  for (const x of [20.48, 20.82]) box(x - 0.021, 0.92, -0.123, x + 0.021, 1.34, -0.008, light)
  box(18.52, 3.061, -4.4, 21.74, 3.71, 2.46, dark)
  box(18.4, 3.052, -0.08, 21.79, 3.159, 2.56, frame)
  box(18.49, 3.64, -4.39, 19.36, 5.251, 0.143, frame)
  box(18.49, 3.7, -0.22, 21.74, 4.09, -0.018, dark)
  const edge = (x, h) => [[x, h - 0.19, 0.33], [x, h - 0.19, 1.96], [x, h, 1.96], [x, h, 0.33]]
  const p = edge(21.74, 0.165), q = edge(29.576, 0)
  for (let i = 0; i < 4; i++) face([p[i], q[i], q[(i + 1) % 4], p[(i + 1) % 4]], sill)
  for (const z of [0.56, 1.92]) rampRail(f, z)
}

// A continuous handrail curves back into the lower rail at the low end.
function rampRail({ box, face }, z) {
  for (let i = 0; i <= 6; i++) {
    const x = 21.74 + i * 1.306, h = 0.165 - i * 0.0275
    box(x - 0.023, h, z - 0.023, x + 0.023, h + 0.97, z + 0.023, joint)
  }
  function section(x, h, angle) {
    const point = (r, d) => [x + r * Math.sin(angle), h + 0.76 + r * Math.cos(angle), z + d]
    return [point(0.18, -0.03), point(0.18, 0.03), point(0.24, 0.03), point(0.24, -0.03)]
  }
  let a = section(21.74, 0.165, 0)
  face(a, light)
  function extend(b) {
    for (let i = 0; i < 4; i++) face([a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]], i % 2 ? joint : light)
    a = b
  }
  for (let i = 0; i <= 6; i++) extend(section(29.576, 0, i * Math.PI / 6))
  extend(section(21.74, 0.165, Math.PI))
  face(a.reverse(), light)
}

function screen({ box }) {
  box(20.85, 4.058, -10.76, 24.59, 6.06, -7.28, joint)
  for (const d of [6.21, 11.55]) {
    box(18.8, 4.064, -d - 0.154, 26, 6.49, -d + 0.154, dark)
    for (let i = 0; i <= 5; i++) box(18.72 + i * 1.44, 4.064, -d - 0.25, 18.88 + i * 1.44, 6.57, -d + 0.25, light)
  }
  for (const x of [18.8, 26]) {
    box(x - 0.154, 4.064, -11.55, x + 0.154, 6.49, -6.21, dark)
    for (let i = 1; i < 4; i++) box(x - 0.25, 4.064, -11.63 + i * 1.335, x + 0.25, 6.57, -11.47 + i * 1.335, metal)
  }
  for (let i = 0; i < 7; i++) {
    const h = 6.57 - i * 0.36
    for (const d of [6.21, 11.55]) box(18.6, h - 0.245, -d - 0.22, 26.2, h, -d + 0.22, light)
    for (const x of [18.8, 26]) box(x - 0.22, h - 0.245, -11.37, x + 0.22, h, -6.4, metal)
  }
}

export function draw(m, { ring: [a, b, c, d] }) {
  const east = rowFrame(m, a, b, -0.68), north = rowFrame(m, b, c, -0.68)
  const { box, length: w } = east
  // The north edge toes in by 0.14 m. Clear even the recessed blue glass
  // at its far end; a square backing just 0.23 m in masks the ribbon.
  box(0.014, -0.593, -26.69, w - 0.36, 4.075, -0.334, metal)
  for (const f of [rowFrame(m, c, d, -0.68), rowFrame(m, d, a, -0.68)]) {
    f.box(0, -0.59, -0.38, f.length, 4.143, 0, metal)
    f.box(0, 4.127, -0.409, f.length, 4.229, 0.047, joint)
  }
  ribbon(east, 0, 18.115, { start: 7, plain: 4, count: 9 })
  ribbon(north, 12.98, north.length, { end: 25.23, count: 10 })
  entry(east)
  corner(east, 21.74, 26.42, w + 0.339, w + 0.471, false)
  corner(north, -0.334, -0.334, 1.65, 4.61, true)
  sign(east, 21.715, 26.412)
  north.box(4.606, -0.51, -0.45, 12.98, 4.156, 0.011, metal)
  north.box(4.606, 3.745, -0.45, 12.98, 4.226, 0.183, light)
  north.box(4.606, 2.36, -0.07, 12.98, 2.9, 0.404, joint)
  sign(north, 7.124, 12.98)
  screen(east)
}
