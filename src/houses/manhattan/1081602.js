import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const concrete = 0xd1bfa5, light = 0xe4d4bc, shade = 0x94846f, granite = 0xbba092
const glass = 0x314055, bronze = 0x90816c, frame = 0x282932, silver = 0xd2cbb9

function panel({ face, length: w }, y, h, z, color, kind = 0) {
  face([[0, y, z], [w, y, z], [w, h, z], [0, h, z]], color, kind)
}

function cheek({ face, length: w }, y, h, z) {
  for (const x of [0, w]) face([[x, y, 0], [x, y, z], [x, h, z], [x, h, 0]], shade)
}

// Continuous silver verticals outside the alternating dark ribbons and spandrels.
function curtain(f, fit, n, y, h, z, bright) {
  const { box, length: w } = f
  panel(f, y, h, z, bronze)
  for (let i = 0; i < 16; i++) {
    const a = 14.62 + i * fit.pitch, b = a + 1.39
    if (a < y || b > h) continue
    panel(f, a - 0.1, b + 0.1, z + 0.025, frame)
    panel(f, a, b, z + 0.047, glass, 9.375)
  }
  for (let i = 0; i <= n; i++) {
    const x = 0.065 + i * (w - 0.13) / n
    box(x - 0.066, y, z - 0.02, x + 0.066, h, z + 0.147, frame)
    if (bright && i > 0 && i < n) {
      f.face([[x - 0.045, y, z + 0.15], [x + 0.045, y, z + 0.15],
        [x + 0.045, h, z + 0.15], [x - 0.045, h, z + 0.15]], silver)
    }
  }
  if (z < 0) cheek(f, y, h, z)
}

function lobby(f, fit, n, depth) {
  const { box, length: w } = f
  box(0, 7.68, -2.12, w, fit.fascia, -depth, concrete)
  panel(f, -0.7, 7.69, -2.05, 0x232531, 9.25)
  cheek(f, -0.7, 7.69, -2.05)
  for (let i = 1; i < n; i++) {
    const x = w * i / n
    box(x - 0.074, 0, -2.06, x + 0.074, 7.68, -1.89, frame)
    box(x - 0.026, 0, -1.9, x + 0.026, 7.68, -1.87, bronze)
  }
  for (const h of [0.16, 3.18, 5.57]) box(0, h, -2.1, w, h + 0.139, -1.91, frame)
  if (n >= 8) {
    // Dark entrance group beneath the central fascia.
    for (const offset of [-2, -1, 0, 1]) {
      const x = w / 2 + offset * 1.12
      box(x, 0, -2, x + 0.084, 3.2, -1.82, silver)
      box(x + 0.084, 1.13, -2, x + 1.12, 1.19, -1.83, silver)
    }
    box(w / 2 + 2.24, 0, -2, w / 2 + 2.32, 3.2, -1.82, silver)
  }
}

function flanking(f, fit) {
  const { box, length: w } = f
  lobby(f, fit, 3, 0)
  curtain(f, fit, 3, fit.fascia, 42.62, -0.12, true)
  box(0, 42.62, -0.42, w, 44.42, 0.17, concrete)
  panel(f, 44.42, 46.03, -0.42, frame)
  cheek(f, 44.42, 46.03, -0.42)
  box(0, 46.03, -0.42, w, fit.band, 0.17, concrete)
  curtain(f, fit, 3, fit.band, 78.24, -0.12, true)
}

// East and west project for the top eight floors only. Bridge the actual
// mapped corners, then use the shorter inner chord below the soffit.
function endWall(f, fit, upper) {
  const { box, length: w } = f
  if (upper) {
    box(0, 45.98, -0.47, w, fit.band, 0, concrete)
    curtain(f, fit, 12, fit.band, 78.24, -0.08, false)
    box(0, 78.24, -0.28, w, fit.low, 0.05, light)
  } else {
    lobby(f, fit, 7, 0.26)
    curtain(f, fit, 9, fit.fascia, 42.62, -0.42, false)
    box(0, 42.62, -0.48, w, 44.35, -0.1, light)
    panel(f, 44.35, 46, -0.42, frame)
    cheek(f, 42.62, 46, -0.42)
  }
}

function rib(f, fit) {
  const { box, length: w } = f
  panel(f, -0.7, 16.2, 0, granite, 0.25)
  panel(f, 16.2, fit.high, 0, light, 0.25)
  box(0, fit.high - 0.02, -2.33, w, fit.fin, 0, light)
  box(0, -0.59, -0.09, w, 3.2, 1.11, granite)
  f.face([[0, 3.2, 1.11], [w, 3.2, 1.11], [w, 3.86, 0], [0, 3.86, 0]], concrete)
  for (const x of [0, w]) f.face([[x, 3.2, 0], [x, 3.2, 1.11], [x, 3.86, 0]], shade)
  for (let i = 0; i <= 19; i++) {
    const h = fit.fascia + fit.pitch * i
    panel(f, h, h + 0.034, 0.015, 0xb2a088)
  }
}

export function draw(m, { ring, fit }) {
  const wall = (i, j = (i + 1) % ring.length) => rowFrame(m, ring[i], ring[j], grade)
  function cap(points, h, color) {
    const vertices = points.map(([x, z]) => m.vertex(x * TILE / 4096, h + grade, z * TILE / 4096, color))
    for (const i of earcut(points.flat())) m.indices.push(vertices[i])
  }
  cap([...ring.slice(4, 27), ...ring.slice(33, 61)], fit.high, 0x878078)
  for (const start of [0, 29]) {
    const east = start === 0
    const i = east ? 62 : 28, j = east ? 2 : 31
    const left = east ? 60 : 26, right = east ? 4 : 33
    const corners = [ring[i], ring[start], ring[start + 1], ring[j]]
    cap(corners, 45.98, 0x5f544a)
    cap([ring[left], ring[left + 1], ...corners, ring[j + 1], ring[right]], fit.low, 0x91887a)
    endWall(wall(i, j), fit, false)
    endWall(wall(start), fit, true)
    panel(wall(left, right), fit.low, fit.high, 0, concrete)
  }
  for (let i = 0; i < ring.length; i++) {
    if (i === 0 || i === 29) continue
    const f = wall(i), w = f.length
    if ([1, 28, 30, 62].includes(i)) {
      f.box(0, 45.98, -0.25, w, fit.band, 0, concrete)
      curtain(f, fit, 2, fit.band, 78.24, -0.09, false)
      panel(f, 78.24, fit.low, 0, concrete)
    } else if ([2, 3, 26, 27, 31, 32, 60, 61].includes(i)) {
      panel(f, -0.7, fit.low, 0, concrete)
    } else if ([5, 24, 34, 42, 50, 58].includes(i)) {
      rib(f, fit)
    } else if ([9, 20, 38, 54].includes(i)) {
      flanking(f, fit)
      panel(f, 78.24, fit.high, 0, concrete)
      f.box(0, fit.high - 0.06, -2.65, w, fit.rail, 0, concrete)
    } else if (i === 46) {
      lobby(f, fit, 12, 0.41)
      curtain(f, fit, 15, fit.fascia, 78.24, -1.14, true)
      f.box(0, 78.24, -2.72, w, fit.crown, 0, concrete)
    } else if ([13, 14, 16].includes(i)) {
      lobby(f, fit, 6, 0.27)
      curtain(f, fit, i === 14 ? 9 : 6, fit.fascia, 78.24, -0.53, false)
      f.box(0, 78.24, -1.83, w, fit.rail, 0, concrete)
    } else {
      panel(f, -0.7, 16.2, 0, granite)
      panel(f, 16.2, fit.high, 0, i % 2 ? concrete : shade)
    }
  }
}
