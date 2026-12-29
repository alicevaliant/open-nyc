import { rowFrame } from './row-frame.js'

// The 1910 apartment-house plate shows both public elevations. The short
// wall faces the park; the broad wall with the entrance faces Lexington.
const stone = 0xcfbda2, edge = 0xe3d3b9, base = 0x988575, brick = 0x98634b
const reveal = 0x674639, iron = 0x423d38, glass = 0x52616a, roof = 0x827a71
const avenue = [3.08, 5.79, 7.13, 8.53, 10.96, 13.05, 15.18, 17.27, 19.34, 21.43, 23.98, 25.28, 26.62, 30.2]
const park = [1.96, 3.33, 5.19, 6.98, 8.35, 10.45, 11.81, 13.49, 15.25, 16.61]

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function windows(f, axes, level, bottom, sill, head, top) {
  const wall = level < 3 ? stone : brick
  const arch = level === 2 || level === 10
  const lintel = level > 3 && level < 10
  const inset = -0.16
  let start = 0
  for (const x of axes) {
    if (level === 2 && axes === park && (x === 5.19 || x === 13.49)) continue
    const door = level === 1 && axes === avenue && x >= 10 && x <= 22
    if (door && x > 11) continue
    const r = axes === avenue && (x < 4 || x > 30) ? 0.518 : 0.416
    const l = x - r, u = x + r, y = sill, h = arch ? head - r : head
    panel(f, start, bottom, l, top, 0, wall)
    if (door) {
      panel(f, l, bottom, 22.16, top, 0, reveal)
      start = 22.16
      continue
    }
    start = u
    panel(f, l, bottom, u, y, 0, wall)
    panel(f, l, head, u, top, 0, wall)
    for (const j of [l, u]) {
      f.face([[j, y, 0], [j, h, 0], [j, h, inset], [j, y, inset]], reveal)
    }
    f.face([[l, y, 0.066], [u, y, 0.066], [u, y, inset], [l, y, inset]], edge)
    panel(f, l - 0.07, y - 0.093, u + 0.07, y, 0.066, stone)
    panel(f, l, y, u, h, inset, glass, 9.375)
    const mid = y + (head - y) * 0.48
    panel(f, l, mid, u, mid + 0.064, -0.128, iron)
    if (arch) {
      const pt = (i, z) => [x - r * Math.cos(Math.PI * i / 6), h + r * Math.sin(Math.PI * i / 6), z]
      for (let i = 0; i < 6; i++) {
        const a = pt(i, 0), b = pt(i + 1, 0)
        const A = [a[0], head, 0], B = [b[0], head, 0]
        if (i !== 2) f.face([a, b, B], wall)
        if (i !== 3) f.face([a, B, A], wall)
        f.face([a, b, pt(i + 1, inset), pt(i, inset)], reveal)
        f.face([pt(i, inset), pt(i + 1, inset), [x, h, inset]], glass, 9.375)
      }
      panel(f, l, h - 0.035, u, h + 0.035, -0.123, iron)
    } else {
      f.face([[l, h, 0], [u, h, 0], [u, h, inset], [l, h, inset]], reveal)
      if (lintel) {
        panel(f, l - 0.055, h, u + 0.055, h + 0.12, 0.053, reveal)
        f.face([[x - 0.103, h, 0.104], [x + 0.103, h, 0.104],
          [x + 0.154, h + 0.293, 0.104], [x - 0.154, h + 0.293, 0.104]], edge)
      }
    }
  }
  panel(f, start, bottom, f.length, top, 0, wall)
}

function balcony(f, l, r, y, depth = 0.84) {
  const { box, face } = f
  box(l, y - 0.31, -0.024, r, y, depth, edge)
  box(l - 0.05, y - 0.19, -0.012, r + 0.05, y - 0.09, depth + 0.07, base)
  box(l, y + 0.83, depth - 0.077, r, y + 0.9, depth, iron)
  const n = Math.round((r - l) / 0.206)
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l - 0.039) * i / n
    panel(f, x, y, x + 0.039, y + 0.83, depth - 0.03, iron)
    if (i % 6 === 3) box(x - 0.12, y - 0.51, 0, x + 0.12, y - 0.31, depth - 0.1, stone)
  }
  for (const x of [l, r]) {
    face([[x, y + 0.83, 0], [x, y + 0.9, 0], [x, y + 0.9, depth], [x, y + 0.83, depth]], iron)
  }
}

// On the plate only the inner four arches have patterned surrounds.
function arcade({ face }) {
  for (const x of avenue.slice(5, 9)) {
    const spring = 8.31 - 0.416
    const p = (i, r) => [x - r * Math.cos(Math.PI * i / 8), spring + r * Math.sin(Math.PI * i / 8), 0.054]
    for (let i = 0; i < 8; i++) face([p(i, 0.44), p(i + 1, 0.44), p(i + 1, 0.62), p(i, 0.62)], i % 2 ? base : edge)
    const diamond = (a, y, r) => {
      face([[a - r, y, 0.064], [a, y - r, 0.064], [a + r, y, 0.064], [a, y + r, 0.064]], base)
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 6; i++) diamond(x + sign * 0.78, 6.78 + 0.34 * i, 0.147)
      diamond(x + sign * 0.53, 8.85, 0.18)
    }
    diamond(x, 8.93, 0.16)
  }
}

function entrance(f) {
  const { box } = f
  // The recess replaces the six central axes only at street level.
  panel(f, 10.53, 0.8, 22.16, 5.56, 0.04, 0xbba990)
  for (const x of [12.04, 20.35]) {
    panel(f, x - 0.54, 1, x + 0.54, 4.54, 0.066, iron)
    panel(f, x - 0.45, 1.1, x + 0.45, 4.4, 0.083, glass, 9.375)
  }
  box(14.64, 0.8, 0.035, 17.72, 4.4, 0.133, iron)
  for (const x of [15.49, 16.87]) {
    box(x - 0.651, 0.82, 0.13, x + 0.651, 3.66, 0.162, 0x715244)
    panel(f, x - 0.544, 1.31, x + 0.544, 3.54, 0.177, glass, 9.375)
    box(x - 0.03, 1.94, 0.176, x + 0.03, 2.37, 0.219, 0xd1ae6f)
  }
  panel(f, 14.84, 3.75, 17.52, 4.28, 0.16, glass, 9.375)
  box(10.68, -0.47, -0.04, 21.66, 0.8, 1.59, base)
  for (let i = 0; i < 4; i++) box(10.68, -0.47, 1.59 + i * 0.27, 21.66, 0.64 - i * 0.16, 1.86 + i * 0.27, stone)
  for (const x of [11.42, 13.56, 18.8, 20.94]) {
    box(x - 0.49, 0.8, 0.55, x + 0.49, 1.19, 1.53, base)
    const shaft = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, 1.04 + r * Math.sin(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      f.face([shaft(i, 1.19, 0.37), shaft(i + 1, 1.19, 0.37),
        shaft(i + 1, 4.91, 0.314), shaft(i, 4.91, 0.314)], edge, 0, 0.93 + Math.cos(i * Math.PI / 6) * 0.12)
    }
    box(x - 0.405, 4.91, 0.635, x + 0.405, 5.13, 1.445, stone)
    box(x - 0.521, 5.13, 0.519, x + 0.521, 5.34, 1.561, edge)
  }
  box(10.57, 5.34, -0.01, 21.79, 5.94, 1.62, stone)
  balcony(f, 10.47, 21.89, 6.22, 1.77)
}

function elevation(f, axes) {
  const { length: w, box } = f
  panel(f, 0, -0.47, w, 1.91, 0, base)
  for (const x of axes) {
    if (axes === avenue && x > 10 && x < 22) continue
    panel(f, x - 0.36, 0.15, x + 0.36, 1.24, 0.021, iron)
  }
  windows(f, axes, 1, 1.91, 2.63, 4.77, 5.55)
  windows(f, axes, 2, 5.55, 6.27, 8.31, 9.47)
  windows(f, axes, 3, 9.47, 9.83, 11.65, 12.57)
  for (let i = 0; i < 6; i++) {
    const b = 12.57 + 3.52 * i
    windows(f, axes, 4 + i, b, b + 0.52, b + 2.54, b + 3.52)
  }
  windows(f, axes, 10, 33.69, 34.03, 35.72, 37.56)
  panel(f, 0, 37.56, w, 40.13, 0, brick)
  windows(f, axes, 12, 40.13, 40.79, 42.62, 44.78)
  for (const [y, h, d, color] of [[1.46, 0.16, 0.1, stone], [9.27, 0.26, 0.22, edge],
    [12.32, 0.19, 0.13, stone], [33.58, 0.18, 0.21, stone], [37.22, 0.27, 0.56, stone],
    [37.49, 0.22, 0.81, edge], [38.11, 0.18, 0.21, base], [43.21, 0.28, 0.32, stone],
    [44.02, 0.46, 0.69, base], [44.48, 0.3, 0.94, edge]]) {
    box(0, y, -0.012, w, y + h, d, color)
  }
  for (let x = 0.25; x < w - 0.15; x += 0.84) box(x, 43.49, 0, x + 0.19, 44.02, 0.56, edge)
  for (const x of axes) {
    panel(f, x - 0.35, 38.53, x + 0.35, 39.26, 0.067, reveal)
    panel(f, x - 0.26, 38.61, x + 0.26, 39.15, 0.088, base)
    box(x - 0.28, 36.99, 0, x + 0.28, 37.22, 0.44, edge)
  }
  if (axes === avenue) {
    entrance(f)
    arcade(f)
    balcony(f, 9.46, 22.86, 12.95)
    balcony(f, 4.83, 9.52, 27.01)
    balcony(f, 22.97, 27.64, 27.01)
  } else {
    for (const y of [12.95, 27.01]) balcony(f, 4.43, 14.25, y)
  }
}

function deck({ face, box, length }) {
  // Preserve the skew party wall and the mapped cut-in behind the park wing.
  const plan = [[0, 0], [length, 0], [33.258, -18.42], [22.531, -18.17], [22.44, -15.532], [0.152, -15.606]]
  const pt = (i, h) => [plan[i][0], h, plan[i][1]]
  for (let i = 2; i < 6; i++) {
    const j = (i + 1) % 6
    face([pt(i, -0.47), pt(j, -0.47), pt(j, 43.98), pt(i, 43.98)], brick)
  }
  for (const ids of [[0, 1, 4, 5], [1, 2, 3, 4]]) face(ids.map(i => pt(i, 43.98)), roof, 5)
  box(0.02, 43.975, -0.24, length - 0.01, 44.78, -0.01, base)
  face([[length - 0.22, 43.98, 0], [33.038, 43.98, -18.42], [33.038, 44.78, -18.42], [length - 0.22, 44.78, 0]], base)
  face([[length - 0.22, 44.78, 0], [33.038, 44.78, -18.42], pt(2, 44.78), pt(1, 44.78)], edge)
  box(24.05, 43.96, -17.48, 32.74, 45.84, -8.24, roof)
  box(8.92, 43.96, -14.86, 15.67, 46.93, -10.14, 0x786659)
  // The high cluster is about three metres across; its centre rises
  // slightly above its perimeter. Tank shape inferred, not in the print.
  const at = (i, h) => [11.61 + 1.45 * Math.cos(i * Math.PI / 8), h, -12.8 + 1.45 * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    face([at(i, 46.93), at(i + 1, 46.93), at(i + 1, 51.72), at(i, 51.72)], 0x817061, 0, 0.88 + 0.1 * Math.cos(i * Math.PI / 8))
    face([at(i, 51.72), at(i + 1, 51.72), [11.61, 52.47, -12.8]], roof, 5)
  }
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  elevation(front, avenue)
  elevation(rowFrame(batch, ring[1], ring[2], -0.68), park)
  deck(front)
}
