import { project } from './geo.js'
import { Batch } from './tiles.js'

// The Jamaica-bound track in broadway-el.js. Each 60-foot car has four
// pairs of doors on either side; the two outward-facing cabs carry lights.
const origin = project(-73.927507, 40.692604)
const steel = 0xc5ccce,
  rim = 0x818f99,
  rubber = 0x1b242c,
  glass = 0x37566b
const sides = [-1, 1]

export function jTrain() {
  const mesh = new Batch()
  function vertex([s, offset, y], color, light, kind) {
    const t = 4 + offset
    return mesh.vertex(origin.x + 0.8 * s - 0.6 * t, y, origin.z + 0.6 * s + 0.8 * t, color, light, kind)
  }
  function face(a, b, c, d, color, light = 1, kind = 0) {
    mesh.quad(...[a, b, c, d].map((p) => vertex(p, color, light, kind)))
  }
  function box(s, length, width, low, high, color) {
    const a = s - length / 2,
      b = s + length / 2,
      r = width / 2
    face([a, -r, high], [b, -r, high], [b, r, high], [a, r, high], color)
    face([a, -r, low], [b, -r, low], [b, r, low], [a, r, low], color, 0.5)
    for (const dir of sides) {
      const t = dir * r,
        x = s + (dir * length) / 2
      face([a, t, low], [b, t, low], [b, t, high], [a, t, high], color, dir > 0 ? 0.94 : 0.79)
      face([x, -r, low], [x, r, low], [x, r, high], [x, -r, high], color, 0.85)
    }
  }

  // Coordinates on an exterior panel read left to right from the platform.
  function panel(point) {
    function rect(x, y, width, height, depth, color, kind = 0) {
      const a = x - width / 2,
        b = x + width / 2
      face(
        point(a, y, depth),
        point(b, y, depth),
        point(b, y + height, depth),
        point(a, y + height, depth),
        color,
        1,
        kind,
      )
    }
    function disc(x, y, radius, depth, color, kind = 0) {
      const center = vertex(point(x, y, depth), color, 1, kind)
      const edge = (angle) =>
        vertex(point(x + radius * Math.cos(angle), y + radius * Math.sin(angle), depth), color, 1, kind)
      let last = edge(0)
      for (let i = 1; i <= 12; i++) {
        const next = edge((i * Math.PI) / 6)
        mesh.indices.push(center, last, next)
        last = next
      }
    }
    function route(y, radius, depth, center = 0) {
      disc(center, y, radius, depth, 0x261513)
      const led = (x, h, w, l) =>
        rect(center + x * radius, y + h * radius, w * radius, l * radius, depth + 0.01, 0xff481e, 9)
      led(0.26, -0.43, 0.25, 1.05)
      led(-0.05, -0.6, 0.66, 0.23)
      led(-0.41, -0.43, 0.23, 0.32)
    }
    return { rect, disc, route }
  }

  function flank(s, dir) {
    const { rect, disc, route } = panel((x, y, d) => [s + dir * x, dir * (1.45 + d), y])
    // Reflected sky at the belt line and shadow beneath the rain gutter.
    rect(0, 10.49, 17.98, 0.12, 0.006, rim)
    rect(0, 11.12, 17.98, 0.065, 0.006, 0xf1f3ed)
    rect(0, 12.52, 17.98, 0.065, 0.006, rim)
    for (const x of [-6.6, -2.2, 2.2, 6.6]) {
      rect(x, 10.45, 1.57, 2.04, 0.012, rubber)
      for (const door of sides) {
        const center = x + door * 0.38
        rect(center, 10.49, 0.71, 1.96, 0.02, 0xaeb9be)
        rect(center, 11.23, 0.52, 1.05, 0.03, rubber)
        rect(center, 11.28, 0.44, 0.94, 0.04, glass)
        rect(center, 12.13, 0.44, 0.09, 0.05, 0x68909e)
      }
    }
    for (const x of [-8.17, -5.06, -3.74, -0.66, 0.66, 3.74, 5.06, 8.17]) {
      rect(x, 11.24, 1.26, 1.04, 0.012, rubber)
      rect(x, 11.29, 1.16, 0.94, 0.023, glass)
      rect(x, 11.94, 1.16, 0.24, 0.03, 0x658999)
      rect(x, 11.9, 1.16, 0.04, 0.04, rubber)
    }
    rect(0, 11.91, 1.86, 0.34, 0.042, 0x10161b)
    route(12.08, 0.16, 0.046, -0.69)
    const letters = {
      J: [7, 2, 2, 2, 6],
      A: [2, 5, 7, 5, 5],
      M: [5, 7, 7, 5, 5],
      I: [7, 2, 2, 2, 7],
      C: [7, 4, 4, 4, 7],
    }
    for (const [i, letter] of [...'JAMAICA'].entries()) {
      letters[letter].forEach((mask, row) => {
        for (let col = 0; col < 3; col++) {
          if (mask & (4 >> col))
            rect(-0.4 + i * 0.18 + col * 0.045, 12.15 - row * 0.045, 0.038, 0.038, 0.05, 0xffb42a, 9)
        }
      })
    }
    for (const x of [-8.14, 8.14]) {
      disc(x, 10.89, 0.2, 0.01, 0x165299)
      rect(x, 10.87, 0.31, 0.055, 0.024, 0xffffff)
    }
    rect(-5.12, 10.72, 0.58, 0.31, 0.012, 0xfaf5e7)
    for (let i = 0; i < 6; i++) rect(-5.12, 10.72 + i * 0.052, 0.58, 0.027, 0.02, 0xc53438)
    rect(-5.29, 10.86, 0.24, 0.17, 0.03, 0x254672)
  }

  function cab(s, dir) {
    const { rect, disc, route } = panel((x, y, d) => [s + dir * (9 + d), -dir * x, y])
    rect(0, 11, 2.88, 1.59, 0.01, rubber)
    rect(0, 10.45, 0.91, 2.14, 0.02, rim)
    rect(0, 10.49, 0.83, 2.08, 0.03, rubber)
    rect(0, 11.04, 0.63, 0.94, 0.04, glass)
    route(12.28, 0.28, 0.05)
    for (const side of sides) {
      const x = side * 0.93
      rect(x, 11.2, 0.81, 1.18, 0.025, glass)
      rect(x, 12.13, 0.81, 0.2, 0.04, 0x5f8298)
      rect(x, 10.58, 0.68, 0.47, 0.03, rubber)
      disc(x, 10.81, 0.156, 0.05, dir > 0 ? 0xfff6c5 : 0xff3023, 9)
      disc(x + side * 0.24, 10.81, 0.06, 0.05, 0xb02d26)
    }
  }

  for (let i = 0; i < 8; i++) {
    const s = -136.5 + (i - 3.5) * 18.3
    box(s, 18, 2.9, 10.25, 12.6, steel)
    box(s, 9, 2.12, 9.58, 10.25, 0x46515b)
    box(s, 18, 2.08, 12.6, 12.89, 0xb2bcbc)
    if (i < 7) box(s + 9.15, 0.32, 1.24, 10.05, 12.52, rubber)
    for (const dir of sides) {
      const end = s + dir * 9
      face(
        [s - 9, dir * 1.45, 12.6],
        [s + 9, dir * 1.45, 12.6],
        [s + 9, dir * 1.04, 12.89],
        [s - 9, dir * 1.04, 12.89],
        steel,
      )
      for (const side of sides) {
        mesh.indices.push(
          ...[
            [end, side * 1.45, 12.6],
            [end, side * 1.04, 12.6],
            [end, side * 1.04, 12.89],
          ].map((p) => vertex(p, steel, 0.85, 0)),
        )
      }
      const vent = s + dir * 5.4
      box(vent, 3.45, 1.73, 12.89, 13.08, rim)
      for (let k = -6; k <= 6; k++) {
        const x = vent + k * 0.22
        face([x, -0.71, 13.09], [x + 0.11, -0.71, 13.09], [x + 0.11, 0.71, 13.09], [x, 0.71, 13.09], rubber)
      }
      const truck = s + dir * 6.4
      box(truck, 3.08, 1.42, 9.57, 10.25, rubber)
      for (const side of sides) {
        const { disc, rect } = panel((x, y, d) => [truck + x, side * (0.72 + d), y])
        for (const x of [-1.04, 1.04]) {
          disc(x, 9.67, 0.42, 0.01, 0x30353b)
          disc(x, 9.67, 0.16, 0.05, rim)
        }
        rect(0, 9.74, 2.6, 0.19, 0.09, 0x56626b)
      }
      flank(s, dir)
      if ((i === 0 && dir < 0) || (i === 7 && dir > 0)) cab(s, dir)
    }
  }
  return mesh.pack()
}
