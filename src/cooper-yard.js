import { Batch } from './tiles.js'

// OSM gate 71708569391, on Cooper opposite 56-05. The photo looks out
// from the yard: infer the street side, with both leaves inside the lot.
// No sign on the warehouse. See NOTICE for source and placement uncertainty.
export function cooperYard() {
  const m = new Batch()
  const c = Math.cos(-0.3087), s = Math.sin(-0.3087)
  // Along the fence, then into the lot. Leave a clear strip at the curb.
  const east = (u, v) => 8643.37 + u * c - v * s
  const south = (u, v) => 2331.84 + u * s + v * c
  function panel(a, b, lo, hi, color, kind = 0) {
    const point = ([u, v], h) => m.vertex(east(u, v), h - 0.68, south(u, v), color, 1, kind)
    m.quad(point(a, lo), point(b, lo), point(b, hi), point(a, hi))
  }
  const green = 0x137763, pale = 0xb7dfc6
  for (const side of [-1, 1]) {
    const hinge = side * 1.44
    const end = side < 0 ? -5.8 : 9.3
    panel([hinge, 0], [end, 0], -0.07, 2.27, 0x175641)
    for (let j = 1; j < 23; j++) {
      panel([hinge, -0.015], [end, -0.015], j / 10, j / 10 + 0.026, 0x26735b)
    }
    for (let u = hinge; Math.abs(u) < Math.abs(end); u += side * 2.15) {
      panel([u - 0.065, -0.04], [u + 0.065, -0.04], 0, u === hinge ? 2.95 : 2.32, green)
    }
    // Pink corrugations between pale stiles. The partly open leaves are
    // deliberately unequal so the view through the two gates stays open.
    const angle = side < 0 ? 0.93 : 1.12
    const leaf = (t, d) => [hinge - side * (t * Math.cos(angle) + d * Math.sin(angle)),
      0.04 + t * Math.sin(angle) - d * Math.cos(angle)]
    const strip = (a, b, lo, hi, d, color) => panel(leaf(a, d), leaf(b, d), lo, hi, color)
    strip(0, 1.39, 0.06, 2.31, 0, 0xdd5b88)
    for (let i = 1; i < 15; i++) strip(i * 0.09, i * 0.09 + 0.032, 0.1, 2.28, 0.012, 0xfc87a9)
    for (const a of [0, 1.32]) strip(a, a + 0.07, 0.06, 2.31, 0.03, pale)
    for (const [lo, hi] of [[0.06, 0.13], [0.94, 1.34], [2.24, 2.31]]) {
      strip(0, 1.39, lo, hi, 0.035, pale)
    }
  }
  panel([-1.51, -0.05], [1.51, -0.05], 2.84, 2.96, green)
  for (const [u, v, height] of [[-3.2, 2.4, 8], [2.6, 2, 7], [7, 3, 9], [1, 9, 8], [6, 12, 7]]) {
    m.tree(east(u, v), -0.68, south(u, v), height)
  }
  for (let i = -8; i <= 8; i++) {
    const x = i * 0.43, h = 3.32 + 0.008 * i * i
    panel([x - 0.22, 2.6], [x + 0.22, 2.6], h, h + 0.029, 0x24322b)
    panel([x - 0.045, 2.6], [x + 0.045, 2.6], h - 0.12, h, 0xffdc90, 9)
  }
  m.walkIndex = new Uint32Array(0)
  return m.pack()
}
