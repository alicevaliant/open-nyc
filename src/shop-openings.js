import { ORIGIN, TILE } from './geo.js'
import { wallStyle } from './facades.js'
import { rowFrame } from './row-frame.js'

// Global tile grid, left to right from the street. The Hudson wall continues
// well past this tenant and belongs to a merged shell, not just its tax lot.
export const fifth = {
  tile: '4824,6162',
  feature: 33645560,
  bin: 3021388,
  left: [3654, 10471],
  right: [3647, 10483],
  start: 0.1,
  width: 6.08,
  height: 3.55,
}
export const hudson = {
  tile: '4823,6158',
  feature: 33574390,
  left: [-488, -4257],
  right: [-495, -4198],
  start: 16.92,
  width: 9.48,
  height: 3.3,
}

// Keep the original roof, returns and party walls. Only split the street
// quad. Never cut a buffered copy or a changed edge on a refresh.
export function openingStudy(site) {
  const [tx, ty] = site.tile.split(',').map(Number)
  const at = (p, [x, z]) =>
    p.x + (tx - ORIGIN[0]) * 4096 === x && p.y + (ty - ORIGIN[1]) * 4096 === z
  return (feature, [ring], bin) => {
    if (feature.extent !== 4096 || feature.id !== site.feature || (site.bin && site.bin !== bin))
      return
    if (!ring.some((p, i) => i && at(ring[i - 1], site.right) && at(p, site.left))) return
    return (m, slot) => recess(m, slot, site)
  }
}

function recess(m, slot, site) {
  const first = m.buildings[slot + 2],
    end = m.buildings[slot + 3]
  const matches = (i, [x, z]) =>
    Math.abs(m.pos[i] - (x * TILE) / 4096) < 0.001 &&
    Math.abs(m.pos[i + 2] - (z * TILE) / 4096) < 0.001
  let cut = first
  for (; cut < end; cut += 3) {
    const a = m.indices[cut] * 3,
      b = m.indices[cut + 1] * 3
    if (m.pos[a + 1] < 0 && matches(a, site.right) && matches(b, site.left)) break
  }
  for (let k = first; k < end; k++) if (k < cut || k >= cut + 6) m.indices.push(m.indices[k])
  if (cut === end) return

  const { left, right, start, width, height } = site
  const { face, box, length } = rowFrame(m, left, right, -0.68)
  const r = m.indices[cut] * 3,
    l = m.indices[cut + 1] * 3,
    top = m.indices[cut + 2] * 3
  const bottom = m.pos[l + 1],
    roof = m.pos[top + 1]
  const color = (m.colors[l] << 16) | (m.colors[l + 1] << 8) | m.colors[l + 2]
  function point(x, y) {
    const t = x / length
    const mix = (a, b) => a + t * (b - a)
    const light =
      m.detail[l + 1] + ((m.detail[top + 1] - m.detail[l + 1]) * (y - bottom)) / (roof - bottom)
    return m.vertex(
      mix(m.pos[l], m.pos[r]),
      y,
      mix(m.pos[l + 2], m.pos[r + 2]),
      color,
      light,
      m.detail[l + 2],
      mix(m.detail[l], m.detail[r]),
    )
  }
  function wall(a, b, lo, hi) {
    m.quad(point(b, lo), point(a, lo), point(a, hi), point(b, hi))
  }
  wall(0, length, height - 0.68, roof)
  wall(0, start, bottom, height - 0.68)
  wall(start + width, length, bottom, height - 0.68)
  // Enclose the recess even beyond street detail range. The roof still
  // covers this whole footprint for selection and pedestrian collision.
  const stop = start + width
  const rim = (z) => [
    [start, -0.1, z],
    [stop, -0.1, z],
    [stop, height, z],
    [start, height, z],
  ]
  const back = rim(-2.85),
    front = rim(0)
  // The new upper quad starts above grade and is no longer eligible for
  // automatic trim. Build to the same pane centers and storey pitch as
  // the shell shader, including the rest of the shared Hudson frontage.
  const { style, pitch } = wallStyle(m.detail[l + 2])
  const bays = m.detail[l] - m.detail[r]
  const loft = style === 'loft'
  const stone = loft ? 0x876658 : 0xb29277
  if (bays > 0 && pitch > 0) {
    const bay = length / bays,
      pane = bay * (loft ? 0.33 : 0.255)
    for (let floor = 1; (floor + 1) * pitch < roof + 0.7; floor++) {
      const y = pitch * (floor + 0.21),
        h = pitch * (floor + 0.79)
      if (y < height + 0.14) continue
      for (let i = 0; i < bays; i++) {
        const x = bay * (i + 0.5),
          a = x - pane,
          b = x + pane
        box(a - 0.09, y - 0.1, 0, b + 0.09, y, 0.19, stone)
        if (loft) {
          // Thin steel casements, paired lights, an occasional vented unit.
          for (const u of [a, x, b]) box(u - 0.028, y, 0, u + 0.028, h, 0.065, 0x382f32)
          box(a, h - 0.42, 0.03, b, h - 0.37, 0.073, 0x382f32)
          if ((i * 3 + floor) % 7 === 0) {
            box(a + 0.07, y, 0, x - 0.08, y + 0.39, 0.4, 0x867b70)
            for (let t = 0; t < 5; t++) {
              const line = y + 0.05 + t * 0.064
              box(a + 0.13, line, 0.4, x - 0.16, line + 0.029, 0.42, 0x4a4643)
            }
          }
        } else {
          for (const u of [a - 0.048, b + 0.048]) box(u - 0.05, y, 0, u + 0.05, h, 0.11, stone)
          box(a - 0.14, h, 0, b + 0.14, h + 0.19, 0.21, stone)
          box(x - 0.12, h - 0.03, 0.19, x + 0.12, h + 0.24, 0.26, 0xcfb097)
        }
      }
    }
  }
  face(back, 0x211926)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([front[i], front[j], back[j], back[i]], [0x503435, 0x35222c, 0x291c21, 0x483032][i])
  }
}
