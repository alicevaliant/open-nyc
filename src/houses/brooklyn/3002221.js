import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { sashFrame } from '../../kit/sash.js'

// Chauncey house. Distances in metres from the west end of the Joralemon wall.
// The low west room, the central balcony and the gable all have different fronts.
const buff = 0xe0b77f,
  sand = 0xc69662,
  pale = 0xe3c69d,
  rust = 0x95623f,
  granite = 0xb6a999,
  bronze = 0x51483e,
  patina = 0x7c705c,
  iron = 0x29262a,
  slate = 0x535864,
  axis = 6.45,
  foot = -0.6

// A strip of constant width on the elevation, e.g. a spoke or leaf stem.
function stroke({ face }, [x, y], [a, b], z, w, color) {
  const s = w / (2 * Math.hypot(a - x, b - y)),
    u = (b - y) * s,
    v = (x - a) * s
  face([[x - u, y - v, z], [x + u, y + v, z], [a + u, b + v, z], [a - u, b - v, z]], color)
}

function arc(x, h, r, rise) {
  return Array.from({ length: 15 }, (_, i) => {
    const t = (i * Math.PI) / 14
    return [x - r * Math.cos(t), h + rise * Math.sin(t)]
  })
}

function light(x, y, h, r, rise, type) {
  const rim = rise ? arc(x, h, r, rise) : [[x - r, h], [x + r, h]]
  return { x, y, h, r, rise, type, rim, hole: [[x - r, y], ...rim, [x + r, y]] }
}

function wall(f, outline, bays, z = 0) {
  const pts = outline.slice()
  const holes = bays.map(({ hole }) => {
    const i = pts.length
    pts.push(...hole)
    return i
  })
  const idx = earcut(pts.flat(), holes)
  for (let i = 0; i < idx.length; i += 3) {
    f.face(idx.slice(i, i + 3).map((j) => [...pts[j], z]), buff)
  }
  // Bed joints stop at each opening, including the underside of the arches.
  const loops = [outline, ...bays.map((b) => b.hole)]
  for (let y = 0.05; y < 16.4; y += y < 2.4 ? 0.34 : 0.084) {
    const level = y < 2.45 ? y - 0.16 : y
    const cuts = []
    for (const loop of loops) {
      let [a, b] = loop.at(-1)
      for (const [x, h] of loop) {
        if (b > level !== h > level) cuts.push(a + ((x - a) * (level - b)) / (h - b))
        a = x
        b = h
      }
    }
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j], r = cuts[j + 1]
      if (r - l < 0.03) continue
      if (level < 2.4) {
        panel(f, l, y - 0.337, r, y, z + 0.009, granite)
        panel(f, l, y - 0.016, r, y, z + 0.018, 0x968774)
        for (let x = l + (y % 0.67); x < r - 0.01; x += 0.84)
          panel(f, x, y - 0.33, x + 0.01, y, z + 0.015, 0x948577)
      } else panel(f, l, y - 0.009, r, y, z + 0.008, 0xc59a68)
    }
  }
  for (const bay of bays) windowBay(f, bay, z)
}

function ring(f, inner, outer, z, color) {
  for (let i = 1; i < inner.length; i++) {
    const p = [inner[i - 1], inner[i], outer[i], outer[i - 1]]
    f.face(p.map((v) => [...v, z]), color)
  }
}

function windowBay(f, { x, y, h, r, rise, type, rim, hole }, z) {
  const door = type === 'door',
    fan = type === 'fan' || type === 'blinds',
    pair = type === 'pair',
    bottom = type === 'cellar',
    d = z - (door ? 0.39 : bottom ? 0.13 : 0.21),
    l = x - r, right = x + r,
    frame = pair ? bronze : iron
  for (let i = 0; i < hole.length; i++) {
    const a = hole[i], b = hole[(i + 1) % hole.length]
    f.face([[...a, d], [...b, d], [...b, z + 0.02], [...a, z + 0.02]],
      door || pair ? patina : sand, 0, i === hole.length - 1 ? 1 : 0.58)
  }
  if (door) return doors(f, l, right, y, h, d)
  const lit = type === 'fan' && x < 4
  const glass = lit ? 0xc1a377 : bottom ? 0x465157 : 0x81909d,
    kind = lit ? 9.25 : 9.375
  panel(f, l, y, right, h, d, glass, kind)
  sashFrame(f, l, y, right, h, { stiles: [0.055, d + 0.05, frame] })
  if (rise) {
    for (let j = 1; j < rim.length; j++) {
      f.face([[x, h, d], [...rim[j - 1], d], [...rim[j], d]], glass, kind)
    }
    ring(f, arc(x, h, r - 0.052, rise - 0.05), rim, d + 0.05, frame)
    const border = pair ? 0.075 : fan ? (y > 5 ? 0.29 : r < 0.7 ? 0.26 : 0.43) : 0.115
    const outer = arc(x, h, r + border, rise + border)
    ring(f, rim, outer, z + 0.024, pair ? rust : type === 'lunette' ? bronze : sand)
    for (let j = 1; j < 14; j++) {
      if (fan || pair) stroke(f, rim[j], outer[j], z + 0.032, 0.014, pale)
      if (fan || type === 'lunette') {
        if (j % 2 === 0) stroke(f, [x, h], rim[j], d + 0.038, 0.024, bronze)
      }
    }
    if (fan && y < 5 && r > 0.7) {
      ring(f, outer, arc(x, h, r + border + 0.041, rise + border + 0.041), z + 0.041, rust)
      const top = h + rise + border
      f.box(x - 0.05, top - 0.22, z, x + 0.05, top + 0.24, z + 0.08, rust)
      for (const a of [l - border, right + border]) {
        f.box(a - 0.105, h - 0.21, z, a + 0.105, h + 0.04, z + 0.09, rust)
        stroke(f, [a, h - 0.21], [a, h + 0.03], z + 0.1, 0.04, pale)
      }
    }
  }
  sashFrame(f, l, y, right, h, { rails: [0.065, d + 0.065, frame], at: [y, h - 0.065] })
  if (type === 'attic' || bottom) {
    for (let j = 1; j < 4; j++) {
      const a = l + (j * r) / 2
      panel(f, a - 0.014, y, a + 0.014, h, d + 0.07, j === 2 ? bronze : granite)
    }
    for (const b of [(y + h) / 2, (y + 3 * h) / 4])
      panel(f, l, b, right, b + 0.028, d + 0.08, granite)
  } else if (pair) {
    // In the two narrow heads the glass loops back on itself above a plain lower light.
    const bar = h - 0.31
    f.box(l, bar, d, right, bar + 0.06, d + 0.084, bronze)
    for (const s of [-1, 1]) {
      const loop = arc(x + s * 0.18, bar + 0.25, 0.18, 0.1)
      for (let i = 1; i < loop.length; i++) stroke(f, loop[i - 1], loop[i], d + 0.04, 0.02, pale)
    }
  } else if (type === 'blinds') {
    for (let a = l + 0.09; a < right - 0.07; a += 0.089)
      panel(f, a, y + 0.065, a + 0.045, h - 0.065, d + 0.022, granite)
  }
  if (type === 'attic' || type === 'blinds') {
    const a = type === 'attic' ? l + 0.08 : x - 0.31
    f.box(a, y, d, a + 0.59, y + 0.39, z + 0.12, granite)
    panel(f, a + 0.045, y + 0.045, a + 0.545, y + 0.345, z + 0.13, bronze)
    for (let i = 1; i <= 4; i++) panel(f, a + 0.05, y + i * 0.06, a + 0.54, y + i * 0.06 + 0.011, z + 0.14, patina)
  }
}

function doors(f, l, r, y, h, z) {
  const wood = 0x98512d
  panel(f, l, y, r, h, z, iron)
  for (const s of [-1, 1]) {
    const x = axis + s * 0.55
    f.box(x - 0.538, y, z - 0.01, x + 0.538, h - 0.045, z + 0.051, wood)
    for (const [b, t] of [[y + 0.16, y + 0.61], [y + 0.76, y + 1.58]]) {
      panel(f, x - 0.37, b, x + 0.37, t, z + 0.061, 0x743e24)
      panel(f, x - 0.338, b + 0.03, x + 0.338, t - 0.03, z + 0.075, 0xa25c31)
    }
    const crown = arc(x, h - 0.62, 0.26, 0.28)
    panel(f, x - 0.26, h - 1.0, x + 0.26, h - 0.62, z + 0.07, 0x383539)
    for (let i = 1; i < crown.length; i++) {
      f.face([[x, h - 0.62, z + 0.07], [...crown[i - 1], z + 0.07], [...crown[i], z + 0.07]], 0x383539)
    }
    ring(f, crown, arc(x, h - 0.62, 0.32, 0.34), z + 0.08, 0x703d25)
    for (let i = -2; i <= 2; i++) {
      const a = x + 0.084 * i
      stroke(f, [a, h - 1], [a, h - 0.4 + (2 - Math.abs(i)) * 0.03], z + 0.085, 0.016, iron)
    }
    // Strap hinges hook up into the jambs. Pulls stand clear of the wood.
    const jamb = x + s * 0.46, pull = x - s * 0.43
    for (const b of [y + 0.29, y + 0.66, h - 0.16]) {
      stroke(f, [jamb, b], [x, b], z + 0.095, 0.055, iron)
      stroke(f, [x, b], [x - s * 0.08, b + 0.08], z + 0.096, 0.033, iron)
    }
    for (const a of [jamb, pull]) {
      const b = a === jamb ? y + 0.08 : y + 0.65
      const t = a === jamb ? y + 1.16 : y + 1.62
      panel(f, a - 0.03, b, a + 0.03, t, z + 0.103, iron)
      for (const b0 of [b, t]) {
        const center = a + (a === jamb ? -s : s) * 0.07
        for (const sign of [-1, 1]) {
          const p = arc(center, b0, 0.07, sign * 0.096)
          ring(f, p, arc(center, b0, 0.039, sign * 0.065), z + 0.112, iron)
        }
      }
    }
    f.box(pull - 0.03, y + 0.93, z + 0.061, pull + 0.03, y + 1.31, z + 0.207, 0x392d24)
  }
}

function surround({ box }, half, bottom, top, width, z, color) {
  for (const a of [axis - half - width, axis + half]) {
    box(a, bottom, -0.022, a + width, top, z, color)
  }
  box(axis - half - width, top, -0.022, axis + half + width, top + width, z, color)
}

function portal(f) {
  const { box, face } = f
  // Stepped bronze lining and the shadowed carving in the broad outer band.
  for (const [a, b, z, c] of [
    [1.1, 0.085, 0.102, iron], [1.185, 0.135, 0.16, patina], [1.32, 0.056, 0.22, bronze],
    [1.376, 0.22, 0.176, bronze], [1.596, 0.088, 0.274, patina], [1.684, 0.107, 0.22, bronze],
  ]) surround(f, a, 1.55, 4.51 + a - 1.1, b, z, c)
  for (let i = 0; i < 19; i++) {
    const x = axis + (i - 9) * 0.151
    for (const s of [-1, 1]) {
      stroke(f, [x, 4.81], [x + s * 0.058, 4.97], 0.19, 0.04, patina)
      const a = axis + s * 1.48, h = 1.84 + i * 0.155
      stroke(f, [a - s * 0.076, h], [a + s * 0.074, h + 0.092], 0.194, 0.051, patina)
    }
  }
  for (const x of [4.48, 8.42]) {
    box(x - 0.031, 4.07, 0, x + 0.031, 4.58, 0.25, bronze)
    box(x - 0.073, 4.19, 0.17, x + 0.073, 4.46, 0.31, 0xffd697, 9)
    for (const b of [4.15, 4.46]) box(x - 0.094, b, 0.15, x + 0.094, b + 0.04, 0.33, iron)
    for (const a of [x - 0.074, x + 0.054]) box(a, 4.19, 0.295, a + 0.02, 4.46, 0.32, iron)
  }
  const section = [
    [5.2, 0.12, 1.79], [5.49, 0.13, 1.82], [5.64, 0.25, 1.91],
    [5.78, 0.48, 2.02], [5.98, 0.65, 2.11], [6.22, 0.7, 2.16],
  ]
  let last
  for (const [y, z, r] of section) {
    const next = [[axis - r, y, 0], [axis - r, y, z], [axis + r, y, z], [axis + r, y, 0]]
    if (last) for (let i = 0; i < 3; i++)
      face([last[i], last[i + 1], next[i + 1], next[i]], granite, 0, 0.79 + (y - 5.2) * 0.19)
    last = next
  }
  // Acanthus corbels under the paired lights follow the changing depth of the cove.
  for (const s of [-1, 1]) {
    const x = axis + s * 1.43
    const bands = [[5.26, 0.18, 0], [5.45, 0.21, 0.05], [5.68, 0.43, 0.23], [6.0, 0.712, 0.42], [6.21, 0.76, 0.55]]
    let prev
    for (const [h, z, shift] of bands) {
      const a = x + shift * s
      const points = [[a - 0.12, h, 0.05], [a - 0.12, h, z], [a, h, z + 0.053], [a + 0.12, h, z], [a + 0.12, h, 0.05]]
      if (prev) for (let i = 1; i < points.length; i++) {
        face([prev[i - 1], prev[i], points[i], points[i - 1]], patina, 0, i === 2 ? 1.14 : 0.83)
      }
      prev = points
    }
    for (const sign of [-1, 1]) ring(f, arc(x, 5.357, 0.054, sign * 0.054), arc(x, 5.357, 0.105, sign * 0.105), 0.271, bronze)
  }
  lettering(f, '129', axis, 5.285, 0.155, 0.31, 0.142, iron, 1, 0)
  for (let i = 0; i < 39; i++) {
    const x = 4.37 + 0.108 * i
    panel(f, x, 6.145, x + 0.061, 6.206, 0.714, patina)
  }
  box(4.27, 6.22, -0.01, 8.63, 6.29, 0.75, bronze)
  box(4.22, 6.29, -0.01, 8.68, 6.38, 0.8, pale)
  for (const [half, width, z, tint] of [[1.19, 0.093, 0.08, sand], [1.283, 0.055, 0.106, rust],
    [1.338, 0.105, 0.115, sand], [1.443, 0.051, 0.163, rust]]) {
    surround(f, half, 6.38, 8.55 + half - 1.19, width, z, tint)
  }
  bars(f, { x: axis, count: 17, pitch: 0.157, first: -8 }, [
    [0.037, 8.717, 8.785, 0.111, 0.152, pale],
  ])
}

// Rounded ends, not a straight rail across the gable: sweep the drip, floor,
// plinth and handrail along a U. Leave daylight between the balusters.
function balcony(f) {
  const { face, box } = f
  const rim = (y, extra) => {
    const points = []
    for (const s of [-1, 1]) {
      const side = [[axis + s * (2.19 + extra), y, 0]]
      for (let i = 0; i <= 5; i++) {
        const t = (i * Math.PI) / 10
        side.push([axis + s * (1.7 + (0.49 + extra) * Math.cos(t)), y, 0.98 + (0.49 + extra) * Math.sin(t)])
      }
      points.push(...(s < 0 ? side : side.reverse()))
    }
    return points
  }
  function sweep(profile, color) {
    let last
    for (const [y, extra] of profile) {
      const p = rim(y, extra)
      if (last) for (let i = 1; i < p.length; i++) {
        face([last[i - 1], last[i], p[i], p[i - 1]], color, 0, last[i][1] === y ? 0.76 : 1)
      }
      last = p
    }
  }
  for (const [y, extra] of [[9, -0.06], [9.3, 0.075]]) {
    const loop = rim(y, extra)
    for (let i = 1; i < loop.length; i++) face([[axis, y, 0], loop[i - 1], loop[i]], patina, 0, 0.68)
  }
  sweep([[9, -0.06], [9.09, 0.04], [9.18, 0.04], [9.18, 0.11], [9.23, 0.11], [9.3, 0.075]], bronze)
  sweep([[9.3, 0.01], [9.41, 0.01], [9.41, -0.19], [9.3, -0.19]], sand)
  sweep([[9.95, -0.17], [9.95, 0], [10.05, 0.05], [10.1, 0.05], [10.1, -0.17], [9.95, -0.17]], pale)
  function spindle(x, z) {
    let last
    for (const [y, r] of [[9.41, 0.066], [9.7, 0.041], [9.83, 0.072], [9.95, 0.053]]) {
      const p = [[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]]
      if (last) for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([last[i], last[j], p[j], p[i]], sand, 0, [0.71, 0.85, 1, 0.78][i])
      }
      last = p
    }
    box(x - 0.047, 8.885, z - 0.119, x + 0.047, 9.085, z + 0.025, patina)
  }
  for (let i = -8; i <= 8; i++) spindle(axis + i * 0.209, 1.39)
  for (const s of [-1, 1]) {
    for (const z of [0.14, 0.35, 0.56, 0.77, 0.98]) spindle(axis + s * 2.11, z)
    spindle(axis + s * 2.05, 1.18)
    spindle(axis + s * 1.9, 1.335)
  }
}

function swags(f, l, r, y, z, count, drop, color) {
  const span = (r - l) / count
  for (let j = 0; j < count; j++) {
    const start = l + j * span
    let p = [start, y]
    for (let i = 1; i <= 10; i++) {
      const a = i / 10, next = [start + span * a, y - drop * 4 * a * (1 - a)]
      stroke(f, p, next, z, 0.034, color)
      stroke(f, next, [next[0] + 0.022, next[1] - 0.073], z + 0.006, 0.037, color)
      p = next
    }
    if (j) f.box(start - 0.036, y - drop * 1.14, z - 0.055, start + 0.036, y + 0.04, z + 0.033, color)
  }
}

function eaves(f, l, r) {
  const { box } = f
  box(l, 9.13, -0.01, r, 9.96, 0.082, sand)
  for (const y of [9.09, 9.96]) box(l, y, -0.012, r, y + 0.06, 0.137, rust)
  swags(f, l + 0.08, r - 0.08, 9.85, 0.101, 2, 0.53, rust)
  box(l, 10.02, -0.012, r, 10.49, 0.157, bronze)
  box(l, 10.43, 0.16, r, 10.59, 1.04, bronze)
  bars(f, { x: l + 0.25, count: 4, span: r - l - 0.5, divisions: 3 }, [
    [0.072, 10.23, 10.45, 0.08, 0.87, patina],
  ])
  corniceBands(f, l, r, 10.59, [[10.67, -0.02, 1.1, patina], [10.76, -0.02, 1.15, bronze]])
}

function gable(f, ridge) {
  const { face, box } = f
  const outline = [[3.4, 10.76], [3.4, 12.98], [axis, ridge], [9.5, 12.98], [9.5, 10.76]]
  wall(f, outline, [light(axis, 10.99, 11.13, 0.73, 0.51, 'lunette'),
    light(axis, 13.05, 14.06, 0.67, 0.17, 'attic')], 0.51)
  box(3.4, 10.71, -0.01, 9.5, 10.76, 0.51, bronze)
  box(4.81, 10.76, 0.52, 8.09, 10.96, 0.65, bronze)
  box(4.81, 11.82, 0.51, 8.09, 12.21, 0.62, patina)
  for (const x of [5.21, 7.69]) {
    box(x - 0.4, 10.96, 0.519, x + 0.4, 11.82, 0.572, patina)
    for (const s of [-1, 1]) {
      for (const [r, t, z, color] of [[0.303, 0.053, 0.59, bronze], [0.25, 0.063, 0.608, granite], [0.187, 0.042, 0.631, bronze]]) {
        ring(f, arc(x, 11.4, r - t, s * (r - t)), arc(x, 11.4, r, s * r), z, color)
      }
    }
  }
  ring(f, arc(axis, 11.13, 0.78, 0.57), arc(axis, 11.13, 0.92, 0.7), 0.657, bronze)
  box(3.4, 12.21, 0.51, 9.5, 12.82, 0.61, patina)
  swags(f, 3.54, 9.36, 12.65, 0.628, 6, 0.205, bronze)
  for (const b of [12.18, 12.82]) box(3.36, b, 0.514, 9.54, b + 0.088, 0.696, bronze)
  for (const x of [3.57, 4.72, 8.18, 9.33]) box(x - 0.06, 12.14, 0.59, x + 0.06, 12.94, 0.735, granite)
  for (const x of [5.34, 7.12]) box(x, 14.04, 0.51, x + 0.44, 14.131, 0.602, rust)
  box(5.12, 14.78, 0.51, 7.78, 14.87, 0.626, bronze)
  box(6.407, 14.24, 0.51, 6.493, ridge - 0.12, 0.573, bronze)
  // The moulded rakes stand proud of the gable and run back to its roof planes.
  for (const x of [3.4, 9.5]) {
    const top = [axis, ridge, 0], end = [x, 12.98, 0]
    face([top, end, [x, 12.98, 0.67], [axis, ridge, 0.67]], slate)
    for (const [z, t, c] of [[0.652, 0.145, bronze], [0.671, 0.042, patina]]) {
      stroke(f, [axis, ridge - 0.065], [x, 12.915], z, t, c)
    }
  }
}

function wing(front, east, main) {
  const x = 3.62, d = 2.42
  for (const [f, w, span] of [[front, x, 0.936], [east, d, 0.54]]) {
    const c = w / 2
    wall(f, [[0, foot], [0, 5.56], [w, 5.56], [w, foot]], [
      light(c, -0.22, 1.07, span, 0, 'cellar'),
      light(c, 2.47, 3.59, span, span, 'fan'),
    ])
    if (f === east) {
      panel(f, c - 0.47, 2.55, c + 0.47, 3.51, -0.18, 0xb5b4ad)
      for (let i = 1; i < 17; i++) {
        const y = 2.55 + i * 0.056
        panel(f, c - 0.47, y, c + 0.47, y + 0.014, -0.165, granite)
      }
    }
    f.box(0, 2.375, 0.016, w, 2.466, 0.088, granite)
    f.box(0, 5.52, -0.158, w, 5.61, 0.069, rust)
    f.box(0, 6.27, -0.18, w, 6.38, 0.09, patina)
  }
  const { face, box } = main
  for (const start of [0.46, 2.2]) {
    box(start, 5.47, d - 0.018, start + 0.96, 5.56, d + 0.104, bronze)
    for (let i = 0; i < 4; i++) {
      const x = start + 0.073 + i * 0.25
      box(x, 5.365, d, x + 0.082, 5.47, d + 0.089, rust)
    }
  }
  face([[0, foot, 0], [0, 5.56, 0], [0, 5.56, d], [0, foot, d]], sand, 0, 0.9)
  face([[0, 5.56, 0], [x, 5.56, 0], [x, 5.56, d], [0, 5.56, d]], slate, 5)
  box(0, 5.56, 0, 0.16, 6.38, d, buff)
  box(x - 0.15, 5.56, 0, x, 6.27, d - 0.15, sand)
  for (const [l, r] of [[0.16, 0.52], [1.36, 2.26], [3.1, x]]) box(l, 5.61, d - 0.15, r, 6.27, d, buff)
  for (const a of [0.52, 2.26]) {
    for (let j = 1; j <= 5; j++) {
      const l = a + j * 0.14
      box(l - 0.03, 5.61, d - 0.11, l + 0.03, 6.27, d - 0.03, sand)
    }
  }
}

function chimney(f, x, d, length) {
  const { box } = f
  const z = -d + length / 2, back = -d - length / 2
  box(x - 0.345, 11.38, back, x + 0.345, 15.49, z, buff)
  box(x - 0.398, 15.49, back - 0.045, x + 0.398, 15.64, z + 0.045, sand)
  box(x - 0.465, 15.64, back - 0.124, x + 0.465, 15.81, z + 0.12, bronze)
  box(x - 0.328, 15.81, back, x + 0.328, 16.78, z, sand)
  box(x - 0.357, 16.78, back - 0.03, x + 0.357, 16.85, z + 0.035, patina)
  panel(f, x - 0.108, 16.26, x + 0.108, 16.642, z + 0.01, iron)
  panel(f, x - 0.18, 16.072, x + 0.18, 16.156, z + 0.01, rust)
  for (const a of [x - 0.333, x + 0.333]) {
    for (let i = 0; i < 3; i++) {
      const b = z - (length * (i + 0.22)) / 3, c = b - length * 0.18
      f.face([[a, 16.26, b], [a, 16.26, c], [a, 16.64, c], [a, 16.64, b]], iron)
    }
  }
}

function shell(f, { ring, fit }) {
  const { length: w, face } = f
  const [a, b] = ring
  const unit = TILE / 4096, u = ((b[0] - a[0]) * unit) / w, v = ((b[1] - a[1]) * unit) / w
  const [A, B, C, D, E, F, G, H, I, J] = ring.map(([i, j]) => {
    const x = (i - a[0]) * unit, z = (j - a[1]) * unit
    return [x * u + z * v, x * v - z * u]
  })
  function side(p, q) {
    face([p, q, [q[0], foot, q[2]], [p[0], foot, p[2]]], buff, 0, 0.82)
  }
  const at = ([x, d], y) => [x, y, -d]
  const along = ([l, y], [r, h], d) => [l + ((r - l) * (d - y)) / (h - y), d]
  const slope = (p, q, r, s, n) => {
    const color = [0x616572, slate, 0x555b62, 0x686b72][n % 4]
    face([p, q, r, s], color, 5)
  }
  const ridge = fit.crest
  // The pointed street gable dies into a broad crest. Use a continuous loft,
  // retaining the two small steps in the west party line and the skew rear ends.
  const xs = [G[0], 3.4, 4.95, axis, 8.2, D[0], 9.5, 10.6]
  const atFront = (x) => ridge - Math.abs(x - axis) * (ridge - 12.98) / 3.05
  const first = xs.map((x) => [x, atFront(x), 0])
  const firstWest = at(along(A, J, 1.15), 12.66), firstEast = at(along(B, C, 1.15), 12.16)
  let prev = [firstWest, ...xs.map((x) => [x, x < 3.4 ? 12.98 : x > 9.5 ? 13.09 : atFront(x), -1.15]), firstEast]
  for (let i = 1; i < 6; i++) slope(first[i], first[i + 1], prev[i + 2], prev[i + 1], i)
  for (const [l, r, start, end, outside] of [[0, 3.4, 0, 2, 0], [9.5, w, 7, 9, 9]]) {
    const P = [l, 10.76, 1.15], Q = [r, 10.76, 1.15]
    const endPoint = prev[outside], corner = outside ? Q : P
    const lower = [corner[0], 10.76, 0]
    const footPoint = [corner[0], (10.76 + endPoint[1]) / 2, 0]
    face([corner, footPoint, lower], sand)
    side(footPoint, endPoint)
    const eave = outside ? P : Q, endGable = outside ? prev[7] : prev[2]
    const joint = [eave[0], 10.76 + ((1.15 - 0.51) * (12.98 - 10.76)) / 2.3, 0.51]
    face([joint, endGable, [eave[0], 12.98, 0.51]], sand, 0, 0.8)
    face([eave, joint, [eave[0], 10.76, 0.51]], bronze)
    // Courses turn upward from the deep bracketed eaves.
    const lerp = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t)
    for (let i = start; i < end; i++) {
      const base = (j) => lerp(P, Q, (j - start) / (end - start))
      const line = (t) => [lerp(base(i), prev[i], t), lerp(base(i + 1), prev[i + 1], t)]
      for (let n = 0; n < 16; n++) {
        const [a, b] = line(n / 16), [c, d] = line((n + 0.91) / 16), [g, h] = line((n + 1) / 16)
        slope(a, b, d, c, n + i)
        face([c, d, h, g], bronze, 5)
      }
    }
  }
  const cross = (west, east, heights) => {
    const pts = [west, ...xs.map((x) => [x, west[1] + ((x - west[0]) * (east[1] - west[1])) / (east[0] - west[0])]), east]
    if (west === H) {
      pts[1] = G
      pts[6] = D
      for (const j of [2, 3, 4, 5, 7, 8]) {
        const [l, r] = j < 6 ? [G, D] : [D, C]
        pts[j][1] = l[1] + ((pts[j][0] - l[0]) * (r[1] - l[1])) / (r[0] - l[0])
      }
    }
    const next = pts.map((p, i) => at(p, heights[i]))
    for (let i = 1; i < next.length; i++) slope(prev[i - 1], prev[i], next[i], next[i - 1], i)
    if (west !== J && -prev[0][2] === J[1]) {
      // Fill the west jog beside, not over, the preceding roof strip.
      const out = at(I, 10.78)
      face([prev[0], next[0], out], slate, 5)
      side(prev[0], out)
      side(out, next[0])
    } else side(prev[0], next[0])
    side(prev[9], next[9])
    prev = next
  }
  for (const [d, ...h] of fit.sections) {
    const west = d < J[1] ? along(A, J, d) : along(I, H, d)
    if (d > J[1] && -prev[0][2] < J[1]) {
      // Add the projecting corner on the far side of the short return.
      cross(J, along(B, C, J[1]), fit.shoulder)
    }
    cross(west, along(B, C, d), h)
  }
  cross(H, C, fit.transition)
  side(prev[0], prev[1])
  for (let i = 6; i < 9; i++) side(prev[i], prev[i + 1])
  prev = prev.slice(1, 7)
  for (const [d, ...h] of fit.rear) {
    const west = d === null ? F : along(G, F, d), east = d === null ? E : along(D, E, d)
    const next = h.map((y, i) => {
      const t = (xs[i] - G[0]) / (D[0] - G[0])
      return [west[0] + (east[0] - west[0]) * t, y, -west[1] - (east[1] - west[1]) * t]
    })
    for (let i = 1; i < next.length; i++) slope(prev[i - 1], prev[i], next[i], next[i - 1], i)
    side(prev[0], next[0])
    side(prev.at(-1), next.at(-1))
    prev = next
  }
  for (let i = 1; i < prev.length; i++) side(prev[i - 1], prev[i])
  chimney(f, 0.96, 5.91, 1.57)
  chimney(f, 12.11, 1.86, 1.08)
}

function steps(f) {
  const { box, face } = f
  // Ten rises. Shorten the runs rather than occupy the mapped footway.
  box(4.88, 0, -0.403, 8.02, 1.78, 0.64, granite)
  for (let i = 1; i < 10; i++) {
    const y = 1.78 - 0.178 * i, z = 0.64 + i * 0.266
    const half = i < 7 ? 1.57 : 1.72
    box(axis - half, 0, z - 0.266, axis + half, y, z, granite)
    panel(f, axis - half, y - 0.046, axis + half, y, z + 0.011, pale)
  }
  for (const s of [-1, 1]) {
    const x = axis + 1.73 * s
    box(x - 0.16, 0, 0.18, x + 0.16, 2.394, 2.18, granite)
    box(x - 0.185, 2.394, 0.16, x + 0.185, 2.467, 2.22, pale)
    box(x - 0.188, 0, 2.18, x + 0.188, 0.625, 3.08, granite)
    for (let j = 0; j <= 6; j++) {
      const z = 2.24 + j * 0.127
      box(x - 0.016, 0.625, z - 0.015, x + 0.016, 1.259, z + 0.015, iron)
      if (!j || j === 6) {
        box(x - 0.032, 0.625, z - 0.033, x + 0.032, 1.395, z + 0.033, iron)
        box(x - 0.052, 1.313, z - 0.051, x + 0.052, 1.352, z + 0.051, bronze)
      }
    }
    box(x - 0.031, 1.254, 2.211, x + 0.031, 1.29, 3.039, iron)
  }
  for (const [l, r] of [[0.04, 4.522], [8.378, f.length - 0.04]]) {
    box(l, -0.08, 2.78, r, 0.14, 2.97, rust)
    for (const y of [0.24, 0.89]) box(l, y, 2.861, r, y + 0.033, 2.903, iron)
    const n = Math.ceil((r - l) / 0.159)
    for (let i = 0; i < n; i++) {
      const x = l + ((i + 0.5) * (r - l)) / n
      let last
      for (const [y, z] of [[0.14, 2.884], [0.46, 2.963], [0.784, 2.884], [1.019, 2.884]]) {
        const p = [[x - 0.014, y, z], [x + 0.014, y, z]]
        if (last) face([last[0], last[1], p[1], p[0]], iron)
        last = p
      }
      stroke(f, [x - 0.025, 0.978], [x + 0.025, 0.978], 2.896, 0.035, iron)
    }
  }
}

export function draw(m, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(m, a, b, -0.68), w = f.length
  function grid(x, z) {
    return [a[0] + ((b[0] - a[0]) * x - (b[1] - a[1]) * z) / w,
      a[1] + ((b[1] - a[1]) * x + (b[0] - a[0]) * z) / w]
  }
  const corner = grid(3.62, 2.42)
  wing(rowFrame(m, grid(0, 2.42), corner, -0.68), rowFrame(m, corner, grid(3.62, 0), -0.68), f)
  const outline = [[0, 5.56], [0, 10.76], [w, 10.76], [w, foot], [3.62, foot], [3.62, 5.56]]
  wall(f, outline, [
    light(10.94, -0.22, 1.07, 0.92, 0, 'cellar'),
    light(10.94, 2.47, 3.59, 0.92, 0.99, 'blinds'),
    light(axis, 1.76, 4.51, 1.1, 0, 'door'),
    light(1.98, 6.375, 7.37, 0.88, 1.03, 'fan'),
    light(10.94, 6.375, 7.37, 0.88, 1.03, 'fan'),
    light(5.876, 6.38, 7.867, 0.498, 0.52, 'pair'),
    light(7.024, 6.38, 7.867, 0.498, 0.52, 'pair'),
    light(5.26, 9.31, 10.53, 0.34, 0, 'sash'),
    light(axis, 9.31, 10.706, 0.717, 0, 'sash'),
    light(7.64, 9.31, 10.53, 0.34, 0, 'sash'),
  ])
  f.box(3.62, 2.367, 0.01, 4.66, 2.466, 0.106, granite)
  f.box(8.245, 2.367, 0.01, w, 2.466, 0.106, granite)
  for (const [l, r] of [[0, 4.23], [8.67, w]]) {
    corniceBands(f, l, r, 6.217, [[6.295, 0.011, 0.132, bronze], [6.375, 0.011, 0.208, granite]])
  }
  for (const x of [4.825, 5.6, 7.167, 7.98]) f.box(x, 9.3, 0.011, x + 0.118, 10.73, 0.18, patina)
  f.box(4.82, 10.537, 0.01, 5.608, 10.693, 0.168, patina)
  f.box(7.292, 10.537, 0.01, 8.08, 10.693, 0.168, patina)
  steps(f)
  portal(f)
  balcony(f)
  eaves(f, 0, 3.4)
  eaves(f, 9.5, w)
  gable(f, spec.fit.crest)
  shell(f, spec)
}
