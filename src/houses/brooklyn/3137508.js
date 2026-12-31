import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { trimBands } from '../../kit/trim.js'

const sand = 0xd9bb8d, cream = 0xf2d7a9, gold = 0xc69559, joint = 0x8e694a
const shadow = 0x694931, metal = 0x5b534a, wood = 0x764518, glass = 0x323a41
const cx = 12.42, spring = 9

// The high roof is a spherical cap, not a barrel with rounded ends.
// Four shallower vaults run into it from the perimeter.
function roof(f) {
  const { face } = f
  const latitude = Math.acos((15 - 12.61) / 12.47)
  const globe = (i, j) => {
    const t = latitude * j / 16, a = Math.PI * i / 22
    const r = 12.47 * Math.sin(t)
    return [12.58 + r * Math.cos(a), 12.61 + 12.47 * Math.cos(t), -17.48 + r * Math.sin(a)]
  }
  for (let i = 0; i < 44; i++) {
    for (let j = 0; j < 16; j++) {
      const v = [globe(i, j), globe(i, j + 1), globe(i + 1, j + 1)]
      if (j > 0) v.push(globe(i + 1, j))
      face(v, 0x716f68, 0, 0.9 + 0.11 * Math.sin(i * Math.PI / 22))
    }
  }
  for (const [side, end, inner] of [[false, 0.12, 9], [false, 32.86, 26], [true, 0, 4.9], [true, 24.78, 20.2]]) {
    const arch = (i, a, floor = false) => {
      const t = (i / 24 - 0.5) * 2 * Math.acos(3.52 / 7.32)
      const x = 7.32 * Math.sin(t), y = floor ? 15 : 11.48 + 7.32 * Math.cos(t)
      return side ? [a, y, x - 17.48] : [12.46 + x, y, -a]
    }
    for (let i = 0; i < 24; i++) {
      face([arch(i, end), arch(i + 1, end), arch(i + 1, inner), arch(i, inner)], 0x77756e)
      if (i !== 23 && i !== 0) face([arch(i, end), arch(i + 1, end), arch(i + 1, end, true), arch(i, end, true)], sand)
      else face([arch(i, end), arch(i + 1, end), arch(i === 0 ? 1 : 23, end, true)], sand)
    }
  }
  face([[0, 15, -0.14], [f.length, 15, -0.14], [24.77, 15, -29.97], [-0.04, 15, -29.97]], metal)
  face([[5.47, 15, -29.97], [18.97, 15, -29.97], [18.99, 15, -32.9], [5.77, 15, -32.84]], metal)
}

// The masonry courses stop at the arch, then continue above the spring.
function ashlar(f) {
  const palette = [sand, 0xc6a47b, 0xe5c697, 0xd3ae80, 0xedc894, 0xcbac84]
  const row = (l, r, b, t, i, z = 0.021) => {
    let j = i
    for (let x = l; x < r - 0.06; j++) {
      const w = Math.min(r - x, 0.64 + (j * 13 + i * 17) % 11 * 0.066)
      panel(f, x + 0.013, b, x + w - 0.013, t - 0.024, z, palette[((i * 23 + j * 37 + i*j) % 89) % 6])
      x += w
    }
  }
  for (let i = 0; i < 43; i++) {
    const y = 2 + i * 0.32, t = y + 0.32
    // Outer returns show through the foliage beyond the tall pilasters.
    if (y < 15) {
      row(0, 2.6, y, Math.min(t, 15), i + 1, 0.075)
      row(22.24, f.length, y, Math.min(t, 15), i + 3, 0.075)
    }
    if (y >= 14.57) row(2.74, 22.1, y, t, i)
    else {
      const w = y <= spring ? 5.08 : 5.08 * Math.sqrt(1 - ((y - spring) / 5.57) ** 2)
      row(2.74, cx - w, y, t, i)
      row(cx + w, 22.1, y, t, i + 2)
    }
  }
  const height = x => 12.48 + Math.sqrt(6.7 ** 2 - (x - cx) ** 2)
  for (let i = 0; i < 10; i++) {
    const b = 15.76 + 0.32 * i, t = b + 0.32
    const w = Math.min(5.45, Math.sqrt(6.7 ** 2 - (t - 12.48) ** 2))
    row(cx - w, cx + w, b, t, i)
  }
  for (const x of [cx - 5.45, cx + 5.45])
    f.face([[x, 15.72, 0], [x, height(x), 0], [x, height(x), -0.35], [x, 15.72, -0.35]], sand)
  for (let i = 0; i < 32; i++) {
    const l = cx - 5.45 + 10.9 * i / 32, r = l + 10.9 / 32
    const p = (x, y, z) => [x, height(x) + y, z]
    f.face([[l, 15.72, 0], [r, 15.72, 0], p(r, 0, 0), p(l, 0, 0)], sand)
    f.face([p(l, -0.18, 0.08), p(r, -0.18, 0.08), p(r, 0, 0.08), p(l, 0, 0.08)], cream)
    f.face([p(l, 0, 0.08), p(r, 0, 0.08), p(r, 0, -0.35), p(l, 0, -0.35)], sand)
    f.face([[l, 15, -0.35], [r, 15, -0.35], p(r, 0, -0.35), p(l, 0, -0.35)], sand)
  }
}

function fan(f) {
  const point = (i, r, z) => [cx + Math.cos(i * Math.PI / 36) * r, spring + Math.sin(i * Math.PI / 36) * r * 1.08, z]
  const profile = [
    [5.1, 0.09, joint], [4.87, 0.18, sand], [4.71, 0.17, cream], [4.67, 0, shadow],
    [4.45, -0.04, gold], [4.42, 0.07, cream], [4.28, 0.11, sand], [4.17, -0.13, joint],
    [4.02, -0.16, gold], [3.94, -0.02, cream], [3.81, 0.03, sand], [3.67, -0.19, joint],
    [3.58, -0.29, shadow], [3.44, -0.22, cream], [3.26, -0.26, sand], [3.13, -0.46, joint],
    [3.02, -0.41, gold], [2.94, -0.31, cream], [2.79, -0.4, sand], [2.75, -0.55, shadow],
    [2.53, -0.55, 0x3b2a1d], [2.47, -0.47, cream], [2.47, -0.69, joint],
  ]
  for (let i = 0; i < 36; i++) {
    const a = point(i, 5.1, 0), b = point(i + 1, 5.1, 0)
    f.face([a, b, [b[0], 15.75, 0], [a[0], 15.75, 0]], joint)
    f.face([[cx, spring, -0.69], point(i, 2.47, -0.69), point(i + 1, 2.47, -0.69)], glass, 9.375)
    for (let j = 1; j < profile.length; j++) {
      const [r, z] = profile[j - 1], [t, d, color] = profile[j]
      f.face([point(i, r, z), point(i + 1, r, z), point(i + 1, t, d), point(i, t, d)], color, 0, j === 1 && i % 2 ? 0.84 : 1)
    }
    traceryBar(f, point(i, 2.54), point(i + 0.5, 2.73), 0.043, -0.45, cream)
    traceryBar(f, point(i + 0.5, 2.73), point(i + 1, 2.54), 0.043, -0.45, cream)
  }
  for (const s of [-1, 1]) {
    for (let j = 1; j <= 16; j++) {
      const [r, z] = profile[j - 1], [t, d, color] = profile[j]
      f.face([[cx + r*s, 2, z], [cx + t*s, 2, d], [cx + t*s, 9, d], [cx + r*s, 9, z]], color)
    }
    traceryBar(f, [cx + s * 0.79, 9.67], [cx + s * 1.22, 9.24], 0.044, -0.62, cream)
    traceryBar(f, [cx + s * 1, 9.46], [cx + s * 2.06, 9.46], 0.044, -0.62, cream)
    traceryBar(f, [cx + s * 2.06, 9.46], [cx + s * 2.43, 9.29], 0.044, -0.62, cream)
    // The side panes curve from the low crossbar to the upper oblique came.
    const edge = t => [cx + s * (2.06 - t * (0.28 + 0.52 * t)), 9.46 + 1.52 * t]
    const inner = t => {
      const a = (3 * t - 2) * Math.PI / 8
      return [cx + s * 1.36 * Math.cos(a), 10.46 + 1.36 * Math.sin(a)]
    }
    for (const curve of [inner, edge]) {
      for (let i = 0; i < 8; i++) traceryBar(f, curve(i / 8), curve((i + 1) / 8), 0.04, -0.63, sand)
    }
    traceryBar(f, [cx + s * 1.04, 10.89], [cx + s * 1.46, 11.06], 0.04, -0.62, cream)
    traceryBar(f, [cx + s * 1.11, 10.29], [cx + s * 1.35, 10.27], 0.04, -0.62, cream)
  }
  // Eight radial cames straddle the vertical and horizontal axes.
  const polar = (i, r) => [cx + Math.sin(i * Math.PI / 18) * r, 10.46 + Math.cos(i * Math.PI / 18) * r]
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * 4.5
    traceryBar(f, polar(a, 0.69), polar(a, 1.12), 0.04, -0.616, sand)
  }
  for (let i = 0; i < 36; i++) {
    for (const r of [0.69, 1.12]) traceryBar(f, polar(i, r), polar(i + 1, r), 0.035, -0.604, cream)
    if (i % 6 === 0) traceryBar(f, polar(i, 0.61), polar(i + 12, 0.61), 0.071, -0.59, 0xffeaa3)
  }
  // The arch border continues across the foot, in front of the glass.
  panel(f, cx - 2.75, 9, cx + 2.75, 9.23, -0.5, 0x3b2a1d)
  for (let i = 0; i < 24; i++) {
    const x = cx - 2.64 + i * 0.22
    traceryBar(f, [x, 9.03], [x + 0.11, 9.19], 0.046, -0.44, cream)
    traceryBar(f, [x + 0.11, 9.19], [x + 0.22, 9.03], 0.046, -0.44, cream)
  }
  trimBands(f, cx, cx, [
    [9.19, 9.26, 2.48, -0.7, -0.4, cream],
    [8.56, 9, 3.09, -0.88, -0.27, sand],
    [8.86, 9.01, 2.81, -0.58, -0.19, cream],
  ])
}

function arcade(f) {
  const { box, face } = f
  box(cx - 3.05, 5.08, -1.31, cx + 3.05, 8.56, -0.94, sand)
  trimBands(f, cx - 3.06, cx + 3.06, [
    [5.12, 5.37, 0, -1.32, -0.66, gold],
    [5.78, 6.03, 0, -1.29, -0.71, cream],
  ])
  for (const c of [cx - 1.96, cx, cx + 1.96]) {
    panel(f, c - 0.84, 7.56, c + 0.84, 8.43, -0.92, 0xb59972)
    box(c - 0.84, 8.36, -0.95, c + 0.84, 8.56, -0.64, sand)
    for (const s of [-1, 1]) {
      const x = c + s * 0.418
      panel(f, x - 0.345, 6.03, x + 0.345, 7.56, -0.88, 0x957b57)
      const arc = (i, r, z) => [x + r * Math.cos(i * Math.PI / 10), 7.56 + r * Math.sin(i * Math.PI / 10), z]
      for (let i = 0; i < 10; i++) {
        face([[x, 7.56, -0.88], arc(i, 0.345, -0.88), arc(i + 1, 0.345, -0.88)], 0x957b57)
        face([arc(i, 0.345, -0.9), arc(i + 1, 0.345, -0.9), arc(i + 1, 0.345, -0.71), arc(i, 0.345, -0.71)], shadow)
        face([arc(i, 0.345, -0.71), arc(i + 1, 0.345, -0.71), arc(i + 1, 0.415, -0.71), arc(i, 0.415, -0.71)], cream)
      }
      for (let i = 1; i <= 7; i++) panel(f, x - 0.345, 6.03 + 0.2*i, x + 0.345, 6.055 + 0.2*i, -0.85, joint)
    }
    box(c - 0.065, 6.03, -0.96, c + 0.065, 7.6, -0.69, cream)
    // A short faceted drop hangs between the paired arch heads.
    const tip = [c, 7.82, -0.74], arris = [c, 8.36, -0.58]
    for (const s of [-1, 1]) {
      const shoulder = [c + s * 0.15, 8.14, -0.76]
      face([tip, shoulder, arris], cream, 0, s < 0 ? 1 : 0.85)
      face([shoulder, [c + s * 0.11, 8.36, -0.87], arris], sand)
    }
  }
  for (const c of [cx - 2.94, cx - 0.98, cx + 0.98, cx + 2.94]) {
    box(c - 0.14, 2.38, -1.36, c + 0.14, 8.56, -0.74, sand)
    box(c - 0.08, 2.46, -0.87, c + 0.08, 8.56, -0.66, cream)
  }
  // The middle door has a pitched hood that rises into the arcade sill.
  face([[cx - 1.25, 5.37, -0.635], [cx + 1.25, 5.37, -0.635], [cx, 5.98, -0.635]], sand)
  for (const s of [-1, 1]) {
    rakeBands(f, [cx + s * 1.25, 5.37], [cx, 5.98], [
      [-0.07, 0.025, -0.54, gold], [0.025, 0.105, -0.49, cream],
    ], { back: -0.74 })
  }
}

function doors(f, x, y, z) {
  f.box(x - 0.84, y, z - 0.19, x + 0.84, y + 2.6, z, shadow)
  for (const s of [-1, 1]) {
    const a = x + s * 0.41
    f.box(a - 0.39, y + 0.03, z - 0.01, a + 0.39, y + 2.55, z + 0.04, wood)
    for (let i = 0; i < 4; i++) {
      const b = y + 0.135 + i * 0.6
      panel(f, a - 0.323, b, a + 0.323, b + 0.464, z + 0.056, shadow)
      panel(f, a - 0.29, b + 0.034, a + 0.29, b + 0.43, z + 0.075, 0x895623)
    }
    const c = x + s * 0.09
    f.box(c - 0.023, y + 0.91, z + 0.02, c + 0.023, y + 1.34, z + 0.154, metal)
  }
}

function steps(f) {
  const { box, face } = f
  for (let i = 0; i < 11; i++) {
    const z = 3.75 - i * 0.266, y = 1.61 * (i + 1) / 11
    box(3.34, -0.38, z - 0.269, 21.5, y, z, sand)
    box(3.34, y - 0.05, z - 0.045, 21.5, y, z + 0.03, cream)
  }
  box(3.34, -0.38, -1.43, 21.5, 1.61, 0.824, sand)
  for (let i = 0; i < 5; i++) {
    const z = 0.81 - i * 0.257, y = 1.61 + (i + 1) * 0.174
    box(cx - 4.18, 1.6, z - 0.261, cx + 4.18, y, z, cream)
  }
  box(cx - 4.18, 1.6, -1.4, cx + 4.18, 2.48, -0.47, sand)
  for (const s of [-1, 1]) {
    const c = cx + s * 5.15
    box(c - 0.57, 1.61, 0, c + 0.57, 2.24, 1.13, sand)
    box(c - 0.63, 2.21, -0.03, c + 0.63, 2.34, 1.18, cream)
    box(c - 0.041, 2.34, 0.63, c + 0.041, 4.26, 0.71, metal)
    box(c - 0.13, 4.16, 0.51, c + 0.13, 4.48, 0.82, joint)
    box(c - 0.17, 4.48, 0.48, c + 0.17, 4.55, 0.85, metal)
  }
  for (const x of [cx - 3.07, cx - 1, cx + 1, cx + 3.07]) {
    for (const z of [-0.41, 0.77, 2.18, 3.66]) {
      const h = 0.95 + 0.573 * (3.75 - z)
      box(x - 0.022, h - 1.02, z - 0.022, x + 0.022, h, z + 0.022, metal)
    }
    for (const j of [-1, 1]) {
      const u = x + j * 0.023
      face([[u, 3.36, -0.45], [u, 0.95, 3.75], [u, 1.01, 3.75], [u, 3.42, -0.45]], metal)
    }
    face([[x - 0.023, 3.42, -0.45], [x - 0.023, 1.01, 3.75], [x + 0.023, 1.01, 3.75], [x + 0.023, 3.42, -0.45]], metal)
  }
}

function elevation(f) {
  const { box } = f
  for (const [l, r] of [[0, cx - 5.1], [cx + 5.1, f.length]]) {
    box(l, -0.42, -0.37, r, 2, 0.066, sand)
    box(l, 2, -0.37, r, 15, 0, joint)
  }
  for (const s of [-1, 1]) {
    const a = cx + s * 9.62, c = cx + s * 7.43
    const l = s < 0 ? 0 : a, r = s < 0 ? a : f.length
    box(l, 2, -0.05, r, 15.12, 0.05, joint)
    box(l, 14.96, -0.08, r, 15.12, 0.14, cream)
    box(l, 11.97, -0.08, r, 12.2, 0.16, cream)
    box(a - 0.24, 0, -0.36, a + 0.24, 15.81, 0.29, sand)
    box(a - 0.105, 1.82, 0.27, a + 0.105, 15.65, 0.34, cream)
    const x = cx + s * 5.45
    corniceBands(f, Math.min(x, a), Math.max(x, a), 15, [
      [15.64, -0.4, 0, joint], [15.79, -0.49, 0.129, cream],
    ])
    doors(f, c, 1.61, 0.09)
    for (const j of [-1, 1]) {
      const p = c + j * 0.93
      box(p - 0.085, 1.61, 0, p + 0.085, 4.49, 0.25, sand)
    }
    // The shoulder course stops against the wood, below the divided transom.
    for (const [left, right] of [[c - 2.18, c - 0.84], [c + 0.84, c + 2.18]])
      box(left, 3.16, 0, right, 3.47, 0.31, cream)
    panel(f, c - 0.84, 4.21, c + 0.84, 4.49, 0.12, glass)
    for (let i = -3; i <= 3; i++) {
      const x = c + 0.21 * i
      panel(f, x - 0.022, 4.21, x + 0.022, 4.49, 0.152, wood)
    }
    box(c - 1.03, 4.49, 0, c + 1.03, 4.64, 0.27, cream)
    box(cx + 4.1*s - 0.94, -0.41, -1.4, cx + 4.1*s + 0.94, 2, 0.25, sand)
    box(cx + 3.17*s - 0.2, 2, -1.43, cx + 3.17*s + 0.2, 8.98, -0.41, sand)
  }
  doors(f, 1.46, 0.33, 0.12)
  box(0, -0.38, 0, 2.84, 0.33, 1.26, sand)
  box(0, -0.38, 1.26, 2.84, 0.165, 1.58, cream)
  // Backing inside the reveals and over the interior floor behind the stairs.
  panel(f, cx - 5.15, -0.41, cx + 5.15, 15.75, -1.45, shadow)
  f.face([[cx - 5.1, 15.75, 0], [cx + 5.1, 15.75, 0], [cx + 5.1, 15.75, -1.45], [cx - 5.1, 15.75, -1.45]], sand)
  ashlar(f)
  fan(f)
  arcade(f)
  steps(f)
  for (const x of [cx - 1.96, cx, cx + 1.96]) doors(f, x, 2.48, -1.23)
}

export function draw(batch, { ring }) {
  const wall = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = wall(0)
  elevation(f)
  roof(f)
  for (let i = 1; i < ring.length; i++) {
    const { box, length } = wall(i)
    box(0, -0.42, -0.33, length, 15, 0, 0xb79a76)
    box(0, -0.42, -0.36, length, 1.83, 0.06, sand)
    box(0, 14.93, -0.33, length, 15.13, 0.11, cream)
  }
}
