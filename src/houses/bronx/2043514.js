import { lancetHalf } from '../../kit/lancet.js'
import { roundel } from '../../kit/roundels.js'
import { traceryBar } from '../../kit/rake.js'
import { rowFrame } from '../../row-frame.js'

// Our Lady of Solace: the principal door faces Morris Park Avenue,
// perpendicular to the address street. The near end gable faces west.
const brick = 0xb39173, buff = 0xc29e79, shade = 0x846347, cap = 0xe6dfce
const tile = 0x803e35, ridge = 0x928c83, dark = 0x292c30, gold = 0xb19a69

// Offset work on both the tower faces and the oblique sides of the low corner bay.
function elevation({ face }, x, z, dx, dz) {
  const p = (a, h, d) => [x + dx * a - dz * d, h, z + dz * a + dx * d]
  function strip(l, r, y, h, d, color, kind = 0, light = 1) {
    face([p(l, y, d), p(r, y, d), p(r, h, d), p(l, h, d)], color, kind, light)
  }
  function pier(center, width, y, h, d, color) {
    const a = center - width / 2, b = center + width / 2
    strip(a, b, y, h, d, color)
    for (const c of [a, b]) face([p(c, y, 0), p(c, y, d), p(c, h, d), p(c, h, 0)], color, 0, 0.81)
    face([p(a, h, 0), p(b, h, 0), p(b, h, d), p(a, h, d)], color, 0, 1.06)
  }
  function head(center, y, w, h, border, d, color, inside) {
    function at(j, t) {
      const angle = j * Math.PI / 16
      return p(center + (w + t) * Math.cos(angle), y + (h + t) * (1 - Math.abs(Math.cos(angle))) ** 0.6, d)
    }
    for (let j = 0; j < 16; j++) {
      if (inside) face([p(center, y, d), at(j, 0), at(j + 1, 0)], inside)
      face([at(j, 0), at(j + 1, 0), at(j + 1, border), at(j, border)], color)
    }
  }
  function lancet(a, y, h, w) {
    const spring = h - w * 0.86
    strip(a - w, a + w, y, spring, 0.025, 0x465363, 9.375)
    head(a, spring, w, h - spring, 0.12, 0.066, cap, dark)
    pier(a, 2 * w + 0.36, y - 0.145, y, 0.19, cap)
    for (const s of [-1, 1]) {
      pier(a + s * (w + 0.05), 0.1, y, spring, 0.11, cap)
      head(a + s * w * 0.5, spring - 0.14, w * 0.45, w * 0.46, 0.046, 0.133, gold)
    }
    for (let j = y + 0.86; j < spring - 0.11; j += 0.86)
      strip(a - w, a + w, j, j + 0.038, 0.05, gold)
    pier(a, 0.077, spring - 0.45, spring + 0.16, 0.12, gold)
    head(a, spring + 0.16, w * 0.18, w * 0.36, 0.045, 0.135, gold)
  }
  // Work in each wall's own coordinates, including the angled bay.
  const plane = { face: (points, ...style) => face(points.map(q => p(...q)), ...style) }
  function recessedLight(left, right, base, top, color, center, y, h, w, type, light = 1) {
    const arch = { face: (q, ink, kind) => plane.face(q, ink, kind, ink === color ? light : 1) }
    const belfry = type === 'belfry'
    const spring = h - 0.86 * w, back = belfry ? -0.42 : -0.17
    const l = center - w, r = center + w, trim = belfry ? 0.18 : 0.11
    strip(left, l, base, top, 0, color, 0, light)
    strip(r, right, base, top, 0, color, 0, light)
    strip(l, r, base, y, 0, color, 0, light)
    strip(l, r, y, spring, back, belfry ? dark : 0x38445a, belfry ? 0 : 9.375)
    face([p(l, y, 0), p(r, y, 0), p(r, y, back), p(l, y, back)], ridge)
    pier(center, 2 * w + 0.36, y - 0.145, y, 0.19, cap)
    for (const side of [-1, 1]) {
      const a = center + side * w
      face([p(a, y, back), p(a, y, 0), p(a, spring, 0), p(a, spring, back)], 0xb2a898)
      pier(a + side * trim / 2, trim, belfry ? y : spring - 0.2, spring, 0.044, cap)
      lancetHalf(arch, { x: center, spring, side, radius: w, rise: h - spring, segments: 6 }, arc => {
        arc.spandrel(top, 0, color)
        arc.course(0, trim, 0.044, cap)
        arc.band(trim, 0.044, trim, 0, ridge)
        arc.band(0, 0.044, 0, back, 0x938b80)
        arc.fan(back, dark)
      })
    }
    if (belfry) {
      // The stone mullion divides two banks of blades well inside the arch.
      for (let j = 0; j < 12; j++) {
        const t = y + 0.12 + 0.19 * j
        strip(l, r, t - 0.064, t, back + 0.1, 0x77796e)
        face([p(l, t, back + 0.1), p(r, t, back + 0.1), p(r, t + 0.068, back), p(l, t + 0.068, back)], 0x898878)
      }
      traceryBar(plane, [0, y], [0, spring - 0.08], 0.15, -0.17, cap, { back, shade: ridge })
      for (const side of [-1, 1]) {
        const joint = [side * 0.43, spring + 0.3]
        traceryBar(plane, [0, spring - 0.12], joint, 0.108, -0.18, cap)
        traceryBar(plane, joint, [side * w, spring - 0.21], 0.105, -0.2, cap)
        traceryBar(plane, joint, [side * 0.18, spring + 0.84], 0.112, -0.19, cap)
      }
    } else if (type === 'gable') {
      for (const t of [7.43, 8.48]) strip(l, r, t, t + 0.05, back + 0.03, cap)
      for (const s of [-1, 1]) {
        head(center + s * 0.205, spring - 0.24, 0.163, 0.202, 0.045, back + 0.09, cap)
        traceryBar(plane, [center, spring - 0.55], [center + s * w, spring - 0.99], 0.062, back + 0.074, cap)
      }
      strip(center - 0.034, center + 0.034, spring - 0.56, spring - 0.085, back + 0.083, cap)
    } else {
      strip(l, r, 2.5, 2.55, back + 0.026, cap)
      for (const s of [-1, 1]) {
        strip(center + s * (w - 0.055), center + s * w, y, spring, back + 0.07, gold)
        head(center + s * 0.297, spring - 0.076, 0.117, 0.115, 0.043, back + 0.083, gold)
      }
      roundel(plane, { x: center, y: spring + 0.08, segments: 12 }, arc => {
        arc.band(0.151, back + 0.077, 0.195, back + 0.077, gold)
        arc.disc(0.151, back + 0.027, 0x344258)
      })
    }
  }
  // Pale sloping weatherings above the stepped brick piers.
  function coping(a, w, y, h, d, inset = 0) {
    const l = a - w / 2, r = a + w / 2
    strip(l, r, y, y + 0.072, d, cap)
    face([p(l, y + 0.072, d), p(r, y + 0.072, d), p(r, h, inset), p(l, h, inset)], cap)
    if (inset) face([p(l, h, inset), p(r, h, inset), p(r, h, 0), p(l, h, 0)], cap)
    for (const t of [l, r]) {
      face([p(t, y, d), p(t, y + 0.072, d), p(t, h, inset), p(t, y, inset)], cap, 0, 0.88)
      if (inset) face([p(t, y, inset), p(t, h, inset), p(t, h, 0), p(t, y, 0)], cap, 0, 0.88)
    }
  }
  return { strip, pier, head, lancet, recessedLight, coping }
}

function roofs({ box, face }) {
  // Each pitch is anchored at the ridge and its own eave. The back
  // continuation of the nave narrows and steps down below the main roof.
  function nave(l, r, x, y, h, back, front) {
    box(l, -0.47, back, r, y, front, brick)
    for (const z of [back, front]) face([[l, y, z], [x, h, z], [r, y, z]], brick)
    for (const a of [l, r]) {
      face([[a, y, back], [x, h, back], [x, h, front], [a, y, front]], tile, 0, a < x ? 0.85 : 1)
      box(a - 0.1, y - 0.23, back, a + 0.1, y, front, ridge)
    }
    box(x - 0.071, h - 0.08, back, x + 0.071, h + 0.062, front, ridge)
  }
  nave(3.21, 19.95, 11.59, 8.05, 14.95, -38.62, -4.65)
  nave(5.96, 17.48, 11.72, 8.69, 13.51, -44.98, -38.59)
  for (const [a, b, far, near] of [[0.88, 6.01, -45.18, -38.85], [17.45, 23.04, -44.8, -38.72], [2.47, 5.97, -38.91, -33.52], [17.52, 20.76, -38.8, -33.35]]) {
    box(a, -0.47, far, b, 4.55, near, brick)
    box(a - 0.035, 4.55, far, b + 0.035, 4.72, near, ridge)
  }
  box(-7.17, -0.47, -12.31, 3.22, 5.16, -9.94, brick)
  box(-7.19, 5.16, -12.34, 3.22, 5.31, -9.92, ridge)

  // Two flanks of the cross-gable are split at the belfry.
  for (const [a, b] of [[3.05, 8.6], [14.24, 19.31]]) {
    if (a === 3.05) {
      const west = elevation({ face }, a, 0, 0, 1)
      west.recessedLight(-4.96, -0.08, -0.46, 11.22, brick, -2.76, 6.78, 10.86, 0.43, 'gable', 0.74)
      for (const z of [-4.96, -0.08])
        face([[a, -0.46, z], [b, -0.46, z], [b, 11.22, z], [a, 11.22, z]], brick, 0, z < -1 ? 0.82 : 1)
      for (const y of [-0.46, 11.22])
        face([[a, y, -4.96], [b, y, -4.96], [b, y, -0.08], [a, y, -0.08]], brick)
      face([[b, -0.46, -4.96], [b, 11.22, -4.96], [b, 11.22, -0.08], [b, -0.46, -0.08]], brick)
    } else box(a, -0.46, -4.96, b, 11.22, -0.08, brick)
    for (const z of [-4.96, -0.08]) {
      face([[a, 11.22, z], [a, 13.98, -2.48], [b, 13.98, -2.48], [b, 11.22, z]], tile)
      box(a, 11.09, z - 0.1, b, 11.25, z + 0.1, dark)
    }
    for (const x of [a, b]) {
      face([[x, 11.22, -4.96], [x, 13.98, -2.48], [x, 11.22, -0.08]], brick)
      for (const z of [-4.96, -0.08]) {
        const dx = x < 10 ? -0.12 : 0.12
        face([[x + dx, 11.19, z], [x + dx, 13.95, -2.48], [x + dx, 14.12, -2.48], [x + dx, 11.36, z]], cap)
        face([[x + dx, 11.36, z], [x, 11.36, z], [x, 14.12, -2.48], [x + dx, 14.12, -2.48]], cap)
      }
    }
  }
}

function cornerBay(f) {
  const { face } = f
  const corners = [[3.15, -4.73], [-0.08, -4.73], [-1.34, -3.21], [-1.24, -2.17], [-0.3, -0.37], [0, 0], [3.15, 0]]
  for (let j = 0; j < corners.length; j++) {
    const [a, b] = corners[j], [c, d] = corners[(j + 1) % corners.length]
    const w = Math.hypot(c - a, d - b)
    const wall = elevation(f, a, b, (c - a) / w, (d - b) / w)
    for (const [y, h, color] of [[-0.45, 0.69, shade], [0.69, 0.83, cap], [0.83, 4.55, buff], [4.55, 4.69, cap]])
      if (j === 3 && y === 0.83) wall.recessedLight(0, w, y, h, color, w / 2, 1.67, 4.04, 0.46, 'bay')
      else wall.strip(0, w, y, h, 0, color)
    if (j < 6) {
      wall.pier(w / 2, w, 4.54, 4.67, 0.144, cap)
      wall.pier(w / 2, w, 4.47, 4.54, 0.123, shade)
      wall.pier(0.12, 0.32, 0.68, 4.17, 0.21, brick)
      wall.coping(0.12, 0.39, 4.17, 4.47, 0.25)
    }
    face([[a, 4.69, b], [c, 4.69, d], [1.08, 6.69, -2.45]], tile)
    const dx = (c - a) * 0.036 / w, dz = (d - b) * 0.036 / w
    face([[a - dx, 4.72, b - dz], [a + dx, 4.72, b + dz], [1.08 + dx, 6.73, -2.45 + dz], [1.08 - dx, 6.73, -2.45 - dz]], cap)
  }
}

function tower(f) {
  const { box, face } = f
  const cx = 11.49, cz = -2.54, r = 2.8
  for (const h of [-0.47, 21.04])
    face([[cx - r, h, cz - r], [cx + r, h, cz - r], [cx + r, h, cz + r], [cx - r, h, cz + r]], brick)
  for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const wall = elevation(f, cx - dz * r, cz + dx * r, dx, dz)
    wall.recessedLight(-r, r, -0.47, 21.04, brick, 0, 15.94, 19.49, 1.13, 'belfry', dx ? 1 : 0.82)
    for (const s of [-1, 1]) {
      for (const [a, w, y, h, d, inset] of [[2.28, 1.02, -0.41, 7.25, 0.72, 0.45], [2.36, 0.8, 7.25, 15.84, 0.45, 0.24], [2.39, 0.68, 15.84, 19.78, 0.24, 0]]) {
        wall.pier(s * a, w, y, h - 0.34, d, buff)
        wall.coping(s * a, w + 0.056, h - 0.34, h, d + 0.056, inset)
      }
    }
    wall.pier(0, 5.7, 15.74, 15.88, 0.105, cap)
    wall.pier(0, 5.79, 20.02, 20.18, 0.19, shade)
    wall.pier(0, 5.86, 20.18, 20.27, 0.22, cap)
    wall.pier(0, 5.66, 20.91, 21.04, 0.066, cap)
    for (let i = -2; i <= 2; i++) {
      const x = cx + dx * i * 1.23 - dz * 2.59, z = cz + dz * i * 1.23 + dx * 2.59
      const a = dx ? 0.38 : 0.19, b = dz ? 0.38 : 0.19
      box(x - a, 21, z - b, x + a, 21.55, z + b, brick)
      box(x - a - 0.02, 21.55, z - b - 0.02, x + a + 0.02, 21.64, z + b + 0.02, cap)
    }
    const p = (sign, t, relief) => [cx + (sign * dx - dz) * 2.28 * t - dz * relief,
      27.89 - 6.85 * t, cz + (sign * dz + dx) * 2.28 * t + dx * relief]
    face([p(0, 0, 0), p(-1, 1, 0), p(1, 1, 0)], tile, 0, dx ? 1 : 0.79)
    for (let j = 1; j < 23; j++) {
      const t = j / 23
      face([p(-1, t, 0.015), p(1, t, 0.015), p(1, t + 0.005, 0.015), p(-1, t + 0.005, 0.015)], 0x673328)
    }
    face([p(1, 0, 0.046), p(1, 1, 0.046), p(0.958, 1, 0.046)], cap)
  }
  box(cx - 0.042, 27.84, cz - 0.042, cx + 0.042, 28.64, cz + 0.042, dark)
  box(cx - 0.226, 28.29, cz - 0.043, cx + 0.226, 28.37, cz + 0.043, dark)
}

function entries(f) {
  const { box, face } = f
  for (const [l, r, x, d] of [[3.05, 8.6, 5.22, 5.35], [14.24, 19.31, 17.07, 17.15]]) {
    const flank = elevation(f, 0, -0.08, 1, 0)
    for (let j = 0; j < 53; j++) flank.strip(l, r, 0.62 + j * 0.198, 0.634 + j * 0.198, 0.013, 0xa78970)
    flank.lancet(x, 6.32, 9.92, 0.44)
    const corner = l < 8 ? l + 0.22 : r - 0.22
    for (const [y, h, projection, inset] of [[0, 6.82, 0.43, 0.31], [6.82, 9.75, 0.31, 0.2], [9.75, 11.54, 0.2, 0]]) {
      flank.pier(corner, 0.58, y, h - 0.23, projection, buff)
      flank.coping(corner, 0.67, h - 0.23, h, projection + 0.045, inset)
    }
    flank.strip(d - 0.96, d + 0.96, 1.14, 3.32, 0.041, dark)
    flank.head(d, 3.32, 0.96, 0.33, 0.15, 0.086, cap, dark)
    for (const s of [-1, 1]) {
      flank.pier(d + s * 0.465, 0.89, 1.14, 3.16, 0.091, 0x852a29)
      flank.strip(d + s * 0.465 - 0.077, d + s * 0.465 + 0.077, 2.11, 2.9, 0.109, 0xab9874)
      flank.pier(d + s * 0.125, 0.04, 1.95, 2.18, 0.143, gold)
    }
  }

  // The visible lanterns sit on a pale surround; the door recess
  // and tracery under the canopy are shaded rather than inscribed.
  const x = 11.49, main = elevation(f, x, 0.26, 1, 0)
  main.pier(0, 3.51, 1.11, 7.24, 0.098, cap)
  main.strip(-1.23, 1.23, 1.15, 3.96, 0.132, dark)
  main.head(0, 3.96, 1.23, 1.77, 0.111, 0.15, shade, dark)
  for (let j = 0; j < 3; j++) {
    const w = 1.33 + j * 0.116
    main.head(0, 3.96, w, w + 0.54, 0.12, 0.19 + j * 0.057, j % 2 ? shade : ridge)
    for (const s of [-1, 1]) main.pier(s * (w + 0.04), 0.11, 1.15, 3.96, 0.19 + j * 0.057, j % 2 ? shade : ridge)
  }
  for (const s of [-1, 1]) {
    main.pier(s * 0.59, 1.11, 1.16, 3.81, 0.171, 0x50322a)
    main.pier(s * 0.16, 0.058, 2.06, 2.46, 0.225, gold)
    main.pier(s * 1.66, 0.28, 3.11, 3.73, 0.46, dark)
    main.strip(s * 1.66 - 0.087, s * 1.66 + 0.087, 3.19, 3.64, 0.48, 0xe4ac52)
  }
  main.pier(0, 3.67, 7.22, 7.4, 0.31, ridge)
  main.pier(0, 1.38, 7.42, 12.74, 0.17, cap)
  main.strip(-0.45, 0.45, 7.67, 12.56, 0.2, 0x696153)
  main.pier(0, 0.53, 7.74, 10.63, 0.315, cap)
  for (let j = 0; j < 5; j++) for (const a of [-0.45, 0, 0.45]) {
    const h = 10.68 + j * 0.394
    main.head(a, h, 0.151, 0.198, 0.067, 0.36, cap, dark)
    main.strip(a - 0.215, a + 0.215, h - 0.077, h, 0.36, cap)
  }
  main.pier(0, 1.57, 12.68, 12.87, 0.44, cap)
  box(4.02, -0.44, -0.23, 18.52, 1.15, 1.09, shade)
  for (let j = 0; j < 7; j++) {
    const z = 1.09 + j * 0.295, h = (7 - j) * 1.15 / 7
    box(4.07, -0.48, z - 0.02, 18.47, h, z + 0.295, j % 2 ? ridge : 0xad9f92)
    for (const a of [4.2, 8.28, 14.7, 18.34]) {
      box(a - 0.027, h - 0.016, z, a + 0.027, h + 0.95, z + 0.054, dark)
      if (j < 6) for (const dx of [-0.037, 0.037]) {
        const p = (t, dy) => [a + dx, h + 0.95 + dy - 1.15 * t / 7, z + 0.295 * t]
        face([p(0, 0), p(1, 0), p(1, 0.064), p(0, 0.064)], dark)
      }
    }
  }
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  roofs(frame)
  cornerBay(frame)
  tower(frame)
  entries(frame)
}
