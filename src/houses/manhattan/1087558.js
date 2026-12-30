import { rowFrame } from '../../row-frame.js'
import { curtainGrid } from '../../kit/curtain.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'

const stone = 0xd8d2bf, joint = 0xa0998d, frame = 0x272e35, edge = 0x596269
const green = 0xb6c6af, pale = 0xdce2d0, metal = 0xb2bebc, roof = 0x93928a
const glass = [0x40565a, 0x50696d, 0x637e91, 0x7998a5, 0x577689]

function shell(f, { strips, rises }) {
  // The Mercer edge is slightly askew and both party lines drift right.
  function point(u, d) {
    const t = d / 60.85
    return [u * f.length * (1 - t) + (2.018104 + u * 8.53813) * t, -d + t * (0.155239 * u - 0.003583)]
  }
  const rim = (l, r, a, b, y) => roofCap(f,
    [point(l, a), point(r, a), point(r, b), point(l, b)], y, roof)
  function wall([x, y, z], [X, , Z], bottom) {
    f.face([[x, bottom, z], [X, bottom, Z], [X, y, Z], [x, y, z]], 0x99867a)
  }
  let start = 0
  for (const [i, [end, h]] of strips.entries()) {
    const [a, b, c, d] = rim(0, 1, start, end, h)
    wall(b, c, -0.48)
    wall(d, a, -0.48)
    const before = strips[i - 1]?.[1], after = strips[i + 1]?.[1] ?? -0.48
    if (before < h) wall(a, b, before)
    if (after < h) wall(c, d, after)
    start = end
  }
  for (const [a, b, l, r, y, h] of rises) {
    const top = rim(l, r, a, b, h)
    top.forEach((p, i) => wall(p, top[(i + 1) % 4], y))
  }
}

function frieze(f, h) {
  corniceBands(f, 0, f.length, 25.36, [
    [25.48, -0.38, 0.28, frame], [26.77, -0.37, 0.15, edge],
    [26.89, -0.36, 0.23, frame], [h, -0.4, 0.33, edge],
  ])
  // Lips bevel down toward dark circular centers.
  for (let i = 0; i < 9; i++) {
    const x = 0.73 + i * 0.843, y = 26.06
    function pt(j, r, z) {
      const a = j * Math.PI / 9
      return [x + r * Math.cos(a), y + r * Math.sin(a), z]
    }
    for (let j = 0; j < 18; j++) {
      const a = pt(j, 0.264, 0.198), b = pt(j + 1, 0.264, 0.198)
      f.face([a, b, pt(j + 1, 0.311, 0.15), pt(j, 0.311, 0.15)], j < 9 ? frame : metal)
      f.face([[x, y, 0.155], a, b], 0x10151d)
    }
  }
}

function windows(f, { seams, windows }) {
  const { box } = f
  for (const [row, [bottom, top]] of windows.entries()) {
    curtainGrid(f, {
      bays: seams, bottom, levels: [top], z: -0.225, glass: () => glass[row],
      mullion: { half: 0.045, back: -0.07, front: 0.108, color: frame },
    })
    for (let i = 0; i < 4; i++) {
      const l = seams[i], r = seams[i + 1], x = (l + r) / 2
      if (row >= 3) box(x - 0.029, bottom, -0.24, x + 0.029, top, -0.14, metal)
      if (row !== 3) {
        const h = row === 4 ? 23.52 : top - 0.63
        box(l, h - 0.046, -0.233, r, h + 0.046, -0.122, metal)
      }
      if (row === 4) box(l, bottom - 0.09, -0.24, r, bottom + 0.09, 0.014, edge)
    }
  }
  for (const [y, h] of [[6.45, 14.17], [14.98, 24.54]]) {
    for (let i = 0; i < 4; i++) {
      const l = seams[i], r = seams[i + 1], top = y < 10 ? 7.72 : 16.18
      f.face([[l,y,0.07],[r,y,0.07],[r,y+0.49,-0.063],[l,y+0.49,-0.063]], pale)
      panel(f, l, y + 0.49, r, top, -0.063, green)
      const a = y < 10 ? 10.3 : 18.33, b = y < 10 ? 11.8 : 20
      panel(f, l, a, r, b, -0.063, green)
      panel(f, l, a, r, a + 0.86, -0.047, pale)
      for (const [low, high] of [[y + 0.49, top], [a + 0.86, b]]) {
        for (let t = low + 0.07; t < high; t += 0.12) panel(f, l, t - 0.021, r, t, -0.05, 0x94a79c)
      }
    }
    for (const [i, x] of seams.entries()) {
      if (i === 1 || i === 3) {
        box(x - 0.18, y, -0.28, x + 0.18, h, 0.016, edge)
        for (const sign of [-1, 1]) {
          const u = x + sign * 0.154
          box(u - 0.033, y, -0.061, u + 0.033, h, 0.241, frame)
        }
      } else box(x - 0.065, y, -0.27, x + 0.065, h, 0.165, frame)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, length: w } = f
  shell(f, fit)
  panel(f, 0, -0.48, w, 26.84, -0.33, frame)
  for (const [l, r] of [[0, 0.72], [7.48, w]]) {
    box(l, -0.48, -0.35, r, 25.37, 0.076, stone)
    for (let y = 0.44; y < 25; y += 0.96) panel(f, l, y, r, y + 0.018, 0.082, joint)
  }
  for (const [y, h] of [[5.48, 6.45], [14.17, 14.98], [24.54, 25.36]]) {
    box(0.72, y, -0.34, 7.48, h, 0.077, stone)
    box(0.52, y - 0.063, -0.25, 7.62, y, 0.173, frame)
    box(0.52, h - 0.087, -0.15, 7.62, h, 0.226, edge)
  }
  // Leave the street-level opening to the existing storefront.
  panel(f, 0.72, -0.48, 7.48, 3.73, -0.176, 0x31383b)
  curtainGrid(f, {
    bays: [0.75, 2.53, 5.99, 7.44], bottom: 3.73, levels: [5.41], z: -0.217,
    glass: () => 0x465352,
    mullion: { half: i => i === 1 || i === 2 ? 0.15 : 0.048, back: -0.08, front: 0.215, color: frame },
  })
  windows(f, fit)
  frieze(f, fit.parapet)
}
