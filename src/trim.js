// Decorative geometry projected in front of the wall; the tile still owns the building shell.
import { footing } from './grade.js'
const sidewalk = -0.68
const signTop = 3.6
const palettes = {
  lobby: [0xcac0ad, 0x796956],
  shop: [0xd3b697, 0x805443],
  loft: [0xbb9076, 0x916c52],
  glass: [0x697f82, 0x385657],
  row: [0xc69372, 0x9c6850],
}
const canvas = [
  [0x416857, 0xc5bf92], // faded bottle green
  [0x854740, 0xd1bb97], // oxblood
  [0x4d6578, 0xc3c5b5], // storm blue
]
const iron = 0x333a39

function mix(a, b, t) {
  let result = 0
  for (const shift of [0, 8, 16]) {
    result |= Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t) << shift
  }
  return result
}

// The shell still supplies the windows, transom and night light. Keep the
// stones around the opening, including on short stories with little headroom.
function surround({ box, front, quad, masonry, shade, light }, entry, jamb, sill, head, arch, accent) {
  for (const side of [-1, 1]) {
    const u = entry + side * (jamb + 0.14)
    box(u - 0.08, u + 0.08, sill, head, 0.021, 0.179, masonry)
    front(u - 0.034, u + 0.034, sill + 0.3, head - 0.18, 0.185, shade)
    box(u - 0.11, u + 0.11, sill, sill + 0.29, 0.019, 0.215, shade)
    box(u - 0.128, u + 0.128, head - 0.17, head, 0.019, 0.238, masonry)
  }
  if (accent === 2) return // The Greek Revival entablature is already in place.
  if (!arch) {
    const half = jamb + 0.29
    box(entry - half, entry + half, head + 0.12, head + 0.23, 0.019, 0.305, masonry)
    if (accent === 1) {
      for (const i of [-1, 0, 1]) {
        const u = entry + i * 0.16
        front(u - 0.062, u + 0.062, head - 0.05, head + (i ? 0.225 : 0.26), 0.312, 0xc39a5d)
      }
    }
    return
  }
  // Nine radiating voussoirs, including a proud keystone. The soffit
  // follows the inner curve rather than hanging a flat arch in midair.
  const rise = Math.min(0.44, (head - sill) * 0.17)
  for (let i = 0; i < 9; i++) {
    const key = i === 4
    const d = key ? 0.32 : 0.266
    function point(j, outer, depth = d) {
      const t = (2 * j - 9) / 9
      return [
        entry + t * (jamb + (outer ? 0.24 : -0.04)),
        head + (outer ? (key ? 0.25 : 0.19) : -0.028) - rise * t * t,
        depth,
      ]
    }
    quad(
      [point(i + 1, false), point(i, false), point(i, true), point(i + 1, true)],
      key ? shade : masonry,
      light * (i % 2 ? 0.89 : 1),
    )
    quad(
      [point(i, false, 0.022), point(i + 1, false, 0.022), point(i + 1, false), point(i, false)],
      shade,
      0.64,
    )
  }
}

// A shallow light well above the uncut sidewalk. Its split sash, black
// grate and slender pickets remain separate when seen obliquely on foot.
function areaway({ front, top, quad, box, shade, light }, a, b, height, spikes, count) {
  const mid = (a + b) / 2
  const gap = Math.min(0.55, (b - a) * 0.36)
  const curb = sidewalk + 0.13
  const rail = sidewalk + 0.89
  front(mid - gap, mid + gap, curb, height, 0.034, iron)
  for (const side of [-1, 1]) {
    const u = mid + side * gap * 0.5
    front(u - gap * 0.43, u + gap * 0.43, curb + 0.04, height - 0.035, 0.051, 0x536060)
  }
  top(a, b, sidewalk + 0.044, 0.025, 0.87, 0x1b2224, 0.74)
  for (let i = 1; i <= 4; i++) top(a, b, sidewalk + 0.054, i * 0.17, i * 0.17 + 0.04, iron, 0.91)
  box(a, b, sidewalk, curb, 0.85, 1.04, shade)
  front(a, b, rail - 0.048, rail, 0.96, iron)
  top(a, b, rail, 0.91, 0.96, iron)
  front(a, b, rail - 0.18, rail - 0.15, 0.96, iron)
  for (const u of [a + 0.04, b - 0.04]) {
    box(u - 0.037, u + 0.037, curb, rail + 0.08, 0.9, 0.985, iron)
    top(u - 0.053, u + 0.053, rail + 0.083, 0.889, 0.996, iron)
  }
  for (let i = 1; i < count; i++) {
    const u = a + 0.04 + ((b - a - 0.08) * i) / count
    front(u - 0.016, u + 0.016, curb, rail - 0.01, 0.933, iron)
    if (spikes && i % 2) {
      quad(
        [
          [u, rail, 0.938],
          [u - 0.045, rail + 0.06, 0.938],
          [u, rail + 0.16, 0.938],
          [u + 0.045, rail + 0.06, 0.938],
        ],
        iron,
        light,
      )
    }
  }
}

// Reserve the entire run before drawing. A landing has a rear walk and
// two end pads, leaving a real stair opening between the pads.
export function fireEscape({ at, top, quad, front, light }, a, b, floors) {
  const left = a + 0.76,
    right = b - 0.76
  function diagonal(u, v, l, h, width, d) {
    quad(
      [
        [u, l, d],
        [v, h, d],
        [v, h + width, d],
        [u, l + width, d],
      ],
      iron,
      light,
    )
  }
  for (let f = 1; f < floors; f++) {
    const y = at(f, 0.18)
    top(a, b, y, 0.024, 0.49, iron, 0.84)
    top(a, left, y, 0.49, 1.08, iron, 0.84)
    top(right, b, y, 0.49, 1.08, iron, 0.84)
    front(a, b, y - 0.1, y, 1.08, iron)
    front(a, b, y + 0.78, y + 0.84, 1.08, iron)
    front(a, b, y + 0.53, y + 0.56, 1.08, iron)
    for (let i = 0; i <= 10; i++) {
      const u = a + 0.03 + ((b - a - 0.06) * i) / 10
      front(u - 0.023, u + 0.023, y, y + 0.79, 1.055, iron)
    }
    for (const u of [a, b]) {
      quad(
        [
          [u, y + 0.78, 0.022],
          [u, y + 0.78, 1.08],
          [u, y + 0.84, 1.08],
          [u, y + 0.84, 0.022],
        ],
        iron,
        light,
      )
      quad(
        [
          [u, y - 0.68, 0.022],
          [u, y - 0.58, 0.022],
          [u, y, 1.08],
          [u, y - 0.1, 1.08],
        ],
        iron,
        light,
      )
    }
    if (f === 1) {
      // Raised drop ladder, above pedestrians and off the lobby door axis.
      const low = y - 0.94
      for (const u of [a + 0.1, a + 0.64]) front(u - 0.025, u + 0.025, low, y + 0.8, 1.14, iron)
      for (let i = 0; i < 6; i++)
        front(a + 0.1, a + 0.64, low + 0.1 + i * 0.29, low + 0.14 + i * 0.29, 1.13, iron)
      continue
    }
    const [u, v] = f % 2 ? [left, right] : [right, left]
    const lo = at(f - 1, 0.18)
    for (const d of [0.5, 1]) diagonal(u, v, lo - 0.085, y - 0.085, 0.085, d)
    diagonal(u, v, lo + 0.68, y + 0.68, 0.05, 1)
    for (let j = 1; j <= 9; j++) {
      const x = u + ((v - u) * j) / 10
      top(x - 0.102, x + 0.102, lo + ((y - lo) * j) / 10, 0.5, 1, iron, 0.88)
    }
  }
}

function hood({ front, top, quad, light, masonry, shade }, a, b, y, keystone) {
  top(a, b, y, 0.021, 0.148, shade, 0.55)
  front(a, b, y, y + 0.155, 0.148, masonry)
  top(a - 0.046, b + 0.046, y + 0.196, 0.021, 0.223, masonry)
  front(a - 0.046, b + 0.046, y + 0.155, y + 0.196, 0.223, shade)
  if (keystone) {
    const mid = (a + b) / 2
    quad(
      [
        [mid + 0.08, y - 0.045, 0.238],
        [mid - 0.08, y - 0.045, 0.238],
        [mid - 0.15, y + 0.24, 0.238],
        [mid + 0.15, y + 0.24, 0.238],
      ],
      masonry,
      light * 1.17,
    )
  }
}

// Returns triangles appended, including when the remaining budget is too small for the next part.
export function trim(m, wall, budget) {
  const { x, z, dx, dz, length, height, bays, floors, style, color } = wall
  if (!(budget >= 2) || !Object.hasOwn(palettes, style)) return 0
  const bay = length / bays,
    story = (height - sidewalk) / floors
  const seed = Math.abs(Math.imul(Math.round(x * 8), 214013) ^ Math.imul(Math.round(z * 8), 2531011))
  const [stone, base] = palettes[style]
  // Save triangles for the next frontage when the hardware is too small to see.
  const close = (wall.distance ?? 0) < 40
  const finish = wall.finish || 0
  const accent = (finish >> 3) & 3
  const masonry =
    finish >= 64
      ? 0xe8ddc5
      : finish >= 32
        ? 0xa6785e
        : color == null || style === 'glass'
          ? stone
          : mix(stone, color, 0.62)
  const shade = color == null || style === 'glass' ? base : mix(base, color, 0.28)
  const sun = -dz * 0.86 - dx * 0.51
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  let used = 0
  function quad(points, tint, exposure) {
    if (used + 2 > budget) return
    m.quad(
      ...points.map(([u, y, n]) =>
        m.vertex(x + dx * u + dz * n, y, z + dz * u - dx * n, tint, exposure, 0),
      ),
    )
    used += 2
  }
  // Local coordinates (along, up, out) are left-handed. Wind outer faces accordingly.
  function front(a, b, l, h, d, tint, exposure = light) {
    quad(
      [
        [b, l, d],
        [a, l, d],
        [a, h, d],
        [b, h, d],
      ],
      tint,
      exposure,
    )
  }
  function top(a, b, y, c, d, tint, exposure = 1.04) {
    quad(
      [
        [a, y, c],
        [b, y, c],
        [b, y, d],
        [a, y, d],
      ],
      tint,
      exposure,
    )
  }
  function upright(a, b, l, h, c, d, tint) {
    front(a, b, l, h, d, tint)
    quad(
      [
        [a, l, d],
        [a, l, c],
        [a, h, c],
        [a, h, d],
      ],
      tint,
      0.78 - dx * 0.13 + dz * 0.08,
    )
    quad(
      [
        [b, l, c],
        [b, l, d],
        [b, h, d],
        [b, h, c],
      ],
      tint,
      0.78 + dx * 0.13 - dz * 0.08,
    )
  }
  function box(a, b, l, h, c, d, tint) {
    if (used + 10 > budget) return
    // Sink every ground-bearing box through the lowest possible setback,
    // including the bottom riser, areaway curb and door jambs.
    if (l === sidewalk) l = footing
    upright(a, b, l, h, c, d, tint)
    top(a, b, h, c, d, tint)
    quad(
      [
        [a, l, d],
        [b, l, d],
        [b, l, c],
        [a, l, c],
      ],
      tint,
      0.54,
    )
  }
  function at(floor, part) {
    return sidewalk + (floor + part) * story
  }

  // Do not let a generated canopy stick through a fitted display on the
  // same plane. Preserve adjacent unclaimed bays on a long shared wall.
  function covered(a, b) {
    return wall.signs?.some(([sx, sz, , width]) => {
      const u = sx - x,
        v = sz - z
      if (Math.abs(u * dz - v * dx) > 0.08) return false
      const along = u * dx + v * dz
      return along + width / 2 > a && along - width / 2 < b
    })
  }
  // A mapped display takes precedence over a guessed residential entrance.
  const signed = covered(0, length)
  if ((style === 'row' || style === 'lobby') && signed) return 0
  if (style === 'row') {
    // Four sandstone treads leading to the first-bay door, with thin iron handrails.
    const center = bay / 2,
      half = Math.min(0.82, bay * 0.42)
    const a = center - half,
      b = center + half
    for (let i = 0; i < 4 && used + 10 <= budget; i++) {
      const y = sidewalk + i * 0.14,
        d = 1.22 - i * 0.28
      box(a, b, y, y + 0.14, 0.018, d, i % 2 ? masonry : shade)
    }
    // Prioritize both handrails and the door surround over extra ironwork.
    const spindles = close && used + 2 * (12 + 6) + 30 <= budget
    for (const u of [a + 0.07, b - 0.07]) {
      if (used + 12 > budget) break
      box(u - 0.025, u + 0.025, sidewalk + 0.14, sidewalk + 0.89, 1.115, 1.17, iron)
      quad(
        [
          [u, sidewalk + 0.84, 1.17],
          [u, sidewalk + 1.27, 0.05],
          [u, sidewalk + 1.33, 0.05],
          [u, sidewalk + 0.9, 1.17],
        ],
        iron,
        0.83,
      )
      if (spindles) {
        // One iron spindle on each remaining tread, up to the sloped rail.
        for (let i = 1; i <= 3; i++) {
          const d = 1.14 - i * 0.28
          const foot = sidewalk + (i + 1) * 0.14
          const tip = sidewalk + 0.87 + i * 0.1075
          quad(
            [
              [u, foot, d - 0.018],
              [u, foot, d + 0.018],
              [u, tip, d + 0.018],
              [u, tip, d - 0.018],
            ],
            iron,
            light,
          )
        }
      }
    }
  } else if (style === 'shop') {
    const count = Math.min(3, Math.max(1, Math.round(length / 5.1)))
    const width = Math.min(length / count - 0.54, 5.15)
    const y = at(0, 0.96),
      d = 1.02
    const [cloth, stripe] = canvas[seed % canvas.length]
    if (used + 28 > budget) return used
    for (let i = 0; i < count && used + 28 <= budget; i++) {
      const a = ((i + 0.5) * length) / count - width / 2,
        b = a + width
      if (signed && covered(a, b)) continue
      for (let j = 0; j < 7; j++) {
        const u = a + (width * j) / 7,
          v = a + (width * (j + 1)) / 7
        const tint = j % 2 ? stripe : cloth
        quad(
          [
            [u, y, 0.03],
            [v, y, 0.03],
            [v, y - 0.38, d],
            [u, y - 0.38, d],
          ],
          tint,
          1.05,
        )
        front(u, v, y - 0.56, y - 0.38, d, tint)
      }
      if (used + 4 <= budget) {
        quad(
          [
            [a, y, 0.03],
            [a, y - 0.38, d],
            [a, y - 0.53, d],
            [a, y - 0.06, 0.03],
          ],
          cloth,
          0.75,
        )
        quad(
          [
            [b, y, 0.03],
            [b, y - 0.06, 0.03],
            [b, y - 0.53, d],
            [b, y - 0.38, d],
          ],
          cloth,
          0.86,
        )
      }
    }
  } else if (style === 'glass' && !signed) {
    const half = Math.min(length / 2 - 0.35, Math.max(1.55, bay * 0.84))
    const a = length / 2 - half,
      b = length / 2 + half,
      y = at(0, 0.9)
    if (used + 10 > budget) return used
    box(a, b, y, y + 0.11, 0.018, 1.24, shade)
    for (let j = 0; j < 3; j++) {
      const u = a + ((b - a) * j) / 3,
        v = a + ((b - a) * (j + 1)) / 3
      top(u + 0.05, v - 0.05, y + 0.12, 0.08, 1.12, masonry)
      // Underside light inset; its warm tint reads against the shaded soffit.
      quad(
        [
          [u + 0.2, y - 0.01, 0.72],
          [v - 0.2, y - 0.01, 0.72],
          [v - 0.2, y - 0.01, 0.65],
          [u + 0.2, y - 0.01, 0.65],
        ],
        0xe1d6b1,
        0.98,
      )
    }
    for (const u of [a + 0.13, b - 0.13])
      quad(
        [
          [u, y + 0.12, 1.15],
          [u, y + 0.58, 0.035],
          [u, y + 0.62, 0.035],
          [u, y + 0.16, 1.15],
        ],
        shade,
        light,
      )
  }

  // Brass reveals and a projecting lintel mark the actual doorway, even
  // on a long facade. Keep the stoop entrance centered on the first bay.
  const row = style === 'row'
  const entry = row ? bay / 2 : length / 2
  const jamb = (row ? 0.24 : 0.33) * bay
  const sill = sidewalk + (row ? 0.56 : 0)
  const head = sidewalk + Math.min(story * 0.88, row ? 3.71 : 3.15)
  if (used + 30 <= budget) {
    for (const side of [-1, 1]) {
      const u = entry + side * jamb
      box(u - 0.055, u + 0.055, sill, head, 0.022, 0.147, row ? masonry : iron)
    }
    box(
      entry - jamb - 0.13,
      entry + jamb + 0.13,
      head,
      head + 0.12,
      0.021,
      0.24,
      row ? masonry : 0xb8996b,
    )
  }
  if (close && (row || style === 'lobby') && used + 32 <= budget) {
    // Follow paint.js's transom and paired pulls, leaving the lit glass exposed.
    const rail = sill + Math.min(2.21, (head - sill) * 0.79)
    const brass = 0xd6ad67
    const wood = seed % 2 ? 0x743d31 : 0x28564f
    const frame = row ? wood : iron
    box(entry - jamb, entry + jamb, rail - 0.033, rail + 0.033, 0.018, 0.09, frame)
    front(entry - 0.036, entry + 0.036, sill, head, 0.048, frame)
    for (const side of [-1, 1]) {
      const u = entry + side * bay * 0.065
      const w = bay * 0.012
      box(u - w, u + w, sill + 0.85, sill + 1.35, 0.018, 0.115, brass)
    }
    if (row && used + 18 <= budget) {
      // Raised timber panels with a recessed border and one brass letter slot.
      front(entry - jamb, entry + jamb, sill, sill + 0.86, 0.026, wood)
      for (const side of [-1, 1]) {
        const u = entry + side * bay * 0.108
        const w = bay * 0.076
        front(u - w, u + w, sill + 0.1, sill + 0.77, 0.04, wood, light * 0.48)
        front(u - w + 0.035, u + w - 0.035, sill + 0.14, sill + 0.73, 0.058, wood)
        top(u - w + 0.035, u + w - 0.035, sill + 0.73, 0.04, 0.058, wood)
      }
      const slot = entry - bay * 0.108
      front(slot - 0.13, slot + 0.13, sill + 0.56, sill + 0.64, 0.072, brass)
      front(slot - 0.11, slot + 0.11, sill + 0.58, sill + 0.61, 0.082, iron)
    } else if (!row && used + 32 <= budget) {
      // Kick plates and a bank of buzzers mounted on the outer jamb.
      for (const side of [-1, 1]) {
        const u = entry + side * jamb * 0.5
        const w = jamb * 0.5 - 0.05
        front(u - w, u + w, sill + 0.02, sill + 0.19, 0.045, 0x967449)
      }
      const u = entry - jamb
      box(u - 0.1, u + 0.1, sill + 1.02, sill + 1.47, 0.14, 0.21, 0xa9a392)
      front(u - 0.075, u + 0.075, sill + 1.34, sill + 1.44, 0.22, iron)
      for (let i = 0; i < 4; i++) {
        const y = sill + 1.06 + i * 0.07
        front(u - 0.075, u + 0.02, y, y + 0.033, 0.22, 0xf3e8cd)
        front(u + 0.04, u + 0.075, y, y + 0.033, 0.23, iron)
      }
    }
  }
  if (accent === 2 && used + 30 <= budget) {
    // Greek Revival: a broad entablature and a shallow projecting crown.
    const cap = jamb + 0.19
    box(entry - cap, entry + cap, head + 0.12, head + 0.28, 0.028, 0.223, masonry)
    box(entry - cap - 0.07, entry + cap + 0.07, head + 0.28, head + 0.35, 0.027, 0.315, shade)
  }
  if (accent === 3) {
    // Paired brackets below the Italianate cornice.
    for (let j = 0; j < Math.min(bays, 6) && used + 20 <= budget; j++) {
      const mid = (j + 0.5) * bay
      for (const u of [mid - 0.17, mid + 0.17])
        box(u - 0.054, u + 0.054, height - 0.66, height - 0.34, 0.022, 0.2, masonry)
    }
  }
  // Long prewar blocks have a series of shop windows under separate
  // shades. Leave breaks along the block instead of one continuous stripe.
  if (style === 'loft' && bays >= 5 && story >= 3.04) {
    const count = Math.min(7, Math.ceil(bays / 3))
    const y = at(0, 0.92)
    const colors = [0x1f544e, 0xa34637, 0x253b55, 0xd3ae67, 0x663843]
    for (let i = 0; i < count && used + 10 <= budget; i++) {
      if (count > 2 && (i + seed) % 4 === 0) continue
      const first = Math.round((i * bays) / count),
        last = Math.round(((i + 1) * bays) / count)
      const a = first * bay + 0.19,
        b = last * bay - 0.19
      if (signed && covered(a, b)) continue
      const cloth = colors[(seed + i) % colors.length]
      quad(
        [
          [a, y, 0.03],
          [b, y, 0.03],
          [b, y - 0.39, 1.18],
          [a, y - 0.39, 1.18],
        ],
        cloth,
        1.16,
      )
      front(a, b, y - 0.61, y - 0.39, 1.18, cloth)
      front(a, b, y - 0.64, y - 0.61, 1.18, 0xf0d4a4)
      for (const u of [a, b])
        quad(
          [
            [u, y, 0.03],
            [u, y - 0.39, 1.18],
            [u, y - 0.64, 1.18],
            [u, y - 0.64, 0.03],
          ],
          cloth,
          0.72,
        )
    }
  }
  if (style !== 'glass') {
    // Layered cap and stringcourse: depth steps, not lines painted onto the facade.
    box(0.07, length - 0.07, height - 0.34, height - 0.15, 0.018, 0.22, shade)
    box(0.045, length - 0.045, height - 0.15, height, 0.021, 0.33, masonry)
    box(0.08, length - 0.08, at(0, 0.99), at(0, 0.99) + 0.105, 0.018, 0.13, masonry)
  } else {
    box(0.04, length - 0.04, height - 0.14, height - 0.02, 0.018, 0.16, shade)
  }

  // PLUTO classifies many subdivided row houses as apartments. Give low,
  // narrow lobbies the same architectural scale, but not the raised stoop.
  const home = row || style === 'lobby'
  const family = finish % 8
  const low = home && floors <= 6 && bays <= 4 && family <= 2 && accent !== 1
  const tools = { box, front, top, quad, at, masonry, shade, light }
  const walkup =
    style === 'lobby' &&
    family <= 1 &&
    !accent &&
    floors >= 4 &&
    floors <= 6 &&
    bays >= 3 &&
    bays <= 6 &&
    story >= 2.7 &&
    story <= 4.3 &&
    seed % 3 === 0
  // One landing per window level, a flight between each, and a drop ladder.
  const stairs = walkup && used + 42 * (floors - 1) + 24 * (floors - 2) + 16 <= budget
  if (stairs) fireEscape(tools, 0.34, 2 * bay - 0.34, floors)

  if (close && home && used + 100 <= budget) {
    const arch = low && (accent === 3 || (!accent && seed % 2 === 0))
    surround(tools, entry, jamb, sill, head, arch, accent)
    if (!low && !row && !stairs && family !== 5) {
      if (accent === 1 || seed % 2) {
        // Bronze-edged lobby marquee and two stretcher rods.
        const half = jamb + 0.38
        box(entry - half, entry + half, head + 0.025, head + 0.177, 0.021, 1.19, iron)
        front(entry - half, entry + half, head + 0.056, head + 0.089, 1.202, 0xccaa72)
        for (const u of [entry - jamb, entry + jamb]) {
          quad(
            [
              [u, head + 0.177, 1.12],
              [u, head + 0.63, 0.034],
              [u, head + 0.67, 0.034],
              [u, head + 0.217, 1.12],
            ],
            iron,
            light,
          )
          top(u - 0.16, u + 0.16, head + 0.012, 0.65, 0.76, 0xfde7b0)
        }
      } else if (used + 32 <= budget) {
        // Frosted lanterns with bronze collars, on the outer pilasters.
        const y = sill + 1.71
        for (const side of [-1, 1]) {
          const u = entry + side * (jamb + 0.14)
          box(u - 0.081, u + 0.081, y, y + 0.39, 0.181, 0.346, 0xf4dc9b)
          front(u - 0.018, u + 0.018, y, y + 0.39, 0.357, iron)
          for (const h of [y - 0.028, y + 0.375])
            front(u - 0.108, u + 0.108, h, h + 0.052, 0.368, 0x896443)
        }
      }
    }
    if (low && !stairs && bays >= 2 && bays <= 3) {
      const a = row ? bay + 0.06 : entry + jamb + 0.34
      const b = length - 0.1
      const spikes = accent === 3 || seed % 3 === 0
      const count = Math.ceil((b - a) / 0.17)
      const cost = 56 + 2 * (count - 1) + (spikes ? 2 * Math.floor(count / 2) : 0)
      if (b - a >= 0.85 && used + cost * (row ? 1 : 2) <= budget) {
        const height = at(0, 0.21) - 0.136
        areaway(tools, a, b, height, spikes, count)
        if (!row) areaway(tools, length - b, length - a, height, spikes, count)
      }
    }
    // The shell clips the middle pair of parlor windows on even-bay
    // lobbies to make room for the door. Stop the trim at the casing too.
    if (!stairs && (!row || bays <= 3)) {
      const first = Math.max(0, Math.floor((bays - 10) / 2))
      for (let j = first; j < Math.min(bays, first + 10) && used + 20 <= budget; j++) {
        const u = (j + 0.5) * bay
        if (Math.abs(u - entry) < 0.1) continue
        const a = Math.max(u - bay * 0.3, u > entry ? entry + jamb + 0.34 : 0)
        const b = Math.min(u + bay * 0.3, u < entry ? entry - jamb - 0.34 : length)
        if (b - a < 0.55) continue
        const y = at(0, 0.21)
        box(a, b, y - 0.1, y, 0.02, 0.22, masonry)
        hood(tools, a, b, at(0, 0.79), low)
      }
    }
  }
  if (low && !stairs && accent !== 3 && bays <= 3 && used + (bays + 1) * 14 <= budget) {
    // End modillions and deep shaded dentils under the cornice.
    for (let i = 0; i <= bays; i++) {
      const u = 0.14 + ((length - 0.28) * i) / bays
      box(u - 0.093, u + 0.093, height - 0.62, height - 0.34, 0.019, 0.205, shade)
      front(u - 0.116, u + 0.116, height - 0.43, height - 0.34, 0.215, masonry)
      front(u - 0.052, u + 0.052, height - 0.57, height - 0.44, 0.212, masonry)
    }
  }

  // Iron platforms replace the two affected sill projections. Keep this treatment occasional.
  const fire =
    style === 'loft' &&
    floors >= 3 &&
    bays >= 2 &&
    seed % 3 !== 1 &&
    used + 84 <= budget &&
    // The lowest landing must clear the sign, including its upper lip.
    (!signed || at(1, 0.18) - 0.08 > signTop || !covered(bay * 0.1, bay * 1.78 + 0.16))
  if (fire) {
    const a = bay * 0.1,
      b = bay * 0.9,
      far = bay * 1.78
    for (const i of [1, 2]) {
      const y = at(i, 0.18)
      const end = i === 1 ? far + 0.16 : b
      box(a, end, y - 0.08, y, 0.018, 1.01, iron)
      box(a, end, y + 0.65, y + 0.71, 0.94, 1.01, iron)
      for (let j = 0; j <= 5; j++) {
        const u = a + 0.03 + (j * (end - a - 0.06)) / 5
        front(u - 0.023, u + 0.023, y, y + 0.65, 0.99, iron)
      }
    }
    // Diagonal stair beside the platforms with suspended treads and an outside handrail.
    const y0 = at(1, 0.18),
      y1 = at(2, 0.18)
    for (let j = 0; j < 8; j++) {
      const u = b + ((far - b) * j) / 8,
        y = y1 - ((y1 - y0) * j) / 8
      top(u, u + (far - b) * 0.092, y, 0.44, 0.99, iron, 0.84)
    }
    quad(
      [
        [far, y0, 0.99],
        [b, y1, 0.99],
        [b, y1 - 0.08, 0.99],
        [far, y0 - 0.08, 0.99],
      ],
      iron,
      light,
    )
    quad(
      [
        [far, y0 + 0.59, 0.99],
        [b, y1 + 0.65, 0.99],
        [b, y1 + 0.71, 0.99],
        [far, y0 + 0.65, 0.99],
      ],
      iron,
      light,
    )
  }

  // Curtain-wall finishes can carry a shop or lobby role at street level.
  const curtain = style === 'glass' || family === 6
  const loft = style === 'loft' || family === 3
  // Pillars between window bays, never over the ground floor entrance.
  const limit = (low && !accent) || stairs ? 0 : Math.min(bays, 13)
  for (let j = 1; j < limit && used + 10 <= budget; j++) {
    const u = Math.round((j * bays) / limit) * bay
    const half = curtain ? 0.046 : accent === 1 ? 0.15 : 0.095
    // Recess the spandrel rails behind slim aluminum blades. The stronger
    // fins divide a long curtain wall into pairs of lights.
    const depth = curtain ? (j % 2 ? 0.145 : 0.245) : accent === 1 ? 0.19 : loft ? 0.16 : 0.105
    const bottom = at(1, 0.04)
    const start = signed && bottom < signTop && covered(u - half, u + half) ? signTop : bottom
    const end = height - (style === 'glass' ? 0.15 : 0.34)
    if (start < end) box(u - half, u + half, start, end, 0.019, depth, accent === 1 ? masonry : shade)
  }

  // Match paint.js's pane and reveal, including the wider loft lights and
  // narrower Deco override. The shell supplies the sash and illuminated glass.
  const pane = bay * (accent === 1 ? 0.286 : loft ? 0.33 : 0.255)
  const half = pane + bay * 0.045
  // Let the sill and lintel overhang the narrower metal uprights in lofts.
  const casing = pane + bay * (loft ? 0.03 : 0.045)
  const sillDepth = row ? 0.23 : 0.19
  const levels = Math.min(floors - 1, 7)
  const span = Math.min(bays, 16)
  for (let f = 1; f <= levels && used + 10 <= budget; f++) {
    const y = at(f, 0.21)
    if (curtain) {
      if (y - 0.048 > signTop || !signed)
        box(0.06, length - 0.06, y - 0.048, y, 0.02, 0.104, masonry)
      continue
    }
    const centers = []
    for (let j = 0; j < span; j++) {
      const column = Math.floor(((j + 0.5) * bays) / span)
      if (stairs && column < 2) continue
      if (fire && ((f === 2 && column === 0) || (f === 1 && column <= 1))) continue
      const center = (column + 0.5) * bay
      if (signed && y - 0.089 < signTop && covered(center - half, center + half)) continue
      centers.push(center)
    }
    // Reserve a complete course, not half a casing on the last window. Two
    // boxed stones (20 triangles) close both three-sided jambs (12 triangles).
    const head = at(f, 0.79)
    const cap = Math.min(head + (home ? 0.18 : 0.135), height - (accent === 3 ? 0.66 : 0.34))
    const detailed = close && f <= 3 && cap > head + 0.06
    const framed = detailed && used + 32 * centers.length <= budget
    // Long shop and loft blocks: one projecting beam across the piers in
    // place of individual lintels. Leave the stair and fitted sign bays clear.
    if (detailed && !framed && !home && !fire && !signed && f === 1 && bays >= 6)
      box(0.08, length - 0.08, head, cap, 0.018, 0.235, masonry)
    for (const center of centers) {
      if (used + 10 > budget) break
      const a = center - half,
        b = center + half
      box(a, b, y - 0.089, y, 0.018, sillDepth, masonry)
      if (framed) {
        const depth = loft ? 0.085 : home ? 0.155 : 0.115
        const jamb = loft ? iron : home ? masonry : shade
        upright(center - casing, center - pane, y, head, 0.018, depth, jamb)
        upright(center + pane, center + casing, y, head, 0.018, depth, jamb)
        box(a, b, head, cap, 0.018, home ? 0.265 : 0.215, masonry)
      } else if (home && close && used + 10 <= budget)
        hood(tools, a, b, head, low && f === 1)
    }
  }
  return used
}
