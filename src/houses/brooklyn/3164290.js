import { rowFrame } from '../../row-frame.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

// Saitta House. Local z points over the lawn toward 84th Street.
const plaster = 0xe8d6ad, honey = 0xd5bd90, frame = 0x594334, dark = 0x392f2b
const edge = 0x937458, cream = 0xffefcf, slate = 0x544c46, brick = 0x7b4936

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box } = f
  const panel = (l, b, r, h, z, color, kind) =>
    face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
  function strip(x, y, u, v, z, t, color) {
    face([[x, y, z], [u, v, z], [u, v + t, z], [x, y + t, z]], color)
  }
  function teeth(l, r, y, z, n) {
    const step = (r - l) / n
    for (let i = 0; i < n; i++) {
      const x = l + step * i
      box(x, y, z, x + step * 0.52, y + 0.065, z + 0.08, edge)
    }
  }
  // Three long diamonds across each sash, with half diamonds against the jambs.
  function leaded(l, b, r, h, z) {
    const pitch = (r - l) / 3, middle = (b + h) / 2
    for (let i = 0; i < 3; i++) {
      const x = l + (i + 0.5) * pitch
      for (const y of [b, h]) {
        traceryBar(f, [x, y], [x - pitch / 2, middle], 0.016, z, frame)
        traceryBar(f, [x, y], [x + pitch / 2, middle], 0.016, z, frame)
      }
    }
  }
  function bank(center, pitch, bottom, top, z, attic = false) {
    const l = center - 1.5 * pitch, r = center + 1.5 * pitch
    const h = top - (attic ? 0 : 0.64), mid = (bottom + h) / 2
    box(l - 0.08, bottom - 0.09, z - 0.28, r + 0.08, top + 0.08, z - 0.03, dark)
    for (let j = -1; j <= 1; j++) {
      const x = center + pitch * j, a = x - pitch * 0.38, b = x + pitch * 0.38
      panel(a, bottom, b, mid, z, 0x718286, 9.375)
      panel(a, mid, b, h, z + 0.014, 0x95a7a4, 9.375)
      box(a, mid - 0.025, z - 0.02, b, mid + 0.025, z + 0.05, frame)
      const trim = attic ? cream : frame
      sashFrame(f, a, bottom, b, h, {
        stiles: [0.035, z - 0.03, z + 0.065, trim],
        rails: [0.04, z - 0.03, z + 0.045, trim], at: [bottom, h - 0.04], inset: 0.035,
      })
      if (attic) continue
      leaded(a + 0.035, bottom + 0.04, b - 0.035, mid - 0.025, z + 0.012)
      leaded(a + 0.035, mid + 0.025, b - 0.035, h - 0.04, z + 0.026)
      panel(a, h + 0.1, b, top, z, 0xa59b78, 9.375)
      trimBands(f, a, b, [
        [h, h + 0.065, 0, z - 0.03, z + 0.08, dark],
        [h + 0.065, h + 0.1, 0.015, z - 0.03, z + 0.13, plaster],
        [top - 0.06, top, 0, z - 0.03, z + 0.045, dark],
      ])
    }
    for (let j = 0; j <= 3; j++) {
      const x = l + j * pitch
      box(x - pitch * 0.12, bottom - 0.05, z - 0.05, x + pitch * 0.12, top + 0.06, z + 0.09, attic ? honey : edge)
    }
    box(l - 0.1, bottom - 0.095, z - 0.04, r + 0.1, bottom, z + 0.14, edge)
    box(l - 0.12, top, z - 0.05, r + 0.12, top + 0.21, z + 0.14, frame)
    box(l - 0.15, top + 0.21, z - 0.05, r + 0.15, top + 0.29, z + 0.2, dark)
    teeth(l - 0.08, r + 0.08, top + 0.145, z + 0.12, 15)
  }

  // The long ridge dies into the higher cross ridge on either side.
  const { main, cross } = spec.fit
  const [x, peak, left, right] = main, [d, crest, near, far] = cross
  const gable = (a) => peak + Math.min(left * (a - x), right * (x - a))
  const wing = (b) => crest + Math.min(near * (b - d), far * (d - b))
  const roof = (p) => face(p, slate, 5)
  const foot = ([a, , z], y) => [a, y, z]
  function wall(a, b, light = 0.87) {
    face([a, b, foot(b, 0.79), foot(a, 0.79)], plaster, 0, light)
    face([foot(a, 0.79), foot(b, 0.79), foot(b, -0.6), foot(a, -0.6)], brick, 0, light)
  }
  const ridge = (z) => [x, peak, z]
  const c = [x, crest, -d]
  const n = ridge(-d + (crest - peak) / near), s = ridge(-d - (crest - peak) / far)
  const rear = ridge(-17.535)
  for (const side of [-1, 1]) {
    const L = side < 0, a = L ? 0 : 9.967, back = L ? -0.247 : 10.07
    const front = [a, gable(a), 0], end = [back, gable(back), L ? -17.386 : -17.674]
    const u = L ? 0.021 : 9.7, v = L ? -0.144 : 9.824
    const valley = [u, gable(u), -d + (crest - gable(u)) / near]
    const returnValley = [v, gable(v), -d - (crest - gable(v)) / far]
    const t = L ? 3.432 : 3.925, b = L ? 15.023 : 15.228
    const p = [L ? -2.24 : 12.538, wing(t), -t]
    const q = [L ? -2.404 : 12.084, wing(b), -b]
    const r = [p[0] + (q[0] - p[0]) * (d - t) / (b - t), crest, -d]
    roof([ridge(0), front, valley, n])
    roof([valley, p, r, c])
    roof([valley, c, n])
    roof([returnValley, q, r, c])
    roof([returnValley, c, s])
    roof([s, returnValley, end, rear])
    for (const [i, j] of [[ridge(0), front], [front, valley], [valley, p], [p, r], [r, q],
      [q, returnValley], [returnValley, end], [end, rear]]) wall(i, j, i === front ? 0.8 : j === front ? 1 : 0.88)
    roof([ridge(0), front, [a, gable(a), 0.43], ridge(0.43)])
  }

  function verge(center, h, l, r, z, base, step, pitchL, pitchR, width) {
    for (const side of [-1, 1]) {
      const slope = side < 0 ? pitchL : pitchR, span = side < 0 ? center - l : r - center
      const at = (u) => h - slope * u
      for (let u = step; u < span; u += step) {
        const a = center + side * u, b = a + side * 0.16
        const limit = at(u + 0.16) - width * 0.48
        if (limit > base) box(Math.min(a, b), base, z - 0.44, Math.max(a, b), limit, z - 0.34, frame)
      }
      const end = center + side * span
      for (const [offset, t, color] of [[0, 1, dark], [0.14, 0.12, edge], [0.75, 0.17, cream]]) {
        const drop = (t + offset) * width
        strip(center, h - drop, end, at(span) - drop, z + offset * 0.04, t * width, color)
      }
      if (width > 0.5) {
        for (let u = 0.06; u < span - 0.12; u += 0.2)
          strip(center + side * u, at(u) - 0.34, center + side * (u + 0.1), at(u + 0.1) - 0.34,
            z + 0.022, 0.105, honey)
      }
    }
    box(center - 0.095, base, z - 0.45, center + 0.095, h - width * 0.67, z - 0.335, frame)
  }
  verge(x, peak, 0, 9.967, 0.44, 7.55, 0.49, left, right, 0.77)
  bank(x, 0.91, 8.89, 9.95, 0.27, true)
  for (const j of [-1, 0, 1]) {
    const a = x + j * 0.91
    panel(a - 0.455, 7.99, a + 0.455, 8.8, 0.14, plaster)
    const side = { back: 0.14, shade: frame }
    for (const i of [-1, 1]) {
      const end = a + i * 0.41
      traceryBar(f, [a, 8.79], [end, 8.46], 0.11, 0.24, edge, side)
      traceryBar(f, [a, 8.01], [end, 8.42], 0.11, 0.24, edge, side)
    }
  }
  box(x - 1.45, 8.395, 0.13, x + 1.45, 8.49, 0.26, honey)
  box(0.28, 7.38, -0.04, 9.7, 7.99, 0.28, frame)
  for (const h of [7.46, 7.87]) {
    box(0.3, h, 0.23, 9.68, h + 0.07, 0.38, dark)
    teeth(0.32, 9.65, h - 0.07, 0.26, 39)
  }
  for (let j = 0; j < 15; j++) panel(0.05, 4.93 + j * 0.16, 9.9, 4.95 + j * 0.16, 0.022, honey)
  for (const a of [2.93, 7.26]) bank(a, 0.795, 5.08, 6.94, 0.27)

  // Recessed dark entrance behind the lower, shallow porch gable.
  box(4.29, 1.12, -0.05, 5.91, 3.48, 0.067, dark)
  sashFrame(f, 4.24, 1.13, 5.96, 3.47, {
    stiles: [0.115, 0, 0.17, frame], rails: [0.12, 0, 0.19, dark], at: [3.35],
  })
  for (const a of [4.79, 5.41]) {
    panel(a - 0.175, 1.54, a + 0.175, 3.18, 0.09, 0x776d56, 9.375)
    sashFrame(f, a - 0.22, 1.49, a + 0.22, 3.23, {
      stiles: [0.045, 0.06, 0.145, dark],
      rails: [0.05, 0.06, 0.145, dark], at: [1.49, 3.18], inset: 0.045,
    })
    box(a - 0.22, 1.25, 0.06, a + 0.22, 1.47, 0.1, frame)
  }
  const e = 5.09, z = 2.91, base = 3.78, pitch = (5.42 - base) / 2.14
  box(-0.06, -0.48, 0, 10.05, 1.08, 2.79, brick)
  for (let i = 0; i < 12; i++) {
    const y = 0.09 * i
    panel(-0.06, y, 10.05, y + 0.008, 2.798, 0xb18568)
    for (let j = 0; j < 39; j++) {
      const u = 0.26 * j + (i % 2) * 0.13
      panel(u, y + 0.008, u + 0.009, y + 0.09, 2.799, 0xab775b)
    }
  }
  box(-0.11, 1.08, 0, 10.1, 1.13, 2.83, honey)
  for (let i = 1; i <= 7; i++) {
    const z = 2.81 + i * 0.28, h = 1.13 * (8 - i) / 8
    box(4, -0.31, z - 0.28, 6.18, h - 0.04, z, brick)
    box(3.97, h - 0.04, z - 0.28, 6.21, h, z + 0.03, edge)
  }
  const back = [e, 5.42, 0], apex = [e, 5.42, z]
  for (const dir of [-1, 1]) {
    const a = e + 1.43 * dir, b = e + 2.14 * dir, end = dir < 0 ? -0.09 : 10.08
    box(a - 0.35, 0.3, 2.05, a + 0.35, 1.4, 2.8, brick)
    box(a - 0.28, 1.4, 2.09, a + 0.28, 3.56, 2.7, plaster)
    box(a - 0.32, 3.38, 2.05, a + 0.32, 3.57, 2.74, dark)
    const l = Math.min(a, end), r = Math.max(a, end)
    box(l, 1.13, 2.39, r, 1.93, 2.67, honey)
    box(l, 1.92, 2.36, r, 2.01, 2.7, frame)
    const outer = dir < 0 ? 0.22 : 9.8
    box(outer - 0.24, 1.13, 2.12, outer + 0.24, 3.6, 2.66, plaster)
    const joint = e + dir * 0.64
    roof([[joint, 4.93, 0], [b, base, z], [end, base, z], [end, 4.93, 0]])
    roof([back, apex, [b, base, z], [joint, 4.93, 0]])
    // Return the low edge of the verge to the recessed timbered field.
    face([[e, 5, z + 0.04], [b, base - 0.42, z + 0.04],
      [b, base - 0.42, 2.53], [e, 5, 2.53]], dark, 0, 0.65)
    face([[end, 4.93, 0], [end, base, z], [end, 3.54, z], [end, 3.54, 0]], frame)
  }
  face([[e - 2.14, base, 2.53], [e + 2.14, base, 2.53], [e, 5.42, 2.53]], honey)
  box(-0.09, 3.49, 0, 10.08, base, z, dark)
  // The sill of the timbered field sits well above the eaves, not on them.
  const beam = 4.16, half = (5.42 - beam) / pitch
  face([[e - 2.14, base, 2.69], [e + 2.14, base, 2.69],
    [e + half, beam, 2.69], [e - half, beam, 2.69]], frame)
  trimBands(f, e, e, [
    [3.49, 3.57, 1.76, 2.87, 2.94, frame],
    [3.615, 3.685, 1.76, 2.86, 2.99, edge],
    [beam - 0.055, beam, half, 2.51, 2.73, dark],
  ])
  verge(e, 5.42, e - 2.14, e + 2.14, z + 0.04, beam, 0.39, pitch, pitch, 0.42)
}
