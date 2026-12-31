import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { lancetHalf } from '../../kit/lancet.js'
import { trimBands } from '../../kit/trim.js'

const stone = 0x858483, trim = 0xb7b4aa, shade = 0x585656
const slate = 0x545761, tin = 0x798593, ivory = 0xe1ded3, dark = 0x3a3332

// The two pairs above the veranda have a cusp over each light under a common hood.
function pairedHeads(f, l, w, y, z) {
  for (const x of [l + w / 4, l + 3 * w / 4]) {
    for (const side of [-1, 1]) {
      lancetHalf(f, { x, side, radius: w / 4 - 0.045, spring: y - 0.26, rise: 0.26, segments: 4 }, section => {
        section.band(0, z - 0.26, 0, z - 0.025, shade)
        section.spandrel(y, z - 0.025, trim, true)
      })
    }
  }
}

// Each opening has its own reveal. The upper lights come to shallow points.
function elevation(f, outline, d, lights) {
  const { box, face } = f, z = -d, loops = [outline]
  for (const [x, w, b, t, count, rise, door] of lights) {
    const l = x - w / 2, r = x + w / 2, y = t - rise, q = z - (door ? 0.43 : 0.26)
    const hole = [[l, b], [l, y], ...(rise ? [[x, t]] : []), [r, y], [r, b]]
    loops.push(hole)
    let a = hole.at(-1)
    for (const p of hole) {
      face([[...a, z], [...p, z], [...p, q], [...a, q]], shade)
      a = p
    }
    panel(f, l, b, r, y, q, door ? dark : 0x41515e, door ? 0 : 9.375)
    const paired = count === 2 && b > 5
    if (paired) pairedHeads(f, l, w, y, z)
    if (rise) for (const u of [l, r]) {
      if (paired) face([[u, y, z - 0.025], [x, t, z - 0.025], [x, y, z - 0.025]], trim)
      else face([[u, y, q], [x, t, q], [x, y, q]], 0x405161, 9.375)
      face([[u, y, z], [x, t, z], [x, t, z + 0.06], [u, y, z + 0.06]], trim)
      face([[u, y, z + 0.06], [x, t, z + 0.06], [x, t + 0.16, z + 0.06], [u, y + 0.16, z + 0.06]], trim)
    }
    // The pale bay has a broader undivided centre pane and a deep painted head.
    if (count === 3 && b > 5) {
      for (const u of [l, x - w / 4, x + w / 4, r]) box(u - 0.068, b, q - 0.03, u + 0.068, t, z + 0.175, ivory)
      trimBands(f, l, r, [
        [b - 0.14, b, 0.11, q, z + 0.24, shade],
        [b, b + 0.08, 0.09, q, z + 0.21, ivory],
        [t - 0.08, t, 0.08, q, z + 0.2, ivory],
        [t, t + 0.24, 0.09, z - 0.06, z + 0.215, trim],
        [t + 0.24, t + 0.35, 0.16, z - 0.06, z + 0.32, ivory],
      ])
      continue
    }
    // Fit each mullion top to the opening's head, including the rake.
    bars(f, { x: l, count: count + 1, span: w, divisions: count }, (_, u) => [
      [0.049, b, t - rise * Math.abs(u - x) * 2 / w, q - 0.03, z + 0.047, trim],
    ])
    if (door) {
      for (const u of [x - w / 4, x + w / 4]) {
        panel(f, u - 0.35, b + 1, u + 0.35, y - 0.29, q + 0.04, 0x31414a, 9.375)
        box(u - 0.31, b + 0.12, q, u + 0.31, b + 0.83, q + 0.087, 0x604537)
      }
    } else if (b < 9) box(l, y - 0.68, q - 0.01, r, y - 0.612, q + 0.12, trim)
    box(l - 0.13, b - 0.13, q, r + 0.13, b, z + 0.155, trim)
  }
  const flat = loops.flat(), offsets = []
  let offset = 0
  for (const loop of loops.slice(0, -1)) offsets.push(offset += loop.length)
  const tris = earcut(flat.flat(), offsets)
  for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(j => [...flat[j], z]), stone)

  // Broken courses, stopping short of openings and the raking eaves.
  const palette = [0x999995, 0x777977, 0x8f8f89, 0x777675, 0x979490]
  for (let j = 0; j < 47; j++) {
    const y = 0.15 + j * 0.29, cuts = []
    for (const loop of loops) {
      let [u, h] = loop.at(-1)
      for (const [v, k] of loop) {
        if ((y > h) !== (y > k)) cuts.push(u + (v - u) * (y - h) / (k - h))
        u = v
        h = k
      }
    }
    cuts.sort((a, b) => a - b)
    for (let i = 0; i < cuts.length; i += 2) {
      for (let l = cuts[i] + 0.16, k = 0; l < cuts[i + 1] - 0.38; k++) {
        const r = Math.min(l + 0.39 + ((j * 7 + k * 3) % 8) * 0.083, cuts[i + 1] - 0.16)
        panel(f, l, y - 0.115, r, y + 0.117, z + 0.012, palette[(j * 3 + k) % 5])
        l = r + 0.032
      }
    }
  }
}

function house(f) {
  const { face, box } = f
  elevation(f, [[0, -0.6], [7.3, -0.6], [7.3, 8.16], [3.7, 13.48], [0, 8.16]], 0,
    [[3.48, 3.18, 2.04, 4.86, 3, 0]])
  elevation(f, [[7.3, -0.6], [15, -0.6], [15, 8.16], [7.3, 8.16]], 3,
    [[9.72, 2.16, 1.41, 4.12, 3, 0], [14.06, 1.7, 1.08, 4.04, 2, 0.32, true],
      [9.75, 2.2, 5.94, 7.82, 3, 0], [14.02, 1.41, 6.02, 7.89, 2, 0.28]])
  elevation(f, [[15, -0.6], [22, -0.6], [22, 8.16], [19.63, 11.64], [17.37, 11.64], [15, 8.16]], 3,
    [[18.74, 2.05, 1.49, 4.15, 2, 0.35], [18.74, 1.9, 6.13, 8.23, 2, 0.38], [18.74, 1.92, 9.6, 11.16, 4, 0.48]])
  trimBands(f, 0, 7.3, [
    [-0.51, 1.03, 0, -0.18, 0.055, shade],
    [0.96, 1.1, 0, -0.12, 0.126, trim],
  ])
  for (const [x, a, b] of [[0, 0, 7.78], [7.3, 0, 3], [22, 3, 20.18], [15, 16.65, 20.18]])
    face([[x, -0.6, -a], [x, -0.6, -b], [x, 8.16, -b], [x, 8.16, -a]], stone, 0, 0.86)
  panel(f, 15, -0.6, 22, 8.16, -20.18, stone)
  face([[15, 8.16, -20.18], [22, 8.16, -20.18], [18.5, 13.48, -20.18]], stone)
  panel(f, -6.8, -0.6, 15, 8.16, -16.65, stone)
  // The wing is lower and the low apron turns around the opposite end.
  box(-6.8, -0.58, -17.78, 0.16, 8.12, -7.78, stone)
  box(0.08, -0.57, -17.62, 12, 8.12, -16.55, stone)
  box(0, 8.04, -14.5, 6.8, 11.46, -11.4, stone)
  face([[0, 8.12, -14.5], [0, 11.48, -14.5], [0, 8.12, -17.78]], stone)
  face([[0.16, 8.12, -7.78], [0.16, 11.48, -11.4], [0.16, 8.12, -11.4]], stone)
  box(7.3, 8.04, -3.1, 15, 8.22, -2.81, shade)
  for (const [x, t, y, d] of [[0, 3.7, 13.48, 0], [7.3, 3.7, 13.48, 0], [15, 17.37, 11.64, 3], [22, 19.63, 11.64, 3]]) {
    face([[x, 8.05, 0.071 - d], [t, y - 0.11, 0.071 - d], [t, y + 0.04, 0.071 - d], [x, 8.2, 0.071 - d]], shade)
  }
  const roof = (...points) => face(points.map(([x, d, h]) => [x, h, -d]), slate)
  roof([0, 0, 8.16], [3.7, 0, 13.48], [3.7, 11.4, 13.48], [0, 11.4, 8.16])
  roof([3.7, 0, 13.48], [7.3, 0, 8.16], [7.3, 3, 8.16], [3.7, 6.8, 13.48])
  roof([7.3, 3, 8.16], [15, 3, 8.16], [18.5, 6.8, 13.48], [3.7, 6.8, 13.48])
  for (const [x, t] of [[15, 17.37], [22, 19.63]]) {
    roof([x, 3, 8.16], [t, 3, 11.64], [18.5, 4.4, 13.48], [18.5, 6.8, 13.48])
    if (x === 22) roof([22, 3, 8.16], [18.5, 6.8, 13.48], [18.5, 20.18, 13.48], [22, 20.18, 8.16])
  }
  roof([17.37, 3, 11.64], [19.63, 3, 11.64], [18.5, 4.4, 13.48])
  roof([3.7, 6.8, 13.48], [18.5, 6.8, 13.48], [18.5, 13, 13.48], [3.7, 13, 13.48])
  roof([18.5, 13, 13.48], [15, 16.65, 8.16], [15, 20.18, 8.16], [18.5, 20.18, 13.48])
  roof([3.7, 13, 13.48], [18.5, 13, 13.48], [15, 16.65, 8.16], [0, 16.65, 8.16])
  roof([0, 11.4, 8.16], [3.7, 11.4, 13.48], [3.7, 13, 13.48], [0, 16.65, 8.16])
  roof([-6.8, 7.78, 8.12], [0.16, 7.78, 8.12], [0.16, 11.4, 11.48], [-3.62, 11.4, 11.48])
  roof([-6.8, 7.78, 8.12], [-3.62, 11.4, 11.48], [-3.62, 14.5, 11.48], [-6.8, 17.78, 8.12])
  roof([-3.62, 11.4, 11.48], [6.8, 11.4, 11.48], [6.8, 14.5, 11.48], [-3.62, 14.5, 11.48])
  roof([-6.8, 17.78, 8.12], [0, 17.78, 8.12], [0, 14.5, 11.48], [-3.62, 14.5, 11.48])
  roof([0, 17.62, 8.12], [12, 17.62, 8.12], [12, 14.5, 11.48], [0, 14.5, 11.48])
  roof([6.8, 17.62, 8.12], [9, 17.62, 13.22], [9, 13, 13.22], [6.8, 13, 8.12])
  roof([9, 17.62, 13.22], [12, 17.62, 8.12], [12, 13, 8.12], [9, 13, 13.22])
  face([[6.8, 8.12, -17.62], [9, 13.22, -17.62], [12, 8.12, -17.62]], stone)
  for (const [x, d, h] of [[9.48, 9.1, 15.75], [9.41, 12.15, 15.73], [18.69, 10.82, 15.78], [-2, 13.15, 15.13]]) {
    trimBands(f, x, x, [
      [10, h, 0.56, -d - 0.48, -d + 0.48, stone],
      [h - 0.3, h - 0.08, 0.66, -d - 0.58, -d + 0.58, shade],
    ])
    bars(f, { x, count: 3, pitch: 0.32, first: -1 }, [
      [0.105, h - 0.04, h + 0.115, -d - 0.14, -d + 0.14, dark],
    ])
  }
}

function dormer({ face, box }) {
  const edges = [[10.7, -5.6], [10.86, -4.02], [11.29, -3.69], [12.52, -3.69], [12.93, -4.02], [13, -5.6]]
  const point = (i, y) => [edges[i][0], y, edges[i][1]]
  for (let i = 0; i < edges.length - 1; i++) {
    const band = (y, t, c, kind = 0) => face([point(i, y), point(i + 1, y), point(i + 1, t), point(i, t)], c, kind)
    band(8.99, 9.69, shade)
    band(9.69, 11, i && i < 4 ? 0x718493 : slate, i && i < 4 ? 9.375 : 0)
    band(11, 11.12, trim)
    face([point(i, 11.12), [12.05, 12.58, -4.53], point(i + 1, 11.12)], tin)
  }
  for (const [x, z] of edges.slice(1, -1)) box(x - 0.062, 9.58, z - 0.07, x + 0.062, 11.15, z + 0.07, trim)
  box(11.22, 9.57, -4.64, 12.59, 9.69, -3.59, shade)
  box(11.22, 10.38, -3.75, 12.59, 10.44, -3.63, trim)
  box(12.01, 12.34, -4.57, 12.09, 12.99, -4.5, shade)
}

// Open quarter-round knees between the post and the underside of the beam.
function bracket({ face }, x, side) {
  const section = i => {
    const a = i * Math.PI / 8
    return (r, z) => [x + side * (0.65 - r * Math.cos(a)), 3.54 + r * Math.sin(a), z]
  }
  for (let i = 0; i < 4; i++) {
    const a = section(i), b = section(i + 1)
    for (const z of [-0.067, 0.067]) face([a(0.67, z), b(0.67, z), b(0.58, z), a(0.58, z)], ivory)
    for (const r of [0.58, 0.67]) face([a(r, 0.067), b(r, 0.067), b(r, -0.067), a(r, -0.067)], trim)
  }
}

function veranda(f) {
  const { face, box } = f
  const rim = [[7.3, 0], [25.37, 0], [25.44, -1.43], [26.31, -1.67], [28.88, -4.26],
    [29.05, -10.42], [26.02, -12.86], [25.03, -13.06], [24.93, -16.79], [22, -16.88]]
  const corner = (i, y) => [rim[i][0], y, rim[i][1]]
  const point = (i) => corner(i, i === 9 ? 5.95 : 4.64)
  const inner = [22, 5.95, -3]
  face([point(0), point(1), inner, [7.3, 5.95, -3]], tin)
  face([corner(0, 1), corner(1, 1), [22, 1, -3], [7.3, 1, -3]], shade)
  for (let i = 1; i < rim.length - 1; i++) {
    face([point(i), point(i + 1), inner], tin)
    face([corner(i, 1), corner(i + 1, 1), [22, 1, -3]], shade)
  }
  for (let i = 0; i < rim.length - 1; i++) {
    face([corner(i, -0.58), corner(i + 1, -0.58), corner(i + 1, 1), corner(i, 1)], shade)
    face([corner(i, 4.21), corner(i + 1, 4.21), point(i + 1), point(i)], trim)
    if (i) for (const y of [1.15, 2.09, 4.14])
      face([corner(i, y), corner(i + 1, y), corner(i + 1, y + 0.107), corner(i, y + 0.107)], ivory)
  }
  for (const [x, z] of rim.slice(1)) box(x - 0.105, 1, z - 0.105, x + 0.105, 4.25, z + 0.105, ivory)
  for (let i = 1; i < 32; i++) {
    const l = 7.3 + 18.07 * i / 32, r = 7.3 + 14.7 * i / 32
    // Fold each seam into the apron instead of a bright line floating above it.
    for (const dx of [-0.05, 0.05]) {
      face([[l + dx, 4.64, 0], [l, 4.68, 0], [r, 5.99, -3], [r + dx, 5.95, -3]], 0x98a5b0)
    }
  }
  const posts = [7.43, 9.95, 12.61, 16.36, 19.29, 22.26, 25.37]
  for (let j = 0; j < posts.length - 1; j++) {
    if (j === 2) continue
    const l = posts[j], r = posts[j + 1]
    bracket(f, l, 1)
    bracket(f, r, -1)
    for (const y of [1.08, 2.06, 4.11]) box(l, y, -0.12, r, y + 0.126, 0.124, ivory)
    const openings = j < 2 ? 9 : 10
    const pitch = (r - l) / openings
    bars(f, { x: l, first: 1, count: openings - 1, pitch }, [[0.044, 1.19, 2.06, -0.036, 0.044, ivory]])
    for (let i = 0; i < openings; i++) {
      const x = l + i * pitch
      for (const u of [x, x + pitch]) {
        face([[u, 2.06, 0.04], [u, 1.86, 0.04], [x + pitch / 2, 2.06, 0.04]], ivory)
      }
    }
  }
  for (const x of posts.slice(0, -1)) box(x - 0.076, 1, -0.11, x + 0.076, 4.24, 0.112, ivory)
  for (const x of [12.79, 16.12]) {
    box(x - 0.265, -0.48, -0.45, x + 0.265, 4.61, 0.334, stone)
    // Shallow pale panels and a projecting neck on each side of the arch.
    trimBands(f, x, x, [
      [2.91, 3.09, 0.34, -0.45, 0.421, shade],
      [3.09, 3.21, 0.315, -0.43, 0.414, trim],
      [3.21, 4.15, 0.26, 0.32, 0.365, trim],
      [4.15, 4.28, 0.34, -0.45, 0.44, trim],
    ])
    for (const dx of [-0.19, 0.19]) box(x + dx - 0.045, 3.21, 0.35, x + dx + 0.045, 4.15, 0.403, ivory)
    box(x - 0.34, -0.45, -0.45, x + 0.34, 1.5, 0.433, shade)
  }
  const arch = j => [13.04 + 2.83 * j / 12, 3.34 + 0.49 * Math.sin(Math.PI * j / 12), 0.327]
  const edge = ([x, y], h, z) => [x, y + h, z]
  for (let i = 0; i < 12; i++) {
    const a = arch(i), b = arch(i + 1)
    face([a, b, [b[0], 4.54, b[2]], [a[0], 4.54, a[2]]], stone)
    face([a, b, [b[0], b[1], -0.45], [a[0], a[1], -0.45]], shade)
    for (const h of [0.14, 0.31]) face([edge(a, h, 0.327), edge(b, h, 0.327), edge(b, h, 0.398), edge(a, h, 0.398)], shade)
    face([edge(a, 0.14, 0.398), edge(b, 0.14, 0.398), edge(b, 0.31, 0.398), edge(a, 0.31, 0.398)], trim)
  }
  trimBands(f, 12.45, 16.44, [
    [4.28, 4.41, 0, 0.32, 0.41, trim],
    [4.41, 4.63, 0.03, -0.41, 0.445, shade],
    [4.63, 4.76, 0.09, -0.41, 0.47, ivory],
  ])
  for (let i = 0; i < 6; i++) box(13.05, -0.58, i * 0.296, 15.86, 1 - i / 6, (i + 1) * 0.296, trim)
  for (const x of [13.16, 15.76]) {
    box(x - 0.028, 0.14, 1.51, x + 0.028, 1.12, 1.566, dark)
    face([[x, 1.91, 0.2], [x, 1.04, 1.56], [x, 1.11, 1.56], [x, 1.98, 0.2]], dark)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  house(f)
  dormer(f)
  veranda(f)
}
