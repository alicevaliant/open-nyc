import earcut from 'earcut'
import { archHead } from '../../kit/arches.js'
import { dividedLight } from '../../kit/windows.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xc7bdb0, edge = 0xe0d7c7, seam = 0x9e9185, shade = 0x78695d
const brick = 0x905e53, slate = 0x636878, copper = 0x8ab1a6, glass = 0x48555b
const bronze = 0x343034, sash = 0xe2dccc, roof = 0x555660
const bays = [9.16, 13.205, 17.25, 21.295, 25.34]

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  const a = x - w / 2, b = x + w / 2
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

// Shallow segment heads and the much rounder entrance fanlights.
function round(f, x, y, rx, ry, z, color, border, rim, n = 10) {
  const p = (i, d = 0) => [x + (rx + d) * Math.cos(Math.PI * i / n), y + (ry + Math.sign(ry) * d) * Math.sin(Math.PI * i / n), z]
  for (let i = 0; i < n; i++) {
    f.face([[x, y, z], p(i), p(i + 1)], color)
    f.face([p(i), p(i, rim), p(i + 1, rim), p(i + 1)], border)
  }
}

function light(f, x, y, h, z, width = 1.64, rows = 3, color = sash) {
  panel(f, x, y, width + 0.16, h, z + 0.014, shade)
  panel(f, x, y + 0.05, width, h - 0.06, z + 0.032, glass, 9.375)
  for (const i of [-2, -1, 0, 1, 2]) {
    panel(f, x + width * i / 4, y, i % 2 ? 0.026 : 0.076, h, z + 0.056, color)
  }
  for (let i = 0; i <= rows; i++) {
    const at = y + 0.04 + (h - y - 0.08) * i / rows
    const bar = i === rows - 1 || i === 0 ? 0.052 : 0.026
    panel(f, x, at - bar, width, at + bar, z + 0.065, color)
  }
}

function entrance(f, x, z) {
  const { box } = f
  panel(f, x, 0, 2.53, 3.72, z + 0.025, bronze)
  round(f, x, 3.72, 1.26, 1.23, z + 0.027, bronze, edge, 0.12)
  for (const side of [-1, 1]) {
    const u = x + 0.54 * side
    panel(f, u, 0.05, 1, 2.94, z + 0.047, 0x513a30)
    panel(f, u, 0.46, 0.66, 2.72, z + 0.058, glass, 9.375)
    box(x + side * 0.12 - 0.027, 0.94, z + 0.064, x + side * 0.12 + 0.027, 1.53, z + 0.15, 0xc39f67)
    const v = x + 1.32 * side
    box(v - 0.062, 0, z, v + 0.062, 3.72, z + 0.09, edge)
  }
  for (let i = -2; i <= 2; i++) {
    panel(f, x + i * 0.43, 3.33, 0.35, 4.68 - 0.13 * i * i, z + 0.05, glass, 9.375)
  }
  box(x - 1.28, 3, z, x + 1.28, 3.19, z + 0.18, bronze)
  box(x - 0.19, 4.91, z, x + 0.19, 5.34, z + 0.19, edge)
}

function balustrade(f, x, z) {
  for (let i = -4; i <= 4; i++) panel(f, x + i * 0.224, 6.09, 0.11, 6.89, z + 0.27, edge)
  panel(f, x, 6.21, 2.14, 6.87, z + 0.252, shade)
}

// The lower pair has a heavy transom above two broad lights. The narrower
// upper opening has finer divisions and a meeting rail near mid-height.
function colonnadeBay(f, x) {
  const { box } = f
  box(x - 1.29, 6.04, 0, x + 1.29, 14.97, 0.08, stone)
  for (const [y, h, half, columns, rows] of [[7, 10.48, 0.77, 2, 3], [12, 14.6, 0.755, 4, 4]]) {
    const l = x - half, r = x + half
    dividedLight(f, l, y, r, h, 0.11, glass, {
      trim: sash,
      bars: [
        { columns, z: 0.145, half: i => i === columns / 2 ? 0.058 : i % 2 ? 0.016 : 0.042 },
        { rows, z: 0.16, half: i => i === 2 ? 0.066 : 0.022 },
      ],
    })
    box(x - 1.1, y, 0.08, l, h, 0.3, stone)
    box(r, y, 0.08, x + 1.1, h, 0.3, stone)
    box(x - 1.13, y - 0.13, 0.08, x + 1.13, y, 0.39, edge)
    box(x - 1.1, h, 0.08, x + 1.1, h + 0.16, 0.3, stone)
  }
  box(x - 1.09, 10.64, 0.08, x + 1.09, 11.2, 0.21, seam)
  box(x - 1.31, 11.2, 0.08, x + 1.31, 11.39, 0.44, edge)
  balustrade(f, x, 0)
}

function upper(f, x, z, railing) {
  const { box } = f
  box(x - 1.29, 6.04, z, x + 1.29, 14.97, z + 0.08, stone)
  light(f, x, 7, 10.48, z + 0.08, 1.54, 4)
  light(f, x, 12, 14.6, z + 0.08, 1.51)
  for (const d of [-1, 1]) {
    box(x + d - 0.08, 6.38, z, x + d + 0.08, 10.88, z + 0.23, edge)
    box(x + d - 0.08, 11.56, z, x + d + 0.08, 14.84, z + 0.18, stone)
  }
  for (const y of [6.88, 10.97, 11.35, 11.84]) {
    box(x - 1.31, y, z, x + 1.31, y + 0.13, z + 0.34, edge)
  }
  if (railing) balustrade(f, x, z)
}

function portico(f) {
  const { box, face } = f
  box(4, -0.15, -0.12, 30.58, 5.92, 0.53, stone)
  for (let y = 0.46; y < 5.91; y += 0.48) panel(f, 17.29, y, 26.58, y + 0.022, 0.542, seam)
  for (const x of [2.18, 32.41]) {
    entrance(f, x, 0)
    upper(f, x, 0, true)
  }
  for (const x of bays) {
    if (x === 17.25) entrance(f, x, 0.53)
    else {
      round(f, x, 4.56, 1, 0.33, 0.567, glass, edge, 0.13)
      light(f, x, 1.27, 4.56, 0.53, 1.98, 3)
      box(x - 1.14, 1.14, 0.43, x + 1.14, 1.28, 0.71, seam)
    }
    colonnadeBay(f, x)
  }
  for (const x of [4, 27.95]) box(x, 5.92, 0, x + 2.63, 15.24, 0.66, stone)
  for (let i = 0; i <= 5; i++) {
    const x = 7.1375 + i * 4.045
    const at = (j, y, r) => [x + r * Math.cos(j * Math.PI / 6), y, 0.41 + r * Math.sin(j * Math.PI / 6)]
    for (let j = 0; j < 12; j++) {
      face([at(j, 6.37, 0.54), at(j + 1, 6.37, 0.54), at(j + 1, 14.72, 0.46), at(j, 14.72, 0.46)], stone, 0, 0.86 + 0.14 * Math.cos((j - 1) * Math.PI / 6))
    }
    for (const [y, h, w] of [[5.97, 6.26, 0.67], [6.26, 6.44, 0.58], [14.63, 14.79, 0.55], [14.79, 15.16, 0.7]]) {
      box(x - w, y, 0, x + w, h, 0.41 + w, edge)
    }
  }
  box(3.85, 5.8, 0, 30.72, 6.09, 1.04, edge)
  for (const [y, h, d, color] of [[15.12, 15.48, 1.16, edge], [15.48, 16.54, 0.9, stone], [16.54, 16.82, 1.18, seam], [16.82, 17.3, 1.41, edge]]) {
    box(3.85, y, -0.18, 30.72, h, d, color)
  }
  for (let x = 4; x < 30.6; x += 0.36) box(x, 16.33, 0.82, x + 0.18, 16.65, 1.16, stone)
  for (const x of [4.05, 27.7]) box(x, 17.3, -0.52, x + 2.83, 18.37, 0.64, stone)
  for (let i = 0; i < 5; i++) {
    const x = bays[i]
    for (let j = -5; j <= 5; j++) panel(f, x + 0.28 * j, 17.3, 0.13, 18.21, 0.53, stone)
  }
  for (let i = 0; i <= 5; i++) box(6.77 + i * 4.045, 17.3, 0, 7.5 + i * 4.045, 18.22, 0.6, stone)
  box(4, 18.19, -0.22, 30.58, 18.39, 0.72, edge)
}

function pediment({ face }, x, y, z, w, h) {
  face([[x - w, y, z], [x + w, y, z], [x, y + h, z]], stone)
  for (const s of [-1, 1]) {
    face([[x + s * w, y, z], [x, y + h, z], [x, y + h + 0.13, z], [x + s * w, y + 0.13, z]], edge)
  }
}

function clock(f) {
  const { face, box } = f
  box(13.92, 25.14, -22.52, 19.96, 35.42, -16.18, brick)
  box(13.88, 35.42, -22.56, 20, 38, -16.13, stone)
  for (const x of [14.02, 14.87, 18.77, 19.62]) box(x, 35.42, -16.22, x + 0.26, 38.01, -15.96, edge)
  box(13.58, 37.94, -22.92, 20.31, 38.28, -15.75, seam)
  box(14.22, 38.28, -22.23, 19.68, 39.24, -16.39, stone)
  box(15.34, 39.24, -20.95, 18.57, 39.96, -17.77, copper)
  box(16.89, 39.96, -19.41, 17, 48.96, -19.29, shade)
  pediment(f, 16.94, 38, -15.65, 3.17, 1.03)
  const p = (i, r, z) => [16.94 + r * Math.sin(i * Math.PI / 12), 36.73 + r * Math.cos(i * Math.PI / 12), z]
  for (let i = 0; i < 24; i++) {
    face([p(i, 0, -15.88), p(i, 0.92, -15.88), p(i + 1, 0.92, -15.88)], bronze)
    face([p(i, 0.92, -15.88), p(i, 1.14, -15.88), p(i + 1, 1.14, -15.88), p(i + 1, 0.92, -15.88)], edge)
    if (i % 2 === 0) face([p(i, 0.63, -15.84), p(i, 0.88, -15.84), p(i + 0.32, 0.88, -15.84), p(i + 0.32, 0.63, -15.84)], sash)
  }
  for (const i of [0, 2.5]) face([p(i - 6, 0.09, -15.79), p(i + 6, 0.09, -15.79), p(i, i ? 0.53 : 0.84, -15.79)], edge)
}

// The lower copper hoods return into the slate. The pale sash follows a
// second, shallower arc behind the dark soffit rather than ending square.
function dormers(f, x) {
  const spring = 19.39, radius = 0.66, rise = 0.19
  panel(f, x, 17.74, radius * 2, spring, -0.29, glass, 9.375)
  archHead(f, { x, spring, radius, rise, segments: 10 }, ({ fan, band }) => {
    fan(-0.29, glass, 9.375)
    band(0, -0.29, 0.08, -0.25, sash)
    band(0.08, -0.25, 0.08, -0.06, 0x365650)
    band(0.08, -0.06, 0.4, -0.06, copper)
    band(0.4, -0.06, 0.4, 0.1, 0x547e78)
    band(0.4, 0.1, 0.53, 0.1, 0xa8ccc1)
    band(0.53, 0.1, 0.53, -1.07, copper)
  })
  for (const s of [-1, 1]) {
    const a = x + s * radius, b = x + s * (radius + 0.08)
    f.face([[a, 17.74, -0.29], [b, 17.74, -0.25], [b, spring, -0.25], [a, spring, -0.29]], sash)
    const c = x + s * 1.06, d = x + s * 1.19
    f.face([[c, spring, 0.1], [d, spring, 0.1], [d, spring, -1.07], [c, spring, -1.07]], 0x547e78)
    const u = x + s * 0.9
    f.box(u - 0.16, 17.33, -1.07, u + 0.16, spring, -0.06, copper)
  }
  for (const i of [-1, 0, 1]) {
    panel(f, x + i * radius / 2, 17.74, i ? 0.036 : 0.06, spring + rise * Math.sqrt(1 - i * i / 4), -0.25, sash)
  }
  f.box(x - 0.74, 17.56, -0.45, x + 0.74, 17.74, -0.21, copper)
  for (const y of [18.44, 19]) panel(f, x, y, radius * 2, y + 0.05, -0.24, sash)

  // At the foot of the upper dormer the slate is only 1.37 m back.
  f.box(x - 0.68, 21.22, -3, x + 0.68, 22.7, -1.28, copper)
  light(f, x, 21.59, 22.45, -1.28, 0.92, 2)
  f.box(x - 0.78, 22.7, -3, x + 0.78, 22.93, -1.11, copper)
}

function mansard(f) {
  const { face, box } = f
  const section = [[0, 16], [-0.82, 20.4], [-3.9, 24.98], [-8, 25.78], [-13.7, 26.87], [-19.6, 26.16], [-22.24, 17.37]]
  for (let i = 1; i < section.length; i++) {
    const [z, y] = section[i - 1], [back, h] = section[i]
    const l = i <= 2 ? 0 : -1.71, r = i <= 2 ? 34.08 : 35.14
    face([[l, y, z], [r, y, z], [r, h, back], [l, h, back]], i < 4 ? slate : roof)
    for (const x of [l, r]) {
      const end = [[x, y, z], [x, h, back], [x, 16, back]]
      if (y > 16) end.push([x, 16, z])
      face(end, slate)
    }
  }
  box(-1.72, 15.96, -22.26, 35.15, 17.39, -21.48, brick)
  for (const x of bays) dormers(f, x)
  for (const x of [2.26, 32.51]) {
    box(x - 0.75, 16.31, -1.17, x + 0.75, 17.39, -0.04, copper)
    for (const s of [-1, 1]) round(f, x, 17.42, 0.53, s * 0.53, 0.01, glass, copper, 0.16)
  }
  // Broad panelled stack beside the right pavilion.
  box(29.74, 22.9, -11.67, 35.45, 30.3, -5.06, brick)
  for (const y of [25.81, 29.96]) box(29.61, y, -11.78, 35.56, y + 0.29, -4.93, stone)
  for (const y of [23.92, 26.44]) {
    for (const x of [30.81, 32.57, 34.35]) panel(f, x, y, 1.42, y > 26 ? 29.6 : 25.63, -5.04, 0x805346)
  }
  clock(f)
}

function pavilion(f) {
  const { length: w, face, box } = f
  for (const x of [w * 0.29, w * 0.71]) {
    upper(f, x, 0, true)
    box(x - 1.02, 16.12, -3.83, x + 1.02, 19.01, 0, stone)
    light(f, x, 16.36, 18.81, 0, 1.39)
    pediment(f, x, 19.01, 0.18, 1.23, 0.66)
  }
  for (const x of [0, w - 0.75]) box(x, 5.82, -0.5, x + 0.75, 15.5, 0.17, stone)
  for (const y of [5.63, 15.17, 15.79]) box(-0.1, y, -0.41, w + 0.1, y + 0.39, 0.53, edge)
  const top = (l, h, front, back) => [[l, h, front], [w - l, h, front], [w - l, h, back], [l, h, back]]
  const eave = top(0, 16, 0, -28.66), cap = top(3.15, 23.91, -4.44, -24.04)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([eave[i], eave[j], cap[j], cap[i]], slate, 0, i === 0 ? 1 : 0.81)
  }
  face(cap, roof)
  box(w / 2 - 0.72, 19.99, -4.1, w / 2 + 0.72, 21.64, -2.26, copper)
  light(f, w / 2, 20.21, 21.39, -2.26, 1.04, 2)
}

// Laser grade falls in two stages toward Richmond Terrace. Resolve the runs
// as regular steps, keeping the plaza back from the mapped carriageway.
function terrace({ box, face, length }) {
  box(0, -4.62, 0, length, 0, 17.8, 0xada395)
  box(5, -4.6, 17.8, 29, -2.55, 27.81, 0xb2a89e)
  for (const [y, z, n, drop, run, left, right] of [[0, 17.8, 16, 2.55, 6.32, 5, 29], [-2.55, 27.81, 5, 0.8, 1.85, 4, 30]]) {
    for (let i = 0; i < n; i++) {
      const t = z + run * i / n, h = y - drop * i / n
      box(left, h - 1, t, right, h, t + run / n, stone)
      box(left, h - 0.049, t + run / n - 0.1, right, h + 0.006, t + run / n + 0.008, edge)
    }
    for (const x of [9.3, 17, 24.7]) {
      for (let i = 0; i <= n; i += n / 4) {
        const t = z + i * run / n, h = y - drop * i / n
        box(x - 0.03, h - 0.23, t - 0.03, x + 0.03, h + 0.99, t + 0.03, bronze)
      }
      for (const s of [-0.03, 0.03]) {
        face([[x + s, y + 1, z], [x + s, y + 0.94, z], [x + s, y + 0.94 - drop, z + run], [x + s, y + 1 - drop, z + run]], bronze)
      }
    }
  }
  for (const x of [5.68, 28.32]) {
    box(x - 0.55, -2.55, 24.65, x + 0.55, -1.47, 25.72, stone)
    box(x - 0.19, -1.47, 24.99, x + 0.19, 2.94, 25.38, edge)
    box(x - 0.33, 2.93, 24.86, x + 0.33, 3.38, 25.51, 0xf3efe5)
  }
}

export function draw(batch, { ring }) {
  const grade = -0.68 + 3.35
  const frames = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % ring.length], grade))
  for (const { face, length: w } of frames) {
    face([[0, -4.63, 0], [w, -4.63, 0], [w, 5.94, 0], [0, 5.94, 0]], stone)
    face([[0, 5.94, 0], [w, 5.94, 0], [w, 16, 0], [0, 16, 0]], brick)
  }
  const ids = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, grade + 16, z * TILE / 4096, roof, 1, 0))
  batch.indices.push(...earcut(ring.flat()).map(i => ids[i]))
  portico(frames[0])
  mansard(frames[0])
  pavilion(frames[2])
  pavilion(frames[10])
  for (const i of [1, 11]) {
    const f = frames[i]
    upper(f, f.length / 2, 0, false)
    for (const y of [5.6, 15.13, 15.78]) f.box(0, y, -0.19, f.length, y + 0.39, 0.31, edge)
  }
  terrace(frames[0])
}
