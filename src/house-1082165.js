import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const limestone = 0xd7c8ad, cream = 0xe8ddc5, ochre = 0xb7a689, granite = 0xa39a8b
const red = 0x894935, bronze = 0x46403a, glass = 0x627581

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function roof(f, axes) {
  const { box, face } = f
  // Keep the slight taper and the rake of the back wall.
  const plan = [[-10.16, 0.47], [69.84, 1.72], [68.98, 51.74], [-11.02, 50.49]]
  for (const [i, [l, d]] of plan.entries()) {
    if (!i) continue
    const [r, e] = plan[(i + 1) % 4]
    for (const [y, h, tint] of [[-1.4, 7.25, limestone], [7.25, 19.36, red], [19.36, 20.79, ochre]]) {
      face([[l, y, -d], [r, y, -e], [r, h, -e], [l, h, -d]], tint, 0, 0.88)
    }
  }
  face(plan.map(([x, d]) => [x, 20.79, -d]), granite, 5)
  face([[-10.16, 20.79, -0.47], [0, 20.79, -0.47], [0, 20.79, -0.629]], granite, 5)
  // Rear shoulder, then successively narrower shoulders at each end.
  box(-5.02, 20.72, -49.17, 64.05, 26.7, -43.5, ochre)
  box(-4.68, 20.71, -43.56, 63.98, 26.12, -8.03, limestone)
  for (const x of [-4.78, 63.74]) box(x, 25.98, -43.61, x + 0.33, 26.29, -7.95, granite)
  box(-4.78, 25.98, -8.22, 64.07, 26.29, -7.95, granite)
  for (const x of [-2.39, 61.84]) panel(f, x - 0.54, 24.23, x + 0.54, 25.32, -8, glass, 9.25)
  box(-1.27, 25.94, -43.47, 60.52, 30.27, -8.23, limestone)
  box(-1.27, 30.23, -43.47, 60.52, 30.29, -8.23, granite, 5)
  for (const x of [-1.41, 60.16]) box(x, 30.21, -43.61, x + 0.49, 31.98, -8.21, ochre)
  box(-1.36, 30.21, -43.62, 60.6, 31.91, -43.08, ochre)
  box(-1.32, 30.19, -8.72, 60.57, 31.93, -8.13, ochre)
  for (const [x, r, near, far, h] of [[23.62, 35.74, 10.96, 14.63, 33.45],
    [23.54, 35.56, 17.64, 24.2, 34.68], [22.9, 36.47, 25.8, 33.69, 35.53],
    [3.19, 5.39, 25.03, 32.79, 34.255], [53.05, 55.5, 25.51, 32.83, 34.23],
    [53.06, 55.76, 36.1, 40.72, 32.93], [3.36, 5.66, 36.47, 40.72, 32.89],
    [22.78, 34.59, 38.11, 40.58, 33.41]]) {
    box(x, 30.25, -far, r, h - 0.09, -near, granite)
    box(x - 0.08, h - 0.09, -far - 0.08, r + 0.08, h, -near + 0.08, 0x867d71, 5)
  }
  for (const [h, w, z, tint] of [[26.63, 0.14, -8.05, ochre], [30.23, 0.21, -7.91, cream],
    [30.62, 0.33, -7.65, ochre], [31.06, 0.28, -7.54, cream], [31.81, 0.16, -7.66, granite]]) {
    box(-1.53, h, -8.4, 60.8, h + w, z, tint)
  }
  for (let i = 0; i < 62; i++) box(i - 1.25, 30.4, -8.24, i - 0.87, 30.64, -7.72, limestone)
  for (const [i, x] of axes.entries()) {
    const u = x * 1.045 - 1.37
    windowLight(f, u, 27.97, 29.32, 1.28, -8.23, i !== 0 && i !== 14)
    panel(f, u - 0.72, 27.22, u + 0.72, 27.76, -8.2, ochre)
  }
}

function windowLight(f, x, y, h, width, z, lit = true) {
  const l = x - width / 2, r = x + width / 2
  panel(f, l - 0.12, y - 0.11, r + 0.12, h + 0.11, z + 0.023, bronze)
  panel(f, l, y, r, h, z + 0.045, glass, lit ? 9.25 : 9.375)
  panel(f, x - 0.037, y, x + 0.037, h, z + 0.075, bronze)
  const mid = (y + h) / 2
  panel(f, l, mid - 0.042, r, mid + 0.042, z + 0.091, bronze)
  f.box(l - 0.15, y - 0.17, z - 0.01, r + 0.15, y - 0.09, z + 0.21, ochre)
}

function wing(f, l, r, x, z) {
  const { box, face } = f
  panel(f, l, -1.4, r, 7.25, z, limestone)
  panel(f, l, 7.25, r, 19.36, z, red)
  panel(f, l, 19.36, r, 20.79, z, ochre)
  windowLight(f, x, 2.1, 4.76, 1.37, z)
  for (let i = 0; i < 11; i++) panel(f, l, 0.97 + i * 0.54, r, 0.993 + i * 0.54, z + 0.012, 0xc6b69f)
  for (let i = 0; i < 65; i++) {
    const y = 7.36 + i * 0.181
    panel(f, l + 1.65, y, r - 1.65, y + 0.029, z + 0.011, 0xab6144)
  }
  for (const u of [l, r - 1.65]) box(u, 7.22, z - 0.21, u + 1.65, 19.45, z + 0.21, limestone)
  for (const [y, h, w] of [[6.87, 7.26, 0.28], [15.89, 16.49, 0.16], [19.21, 19.65, 0.25], [20.37, 20.64, 0.52], [21.12, 21.36, 0.3]]) {
    box(l, y, z - 0.47, r, h, z + w, cream)
  }
  box(l, 20.71, z - 0.32, r, 21.17, z + 0.11, ochre)
  box(x - 1.72, 16.4, z - 0.03, x + 1.72, 19.31, z + 0.12, limestone)
  for (const s of [-1, 1]) windowLight(f, x + s * 0.743, 16.95, 18.97, 1.03, z + 0.12, x < 0)
  // Three-part lower light and transom below the arched fan.
  const spring = 13.39
  for (const sign of [-1, 1]) {
    const u = x + 1.635 * sign
    box(u - 0.206, 7.29, z - 0.08, u + 0.206, spring, z + 0.21, limestone)
  }
  panel(f, x - 1.43, 7.66, x + 1.43, spring, z + 0.04, glass, 9.25)
  const arc = (i, radius, d) => [x - radius * Math.cos(i * Math.PI / 20), spring + radius * Math.sin(i * Math.PI / 20), z + d]
  for (let i = 0; i < 20; i++) {
    face([[x, spring, z + 0.04], arc(i, 1.43, 0.04), arc(i + 1, 1.43, 0.04)], glass, 9.25)
    face([arc(i, 1.43, 0.04), arc(i + 1, 1.43, 0.04), arc(i + 1, 1.84, 0.21), arc(i, 1.84, 0.21)], limestone)
    face([arc(i, 0.77, 0.08), arc(i + 1, 0.77, 0.08), arc(i + 1, 0.85, 0.08), arc(i, 0.85, 0.08)], bronze)
  }
  for (const u of [-0.81, 0, 0.81]) panel(f, x + u - 0.055, 7.66, x + u + 0.055, u === 0 ? 14.8 : spring, z + 0.109, bronze)
  for (const y of [10.09, 12.49, 13.32]) panel(f, x - 1.43, y, x + 1.43, y + 0.091, z + 0.13, bronze)
  box(x - 1.43, 10.14, z, x + 1.43, 11.4, z + 0.22, ochre)
  face([[x - 1.36, 10.21, z + 0.24], [x + 1.36, 10.21, z + 0.24], [x, 11.22, z + 0.24]], cream)
}

function shaft({ face, box }, x) {
  const z = -0.42
  for (const [y, h, a] of [[7.22, 7.54, 0.91], [7.54, 7.72, 0.78], [18.75, 18.94, 0.82], [18.94, 19.11, 0.97]]) {
    box(x - a, y, z - a, x + a, h, z + a, cream)
  }
  const point = (r, t, h) => [x + r * Math.cos(t), h, z + r * Math.sin(t)]
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, b = a + Math.PI / 12
    const value = 0.88 - 0.17 * Math.cos(a) + (i % 2 ? 0.074 : 0)
    for (const [y, h, r, s] of [[7.72, 18.0, 0.72, 0.58], [18, 18.75, 0.58, 0.83]]) {
      face([point(r, a, y), point(r, b, y), point(s, b, h), point(s, a, h)], limestone, 0, value)
    }
    if (i % 2 === 0) face([point(0.625, a, 18.08), point(0.91, a - 0.17, 18.7), point(0.91, a + 0.17, 18.7)], cream)
  }
}

function gallery(f, x, i) {
  const z = -1.83
  // Three vertical sashes and five major tiers per reading-room window.
  panel(f, x - 1.59, 9.87, x + 1.59, 19.05, z - 0.02, bronze)
  panel(f, x - 1.52, 10.04, x + 1.52, 18.83, z, 0x879190, 9.25)
  for (const k of [-1, 1]) {
    const u = x + k * 0.51
    panel(f, u - 0.101, 10.04, u + 0.101, 18.83, z + 0.073, bronze)
  }
  for (let k = 1; k < 5; k++) {
    const y = 10.04 + 8.79 * k / 5
    panel(f, x - 1.52, y - 0.102, x + 1.52, y + 0.102, z + 0.1, bronze)
  }
  if (Math.abs(i - 7) > 1) {
    windowLight(f, x, 7.77, 8.86, 0.94, -1.88)
  } else {
    f.box(x - 1.03, 7.78, -1.91, x + 1.03, 9.51, -1.72, ochre)
    f.face([[x - 0.89, 8.67, -1.71], [x, 7.93, -1.71], [x + 0.89, 8.67, -1.71], [x, 9.39, -1.71]], limestone)
  }
}

function entrance(f) {
  const { box } = f, x = 29.83
  box(x - 1.45, 0.22, -0.03, x + 1.45, 4.97, 0.069, bronze)
  for (const s of [-1, 1]) {
    const u = x + 0.647 * s, post = x + 1.715 * s, lamp = x + 3.82 * s
    panel(f, u - 0.57, 0.62, u + 0.57, 2.68, 0.09, glass, 9.25)
    panel(f, u - 0.57, 2.89, u + 0.57, 3.45, 0.09, glass, 9.25)
    panel(f, u - 0.57, 3.7, u + 0.57, 4.74, 0.09, glass, 9.25)
    box(post - 0.24, 0.19, -0.07, post + 0.24, 5.53, 0.355, cream)
    box(post - 0.36, 4.94, -0.07, post + 0.36, 5.4, 0.57, ochre)
    box(lamp - 0.059, 2.56, -0.02, lamp + 0.059, 5.52, 0.65, bronze)
    box(lamp - 0.32, 3.69, 0.19, lamp + 0.32, 4.84, 0.78, bronze)
    box(lamp - 0.288, 3.84, 0.16, lamp + 0.288, 4.68, 0.81, 0xffefcc, 9)
    box(lamp - 0.41, 4.84, 0.1, lamp + 0.41, 5.01, 0.9, bronze)
  }
  box(x - 1.96, 4.95, -0.05, x + 1.96, 5.72, 0.33, ochre)
  box(x - 2.2, 5.72, -0.12, x + 2.2, 5.95, 0.78, cream)
  for (let i = 0; i < 3; i++) box(x - 3.73, -0.63, i * 0.54, x + 3.73, 0.31 - 0.15 * i, (i + 1) * 0.54, granite)
}

function portico(f, axes) {
  const { box } = f
  box(0, -1.4, -2.1, 59.56, 7.25, 0, limestone)
  box(0, -1.4, -8.22, 59.56, 25.37, -1.88, limestone)
  box(0, 19.08, -2.04, 59.56, 25.37, 0.02, limestone)
  box(0, 25.36, -1.22, 59.56, 26.15, 0.054, ochre)
  for (const u of [0, 56.69]) box(u, 7.15, -1.91, u + 2.87, 19.19, 0.19, limestone)
  for (const [i, x] of axes.entries()) {
    gallery(f, x, i)
    if (i) shaft(f, (axes[i - 1] + x) / 2)
    if (Math.abs(i - 7) > 1) windowLight(f, x, 2.1, 4.76, 1.35, 0)
    windowLight(f, x, 22.22, 24.35, 1.11, 0.02)
  }
  for (let i = 0; i < 11; i++) {
    const y = 0.97 + i * 0.54
    panel(f, 0, y, 59.56, y + 0.023, 0.012, 0xc6b69f)
    for (let j = 0; j < 34; j++) {
      const t = (j + (i % 2 ? 0.71 : 0.21)) * 1.75
      panel(f, t, y, t + 0.018, y + 0.54, 0.014, 0xc6b69f)
    }
  }
  for (const x of [1.42, 58.14]) {
    for (let i = 0; i < 18; i++) panel(f, x - 1.415, 7.4 + i * 0.65, x + 1.415, 7.42 + i * 0.65, 0.201, ochre)
    const point = (t, r) => [x + r * Math.sin(t), 20.38 + r * Math.cos(t), 0.138]
    for (let j = 0; j < 24; j++) {
      const a = j * Math.PI / 12, b = a + Math.PI / 12
      f.face([point(a, 0.32), point(a, 0.44), point(b, 0.44), point(b, 0.32)], bronze)
      if (j % 2 === 0) f.face([point(a, 0.03), point(a, 0.27), point(b, 0.27)], ochre)
    }
  }
  entrance(f)
  for (const [y, h, w, tint] of [[0.74, 0.94, 0.12, ochre], [6.8, 7.04, 0.23, ochre],
    [7.04, 7.28, 0.44, cream], [19.08, 19.38, 0.6, cream], [19.38, 19.78, 0.24, ochre],
    [19.78, 19.9, 0.38, cream], [20.86, 21.06, 0.34, ochre], [21.21, 21.59, 0.74, cream],
    [21.76, 21.9, 0.24, granite], [25.25, 25.54, 0.28, cream], [26, 26.16, 0.22, cream]]) {
    for (const [u, v] of y < 1 ? [[0, 27.75], [31.91, 59.56]] : [[-0.06, 59.62]]) {
      box(u, y, -0.225, v, h, w, tint)
    }
  }
  for (let i = 0; i < 91; i++) panel(f, 0.09 + i * 0.65, 21.05, 0.44 + i * 0.65, 21.21, 0.17, ochre)
  lettering(f, 'HOMER HERODOTUS SOPHOCLES PLATO ARISTOTLE DEMOSTHENES CICERO VERGIL', 29.78, 20.015, 0.09, 46.5, 0.643, bronze, 0.76, 0)
}

export function draw(batch, { ring: [a, b], fit: { axes } }) {
  const f = rowFrame(batch, a, b, -0.68)
  roof(f, axes)
  wing(f, -10.16, 0, -4.47, -0.47)
  wing(f, 59.56, 69.84, 64.22, -1.72)
  portico(f, axes)
}
