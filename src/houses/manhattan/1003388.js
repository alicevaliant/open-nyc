import { rowFrame } from '../../row-frame.js'

const pale = 0xd8c1a7, limestone = 0xbba38c, joint = 0x776861, iron = 0x332f32
const ashlar = [0x948581, 0x9a8b85, 0xa18f85, 0x95847e]

function ionic({ box, face }, x) {
  box(x - 0.69, 1.62, -1.46, x + 0.69, 1.91, -0.08, limestone)
  // Radius varies smoothly along the shaft, and between raised arrises around it.
  const shaft = [[1.91, 0.66], [2.07, 0.66], [2.18, 0.55], [10.53, 0.45],
    [10.58, 0.54], [10.73, 0.54], [10.86, 0.66]]
  for (let i = 1; i < shaft.length; i++) {
    const count = i === 3 ? 72 : 24
    function pt(k, j) {
      const angle = 2 * Math.PI * k / count
      const [y, r] = shaft[j]
      const radius = r - (i === 3 && k % 3 === 1 ? 0.043 : 0)
      return [x + radius * Math.cos(angle), y, -0.77 + radius * Math.sin(angle)]
    }
    for (let k = 0; k < count; k++) {
      face([pt(k, i - 1), pt(k + 1, i - 1), pt(k + 1, i), pt(k, i)],
        i === 3 && k % 3 === 0 ? limestone : pale, 0, 0.87 + 0.15 * Math.sin(2 * Math.PI * k / count))
    }
  }
  box(x - 0.76, 10.85, -1.4, x + 0.76, 11.32, -0.135, limestone)
  box(x - 0.79, 11.23, -1.46, x + 0.79, 11.36, -0.07, pale)
  for (const s of [-1, 1]) {
    function curl(t, dr) {
      const r = 0.245 - 0.02 * t + dr
      return [x + s * (0.56 + r * Math.sin(t)), 10.98 + r * Math.cos(t), -0.04]
    }
    for (let i = 0; i < 30; i++) {
      const a = i / 3, b = (i + 1) / 3
      face([curl(a, 0), curl(a, 0.06), curl(b, 0.06), curl(b, 0)], joint)
    }
  }
}

function entrance({ box }, x) {
  box(x - 1.68, 1.62, -4.5, x + 1.68, 6.22, -4.32, 0x403131)
  for (const s of [-1, 1]) {
    const axis = x + s * 0.739
    box(axis - 0.725, 1.63, -4.32, axis + 0.725, 6.05, -4.27, 0xb83930)
    for (const y of [2.05, 3.36, 4.67]) {
      for (const xc of [axis - 0.304, axis + 0.304]) {
        box(xc - 0.24, y, -4.27, xc + 0.24, y + 1.08, -4.24, 0x762d29)
        box(xc - 0.19, y + 0.065, -4.24, xc + 0.19, y + 1.015, -4.2, 0xa9362d)
      }
    }
    const pull = x + s * 0.114
    box(pull - 0.04, 2.64, -4.27, pull + 0.04, 3.05, -4.14, 0xe0b56f)
  }
}

export function draw(m, spec) {
  const [a, b, c, d] = spec.ring
  const f = rowFrame(m, a, b, -0.68)
  const { box, face, length: w } = f, mid = w / 2
  const eave = 14.48, ridge = 17.78
  const rear = (p, h) => [
    ((p[0] - a[0]) * 11 + (p[1] - a[1]) * 49) * w / 2522, h,
    ((p[1] - a[1]) * 11 - (p[0] - a[0]) * 49) * w / 2522,
  ]
  const backPeak = rear([(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], 17.61)
  face([rear(d, -0.48), rear(c, -0.48), rear(c, 14.26), rear(d, 14.26)], ashlar[0])
  face([rear(d, 14.26), rear(c, 14.26), backPeak], ashlar[0])
  for (const [x, end, shade] of [[0, d, 0.82], [w, c, 1]]) {
    face([[x, -0.48, 0], rear(end, -0.48), rear(end, 14.26), [x, eave, 0]], ashlar[1], 0, shade)
    face([[x, eave, 0], [mid, ridge, 0], backPeak, rear(end, 14.26)], 0x655f5c, 0, shade)
  }
  face([[0, eave, 0], [w, eave, 0], [mid, ridge, 0]], ashlar[2])
  for (let i = 0; i < 4; i++) {
    const y = 14.53 + i * 0.49, span = (17.1 - y) / 0.29
    face([[mid - span, y, 0.025], [mid + span, y, 0.025],
      [mid + span, y + 0.027, 0.025], [mid - span, y + 0.027, 0.025]], joint)
  }
  // Deep porch in antis. Keep the back wall and returns inside the map footprint.
  function wall(l, r, y, h, z, dark) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], joint)
    for (let j = 0; y + 0.5 * j < h; j++) {
      const bottom = y + 0.5 * j, top = Math.min(h, bottom + 0.484)
      for (let i = 0, x = l; x < r - 0.03; i++) {
        const right = Math.min(r, x + (i || j % 2 ? 1.72 : 0.86))
        face([[x, bottom, z + 0.02], [right - 0.02, bottom, z + 0.02],
          [right - 0.02, top, z + 0.02], [x, top, z + 0.02]], ashlar[(i + 3 * j) % 4], 0, dark)
        x = right
      }
    }
  }
  const l = mid - 5.42, r = mid + 5.42
  wall(0, l, -0.48, 11.32, 0, 1)
  wall(r, w, -0.48, 11.32, 0, 1)
  wall(l, r, 1.62, 11.32, -4.55, 0.7)
  for (const x of [l, r])
    face([[x, -0.48, 0], [x, -0.48, -4.55], [x, 11.32, -4.55], [x, 11.32, 0]], joint)
  box(l, -0.48, -4.55, r, 1.62, 0, joint)
  entrance(f, mid)
  for (const x of [mid - 2.21, mid + 2.21]) ionic(f, x)
  // The sloping central ground returns indicate a stair; individual risers are inferred.
  for (let i = 0; i < 10; i++) {
    const z = i * 0.312, h = 1.62 - i * 0.162
    box(mid - 3.86, -0.46, z, mid + 3.86, h, z + 0.312, ashlar[0])
    box(mid - 3.87, h - 0.045, z, mid + 3.87, h + 0.008, z + 0.34, limestone)
  }
  for (const [left, right] of [[l, mid - 1.5], [mid + 1.5, r]]) {
    for (const y of [1.88, 2.88]) box(left, y, 0.02, right, y + 0.048, 0.1, iron)
    for (let x = left; x < right; x += 0.165) {
      box(x, 1.62, -0.02, x + 0.027, 3.02, 0.065, iron)
      face([[x - 0.022, 3, 0.07], [x + 0.013, 3.2, 0.07], [x + 0.05, 3, 0.07]], iron)
    }
  }
  box(0, 11.32, -4.56, w, eave, 0, limestone)
  for (const [y, h, z, color] of [[11.73, 11.83, 0.095, pale], [12.04, 12.13, 0.145, pale],
    [12.86, 13.18, 0.18, joint], [13.18, 13.48, 0.37, pale], [13.48, 13.57, 0.45, limestone]])
    box(0, y, 0, w, h, z, color)
  wall(0, w, 13.58, 14.48, 0.02, 1)
  for (let i = 0; i < 94; i++) {
    const x = (i + 0.5) * w / 94, y = 16.68 - Math.abs(x - mid) * 0.29
    box(x - 0.065, 12.91, 0.17, x + 0.065, 13.18, 0.28, limestone)
    box(x - 0.065, y, 0, x + 0.065, y + 0.31, 0.23, limestone)
  }
  for (const side of [-1, 1]) {
    const pt = (t, y, z) => [mid + side * t, 18.1 - t * 0.29 + y, z]
    for (const [base, top, z, color] of [[-1.16, -0.88, 0.29, joint], [-0.88, -0.58, 0.36, limestone],
      [-0.58, -0.43, 0.43, pale], [-0.43, -0.13, 0.39, limestone], [-0.13, 0, 0.47, pale]]) {
      const strip = (h, depth) => [pt(0, h, depth), pt(mid, h, depth)]
      face([...strip(base, z), ...strip(top, z).reverse()], color)
      face([...strip(base, z), ...strip(base, -0.03).reverse()], joint)
      face([...strip(top, z), ...strip(top, -0.03).reverse()], color)
      face([pt(mid, base, z), pt(mid, top, z), pt(mid, top, -0.03), pt(mid, base, -0.03)], color)
    }
  }
}
