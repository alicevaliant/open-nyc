import { rowFrame } from '../../row-frame.js'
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
      for (const x of [0, 4.5, 9]) {
        for (let j = 0; j < 6; j++) {
          const u = x + 1.28 + j * 0.51
          course(u, 0.15, u + 0.454, 2.45, 0.034, glass, 9.25)
          course(u, 2.52, u + 0.454, 3.69, 0.034, 0x697173, 9.25)
        }
      }
      for (const x of [0, 4.5, 9, 13.5]) {
        const right = Math.min(14.1, x + 1.21)
        course(x, -0.2, right, 4.39, 0.24, 0x93785c)
        for (const u of [x, right]) face([p(u, -0.2, 0.24), p(u, 4.39, 0.24), p(u, 4.39, 0), p(u, -0.2, 0)], 0x947961)
        face([p(x, 4.39, 0), p(x, 4.39, 0.24), p(right, 4.39, 0.24), p(right, 4.39, 0)], trim)
        for (let i = 0; i < 13; i++) {
          const y = 0.34 * i, cut = x + (right - x) * (i % 2 ? 0.32 : 0.6)
          for (const [l, r] of [[x, cut], [cut, right]]) {
            course(l + 0.012, y, r - 0.012, y + 0.31, 0.258, [0xb79672, 0xd0b28f, 0xe2c69c][(i + Math.floor(l * 7)) % 3])
          }
        }
      }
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
  const opal = 0xbcd6d1
  for (const s of [-1, 1]) {
    const p = (u, y) => [3.61 + u * s, y, -0.21]
    face([p(0.04, 6.73), p(0.16, 6.55), p(0.81, 7.82), p(0.79, 7.97)], opal)
    face([p(0, 4.33), p(0.21, 4.62), p(0.16, 6.89), p(0, 7.01)], opal)
  }
  rect(3.5, 7.03, 3.73, 7.37, -0.218, 0x6a898e)
  box(-0.1, 2.46, -0.48, 6.8, 2.77, 0.025, trim)
  lettering(frame, 'OUR LADY OF PITY', 3.54, 2.51, 0.052, 1.94, 0.176, bronze, 1, 0)
  for (const x of [1.94, 2.48, 4.49, 5.1]) {
    box(x - 0.058, 2.17, -0.16, x + 0.058, 2.47, -0.035, bronze)
    rect(x - 0.037, 2.2, x + 0.037, 2.42, -0.015, 0xffd7a0, 9.25)
  }
  for (const [l, r, pair] of [[0.74, 1.92, false], [2.44, 4.54, true], [5.15, 6.27, false]]) {
    box(l - 0.065, -0.13, -0.47, r + 0.065, 2.46, -0.33, bronze)
    const width = (r - l) / (pair ? 2 : 1)
    for (const x of pair ? [l, l + width] : [l]) {
      box(x + 0.01, 0.014, -0.34, x + width - 0.01, 2.4, -0.305, 0xc38442, -7)
      rect(x + 0.02, 0.018, x + width - 0.02, 0.27, -0.29, 0xac884d)
      for (const side of [0.27, 0.73]) {
        const u = x + side * width
        for (let i = 0; i < 5; i++) {
          const y = 0.35 + 0.407 * i
          box(u - 0.19, y, -0.31, u + 0.19, y + 0.34, -0.28, 0xa66934)
          rect(u - 0.156, y + 0.039, u + 0.156, y + 0.31, -0.259, 0xd59952)
        }
      }
      box(x + 0.056, 0.94, -0.31, x + 0.099, 1.29, -0.16, bronze)
    }
  }
}
