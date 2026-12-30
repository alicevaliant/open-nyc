import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const stone = 0xdbc5ad, trim = 0xf1dfc6, sand = 0xb79c86, shade = 0x755f52
const bronze = 0x473937, iron = 0x24222b, lead = 0x4e4752, gilt = 0xcd9860
const pi = Math.PI

function arc(x, y, r, full = false) {
  return Array.from({ length: full ? 32 : 17 }, (_, i) =>
    [x + r * Math.cos(i * pi / 16), y + r * Math.sin(i * pi / 16)])
}

function outline([x, y, spring, r]) {
  return [[x + r, y], ...arc(x, spring, r), [x - r, y]]
}

function rect(x, y, r, top) {
  return [[x - r, y], [x + r, y], [x + r, top], [x - r, top]]
}

function panel({ face }, points, z, color, kind = 0) {
  face(points.map(p => [...p, z]), color, kind)
}

function ring(f, x, y, r, width, z, color, full = false) {
  const a = arc(x, y, r, full), b = arc(x, y, r + width, full)
  for (let i = 0; i < (full ? 32 : 16); i++) {
    const j = (i + 1) % a.length
    panel(f, [a[i], b[i], b[j], a[j]], z, color)
    f.face([[...a[i], z], [...a[j], z], [...a[j], -0.01], [...a[i], -0.01]], sand)
    f.face([[...b[i], z], [...b[j], z], [...b[j], -0.01], [...b[i], -0.01]], shade)
  }
}

function shell(f, holes, [a, b, c, fold]) {
  const { face, length: w } = f
  const outer = rect(w / 2, -0.46, w / 2, 12.53)
  const cuts = [], points = [...outer]
  for (const hole of holes) {
    cuts.push(points.length)
    points.push(...hole)
    let p = hole.at(-1)
    for (const q of hole) {
      face([[...p, 0], [...q, 0], [...q, -0.25], [...p, -0.25]], sand, 0, 0.69)
      p = q
    }
  }
  const ids = earcut(points.flat(), cuts)
  for (let i = 0; i < ids.length; i += 3) panel(f, ids.slice(i, i + 3).map(k => points[k]), 0, stone)
  // Preserve both slight skews in the map and the shallow valley in the laser profile.
  const roof = (x, d) => [x, a + b * d + c * Math.max(d - fold, 0), -d]
  const l = roof(0.3985, 26.9445), r = roof(7.29555, 26.546)
  const p = roof(l[0] * fold / -l[2], fold), q = roof(w + (r[0] - w) * fold / -r[2], fold)
  const u = roof(0, 0), v = roof(w, 0)
  face([u, v, q, p], 0x787373, 5)
  face([p, q, r, l], 0x787373, 5)
  for (const [s, t] of [[u, p], [p, l], [l, r], [r, q], [q, v]]) {
    face([s, t, [t[0], -0.46, t[2]], [s[0], -0.46, s[2]]], 0xb08c72)
  }
  f.box(0, a, -0.3, w, 12.53, -0.005, sand)
}

function star(f, x, y, radius, z, color) {
  for (const sign of [-1, 1]) {
    const tri = r => [0, 1, 2].map(i => [x + r * Math.sin(i * pi * 2 / 3), y + sign * r * Math.cos(i * pi * 2 / 3)])
    const a = tri(radius), b = tri(radius * 0.81)
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      panel(f, [a[i], a[j], b[j], b[i]], z, color)
    }
  }
}

function fan(f, x, y, r, color, z, kind = 0) {
  const a = arc(x, y, r)
  for (let i = 0; i < 16; i++) panel(f, [[x, y], a[i], a[i + 1]], z, color, kind)
}

function glass(f, x, y, top, r, round, wide = false) {
  const { box } = f
  panel(f, rect(x, y, r, top), -0.215, wide ? 0xc7a577 : 0x687476, 9.375)
  if (round) {
    fan(f, x, top, r, wide ? 0xd7b87c : 0x484a58, -0.215, 9.375)
    ring(f, x, top, r, 0.105, 0.098, sand)
    ring(f, x, top, r + 0.105, 0.069, 0.134, trim)
    ring(f, x, top, r + 0.174, 0.048, 0.068, sand)
    if (wide) star(f, x, top + 0.25, 0.42, -0.138, 0x524d78)
    for (const s of [-1, 1]) box(x + s * (r + 0.1) - 0.12, top - 0.12, -0.04, x + s * (r + 0.1) + 0.12, top, 0.15, trim)
  } else box(x - r - 0.12, top, -0.01, x + r + 0.12, top + 0.088, 0.124, trim)
  if (wide) {
    for (const s of [-1, 1]) {
      const u = x + s * 0.578
      box(u - 0.013, y, -0.203, u + 0.013, top, -0.13, gilt)
    }
    for (let i = 0; i < 5; i++) {
      const h = y + (top - y) * (i + 0.5) / 5
      panel(f, rect(x, h - 0.024, 0.554, h + 0.024), -0.186, i % 2 ? 0x9a7560 : 0xb1c2c2)
    }
  }
  const n = wide ? 5 : 3
  for (const s of [-1, 1]) {
    const u = x + s * (r - 0.088)
    box(u - 0.07, y, -0.22, u + 0.07, top, -0.195, 0x46507b)
    for (let j = 0; j < n; j++) {
      const v = y + (top - y) * (j + 0.5) / n
      panel(f, [[u, v + 0.089], [u + 0.06, v], [u, v - 0.089], [u - 0.06, v]], -0.184, j % 2 ? 0xa56253 : gilt)
    }
    box(u - 0.02, y, -0.214, u + 0.02, top, -0.091, lead)
    const t = x + s * (r + 0.05)
    box(t - 0.05, y, -0.015, t + 0.05, top - (round ? 0.12 : 0), 0.069, trim)
  }
  for (let j = 0; j <= n; j++) {
    const t = y + (top - y) * j / n
    box(x - r, t - 0.021, -0.205, x + r, t + 0.021, -0.081, lead)
  }
  box(x - r - 0.155, y - 0.083, -0.18, x + r + 0.155, y, 0.119, trim)
}

function entry(f, [x, y, spring, r]) {
  const { box } = f
  panel(f, rect(x, y, r, spring), -0.23, iron)
  fan(f, x, spring, r, 0x2e272c, -0.23)
  const rays = arc(x, spring, r)
  for (let i = 1; i < 16; i += 2) {
    const [u, v] = rays[i]
    panel(f, [[x, spring], [u - 0.031, v], [u + 0.031, v]], -0.184, 0x846c58)
  }
  for (const [dr, w, z, color] of [[0, 0.08, 0.092, sand], [0.08, 0.087, 0.155, trim], [0.167, 0.083, 0.073, sand]]) {
    ring(f, x, spring, r + dr, w, z, color)
  }
  for (const s of [-1, 1]) {
    const mid = x + s * r / 2
    box(mid - 0.368, y, -0.22, mid + 0.368, 4.73, -0.177, bronze)
    for (const [a, b] of [[1.76, 2.43], [2.55, 3.09], [3.26, 3.83], [3.96, 4.57]]) {
      panel(f, rect(mid, a, 0.298, b), -0.169, a < 3.1 ? iron : 0x45505b, a < 3.1 ? 0 : 9.375)
      box(mid - 0.31, a - 0.035, -0.18, mid + 0.31, a, -0.132, 0x735644)
    }
    const u = x + s * (r + 0.093)
    box(u - 0.09, y, -0.137, u + 0.09, spring, 0.088, trim)
    box(u - 0.132, spring - 0.14, -0.088, u + 0.132, spring, 0.17, sand)
  }
  box(x - r, 4.72, -0.221, x + r, 4.8, -0.094, bronze)
  box(x - r, spring - 0.053, -0.21, x + r, spring, -0.075, bronze)
  box(x - 0.12, 2.65, -0.19, x - 0.077, 3.06, -0.11, gilt)
}

function orders(f) {
  const { box, length: w } = f
  for (const [y, h, z, color] of [
    [2.63, 2.82, 0.085, sand], [2.82, 2.94, 0.188, trim], [2.94, 3, 0.224, stone],
    [7.36, 7.46, 0.202, trim], [7.46, 7.73, 0.128, stone], [7.73, 7.85, 0.239, trim],
    [7.85, 8.14, 0.143, sand], [8.14, 8.22, 0.309, trim], [8.22, 8.29, 0.367, stone],
    [11.45, 11.54, 0.211, trim], [11.54, 11.97, 0.118, stone], [11.97, 12.1, 0.187, sand],
    [12.1, 12.27, 0.155, shade], [12.27, 12.43, 0.307, stone], [12.43, 12.53, 0.373, trim],
  ]) box(0, y, -0.055, w, h, z, color)
  for (const y of [8.02, 12.146]) for (let j = 0; j < 40; j++) {
    const x = (j + 0.5) * w / 40
    box(x - 0.046, y, 0.132, x + 0.046, y + 0.117, 0.247, trim)
  }
  for (const [y, top] of [[3, 7.36], [8.29, 11.45]]) {
    for (const x of [0.314, 2.047, 4.553, 6.35]) {
      box(x - 0.227, y, -0.038, x + 0.227, top - 0.25, 0.112, stone)
      box(x - 0.271, y, -0.028, x + 0.271, y + 0.094, 0.173, trim)
      box(x - 0.243, y + 0.094, -0.02, x + 0.243, y + 0.16, 0.146, sand)
      box(x - 0.272, top - 0.38, -0.01, x + 0.272, top - 0.299, 0.149, trim)
      box(x - 0.282, top - 0.299, -0.02, x + 0.282, top - 0.051, 0.174, sand)
      box(x - 0.315, top - 0.051, -0.01, x + 0.315, top, 0.224, trim)
      for (const s of [-1, 0, 1]) {
        panel(f, [[x + s * 0.088, top - 0.287], [x + s * 0.18 - 0.08, top - 0.081],
          [x + s * 0.18, top - 0.056], [x + s * 0.18 + 0.08, top - 0.081]], 0.186, trim)
      }
    }
  }
  box(2.49, 6.34, -0.017, 4.11, 7.01, 0.058, sand)
  box(2.54, 6.39, 0.047, 4.06, 6.96, 0.076, stone)
  for (const h of [6.33, 6.98]) box(2.415, h, 0.005, 4.185, h + 0.056, 0.116, trim)
  // Segmental crown with a radiating shell below the doubled coping.
  const pt = (i, r, z) => [3.32 + r * Math.sin(i * 0.089), 11.38 + r * Math.cos(i * 0.089), z]
  for (let i = -9; i < 9; i++) {
    const band = (r, z, s, t, color) => f.face([pt(i, r, z), pt(i + 1, r, z), pt(i + 1, s, t), pt(i, s, t)], color)
    band(1.81, -0.18, 1.81, 0.274, trim)
    band(1.81, 0.274, 1.68, 0.274, stone)
    band(1.68, 0.274, 1.62, 0.148, sand)
    band(1.62, 0.148, 1.55, 0.148, trim)
    f.face([[3.32, 12.42, 0.074], pt(i, 1.56, 0.074), pt(i + 1, 1.56, 0.074)], i % 2 ? sand : trim)
    f.face([[3.32, 12.42, -0.18], pt(i, 1.81, -0.18), pt(i + 1, 1.81, -0.18)], sand)
  }
  box(3.098, 13.14, -0.19, 3.542, 13.28, 0.222, sand)
}

function stair(f, x) {
  const { box, face } = f
  box(x - 0.93, -0.13, -0.25, x + 0.93, 1.61, 0.46, stone)
  for (let i = 0; i < 8; i++) {
    const z = 0.46 + i * 0.247, t = (8 - i) * 1.61 / 9
    box(x - 0.91, -0.11, z, x + 0.91, t, z + 0.247, sand)
    box(x - 0.93, t - 0.042, z, x + 0.93, t, z + 0.276, trim)
  }
  for (const s of [-1, 1]) {
    const u = x + 1.147 * s
    box(u - 0.217, -0.108, -0.05, u + 0.217, 1.222, 2.562, stone)
    box(u - 0.249, 1.222, 2.073, u + 0.249, 1.313, 2.594, trim)
    const rail = z => 2.44 - Math.max(0, z - 0.46) * 0.696
    const rx = x + s * 0.927
    box(rx - 0.027, 2.41, 0, rx + 0.027, 2.47, 0.46, iron)
    for (const dx of [-0.027, 0.027]) {
      const side = z => [[rx + dx, rail(z) - 0.03, z], [rx + dx, rail(z) + 0.03, z]]
      face([...side(0.46), ...side(2.084).reverse()], iron)
    }
    for (const z of [0.4, 1.21, 1.94]) box(rx - 0.021, 1.17, z - 0.021, rx + 0.021, rail(z), z + 0.021, iron)
  }
  for (const [l, r, z, h, n] of [[0, 1.931, 1.93, 2.01, 13], [2.369, 4.231, 2.494, 2.019, 12], [4.664, 6.68, 1.93, 2.01, 14]]) {
    for (const y of [0.148, h - 0.112]) box(l, y, z - 0.024, r, y + 0.037, z + 0.024, iron)
    for (let j = 0; j <= n; j++) {
      const u = l + (r - l) * j / n
      box(u - 0.016, 0.017, z - 0.016, u + 0.016, h, z + 0.016, iron)
    }
  }
  for (const u of [0.163, 6.504]) {
    box(u - 0.152, -0.14, 1.704, u + 0.152, 2.069, 2.074, stone)
    box(u - 0.168, 1.991, 1.667, u + 0.168, 2.087, 2.109, trim)
    const rim = [[u - 0.166, 2.087, 1.67], [u + 0.166, 2.087, 1.67],
      [u + 0.166, 2.087, 2.107], [u - 0.166, 2.087, 2.107]]
    for (let j = 0; j < 4; j++) face([rim[j], rim[(j + 1) % 4], [u, 2.292, 1.887]], j % 2 ? sand : trim)
  }
  box(5.119, 1.019, 1.931, 5.698, 1.733, 1.99, iron)
  box(5.17, 1.09, 1.984, 5.647, 1.582, 2.008, stone)
}

export function draw(m, { ring: [a, b], fit }) {
  const f = rowFrame(m, a, b, -0.68)
  const { lowerAxes, upperAxes, entry: door, oculusHeight: y } = fit
  const heads = upperAxes.map((x, i) => [x, 8.336, i === 1 ? 10.034 : 10.031, i === 1 ? 0.769 : 0.434])
  const holes = [outline(door), ...heads.map(outline)]
  for (const x of lowerAxes) holes.push(rect(x, 0, 0.49, 2.27), rect(x, 3.521, 0.39, 5.67), arc(x, y, 0.369, true))
  shell(f, holes, fit.roof)
  for (const x of lowerAxes) {
    panel(f, rect(x, 0, 0.49, 2.27), -0.212, iron)
    f.box(x - 0.631, 2.27, -0.012, x + 0.631, 2.35, 0.085, trim)
    glass(f, x, 3.521, 5.67, 0.39, false)
    panel(f, rect(x, y - 0.375, 0.375, y + 0.375), -0.221, 0x414359, 9.375)
    ring(f, x, y, 0.369, 0.094, 0.079, sand, true)
    ring(f, x, y, 0.463, 0.087, 0.133, trim, true)
    star(f, x, y, 0.362, -0.116, iron)
  }
  heads.forEach((window, i) => glass(f, ...window, true, i === 1))
  entry(f, door)
  orders(f)
  stair(f, door[0])
}
