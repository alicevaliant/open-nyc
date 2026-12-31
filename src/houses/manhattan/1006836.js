import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'

// Work in frontage metres. Each return follows the mapped edge through the
// changes in level, including both short rear extensions around the notch.
function mass(f, ring, roof) {
  const [a, b] = ring
  const u = b[0] - a[0], v = b[1] - a[1]
  const scale = f.length / (u * u + v * v)
  const p = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((x - a[0]) * v - (z - a[1]) * u) * scale])
  const left = d => [d * p[9][0] / p[9][1], d]
  const right = d => [f.length + d * (p[2][0] - f.length) / p[2][1], d]
  const foot = ([x, d]) => [x, -0.5, -d]
  function strip(l, r, R, L, y, h = y) {
    const base = [l, r, R, L].map(foot)
    const cap = base.map(([x, , z], i) => [x, i < 2 ? y : h, z])
    f.face(cap, 0x89827a, 5)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      f.face([base[i], base[j], cap[j], cap[i]], brick, 0, [1, 0.87, 0.8, 0.75][i])
    }
  }
  const [low, high, far, stage, hall] = roof
  strip(p[0], [17.4, 0], [17.4, 9], left(9), low)
  strip([17.4, 0], [27.8, 0], [27.8, 9], [17.4, 9], 15.4, high)
  strip([27.8, 0], p[1], right(9), [27.8, 9], far)
  strip(left(9), [10, 9], [10, 31.5], p[9], stage)
  strip([10, 9], [14, 9], [14, 31.5], [10, 31.5], hall)
  // Laser strips resolve the sloped edges of the broad central roof.
  for (const [d, e, y, h] of [[9, 10, 14.1, 14.1], [10, 13.2, 14.1, hall],
    [13.2, 28.8, hall, hall], [28.8, 31.5, hall, 14.32]]) {
    strip([14, d], right(d), right(e), [14, e], y, h)
  }
  strip(p[8], [10, 31.5], p[5], [2.05, 32.54], 15.96)
  strip([2.05, 32.54], p[5], p[6], p[7], 15.96)
  strip([10, 31.5], right(31.5), right(p[4][1]), p[5], 14.32, 14.1)
  strip(p[4], right(p[4][1]), p[2], p[3], 7.5)
  for (const [l, d, r, e, y] of [[10.6, 12, 13.7, 15, 20.46], [10.6, 17.5, 13.7, 25, 20.46],
    [10.6, 28, 13.7, 31, 20.46], [26, 9.1, 31.45, 13.6, 19.35], [26.5, 28.2, 31.65, 32.4, 19.52]]) {
    f.box(l, 14, -e, r, y, -d, brick)
  }
}

const brick = 0x92584b, burnt = 0x713e36, stone = 0xd1ad90, trim = 0xe5c8a7, pale = 0xf1dfc2
const shadow = 0x885f4b, dark = 0x312b30, metal = 0x474044, glass = 0x44505b

function arch(f, x, y, r, height, border, z, color, n = 14) {
  function point(i, inset) {
    const a = Math.PI * i / n
    return [x + Math.cos(a) * (r - inset), y + Math.sin(a) * (height - inset), z]
  }
  for (let i = 0; i < n; i++) {
    const edge = [point(i, 0), point(i + 1, 0)]
    if (border) f.face([...edge, point(i + 1, border), point(i, border)], color)
    else f.face([...edge, [x, y, z]], color)
  }
}

function pier(f, x) {
  const block = (y, h, w, z, color) => f.box(x - w, y, 0, x + w, h, z, color)
  block(0, 5.16, 0.24, 0.24, stone)
  block(0, 0.81, 0.31, 0.31, trim)
  block(4.23, 4.96, 0.29, 0.29, trim)
  block(4.18, 4.26, 0.33, 0.34, pale)
  block(4.94, 5.12, 0.35, 0.35, pale)
  for (const u of [-0.14, 0.14]) {
    f.face([[x + u, 4.3, 0.3], [x + u + 0.12, 4.6, 0.3],
      [x + u, 4.9, 0.3], [x + u - 0.12, 4.6, 0.3]], shadow)
  }
}

// The upper lights share a slender pier. Carry the splayed jambs around
// the heads; the dark rails cross the flat glazing below the spring.
function pairedLights(f, x) {
  for (const dx of [-0.57, 0.57]) {
    const c = x + dx
    panel(f, c - 0.44, 7.98, c + 0.44, 9.62, 0.055, dark)
    panel(f, c - 0.36, 8.09, c + 0.36, 9.62, 0.068, glass, 9.375)
    panel(f, c - 0.37, 9.15, c + 0.37, 9.24, 0.09, dark)
    archHead(f, { x: c, spring: 9.62, radius: 0.36, rise: 0.46, segments: 8 }, head => {
      head.fan(0.068, glass, 9.375)
      head.band(0, 0.068, 0.06, 0.055, dark)
      head.band(0.06, 0.055, 0.1, 0.205, shadow)
      head.band(0.1, 0.205, 0.21, 0.035, trim)
    })
    for (const side of [-1, 1]) {
      const edge = (w, z) => [[c + side * w, 7.98, z], [c + side * w, 9.62, z]]
      f.face([...edge(0.42, 0.055), ...edge(0.46, 0.205).reverse()], shadow)
      f.face([...edge(0.46, 0.205), ...edge(0.57, 0.035).reverse()], stone)
    }
    f.box(c - 0.49, 7.9, 0.03, c + 0.49, 7.98, 0.23, trim)
  }
  f.box(x - 0.145, 9.52, 0.03, x + 0.145, 9.64, 0.23, trim)
}

function arcade(f, start, end, count) {
  panel(f, start, 0, end, 12.27, 0.035, stone)
  f.box(start, 11.28, -0.27, end, 12.11, 0.025, stone)
  f.box(start, 12.11, -0.4, end, 12.27, 0.19, trim)
  const step = (end - start) / count
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * step, r = step / 2 - 0.23
    panel(f, x - r, 0, x + r, 5.12, 0.05, dark)
    panel(f, x - r + 0.1, 0.16, x + r - 0.1, 2.84, 0.065, glass, 9.375)
    panel(f, x - r + 0.1, 4.38, x + r - 0.1, 5.12, 0.065, glass, 9.375)
    for (const offset of [-0.55, 0.55]) f.box(x + offset - 0.045, 0, 0.06, x + offset + 0.045, 2.9, 0.11, metal)
    // From the dark frame up through the shaded soffit to the ashlar rim.
    archHead(f, { x, spring: 5.12, radius: r - 0.32, rise: 1.38, segments: 14 }, head => {
      head.fan(0.065, 0x85928d)
      head.band(0, 0.065, 0.09, 0.1, dark)
      head.band(0.09, 0.1, 0.2, 0.3, shadow)
      head.band(0.2, 0.3, 0.54, 0.26, pale)
      head.band(0.54, 0.26, 0.54, 0.035, stone)
    })
    // Close the underside between the glass and the capital at each end.
    for (const side of [-1, 1]) {
      const end = (offset, z) => [x + side * (r - 0.32 + offset), 5.12, z]
      f.face([end(0.09, 0.1), end(0.2, 0.3), end(0.2, 0.065), end(0, 0.065)], shadow)
    }
    pier(f, x - step / 2)
    pairedLights(f, x)
  }
  pier(f, end)
}

function portal(f) {
  const x = 22.56, y = 9.4
  panel(f, 17.4, 0, 27.8, 15.35, 0.095, stone)
  f.box(17.32, 14.67, -0.6, 27.88, 14.86, 0.34, trim)
  f.box(17.4, 14.86, -0.5, 27.8, 15.4, 0.17, pale)
  for (let i = 0; i < 9; i++) f.box(17.75 + i * 1.2, 14.49, 0.09, 17.92 + i * 1.2, 14.68, 0.22, trim)
  panel(f, 20.5, 0, 24.62, y, 0.12, dark)
  panel(f, 20.63, 3.2, 24.49, y, 0.132, glass, 9.375)
  arch(f, x, y, 2.06, 2.42, 0, 0.135, glass, 24)
  arch(f, x, y, 3.02, 3.54, 1.02, 0.15, trim, 32)
  // A scalloped inner reveal, a line of dark recesses, then broad carved bands.
  for (let i = 0; i < 9; i++) {
    const a = (i + 0.5) * Math.PI / 9
    const cx = x + Math.cos(a) * 1.76, cy = y + Math.sin(a) * 2.09
    for (let j = 0; j < 10; j++) {
      const edge = k => [cx + 0.29 * Math.cos(k * Math.PI / 5), cy + 0.34 * Math.sin(k * Math.PI / 5), 0.16]
      f.face([[cx, cy, 0.16], edge(j), edge(j + 1)], 0x684538)
    }
  }
  for (const [r, h] of [[1.55, 1.77], [2.12, 2.45], [2.9, 3.4], [3.02, 3.54]]) {
    arch(f, x, y, r, h, 0.065, 0.18, shadow, 32)
  }
  for (let i = 0; i < 13; i++) {
    const a = (i + 0.5) * Math.PI / 13
    const ray = (b, r) => [x + r * Math.cos(b), y + (r + 0.42) * Math.sin(b), 0.175]
    f.face([ray(a, 2.16), ray(a - 0.092, 2.49), ray(a, 2.81), ray(a + 0.092, 2.49)], 0xb78a70)
  }
  for (const side of [-1, 1]) {
    const c = x + side * 2.54
    f.box(c - 0.47, 5, 0.1, c + 0.47, y, 0.17, trim)
    for (let i = 0; i < 5; i++) {
      const b = y - 0.76 * i
      panel(f, c - 0.36, b - 0.69, c + 0.36, b - 0.08, 0.18, 0xb78a70)
      f.face([[c, b - 0.62, 0.19], [c + 0.28, b - 0.37, 0.19], [c, b - 0.12, 0.19], [c - 0.28, b - 0.37, 0.19]], trim)
    }
    const post = x + side * 1.67
    f.box(post - 0.12, 5.45, 0.13, post + 0.12, y, 0.21, shadow)
    // The impost flares from a narrow shaft to a square ledge at the spring.
    const section = (h, w, z) => [[post - w, h, 0.13], [post - w, h, z],
      [post + w, h, z], [post + w, h, 0.13]]
    let base = section(8.29, 0.12, 0.21)
    for (const cap of [section(8.58, 0.21, 0.39), section(8.91, 0.26, 0.45), section(9.29, 0.26, 0.45)]) {
      for (let i = 0; i < 3; i++) f.face([base[i], base[i + 1], cap[i + 1], cap[i]], trim, 0, [0.8, 1, 0.74][i])
      base = cap
    }
    f.box(post - 0.3, 9.29, 0.15, post + 0.3, y, 0.5, pale)
  }
  f.box(x - 0.06, 5.65, 0.13, x + 0.06, y, 0.195, dark)
  for (const b of [6.81, 7.86, 8.53, 9.34]) f.box(x - 1.58, b, 0.13, x + 1.58, b + 0.12, 0.2, dark)
  for (const c of [18.38, 20.95, 22.04, 23.12, 24.19, 26.52]) {
    panel(f, c - 0.5, 0, c + 0.5, 2.89, 0.165, dark)
    panel(f, c - 0.406, 0.18, c + 0.406, 2.75, 0.18, glass, 9.375)
  }
  // Tapered projecting canopy, no text or artwork.
  const plan = [[17.67, 0.1], [21.7, 5.28], [23.22, 5.28], [27.23, 0.1]]
  const edge = (i, h) => [plan[i][0], h, plan[i][1]]
  for (let i = 0; i < 3; i++) {
    for (const [l, h, color] of [[3.02, 3.31, dark], [3.31, 5.4, 0xe1dacb], [5.4, 5.65, metal]]) {
      f.face([edge(i, l), edge(i + 1, l), edge(i + 1, h), edge(i, h)], color)
    }
  }
  for (const y of [3.02, 5.65]) f.face(plan.map((_, i) => edge(i, y)), dark)
}

function returnWall(f) {
  arcade(f, 0, 8.08, 2)
  panel(f, 8.08, 0, 9.01, 12.27, 0.04, stone)
  for (const c of [12.01, 30.46]) {
    panel(f, c - 1.1, 0, c + 1.1, 3.53, 0.04, dark)
    panel(f, c - 0.2, 4.14, c + 0.2, 5.76, 0.04, burnt)
    arch(f, c, 5.76, 0.2, 0.28, 0, 0.04, burnt)
  }
  const x = 21.4, y = 9.8
  for (const r of [1.16, 2.07, 2.98]) {
    arch(f, x, y, r, r + 0.49, 0.16, 0.07, burnt)
    for (const c of [x - r, x + r - 0.16]) panel(f, c, 5, c + 0.16, y, 0.07, burnt)
  }
  panel(f, x - 1, 5, x + 1, y, 0.045, burnt)
  arch(f, x, y, 1, 1.49, 0, 0.045, burnt)
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 0.28
    panel(f, u - 0.06, 5, u + 0.06, 11.1 - 0.07 * i * i, 0.08, stone)
  }
  for (let i = 0; i < 17; i++) panel(f, x - 1, 5.23 + 0.29 * i, x + 1, 5.35 + 0.29 * i, 0.09, stone)
  panel(f, 14.84, 0, 28.14, 4.6, 0.06, dark)
  for (let i = 0; i <= 7; i++) {
    const c = 15.1 + i * 1.82
    f.box(c - 0.24, 0, 0.05, c + 0.24, 4.31, 0.29, stone)
  }
  f.box(14.55, 3.96, 0, 28.38, 5.02, 0.37, trim)
  f.box(14.43, 5.02, 0, 28.5, 5.18, 0.49, pale)
  f.box(9, 18.45, -5.45, 13.6, 19.46, 0.14, pale)
  f.box(28.2, 18.52, -0.35, 32.39, 19.56, 0.15, pale)
  f.box(13.6, 16.53, -0.3, 28.2, 17.29, 0.12, trim)
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(front, ring, fit.roof)
  // Light coping over the taller volume sits well back from Second Avenue.
  front.box(0.15, 23.91, -9.31, 10, 24.94, -9, brick)
  front.box(0.12, 24.86, -9.38, 10.03, 25.04, -8.95, trim)
  front.box(0.12, 11.3, -0.27, 0.42, 12.27, 0.025, stone)
  panel(front, 0, 0, 0.42, 12.27, 0.035, stone)
  arcade(front, 0.42, 17.4, 5)
  arcade(front, 27.42, front.length, 1)
  portal(front)
  returnWall(rowFrame(batch, ring[1], ring[2], -0.68))
}
