import { rowFrame } from '../../row-frame.js'

// 251 East 71st Street. +z faces 71st; x starts at the left party wall.
function shell({ length: w, face }, { ridge, fall }) {
  // Stop at the front edge of the separate low rear part, not the end of the lot.
  const rim = [[0, 0], [w, 0], [6.679, 19.026], [1.012, 19.23]]
  const edge = ([x, d]) => [x, ridge - fall * d, -d]
  const foot = ([x, d]) => [x, -1.32, -d]
  face(rim.map(edge), 0x686666)
  for (let i = 1; i < 4; i++) {
    const a = rim[i], b = rim[(i + 1) % 4]
    face([foot(a), foot(b), edge(b), edge(a)], 0x866455, 0, 0.87)
  }
}

const plaster = 0xcbb7ac, joint = 0xac988e, iron = 0x493932

function lens({ face }, x, y, door) {
  const rx = door ? 0.45 : 0.51, ry = y > 2 ? 1.11 : door ? 1.07 : 1.045
  // Radii and setback of successive metal rims, then convex dark glass.
  const offset = door ? 0.07 : 0
  const rings = [[1, 0.009], [0.97, 0.042], [0.938, 0.021], [0.90, 0.038],
    [0.84, 0.103], [0.74, 0.17], [0.55, 0.224], [0.31, 0.26], [0, 0.274]]
  const colors = [0x877b74, 0xbbb6ac, 0x312f2d]
  const p = (i, j) => {
    const a = Math.PI * i / 16, [r, d] = rings[j]
    return [x + r * rx * Math.cos(a), y + r * ry * Math.sin(a), d + offset]
  }
  for (let i = 0; i < 32; i++) {
    const s = Math.sin((i + 0.5) * Math.PI / 16)
    for (let j = 0; j < rings.length - 1; j++) {
      const points = [p(i, j), p(i + 1, j), p(i + 1, j + 1)]
      if (j < rings.length - 2) points.push(p(i, j + 1))
      const sky = s * rings[j][0]
      face(points, colors[j] ?? (sky > 0.6 ? 0x557089 : 0x273345), j < 3 ? 0 : 9.375, 0.87 + sky * 0.23)
    }
  }
}

function garden({ box, length: w }) {
  const out = 2.38
  box(0.03, -0.06, 0, 4.17, 0.19, 2.03, iron)
  box(0.09, 0.19, 0.05, 4.11, 0.21, 1.96, 0xb9aea0)
  box(4.21, -0.05, 0, 5.97, 0.034, out, 0x807d78)
  for (const x of [0.03, 2.06, 4.25, w - 0.05]) box(x - 0.029, 0, out - 0.04, x + 0.029, 2.15, out + 0.04, iron)
  for (let i = 1; i < 30; i++) {
    const x = i * w / 30
    box(x - 0.012, 0.09, out - 0.016, x + 0.012, 2.15, out + 0.016, iron)
  }
  for (let i = 0; i < 11; i++) {
    const h = 0.09 + 0.204 * i
    box(0, h, out + 0.014, w, h + 0.02, out + 0.037, iron)
    box(w - 0.055, h, 0.04, w - 0.033, h + 0.02, out, iron)
  }
  for (let i = 1; i < 12; i++) box(w - 0.071, 0.09, i * 0.198, w - 0.048, 2.15, i * 0.198 + 0.023, iron)
  box(4.27, 0.91, out, 4.54, 1.37, out + 0.06, iron)
  box(4.34, 1.1, out + 0.055, 4.43, 1.19, out + 0.103, 0x9e9c96)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box, length: w } = f
  shell(f, spec.fit)
  // The photograph stops above the third row. Keep the upper wall unfenestrated.
  box(0, -1.32, -0.31, w, 14.72, 0, plaster)
  for (let i = 1; i < 6; i++) {
    const x = w * i / 6
    box(x - 0.006, 0, 0, x + 0.006, 14.72, 0.003, joint)
  }
  box(4.39, 0, 0, 5.66, 2.47, 0.061, 0x776a64)
  box(4.43, 0.04, 0.06, 5.62, 2.39, 0.07, 0x9e8f83)
  box(4.35, 2.42, 0, 5.71, 2.5, 0.165, iron)
  box(4.44, 0.74, 0.07, 4.52, 1.18, 0.147, 0xb9b3a7)
  box(4.1, 1.66, 0, 4.26, 2.01, 0.113, 0x777970)
  for (const x of [1.055, 3.035, 5.035]) {
    lens(f, x, 7.95, false)
    lens(f, x, 4.165, false)
    lens(f, x, 1.19, x > 4)
  }
  garden(f)
}
