import earcut from 'earcut'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0xb18b69, buff = 0xd9d5bf, limestone = 0xe8e2cc, metal = 0x555753
const bronze = 0x343434, shadow = 0x2b3030, slate = 0x898984

// x follows Parsons northward; the footprint's first edge is the canopy, not the roof.
function mass(f, corners, height, omit = -1) {
  const cap = earcut(corners.flat())
  for (let i = 0; i < cap.length; i += 3) {
    f.face(cap.slice(i, i + 3).map(j => [corners[j][0], height, corners[j][1]]), slate, 5)
  }
  corners.forEach(([x, z], i) => {
    if (i === omit) return
    const [r, d] = corners[(i + 1) % corners.length]
    f.face([[x, -0.6, z], [r, -0.6, d], [r, height, d], [x, height, z]], brick, 0, 0.88)
  })
}

function marquee(f) {
  const {box, face} = f
  // Recessed door bank; the parked car hides its lower half.
  box(0, -0.55, -0.82, 6.24, 3.94, -0.69, 0x957e66)
  box(1.86, 0, -0.7, 4.85, 3.16, -0.6, bronze)
  for (let i = 0; i < 3; i++) {
    const l = 1.93 + i * 0.96
    for (const [y, h] of [[0.31, 2.46], [2.57, 3.08]]) {
      box(l, y, -0.61, l + 0.86, h, -0.57, 0x3d5156, 9.375)
    }
    box(l + 0.05, 1.02, -0.57, l + 0.81, 1.08, -0.49, metal)
  }
  box(0.22, -0.48, 0.88, 0.7, 3.86, 1.37, buff)
  box(-2.26, 3.81, -5.43, 0.1, 4.66, 0.03, bronze)
  box(-2.26, 3.77, -5.43, 0.08, 3.82, 0.04, buff)
  box(0, 3.79, -0.72, 6.3, 4.66, 2.09, 0x293033)
  box(0, 3.76, -0.72, 6.3, 3.8, 2.01, buff)
  for (const x of [1.13, 3.14, 5.14]) for (const z of [-0.15, 0.76, 1.6]) {
    box(x - 0.17, 3.75, z - 0.16, x + 0.17, 3.765, z + 0.16, metal)
    box(x - 0.13, 3.74, z - 0.12, x + 0.13, 3.755, z + 0.12, 0xc7c5ad)
  }
  for (const y of [3.78, 4.63]) box(-0.027, y, 2.065, 6.33, y + 0.046, 2.126, limestone)
  for (const x of [0, 6.27]) box(x, 3.79, 2.074, x + 0.04, 4.64, 2.123, limestone)
  for (const x of [0.31, 5.99]) for (let i = 0; i < 16; i++) {
    const p = (r, j) => [x + r * Math.sin(j * Math.PI / 8), 4.22 + r * Math.cos(j * Math.PI / 8), 2.118]
    face([p(0.19, i), p(0.19, i + 1), p(0.133, i + 1), p(0.133, i)], limestone)
  }
  lettering(f, 'ROBERT F. KENNEDY', 3.15, 4.255, 2.12, 5.13, 0.305, limestone, 0.94, 0)
  lettering(f, 'COMMUNITY HIGH SCHOOL', 3.15, 3.9, 2.12, 4.78, 0.216, limestone, 0.94, 0)
}

function lights({box, face}) {
  // The two horizontal strips sit behind the brick face. Only the photographed run is developed.
  for (const [l, y, h, n] of [[7.92, 0.73, 1.44, 4], [7.92, 4.76, 5.41, 2]]) {
    const w = 6.05 / n
    box(l, y, -0.2, l + 6.05, h, -0.145, shadow)
    for (let i = 0;i < n;i++) {
      const a = l + i * w
      box(a + 0.06, y + 0.065, -0.15, a + w - 0.06, h - 0.07, -0.11, 0x8299a0, 9.375)
      box(a, y, -0.14, a + 0.055, h, 0.03, metal)
    }
    box(l - 0.06, y - 0.095, -0.14, l + 6.1, y, 0.11, 0xa7a798)
  }
  // Fine diagonal screen on the basement sash.
  for (let i = 0; i < 45; i++) for (const sign of [-1, 1]) {
    const a = 8.29 + i * 0.12, b = a + 0.31 * sign, c = a - 0.31 * sign
    face([[b, 0.75, 0.015], [b + 0.01, 0.75, 0.015], [c + 0.01, 1.42, 0.015], [c, 1.42, 0.015]], metal)
  }
  for (const x of [8.22, 11.32]) {
    box(x, 2.65, 0.01, x + 0.99, 3.01, 0.05, metal)
    for (let i = 0;i < 5;i++) box(x + 0.04, 2.68 + i * 0.061, 0.048, x + 0.95, 2.715 + i * 0.061, 0.079, slate)
  }
  for (const x of [8.98, 11.92]) {
    box(x - 0.35, 4.88, -0.13, x + 0.35, 5.4, 0.34, 0xb9b8aa)
    box(x - 0.28, 4.96, 0.32, x + 0.28, 5.33, 0.356, shadow)
    for (let i = 0;i < 7;i++) box(x - 0.27, 4.97 + 0.049 * i, 0.35, x + 0.27, 4.984 + 0.049 * i, 0.37, metal)
  }
  box(7.11, 3.69, 0, 7.14, 5.12, 0.064, metal)
  box(6.96, 5.11, 0, 7.3, 5.32, 0.21, metal)
  box(7, 5.13, 0.2, 7.26, 5.25, 0.22, buff)
}

export function draw(batch, spec) {
  const a = spec.ring[14], f = rowFrame(batch, a, spec.ring[3], -0.68)
  const {box, face, length:w}=f
  const p = spec.ring.map(([x, z]) => [(a[1] - z) * TILE / 4096, (x - a[0]) * TILE / 4096])
  const split = [8, -48], retreat = [8, -76.8], wing = [8, p[9][1]]
  mass(f, [[0, 0], ...p.slice(3, 6), [25.43, -48], split, wing, p[10], p[11]], 10.44, 0)
  mass(f, [split, [25.43, -48], p[6], p[7], retreat], 7.31)
  mass(f, [wing, retreat, p[8], p[9]], 4.9)
  box(16.7, 10.42, -47.85, 23.6, 13.32, -43.9, brick)
  box(16.65, 13.29, -47.9, 23.65, 13.36, -43.85, slate, 5)

  // Door opening below and the two register bands are cut out of the street plane.
  for (const [l, r, y, h, c] of [[0, 6.15, 3.79, 5.41, brick], [6.15, w, -0.6, 0.73, brick],
    [6.15, 7.92, 0.73, 1.44, buff], [13.97, w, 0.73, 1.44, buff], [6.15, w, 1.44, 3.03, buff],
    [6.15, w, 3.03, 4.76, brick], [6.15, 7.92, 4.76, 5.41, brick], [13.97, w, 4.76, 5.41, brick],
    [0, w, 5.41, 10.44, brick]]) box(l, y, -0.24, r, h, 0, c)
  box(6.08, -0.5, -0.73, 6.22, 3.8, -0.01, buff)
  for (const [l, r] of [[0, 5.98], [6.4, w]]) {
    box(l, 5.43, 0, r, 10.39, 0.108, 0xb28d6b)
    box(l, 5.38, -0.02, r, 5.43, 0.117, 0x815f49)
    box(l, 8.79, 0.107, r, 8.82, 0.122, 0x775743)
    box(l, 10.35, 0, r, 10.46, 0.14, limestone)
    for (let i = 1;i < 45;i++) {
      const y = 5.43 + i * 0.11
      face([[l, y, 0.115], [r, y, 0.115], [r, y + 0.009, 0.115], [l, y + 0.009, 0.115]], 0x97745c)
    }
  }
  for (const x of [4.16, 7.85, 10.93]) box(x, 5.44, 0.105, x + 0.023, 10.35, 0.12, 0x906849)
  for (let i = 0;i < 7;i++) {
    const x = 0.8 + i * 2.14
    box(x, 10.4, -0.38, x + 0.042, 10.96, -0.34, metal)
  }
  box(0.8, 10.89, -0.38, 13.68, 10.93, -0.34, metal)
  for (let i = 0;i < 79;i++) {
    const x = 0.81 + 0.157 * i
    for (const s of [0, 0.45]) {
      const t = x + s, u = x + 0.45 - s
      face([[t, 10.44, -0.355], [t + 0.013, 10.44, -0.355], [u + 0.013, 10.91, -0.355], [u, 10.91, -0.355]], metal)
    }
  }
  marquee(f)
  lights(f)
}
