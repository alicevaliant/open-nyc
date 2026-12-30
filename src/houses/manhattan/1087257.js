import { rowFrame } from '../../row-frame.js'

// Former Washington Square United Methodist Church; x runs across both
// projecting bays. Relief is measured from their faces, not the nave wall.
const stone = 0xc7c2b2, light = 0xe0dac8, joint = 0x998f80, shade = 0x675f56
const slate = 0x575658, glass = 0x344558, lead = 0x757d81, iron = 0x302f30

export function draw(batch, { ring }) {
  const { box, face } = rowFrame(batch, ring[0], ring[5], -0.68)
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  function band(x, y, a, b, width, z, color) {
    const t = width / (2 * Math.hypot(a - x, b - y)), dx = (b - y) * t, dy = (x - a) * t
    face([[x - dx, y - dy, z], [x + dx, y + dy, z], [a + dx, b + dy, z], [a - dx, b - dy, z]], color)
  }
  function arc(x, y, w, h, z, color, trim, whole = false) {
    const n = whole ? 24 : 16
    function point(i, t) {
      const a = i * Math.PI * (whole ? 2 : 1) / n
      return [x + (w + t) * Math.cos(a), y + (h + t) * Math.sin(a), z]
    }
    for (let i = 0; i < n; i++) {
      const a = point(i, 0), b = point(i + 1, 0)
      if (color) face([[x, y, z], a, b], color, color === glass ? 9.375 : 0)
      if (trim) face([a, b, point(i + 1, trim), point(i, trim)], light)
    }
  }
  function stones(l, r, y, h, z) {
    for (let j = 0; y + j * 0.68 < h; j++) {
      const bottom = y + j * 0.68
      panel(l, bottom, r, bottom + 0.016, z, 0xaca494)
      for (let x = l + (j % 2 ? 0.76 : 1.52); x < r - 0.02; x += 1.52)
        panel(x, bottom + 0.016, x + 0.013, Math.min(h, bottom + 0.68), z, 0xb5ad9e)
    }
  }

  // The side ridges stop short of the lower block at the rear.
  box(0, -0.46, -21.1, 17.7, 15.75, -1.2, stone)
  box(0.06, -0.45, -26.88, 17.72, 13.16, -21.09, 0x9a8170)
  box(3.73, -0.44, -28.46, 14.13, 13.09, -26.86, 0x938377)
  for (const [edge, height] of [[0, 16.01], [17.7, 15.75]]) {
    const ridge = z => [8.62, 20.47, z], eave = z => [edge, height, z]
    face([ridge(-21.1), ridge(-1.2), eave(-1.2), eave(-21.1)], slate)
    face([eave(-21.1), eave(-1.2), [edge, 15.7, -1.2], [edge, 15.7, -21.1]], joint)
    for (const z of [-21.1, -1.2])
      face([eave(z), ridge(z), [8.62, 15.75, z], [edge, 15.7, z]], stone)
  }
  const apex = 8.88
  for (const side of [-1, 1]) {
    const end = apex + 5.24 * side
    for (const z of [-1.18, -0.84])
      face([[apex, 21.29, z], [end, 18.12, z], [end, 15.62, z], [apex, 15.62, z]], stone)
    face([[apex, 21.29, -1.18], [end, 18.12, -1.18], [end, 18.12, -0.84], [apex, 21.29, -0.84]], joint)
    band(apex, 21.24, end, 18.07, 0.21, -0.81, light)
    band(apex, 20.91, end, 17.74, 0.13, -0.8, joint)
  }
  stones(3.65, 13.45, 0.52, 15.5, -1.18)
  box(3.4, 6.35, -1.24, 13.7, 6.61, -0.91, joint)
  box(3.4, 6.61, -1.24, 13.7, 6.73, -0.85, light)

  function window(x, y, w, spring, crown, z, panes) {
    panel(x - w, y, x + w, spring, z, glass, 9.375)
    arc(x, spring, w, crown - spring, z, glass, 0.1)
    arc(x, spring, w + 0.1, crown - spring + 0.1, z + 0.02, null, 0.08)
    box(x - w - 0.16, y - 0.13, z - 0.09, x + w + 0.16, y, z + 0.18, joint)
    for (let i = 0; i <= panes; i++) {
      const a = x - w + 2 * w * i / panes
      box(a - 0.035, y, z - 0.02, a + 0.035, spring, z + 0.074, i % panes ? lead : light)
    }
    for (let h = y + 0.76; h < spring; h += 0.76) panel(x - w, h, x + w, h + 0.04, z + 0.03, lead)
    for (let i = 0; i < panes; i++) {
      const a = x - w + (2 * i + 1) * w / panes
      arc(a, spring, w / panes - 0.028, 0.57, z + 0.045, null, 0.05)
    }
  }
  window(apex, 7.7, 2.05, 13.21, 16.32, -1.135, 4)
  for (const [dx, y, r] of [[-0.94, 14.21, 0.7], [0.94, 14.21, 0.7], [0, 15.31, 0.75]]) {
    arc(apex + dx, y, r, r, -1.04, null, 0.068, true)
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4
      arc(apex + dx + 0.39 * Math.sin(a), y + 0.39 * Math.cos(a), 0.224, 0.224, -1.02, null, 0.042, true)
    }
  }

  function door(x, base, spring, w, z, steps) {
    const rise = w * 1.32
    panel(x - w, base, x + w, spring, z, 0x343131)
    arc(x, spring, w, rise, z, 0x353539, 0.08)
    for (let i = 0; i < steps; i++) {
      const d = z + 0.09 + i * 0.106, r = w + 0.08 + 0.106 * i
      const point = (j, depth) => [x + r * Math.cos(j * Math.PI / 16), spring + (rise + r - w) * Math.sin(j * Math.PI / 16), depth]
      for (let j = 0; j < 16; j++) face([point(j, d - 0.105), point(j + 1, d - 0.105), point(j + 1, d), point(j, d)], shade)
      arc(x, spring, r, rise + r - w, d, null, 0.107)
      for (const s of [-1, 1]) {
        const a = x + s * (r + 0.053)
        box(a - 0.053, base, z - 0.06, a + 0.053, spring, d, i % 2 ? stone : joint)
      }
    }
    for (const s of [-1, 1]) {
      const a = x + s * w * 0.44
      box(a - 0.418 * w, base, z, a + 0.418 * w, spring - 0.15, z + 0.04, 0x812628)
      for (const h of [base + 0.22, spring - 0.84])
        panel(a - w * 0.32, h, a + w * 0.32, h + 0.54, z + 0.065, 0x681f20)
      box(a - s * 0.23 - 0.026, base + 0.78, z, a - s * 0.23 + 0.026, base + 1.14, z + 0.1, 0xb2945e)
    }
    for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) band(x, spring, x + w * Math.sin(t), spring + rise * Math.cos(t), 0.044, z + 0.04, lead)
  }
  for (const x of [1.86, 15.5]) {
    const l = x < 5 ? 0 : 13.4, r = x < 5 ? 3.68 : 17.7
    box(l, -0.45, -1.32, r, 19.12, -0.15, stone)
    stones(l, r, 0.52, 18.5, -0.13)
    for (const [a, b] of [[l, x - 1.12], [x + 1.12, r]]) {
      box(a, 0.31, -0.18, b, 0.42, 0.07, joint)
      box(a, 0.42, -0.2, b, 0.55, 0.115, light)
    }
    for (const y of [6.5, 15.73, 18.61, 19.06]) {
      box(l, y - 0.11, -1.24, r, y, 0.07, joint)
      box(l, y, -1.27, r, y + 0.13, 0.115, light)
    }
    door(x, 0, 2.54, 0.83, -0.11, 2)
    arc(x, 5.07, 0.52, 0.52, -0.06, glass, 0.11, true)
    arc(x, 5.07, 0.66, 0.66, -0.025, null, 0.057, true)
    window(x, 8.53, 0.55, 13.58, 14.48, -0.07, 2)
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.425
      panel(a - 0.13, 15.12, a + 0.13, 15.49, -0.075, joint)
      arc(a, 15.49, 0.13, 0.155, -0.075, joint, 0.044)
    }
  }
  // Two pairs of staged buttresses run up past the cornice into spires.
  for (const x of [0.2, 3.53, 13.44, 17.26]) {
    for (const [y, h, w, d] of [[-0.48, 5.3, 0.59, 0.74], [5.3, 12.31, 0.485, 0.58], [12.31, 19.18, 0.412, 0.45], [19.18, 21.52, 0.36, 0.36]]) {
      box(x - w, y, -0.69, x + w, h, d, stone)
      for (const t of [0, 0.21]) box(x - w - 0.052, h - 0.105 - t, -0.71, x + w + 0.052, h - t, d + 0.057, light)
      for (let j = y + 0.7; j < h - 0.36; j += 0.7) panel(x - w, j, x + w, j + 0.018, d + 0.014, 0xb0a897)
      if (y < 0) {
        box(x - w - 0.07, 0.09, -0.73, x + w + 0.07, 0.52, d + 0.09, joint)
        arc(x, 4.32, 0.27, 0.35, d + 0.025, joint, 0.062)
        for (const s of [-1, 1]) band(x, 4.61, x + s * 0.32, 4.15, 0.055, d + 0.042, light)
      }
    }
    for (let j = 0; j < 8; j++) {
      const pt = i => [x + 0.44 * Math.cos(i * Math.PI / 4), 21.52, -0.1 + 0.5 * Math.sin(i * Math.PI / 4)]
      face([pt(j), pt(j + 1), [x, 24.04, -0.1]], j % 2 ? stone : joint)
    }
  }

  // Projecting gabled hood above the recessed central doors.
  door(apex, 1.64, 4.38, 1.08, -1.09, 6)
  for (const s of [-1, 1]) {
    const x = apex + 2.03 * s
    box(x - 0.29, 1.62, -1.25, x + 0.29, 7.48, -0.26, stone)
    face([[apex, 8.99, -0.43], [x, 6.31, -0.43], [x, 5.73, -0.43], [apex, 6.62, -0.43]], stone)
    face([[apex, 8.99, -0.43], [x, 6.31, -0.43], [x, 6.31, -1.2], [apex, 8.99, -1.2]], joint)
    band(apex, 8.99, x, 6.31, 0.16, -0.35, light)
    for (let i = 1; i <= 5; i++) {
      const a = apex + s * i * 0.309, y = 8.43 - i * 0.399
      panel(a - 0.09, y - 0.33, a + 0.09, y, -0.39, shade)
      arc(a, y, 0.09, 0.12, -0.39, shade, 0.037)
    }
  }
  arc(apex, 7.31, 0.27, 0.27, -0.35, joint, 0.077, true)
  for (let i = 0; i < 10; i++) {
    const d = 0.02 + i * 0.283, y = (10 - i) * 0.164
    box(6.58, -0.38, i ? d - 0.29 : -1.2, 11.18, y, d, i % 2 ? 0xb0a292 : 0xa79d8f)
    for (const x of [6.71, apex, 11.05]) box(x - 0.026, y - 0.024, d - 0.09, x + 0.026, y + 1, d - 0.036, iron)
  }
  for (const x of [6.71, apex, 11.05]) for (const y of [1.97, 2.67]) {
    const p = (d, h) => [x, y - d * 0.58 + h, d]
    for (const s of [-0.035, 0.035]) face([p(0, 0), p(2.53, 0), p(2.53, 0.07), p(0, 0.07)].map(([a,b,c]) => [a+s,b,c]), iron)
    face([[x - 0.035, y + 0.07, 0], [x + 0.035, y + 0.07, 0], [x + 0.035, y - 1.397, 2.53], [x - 0.035, y - 1.397, 2.53]], iron)
  }
}
