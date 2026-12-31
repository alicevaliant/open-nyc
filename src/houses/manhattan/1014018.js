import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { bars } from '../../kit/bars.js'
import { lettering } from '../../lettering.js'

const brick = 0xa94d40, iron = 0x91a099, highlight = 0xcad3c3
const shadow = 0x49504c, trim = 0x646e69, reveal = 0x673b34, black = 0x2d3335
const bays = [1.22, 3.67, 6.16]

// Do not square off the rear: both party walls run slightly to the left.
function shell({ length: w, face, box }) {
  const at = (s, d, y) => [w * s - 0.336825 * d / 20.658591, y, -d]
  const sections = [[0, 0.3, 12.84, 12.84], [0.3, 7.85, 11.682, 11.984], [7.85, 14, 13.12, 13.12],
    [14, 20.32, 12.58, 13.212], [20.32, 20.658591, 14.14, 14.14]]
  let prev = 12.84
  for (const [a, b, y, h] of sections) {
    for (const s of [0, 1]) face([at(s, a, -1.3), at(s, b, -1.3), at(s, b, h), at(s, a, y)], brick, 0, 0.73)
    face([at(0, a, y), at(1, a, y), at(1, b, h), at(0, b, h)], 0x777271)
    if (prev !== y) face([at(0, a, prev), at(1, a, prev), at(1, a, y), at(0, a, y)], trim)
    prev = h
  }
  const d = sections.at(-1)[1]
  face([at(0, d, -1.3), at(1, d, -1.3), at(1, d, prev), at(0, d, prev)], brick, 0, 0.7)
  // Four distinct raised patches. Their function isn't visible from the street.
  for (const [l, r, a, b, h] of [[2.25, 6.48, 1.32, 2.93, 13.15], [2.31, 3.95, 2.93, 5.99, 12.84],
    [4.26, 5.95, 3.2, 7.43, 14.29], [2.27, 4.72, 17, 18.97, 15.15]]) {
    box(l, 11.61, -b, r, h - 0.08, -a, trim)
    box(l - 0.04, h - 0.08, -b - 0.04, r + 0.04, h, -a + 0.04, iron)
  }
}

// Stop the brickwork at the reveals, including the curved heads.
function masonry(f, l, y, r, h) {
  panel(f, l, y, r, h, 0, brick, brickFace)
}

function light(f, x, sill, crown, bar, top) {
  const { face, box } = f, r = 0.565
  const pt = (u, t, z) => [x + u, crown + t - 0.118*Math.min(1, (u / r)**2), z]
  for (let i = -7; i < 7; i++) {
    const a = i * r / 6, b = (i + 1) * r / 6
    if (i >= -6 && i < 6) {
      face([pt(a, 0, 0), pt(b, 0, 0), [x + b, top, 0], [x + a, top, 0]], brick, brickFace)
      face([pt(a, 0, 0), pt(b, 0, 0), pt(b, 0, -0.17), pt(a, 0, -0.17)], shadow, 0, 0.65)
      face([[x + a, bar, -0.17], [x + b, bar, -0.17], pt(b, 0, -0.17), pt(a, 0, -0.17)], sill > 8 ? 0x97abbc : 0x788d94, 9.375)
    }
    // Stepped hood profile with a small square at each dentil.
    for (const [h, z, H, Z, col] of [[0, 0, 0.15, 0.17, shadow], [0.15, 0.17, 0.2, 0.21, highlight],
      [0.2, 0.21, 0.25, 0.14, trim], [0.25, 0.14, 0.37, 0.14, shadow],
      [0.37, 0.14, 0.41, 0.22, iron], [0.41, 0.22, 0.47, 0.22, highlight], [0.47, 0.22, 0.47, 0, trim]]) {
      face([pt(a, h, z), pt(b, h, z), pt(b, H, Z), pt(a, H, Z)], col)
    }
    face([pt(a, 0.28, 0.158), pt(a + 0.06, 0.28, 0.158), pt(a + 0.06, 0.35, 0.158), pt(a, 0.35, 0.158)], iron)
  }
  for (const s of [-1, 1]) {
    const edge = x + s * r
    face([[edge, sill, 0], [edge, sill, -0.17], pt(s * r, 0, -0.17), pt(s * r, 0, 0)], trim)
    box(edge - 0.046, sill, -0.172, edge + 0.046, crown - 0.107, -0.053, iron)
    const u = s * r * 7 / 6
    face([pt(u, 0, 0), pt(u, 0.2, 0.21), pt(u, 0.47, 0.22), pt(u, 0.47, 0)], trim)
  }
  // The darker lower sash sits forward inside the pale outer lining.
  const half = r - 0.046
  sashFrame(f, x - half, sill, x + half, bar, {
    stiles: [0.043, -0.119, -0.041, black],
    rails: [0.046, -0.119, -0.041, black], at: [sill], inset: 0.043,
  })
  panel(f, x - half, sill, x + half, bar, -0.107, 0x35434a, 9.375)
  box(x - 0.017, sill, -0.11, x + 0.017, bar, -0.073, black)
  box(x - 0.017, bar, -0.175, x + 0.017, crown, -0.117, iron)
  box(x - half, bar - 0.043, -0.175, x + half, bar + 0.03, -0.032, black)
  box(x - 0.645, sill - 0.112, -0.18, x + 0.645, sill, 0.165, highlight)
}

function disc({ face }, x, y, r, z, color) {
  const p = i => [x + r*Math.cos(i*Math.PI/6), y + r*Math.sin(i*Math.PI/6), z]
  for (let i = 0; i < 12; i+=2) face([[x, y, z], p(i), p(i + 1), p(i + 2)], color)
}

// One shallow segment spans both bays, not two semicircular heads. Its
// shoulders drop almost to the sill, with a deep return to the dark glass.
function transom(f) {
  const { face, box } = f
  const arch = (x, z) => [x, 3.295 - 0.071 * (x - 3.6)**2, z]
  panel(f, 1.28, 2.7, 5.92, 3.42, -0.24, black, 9.375)
  for (let i = 0; i < 16; i++) {
    const l = 1.28 + 0.29 * i, r = l + 0.29
    face([arch(l, -0.055), arch(r, -0.055), [r, 3.42, -0.055], [l, 3.42, -0.055]], trim)
    face([arch(l, -0.055), arch(r, -0.055), arch(r, -0.24), arch(l, -0.24)], shadow, 0, 0.65)
  }
  box(1.11, 2.7, -0.24, 1.28, 3.42, -0.055, trim)
  box(5.92, 2.7, -0.24, 6.18, 3.42, -0.055, trim)
  box(1.11, 2.64, -0.25, 6.18, 2.7, 0.05, iron)
}

function portal(f) {
  const { face, box } = f
  box(0.94, -0.18, -0.32, 6.32, 0.128, 0.101, 0x988875)
  panel(f, 0.94, 0.12, 6.32, 2.68, -0.245, iron)
  // Six proud stiles divide the five panes and continue down the solid panels.
  bars(f, { x: 1.25, count: 6, pitch: 0.57 }, [[0.024, 0.128, 2.31, -0.25, -0.124, 0xaebeb7]])
  for (const y of [0.33, 0.94, 1.56, 2.14]) box(1.14, y, -0.25, 4.18, y + 0.06, -0.139, iron)
  for (let i = 0; i < 5; i++) {
    const l = 1.27 + i * 0.57
    panel(f, l, 1.62, l + 0.53, 2.14, -0.224, black, 9.375)
    for (const h of [0.39, 1]) panel(f, l, h, l + 0.53, h + 0.56, -0.188, 0x9eadab)
  }
  // Narrow pedestrian door and right-hand call panel.
  box(4.47, 0.13, -0.249, 5.32, 2.27, -0.195, iron)
  for (const h of [0.24, 0.89, 1.51]) panel(f, 4.61, h, 5.2, h + 0.59, -0.18, 0x273132, 9.375)
  box(5.231, 1.08, -0.206, 5.265, 1.48, -0.094, black)
  lettering(f, '243', 4.91, 2.126, -0.17, 0.295, 0.111, black, 1, 0)
  for (const y of [1.01, 1.79]) {
    box(5.46, y, -0.263, 5.96, y + 0.294, -0.162, black)
    panel(f, 5.51, y + 0.095, 5.89, y + 0.13, -0.145, iron)
  }
  transom(f)
  for (let i = 0; i<8; i++) {
    const p = (x, j)=>[x, 2.49 + 0.182*Math.sin(j*Math.PI/8), 0.183*Math.cos(j*Math.PI/8)]
    face([p(0.99, i - 4), p(6.3, i - 4), p(6.3, i - 3), p(0.99, i - 3)], iron, 0, 0.66 + 0.068 * i)
  }
  for (const x of [1.01, 4.31, 6.28]) {
    box(x - 0.113, -0.085, -0.258, x + 0.113, 3.48, 0.198, iron)
    for (const y of [0.18, 0.69, 0.76, 2.414, 2.49, 2.76, 2.826, 3.354]) {
      box(x - 0.133, y, -0.06, x + 0.133, y + 0.041, 0.224, highlight)
    }
    for (const o of [-0.066, 0, 0.066]) for (const [y, h] of [[0.83, 2.38], [2.88, 3.31]]) {
      box(x + o - 0.011, y, 0.188, x + o + 0.011, h, 0.222, trim)
    }
  }
  box(0.91, 3.41, -0.244, 6.405, 3.782, 0.147, iron)
  for (let i = 0; i<10; i++) {
    const x = 1.14 + 0.554 * i, r = i===0 || i===9 ? 0.15 : 0.076
    disc(f, x, 3.56, r, 0.162, shadow)
    disc(f, x, 3.572, 0.81 * r, 0.183, highlight)
    disc(f, x, 3.565, 0.48 * r, 0.2, trim)
  }
  box(0.84, 3.711, -0.084, 6.468, 3.81, 0.254, shadow)
  box(0.78, 3.8, -0.047, 6.535, 3.87, 0.306, iron)
}

function cornice(f) {
  const { length: w, face } = f
  trimBands(f, 0, w, [
    [10.935, 12.29, -0.1, -0.075, 0.132, trim],
    [11.12, 11.79, -0.29, 0.099, 0.148, iron],
    [10.91, 11, 0, -0.04, 0.214, shadow],
    [11, 11.06, 0, -0.04, 0.236, highlight],
    [11.8, 11.93, 0, -0.04, 0.265, shadow],
    [11.93, 12.03, 0, -0.04, 0.304, trim],
    [12.24, 12.37, 0, -0.04, 0.61, shadow],
    [12.37, 12.43, 0, -0.04, 0.62, highlight],
    [12.43, 12.65, 0, -0.04, 0.56, trim],
    [12.65, 12.75, 0, -0.04, 0.65, highlight],
    [12.75, 12.84, 0, -0.04, 0.692, shadow],
  ])
  bars(f, { x: 0.842, count: 11, pitch: 0.561 }, [
    [0.099, 11.88, 12.263, 0.123, 0.515, shadow],
    [0.111, 12.061, 12.18, 0.41, 0.536, iron],
  ])
  for (const x of [0.284, w - 0.284]) {
    const at = (s, i)=>[x + s * 0.166, 10.942 + i * 0.108, 0.413 + 0.103*Math.cos(i*Math.PI/6)]
    for (let i = 0; i<12; i++) {
      face([at(-1, i), at(1, i), at(1, i + 1), at(-1, i + 1)], iron)
      for (const s of [-1, 1]) face([at(s, i), at(s, i + 1), [x + s * 0.166, at(s, i + 1)[1], 0], [x + s * 0.166, at(s, i)[1], 0]], trim)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  masonry(f, 0, -1.3, 0.97, 3.45)
  masonry(f, 6.31, -1.3, f.length, 3.45)
  panel(f, 0.97, -1.3, 6.31, 0.11, 0, reveal)
  portal(f)
  for (const [y, sill, crown, bar, h] of [[3.45, 4.42, 6.66, 5.63, 7.42], [7.42, 8.17, 9.98, 9.16, 10.78]]) {
    masonry(f, 0, y, f.length, sill)
    let l = 0
    for (const x of bays) {
      masonry(f, l, sill, x - 0.565, h)
      light(f, x, sill, crown, bar, h)
      l = x + 0.565
    }
    masonry(f, l, sill, f.length, h)
  }
  masonry(f, 0, 10.78, f.length, 12.84)
  cornice(f)
}
