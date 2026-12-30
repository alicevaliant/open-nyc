import { rad } from './geo.js'

// Park Avenue at Grand Central, 14/4825/6157 (OpenStreetMap contributors,
// ODbL). The bridge ring is 11.96 × 116.49 m, not the generic 13 m road.
// Replace the four sheets together or not at all. The unraised approach
// continues to 632,3190; it still owns street layout and curb parking.
const plans = new Map([
  [12387000362, [800, 2861, 823, 2874, 698, 3099, 675, 3086, 800, 2861]],
  [9889564762, [686, 3092, 804, 2881]],
  [8720521062, [632, 3190, 686, 3092]],
  [9889564752, [754, 2818, 800, 2843, 805, 2847, 808, 2853, 808, 2859, 804, 2881]],
  [10377720112, [804, 2881, 820, 2864, 831, 2861, 840, 2863, 904, 2897, 912, 2898, 922, 2896, 931, 2892, 934, 2888]],
])
export function parkViaduct(features) {
  const matched = new Set()
  for (const f of features) {
    const plan = plans.get(f.id)
    if (!plan) continue
    if (f.extent !== 4096 || matched.has(f.id)) return
    if (f.id === 8720521062) {
      if (f.properties.brunnel || f.properties.layer || f.properties.class !== 'primary') return
    } else if (f.properties.brunnel !== 'bridge' || f.properties.layer !== 1) return
    const lines = f.loadGeometry()
    if (lines.length !== 1 || lines[0].length * 2 !== plan.length) return
    if (lines[0].some(({ x, y }, i) => x !== plan[2 * i] || y !== plan[2 * i + 1])) return
    matched.add(f.id)
  }
  if (matched.size !== plans.size) return
  matched.delete(8720521062)
  return { has: (id) => matched.has(id), draw }
}

// Same frame as terminal.js: east along the facade, south down Park.
// Heights are an inferred section, not a survey. Clear the balcony lip
// at 6.65, span the existing median shell (roof 3.7–4) and clear E 41st
// before descending to the surface carriageway. Trim and spacing illustrative.
const c = Math.cos(29.3 * rad),
  s = Math.sin(29.3 * rad)
const steel = 0x466461, lip = 0x82968c, shade = 0x293b3e, stone = 0xbaac99

function draw(m) {
  function vertex([x, d, y], color, light) {
    return m.vertex(2220.883 + x * c - d * s, y, -4263.443 + x * s + d * c, color, light)
  }
  function quad(points, color, light = 1) {
    m.quad(...points.map((p) => vertex(p, color, light)))
  }
  // Station: distance south, centre, half width, grade. The last section
  // narrows between the parked cars of the retained at-grade approach.
  const sections = [
    [0, 0.09, 5.98, 6.7],
    [4, 0.1, 5.98, 6.7],
    [31, 0.22, 5.98, 6.32],
    [89, 0.47, 5.98, 5.32],
    [111, 0.54, 5.98, 4.53],
    [116.1, 0.28, 4.8, 4.04],
    [166.74, 0.67, 4.8, -0.85],
  ]
  function strip(i, ramp) {
    const a = sections[i], b = sections[i + 1]
    function point(t, side, inset, height) {
      const at = (j) => a[j] + t * (b[j] - a[j])
      return [at(1) + side * (at(2) - inset), at(0), at(3) + height]
    }
    function row(t, h, inset = 0) {
      return [point(t, -1, inset, h), point(t, 1, inset, h)]
    }
    quad([...row(0, 0), ...row(1, 0).reverse()], 0x656564)
    if (!ramp) quad([...row(0, -0.48), ...row(1, -0.48).reverse()], shade, 0.7)
    for (const side of [-1, 1]) {
      const edge = (t, h, inset = 0) => point(t, side, inset, h)
      function rail(from, to, lo, hi, inset, color, light = 1) {
        quad([edge(from, lo, inset), edge(to, lo, inset), edge(to, hi, inset), edge(from, hi, inset)], color, light)
      }
      if (ramp) {
        const bottom = (t) => edge(t, -1.08 - edge(t, 0)[2])
        quad([bottom(0), bottom(1), edge(1, 0), edge(0, 0)], stone, side < 0 ? 0.78 : 0.9)
      } else {
        rail(0, 1, -0.48, 0, 0, steel)
        rail(0, 1, -0.54, -0.43, -0.025, lip)
      }
      rail(0, 1, 0, 0.29, 0, steel)
      rail(0, 1, 0.29, 0.37, 0, lip)
      rail(0, 1, 0.84, 1, 0, steel)
      quad([edge(0, 1), edge(1, 1), edge(1, 1, 0.22), edge(0, 1, 0.22)], lip)
      const n = Math.ceil((b[0] - a[0]) / 1.8)
      for (let j = 0; j < n; j++) rail(j / n, (j + 0.09) / n, 0.37, 0.84, 0, steel)
    }
    if (i === 2) {
      for (const t of [0, 1]) {
        const h = 3.62 - sections[i + t][3]
        quad([...row(t, -0.48, 0.2), ...row(t, h, 1.62).reverse()], steel, 0.74)
      }
    }
    if (!ramp && i > 0) {
      // Recessed transverse beams and the two flanged outer girders.
      const n = Math.ceil((b[0] - a[0]) / 3)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n
        quad([...row(t, -0.47, 0.22), ...row(t, -0.81, 0.22).reverse()], steel, 0.8)
      }
      for (const side of [-1, 1]) {
        const step = (t, inset, h) => point(t, side, inset, h)
        function bottom(t) {
          // The bearing sits inside the existing median shell footprint.
          if (i === 2) return 3.62 - step(t, 0, 0)[2]
          const u = i === 1 ? t : 1 - t
          return -0.86 - (i === 1 ? 1.04 : 0.51) * (2 * u - 1) ** 2
        }
        const pieces = i === 2 ? 1 : 12
        for (let j = 0; j < pieces; j++) {
          const p = j / pieces, q = (j + 1) / pieces, inset = i === 2 ? 1.62 : 0.25
          const foot = (t, d = 0) => step(t, inset + d, bottom(t))
          quad([step(p, inset, -0.48), step(q, inset, -0.48), foot(q), foot(p)], steel, 0.8)
          quad([foot(p, -0.13), foot(q, -0.13), foot(q, 0.13), foot(p, 0.13)], lip)
        }
      }
    }
  }
  for (let i = 4; i < 6; i++) strip(i, true)
  const [d, x, w, y] = sections[4]
  quad([[x - w, d, -1.1], [x + w, d, -1.1], [x + w, d, y - 0.48], [x - w, d, y - 0.48]], stone)
  // Close the paving seam between the E 41st sidewalk foundation and the
  // retaining wall, tucked under the adjoining curbs and the ramp head.
  quad([[-2, 108, -0.76], [3, 108, -0.76], [3, 111.1, -0.76], [-2, 111.1, -0.76]], stone)
  const upperStart = m.pos.length / 3
  for (let i = 0; i < 4; i++) strip(i, false)
  // Both branches turn inside the terminal shell. Preserve their mapped
  // joins to the untouched loop at y=1.5, not a step at the front door.
  function fork(rows) {
    for (let i = 1; i < rows.length; i++) {
      const pair = ([x, d, u, v, h]) => [[x, d, h], [u, v, h]]
      quad([...pair(rows[i - 1]), ...pair(rows[i]).reverse()], 0x656564)
    }
  }
  fork([
    [0.09, 0, -5.89, 0, 6.7],
    [-3.3, -9.1, -6, -2.9, 5.65],
    [-9.88, -10.43, -9.88, -4.43, 5.05],
    [-33.2129, -13.5995, -33.932, -0.6194, 1.5],
  ])
  fork([
    [0.09, 0, 6.07, 0, 6.7],
    [3.1, -9.1, 6, -2.9, 6.02],
    [10.34, -11.4, 10.34, -5.4, 5.58],
    [43.13, -12.15, 43.13, -6.15, 2.8],
    [46.477, -19.3092, 59.4768, -19.3896, 1.5],
  ])
  return upperStart
}
