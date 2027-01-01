import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { turned } from '../../kit/profiles.js'

// Coordinates here are (across, depth) from the west corner on W 46th.
function block({ face }, points, base, top, tint) {
  const indices = earcut(points.flat())
  const at = (i, y) => [points[i][0], y, -points[i][1]]
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(j => at(j, top)), 0x88817a, 5)
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    face([at(i, base), at(j, base), at(j, top), at(i, top)], tint, 0, i === 0 ? 1 : 0.83)
  }
}

function shell(f) {
  // The two small generated parts sit inside the lower wings, below their roofs.
  block(f, [[0, 0], [12.8, 0], [12.8, 14], [0.055, 14]], -0.55, 17.35, brick)
  block(f, [[0.055, 14], [10, 14], [10, 29], [5.79, 29], [5.79, 30.63], [0.12, 30.6]], -0.55, 21.19, brick)
  block(f, [[28.9, 0], [f.length, 0], [38.17, 10], [28.9, 10]], -0.55, 17.41, brick)
  block(f, [[30, 10], [38.17, 10], [37.97, 26.73], [34.32, 26.78], [30, 26.78]], -0.55, 20.68, brick)
  block(f, [[10, 14], [13, 14], [13, 44], [9.85, 44], [9.85, 29], [10, 29]], -0.55, 10.34, brick)
  block(f, [[28.5, 10], [30, 10], [30, 44], [28.5, 44]], -0.55, 10.2, brick)
  block(f, [[30, 26.78], [34.32, 26.78], [34.2, 44], [30, 44]], -0.55, 5.99, brick)
  block(f, [[5.79, 29], [9.85, 29], [9.85, 44], [5.67, 44]], -0.55, 4.3, brick)
  block(f, [[5.67, 44], [12, 44], [12, 61], [5.52, 61.01]], -0.55, 15.06, brick)
  block(f, [[12, 44], [26, 44], [26, 59.24], [25.65, 59.23], [23.15, 60.95], [12, 61]], -0.55, 13.95, brick)
  block(f, [[26, 44], [34.2, 44], [34.09, 60.8], [26.4, 60.68], [26.66, 59.27], [26, 59.24]], -0.55, 10.43, brick)

  // High nave and hipped end. The scan catches the ridge and eaves much
  // better than the pitched metal planes between them.
  const end = [[28.9, 45.4], [27.35, 49.3], [24.2, 52.4], [21, 53.2], [17.7, 52.4], [14.55, 49.5], [12.8, 45.4]]
  block(f, [[12.8, 0], [28.9, 0], ...end], -0.55, 25.05, brick)
  const peak = [20.95, 34.83, -45.4], ridge = [20.95, 34.83, 0]
  const eave = ([x, d]) => [x, 25.05, -d]
  for (const x of [12.8, 28.9])
    f.face([eave([x, 0]), eave([x, 45.4]), peak, ridge], slate, 5)
  for (let i = 1; i < end.length; i++) f.face([eave(end[i - 1]), eave(end[i]), peak], slate, 5)
  f.face([eave([12.8, 0]), eave([28.9, 0]), ridge], brick)
  for (const x of [14.1, 27.75]) f.box(x - 0.18, 24.9, -45.4, x + 0.18, 26, -0.5, cap)
  f.box(20, 33.3, -40.7, 22, 38.9, -38.6, slate)
  for (let i = 0; i < 4; i++) {
    const base = j => [21 + (j % 4 < 2 ? 1 : -1), 38.9, -39.65 + (j % 4 === 0 || j % 4 === 3 ? 1.05 : -1.05)]
    f.face([base(i), base(i + 1), [21, 44.63, -39.65]], slate, 5)
  }
}

const brick = 0xb2966b, cap = 0xe4dbca, slate = 0x525654, stone = 0xcac2b3
const shade = 0x706860, recess = 0x403c3a, pane = 0x3e5059, iron = 0x302f32
const center = 20.95

// A band between two concentric circles, with optional depth in the moulding.
function rim({ face }, x, y, r, w, z, t, color) {
  const point = (i, a, d) => [x + a * Math.cos(i * Math.PI / 24), y + a * Math.sin(i * Math.PI / 24), d]
  for (let i = 0; i < 48; i++) {
    const outer = [point(i, w, t), point(i + 1, w, t)]
    face(r ? [point(i, r, z), ...outer, point(i + 1, r, z)] : [[x, y, z], ...outer], color, color === pane ? 9.375 : 0)
  }
}

function rose(f) {
  const x = center, y = 19.24
  rim(f, x, y, 0, 3.71, 0.14, 0.14, pane)
  rim(f, x, y, 3.71, 3.86, 0.14, 0.27, shade)
  rim(f, x, y, 3.86, 3.98, 0.27, 0.28, cap)
  rim(f, x, y, 3.98, 4.1, 0.28, 0.1, stone)
  rim(f, x, y, 1, 1.2, 0.14, 0.3, cap)
  rim(f, x, y, 1.2, 1.2, 0.3, 0.14, shade)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    roundel(f, { x: x + 0.97 * Math.cos(a), y: y + 0.97 * Math.sin(a), segments: 10 }, ring => {
      ring.disc(0.09, 0.31, stone)
      ring.band(0.09, 0.31, 0.09, 0.14, shade)
    })
  }
  // Return both sides of each tapered spoke and scallop to the glass.
  const back = ([u, v]) => [u, v, 0.14]
  function rib(a, b, c, d, color) {
    f.face([a, b, c, d], color)
    f.face([a, b, back(b), back(a)], shade)
    f.face([c, d, back(d), back(c)], shade)
  }
  for (let i = 0; i < 12; i++) {
    const theta = i * Math.PI / 6
    const p = (r, a, z) => [x + r * Math.cos(theta + a), y + r * Math.sin(theta + a), z]
    const a = p(3.78, -0.026, 0.32), b = p(3.78, 0.026, 0.32)
    rib(p(1.14, -0.11, 0.28), a, b, p(1.14, 0.11, 0.28), stone)
    f.face([a, b, back(b), back(a)], shade)
    for (let j = 0; j < 8; j++) {
      const arc = (k, dr) => p(3.7 - 0.81 * Math.sin(k * Math.PI / 8) + dr, Math.PI * k / 48, 0.26)
      rib(arc(j, 0), arc(j + 1, 0), arc(j + 1, -0.16), arc(j, -0.16), cap)
    }
  }
}

function arch(f, y, half, rise, z, fill) {
  // Two circular arcs meet in a point; guide their centres by the spring and apex.
  const radius = (half * half + rise * rise) / (2 * half)
  for (const s of [-1, 1]) {
    const at = (i, dr, t) => [center + s * (half - radius + (radius + dr) * Math.cos(Math.acos((radius - half) / (radius + dr)) * i / 18)),
      y + (radius + dr) * Math.sin(Math.acos((radius - half) / (radius + dr)) * i / 18), z + t]
    for (let i = 0; i < 18; i++) {
      if (fill) f.face([[center, y, z], at(i, 0, 0), at(i + 1, 0, 0)], stone)
      for (const [a, b, t, u, color] of [
        [0, 0.2, 0, 0.18, shade], [0.2, 0.32, 0.18, 0.24, cap], [0.32, 0.44, 0.24, 0.1, stone],
        [0.44, 0.62, 0.1, 0.29, shade], [0.62, 0.83, 0.29, 0.34, cap], [0.83, 0.94, 0.34, 0.1, shade],
        [0.94, 1.08, 0.1, 0.42, cap], [1.08, 1.08, 0.42, (fill ? 0.35 : 0.08) - z, shade],
      ]) f.face([at(i, a, t), at(i + 1, a, t), at(i + 1, b, u), at(i, b, u)], color)
    }
    for (let j = 0; j < 4; j++) {
      const x = center + s * (half + 0.11 + j * 0.26), base = fill ? 1.85 : 11.29, d = z + j * 0.065
      // Carry the shadow behind the narrow shafts, right up to the spring.
      f.box(x - 0.13, base, 0.06, x + 0.13, y, d + 0.04, shade)
      if (fill) f.box(x - 0.13, base, 0.48, x + 0.13, 2.05, d + 0.21, stone)
      turned(f, x, d + 0.095, {
        segments: 12, color: j % 2 ? stone : cap,
        profile: [[base, 0.105], [y - 0.3, 0.105], [y - 0.16, 0.14]],
      })
      f.box(x - 0.16, y - 0.18, d, x + 0.16, y + 0.06, d + 0.28, cap)
    }
  }
}

function pinnacle(f, x, y, z, w, h, open = false) {
  const p = (i, r, dy) => [x + w * r * Math.cos(i * Math.PI / 4), y + h * dy, z + w * r * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    for (const [a, b, u, v, color] of [[0, 0.17, 1, 1, stone], [0.17, 0.23, 1, 0.84, cap],
      [0.54, 0.61, 0.72, 0.88, cap]])
      f.face([p(i, u, a), p(i + 1, u, a), p(i + 1, v, b), p(i, v, b)], color)
    // Only the two high pinnacles are recorded as openwork. Close the
    // exposed ledges instead of filling the gaps between the uprights.
    if (open) {
      for (const [r, t] of [[0.84, 0.23], [0.72, 0.54]])
        f.face([p(i, 0, t), p(i, r, t), p(i + 1, r, t)], shade)
    } else {
      f.face([p(i, 0.72, 0.23), p(i + 1, 0.72, 0.23), p(i + 1, 0.72, 0.54), p(i, 0.72, 0.54)], shade)
    }
    f.face([p(i, 0.88, 0.61), p(i + 1, 0.88, 0.61), p(i, 0, 1)], stone)
    const [a, , b] = p(i, 0.82, 0)
    f.box(a - w * 0.09, y + h * 0.23, b - w * 0.09, a + w * 0.09, y + h * 0.64, b + w * 0.09, cap)
  }
}

function portal(f) {
  const { box } = f, x = center
  box(x - 5.3, -0.4, 0.04, x + 5.3, 11, 0.35, stone)
  box(x - 4.2, 0, 0.35, x + 4.2, 1.89, 0.49, cap)
  panel(f, x - 3.76, 1.92, x + 3.76, 4.66, 0.5, shade)
  arch(f, 4.66, 2.76, 4.37, 0.56, true)
  panel(f, x - 2.72, 0.3, x + 2.72, 4.72, 0.51, recess)
  for (let i = 0; i < 3; i++) {
    box(x - 2.78, i * 0.16, 0.48, x + 2.78, i * 0.16 + 0.16, 1.44 - i * 0.31, stone)
    const y = 5.19 + 0.97 * i, n = [12, 8, 4][i]
    box(x - n * 0.2, y - 0.08, 0.55, x + n * 0.2, y + 0.02, 0.73, shade)
    for (let j = 0; j < n; j++) {
      const a = x + (j - (n - 1) / 2) * 0.4
      box(a - 0.15, y, 0.55, a + 0.15, y + 0.66, 0.61, shade)
      box(a - 0.11, y, 0.55, a + 0.11, y + 0.51, 0.71, cap)
      box(a - 0.07, y + 0.51, 0.55, a + 0.07, y + 0.69, 0.69, cap)
    }
  }
  box(x - 2.72, 4.61, 0.49, x + 2.72, 4.98, 0.76, cap)
  box(x - 0.27, 0.46, 0.49, x + 0.27, 4.64, 0.85, stone)
  for (const s of [-1, 1]) {
    const c = x + s * 1.46
    panel(f, c - 1.08, 0.48, c + 1.08, 4.42, 0.53, iron)
    box(c - 0.045, 0.48, 0.51, c + 0.045, 4.42, 0.58, recess)
    for (const h of [0.75, 3.8]) panel(f, c - 1.08, h, c + 1.08, h + 0.07, 0.59, shade)
  }
  for (const a of [x - 4.38, x + 4.38, x]) {
    const z = 0.99, y = a === x ? 1.95 : 2.25
    if (a === x) {
      // Keep the sculptural pier within the width of the split between leaves.
      turned(f, a, 0.84, {
        segments: 12, color: cap,
        profile: [[y, 0.25], [3.11, 0.17], [3.62, 0.25], [3.8, 0.12],
          [3.96, 0.16], [4.18, 0.11]],
      })
      box(a - 0.27, 1.84, 0.74, a + 0.27, 1.98, 1.14, stone)
    } else {
      box(a - 0.25, y, 0.3, a + 0.25, y + 1.85, z, cap)
      box(a - 0.16, y + 1.85, 0.3, a + 0.16, y + 2.23, z - 0.02, stone)
    }
    pinnacle(f, a, y + 2.3, 0.74, 0.54, a === x ? 1.8 : 3.9)
  }
}

function elevation(f) {
  const { box, face } = f, x = center
  panel(f, 12.5, -0.46, 29.4, 26, 0.08, stone)
  face([[12.5, 26, 0.08], [29.4, 26, 0.08], [x, 35.67, 0.08]], cap)
  for (const [h, w, z, color] of [[1.91, 0.14, 0.57, cap], [10.8, 0.24, 0.51, shade],
    [11.08, 0.22, 0.68, cap], [19.15, 0.1, 0.3, cap], [25.73, 0.23, 0.37, shade], [26, 0.24, 0.5, cap]]) {
    if (h === 1.91) {
      for (const a of [12.5, 23.71]) box(a, h, 0, a + 5.69, h + w, z, color)
    } else if (h === 19.15) {
      for (const a of [12.5, 26.65]) box(a, h, 0, a + 2.75, h + w, z, color)
    } else box(12.5, h, 0.01, 29.4, h + w, z, color)
  }
  for (let i = 0; i < 42; i++) {
    const a = 12.68 + i * 0.4
    for (const y of [10.8, 25.73]) box(a, y, 0.32, a + 0.17, y + 0.26, 0.56, cap)
  }
  portal(f)
  rose(f)
  arch(f, 19.24, 4.12, 5.23, 0.12, false)
  for (const s of [-1, 1]) {
    const u = x + 6.85 * s
    box(u - 1.1, -0.38, -1.05, u + 1.1, 26.04, 0.65, stone)
    box(u - 0.67, 0, 0.61, u + 0.67, 25.72, 0.83, stone)
    for (const y of [1.88, 10.96, 19.14, 25.8]) box(u - 1.16, y, 0.47, u + 1.16, y + 0.18, 0.96, cap)
    pinnacle(f, u, 26, -0.28, 1.16, 10.25, true)
    pinnacle(f, u, 11.14, 0.95, 0.48, 4.42)
    pinnacle(f, x + s * 5.07, 11.21, 0.4, 0.33, 3.43)
    const slope = (k, h, z) => [x + k * s, 35.67 - k * 1.16 + h, z]
    face([slope(0, -0.42, 0.21), slope(8, -0.42, 0.21), slope(8, 0, 0.35), slope(0, 0, 0.35)], stone)
    for (let i = 1; i <= 8; i++) {
      const [a, y] = slope(i * 0.7, 0, 0)
      box(a - 0.09, y - 0.23, -0.1, a + 0.09, y + 0.33, 0.2, cap)
    }
  }
  // Three figures above the band. Repeat the flanking silhouette on the
  // centre pier in front of the cross; individual carvings are unresolved.
  for (const a of [x - 1.27, x, x + 1.27]) {
    const z = a === x ? 0.65 : 0.38
    box(a - 0.21, 11.29, 0.04, a + 0.21, 12.61, z + 0.07, stone)
    box(a - 0.39, 12.58, 0.04, a + 0.39, 12.78, z + 0.32, shade)
    box(a - 0.36, 12.71, 0.04, a + 0.36, 14.24, z, shade)
    turned(f, a, z, {
      segments: 10, color: cap,
      profile: [[12.77, 0.27], [13.55, 0.21], [13.84, 0.27], [13.99, 0.12],
        [14.15, 0.18], [14.29, 0.145], [14.36, 0.04]],
    })
  }
  for (const [y, h, w, z] of [[11.34, 15.72, 0.13, 0.64], [14.67, 14.86, 0.78, 0.68],
    [35.56, 37.81, 0.09, 0.11], [37.06, 37.19, 0.48, 0.14]]) box(x - w, y, z - 0.39, x + w, h, z, shade)
  rim(f, x, 29.38, 0, 0.85, 0.11, 0.11, pane)
  rim(f, x, 29.38, 0.85, 1.05, 0.11, 0.28, stone)
}

function wings(f) {
  const { box } = f
  for (const [l, r, windows, entry] of [[0, 12.6, [1.64, 4.64, 7.64, 10.48], 10.48],
    [29.25, f.length, [31.55, 34.48, 37], 31.55]]) {
    for (const y of [1.94, 6.17, 10.01, 13.59, 17.34]) box(l, y, -0.13, r, y + 0.17, 0.19, cap)
    box(l, -0.35, 0, r, 2, 0.08, stone)
    for (let a = l + 0.17; a < r; a += 0.44) box(a - 0.08, 17.48, -0.1, a + 0.08, 18.13, 0.14, cap)
    box(l, 18.1, -0.1, r, 18.28, 0.17, cap)
    for (const x of windows) {
      for (const [y, h, w] of [[2.14, 4.88, 1.42], [6.27, 8.94, 1.7], [10.2, 12.63, 1.68], [13.81, 16.66, 1.44]]) {
        const door = x === entry && y === 2.14, a = x - w / 2, b = x + w / 2
        panel(f, a - 0.11, door ? 0 : y, b + 0.11, h, 0.22, iron)
        panel(f, a, door ? 0.04 : y + 0.13, b, h - 0.15, 0.24, door ? recess : pane, door ? 0 : 9.375)
        if (!door) {
          panel(f, a, h - 0.9, b, h - 0.83, 0.28, iron)
          if (w > 1.6) panel(f, x - 0.05, y, x + 0.05, h, 0.29, iron)
          box(a - 0.17, y - 0.13, -0.04, b + 0.17, y, 0.31, cap)
        }
        if (y < 10.2) {
          for (const j of [a - 0.19, b + 0.19]) box(j - 0.09, door ? 0 : y, 0.02, j + 0.09, h + 0.28, 0.31, stone)
          box(a - 0.28, h, 0.02, b + 0.28, h + 0.36, 0.29, cap)
        }
      }
    }
  }
}

export function draw(batch, { ring: [a, b] }) {
  const f = rowFrame(batch, a, b, -0.68)
  shell(f)
  wings(f)
  elevation(f)
}
