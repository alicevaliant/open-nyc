import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const pale = 0xe8e2d4, enamel = 0xf5f1e5, stone = 0xc9c1ae, shadow = 0x928674
const sash = 0x28272a, metal = 0x68605b, pane = 0x42505b

function envelope({ face, box, length: w }, ring, fit) {
  const [a, b, , d] = ring, scale = (TILE / 4096) ** 2 / w
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const drift = (d[0] - a[0]) * u + (d[1] - a[1]) * v
  const length = (d[0] - a[0]) * v - (d[1] - a[1]) * u
  const { base, slopes, low, crossfall, backStep, tail, raised } = fit
  const foot = ([x, , z]) => [x, -0.51, z]
  const wall = 0x895e50
  function row(t, back) {
    return [0, w].map((side) => {
      const x = side + t * drift / length
      const h = base + slopes[t <= low ? 0 : 1] * (t - low) + crossfall * x
      return [x, back ? tail : h, -t]
    })
  }
  let prev = row(0)
  for (const next of [row(low), row(backStep), row(backStep, true), row(length, true)]) {
    const drop = prev[0][2] === next[0][2]
    face([prev[0], prev[1], next[1], next[0]], drop ? wall : 0x80766a, drop ? 0 : 5)
    if (!drop) for (const i of [0, 1]) face([foot(prev[i]), foot(next[i]), next[i], prev[i]], wall)
    prev = next
  }
  face([foot(prev[0]), foot(prev[1]), prev[1], prev[0]], wall)
  box(0.98, 21.72, -3.58, 7.11, raised - 0.095, -0.56, 0x958e84)
  box(0.92, raised - 0.095, -3.65, 7.17, raised, -0.5, 0x716f67, 5)
}

function column({ face, box }, x, y, spring) {
  const p = (i, r, h) => [x + r * Math.cos(i * Math.PI / 8), h, 0.063 + r * Math.sin(i * Math.PI / 8)]
  const profile = [[0.164, y], [0.164, y + 0.115], [0.126, y + 0.16], [0.118, spring - 0.256], [0.175, spring - 0.191], [0.203, spring]]
  for (let i = 0; i < 8; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([p(i, ...a), p(i + 1, ...a), p(i + 1, ...b), p(i, ...b)], j === 5 ? shadow : pale, 0, 0.94 + i / 80)
    }
  }
  for (const dx of [-0.129, 0, 0.129]) {
    const z = dx === 0 ? 0.289 : 0.242
    face([[x + dx, spring - 0.208, z], [x + dx - 0.063, spring - 0.041, z],
      [x + dx, spring + 0.003, z + 0.028], [x + dx + 0.063, spring - 0.041, z]], enamel)
  }
  box(x - 0.219, spring, 0.01, x + 0.219, spring + 0.064, 0.285, pale)
}

// Twelve segmental arches; only eight are glazed. Follow the return from
// the inset fanlight out to the raised edge and back into the spandrel.
function arch({ face, box }, x, y, spring, blind, curtain) {
  const r = 0.713, z = -0.236
  const point = (i, rx, ry, d) => {
    const a = Math.PI * i / 16
    return [x + rx * Math.cos(a), spring + ry * Math.sin(a), d]
  }
  const glass = blind ? 0xd9d2c2 : curtain ? 0x756e69 : pane, kind = blind ? 0 : 9.375
  face([[x - r, y, z], [x + r, y, z], [x + r, spring, z], [x - r, spring, z]], glass, kind)
  const profile = [
    [r, 0.4, z], [r, 0.4, -0.151], [0.763, 0.471, -0.139], [0.807, 0.51, 0.039],
    [0.838, 0.556, 0.096], [0.919, 0.68, 0.092], [0.966, 0.728, 0.181],
    [1.04, 0.794, 0.196], [1.04, 0.794, 0.047],
  ]
  const colors = [blind ? shadow : sash, stone, shadow, pale, stone, pale, enamel, shadow]
  for (let i = 0; i < 16; i++) {
    face([[x, spring, z], point(i, ...profile[0]), point(i + 1, ...profile[0])], glass, kind)
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([point(i, ...a), point(i + 1, ...a), point(i + 1, ...b), point(i, ...b)], colors[j - 1])
    }
    const a = point(i, ...profile.at(-1)), b = point(i + 1, ...profile.at(-1))
    face([a, b, [b[0], spring + 0.94, 0.047], [a[0], spring + 0.94, 0.047]], stone)
  }
  for (const i of [0, 16]) {
    for (let j = 1; j < profile.length; j++) {
      const a = point(i, ...profile[j - 1]), b = point(i, ...profile[j])
      face([a, b, [b[0], y, b[2]], [a[0], y, a[2]]], colors[j - 1])
    }
  }
  // The taller spandrels leave room for a second raised eyebrow above each roll.
  const rise = y > 10 ? 1.145 : 0.97
  for (let i = 0; i < 16; i++) {
    const p = (j, dy) => {
      const t = (j - 8) / 8
      return [x + t * 1.04, spring + rise - 0.112 - 0.409 * t * t + dy, 0.205]
    }
    face([p(i, 0), p(i + 1, 0), p(i + 1, 0.055), p(i, 0.055)], enamel)
  }
  const h = spring + rise
  box(x - 1.04, h - 0.076, 0, x + 1.04, h, 0.159, pale)
  box(x - 0.137, spring + 0.633, 0.03, x + 0.137, h, 0.251, pale)
  box(x - 0.168, h - 0.081, 0.22, x + 0.168, h + 0.021, 0.304, enamel)
  face([[x, h - 0.346, 0.255], [x - 0.094, h - 0.129, 0.255], [x + 0.094, h - 0.129, 0.255]], stone)
  if (blind) return
  for (const a of [x - r, x - 0.047, x + r - 0.063]) box(a, y, z, a + 0.076, spring, -0.126, sash)
  for (const t of [y + (spring - y) * (y > 16 ? 0.18 : 0.405), spring - 0.04]) box(x - r, t - 0.034, z, x + r, t + 0.037, -0.122, sash)
  if (curtain) {
    for (const a of [x - 0.631, x + 0.039]) {
      const h = y + (spring - y) * 0.41
      face([[a, y, -0.225], [a + 0.574, y, -0.225], [a + 0.574, h, -0.225], [a, h, -0.225]], 0xb2a598)
    }
  }
}

function crown({ face, box, length: w }, c) {
  box(0, 20.79, -0.39, w, 22.85, 0.092, stone)
  box(0, 20.87, 0.083, w, 21.015, 0.231, pale)
  box(0, 21.439, 0.078, w, 21.556, 0.246, pale)
  for (const x of [0.287, c - 1.054, c + 1.054, w - 0.287]) {
    box(x - 0.205, 20.91, 0, x + 0.205, 22.32, 0.364, pale)
    box(x - 0.235, 21.586, 0.32, x + 0.235, 22.21, 0.528, stone)
    for (const dx of [-0.146, 0, 0.146]) {
      const a = x + dx
      face([[a - 0.039, 21.107, 0.376], [a + 0.039, 21.107, 0.376],
        [a + 0.039, 21.97, 0.559], [a - 0.039, 21.97, 0.559]], enamel)
    }
    box(x - 0.274, 21.97, 0.274, x + 0.274, 22.213, 0.65, pale)
  }
  const seal = (i, r) => [c + r * Math.cos(i * Math.PI / 10), 21.237 + r * Math.sin(i * Math.PI / 10), 0.184]
  for (let i = 0; i < 20; i++) face([seal(i, 0.153), seal(i + 1, 0.153), seal(i + 1, 0.231), seal(i, 0.231)], pale)
  for (const [l, r] of [[0, c - 1.48], [c + 1.48, w]]) {
    box(l, 22.381, -0.373, r, 22.767, 0.445, pale)
    box(l, 22.751, -0.385, r, 23.05, 0.61, enamel)
    for (let i = 0; i < 3; i++) {
      const x = l + (i + 0.47) * (r - l) / 3
      box(x - 0.097, 21.95, 0, x + 0.097, 22.42, 0.452, stone)
    }
  }
  const point = (i, y, z) => {
    const t = (i - 8) / 8
    return [c + t * 1.48, y + (1 - t * t) * 0.476, z]
  }
  for (let i = 0; i < 16; i++) {
    for (const [y, z, h, t, color] of [[22.381, 0.085, 22.381, 0.491, shadow],
      [22.381, 0.491, 22.75, 0.491, pale], [22.75, 0.491, 22.81, 0.636, stone],
      [22.81, 0.636, 23.05, 0.636, enamel], [23.05, 0.636, 23.05, -0.38, stone]]) {
      face([point(i, y, z), point(i + 1, y, z), point(i + 1, h, t), point(i, h, t)], color)
    }
    const a = point(i, 23.05, -0.38), b = point(i + 1, 23.05, -0.38)
    face([a, b, [b[0], 22.73, -0.38], [a[0], 22.73, -0.38]], stone)
  }
  for (const dx of [-0.547, 0, 0.547]) box(c + dx - 0.101, 22.261, 0, c + dx + 0.101, 22.883, 0.452, pale)
}

function base({ face, box, length: w }, c) {
  box(0, -0.5, -0.418, w, 5.58, -0.302, metal)
  for (const [l, r] of [[0, 0.49], [c - 1.17, c - 0.85], [c + 0.85, c + 1.17], [w - 0.49, w]]) {
    box(l, -0.52, -0.325, r, 3.42, 0.056, 0x88837c)
    box(l, -0.51, 0, r, 0.61, 0.116, metal)
  }
  for (const [l, r, y] of [[0.49, c - 1.17, 0.53], [c - 0.85, c + 0.85, 0], [c + 1.17, w - 0.49, 0.53]]) {
    if (y) box(l, -0.51, -0.32, r, y, -0.012, metal)
    const z = y ? -0.114 : -0.292
    face([[l, y, z], [r, y, z], [r, 3.42, z], [l, 3.42, z]], 0x243038, 9.375)
    for (const x of [l, (l + r) / 2 - 0.038, r - 0.077]) box(x, y, z, x + 0.077, 3.42, z + 0.092, sash)
    box(l, 2.55, z, r, 2.64, z + 0.095, sash)
  }
  // Preserve the extents of the two fascia panels without tenant lettering.
  box(0, 3.263, -0.31, w, 5.032, 0.346, 0xcacaca)
  box(0.052, 3.354, 0.34, w - 0.052, 4.986, 0.367, 0xe1e2dc)
  box(0, 5.024, -0.32, w, 5.604, 0.155, metal)
  for (let i = 0; i < 20; i++) box(0.11 + i * 0.381, 5.129, 0.15, 0.286 + i * 0.381, 5.286, 0.271, stone)
  for (const y of [3.271, 4.98]) box(0, y, 0.33, w, y + 0.051, 0.389, stone)
  box(0.759, 5.759, 0.28, w - 0.759, 7.109, 0.396, 0x9f9b94)
  for (let i = 0; i < 3; i++) {
    const x = 0.838 + i * 2.035
    box(x, 5.863, 0.39, x + 1.98, 7.016, 0.411, i === 1 ? 0x363337 : 0x6b3840)
  }
  for (const x of [1.43, 3.87, 6.32]) box(x - 0.059, 5.55, 0, x + 0.059, 5.812, 0.356, sash)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68), { box, length: w } = f, c = w / 2
  envelope(f, ring, fit)
  base(f, c)
  box(0, 5.36, -0.44, w, 21.58, -0.321, shadow)
  for (const [y, spring, top] of [[5.61, 7.99, 9.73], [9.73, 11.79, 13.91], [13.91, 15.45, 17.63], [17.63, 18.83, 21.01]]) {
    for (let i = -1; i <= 1; i++) arch(f, c + i * 2.08, y, spring, i === 1, i === -1 && y < 12)
    for (const i of [-1.5, -0.5, 0.5, 1.5]) column(f, c + i * 2.08, y, spring)
    for (const x of [0, c + 3.119]) {
      box(x, y, -0.386, x + c - 3.119, top, 0.102, pale)
      box(x, spring + 0.299, 0, x + c - 3.119, spring + 0.356, 0.168, stone)
    }
    box(0, spring + 0.94, -0.392, w, top, 0.038, pale)
    for (const [dy, height, projection, color] of [[-0.516, 0.069, 0.207, shadow], [-0.447, 0.152, 0.254, stone],
      [-0.295, 0.076, 0.337, enamel], [-0.219, 0.121, 0.278, stone], [-0.098, 0.098, 0.349, pale]]) {
      box(0, top + dy, 0, w, top + dy + height, projection, color)
    }
  }
  crown(f, c)
}
