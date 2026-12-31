import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'

// x runs along the recessed gable. In this frame, streetward z is −d.
function nave({ face, length: width }) {
  function section(d) {
    const ridge = (10.7 - 0.015 * d) / 1.79
    return [
      [0, 11 + 0.005 * d, -d],
      [ridge, 11 + 0.895 * ridge + 0.005 * d, -d],
      [width, 21.7 - 0.895 * width - 0.01 * d, -d],
    ]
  }
  const [a, b, c] = section(0), [e, f, g] = section(25.25)
  const base = ([x, , z]) => [x, -0.64, z]
  face([a, b, f, e], slate, 5)
  face([b, c, g, f], 0x645958, 5)
  face([e, f, g], brick)
  for (const [l, r] of [[a, e], [e, g], [g, c]])
    face([base(l), base(r), r, l], brick, 0, 0.8)
}

// Follow the jogs and small taper of the outer walls.
function block({ face }, ring, h, front = true) {
  const top = ring.map(([x, d]) => [x, h, -d])
  face(top, slate, 5)
  for (let i = front ? 0 : 1; i < 4; i++) {
    const [x, z] = ring[i], j = (i + 1) % 4, [r, t] = ring[j]
    face([[x, -0.64, -z], [r, -0.64, -t], top[j], top[i]], brick, 0, 0.83)
  }
}

function shell(f) {
  nave(f)
  block(f, [[0, 25.25], [11.96, 25.25], [11.96, 28.04], [0, 27.88]], 9.2)
  block(f, [[-1.88, 4.6], [0, 4.6], [0, 27.88], [-2.23, 27.85]], 7.4)
  block(f, [[11.96, 16.66], [13.94, 16.72], [13.77, 28.06], [11.96, 28.04]], 7.3)
  block(f, [[11.89, -2.64], [23.62, -2.24], [23.66, 0], [11.94, 0]], 13.59, false)
  block(f, [[11.94, -0.72], [23.62, -0.46], [23.66, 17.01], [11.94, 16.66]], 17.13)
}

const brick = 0x93887b, slate = 0x625e59, stone = 0xb6ac9c, light = 0xcdc2af,
  lead = 0x494643, dark = 0x312c2b, glass = 0x455760, shade = 0x756959

// Two curved shoulders meet at the crown. Return points from left to right.
function arch(x, y, w, rise) {
  const p = []
  for (let i = -8; i <= 8; i++) {
    const t = i * Math.PI / 16
    p.push([x + w * Math.sin(t), y + rise * Math.cos(t) * (1 - 0.35 * Math.abs(Math.sin(t)))])
  }
  return p
}

function rim({ face }, path, z, outer, depth, color) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], c = outer[i], d = outer[i - 1]
    face([[...a, z], [...b, z], [...c, z], [...d, z]], color)
    face([[...a, z], [...b, z], [...b, depth], [...a, depth]], brick, 0, 0.8)
  }
}

// The side lights and wing are openings in stone, not panes in front of it.
// Keep the existing surrounds and set the glass just inside the wing's 18 cm skin.
const inset = -0.16

function piercedWall({ face }, outline, openings) {
  const p = [...outline], holes = []
  for (const opening of openings) {
    holes.push(p.length)
    p.push(...opening)
  }
  const indices = earcut(p.flat(), holes)
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(j => [...p[j], 0]), stone)
}

function lancet(f, x, y, h, w, rise, z, color = glass, openings) {
  const p = arch(x, h, w, rise), outer = arch(x, h, w + 0.09, rise + 0.09)
  const pane = openings ? inset : z
  if (openings) {
    openings.push([[x - w, y], ...p, [x + w, y]])
    for (let i = 1; i < outer.length; i++) {
      const a = outer[i - 1], b = outer[i]
      f.face([[...a, 0], [...b, 0], [...b, z + 0.1], [...a, z + 0.1]], stone)
    }
  }
  panel(f, x - w, y, x + w, h, pane, color, 9.375)
  for (let i = 1; i < p.length; i++)
    f.face([[x, h, pane], [...p[i - 1], pane], [...p[i], pane]], color, 9.375)
  rim(f, p, z + 0.1, outer, pane, stone)
  for (const t of [x - w - 0.09, x + w]) f.box(t, y, pane - 0.04, t + 0.09, h, z + 0.1, stone)
  f.box(x - w - 0.12, y - 0.09, pane - 0.05, x + w + 0.12, y, z + 0.15, light)
}

function cross({ box }, x, y, z, color) {
  box(x - 0.052, y, z - 0.052, x + 0.052, y + 0.83, z + 0.052, color)
  box(x - 0.22, y + 0.5, z - 0.048, x + 0.22, y + 0.61, z + 0.048, color)
}

function gable(f) {
  const { face, box, length: w } = f
  const outline = [[0, -0.64], [w, -0.64], [w, 10.87], [9.4, 12], [9.4, 14.3],
    [7.5, 16.35], [7.5, 16.66], [7.26, 16.58], [6, 18.47], [4.74, 16.58],
    [4.5, 16.66], [4.5, 16.35], [2.6, 14.3], [2.6, 12], [0, 11]]
  const opening = [[3.43, 1.35], ...arch(6, 10.56, 2.57, 1.76), [8.57, 1.35]]
  const openings = [opening]
  for (let i = 3; i < outline.length; i++) {
    const a = outline[i - 1], b = outline[i]
    face([[...a, 0], [...b, 0], [...b, -0.47], [...a, -0.47]], light)
    face([[...a, -0.47], [...b, -0.47], [6, 10.5, -0.47]], brick)
  }
  cross(f, 6, 18.45, -0.2, slate)
  for (let i = 0; i < 5; i++) {
    const t = 0.112 * i, z = 0.1 + 0.096 * i
    rim(f, arch(6, 10.56, 2.57 + t, 1.76 + t), z,
      arch(6, 10.56, 2.682 + t, 1.872 + t), i ? z - 0.096 : -0.34, i % 2 ? brick : light)
  }
  panel(f, 3.4, 1.24, 8.6, 10.6, -0.34, dark)
  const head = arch(6, 10.56, 2.57, 1.76)
  for (let i = 1; i < head.length; i++)
    face([[6, 10.56, -0.34], [...head[i - 1], -0.34], [...head[i], -0.34]], dark)
  for (const t of [3.43, 8.57])
    face([[t, 1.35, -0.34], [t, 10.56, -0.34], [t, 10.56, 0], [t, 1.35, 0]], shade)
  for (let i = -2; i <= 2; i++) {
    const x = 6 + i * 0.852, h = 11.11 - Math.abs(i) * 0.31
    lancet(f, x, 5.58, h, 0.367, 0.58, -0.29, i % 2 ? 0x4d6668 : 0x496067)
    for (const dx of [-0.17, 0.17]) {
      const u = x + dx
      rim(f, arch(u, h - 0.11, 0.143, 0.28), -0.148, arch(u, h - 0.11, 0.184, 0.35), -0.21, brick)
      panel(f, u - 0.022, 5.58, u + 0.022, h, -0.17, lead)
    }
    box(x - 0.372, 9.72, -0.29, x + 0.372, 9.82, -0.17, lead)
    for (const t of [x - 0.366, x + 0.366])
      box(t - 0.035, 5.5, -0.27, t + 0.035, h, -0.14, lead)
    box(x - 0.45, 4.6, -0.3, x + 0.45, 5.5, -0.15, brick)
    panel(f, x - 0.34, 4.7, x + 0.34, 5.4, -0.13, shade)
    panel(f, x - 0.25, 4.79, x + 0.25, 5.39, -0.1, stone)
  }
  box(3.43, 4.22, -0.33, 8.57, 4.6, -0.07, stone)
  lancet(f, 6, 1.41, 3.68, 1.99, 0.46, -0.24, dark)
  for (const x of [4.04, 5.02, 6, 6.98]) {
    box(x, 1.42, -0.25, x + 0.955, 3.65, -0.13, 0x423331)
    for (const y of [1.57, 2.5]) panel(f, x + 0.09, y, x + 0.865, y + 0.79, -0.113, dark)
    box(x + 0.8, 2.29, -0.13, x + 0.84, 2.7, -0.05, 0x957345)
  }
  for (const x of [1.31, 10.67]) {
    lancet(f, x, 6.64, 9.85, 0.59, 0.4, 0.032, glass, openings)
    for (let i = 1; i <= 4; i++) panel(f, x - 0.59, 6.64 + 0.69 * i, x + 0.59, 6.67 + 0.69 * i, inset + 0.028, lead)
    box(x - 0.66, 5.82, 0, x + 0.66, 6.12, 0.23, light)
  }
  piercedWall(f, outline, openings)
  for (const x of [2.91, 9.09]) {
    box(x - 0.54, -0.45, -0.05, x + 0.54, 10.77, 1.53, stone)
    box(x - 0.47, 10.77, -0.05, x + 0.47, 11.37, 1.39, light)
    for (const z of [1.39, 0]) face([[x - 0.47, 11.37, z], [x, 12, z], [x + 0.47, 11.37, z]], stone)
    for (const dx of [-0.47, 0.47])
      face([[x + dx, 11.37, 1.39], [x, 12, 1.39], [x, 12, 0], [x + dx, 11.37, 0]], light)
    for (const y of [2.8, 5.4, 8.1, 10.68]) box(x - 0.57, y, 0, x + 0.57, y + 0.08, 1.56, light)
  }
  for (let i = 0; i < 9; i++) box(3.38, -0.15, i ? 0.3 + i * 0.28 : -0.36, 8.62, 1.44 - i * 0.16, 0.58 + i * 0.28, stone)
  for (const x of [3.07, 8.57]) {
    for (let i = 0; i < 9; i++) box(x, -0.2, 0.4 + 0.31 * i, x + 0.36, 1.95 - 0.16 * i, 0.71 + 0.31 * i, brick)
    face([[x, 2, 0.4], [x + 0.36, 2, 0.4], [x + 0.36, 0.67, 3.19], [x, 0.67, 3.19]], light)
  }
}

function shaft({ face }, x, z, y, h, radius, spire = false) {
  const at = (i, height, r = radius) => {
    const t = (i + 0.5) * Math.PI / 4
    return [x + r * Math.sin(t), height, z + r * Math.cos(t)]
  }
  for (let i = 0; i < 8; i++) {
    const a = at(i, h), b = at(i + 1, h)
    face([at(i, y), at(i + 1, y), b, a], i % 2 ? brick : stone)
    face([a, b, [x, h, z]], slate, 5)
    if (i % 2) {
      const t = h + (spire ? 0.47 : 0.57)
      face([a, b, at(i + 1, t), at(i, t)], stone)
      face([at(i, t), at(i + 1, t), at(i + 1, t, radius * 0.73), at(i, t, radius * 0.73)], light)
    }
    if (spire) face([at(i, h, 0.99), at(i + 1, h, 0.99), [x, 21.87, z]], i % 2 ? 0x46444a : 0x565459, 5)
  }
}

function spire(f) {
  const { face, box } = f
  block(f, [[-4.11, -2.84], [0.15, -3.03], [0, 5.17], [-4.3, 4.85]], 6.1)
  shaft(f, -1.67, 0.77, 5.9, 13.93, 1.34, true)
  cross(f, -1.67, 21.84, 0.77, lead)
  box(-4.09, -0.23, 2.76, 0.12, 6.11, 3.07, stone)
  face([[-4.09, 6.11, 3.07], [0.12, 6.11, 3.07], [-2, 8.29, 3.07]], stone)
  for (const x of [-4.09, 0.12])
    face([[x, 6.11, 3.07], [x, 6.11, -4.82], [-2, 8.29, -4.82], [-2, 8.29, 3.07]], slate, 5)
  face([[-4.09, 6.11, -4.82], [0.12, 6.11, -4.82], [-2, 8.29, -4.82]], brick)
  for (const x of [-2.57, -1.91]) {
    panel(f, x, 4.89, x + 0.55, 6.17, 3.092, lead, 9.375)
    for (let i = 1; i < 4; i++) panel(f, x + i * 0.13, 4.89, x + i * 0.13 + 0.018, 6.17, 3.11, brick)
  }
  box(-2.67, 4.77, 3.05, -1.27, 4.89, 3.19, light)
  panel(f, -3.48, 0, -0.5, 3.33, 3.1, dark)
  for (const x of [-3.49, -2, -0.53]) box(x, 0, 3.06, x + 0.07, 3.26, 3.19, lead)
  box(-3.73, 3.05, 3.03, -0.27, 3.36, 3.59, lead)
}

function tower(f) {
  const { box, face } = f
  box(11.94, -0.6, -1.85, 15.93, 19.55, 2.65, stone)
  for (const x of [12.26, 15.61]) for (const z of [-1.31, 2.18])
    shaft(f, x, z, 0, 25.43, 0.72)
  for (const [x, y, h] of [[14.42, 3, 4.73], [14.15, 6.96, 8.77], [14.1, 14.48, 16.05]])
    lancet(f, x, y, h, 0.31, 0.16, 2.67, dark)
  for (const y of [10.52, 13.06]) {
    face([[11.91, y, 0.2], [11.91, y, 0.85], [11.91, y + 1.33, 0.85], [11.91, y + 1.33, 0.2]], dark)
    box(11.78, y - 0.09, 0.1, 12, y, 0.95, light)
  }
  for (const x of [13.17, 14.91]) {
    box(x - 0.08, 14.36, 2.64, x + 0.08, 19.46, 2.73, light)
    face([[x - 0.09, 14.34, 2.74], [x + 0.09, 14.34, 2.74], [x, 13.58, 2.68]], brick)
  }
  for (const z of [-0.5, 0.42, 1.34]) box(11.8, 14.72, z - 0.05, 12, 19.39, z + 0.05, light)
  for (const z of [-0.02, 0.86]) {
    face([[11.91, 14.87, z - 0.34], [11.91, 14.87, z + 0.34],
      [11.91, 19.32, z + 0.34], [11.91, 19.32, z - 0.34]], brick)
    box(11.78, 14.69, z - 0.35, 12, 14.9, z + 0.35, light)
  }
  box(11.87, 19.36, -1.93, 16, 19.57, 2.72, light)
  box(12.01, 23.19, -1.79, 15.84, 23.35, 2.59, slate, 5)
  // Four open bell arches between the projecting corner turrets.
  for (let i = 0; i < 4; i++) {
    const edge = (x, h, t) => [
      [13.94 + x, h, 2.65 + t], [15.93 + t, h, 0.4 - x],
      [13.94 - x, h, -1.85 - t], [11.94 - t, h, 0.4 + x],
    ][i]
    const archFace = { face: (points, ...args) => face(points.map(p => edge(...p)), ...args) }
    const inner = arch(0, 21.72, 1.03, 0.99)
    for (let j = 1; j < inner.length; j++) {
      const a = inner[j - 1], b = inner[j]
      archFace.face([[...a, 0], [...b, 0], [b[0], 23.69, 0], [a[0], 23.69, 0]], stone)
    }
    for (const sign of [-1, 1]) {
      const a = sign * 1.03, b = sign * 1.61
      archFace.face([[a, 19.52, 0], [b, 19.52, 0], [b, 23.69, 0], [a, 23.69, 0]], stone)
      archFace.face([[a, 19.52, 0], [a, 21.72, 0], [a, 21.72, -0.38], [a, 19.52, -0.38]], shade)
    }
    rim(archFace, inner, 0.11, arch(0, 21.72, 1.17, 1.14), -0.38, light)
    rim(archFace, arch(0, 21.72, 1.26, 1.25), 0.17, arch(0, 21.72, 1.38, 1.37), 0, brick)
  }
}

function wing(f) {
  const { box, length: w } = f
  const openings = []
  panel(f, 3.94, -0.64, w, 13.84, -0.18, stone, 0, 0.82)
  rectReveal(f, 3.94, -0.64, w, 13.84, { to: -0.18, color: stone, light: [0.56, 0.83, 1.06, 0.74] })
  for (const x of [5.74, 9.49]) {
    lancet(f, x, 0, 2.16, 1.21, 0.82, 0.04, dark, openings)
    rim(f, arch(x, 2.16, 1.34, 0.98), 0.15, arch(x, 2.16, 1.45, 1.11), 0, light)
    box(x - 0.037, 0, inset - 0.01, x + 0.037, 2.21, 0.112, lead)
    for (const t of [x - 0.56, x + 0.56]) {
      lancet(f, t, 3.58, 5.19, 0.4, 0.12, 0.04, dark, openings)
      lancet(f, t, 6.09, 8.35, 0.35, 0.28, 0.04, dark, openings)
    }
    for (const t of [x - 0.72, x, x + 0.72]) {
      const l = t - 0.3, r = t + 0.3
      openings.push([[l, 10.21], [r, 10.21], [r, 12.1], [l, 12.1]])
      rectReveal(f, l, 10.21, r, 12.1, { to: inset, color: shade })
      panel(f, l, 10.21, r, 12.1, inset, dark, 9.375)
    }
    for (const h of [3.4, 5.94, 10.08, 12.19, 13.46]) box(x - 1.53, h, -0.02, x + 1.53, h + 0.12, 0.19, light)
    box(x - 0.18, 12.67, -0.01, x + 0.18, 13.76, 0.081, brick)
    box(x - 0.47, 13.03, 0, x + 0.47, 13.26, 0.09, brick)
  }
  piercedWall(f, [[3.94, -0.64], [w, -0.64], [w, 13.84], [3.94, 13.84]], openings)
  for (const x of [7.62, 11.45]) box(x - 0.29, -0.37, -0.12, x + 0.29, 14.21, 0.39, light)
  box(4, 13.78, -0.29, w, 13.94, 0.13, light)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f)
  gable(f)
  spire(f)
  tower(f)
  wing(rowFrame(m, ring[2], ring[3], -0.68))
}
