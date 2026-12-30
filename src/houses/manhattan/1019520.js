import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'

const wall = 0xc5bfb9, limestone = 0xdacbb6, shade = 0x948478, highlight = 0xebe0cb
const shadow = 0x403c41, bronze = 0x655849, verdigris = 0x658788, glass = 0x435261

// Light catches the arrises on three tapered shafts. The right respond
// instead has a broad flat face with narrower grooves down its length.
function shaft(f, x) {
  const { box, face } = f
  box(x - .58, -.21, .2, x + .58, .26, 1.31, shade)
  box(x - .55, .26, .22, x + .55, .36, 1.29, limestone)
  function point(i, top) {
    const a = i * Math.PI / 20
    const r = (top ? .445 : .515) - (i % 2 ? .038 : 0)
    return [x + r * Math.cos(a), top ? 6.01 : .36, .76 + r * Math.sin(a)]
  }
  for (let i = 0; i < 40; i++) {
    face([point(i, false), point(i, true), point(i + 1, true), point(i + 1, false)],
      limestone, 0, (i % 2 ? .92 : .75) + .08 * Math.sin(i * Math.PI / 20))
  }
  box(x - .46, 6.01, .29, x + .46, 6.1, 1.23, shade)
  box(x - .51, 6.1, .24, x + .51, 6.19, 1.28, limestone)
  box(x - .6, 6.19, .15, x + .6, 6.33, 1.36, highlight)
}

function portico(f) {
  const { box, length: w } = f
  for (const x of [.83, 3.1, 6.42]) shaft(f, x)
  box(8.15, -.21, -.04, 9.11, 6.33, 1.14, limestone)
  for (let i = 0; i < 6; i++) {
    const x = 8.23 + i * .143
    panel(f, x, .24, x + .043, 6.18, 1.146, shade)
  }
  corniceBands(f, .04, w - .04, 6.33, [
    [6.53, -.05, 1.36, limestone], [6.62, -.05, 1.39, shade],
    [6.98, -.05, 1.26, limestone], [7.07, -.05, 1.34, highlight],
    [7.95, -.05, 1.23, shade], [8.04, -.05, 1.29, bronze],
    [8.34, -.05, 1.38, limestone], [8.45, -.05, 1.46, shade],
  ])
  for (const [a, b] of [[.52, 2.92], [3.29, 6.03], [6.4, 8.8]]) {
    panel(f, a, 7.1, b, 7.89, 1.25, verdigris)
  }
  for (const x of [.33, 3.1, 6.22, 8.99]) {
    box(x - .16, 7.06, 1.22, x + .16, 8.04, 1.32, limestone)
    box(x - .031, 7.08, 1.32, x + .031, 7.97, 1.34, shade)
    box(x - .2, 7, 1.25, x + .2, 7.12, 1.37, highlight)
  }
  for (let i = 0; i < 53; i++) {
    const x = .11 + i * .173
    box(x, 6.54, 1.38, x + .089, 6.64, 1.42, highlight)
  }
}

function light(f, x, width, bottom, top, split = false) {
  const l = x - width / 2, r = x + width / 2
  panel(f, l - .07, bottom, r + .07, top + .1, .019, shade)
  dividedLight(f, l, bottom, r, top, .037, glass, {
    trim: shadow, bars: [
      { columns: split ? 2 : 1, half: .036, z: .049 },
      { rows: 1, half: .036, z: .054 },
    ],
  })
  f.box(l - .09, bottom - .095, -.01, r + .09, bottom, .14, limestone)
}

function entrance(f) {
  for (const x of [1.25, 8.07]) {
    panel(f, x - .4, .39, x + .4, 2.84, .02, shadow)
    for (let i = -2; i <= 2; i++) {
      const t = x + i * .15
      f.box(t - .018, .39, .02, t + .018, 2.84, .08, bronze)
    }
    light(f, x, 1, 4.19, 6.31)
  }
  light(f, 4.66, 1.72, 4.09, 6.28, true)
  panel(f, 3.6, 0, 5.72, 3.07, .021, shadow)
  for (const x of [4.19, 5.13]) {
    f.box(x - .45, .05, .02, x + .45, 2.82, .086, 0x694b36)
    for (const [y, h] of [[.25, .89], [1.11, 2.17], [2.37, 2.62]]) {
      panel(f, x - .31, y, x + .31, h, .093, shadow)
    }
  }
  corniceBands(f, 3.59, 5.73, 3.04, [
    [3.14, -.01, .56, bronze], [3.58, -.01, .51, verdigris], [3.65, -.01, .57, bronze],
  ])
  for (const sign of [-1, 1]) {
    const x = 4.66 + sign * .92
    f.face([[x, 3.65, .51], [4.66, 4.05, .51], [4.66, 3.65, .51]], bronze)
  }
}

// Eight spokes in each dark square of the openwork belt below the middle lights.
function screen(f, x, n) {
  const left = x - n * .305
  panel(f, left, 13.17, x + n * .305, 13.91, .05, shadow)
  for (let i = 0; i < n; i++) {
    const center = left + (i + .5) * .61
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4
      const end = j % 2 ? .445 : .315
      const p = (r, s) => [center + r * Math.cos(a) - s * Math.sin(a),
        13.54 + r * Math.sin(a) + s * Math.cos(a), .127]
      f.face([p(.04, -.048), p(end, -.036), p(end, .036), p(.04, .048)], highlight)
    }
    panel(f, center - .069, 13.47, center + .069, 13.61, .139, limestone)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, ...spec.ring.slice(0, 2), -.68)
  const { box, length: w } = f
  box(0, -1.5, -3 * w, w, 22.6, 0, wall)
  panel(f, 0, -.25, w, 6.3, .011, limestone)
  box(0, 22.6, -.38, w, 23.45, .03, wall)
  box(0, 22.6, -3 * w, w, 24.72, -27.35, wall)
  // Roof returns rise only in the middle of the lot.
  box(.82, 22.6, -16.36, 8.88, 27.9, -6.58, shade)
  box(.95, 27.9, -14.15, 6.83, 30.3, -6.62, wall)
  box(6.83, 27.9, -14.15, 8.72, 30.41, -11.56, wall)
  box(1.58, 30.3, -13.93, 4.59, 31.36, -11.12, shade)
  entrance(f)
  portico(f)
  for (const x of [2.61, 4.73, 6.82]) {
    const center = x === 4.73, width = center ? 1.13 : .76
    light(f, x, width, 8.63, 11.63)
    screen(f, x, center ? 3 : 2)
    light(f, x, width, 14.06, 16.53)
    light(f, x, width, 18.92, 20.93)
  }
  for (const x of [3.48, 5.84]) {
    box(x - .34, 13.03, 0, x + .34, 21.94, .072, limestone)
    panel(f, x - .29, 14, x + .29, 21.9, .08, shade)
    for (const dx of [-.23, 0, .23]) {
      box(x + dx - .061, 13.99, .065, x + dx + .061, 21.9, .159, limestone)
    }
  }
  const rim = (i, r, z) => [4.66 + r * Math.cos(i * Math.PI / 8),
    12.05 + r * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) {
    for (const [r, z, color] of [[.23, .08, shade], [.176, .09, highlight], [.046, .104, bronze]]) {
      f.face([rim(0, 0, z), rim(i, r, z), rim(i + 1, r, z)], color)
    }
  }
  box(1.87, 12.86, -.01, 7.45, 13.12, .28, limestone)
  box(1.89, 21.9, -.01, 7.43, 22.07, .19, limestone)
  box(4.33, 17.42, -.01, 4.99, 18.07, .1, verdigris)
}
