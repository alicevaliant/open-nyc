import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'

function shell(batch, ring, roof) {
  const grade = -0.68
  const top = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  batch.flat(top, roof + grade, 0x898682, 5)
  for (let i = 0; i < 4; i++) {
    // The close-up does not show the upper windows. Keep procedural bays
    // with the city's floor count on all unfitted walls.
    const [x, z] = top[i], [u, v] = top[(i + 1) % 4]
    const plan = wallPlan(Math.hypot(x - u, z - v), roof + grade, 1, 0, 10, 1958)
    const a = plan.left, b = a + plan.bays
    const low = i === 0 ? 5.76 + grade : -2
    function vertex(x, y, z, phase) {
      return batch.vertex(x, y, z, wall, [1, 0.86, 0.84, 0.92][i], plan.code, phase)
    }
    batch.quad(vertex(x, low, z, a), vertex(u, low, v, b),
      vertex(u, roof + grade, v, b), vertex(x, roof + grade, z, a))
  }
  const f = rowFrame(batch, ring[0], ring[1], grade)
  // The original upper parts start at world y=39. Close the short gap from
  // measured roof to that level without extruding a second rooftop stack.
  for (const [l, r, d] of [[1.7, 7.63, 10.86], [7.63, 22.94, 7.58], [22.94, 28.68, 10.95]]) {
    f.box(l, roof - 0.02, -24.5, r, 39 - grade + 0.01, -d, wall)
  }
  return f
}

const wall = 0xd6cfc0, tile = 0xe3bc54, pearl = 0xeae4d8, grout = 0xcbc1ae
const metal = 0xa5a6a5, satin = 0xced0ce, black = 0x292633, bevel = 0x626168
const glass = 0x475c68, smoked = 0x343f48

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function courses(f, l, r, bottom, n, color, joint) {
  const pitch = 0.082
  panel(f, l, bottom, r, bottom + pitch * n, 0, color)
  for (let i = 0; i < n; i++) {
    const y = bottom + i * pitch
    panel(f, l, y, r, y + 0.007, 0.006, joint)
    // Only resolve individual joints near the entry.
    const edge = Math.min(27, r) - 0.01
    for (let x = Math.max(l, 11.6) + (i % 2) * 0.127; x < edge; x += 0.254) {
      panel(f, x, y + 0.007, x + 0.007, y + pitch, 0.006, joint)
    }
  }
}

function flank(f, l, r) {
  f.box(l, -0.5, -0.09, r, 0.1, 0.036, black)
  courses(f, l, r, 0.1, 32, tile, 0xb79858)
  f.box(l, 2.724, -0.04, r, 2.79, 0.057, bevel)
  panel(f, l, 2.79, r, 3.89, 0, glass, 9.375)
  for (let i = 1; i < 5; i++) {
    const x = l + (r - l) * i / 5
    f.box(x - 0.028, 2.79, -0.03, x + 0.028, 3.89, 0.04, bevel)
  }
  // Pale vertical blinds in the first right-hand pane.
  if (l > 23) for (let i = 0; i < 10; i++) {
    const x = l + 0.025 + i * 0.136
    panel(f, x, 2.83, x + 0.128, 3.83, 0.022, 0xc5bca8)
  }
}

// Two leaves stand ajar in the photograph. Recess the vestibule behind
// them; the narrow lights, side doors and their push bars stay in plane.
function leaf(f, l, r, bottom, z0, z1) {
  const at = x => z0 + (z1 - z0) * (x - l) / (r - l)
  function strip(a, b, y, h, gap, color, kind = 0) {
    const za = at(a) + gap, zb = at(b) + gap
    f.face([[a, y, za], [b, y, zb], [b, h, zb], [a, h, za]], color, kind)
  }
  strip(l, r, bottom, 2.15, 0, metal)
  strip(l + 0.087, r - 0.087, z0 === z1 ? 0.32 : 0.13, 2.04, 0.013, smoked, 9.375)
  strip(l + 0.081, r - 0.081, 1.04, 1.101, 0.052, satin)
  if (z0 !== z1) {
    for (const h of [0.73, 1.46]) strip(l + 0.07, r - 0.07, h, h + 0.026, 0.025, metal)
  }
}

function entrance(f, l, r) {
  f.box(l, -0.5, -1.25, r, 0.008, 0.025, bevel)
  f.box(l, 0, -1.35, r, 3.91, -1.23, black)
  for (const x of [l, r - 0.06]) f.box(x, 0, -1.25, x + 0.06, 3.9, 0, bevel)
  f.box(l, 2.17, -1.24, r, 2.425, 0.065, metal)
  f.box(l, 2.385, 0.063, r, 2.425, 0.077, satin)
  const dividers = [l, 17.6, 18.98, 20.36, 21.79, r]
  for (let i = 1; i < dividers.length; i++) {
    const a = dividers[i - 1], b = dividers[i]
    panel(f, a, 2.425, b, 3.88, -0.042, [0, 0x585757, 0x605d5c, 0x696362, 0x786d5f, 0x8e7c61][i], 9.375)
    f.box(a, 2.425, -0.09, a + 0.069, 3.88, 0.051, bevel)
    f.box(a + 0.012, 2.425, 0.05, a + 0.04, 3.88, 0.058, metal)
  }
  panel(f, l, 2.15, r, 2.17, 0, black)
  for (const [a, b] of [[17.33, 17.82], [19.04, 20.36], [21.69, 22.06]]) {
    panel(f, a, 0.04, b, 2.17, -0.026, smoked, 9.375)
    for (const x of [a, b - 0.062]) f.box(x, 0, -0.07, x + 0.062, 2.17, 0.057, metal)
    f.box(a, 0, -0.064, b, 0.094, 0.056, metal)
  }
  f.box(20.36, 0.04, -0.18, 20.5, 2.17, 0.034, bevel)
  leaf(f, l, 17.33, 0.02, 0.036, 0.036)
  leaf(f, 17.82, 18.96, 0.04, 0.025, -0.57)
  leaf(f, 20.5, 21.69, 0.04, -0.51, 0.018)
  leaf(f, 22.06, r, 0.01, 0.038, 0.038)
  for (const x of [22.16, 17.22]) {
    f.box(x, 0.9, 0.04, x + 0.034, 1.32, 0.104, satin)
  }
  for (const x of [17.74, 18.96, 20.36, 21.69]) {
    f.box(x, 0, -1.24, x + 0.078, 2.17, 0.012, bevel)
  }
}

export function draw(batch, { ring, fit }) {
  const f = shell(batch, ring, fit.roof)
  const [l, r] = fit.opening
  const ends = [0, 7.86, 15.72, 23.58, f.length]
  for (const x of ends) {
    const a = Math.max(0, x - 0.41), b = Math.min(f.length, x + 0.41)
    f.box(a, -0.5, -0.22, b, 4.24, 0.24, black)
    f.box(a, 0.055, 0.22, b, 0.115, 0.25, bevel)
    f.box(a, 4.21, 0, b, 5.78, 0.17, metal)
    f.box(a + 0.06, 4.21, 0.14, a + 0.115, 5.78, 0.21, satin)
  }
  flank(f, 0.4, 7.46)
  flank(f, 8.25, l)
  flank(f, r, f.length - 0.4)
  entrance(f, l, r)
  // Narrow return between stone piers and metal jambs, not yellow infill.
  for (const [a, b] of [[15.98, l], [r, 23.28]]) {
    f.box(a, 0, -0.15, b, 3.89, 0.089, bevel)
    f.box(a + 0.075, 0, 0.08, b - 0.075, 3.89, 0.101, metal)
  }
  f.box(0, 3.88, -0.13, f.length, 4.53, 0.14, metal)
  f.box(0, 4.13, 0.13, f.length, 4.19, 0.17, bevel)
  f.box(l - 0.09, 4.19, 0.13, r + 0.09, 4.53, 0.176, satin)
  courses(f, 0, f.length, 4.53, 15, pearl, grout)
}
