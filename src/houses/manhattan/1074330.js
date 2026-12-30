import { rowFrame } from '../../row-frame.js'

const wall = 0xd0c5ad, trim = 0xe4d7bc, pale = 0xeee9dc, shadow = 0x958772
const iron = 0x393536, glass = 0x393e4e, wood = 0x56332c, roof = 0x82786b

// Stations follow the slightly tapered sides of the mapped L. Heights above street grade.
function shell({ face }) {
  function block(points, color = wall) {
    const cap = points.map(([x, d, h]) => [x, h, -d])
    face(cap, roof)
    for (let i = 0; i < 4; i++) {
      const a = cap[i], b = cap[(i + 1) % 4]
      face([[a[0], -1.32, a[2]], [b[0], -1.32, b[2]], b, a], color, 0, [1, 0.86, 0.82, 0.9][i])
    }
  }
  const left = d => -0.4491 * d / 33.6263
  const right = d => 10.9468 - 0.5052 * d / 27.339
  block([[0, 0, 11.93], [6.85, 0, 11.93], [6.85, 7.45, 11.93], [left(7.45), 7.45, 11.93]])
  block([[6.85, 0, 4.56], [right(0), 0, 4.56], [right(0.84), 0.84, 4.56], [6.85, 0.84, 4.56]])
  block([[6.85, 0.84, 9.92], [right(0.84), 0.84, 9.92], [right(7.45), 7.45, 9.92], [6.85, 7.45, 9.92]])
  const hall = d => 12.09 - 0.038 * d
  block([[left(7.45), 7.45, hall(7.45)], [9, 7.45, hall(7.45)],
    [9, 27.339, hall(27.339)], [left(27.339), 27.339, hall(27.339)]], 0xb4a28d)
  block([[9, 7.45, 2.34], [right(7.45), 7.45, 2.34], [10.4416, 27.339, 2.34], [9, 27.339, 2.34]])
  const back = 33.6263 + 0.2807 * (10.4416 + 0.4491) / 15.9992
  block([[left(27.339), 27.339, 12.66], [10.4416, 27.339, 12.66],
    [10.4416, back, 12.66], [-0.4491, 33.6263, 12.66]], 0xb4a28d)
  block([[10.4416, 27.339, 6.3], [15.4939, 27.6196, 6.3],
    [15.5501, 33.907, 6.3], [10.4416, back, 6.3]], 0xb4a28d)
}

// Solid semicircle or moulding with an exposed soffit. A flattened rise forms the basement heads.
function arch({ face }, x, y, r, thickness, z, color, rise = r) {
  const point = (i, delta, d = z) => {
    const a = i * Math.PI / 18
    return [x + (r + delta) * Math.cos(a), y + (rise + delta) * Math.sin(a), d]
  }
  for (let i = 0; i < 18; i++) {
    const a = point(i, 0), b = point(i + 1, 0)
    if (!thickness) face([[x, y, z], a, b], color)
    else {
      face([a, point(i, thickness), point(i + 1, thickness), b], color)
      face([a, b, point(i + 1, 0, z - 0.085), point(i, 0, z - 0.085)], shadow)
    }
  }
}

function bay(f, x) {
  const { box } = f
  // Dark grilles over the low segmental and square openings.
  for (const [base, head, width] of [[0, 1.33, 0.52], [2.84, 4.88, 0.61]]) {
    box(x - width, base, 0, x + width, head, 0.05, base ? wood : iron)
    if (!base) {
      arch(f, x, head, width, 0, 0.05, iron, 0.18)
      arch(f, x, head, width, 0.075, 0.125, trim, 0.18)
    } else {
      box(x - width, 3.87, 0.05, x + width, 3.93, 0.083, pale)
      box(x - width - 0.06, base - 0.08, 0, x + width + 0.06, base, 0.16, trim)
    }
    for (let i = -4; i <= 4; i++) {
      const c = x + width * i / 4.2
      box(c - 0.017, base, 0.05, c + 0.017, head, 0.116, 0x252327)
    }
    for (const y of [base + 0.15, head - 0.11]) box(x - width, y, 0.08, x + width, y + 0.04, 0.128, iron)
  }
  box(x - 0.51, 6.86, 0, x + 0.51, 9.54, 0.055, glass, 9.375)
  arch(f, x, 9.54, 0.51, 0, 0.055, glass)
  for (const [r, w, depth, color] of [[0.51, 0.055, 0.11, pale], [0.565, 0.085, 0.15, shadow], [0.65, 0.06, 0.2, trim]]) {
    arch(f, x, 9.54, r, w, depth, color)
    for (const s of [-1, 1]) {
      const c = x + s * (r + w / 2)
      box(c - w / 2, 6.86, 0, c + w / 2, 9.54, depth, color)
    }
  }
  for (const y of [7.87, 8.44, 8.91]) box(x - 0.51, y, 0.055, x + 0.51, y + 0.052, 0.092, pale)
  box(x - 0.11, 10.04, 0.1, x + 0.11, 10.31, 0.25, trim)
}

function entrance(f) {
  const { box, face } = f, x = 8.8
  box(x - 0.9, 0.02, 0, x + 0.9, 2.44, 0.05, 0x271f1e)
  box(x - 0.76, 0.18, 0.05, x + 0.76, 2.36, 0.095, wood)
  box(x - 0.024, 0.18, 0.095, x + 0.024, 2.36, 0.123, iron)
  box(x + 0.31, 1.43, 0.095, x + 0.36, 2.12, 0.14, trim)
  box(x + 0.17, 1.88, 0.095, x + 0.5, 1.93, 0.14, trim)
  box(x - 1.02, -0.17, 0, x + 1.02, 0.17, 0.53, shadow)
  arch(f, x, 2.44, 0.9, 0, 0.05, iron)
  for (let i = 1; i < 6; i++) {
    const p = a => [x + 0.89 * Math.cos(a), 2.44 + 0.89 * Math.sin(a), 0.09]
    face([[x, 2.44, 0.09], p(i * Math.PI / 6 - 0.025), p(i * Math.PI / 6 + 0.025)], wood)
  }
  let r = 0.9
  for (const [w, z, color] of [[0.12, 0.15, shadow], [0.12, 0.235, trim], [0.1, 0.27, wall], [0.13, 0.33, trim], [0.06, 0.37, pale]]) {
    arch(f, x, 2.44, r, w, z, color)
    for (const s of [-1, 1]) {
      const c = x + s * (r + w / 2)
      box(c - w / 2, 0, 0, c + w / 2, 2.44, z, color)
      for (const h of [0.39, 2.29]) box(c - w / 2, h, z, c + w / 2, h + 0.115, z + 0.067, trim)
    }
    r += w
  }
  box(x - 0.135, 3.64, 0.25, x + 0.135, 4.02, 0.42, trim)
  // The paired light is on the wall behind the vestibule.
  const a = 8.68
  arch(f, a, 6.7, 1.06, 0, -0.79, shadow)
  for (const [b, w, z, color] of [[1.06, 0.15, -0.69, trim], [1.21, 0.08, -0.64, shadow], [1.29, 0.1, -0.56, trim]]) {
    arch(f, a, 6.7, b, w, z, color)
    for (const s of [-1, 1]) {
      const c = a + s * (b + w / 2)
      box(c - w / 2, 5.05, -0.84, c + w / 2, 6.7, z, color)
    }
  }
  box(a - 1.06, 5.05, -0.84, a + 1.06, 6.7, -0.79, trim)
  for (const c of [a - 0.5, a + 0.5]) {
    box(c - 0.452, 5.16, -0.79, c + 0.452, 6.62, -0.75, glass, 9.375)
    arch(f, c, 6.62, 0.452, 0, -0.75, glass)
    arch(f, c, 6.62, 0.452, 0.046, -0.696, pale)
    box(c - 0.46, 5.99, -0.75, c + 0.46, 6.05, -0.7, pale)
  }
  for (const s of [-1, 1]) {
    arch(f, a, 7.23, 0.205, 0, -0.74, glass, s * 0.205)
  }
  box(a - 1.35, 5.02, -0.84, a + 1.35, 5.16, -0.56, trim)
}

function pediment({ face, box }) {
  const apex = 3.425
  for (const z of [0.12, -1.68]) {
    face([[0, 11.93, z], [6.85, 11.93, z], [apex, 13.38, z]], wall)
  }
  for (const s of [-1, 1]) {
    const x = apex + s * apex
    face([[x, 11.93, 0.12], [apex, 13.38, 0.12], [apex, 13.38, -1.68], [x, 11.93, -1.68]], roof)
    for (const [h, w, z, color] of [[0, 0.09, 0.41, pale], [0.09, 0.11, 0.36, shadow], [0.2, 0.06, 0.31, trim]]) {
      const a = [x, 11.93 - h, z], b = [apex, 13.38 - h, z]
      face([a, b, [apex, b[1] - w, z], [x, a[1] - w, z]], color)
      face([a, b, [apex, b[1], 0.12], [x, a[1], 0.12]], trim)
    }
    for (let i = 1; i < 9; i++) {
      const c = apex + s * i * 0.307, y = 13.12 - i * 0.13
      box(c - 0.07, y - 0.15, 0.12, c + 0.07, y, 0.236, pale)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box } = f
  shell(f)
  for (let i = 1; i <= 25; i++) {
    const y = i * 0.42, r = y < 4.3 ? 10.94 : 6.85
    face([[0, y, 0.011], [r, y, 0.011], [r, y + 0.018, 0.011], [0, y + 0.018, 0.011]], 0xb8aa92)
  }
  for (const x of spec.fit.axes) bay(f, x)
  for (const x of [0.63, 2.51, 4.4, 6.31]) {
    box(x - 0.23, 6.03, 0, x + 0.23, 10.45, 0.126, trim)
    for (const y of [6.06, 6.69, 10.32]) {
      box(x - 0.29, y, 0, x + 0.29, y + 0.13, 0.226, wall)
      box(x - 0.33, y + 0.13, 0, x + 0.33, y + 0.18, 0.29, pale)
    }
  }
  for (const [h, depth] of [[2.31, 0.11], [5.87, 0.21], [6.01, 0.28], [6.76, 0.216], [10.49, 0.29]]) {
    box(0, h - 0.04, 0, 6.85, h, depth - 0.03, shadow)
    box(0, h, 0, 6.85, h + 0.085, depth, trim)
  }
  for (const [l, r, z, h, scale] of [[0, 6.85, 0, 11.93, 1], [6.85, 10.9, -0.84, 9.92, 0.78], [6.85, 10.94, 0, 4.56, 0.44]]) {
    box(l, h - 0.94 * scale, z, r, h, z + 0.11, pale)
    box(l, h - 0.67 * scale, z + 0.11, r, h - 0.16 * scale, z + 0.163, shadow)
    for (let x = l + 0.19; x < r - 0.05; x += 0.355 * scale) {
      box(x - 0.073 * scale, h - 0.55 * scale, z + 0.16, x + 0.073 * scale, h - 0.15 * scale, z + 0.31, trim)
    }
    box(l - 0.055, h - 0.17 * scale, z, r + 0.055, h, z + 0.4, pale)
  }
  entrance(f)
  pediment(f)
}
