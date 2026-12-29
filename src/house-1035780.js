import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const granite = 0x424146, dark = 0x28292e, lip = 0x545257, rail = 0x303034
const glass = [0x425460, 0x455361, 0x4b5a65, 0x475764]
const sky = [0x526874, 0x546576, 0x596e79, 0x506576]
const roof = 124.41, screen = 129.8

// Heights above grade, from the rectified Park and 57th elevations.
const triples = [[15.97, 25.41], [30.81, 40.5], [46.03, 55.47], [61.38, 70.94],
  [76.09, 85.65], [91.44, 100.49], [105.78, 114.83]]
const singles = [[11.82, 13.96], [27.17, 29.05], [42.26, 44.15], [56.75, 58.89],
  [72.45, 74.46], [87.54, 89.3], [102.38, 104.14], [116.59, 118.48]]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Shallow camber and clipped corners. Build the surround between the cut
// and a rectangular outer seam so that the pane really sits behind the stone.
function bay(f, l, r, y, h, tone, triple, vent) {
  const x = (l + r) / 2
  const cut = [[l, y + 0.28], [l + 0.22, y + 0.09], [x, y], [r - 0.22, y + 0.09],
    [r, y + 0.28], [r, h - 0.28], [r - 0.22, h - 0.09], [x, h], [l + 0.22, h - 0.09], [l, h - 0.28]]
  const outer = [[l - 0.16, y + 0.28], [l - 0.16, y - 0.16], [x, y - 0.16], [r + 0.16, y - 0.16],
    [r + 0.16, y + 0.28], [r + 0.16, h - 0.28], [r + 0.16, h + 0.16], [x, h + 0.16], [l - 0.16, h + 0.16], [l - 0.16, h - 0.28]]
  const point = (i, z) => [...cut[i], z]
  for (let i = 0; i < cut.length; i++) {
    const j = (i + 1) % cut.length
    f.face([point(i, 0), point(j, 0), [...outer[j], 0], [...outer[i], 0]], granite)
    f.face([point(i, 0), point(i, -0.23), point(j, -0.23), point(j, 0)], i < 4 ? lip : dark)
    f.face([point(i, -0.23), point(j, -0.23), [x, (y + h) / 2, -0.23]], tone, vent ? 0 : 9.375)
  }
  if (vent) {
    for (let j = 1; j < 8; j++) panel(f, l + 0.1, y + j / 4, r - 0.1, y + j / 4 + 0.052, -0.15, rail)
    return
  }
  for (let j = 1; j < 5; j++) {
    const u = l + (r - l) * j / 5
    panel(f, u - 0.038, y + 0.05, u + 0.038, h - 0.05, -0.134, dark)
  }
  if (triple) {
    for (let j = 1; j < 3; j++) {
      const v = y + (h - y) * j / 3
      panel(f, l, v - 0.56, r, v + 0.45, -0.205, 0x353d48)
      for (const k of [-0.56, 0.4]) panel(f, l, v + k, r, v + k + 0.055, -0.15, dark)
    }
  }
}

function elevation(f, count) {
  const w = f.length, pitch = (w - 0.56) / count
  const tones = count === 5 ? sky : glass
  for (let i = 0; i < count; i++) {
    const centre = 0.28 + (i + 0.5) * pitch, width = pitch * 0.79
    const l = centre - width / 2, r = centre + width / 2
    // The trees hide the lobby. Keep the piers and broad dark recesses only.
    panel(f, l, -0.7, r, 8.72, -0.26, 0x283039)
    f.box(l - 0.16, -0.7, -0.3, l, 8.72, 0, granite)
    f.box(r, -0.7, -0.3, r + 0.16, 8.72, 0, granite)
    f.box(l, 8.72, -0.3, r, 8.94, 0.027, dark)
    panel(f, l - 0.16, 8.72, r + 0.16, singles[0][0] - 0.16, 0, granite)
    for (let j = 0; j < singles.length; j++) {
      const [a, b] = singles[j], vent = j === 3
      bay(f, l, r, a, b, vent ? 0x191b1d : tones[(i + j) % 4], false, vent)
      if (j === triples.length) break
      const [y, h] = triples[j]
      panel(f, l - 0.16, b + 0.16, r + 0.16, y - 0.16, 0, granite)
      bay(f, l, r, y, h, tones[(i + 3 * j) % 4], true, false)
      panel(f, l - 0.16, h + 0.16, r + 0.16, singles[j + 1][0] - 0.16, 0, granite)
    }
    panel(f, l - 0.16, 118.64, r + 0.16, screen, 0, granite)
    for (const dx of [-1, 1]) {
      const u = centre + dx * pitch * 0.235
      panel(f, u - 1.03, 121.5, u + 1.03, 122.38, 0.04, 0x151a1d)
      panel(f, u - 1.05, 121.42, u + 1.05, 121.5, 0.078, lip)
    }
    panel(f, centre - 0.03, 119.6, centre + 0.03, screen, 0.022, rail)
    const start = i === 0 ? 0 : centre - pitch / 2
    const end = i === count - 1 ? w : centre + pitch / 2
    panel(f, start, -0.7, l - 0.16, screen, 0, granite)
    panel(f, r + 0.16, -0.7, end, screen, 0, granite)
    f.box(start, -0.7, -0.035, start + 0.115, screen, 0.085, rail)
    panel(f, start + 0.12, -0.7, start + 0.175, screen, 0.02, lip)
  }
}

export function draw(batch, spec) {
  const faces = spec.ring.map((a, i) => rowFrame(batch, a, spec.ring[(i + 1) % 4], -0.68))
  elevation(faces[0], 3) // East 57th Street
  elevation(faces[3], 5) // Park Avenue
  // Unphotographed sides retain an unarticulated dark envelope.
  for (const f of [faces[1], faces[2]]) panel(f, 0, -0.7, f.length, screen, 0, granite)
  for (const f of faces) {
    f.box(0, roof - 0.05, -0.34, f.length, screen - 0.15, -0.02, dark)
    f.box(0, screen - 0.15, -0.39, f.length, screen, 0.055, lip, 5)
  }
  batch.flat(spec.ring.map(p => p.map(v => v * TILE / 4096)), roof - 0.68, 0x716d68, 5)
  const { box } = faces[0]
  for (const [l, r, front, rear, h] of [[8, 13.7, 2, 13, 129.62], [8, 15, 25, 33, 128.78],
    [8.8, 13, 17.2, 21.1, 131.08], [2.6, 6.8, 16.5, 20.7, 133.28]]) {
    box(l, roof, -rear, r, h - 0.14, -front, 0x736e6a)
    box(l, h - 0.14, -rear, r, h, -front, 0x908b82, 5)
  }
}
