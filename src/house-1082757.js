import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Local plan: x along the frontage, d positive into the lot.
function footprint(ring) {
  const [[ax, az], [bx, bz]] = ring
  const span = Math.hypot(bx - ax, bz - az)
  const u = (bx - ax) / span, v = (bz - az) / span
  return ring.map(([x, z]) => [
    (u * (x - ax) + v * (z - az)) * TILE / 4096,
    (v * (x - ax) - u * (z - az)) * TILE / 4096,
  ])
}

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function pierced(f, h, openings, color) {
  const { face, length } = f
  const points = [[0, -0.64], [length, -0.64], [length, h], [0, h]], holes = []
  for (const [x, width, b, t] of openings) {
    const l = x - width / 2, r = x + width / 2
    holes.push(points.length)
    points.push([l, b], [l, t], [r, t], [r, b])
  }
  const index = earcut(points.flat(), holes)
  for (let i = 0; i < index.length; i += 3) {
    face(index.slice(i, i + 3).map((j) => [...points[j], 0]), color)
  }
}

function reveal({ face }, l, b, r, t, z, color) {
  const corners = [[l, b], [r, b], [r, t], [l, t]]
  corners.forEach((a, i) => {
    const c = corners[(i + 1) % 4]
    face([[...a, 0], [...a, z], [...c, z], [...c, 0]], color, 0, [1, 0.78, 0.54, 0.67][i])
  })
}

const ashlar = 0xbcae9d, trim = 0xd9cdbc, lintel = 0xb2a08d
const lining = 0x75695e, bronze = 0x635549, frame = 0xb0a598, shade = 0x364048

function light(f, a, paired, deep = false) {
  const [x, w, y, h] = a, l = x - w / 2, r = x + w / 2
  const z = deep ? -0.92 : -0.36
  reveal(f, l, y, r, h, z, lining)
  panel(f, l, y, r, h, z, bronze)
  const n = paired ? 2 : 1
  for (let j = 0; j < n; j++) {
    const u = l + j * w / n + 0.083, v = l + (j + 1) * w / n - 0.083
    panel(f, u, y + 0.086, v, h - 0.094, z + 0.05, shade, 9.375)
  }
  if (paired) panel(f, x - 0.069, y, x + 0.069, h, z + 0.089, frame)
  panel(f, l + 0.05, h - 0.84, r - 0.05, h - 0.745, z + 0.092, frame)
  f.box(l - 0.067, y - 0.116, z, r + 0.067, y, 0.089, trim)
  if (paired && !deep) {
    f.box(l - 0.141, h, -0.13, r + 0.141, h + 0.147, 0.189, lintel)
    f.box(x - 0.13, h - 0.063, -0.028, x + 0.13, h + 0.43, 0.243, trim)
  }
}

// Double-height, deep, dark panels above the shop fascia.
function well(f, opening, n) {
  const [x, w, b, h] = opening, l = x - w / 2, r = x + w / 2
  reveal(f, l, b, r, h, -1.34, lining)
  panel(f, l, b, r, h, -1.34, 0x27282c, 9.375)
  for (let i = 1; i < n; i++) {
    const u = l + w * i / n
    panel(f, u - 0.03, b, u + 0.03, h, -1.293, bronze)
  }
  for (let i = 1; i <= 10; i++) panel(f, l, b + i * 0.659, r, b + i * 0.659 + 0.046, -1.277, bronze)
}

function elevation(f, centers, fit, front) {
  const { box, length } = f, openings = []
  const add = (a, pair, deep) => {
    openings.push(a)
    light(f, a, pair, deep)
  }
  const panelBays = front ? [[3.19, 3.25, 6], [12, 9.28, 16], [19.48, 2.23, 4]] : [[length - 2.59, 3.04, 6]]
  for (const [x, w, n] of panelBays) {
    const a = [x, w, 6.1, 13.45]
    openings.push(a)
    well(f, a, n)
  }
  if (front) {
    for (const x of [2.69, 8.18, 12.01, 15.89, 19.48]) add([x, 1.88, 15.64, 18.32], false)
  } else {
    for (const x of centers.slice(1)) {
      add([x, 1.87, 6.26, 9.94], false)
      add([x, 1.87, 10.74, 13.55], false)
    }
    for (const x of centers) add([x, 1.76, 15.64, 18.32], false)
    box(0, 18.9, -0.11, length - 5.15, 19.19, 0.304, trim)
    for (let x = 0.41; x < length - 5.37; x += 0.81) {
      box(x - 0.146, 18.49, -0.048, x + 0.146, 18.9, 0.2, lintel)
    }
  }
  for (const [i, x] of centers.entries()) {
    const pair = i > 0 && i < centers.length - 1
    for (const [b, h] of fit.rows.slice(0, -1)) add([x, pair ? 2.4 : 1.53, b, h], pair)
    if (pair) {
      add([x, front ? 2.79 : 2.31, 48.99, 53.43], true, true)
      for (const u of [x - 1.52, x + 1.52]) {
        box(u - 0.123, 48.81, -0.06, u + 0.123, 53.51, 0.203, trim)
        box(u - 0.186, 53.34, -0.06, u + 0.186, 53.54, 0.291, lintel)
      }
    } else {
      add([x, 1.28, ...fit.rows.at(-1)], false, true)
      box(x - 0.426, 51.93, -0.048, x + 0.426, 52.85, 0.187, lintel)
    }
  }
  // Preserve the street-level plane below the existing frontage layer.
  pierced(f, fit.deck, openings, ashlar)
  for (const y of [5.87, 13.99, 15.38, 19.38, 24.18, 28.43, 32.65, 36.69, 40.77, 44.58]) {
    box(0, y - 0.102, -0.034, length, y, 0.155, lintel)
    box(0, y, -0.05, length, y + 0.086, 0.178, trim)
  }
  for (const [y, h, out, color] of [[48.25, 48.55, 0.51, lintel], [48.55, 48.74, 0.6, trim],
    [53.51, 53.88, 0.36, trim], [53.88, 54.08, 0.48, lintel], [55.05, 55.43, 1.24, bronze],
    [55.43, 55.87, 1.37, 0x506860]]) {
    box(front ? -out : 0, y, -0.07, length, h, out, color)
  }
  for (let u = 0.48; u < length - 0.5; u += 1.15) {
    box(u - 0.19, 54.78, -0.078, u + 0.19, 55.05, 0.66, bronze)
  }
}

export function draw(m, { ring, fit }) {
  const front = rowFrame(m, ring[0], ring[1], -0.68)
  const side = rowFrame(m, ring.at(-1), ring[0], -0.68)
  const { face, box } = front, p = footprint(ring), roof = earcut(p.flat())
  const at = (i, y) => [p[i][0], y, -p[i][1]]
  for (let i = 0; i < roof.length; i += 3) {
    face(roof.slice(i, i + 3).map((j) => at(j, fit.deck)), 0x767471, 5)
  }
  for (let i = 1; i < p.length - 1; i++) {
    face([at(i, -0.64), at(i + 1, -0.64), at(i + 1, fit.deck), at(i, fit.deck)], 0xad9b89)
  }
  for (const [x, d, r, back, h] of fit.steps) {
    box(x, fit.deck - 0.03, -back, r, h, -d, 0xa09284, 5)
  }
  elevation(front, fit.front, fit, true)
  elevation(side, fit.returnDepths.map((d) => side.length - d), fit, false)
}
