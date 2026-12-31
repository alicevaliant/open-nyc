import { rowFrame } from '../../row-frame.js'
import { roundel } from '../../kit/roundels.js'
import { turned } from '../../kit/profiles.js'
import { lettering } from '../../lettering.js'

// Our Lady of Pity, facing Richmond Avenue. Plan coordinates in metres,
// depth increasing inward. Only the front and the start of the left wing
// are legible in the photograph; the roof folds follow the laser sections.
export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box, face } = frame
  const brick = 0xad6545, trim = 0xe4dcca, bronze = 0x413631
  const felt = 0x68635d, glass = 0x41545b, center = 3.46
  const rect = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  function plane(points, color, light = 1) {
    for (let i = 2; i < points.length; i++) face([points[0], points[i - 1], points[i]], color, -1, light)
  }
  function edge(a, b, color, light, base = -0.2) {
    const low = ([x, y, z], h) => [x, h ?? y - 0.18, z]
    face([low(a, base), low(b, base), low(b), low(a)], color, -1, light)
    face([low(a), low(b), b, a], bronze, 0, light)
  }
  for (const s of [-1, 1]) {
    const at = (u, d, y) => [center + s * u, y, -d]
    const apex = at(0, 5.25, 12.84), ridge = at(0, 28.2, 12.84)
    const valley = at(11.42, 7.08, 7.02), end = at(2.62, 28.2, 11.51)
    const tip = at(22.12, 12.4, 7), hip = at(6.94, 28.2, 11.16)
    const corner = at(9.29, 30.85, 6.73), back = at(5.1, 30.85, 10.97)
    plane([apex, valley, end, ridge], felt, s < 0 ? 0.85 : 1.04)
    plane([valley, tip, hip, end], felt, s < 0 ? 0.96 : 1.12)
    plane([tip, corner, back, hip], felt, 0.75)
    if (s > 0) {
      const eave = at(10.12, 30.85, 6.73)
      plane([tip, corner, eave], felt, 0.8)
      edge(tip, eave, brick, 0.84)
      edge(eave, corner, brick, 0.8)
    }
    plane([end, hip, back, at(0, 30.85, 11.38), ridge], felt)
    edge(apex, valley, brick, 1)
    edge(valley, tip, brick, 0.94)
    if (s < 0) edge(tip, corner, brick, 0.71)
    edge(corner, back, brick, 0.82)
    edge(back, at(0, 30.85, 11.38), brick, 0.83)

    // A low stone arm in front of the high folded wall. Articulate the
    // photographed arm only: deep piers divide dark, vertically split glazing.
    const start = at(7.33, 1.72, 3.92), finish = at(20.08, 7.76, 3.92)
    const join = at(7, 8.3, 3.92), outer = at(18.65, 11.76, 3.92)
    const inner = at(4.06, 3.48, 3.92)
    plane([start, finish, outer, join, inner], felt)
    edge(finish, outer, brick, 0.8)
    edge(start, inner, 0xb0987d, 0.87)
    edge(inner, join, brick, 0.82)
    edge(join, outer, brick, 0.76)
    if (s > 0) edge(start, finish, 0xc6a681, 1)
    else {
      const p = (u, h, z) => [start[0] - u * 0.903 - z * 0.428, h, start[2] - u * 0.428 + z * 0.903]
      function course(l, y, r, h, z, color, kind = 0) {
        face([p(l, y, z), p(r, y, z), p(r, h, z), p(l, h, z)], color, kind)
      }
      course(0, -0.2, 14.1, 3.92, 0, bronze)
      // The near screen has seven high panes. Only alternate strips
      // continue as dark glass below; the others read as pale infill.
      for (const [l, r, n] of [[1.85, 5.96, 7], [9.55, 12.05, 5]]) {
        const pitch = (r - l) / n
        for (let j = 0; j < n; j++) {
          const a = l + j * pitch + 0.04, b = a + pitch - 0.08
          course(a, 2.87, b, 3.82, 0.046, 0x978d76)
          if (j % 2) course(a, 0.12, b, 2.87, 0.046, 0x978d76)
          else course(a, 0.12, b, 2.8, 0.018, 0x263237, 9.25)
        }
      }
      // Uneven beds of buff stone. Vary both the bed line and the
      // joints, including on the short return visible from the doors.
      function rubble(width, height, at, shade) {
        const stones = [0xc3a07b, 0xb2906d, 0xd5b991, 0xe4cda9, 0xc8af92]
        const n = Math.round(width / 0.46)
        const point = (i, j) => {
          const u = i === 0 || i === n ? i : i + [0.23, -0.18, 0.07][(i + 2 * j) % 3]
          const y = j === 0 || j === 11 ? j : j + [0.13, -0.22, 0.1, 0][(2 * i + j) % 4]
          return at(u * width / n, y * height / 11)
        }
        for (let j = 0; j < 11; j++) {
          for (let i = 0; i < n; i++) {
            const corners = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
            const inset = corners.map((a, k) => a.map((v, t) => 0.97 * v + 0.03 * corners[(k + 2) % 4][t]))
            face(inset, stones[(i * 3 + j * 2 + i * j) % stones.length], -1, shade)
          }
        }
      }
      for (const [l, r] of [[0, 1.85], [5.96, 9.55], [12.05, 14.1]]) {
        course(l, -0.2, r, 4.39, 0.24, 0x93785c)
        for (const u of [l, r]) face([p(u, -0.2, 0.24), p(u, 4.39, 0.24), p(u, 4.39, 0), p(u, -0.2, 0)], 0x947961)
        face([p(l, 4.39, 0), p(l, 4.39, 0.24), p(r, 4.39, 0.24), p(r, 4.39, 0)], trim)
        course(l, 4.29, r, 4.39, 0.26, trim)
        rubble(r - l, 4.25, (u, h) => p(l + u, h, 0.258), 1)
      }
      rubble(3.71, 3.72, (u, h) => [start[0] + 0.881 * u, h, start[2] - 0.474 * u + 0.025], 0.78)
    }
  }
  box(-3.16, -0.21, -38.5, 9.8, 3.8, -30.24, brick, -1)
  const podium = [[-8.84, 25.78], [-9, 28.67], [-6.47, 32.99], [13.26, 33.36], [17, 26.9]]
    .map(([x, d]) => [x, 3.82, -d])
  plane(podium, felt)
  for (let i = 0; i < podium.length; i++) edge(podium[i], podium[(i + 1) % podium.length], brick, 0.86)
  // High folded return above the low rear arm.
  for (let i = 0; i < 12; i++) {
    const p = (j, y) => {
      const a = j * Math.PI / 6
      return [3.34 + 5.04 * Math.sin(a), y ?? 12.66 - 1.34 * Math.cos(a), -31.27 - 3.23 * Math.cos(a)]
    }
    edge(p(i), p(i + 1), brick, 0.85, 3.8)
    face([p(i), p(i + 1), [3.34, 12.66, -31.27]], felt)
  }

  // The crossing is carried between the two inner fins; their tops climb
  // toward the rear. The outer pair project farther at the top than the feet.
  function fin(x, top, footDepth, headDepth, height, rearDepth, rearHeight, width) {
    const base = (s, d) => [x + s * width, -0.21, -d]
    const head = (s, d, y) => [top + s * width, y, -d]
    for (const s of [-1, 1]) {
      face([base(s, footDepth), base(s, rearDepth), head(s, rearDepth, rearHeight), head(s, headDepth, height)], trim, 0, s > 0 ? 0.78 : 0.69)
    }
    for (const [d, h, y] of [[footDepth, headDepth, height], [rearDepth, rearDepth, rearHeight]]) {
      face([base(-1, d), base(1, d), head(1, h, y), head(-1, h, y)], trim)
    }
    face([head(-1, headDepth, height), head(1, headDepth, height), head(1, rearDepth, rearHeight), head(-1, rearDepth, rearHeight)], trim)
  }
  fin(-0.66, -0.66, -0.92, -2.1, 9.36, 5.96, 9.36, 0.15)
  fin(8.04, 7.67, -0.9, -1.84, 9.36, 5.96, 9.36, 0.16)
  fin(2.17, 2.21, -0.84, -0.7, 13.6, 1.93, 15.55, 0.17)
  fin(4.8, 4.93, -0.84, -0.7, 13.6, 1.93, 15.55, 0.17)
  box(3.49, 9.03, -0.18, 3.58, 14.1, -0.062, bronze)
  box(2.27, 12.68, -0.21, 4.91, 12.81, -0.067, bronze)
  box(-0.57, -0.28, -6.95, 7.91, 7.66, -0.45, brick, -1)
  for (const s of [-1, 1]) {
    const x = 3.5 + s * 4.15
    face([[3.5, 7.66, -0.45], [x, 7.66, -0.45], [3.5, 9.03, -0.45]], brick, -1)
    const p = (y, u, d) => [3.5 + s * u, y, -d]
    face([p(9.25, 0, -0.48), p(7.9, 4.15, -0.48), p(7.83, 4.15, 6.92), p(9.08, 0, 6.92)], felt)
    face([p(9.02, 0, -0.48), p(7.67, 4.15, -0.48), p(7.67, 4.15, 6.92), p(9.02, 0, 6.92)], bronze)
    face([p(9.25, 0, -0.48), p(7.9, 4.15, -0.48), p(7.67, 4.15, -0.48), p(9.02, 0, -0.48)], 0xad9570)
    face([p(9.25, 0, -0.51), p(7.9, 4.15, -0.51), p(7.83, 4.15, -0.51), p(9.18, 0, -0.51)], bronze)
  }

  // Low-contrast mortar courses; stop at the rake, omit joints behind the lights.
  for (let i = 0; i < 95; i++) {
    const y = i * 0.089
    const w = Math.min(4.05, (8.94 - y) * 3)
    rect(3.5 - w, y, 3.5 + w, y + 0.009, -0.442, 0xc78d6e)
    for (let x = 3.5 - w + (i % 2 ? 0.12 : 0); x < 3.5 + w - 0.012; x += 0.24) {
      if (x > 0.82 && x < 6.23) continue
      rect(x, y + 0.01, x + 0.012, y + 0.089, -0.44, 0xb98064)
    }
  }

  // Three vertical light banks above the lintel, with a pale raised-arm
  // silhouette in the middle light. Thin tracery sits behind the heavier bars.
  for (const [l, r, top, n] of [[0.83, 1.83, 8.14, 4], [2.78, 4.49, 8.36, 6], [5.29, 6.21, 8.03, 4]]) {
    box(l - 0.067, 2.71, -0.46, r + 0.067, top + 0.08, -0.31, bronze)
    rect(l, 2.79, r, top, -0.284, glass, 9.375)
    for (let i = 1; i < n; i++) {
      const x = l + i * (r - l) / n
      rect(x - 0.011, 2.79, x + 0.011, top, -0.266, 0xa4a199)
    }
    for (let y = 3.14; y < top; y += 0.42) rect(l, y, r, y + 0.014, -0.25, 0x919089)
    for (const y of [4.54, 6.28]) box(l, y, -0.32, r, y + 0.065, -0.188, bronze)
  }
  // On the centre light only, the two bottom tiers are split down
  // the middle. The opal folds behind the post narrow to the sill.
  box(3.595, 2.77, -0.315, 3.675, 6.28, -0.19, 0x745842)
  const opal = 0xc7e0d9, shaded = 0x83acac
  for (const s of [-1, 1]) {
    const p = (u, y) => [3.61 + u * s, y, -0.222]
    face([p(0, 3.02), p(0.12, 3.26), p(0.31, 6.27), p(0, 6.38)], s < 0 ? opal : shaded)
    face([p(0.12, 3.26), p(0.18, 3.35), p(0.39, 6.11), p(0.31, 6.27)], s < 0 ? shaded : opal)
    face([p(0, 6.38), p(0.31, 6.27), p(0.38, 6.99), p(0, 7.14)], opal)
    face([p(0.31, 6.27), p(0.54, 6.9), p(0.72, 7.61), p(0.38, 6.99)], shaded)
    face([p(0.38, 6.99), p(0.72, 7.61), p(0.66, 7.72), p(0.26, 7.04)], opal)
  }
  roundel(frame, { x: 3.6, y: 7.35, segments: 10, scaleX: 0.78 }, ({ disc, band }, i) => {
    disc(0.25, -0.213, 0x95b7bb)
    if (i < 6 || i === 9) band(0.25, -0.213, 0.325, -0.213, 0x405f67)
  })
  face([[3.34, 6.58, -0.209], [3.94, 5.94, -0.209], [4.02, 6.02, -0.209], [3.41, 6.78, -0.209]], 0xd9ede4)
  box(-0.1, 2.46, -0.48, 6.8, 2.77, 0.025, trim)
  lettering(frame, 'OUR LADY OF PITY', 3.54, 2.51, 0.052, 1.94, 0.176, bronze, 1, 0)
  for (const x of [1.94, 2.48, 4.49, 5.1]) {
    turned(frame, x, -0.102, {
      profile: [[2.17, 0.045], [2.2, 0.072], [2.43, 0.072], [2.46, 0.045]],
      color: 0xc2905c, segments: 8,
    })
    rect(x - 0.026, 2.2, x + 0.026, 2.42, -0.027, 0xffd7a0, 9.25)
  }
  function raisedField(u, y) {
    const rim = (w, b, t, z) => [[u - w, b, z], [u + w, b, z], [u + w, t, z], [u - w, t, z]]
    const outer = rim(0.19, y, y + 0.34, -0.305)
    const field = rim(0.143, y + 0.044, y + 0.296, -0.259)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4
      face([outer[k], outer[j], field[j], field[k]], 0xd59548, 0, [0.65, 0.82, 1.12, 0.98][k])
    }
    face(field, 0xe4ad5e, -1)
  }
  for (const [l, r, pair] of [[0.74, 1.92, false], [2.44, 4.54, true], [5.15, 6.27, false]]) {
    box(l - 0.065, -0.13, -0.47, r + 0.065, 2.46, -0.33, bronze)
    for (const u of [l - 0.067, r]) box(u, -0.1, -0.44, u + 0.067, 2.46, -0.234, 0x87603e)
    const width = (r - l) / (pair ? 2 : 1)
    for (const x of pair ? [l, l + width] : [l]) {
      box(x + 0.01, 0.014, -0.34, x + width - 0.01, 2.4, -0.305, 0xd69850, -1)
      rect(x + 0.093, 0.018, x + width - 0.093, 0.27, -0.29, 0xc1a367)
      for (const side of [0.27, 0.73]) {
        for (let i = 0; i < 5; i++) raisedField(x + side * width, 0.35 + 0.407 * i)
      }
      // Centre leaves open together. The outer pulls face away from the pair.
      const pull = (pair ? x === l : x > center) ? x + width - 0.08 : x + 0.08
      for (const y of [0.97, 1.28]) box(pull - 0.021, y, -0.307, pull + 0.021, y + 0.042, -0.199, bronze)
      box(pull - 0.023, 0.97, -0.201, pull + 0.023, 1.322, -0.157, bronze)
    }
  }
}
