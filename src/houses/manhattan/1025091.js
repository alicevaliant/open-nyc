import { lettering } from '../../lettering.js'
import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'

// Metres from West 47th. The party walls diverge from the frontage normal.
function shell({ face, box, length: w }, { step, frontSlope, rearSlope, raises }) {
  const [f, m] = frontSlope, [r, n] = rearSlope
  const left = (d, y) => [0.87857 * d / 28.16737, y, -d]
  const right = (d, y) => [w + 0.47922 * d / 27.95438, y, -d]
  const base = ([x, , z]) => [x, -0.65, z]
  function wall(l, t, color) {
    face([base(l), base(t), t, l], color)
  }
  const rear = d => r + n * (d - 17)
  const a = left(step, f + m * step), b = right(step, f + m * step)
  const c = left(step, rear(step)), e = right(step, rear(step))
  const l = left(28.16737, rear(28.16737)), t = right(27.95438, rear(27.95438))
  face([left(0, f), right(0, f), b, a], 0x847f75, 5)
  face([c, e, t, l], 0x75716c, 5)
  face([c, e, b, a], 0x9c7462)
  wall(left(0, f), a, 0x805744)
  wall(right(0, f), b, 0x906451)
  wall(c, l, 0x805744)
  wall(e, t, 0x906451)
  wall(l, t, 0x9c7462)
  for (const [x, end, d, back, y] of raises) {
    const bottom = d < step ? f + m * back - 0.05 : rear(d) - 0.05
    box(x, bottom, -back, end, y - 0.07, -d, 0x706963)
    box(x - 0.03, y - 0.07, -back - 0.03, end + 0.03, y, -d + 0.03, 0x918d83, 5)
  }
}

const buff = 0xcebda0, cream = 0xefe9d8, edge = 0xb69f83, dark = 0x514138,
  yellow = 0xf1c756, brass = 0xb08a3d, lead = 0xc6b393, purple = 0x453650

function rect(x, y, r, h) {
  return [[x, y], [r, y], [r, h], [x, h]]
}

// Flat brick with a shallow setback at every opening. The center light
// has a circular head, with a round pane above the vertical divisions.
function windows(f) {
  const { box, face, length: w } = f
  const wall = rect(0, -0.65, w, 12.65), holes = []
  function cut(points, z, color, kind = 0) {
    holes.push(wall.length)
    wall.push(...points)
    let a = points.at(-1)
    for (const b of points) {
      face([[...a, 0], [...b, 0], [...b, z], [...a, z]], edge)
      a = b
    }
    for (let i = 2; i < points.length; i++)
      face([points[0], points[i - 1], points[i]].map(p => [...p, z]), color, kind)
  }
  for (const [x, r] of [[0.64, 1.87], [2.52, 5], [5.68, 6.84]]) {
    cut(rect(x, 0.12, r, 3.6), -0.24, dark)
    doors(f, x, r)
  }
  for (const [x, r] of [[1.87, 2.52], [5, 5.68]]) box(x, -0.12, -0.01, r, 0.53, 0.038, 0xada496)
  for (const [x, r] of [[0.96, 1.95], [5.81, 6.86]]) {
    for (const [y, h] of [[5.24, 7.12], [7.86, 9.82], [10.27, 11.93]]) {
      cut(rect(x, y, r, h), -0.2, y < 6 ? 0x483741 : 0x526075, 9.375)
      box(x - 0.09, y - 0.14, -0.09, r + 0.09, y, 0.075, cream)
      box(x - 0.06, h, -0.05, r + 0.06, h + 0.1, 0.06, edge)
      for (const t of [x, r - 0.055]) box(t, y, -0.2, t + 0.055, h, -0.06, cream)
      const mid = (h + y) / 2
      box(x, mid, -0.19, r, mid + 0.085, -0.045, cream)
      for (let i = 1; i < 6; i++) {
        const t = x + (r - x) * i / 6
        panel(f, t, y, t + 0.014, h, -0.165, lead)
      }
      for (const t of [mid - 0.54, mid - 0.39, mid + 0.45, mid + 0.61])
        panel(f, x, t, r, t + 0.017, -0.15, lead)
    }
  }
  cut(rect(2.67, 4.39, 5.03, 7.12), -0.2, dark)
  roundels(f)
  const arch = [[2.54, 7.85], [5.09, 7.85]]
  for (let i = 0; i <= 24; i++) arch.push(polar(3.815, 10.42, 1.275, i / 48))
  cut(arch, -0.2, purple, 9.375)
  rose(f)
  const ix = earcut(wall.flat(), holes)
  for (let i = 0; i < ix.length; i += 3)
    face(ix.slice(i, i + 3).map(j => [...wall[j], 0]), buff, brickFace)
}

function doors(f, x, r) {
  const { box } = f, pair = r - x > 2, n = pair ? 2 : 1
  const width = (r - x - 0.16) / n
  const ochre = 0xd9ac47
  sashFrame(f, x, 0.15, r, 3.6, {
    stiles: [0.08, -0.19, -0.03, ochre], rails: [0.19, -0.19, -0.03, ochre], at: [3.41], inset: 0.08,
  })
  box(x, 3.54, -0.03, r, 3.6, 0.01, brass)
  for (let i = 0; i < n; i++) {
    const a = x + 0.08 + width * i, b = a + width - 0.012
    // The two vision lights replace two full boards each. The door face
    // stops at the opening; the dark glass sits behind the cut edges.
    const count = pair ? 7 : 5, pitch = (b - a) / count
    const first = i ? 1 : 4
    panel(f, a, 0.15, b, 3.41, -0.155, brass)
    for (let j = 0; j < count; j++) {
      const l = a + pitch * j, end = l + pitch - 0.009
      if (pair && (j === first || j === first + 1)) {
        panel(f, l, 0.73, end, 2, -0.085, yellow)
        panel(f, l, 2.74, end, 3.41, -0.085, yellow)
      } else panel(f, l, 0.73, end, 3.41, -0.085, yellow)
    }
    if (pair) {
      const l = a + pitch * first, end = l + 2 * pitch - 0.009
      rectReveal(f, l, 2, end, 2.74, { from: -0.085, to: -0.13, color: brass, light: [1.25, 0.64, 0.48, 0.64] })
      panel(f, l, 2, end, 2.74, -0.13, 0x454146, 9.375)
    }
    trimBands(f, a, b, [
      [0.15, 0.2, 0, -0.15, -0.08, brass],
      [0.2, 0.73, 0, -0.15, -0.062, 0xe6be67],
      [0.73, 0.75, 0, -0.094, -0.058, 0xffdf8e],
    ])
    // The flanking pulls are on the two inner stiles.
    const k = (pair ? !i : x < 2) ? b - 0.09 : a + 0.09
    if (pair) {
      for (const y of [1.48, 1.77]) box(k - 0.019, y - 0.019, -0.09, k + 0.019, y + 0.019, 0.04, dark)
      const grip = [[-0.065, 1.45], [-0.065, 1.72], [-0.04, 1.76], [0, 1.77], [0.04, 1.76], [0.065, 1.72], [0.065, 1.45], [0, 1.48], [-0.065, 1.45]]
      const point = ([u, y]) => [k + u, y]
      for (let j = 1; j < grip.length; j++) {
        traceryBar(f, point(grip[j - 1]), point(grip[j]), 0.022, 0.046, 0x664420, { back: 0.025, shade: dark })
      }
    } else {
      for (const y of [1.31, 1.58]) box(k, y, -0.09, k + 0.034, y + 0.042, 0.014, dark)
      box(k, 1.31, 0, k + 0.034, 1.61, 0.034, dark)
    }
  }
  box(x, -0.12, -0.23, r, 0.15, 0.23, edge)
}

function polar(x, y, r, t) {
  return [x + r * Math.cos(2 * Math.PI * t), y + r * Math.sin(2 * Math.PI * t)]
}

function rim({ face }, x, y, r, width, depth, color, n = 24) {
  const p = (i, size) => [...polar(x, y, size, i / n), depth]
  for (let i = 0; i < n; i++)
    face([p(i, r), p(i + 1, r), p(i + 1, r + width), p(i, r + width)], color)
}

function roundels(f) {
  const { box } = f
  for (const x of [3.01, 3.61, 4.21, 4.81]) {
    const l = x - 0.20, r = x + 0.20
    for (const [y, h] of [[4.50, 5.57], [5.83, 6.97]]) {
      sashFrame(f, l - 0.04, y - 0.04, r + 0.04, h + 0.04, {
        stiles: [0.04, -0.18, -0.055, cream], rails: [0.04, -0.18, -0.055, cream], at: [y - 0.04, h], inset: 0.04,
      })
    }
    panel(f, l, 5.83, r, 6.97, -0.19, 0x896242, 9.25)
    for (const q of [-0.12, -0.04, 0.04, 0.12]) {
      const t = x + q
      for (const [bottom, top] of [[5.83, 6.97], [4.75, 5.57]])
        panel(f, t - 0.008, bottom, t + 0.008, top, -0.17, lead)
    }
    for (const y of [4.75, 4.85, 5.46, 6.85]) panel(f, l, y, r, y + 0.018, -0.16, lead)
    // Solid discs stop the vertical cames at the double rings.
    roundel(f, { x, y: 6.34, segments: 20 }, ({ disc, band }) => {
      disc(0.13, -0.135, 0xaa907c, 9.25)
      band(0.13, -0.12, 0.15, -0.12, cream)
      band(0.15, -0.12, 0.17, -0.12, purple)
      band(0.17, -0.12, 0.19, -0.12, lead)
    })
    panel(f, l, 4.5, r, 4.73, -0.19, 0x554646)
    panel(f, l, 4.75, r, 5.57, -0.19, 0x845738, 9.25)
    if (x === 3.61 || x === 4.21) {
      for (const q of [-0.12, -0.04, 0.04, 0.12]) {
        roundel(f, { x: x + q, y: 5.15, segments: 4, scaleX: 0.7 }, ({ disc, band }) => {
          disc(0.043, -0.15, purple)
          band(0.043, -0.14, 0.065, -0.14, cream)
        })
      }
    } else {
      // The outer two lower lights have mirrored dark curves, not diamonds.
      const side = x < 4 ? -1 : 1
      const c = x - 0.06 * side
      const point = (u, y) => [x + side * u, y]
      const sweep = [point(0.2, 5.42), point(0.08, 5.35), point(0, 5.2), point(0.04, 5.03), point(0.09, 4.91), point(0.2, 4.86)]
      for (let j = 1; j < sweep.length; j++) {
        const a = sweep[j - 1], b = sweep[j]
        f.face([[...a, -0.155], [...b, -0.155], [...point(0.2, 5.09), -0.155]], purple)
        traceryBar(f, a, b, 0.018, -0.145, lead)
      }
      roundel(f, { x: c, y: 5.11, segments: 12 }, ({ disc, band }) => {
        disc(0.096, -0.14, purple)
        band(0.096, -0.135, 0.114, -0.135, lead)
      })
    }
    trimBands(f, l, r, [[5.62, 5.7, 0.038, -0.16, 0.072, cream]])
  }
  for (const x of [2.71, 3.31, 3.91, 4.51, 5.11])
    box(x - 0.068, 4.39, -0.19, x + 0.068, 7.12, 0.048, cream)
  for (const y of [4.39, 5.57, 5.72, 6.99])
    box(2.66, y, -0.2, 5.09, y + 0.105, 0.06, cream)
}

function rose(f) {
  const { box, face } = f
  for (let i = 0; i < 4; i++) {
    const x = 2.54 + 0.6375 * i
    panel(f, x + 0.055, 7.86, x + 0.58, 9.32, -0.19, i % 2 ? 0x58414c : 0x624941, 9.25)
    for (const k of [0.21, 0.4]) panel(f, x + k, 7.87, x + k + 0.019, 9.3, -0.18, lead)
  }
  for (let i = 0; i <= 4; i++) {
    const x = 2.54 + 0.6375 * i
    box(x - 0.065, 7.85, -0.2, x + 0.065, 9.43, 0.035, cream)
  }
  const center = [3.815, 10.42], p = (i, r, z) => [...polar(...center, r, i / 24), z]
  for (let i = 0; i < 24; i++) {
    face([[...center, -0.16], p(i, 1.08, -0.16), p(i + 1, 1.08, -0.16)],
      [0x62589c, 0x63507b, 0x363c65, 0x51427c][i % 4], 9.25)
    face([p(i, 0.28, -0.13), p(i + 0.06, 0.28, -0.13), p(i + 0.06, 1.08, -0.13), p(i, 1.08, -0.13)], lead)
    if (i < 12) {
      face([p(i, 1.275, 0.07), p(i + 1, 1.275, 0.07), p(i + 1, 1.46, 0.07), p(i, 1.46, 0.07)], edge)
      face([p(i, 1.46, 0), p(i + 1, 1.46, 0), p(i + 1, 1.46, 0.07), p(i, 1.46, 0.07)], cream)
    }
  }
  rim(f, ...center, 0.275, 0.04, -0.12, cream)
  rim(f, ...center, 1.06, 0.125, -0.045, cream, 48)
  rim(f, ...center, 1.19, 0.04, -0.03, lead, 48)
  box(2.45, 7.7, -0.18, 5.17, 7.85, 0.11, cream)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, fit)
  windows(f)
  const { box, length: w } = f
  for (const x of [2.29, 5.17]) box(x, 4.27, -0.025, x + 0.17, 10.42, 0.09, 0xdecdb4)
  box(2.47, 7.13, 0, 5.13, 7.68, 0.042, edge)
  for (let i = 0; i < 25; i++) {
    const x = 2.48 + 0.105 * i
    panel(f, x, 7.19, x + 0.084, 7.62, 0.052, buff)
  }
  box(0, 3.6, -0.05, w, 4.3, 0.12, cream)
  for (const [y, z] of [[3.62, 0.19], [3.88, 0.17], [4.09, 0.22], [4.24, 0.31]])
    box(0, y, 0.11, w, y + 0.075, z, y === 4.09 ? edge : cream)
  lettering(f, '339', 3.76, 3.7, 0.15, 0.35, 0.154, dark, 1, 0)
  for (const x of [1.84, 5.27]) {
    box(x - 0.09, 4.3, 0, x + 0.09, 4.56, 0.21, dark)
    box(x - 0.15, 4.41, 0.05, x + 0.15, 4.64, 0.32, dark)
    panel(f, x - 0.13, 4.43, x + 0.13, 4.62, 0.33, 0xe2c983)
  }
  box(5.1, 2.34, -0.012, 5.53, 2.79, 0.055, dark)
  for (let i = 0; i < 5; i++) panel(f, 5.15, 2.4 + i * 0.07, 5.46, 2.42 + i * 0.07, 0.064, brass)
  box(5.18, 1.67, -0.02, 5.4, 2.1, 0.087, 0x76695b)
  box(0, 12.31, -0.29, w, 12.92, 0.012, buff)
  box(0, 12.26, -0.12, w, 12.38, 0.107, cream)
  box(0, 12.9, -0.32, w, 12.98, 0.108, cream)
}
