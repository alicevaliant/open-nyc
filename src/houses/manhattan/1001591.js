import { rowFrame } from '../../row-frame.js'

const iron = 0xe2dacc, light = 0xf6f0df, reveal = 0x716963, stone = 0xb8ad9e
const brick = 0x98897e, slate = 0x63616a, pane = 0x344354, dark = 0x272328

// Keep the slight skew between the two frontage lines. The elevated middle
// section is a massing estimate, not a reconstruction of the mechanical plant.
function shell(batch, ring, f, { south, north, mid, step, shed, rib }) {
  const { face, box, length: w } = f
  const east = rowFrame(batch, ring[1], ring[2], -0.68)
  const [a, b, end] = ring
  const ux = b[0] - a[0], uz = b[1] - a[1]
  const skew = w * ((end[0] - b[0]) * ux + (end[1] - b[1]) * uz) / (ux * ux + uz * uz)
  const depth = Math.sqrt(east.length ** 2 - skew ** 2)
  const at = (x, y, d) => [x + skew * d / depth, y, -d]
  const offsets = [0, 8.1, 12, 33.5, 38, 40.5, depth]
  const heights = [south, 20.82, mid, step, 21.16, north]
  function cross(d, y, h) {
    face([at(0, y, d), at(w, y, d), at(w, h, d), at(0, h, d)], d === 0 ? stone : brick)
  }
  cross(0, -1.1, south)
  for (const [i, h] of heights.entries()) {
    const a = offsets[i], b = offsets[i + 1]
    for (const x of [0, w]) {
      face([at(x, -1.1, a), at(x, -1.1, b), at(x, h, b), at(x, h, a)], brick)
    }
    face([at(0, h, a), at(w, h, a), at(w, h, b), at(0, h, b)], slate, 5)
    cross(b, h, heights[i + 1] ?? -1.1)
  }
  box(0.75, mid - 0.1, -19.53, 2.97, shed, -12.76, brick)
  box(2.43, mid - 0.1, -23.78, 13.1, rib, -23.06, stone)
  // The nearest five stacks in deep shadow on Church. Stop where the
  // foreshortened return can no longer be separated into individual lights.
  for (const d of [7.23, 9.94, 14.08, 17.65, 20.96]) {
    for (const [y, h] of [[6.71, 9.24], [10.97, 13.2], [14.86, 17.11], [18.52, 20.43]]) {
      const l = d - 0.47, r = d + 0.47
      east.face([[l, y, 0.028], [r, y, 0.028], [r, h, 0.028], [l, h, 0.028]], pane, 9.375)
      east.box(l - 0.05, y - 0.088, 0, r + 0.05, y, 0.103, stone)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: w } = f
  shell(batch, ring, f, fit)
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  function shaft(x, y, h, radius, z) {
    function p(i, H) {
      const a = i * Math.PI / 5
      return [x + radius * Math.cos(a), H, z + radius * Math.sin(a)]
    }
    for (let i = 0; i < 5; i++) {
      face([p(i, y), p(i, h), p(i + 1, h), p(i + 1, y)], iron, 0, 1.08 - i * 0.074)
    }
    panel(x - radius, y, x + radius, h, z - 0.002, stone)
  }
  function arch(x, y, spring, radius, entry = false) {
    const left = x - radius, right = x + radius
    const n = entry ? 18 : 10, color = entry ? dark : pane, kind = entry ? 0 : 9.375
    const z = entry ? 0.045 : 0.055, lip = entry ? 0.437 : 0.297
    const arc = (i, t, depth) => {
      const a = i * Math.PI / n
      return [x + (radius + t) * Math.cos(a), spring + (radius + t) * Math.sin(a), depth]
    }
    panel(left, y, right, spring, z, color, kind)
    for (let i = 0; i < n; i++) {
      face([[x, spring, z], arc(i, 0, z), arc(i + 1, 0, z)], color, kind)
      const section = (r0, z0, r1, z1, tint) => {
        face([arc(i, r0, z0), arc(i + 1, r0, z0), arc(i + 1, r1, z1), arc(i, r1, z1)], tint)
      }
      section(0, z, 0, lip, reveal)
      section(0, lip, 0.113, lip, iron)
      section(0.113, lip, 0.138, lip + 0.058, stone)
      section(0.138, lip + 0.058, 0.181, lip + 0.058, light)
      section(0.181, lip + 0.058, 0.181, 0, stone)
    }
    for (const a of [left, right]) {
      face([[a, y, z], [a, spring, z], [a, spring, lip], [a, y, lip]], reveal)
    }
    const bar = spring - (entry ? 0.14 : 0.72)
    panel(left, bar - 0.043, right, bar + 0.043, z + 0.044, entry ? reveal : iron)
    if (!entry) {
      panel(x - 0.028, y, x + 0.028, spring + radius - 0.03, z + 0.052, iron)
      box(left - 0.041, y - 0.108, 0, right + 0.041, y, 0.36, light)
    }
  }
  // The paired colonnettes are set in front of narrow coursed piers.
  function pier(x, y, spring, outside) {
    const half = outside ? 0.19 : 0.282
    box(x - half, y - 0.326, 0, x + half, spring, 0.206, iron)
    for (const a of outside ? [x] : [x - 0.161, x + 0.161]) {
      shaft(a, y, spring - 0.164, 0.093, 0.204)
      box(a - 0.108, spring - 0.212, 0.15, a + 0.108, spring - 0.094, 0.333, stone)
    }
    box(x - half, y - 0.119, 0, x + half, y + 0.063, 0.342, iron)
    box(x - half - 0.03, spring - 0.099, -0.01, x + half + 0.03, spring, 0.373, light)
    box(x - half - 0.056, spring, -0.02, x + half + 0.056, spring + 0.062, 0.398, iron)
  }
  const c = w / 2, interval = (w - 0.45) / 8
  for (const [y, spring] of fit.rows) {
    for (let j = -4; j <= 4; j++) {
      pier(c + j * interval, y, spring, Math.abs(j) === 4)
      if (j < 4) arch(c + (j + 0.5) * interval, y, spring, 0.611)
    }
    for (let t = y + 0.2; t < spring - 0.18; t += 0.276) {
      for (const x of [0, w - 0.17]) panel(x, t, x + 0.17, t + 0.021, 0.211, reveal)
    }
    box(0, y - 0.387, 0, w, y - 0.296, 0.248, iron)
    for (const h of [spring + 0.826, spring + 1.013]) {
      box(0, h, -0.018, w, h + 0.104, 0.314, iron)
    }
    for (let i = 0; i < 25; i++) {
      const x = i * w / 25
      panel(x, spring + 0.935, x + w / 25 - 0.02, spring + 1.008, 0.249, stone)
    }
  }
  // The photographed display bays stay unlettered. No shop signs or tenancy.
  box(0, 5.31, 0, w, 6.201, 0.307, iron)
  box(0, 5.224, 0, w, 5.31, 0.386, light)
  for (let i = -4; i <= 4; i++) {
    if (!i) continue
    const x = c + interval * i
    shaft(x, 0.221, 5.153, 0.181, 0.19)
    box(x - 0.213, 0, 0, x + 0.213, 0.242, 0.42, stone)
    box(x - 0.221, 5.101, 0, x + 0.221, 5.225, 0.436, iron)
    if (i === -1 || i === 4) continue
    const l = x + 0.161, r = x + interval - 0.161
    panel(l, 0.17, r, 5.21, 0.024, pane, 9.375)
    for (const y of [0.157, 2.392, 3.294, 4.473]) box(l, y, 0, r, y + 0.098, 0.146, iron)
  }
  arch(c, 0.054, 3.352, 1.405, true)
  for (const x of [c - 1.34, c + 1.34]) {
    panel(x - 0.055, 0.12, x + 0.055, 3.21, 0.131, 0x4a4040)
  }
  box(c - 1.347, 0.009, 0, c + 1.347, 0.097, 0.388, stone)
  for (const a of [c - 1.509, c + 1.509]) {
    box(a - 0.098, 0, 0, a + 0.098, 5.16, 0.453, iron)
    box(a - 0.13, 3.243, 0, a + 0.13, 3.379, 0.502, light)
  }
  box(c - 0.11, 4.729, 0, c + 0.11, 5.244, 0.53, light)
  // Oversailing cornice, clustered brackets and the inset pediment.
  for (const [y, h, d] of [[21.62, 22.44, 0.253], [22.41, 22.54, 0.491], [22.54, 22.79, 0.71]]) {
    box(-0.06, y, -0.26, w + 0.06, h, d, iron)
  }
  for (let i = -4; i <= 4; i++) {
    if (!i) continue
    const x = c + i * interval
    box(x - 0.122, 21.36, 0.155, x + 0.122, 22.41, 0.452, stone)
    box(x - 0.174, 21.94, 0.217, x + 0.174, 22.36, 0.556, iron)
    box(x - 0.195, 22.291, 0.223, x + 0.195, 22.456, 0.624, light)
  }
  const peak = 24.61
  for (const z of [0.14, -0.417]) face([[c - 3.84, 22.76, z], [c + 3.84, 22.76, z], [c, peak, z]], stone)
  for (const sign of [-1, 1]) {
    const a = c + sign * 3.84
    face([[a, 22.72, 0.59], [c, peak, 0.59], [c, peak, -0.417], [a, 22.72, -0.417]], slate)
    face([[a, 22.72, 0.59], [c, peak, 0.59], [c, peak - 0.187, 0.59], [a, 22.533, 0.59]], light)
    for (let i = 1; i < 10; i++) {
      const x = c + i * sign * 0.327, y = peak - i * 0.161
      box(x - 0.068, y - 0.28, 0.091, x + 0.068, y - 0.18, 0.42, iron)
    }
  }
  box(c - 1.49, 21.48, 0.194, c + 1.49, 22.86, 0.744, iron)
  face([[c - 1.51, 22.86, 0.734], [c + 1.51, 22.86, 0.734], [c, 23.331, 0.734]], stone)
  for (const y of [21.51, 22.36]) {
    for (let i = -5; i <= 5; i++) {
      const x = c + i * 0.242
      const h = y + (y > 22 ? (5 - Math.abs(i)) * 0.068 : 0)
      face([[x - 0.117, h, 0.799], [x, h + 0.115, 0.825], [x + 0.117, h, 0.799], [x, h - 0.099, 0.825]], light)
    }
  }
  for (const x of [c - 1.51, c + 1.51]) {
    box(x - 0.094, 21.36, 0.328, x + 0.094, 22.95, 0.801, light)
    face([[x, 22.75, 0.817], [c, 23.28, 0.817], [c, 23.46, 0.817], [x, 22.93, 0.817]], iron)
  }
}
