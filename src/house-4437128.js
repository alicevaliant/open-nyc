import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// 82nd Street elevation. The upper row of three windows is repeated twice
// below. The tall central glazing wraps a smaller stone-framed opening.
const brick = 0x995338, stone = 0xd1c6b1, lintel = 0xe1d6bf, shade = 0x887c6c
const dark = 0x292a30, sash = 0xc3c5bc, pane = 0x557284, gold = 0xeac47c

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

function glazing(f, l, y, r, t, cols, rows, z = -0.136) {
  panel(f, l, y, r, t, z, pane, 9.375)
  for (let i = 0; i <= cols; i++) {
    const x = l + (r - l) * i / cols
    const w = i % 2 ? 0.015 : 0.028
    panel(f, x - w, y, x + w, t, z + 0.023, sash)
  }
  for (let i = 0; i <= rows; i++) {
    const h = y + (t - y) * i / rows
    const w = i % 2 ? 0.015 : 0.033
    panel(f, l, h - w, r, h + w, z + 0.031, sash)
  }
}

function pediment({ face }, x, y, width, rise, z) {
  const tri = (d) => [[x - width / 2, y, d], [x + width / 2, y, d], [x, y + rise, d]]
  const a = tri(z), b = tri(z - 0.6)
  face(a, stone)
  face(b, shade)
  for (let i = 0; i < 2; i++) {
    face([a[i], a[2], b[2], b[i]], lintel)
    const lower = ([x, y]) => [x, y - 0.092, z + 0.019]
    face([a[i], a[2], lower(a[2]), lower(a[i])], lintel)
  }
}

// A shallow segmental head, with a real underside at the entrance.
function arch({ face }, x, spring, r, rise, t, z, depth) {
  const point = (i, d) => {
    const u = i / 8 - 1
    return [x + u * r, spring + rise * (1 - u * u), d]
  }
  for (let i = 0; i < 16; i++) {
    const a = point(i, z), b = point(i + 1, z)
    face([a, b, [b[0], t, z], [a[0], t, z]], stone)
    face([a, b, point(i + 1, z - depth), point(i, z - depth)], shade)
  }
}

function classroom(f, x) {
  const { box } = f
  for (const u of [-3, 2.26]) box(x + u, 5.3, -0.32, x + u + 0.74, 16.84, 0.101, stone)
  for (const u of [-0.754, 0.754]) box(x + u - 0.108, 5.3, -0.31, x + u + 0.108, 16.84, 0.08, stone)
  for (const u of [-3, 2.26]) {
    for (const y of [6.78, 8.68, 10.6, 12.51, 14.38, 16.26]) {
      panel(f, x + u, y, x + u + 0.74, y + 0.023, 0.112, shade)
    }
  }
  for (const [y, bottom] of [[6.87, 5.31], [10.7, 8.68], [14.47, 12.51]]) {
    for (const offset of [-1.507, 0, 1.507]) {
      const u = x + offset, m = (y + bottom) / 2
      box(u - 0.66, bottom, -0.31, u + 0.66, y - 0.09, -0.018, brick)
      for (let v = bottom + 0.068; v < y - 0.11; v += 0.081) {
        panel(f, u - 0.645, v, u + 0.645, v + 0.012, -0.009, 0xaf7054)
      }
      for (const dx of [-0.216, 0.216]) for (const dy of [-0.224, 0.224]) {
        panel(f, u + dx - 0.107, m + dy - 0.116, u + dx + 0.107, m + dy + 0.116, 0.008, lintel)
      }
      glazing(f, u - 0.646, y, u + 0.646, y + 1.81, 4, 4)
      box(u - 0.66, y - 0.09, -0.282, u + 0.66, y, 0.075, stone)
    }
  }
  box(x - 3, 16.28, -0.32, x + 3, 16.84, 0.116, stone)
  box(x - 3.09, 16.84, -0.32, x + 3.09, 17.36, 0.263, stone)
  box(x - 3.17, 17.36, -0.4, x + 3.17, 17.5, 0.333, lintel)
  box(x - 2.84, 17.5, -0.48, x + 2.84, 18.78, 0.048, stone)
  box(x - 1.86, 18.78, -0.56, x + 1.86, 19.08, 0.066, stone)
  panel(f, x - 1.7, 17.72, x + 1.7, 18.38, 0.056, 0xc6b9a1)
  arch(f, x, 17.72, 1.7, 0.562, 18.42, 0.108, 0.055)
  pediment(f, x, 19.08, 4.36, 1.37, 0.192)
}

function hall(f, x) {
  const { box } = f
  for (const sign of [-1, 1]) {
    const u = x + sign * 3.28
    box(u - 0.16, 5.31, -0.32, u + 0.16, 16.28, 0.091, stone)
    glazing(f, u - sign * 0.644 - 0.486, 10, u - sign * 0.644 + 0.486, 16.28, 3, 12)
  }
  for (const u of [-2.12, 0, 2.12]) {
    glazing(f, x + u - 0.865, 6.61, x + u + 0.865, 8.46, 4, 4)
    arch(f, x + u, 8.84, 0.885, 0.206, 9.35, 0.15, 0.061)
  }
  for (const u of [-1.06, 1.06]) box(x + u - 0.19, 6.21, -0.31, x + u + 0.19, 9.37, 0.11, stone)
  box(x - 3.15, 8.46, -0.31, x + 3.15, 10, 0.075, stone)
  box(x - 3.19, 9.91, -0.28, x + 3.19, 10.012, 0.164, lintel)
  for (const y of [8.46, 9.376, 9.86]) panel(f, x - 3.15, y, x + 3.15, y + 0.031, 0.092, shade)
  for (let i = -2; i < 2; i++) glazing(f, x + i * 1.065, 14.02, x + (i + 1) * 1.065, 16.28, 3, 4)
  box(x - 2.15, 10, -0.3, x + 2.15, 10.82, 0.157, stone)
  for (const d of [-2.15, 1.17]) box(x + d, 10.82, -0.3, x + d + 0.98, 13.1, 0.157, stone)
  glazing(f, x - 1.17, 10.82, x + 1.17, 13.1, 4, 4, -0.09)
  box(x - 1.28, 10.75, -0.17, x + 1.28, 10.85, 0.234, lintel)
  box(x - 2.15, 13.1, -0.3, x + 2.15, 14.02, 0.163, stone)
  pediment(f, x, 14.02, 2.2, 1.17, 0.16)
  box(x - 3.43, 16.28, -0.31, x + 3.43, 17.3, 0.133, stone)
  box(x - 3.54, 17.3, -0.36, x + 3.54, 17.49, 0.298, lintel)
  box(x - 2.68, 17.49, -0.41, x + 2.68, 18.78, 0.061, stone)
  for (let i = -10; i <= 10; i++) panel(f, x + i * 0.228, 17.62, x + i * 0.228 + 0.037, 18.68, 0.079, 0xb4a687)
}

function entry(f, x) {
  const { box } = f
  panel(f, x - 4.63, -1, x + 4.63, 6.31, -0.83, dark)
  for (const sign of [-1, 1]) {
    const u = x + sign * 4.16
    box(u - 0.86, -1, -0.91, u + 0.86, 6.32, 1.33, 0xb4a78c)
    for (let y = 0.26; y < 6.25; y += 0.139) panel(f, u - 0.85, y, u + 0.85, y + 0.014, 1.345, shade)
    box(u - 0.42, -1, 1.29, u + 0.42, 6.79, 1.63, stone)
    for (const y of [4.72, 6.71]) box(u - 0.456, y, 1.19, u + 0.456, y + 0.101, 1.68, shade)
    box(u - 0.105, 6.8, 1.12, u + 0.105, 7.03, 1.32, dark)
    box(u - 0.178, 7, 1.02, u + 0.178, 7.49, 1.39, 0x849aaa, 9.25)
    for (const y of [6.98, 7.45]) box(u - 0.215, y, 0.993, u + 0.215, y + 0.083, 1.43, dark)
    for (const dx of [-0.184, 0.155]) box(u + dx, 7, 1.39, u + dx + 0.032, 7.45, 1.425, dark)
    box(u - 0.062, 7.53, 1.16, u + 0.062, 7.678, 1.253, dark)
  }
  arch(f, x, 4.01, 3.31, 0.674, 4.87, 1.528, 2.373)
  box(x - 3.37, 4.87, -0.87, x + 3.37, 6.24, 1.527, stone)
  box(x - 3.37, 6.24, -0.31, x + 3.37, 6.37, 1.57, shade)
  box(x - 2.66, 5.12, 1.528, x + 2.66, 6.016, 1.573, 0xa68155)
  panel(f, x - 2.61, 5.16, x + 2.61, 5.974, 1.59, dark)
  lettering(f, 'P S  2 1 2', x, 5.404, 1.625, 2.43, 0.341, gold, 1, 0)
  box(x - 2.57, 3.1, -0.86, x + 2.57, 3.94, -0.341, stone)
  box(x - 2.66, 3.91, -0.86, x + 2.66, 4.039, -0.184, lintel)
  for (const dx of [-2.32, 0, 2.32]) box(x + dx - 0.175, -1, -0.864, x + dx + 0.175, 3.12, -0.412, stone)
  for (const dx of [-1.656, -0.657, 0.657, 1.656]) {
    box(x + dx - 0.482, 0.05, -0.84, x + dx + 0.482, 3.08, -0.611, 0x1b486c)
    box(x + dx - 0.034, 0.875, -0.61, x + dx + 0.034, 1.27, -0.557, 0x8c968f)
  }
  for (const dx of [-1.16, 1.16]) lettering(f, dx < 0 ? 'P.S.' : '212Q', x + dx, 2.38, -0.57, 0.91, 0.239, lintel, 1, 0)
  box(x - 3.4, -1, -0.92, x + 3.4, 0.073, 1.61, shade)
}

function ground(f, x) {
  const { box, face } = f
  box(x - 3, -1, -0.41, x + 3, 5.31, -0.239, stone)
  for (const dx of [-1.437, 1.437]) {
    const u = x + dx
    box(u - 0.866, 1, -0.25, u + 0.866, 3.12, -0.122, dark)
    for (const s of [-1, 1]) {
      const point = (sign, y, off) => [u + sign * s * 0.79 + off, y, -0.07]
      face([point(-1, 1, 0), point(-1, 1, 0.047), point(1, 3.11, 0.047), point(1, 3.11, 0)], shade)
      const jamb = u + s * 0.838
      box(jamb - 0.06, 0.93, -0.244, jamb + 0.06, 3.11, 0.084, lintel)
    }
  }
  box(x - 2.59, 0.85, -0.26, x + 2.59, 1, 0.127, lintel)
  box(x - 2.66, 3.12, -0.27, x + 2.66, 3.67, 0.038, stone)
  panel(f, x - 2.56, 4.31, x + 2.56, 5.23, -0.18, dark)
  arch(f, x, 4.31, 2.56, 0.663, 5.31, 0.089, 0.283)
  box(x - 2.65, 3.74, -0.27, x + 2.65, 4.31, 0.049, stone)
  for (const dx of [-2.98, 2.54]) box(x + dx, -1, -0.29, x + dx + 0.44, 5.3, 0.093, stone)
}

function cap({ face, box }, x, d, r, y, h) {
  const corners = [[x - r, y, -d + r], [x + r, y, -d + r], [x + r, y, -d - r], [x - r, y, -d - r]]
  box(x - r, y - 0.18, -d - r, x + r, y, -d + r, shade)
  for (let i = 0; i < 4; i++) face([corners[i], corners[(i + 1) % 4], [x, h, -d]], 0x727571, 5, [1, 0.83, 0.93, 0.76][i])
}

function roofs(f, fit) {
  const { box, face, length } = f
  const [low, high, rear] = fit.levels.map((level) => level[5])
  // Low rear court, deep spine and the setback over the four-storey street wall.
  box(-4.72, -1, -19.7, 49.445, high, -7.7, brick)
  box(-4.72, -1, -7.7, 0, high, 1.21, brick)
  box(0, -1, -7.7, length, low, -0.85, brick)
  box(0, 5.31, -0.87, length, low, -0.284, brick)
  box(0, low, -0.44, length, 18.65, 0, brick)
  box(0, 18.65, -0.46, length, 18.78, 0.029, lintel)
  for (const d of [7.7, 19.14]) box(-4.72, high, -d - 0.56, 49.445, 22.35, -d, shade)
  for (const x of [-4.72, 49.019]) box(x, high, -19.15, x + 0.426, 22.27, -8.24, stone)
  const court = [[-4.72, 19.7], [49.54, 19.7], [49.623, 28.292], [-4.72, 28.529]]
  face(court.map(([x, d]) => [x, rear, -d]), 0x948f82, 5)
  for (let i = 1; i < 4; i++) {
    const [x, d] = court[i], [u, v] = court[(i + 1) % 4]
    face([[x, -1, -d], [u, -1, -v], [u, rear, -v], [x, rear, -d]], brick)
  }
  for (const [x, start, w, d, t] of [[10, 1.1, 2.5, 5.5, 18.8], [13.8, 1.5, 2.6, 5.1, 18.84], [17.5, 1.1, 3.5, 5.3, 18.78], [22.2, 1.2, 2.1, 5.2, 18.87]]) {
    box(x, low, -start - d, x + w, t, -start, 0x858988)
  }
  box(-4.72, high, -3.78, 0.021, 22.64, 1.234, stone)
  cap(f, -2.42, 1.29, 2.51, 22.71, 27.46)
  box(45.5, high, -19.68, 49.5, 24.64, -10.54, brick)
  box(45.4, 24.64, -19.68, 49.53, 24.92, -10.54, stone)
  cap(f, 47.77, 17.63, 2.231, 24.97, 29)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roofs(f, fit)
  let left = 0
  for (const x of fit.pediments) {
    if (x > 30 && left < 30) left = 32.94
    if (x - 3 > left) {
      f.box(left, -1, -0.86, x - 3, 5.31, 0, 0xc7b9a3)
      f.box(left, 5.31, -0.32, x - 3, 17.64, 0, brick)
    }
    classroom(f, x)
    ground(f, x)
    left = x + 3
  }
  f.box(left, -1, -0.86, f.length, 5.31, 0, stone)
  f.box(left, 5.31, -0.31, f.length, 17.64, 0, brick)
  for (const [l, r] of [[23.13, 24.54], [31.42, 32.94]]) f.box(l, 5.31, -0.32, r, 17.64, 0, brick)
  for (const u of [23.8, 32.14]) {
    f.box(u - 0.198, 9.28, 0, u + 0.198, 9.703, 0.093, stone)
    f.box(u - 0.143, 9.333, 0.089, u + 0.143, 9.649, 0.107, 0x88959c)
  }
  hall(f, 27.98)
  entry(f, 27.98)
}
