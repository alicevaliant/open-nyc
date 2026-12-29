import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// West 21st Street. x runs along the street, positive z projects out.
const cream = 0xe6dfd4, pearl = 0xf5eee2, limestone = 0xcac4bb, seam = 0x958d84
const plinth = 0x87848a, brick = 0xbdb3ab, recess = 0x655c5a, shade = 0x28272b
const bronze = 0x355157, patina = 0x60807b, glass = 0x3c505b, steel = 0x434550
const lights = [[5.27, 11.02], [13.14, 18.86], [20.98, 26.73]]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function mass(f, ring, roof) {
  const { face, box, length: w } = f
  const [a, b, c, d] = ring
  const s = TILE / 4096
  const u = (b[0] - a[0]) * s / w, v = (b[1] - a[1]) * s / w
  function side(p, x, depth, y) {
    const dx = (p[0] - a[0]) * s, dz = (p[1] - a[1]) * s
    const t = depth === null ? 1 : depth / (v * dx - u * dz)
    return [x + t * (dx * u + dz * v - x), y, t * (u * dz - v * dx)]
  }
  const sections = roof.map(([depth, h]) => [side(d, 0, depth, h), side(c, w, depth, h)])
  const foot = ([x, , z]) => [x, -0.46, z]
  const wall = (l, r) => face([foot(l), foot(r), r, l], 0x9b8678)
  for (let i = 1; i < sections.length; i++) {
    const [l, r] = sections[i - 1], [L, R] = sections[i]
    face([l, r, R, L], 0x736f6c)
    wall(L, l)
    wall(r, R)
  }
  wall(...sections.at(-1))
  panel(f, 0, -0.46, w, 46.92, -0.68, recess)
  box(0, -0.46, -0.67, w, 0, -0.01, plinth)
  box(0, 46.54, -0.73, w, 47.36, 0.09, brick)
  box(0, 47.36, -0.8, w, 47.51, 0.15, limestone)

  // Two high lobes at the ends of the street edge. Approximate their
  // rounded falls with a series of inset rectangular sections.
  for (const x of [2.69, w - 2.69]) {
    const band = (r, y) => [[x-r,y,-2.6+r], [x+r,y,-2.6+r], [x+r,y,-2.6-r], [x-r,y,-2.6-r]]
    let prev = band(2.58, 46.54)
    for (const [r, h] of [[2.58, 48.1], [1.94, 49.24], [0.85, 49.84]]) {
      const next = band(r, h)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([prev[i], prev[j], next[j], next[i]], h === 48.1 ? brick : steel, 0, 1 - i * 0.08)
      }
      prev = next
    }
    face(prev, steel)
  }
  for (const [x, z, r, d, h] of [[27.29,19.4,31.73,26.2,50.56], [4.3,20.52,12.83,25.55,50.89],
    [0.22,8.2,2.47,12.7,50.3], [30.4,9.7,31.8,13.8,50.96], [14.5,8.6,17.72,11.3,47.01], [14.5,15.6,17.72,17.84,47.05]])
    box(x, 46.35, -d, r, h, -z, h < 48 ? steel : 0x93837a)
  // Only the compact elevated cluster and its falloff are measured.
  const at = (i, r, h) => [8.33 + r * Math.cos(i * Math.PI / 8), h, -23.42 + r * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    face([at(i,2.04,50.89), at(i+1,2.04,50.89), at(i+1,2.04,56.05), at(i,2.04,56.05)], 0x86654e, 0, 0.88 + 0.15 * Math.sin(i * Math.PI / 8))
    face([at(i,2.1,56.05), at(i+1,2.1,56.05), at(0,0,56.96)], steel)
  }
}

// Short, deep end portals: recessed paired leaves, plain tablet and two
// shaped brackets. No lettering or tenant graphics.
function portal(f, x) {
  const { box } = f
  const l = x - 1.39, r = x + 1.39
  panel(f, l, 0, r, 13.1, -0.53, shade)
  for (const k of [-1, 1]) {
    const a = x + k * 0.5
    box(a - 0.495, 0, -0.58, a + 0.495, 2.57, -0.49, 0x242427)
    panel(f, a - 0.395, 0.38, a + 0.395, 2.42, -0.45, 0x283339, 9.375)
    box(a - k * 0.34 - 0.025, 0.89, -0.45, a - k * 0.34 + 0.025, 1.39, -0.355, 0xaa906b)
    const p = x + k * 1.195
    box(p - 0.195, 0, -0.61, p + 0.195, 3.09, 0.065, limestone)
    const q = x + k * 1.11
    for (const [b,t,h] of [[3.5,3.63,0.24], [3.63,3.86,0.17], [3.86,4.04,0.26], [4.04,4.21,0.42]])
      box(q - 0.155, b, -0.49, q + 0.155, t, h, cream)
  }
  box(l, 3.09, -0.6, r, 3.5, 0.065, limestone)
  box(l, 4.21, -0.48, r, 5.54, 0.47, cream)
  panel(f, l + 0.12, 4.35, r - 0.12, 5.4, 0.482, seam)
  panel(f, l + 0.165, 4.4, r - 0.165, 5.35, 0.51, limestone)
  box(l - 0.035, 5.54, -0.54, r + 0.035, 5.66, 0.54, pearl)
  for (const a of [l, r - 0.115]) box(a, 5.66, -0.55, a + 0.115, 12.11, -0.24, bronze)
  for (let i = 0; i < 14; i++) box(l, 7.7 + i * 0.14, -0.46, r, 7.75 + i * 0.14, -0.28, bronze)
  for (const y of [6.21, 9.73, 11.8]) box(l, y, -0.5, r, y + 0.19, -0.18, patina)
  box(l, 12.07, -0.64, r, 13.1, 0, brick)
}

function fan(f, x, y, r, rise) {
  const point = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 16), y + rise * radius * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    const a = point(i, r, 0.25), b = point(i + 1, r, 0.25)
    const c = point(i, r + 0.075, 0.37), d = point(i + 1, r + 0.075, 0.37)
    f.face([a, b, c], limestone)
    f.face([c, b, d], pearl)
    const rib = point(i + 0.5, r * 0.94, 0.31 + 0.045 * (i % 2))
    f.face([a, rib, [x, y, 0.32]], i % 2 ? seam : limestone)
    f.face([rib, b, [x, y, 0.32]], i % 2 ? pearl : cream)
  }
}

function pier(f, l, r, ornamental) {
  const { box } = f, x = (l + r) / 2, radius = Math.min((r - l) / 2 - 0.08, 0.72)
  // Recess the portions behind the retained shop's 7.5 m wide frame.
  const end = r < 11.5 || l > 19.55
  const base = end ? 0 : 4.36
  if (end) {
    box(l, 0, -0.63, r, 0.74, 0.12, plinth)
    box(l, 0.74, -0.63, r, 3.49, 0.03, limestone)
    box(l, 3.49, -0.63, r, 4.36, 0.06, cream)
  } else {
    box(l, 0, -0.63, r, 4.36, -0.01, limestone)
  }
  box(l, 4.36, -0.61, r, 8.89, 0.06, cream)
  box(l, 8.89, -0.61, r, 13.1, 0.045, brick)
  if (ornamental) {
    box(x - radius, 8.77, 0, x + radius, 10.04, 0.16, cream)
    box(x - radius - 0.055, 9.74, 0.09, x + radius + 0.055, 10.1, 0.33, limestone)
    fan(f, x, 10.1, radius - 0.046, r - l < 1.4 ? 1.56 : 1.06)
  }
  for (const k of [-1, 1]) {
    const a = x + k * radius * 0.26
    const y = Math.max(3.9, base)
    panel(f, a - 0.065, y, a + 0.065, 8.12, 0.079, seam)
    box(a - 0.05, y, 0.07, a + 0.026, 8.05, 0.127, pearl)
    f.face([[a - 0.065, 8.12, 0.08], [a + 0.065, 8.12, 0.08], [a, 8.24, 0.08]], recess)
  }
}

function arch(f, l, r) {
  const at = (i, offset, z) => {
    const u = i / 8 - 1
    return [(l + r) / 2 + u * (r - l) / 2, 11.73 + 0.61 * (1 - u * u) + offset, z]
  }
  for (let i = 0; i < 16; i++) {
    const a = at(i, 0, -0.37), b = at(i + 1, 0, -0.37)
    f.face([[a[0], 11.59, -0.37], [b[0], 11.59, -0.37], b, a], glass, 9.375)
    f.face([a, b, at(i+1,0,0.14), at(i,0,0.14)], seam)
    for (const [lo, hi, z, color] of [[0,0.14,0.14,limestone], [0.14,0.24,0.17,recess], [0.24,0.63,0.22,i % 2 ? pearl : limestone]])
      f.face([at(i,lo,z), at(i+1,lo,z), at(i+1,hi,z), at(i,hi,z)], color)
    f.face([at(i,0.63,0.22), at(i+1,0.63,0.22), at(i+1,0.63,0), at(i,0.63,0)], cream)
    f.face([at(i,0.63,0), at(i+1,0.63,0), [b[0],13.1,0], [a[0],13.1,0]], brick)
  }
  panel(f, l, 8.91, r, 11.59, -0.37, 0x647578, 9.375)
  f.box(l, 11.43, -0.39, r, 11.59, -0.22, bronze)
  for (const t of [0.02, 0.33, 0.67, 0.98]) {
    const x = l + t * (r - l)
    f.box(x - 0.07, 8.88, -0.41, x + 0.07, 11.55, -0.19, patina)
  }
}

function bay(f, l, r, center) {
  const outline = [[l,-0.26], [l+1.35,0.29], [r-1.35,0.29], [r,-0.26]]
  // Fold the two outer panes back to the jambs and cap them in metal.
  for (let j = 0; j < 3; j++) {
    const [a, z] = outline[j], [b, d] = outline[j + 1]
    function strip(base, top, offset, color, kind = 0) {
      f.face([[a,base,z+offset], [b,base,d+offset], [b,top,d+offset], [a,top,z+offset]], color, kind)
    }
    if (!center) {
      strip(0, 0.54, 0, plinth)
      strip(0.54, 4.36, 0, glass, 9.375)
      for (const y of [0.54, 3.03, 4.24]) strip(y, y + 0.084, 0.055, shade)
    }
    strip(4.36, 5.59, 0.02, 0x302e36)
    strip(5.59, 8.53, 0, 0x485f65, 9.375)
    if (j !== 1) strip(6.17, 6.29, 0.05, patina)
    for (const [lo, hi, off, color] of [[5.59,5.72,0.069,patina], [8.45,8.62,0.06,bronze], [8.62,8.72,0.13,patina], [8.72,8.81,0.18,bronze]])
      strip(lo, hi, off, color)
    f.face([[a,8.81,z+0.18],[b,8.81,d+0.18],[b,9.1,-0.39],[a,9.1,-0.39]], patina)
    if (j === 1) for (const at of [1/3, 2/3]) {
      const p = a + (b - a) * at
      f.box(p - 0.034, 5.7, z - 0.03, p + 0.034, 8.49, z + 0.06, patina)
    }
  }
  for (const [x, z] of outline) {
    if (!center) f.box(x - 0.043, 0, z - 0.06, x + 0.043, 4.36, z + 0.06, shade)
    f.box(x - 0.071, 5.59, z - 0.085, x + 0.071, 8.58, z + 0.08, patina)
  }
  if (center) f.box(l, 0, -0.59, r, 4.36, -0.016, shade)
  arch(f, l, r)
}

// Only the first rows of triplets are visible. Repeat their proportions
// conservatively above the crop rather than claim a surveyed top floor.
function loft(f) {
  const bays = [[1.47,3.96], ...lights, [28.04,30.53]]
  let left = 0
  for (const [l, r] of bays) {
    f.box(left, 13.1, -0.61, l, 46.54, 0.05, brick)
    left = r
    const n = r-l > 3 ? 3 : 1, step = (r-l) / n
    for (let j = 0; j < n; j++) {
      const x = l + j * step
      f.box(x, 13.1, -0.57, x + 0.34, 46.54, -0.04, brick)
      for (let i = 0; i < 9; i++) {
        const y = 13.1 + i * 3.68, a = x + 0.34, b = x + step - 0.08
        panel(f, a, y, b, y + 2.78, -0.32, i % 3 ? glass : 0x47555c, 9.375)
        panel(f, a, y + 1.32, b, y + 1.42, -0.285, bronze)
        panel(f, a, y, b, y + 0.18, -0.265, bronze)
        f.box(a, y + 2.78, -0.35, x + step, y + 3.68, -0.06, limestone)
        panel(f, a, y + 3.01, x + step, y + 3.05, -0.043, seam)
      }
      f.box(x + step - 0.08, 13.1, -0.5, x + step, 46.54, -0.05, seam)
    }
    f.box(l, 46.22, -0.55, r, 46.54, 0.01, limestone)
  }
  f.box(left, 13.1, -0.61, f.length, 46.54, 0.05, brick)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, fit.roof)
  for (const [l, r] of [[0,1.32], [4.1,5.27], [11.02,13.14], [18.86,20.98], [26.73,27.9], [30.68,f.length]])
    pier(f, l, r, l > 0 && r < f.length)
  for (const x of [2.71, 29.29]) portal(f, x)
  for (const [i, [l, r]] of lights.entries()) bay(f, l, r, i === 1)
  loft(f)
}
