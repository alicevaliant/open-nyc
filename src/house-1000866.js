import { rowFrame } from './row-frame.js'

const stone = 0xc4b7a8, pale = 0xe2d7c5, shade = 0x948576, granite = 0xb8a99b
const iron = 0x21232d, lead = 0x343641, glass = 0x445665

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Clip each roof slope against the other three over the actual tapering plan.
function roof(f, planes) {
  const { face, length } = f
  const plan = [[0, 0], [length, 0], [51.82187, 10.89867], [0.17731, 10.60315]]
  const height = ([a, b, c], [x, d]) => a + b * x + c * d
  for (const [i, p] of planes.entries()) {
    let outline = plan
    for (const q of planes) {
      if (q === p) continue
      const next = []
      for (const [j, a] of outline.entries()) {
        const b = outline[(j + 1) % outline.length]
        const u = height(p, a) - height(q, a), v = height(p, b) - height(q, b)
        if (u <= 0) next.push(a)
        if ((u < 0) !== (v < 0)) next.push(a.map((t, k) => t + (b[k] - t) * u / (u - v)))
      }
      outline = next
    }
    const points = outline.map(a => [a[0], height(p, a), -a[1]])
    for (const [j, v] of points.entries()) {
      const u = points[(j + 1) % points.length]
      // Close each exterior edge at the side-wall band, including the hip cuts.
      if (v[2] === 0 && u[2] === 0) continue
      if (plan.some(([x, d], k) => {
        const [a, b] = plan[(k + 1) % plan.length]
        return [v, u].every(t => Math.abs((t[0] - x) * (b - d) + (t[2] + d) * (a - x)) < 1e-6)
      })) face([[v[0], 17.1, v[2]], [u[0], 17.1, u[2]], u, v], pale)
    }
    for (let j = 2; j < points.length; j++) face([points[0], points[j - 1], points[j]], 0xbd6648, 5, [1, 0.76, 0.93, 0.82][i])
  }
  for (let i = 1; i < 4; i++) {
    const a = plan[i], b = plan[(i + 1) % 4]
    for (const [lo, hi, color] of [[-0.48, 2.15, granite], [2.15, 2.32, pale], [2.32, 13.35, stone],
      [13.35, 13.48, shade], [13.48, 16.67, pale], [16.67, 17.1, shade]]) {
      face([[a[0], lo, -a[1]], [b[0], lo, -b[1]], [b[0], hi, -b[1]], [a[0], hi, -a[1]]], color)
    }
  }
}

function stonework(f, l, y, r, h) {
  const n = Math.round((h - y) / 0.57)
  for (let i = 0; i < n; i++) {
    const b = y + (h - y) * i / n, t = y + (h - y) * (i + 1) / n
    const mid = l + (r - l) * (i % 2 ? 0.39 : 0.63)
    for (const [a, c] of r - l > 1.3 ? [[l, mid], [mid, r]] : [[l, r]]) {
      const d = Math.min((c - a) * 0.37, 0.12)
      const base = [[a, b, 0], [c, b, 0], [c, t, 0], [a, t, 0]]
      const ridge = [[a + d, b + 0.13, 0.072], [c - d, b + 0.13, 0.072], [c - d, t - 0.13, 0.072], [a + d, t - 0.13, 0.072]]
      f.face(ridge, stone)
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4
        f.face([base[k], base[j], ridge[j], ridge[k]], stone, 0, [0.71, 0.84, 1.11, 0.96][k])
      }
    }
  }
}

function pair(f, x, y, h, cap) {
  const l = x - 0.74, r = x + 0.74
  for (const a of [l, r]) f.face([[a, y, 0], [a, h, 0], [a, h, -0.25], [a, y, -0.25]], shade)
  for (const t of [y, h]) f.face([[l, t, -0.25], [r, t, -0.25], [r, t, 0], [l, t, 0]], shade)
  panel(f, l, y, r, h, -0.25, cap ? 0x647886 : glass, 9.375)
  for (const a of [l, x - 0.065, r - 0.072]) panel(f, a, y, a + (a < x && a > l ? 0.13 : 0.072), h, -0.171, iron)
  for (const t of [y, (y + h) / 2, h - 0.06]) panel(f, l, t, r, t + 0.06, -0.185, iron)
  if (!cap) {
    f.box(x - 1.02, y - 0.19, -0.09, x + 1.02, y, 0.25, pale)
    for (const u of [x - 0.85, x + 0.59]) f.box(u, y - 0.42, 0, u + 0.26, y - 0.19, 0.16, granite)
  }
}

function arcade(f, x, i, { spring, radius, upper }) {
  const { face, box } = f
  const sill = upper[0][0], left = x - radius, right = x + radius
  const gate = i === 2 || i === 8, door = i === 5
  const base = door ? 0.14 : 2.24, r = 0.978, depth = -0.42
  const arc = (j, a, z) => [x - a * Math.cos(j * Math.PI / 14), spring + a * Math.sin(j * Math.PI / 14), z]
  for (let j = 0; j < 14; j++) {
    const a = arc(j, radius, 0), b = arc(j + 1, radius, 0)
    const c = arc(j, r, -0.06), d = arc(j + 1, r, -0.06)
    face([a, b, [b[0], sill, 0], [a[0], sill, 0]], stone)
    face([a, b, d, c], pale)
    face([c, d, arc(j + 1, r, depth), arc(j, r, depth)], shade)
    face([[x, spring, depth], arc(j, r, depth), arc(j + 1, r, depth)], glass, 9.375)
    if (j > 1 && j < 12) {
      const apex = (k, gap) => [left + radius * (k - 2) / 5 + gap, sill - 0.2, 0.054]
      face([arc(j, radius, 0.006), arc(j + 1, radius, 0.006), apex(j + 1, -0.019), apex(j, 0.019)], j % 2 ? granite : pale)
    }
  }
  for (const sign of [-1, 1]) {
    const a = x + sign * radius, b = x + sign * r
    face([[a, base, 0], [b, base, -0.06], [b, spring, -0.06], [a, spring, 0]], pale)
    face([[b, base, -0.06], [b, base, depth], [b, spring, depth], [b, spring, -0.06]], shade)
  }
  panel(f, x - r, base, x + r, spring, depth, door ? 0x282124 : glass, door ? 0 : 9.375)
  for (let j = -4; j <= 4; j++) {
    const u = 0.207 * j, y = spring + Math.sqrt(r * r - u * u)
    const w = j % 3 === 0 ? 0.033 : 0.014
    if (j % 3 === 0 || (!gate && !door)) panel(f, x + u - w, 6.34, x + u + w, y, -0.31, iron)
    if (!door) panel(f, x + u - w, base, x + u + w, 5.29, -0.308, iron)
  }
  for (const y of [2.4, 3.1, 3.86, 4.59, 5.23, 6.31, 7.3]) {
    if (!door || y > 6) panel(f, x - r, y, x + r, y + 0.048, -0.28, iron)
  }
  if (gate) {
    box(left, 5.25, -0.416, right, 6.35, -0.028, granite)
    box(left, 5.84, -0.18, right, 5.95, 0.061, pale)
    for (const s of [-1, 1]) box(x + 0.77 * s - 0.16, 5.52, -0.12, x + 0.77 * s + 0.16, 5.86, 0.057, stone)
  } else if (!door) {
    panel(f, x - r, 5.25, x + r, 6.36, -0.224, iron)
    for (const y of [5.34, 5.59, 6.12, 6.24]) panel(f, x - r, y, x + r, y + 0.053, -0.211, lead)
  }
  if (!door) box(left - 0.16, base - 0.15, -0.44, right + 0.16, base, 0.15, pale)
}

function portal(f, x) {
  const { box, face } = f
  for (let j = 0; j < 2; j++) box(x - 2.67, -0.2, -0.43, x + 2.67, 0.18 - j * 0.09, 1.31 + j * 0.27, granite)
  box(x - 0.039, 0.18, -0.422, x + 0.039, 4.47, -0.312, lead)
  for (const s of [-1, 1]) {
    const u = x + 1.95 * s
    box(u - 0.45, 0.17, -0.17, u + 0.45, 0.42, 1.35, stone)
    box(u - 0.45, 4.39, -0.17, u + 0.45, 4.64, 1.37, pale)
    const column = (j, y, r) => [u + r * Math.cos(j * Math.PI / 6), y, 0.88 + r * Math.sin(j * Math.PI / 6)]
    const profile = [[0.42, 0.43], [0.56, 0.43], [0.64, 0.334], [4.12, 0.33], [4.22, 0.399], [4.39, 0.415]]
    for (let j = 0; j < 12; j++) {
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1], b = profile[k]
        face([column(j, ...a), column(j + 1, ...a), column(j + 1, ...b), column(j, ...b)], stone, 0, 0.91 + 0.12 * Math.cos(j * Math.PI / 6))
      }
    }
    for (const h of [1.14, 1.81, 2.48, 3.15, 3.82]) box(u - 0.341, h, 0.55, u + 0.341, h + 0.045, 1.225, granite)
    const lamp = x + 2.73 * s
    box(lamp - 0.045, -0.12, 1.54, lamp + 0.045, 2.47, 1.63, iron)
    box(lamp - 0.195, 2.43, 1.41, lamp + 0.195, 2.51, 1.77, lead)
    for (let j = 0; j < 8; j++) {
      const p = k => [lamp + Math.cos(k * Math.PI / 4) * 0.224, 2.714, 1.59 + Math.sin(k * Math.PI / 4) * 0.224]
      for (const y of [2.49, 2.96]) face([[lamp, y, 1.59], p(j), p(j + 1)], 0x83dca4)
    }
  }
  box(x - 2.6, 4.61, -0.073, x + 2.6, 5.19, 1.38, shade)
  box(x - 2.76, 5.18, -0.031, x + 2.76, 5.42, 1.53, pale)
  box(x - 2.64, 6.27, -0.034, x + 2.64, 6.44, 1.45, pale)
  for (const u of [x - 2.48, x + 1.71]) box(u, 5.4, -0.012, u + 0.77, 6.29, 1.37, stone)
  for (let j = -6; j <= 6; j++) {
    const u = x + j * 0.256
    box(u - 0.056, 5.38, 1.164, u + 0.056, 6.29, 1.315, stone)
    box(u - 0.089, 5.5, 1.127, u + 0.089, 5.88, 1.352, pale)
    box(u - 0.074, 4.72, 1.37, u + 0.074, 5.072, 1.43, granite)
  }
  face([[x - 0.77, 14.12, 0.19], [x + 0.77, 14.12, 0.19], [x, 12.43, 0.28]], shade)
  face([[x - 0.56, 13.86, 0.27], [x + 0.56, 13.86, 0.27], [x, 12.73, 0.35]], pale)
}

function facade(f, fit) {
  const { box, length } = f, { axes, radius, upper } = fit
  const [[a, b], [c, d]] = upper
  for (const [i, x] of axes.entries()) {
    const l = i ? (axes[i - 1] + x) / 2 : 0, r = i === 10 ? length : (axes[i + 1] + x) / 2
    for (const [u, v] of [[l, x - radius], [x + radius, r]]) {
      stonework(f, u, 2.24, v, a)
      panel(f, u, -0.47, v, 2.24, 0, granite)
    }
    if (i !== 5) panel(f, x - radius, -0.47, x + radius, 2.24, 0, granite)
    arcade(f, x, i, fit)
    for (const [u, v] of [[l, x - 0.74], [x + 0.74, r]]) {
      stonework(f, u, a, v, b)
      panel(f, u, c, v, d, 0, pale)
    }
    pair(f, x, a, b, false)
    pair(f, x, c, d, true)
  }
  stonework(f, 0, b, length / 2, 13.33)
  stonework(f, length / 2, b, length, 13.33)
  panel(f, 0, 13.33, length, c, 0, pale)
  panel(f, 0, d, length, 17.74, 0, pale)
  for (const [y, h, z, color] of [[13.29, 13.4, 0.09, shade], [14.05, 14.24, 0.12, stone], [14.24, 14.33, 0.18, pale],
    [16.47, 16.57, 0.16, shade], [16.75, 16.84, 0.32, pale], [16.85, 17.34, 0.15, granite],
    [17.32, 17.51, 0.78, stone], [17.5, 17.71, 0.91, pale]]) box(-0.08, y, -0.15, length + 0.08, h, z, color)
  for (let x = 0.23; x < length; x += 0.847) box(x, 16.84, 0.12, x + 0.29, 17.34, 0.61, pale)
  for (let x = 0.07; x < length; x += 0.219) panel(f, x, 16.57, x + 0.115, 16.75, 0.186, granite)
  portal(f, axes[5])
}

export function draw(batch, { ring: [a, b], fit }) {
  const f = rowFrame(batch, a, b, -0.68)
  roof(f, fit.planes)
  facade(f, fit)
}
