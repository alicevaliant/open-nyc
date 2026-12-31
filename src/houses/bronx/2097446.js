import earcut from 'earcut'
import { rectReveal } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { depthPlan } from '../../kit/plan.js'

const brick = 0xbaa58c, mortar = 0xb09a82, trim = 0xdad1bf, ledge = 0x998f80
const metal = 0x484950, roof = 0x86817c, blue = 0x247ca2, shadow = 0x463f38

// x runs south along the Byron Avenue side, d east (inward). Keep the return
// at the two southern corners and the narrower low wings around the back.
function mass({ face, box, length: w }, ring) {
  const p = depthPlan(ring)
  const on = (i, j, t) => p[i].map((n, axis) => n + (p[j][axis] - n) * t)
  function slab(outline, y, h, open, step = -1) {
    const cap = outline.map(([x, d]) => [x, h, -d])
    const indices = earcut(outline.flat())
    for (let i = 0; i < indices.length; i += 3) {
      face(indices.slice(i, i + 3).map((n) => cap[n]), roof, 5)
    }
    for (let i = open ? 1 : 0; i < cap.length; i++) {
      const j = (i + 1) % cap.length
      const [x, , z] = cap[i], [u, , v] = cap[j]
      const base = i === step ? 10.71 : y
      face([[x, base, z], [u, base, v], cap[j], cap[i]], brick, 0, i === 1 ? 0.85 : 0.96)
    }
  }
  slab(p, -0.68, 7.25, true)
  slab([...p.slice(0, 10), [-13.45, 22.8], [-20.4, 22.75], [-20.4, 0.12],
    [-13.38, -0.12], on(16, 17, 0.31), p[17]], 7.25, 10.71, true)
  slab([on(14, 13, 0.205), [-13, 4.15], [0, 4.56], p[3], p[4], [-13, 17.63], on(14, 13, 0.675)], 7.25, 13.27, false, 3)
  box(-26.43, 13.25, -17.51, -26.11, 14.08, -4.99, brick)
  box(-20.4, 13.25, -17.33, -18.95, 15.66, -15.98, ledge)
  for (const [x, z, r, d] of [[-13.26, -26.23, -0.28, -25.99], [-0.38, -22.51, 22.22, -22.26],
    [-13.26, 4.15, -0.09, 4.42], [0.06, -0.19, 22.36, -0.02]]) {
    box(x, 10.68, z, r, 11.66, d, brick)
  }
}

function lantern({ box, face }) {
  const x = -6.73, z = -11.04
  const at = (i, r, h) => [x + Math.cos(i * Math.PI / 36) * r, h, z + Math.sin(i * Math.PI / 36) * r]
  const curve = (i, r) => at(i, r, 19.8 - 0.03216 * r * r)
  for (let i = 0; i < 72; i++) {
    const j = i + 1
    const band = (r, h, s, y, color, kind = 0) =>
      face([at(i, r, h), at(j, r, h), at(j, s, y), at(i, s, y)], color, kind)
    band(5.49, 13.18, 5.69, 14.17, ledge)
    band(5.69, 14.17, 6.21, 17.93, [0x394650, 0x414360, 0x586477, 0x514b50][i % 4], 9.375)
    face([at(i - 0.09, 5.73, 14.17), at(i + 0.09, 5.73, 14.17), at(i + 0.09, 6.26, 17.93),
      at(i - 0.09, 6.26, 17.93)], metal)
    band(6.21, 17.93, 6.91, 17.93, metal)
    band(6.91, 17.93, 6.91, 18.46, 0xb9b7b5)
    band(6.91, 18.46, 6.45, 18.46, roof, 5)
    face([[x, 19.8, z], curve(i, 1.29), curve(j, 1.29)], roof, 5)
    for (let k = 1; k < 5; k++) {
      const r = 1.29 * k, s = 1.29 * (k + 1)
      face([curve(i, r), curve(j, r), curve(j, s), curve(i, s)], roof, 5)
    }
  }
  // The cross is seen obliquely, across rather than along the long roof.
  box(x - 0.12, 19.76, z - 0.11, x + 0.12, 27.34, z + 0.11, ledge)
  box(x - 0.11, 25.12, z - 2.02, x + 0.11, 25.37, z + 2.02, ledge)
  for (let i = 0; i < 12; i++) {
    const theta = Math.PI * i / 6, y = 25.25
    face([[x, y - 0.09, z - 0.08], [x, y + 0.09, z + 0.08],
      [x, y + 1.28 * Math.cos(theta), z + 1.28 * Math.sin(theta)]], 0xc6a978)
  }
}

// Vertical screens with alternating short and tall ends against a dark recess.
function screen({ box, face }, l, r, z, columns, sill) {
  panel({ face }, l, sill, r, 10.34, z, shadow)
  const step = (r - l) / columns
  for (let i = 0; i <= columns; i++) {
    const x = l + step * i
    box(x - 0.055, sill, z, x + 0.055, 10.34, z + 0.105, trim)
    if (i === columns) break
    for (let y = sill + (i % 2) * 0.215; y < 10.27; y += 0.43) {
      panel({ face }, x + 0.055, y, x + step - 0.055, y + 0.105, z + 0.098, trim)
    }
  }
  for (const y of [10.33, 10.64, 10.95]) box(l, y, z, r, y + 0.043, z + 0.102, nickel)
  for (const x of [l, r]) box(x - 0.022, 10.31, z, x + 0.022, 10.95, z + 0.088, nickel)
}
const nickel = 0xb0afab

function stack(f, l, r, head, door) {
  const { face, box } = f
  for (const x of [l, r]) face([[x, 0, 0], [x, head, 0], [x, head, -0.19], [x, 0, -0.19]], ledge)
  box(l, head, -0.2, r, 11.32, 0.086, trim)
  box(l - 0.024, 11.3, -0.19, r + 0.024, 11.5, 0.13, ledge)
  panel(f, l, 11.48, r, 11.75, 0, brick)
  box(l, door ? 2.08 : 1.53, -0.19, r, 3.62, 0.027, 0xc6c0b6)
  const width = (r - l) / 3
  // Four panes each side, with half-height panes at the ends of the center light.
  const frame = 0x353639, h = (head - 3.62) / 4
  const glass = [0x424d53, 0x4c595e, 0x647179, 0x80888a, 0x858b8c]
  for (let i = 0; i < 3; i++) {
    const x = l + i * width, middle = i === 1
    let bottom = 3.62
    for (let j = 0; j < (middle ? 5 : 4); j++) {
      const top = Math.min(head, 3.62 + h * (j + (middle ? 0.5 : 1)))
      panel(f, x, bottom, x + width, top, -0.18, glass[j], 9.375)
      if (j) box(x, bottom - 0.034, -0.18, x + width, bottom + 0.034, -0.067, frame)
      bottom = top
    }
    if (!door) {
      panel(f, x, 0, x + width, 1.53, -0.14, 0x32546d, 9.375)
      box(x - 0.064, 0, -0.137, x + 0.064, 1.53, -0.075, blue)
    }
  }
  for (const x of [l, l + width, r - width, r]) box(x - 0.035, 3.62, -0.18, x + 0.035, head, -0.04, frame)
  box(l, head - 0.09, -0.17, r, head, 0.033, frame)
  if (door) {
    // Two broad blue fields and a narrower center between deep dark strips.
    panel(f, l, 0, r, 2.08, -0.18, 0x24343e)
    const center = (l + r) / 2
    for (const [a, b] of [[l + 0.06, center - 0.36], [center - 0.16, center + 0.16], [center + 0.36, r - 0.06]]) {
      box(a, 0, -0.18, b, 1.94, -0.085, 0x216a90)
    }
    box(l - 1.28, 2.04, -0.03, r + 0.61, 2.28, 1.48, blue)
    box(l - 1.31, 2.27, -0.04, r + 0.64, 2.34, 1.5, nickel)
  } else {
    box(l, 0, -0.1, r, 0.45, 0.03, mortar)
    box(l, 0.97, -0.12, r, 1.04, -0.023, blue)
    box((l + r) / 2 - 0.18, 2.26, 0.03, (l + r) / 2 + 0.18, 2.46, 0.19, metal)
  }
}

// The small high opening and blue panel sit on the same projecting face,
// not on the glazing plane. Leave the returns and roof at the laser fit.
function stair(f) {
  const { box } = f
  box(15.68, -0.65, -0.01, 18.07, 8.16, 2.94, brick)
  rectReveal(f, 15.68, -0.65, 18.07, 8.16, { from: 2.94, to: 3.15, color: brick, light: [0.56, 0.83, 1, 0.74] })
  const wall = (l, y, r, h) => panel(f, l, y, r, h, 3.15, 0xc1af9a, brickFace)
  function inset(l, y, r, h, color) {
    wall(15.68, y, l, h)
    wall(r, y, 18.07, h)
    rectReveal(f, l, y, r, h, { from: 3.15, to: 2.98, color: ledge, light: [1, 0.84, 0.57, 0.74] })
    panel(f, l, y, r, h, 2.98, color)
  }
  wall(15.68, -0.65, 18.07, 0)
  inset(17.08, 0, 17.85, 1.84, blue)
  box(17.43, 0, 2.98, 17.5, 1.84, 3.04, 0x225774)
  wall(15.68, 1.84, 18.07, 6.48)
  inset(16.75, 6.48, 17.12, 6.93, shadow)
  wall(15.68, 6.93, 18.07, 8.16)
  box(15.65, 8.16, 0, 18.1, 8.25, 3.19, ledge)
}

function west(f) {
  const { box, length: w } = f
  panel(f, 0, -0.68, w, 0, 0, ledge)
  let edge = 0
  for (const [l, r, head] of [[0.12, 2.02, 8.58], [3.34, 5.53, 8.56], [8.12, 10.28, 8.65], [12.94, 15.09, 8.75]]) {
    panel(f, edge, 0, l, 11.75, 0, brick, brickFace)
    if (l > 1) {
      box(edge, 0, -0.02, l, 1.72, 0.078, mortar)
      for (let row = 0; row < 7; row++) {
        const y = row * 0.235, span = 0.46
        for (let x = edge - (row % 2) * span / 2; x < l - 0.025; x += span) {
          panel(f, Math.max(edge, x + 0.02), y, Math.min(x + span, l), y + 0.218, 0.086,
            (row + Math.round(x / span)) % 3 ? brick : ledge)
        }
      }
    }
    stack(f, l, r, head, l > 12)
    edge = r
  }
  panel(f, edge, 0, w, 11.75, 0, brick, brickFace)
  box(0, 11.43, -0.28, w, 11.75, 0.048, ledge)
  box(0, 11.36, 0.004, w, 11.43, 0.068, shadow)
  stair(f)
  screen(f, 21.24, w - 0.08, 0.017, 7, 1.7)
  screen(f, 19.63, 20.96, -17.77, 6, 0)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring)
  west(f)
  lantern(f)
}
