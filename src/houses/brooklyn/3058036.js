import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'

const brick = 0x895442, pale = 0xe4cba6, sand = 0xc4ab8b, dark = 0x403633
const iron = 0x333435, roof = 0x56595b, red = 0x933426, shade = 0x67453a

// x follows the portico, d inward. First sixteen points lie on the tile ring.
function shell({ face }, ring) {
  const p = ring.map(([x, z], i) => {
    const dx = x - ring[0][0], dz = z - ring[0][1], k = TILE / 4096 / Math.hypot(2, 14)
    const h = i === 11 ? 5.83 : i >= 7 && i <= 10 ? 3.58 : i === 5 || i === 6 ? 6.97 : 6.72
    return [(2 * dx + 14 * dz) * k, h, (2 * dz - 14 * dx) * k]
  })
  const lower = (i, h) => [p[i][0], h, p[i][2]]
  p.push(
    [3.21, 7.64, -0.1], [3.2, 7.65, -3.25], // entrance ridge
    [-1.8, 9.66, -7.65], [7.75, 9.66, -7.65], // main ridge
    [3, 9.04, -9.25], [3, 9.04, -13.1], // rear hip
    [-1.77, 6.97, -17.38], [-1.77, 6.97, -13.93],
    [-1.77, 5.83, -16.18], [-1.77, 5.83, -13.93],
    [-1.77, 3.58, -17.38], [-1.77, 3.58, -16.18], lower(11, 3.58), lower(12, 5.83),
    [-1.77, 6.97, -16.18],
  )
  for (const [light, triangles] of [
    [0.87, [[0,1,16],[0,16,15],[15,16,17],[1,2,16],[16,2,17]]],
    [1, [[14,15,18],[15,17,18],[17,19,18],[17,2,19],[2,3,19]]],
    [0.8, [[14,18,13],[3,4,19]]],
    [0.92, [[4,5,19],[13,18,12],[12,18,23],[18,20,23],[18,19,20],[19,5,20]]],
    [0.85, [[23,20,21],[23,21,22],[20,5,21],[5,6,21],[6,22,21]]],
    [1, [[11,29,25],[25,24,11],[10,9,28],[9,8,28],[8,7,28],[7,26,28],[26,27,28]]],
  ]) for (const t of triangles) face(t.map(i => p[i]), roof, 5, light)

  for (const [i, j] of [[4,5],[5,6],[6,22],[26,7],[7,8],[8,9],[9,10],[10,28],[11,29],[12,13]]) {
    face([p[i], p[j], lower(j, -0.47), lower(i, -0.47)], brick, 0, 0.8)
  }
  for (const ids of [[12,23,25,29],[11,24,27,28],[30,22,26,27],[23,30,24,25]]) {
    face(ids.map(i => p[i]), shade)
  }
}

function masonry(f, l, y, r, h) {
  panel(f, l, y, r, h, 0, brick)
  for (let i = 1; y + i * 0.09 < h; i++) {
    const a = y + i * 0.09
    panel(f, l, a - 0.013, r, a, 0.008, 0xa17661)
    for (let x = l + (i % 4) * 0.36; x + 0.23 < r; x += 1.79) {
      panel(f, x, a - 0.084, x + 0.213, a - 0.017, 0.008, i % 3 ? 0x724234 : 0x9f5a40)
    }
  }
}

function cornice(f, dentils = true, intervals = [[0, f.length]]) {
  const { box, length: w } = f
  for (const [l, r] of intervals) {
    box(l, -0.47, -0.09, r, 1.04, 0.07, sand)
    box(l, 1.04, -0.06, r, 1.19, 0.16, pale)
    box(l, 1.19, -0.05, r, 1.33, 0.09, sand)
  }
  box(0, 5.25, -0.03, w, 5.4, 0.08, pale)
  box(0, 5.86, -0.05, w, 5.94, 0.12, dark)
  box(0, 5.94, -0.05, w, 6.16, 0.08, shade)
  if (dentils) for (let x = 0.025; x + 0.1 < w; x += 0.167) box(x, 5.97, 0.04, x + 0.097, 6.17, 0.17, pale)
  box(-0.08, 6.16, -0.13, w + 0.08, 6.29, 0.24, sand)
  box(-0.1, 6.29, -0.18, w + 0.1, 6.4, 0.29, pale)
  box(0, 6.4, -0.06, w, 6.72, 0.065, sand)
}

// The outer frame has two reveals. The lower aperture itself holds a
// staggered pair of sashes; the upper light sits behind the broad transom.
function sash(f, x, ac) {
  const { box, face } = f, l = x - 0.645, r = x + 0.645
  const bronze = 0x635344, stile = 0.102
  sashFrame(f, l, 2.1, r, 4.93, {
    stiles: [stile, 0, bronze], rails: [0.13, 0, bronze], inset: stile, at: [2.1, 4.8],
  })
  box(l - 0.01, 4.08, -0.045, r + 0.01, 4.25, 0.055, bronze)
  for (const [y, h] of [[2.23, 4.08], [4.25, 4.8]]) {
    rectReveal(f, l + stile, y, r - stile, h, { to: -0.105, color: dark, light: [1, 0.82, 0.62, 0.72] })
  }
  const split = ac ? 3 : 3.13
  for (const [y, h, z, glass] of [
    [2.23, split, -0.16, 0xb6b19c],
    [split, 4.08, -0.23, ac ? 0xafafa3 : 0xd1c2a8],
    [4.25, 4.8, -0.21, 0xd3ceba],
  ]) {
    const a = l + stile, b = r - stile, rail = 0.065
    sashFrame(f, a, y, b, h, {
      stiles: [rail, -0.105, dark], rails: [rail, -0.105, dark], inset: rail, at: [y, h - rail],
    })
    rectReveal(f, a + rail, y + rail, b - rail, h - rail, { from: -0.105, to: z, color: bronze, light: [1, 0.8, 0.62, 0.74] })
    panel(f, a + rail, y + rail, b - rail, h - rail, z, glass, 9.375)
  }
  box(l + stile, split - 0.04, -0.11, r - stile, split + 0.04, -0.05, bronze)
  for (let i = 0; i < 13; i++) {
    const a = x - 0.635 + i * 0.1
    panel(f, a, 4.95, a + 0.082, 5.25, 0.022, i % 3 ? 0x714538 : 0x91523e)
  }
  box(x - 0.6, 5.39, -0.02, x + 0.6, 5.87, 0.12, sand)
  const key = [[x - 0.105, 4.96], [x + 0.105, 4.96], [x + 0.14, 5.39], [x - 0.14, 5.39]]
  face(key.map(p => [...p, 0.16]), pale)
  for (const [i, light] of [0.56, 0.78, 1, 0.72].entries()) {
    const a = key[i], b = key[(i + 1) % 4]
    face([[...a, 0.16], [...b, 0.16], [...b, 0], [...a, 0]], sand, 0, light)
  }
  box(x - 0.145, 1.5, -0.025, x + 0.145, 1.79, 0.042, pale)
  if (ac) {
    box(x - 0.38, 2.32, -0.16, x + 0.38, 2.91, 0.42, dark)
    box(x - 0.37, 2.35, 0.41, x + 0.37, 2.91, 0.46, 0xd3ccc2)
    for (let i = 0; i < 7; i++) panel(f, x - 0.32, 2.4 + i * 0.073, x + 0.32, 2.434 + i * 0.073, 0.47, 0x776f69)
    for (const a of [x - 0.28, x + 0.28]) {
      box(a - 0.02, 2.29, 0, a + 0.02, 2.33, 0.37, iron)
      box(a - 0.02, 2.1, 0.05, a + 0.02, 2.29, 0.10, iron)
    }
  }
}

function wing(f, centers, ac = false) {
  const { box, length: w } = f
  cornice(f)
  masonry(f, 0, 1.33, w, 2.1)
  masonry(f, 0, 4.93, w, 5.86)
  let a = 0
  for (const x of centers) {
    masonry(f, a, 2.1, x - 0.645, 4.93)
    sash(f, x, ac && x === centers.at(-1))
    a = x + 0.645
  }
  masonry(f, a, 2.1, w, 4.93)
  box(centers[0] - 0.89, 1.91, -0.04, a + 0.24, 2.1, 0.13, pale)
}

// A pointed shield overlaps the lintel and reaches up into the dentils.
// Taper the rim back to the wall and recess the central field.
function crest(f, c) {
  const rim = [[0, 5.25], [0.29, 5.43], [0.39, 5.68], [0.43, 6.01], [0, 5.91]]
  for (const s of [-1, 1]) {
    const trace = (scale, z) => rim.map(([x, y]) => [c + s * x * scale, 5.66 + (y - 5.66) * scale, z])
    const back = trace(1.2, 0.09), edge = trace(1, 0.35), field = trace(0.76, 0.3)
    for (let i = 0; i < rim.length - 1; i++) {
      f.face([back[i], back[i + 1], edge[i + 1], edge[i]], sand, 0, s === 1 ? 0.64 : 0.8)
      f.face([edge[i], edge[i + 1], field[i + 1], field[i]], pale)
      f.face([field[i], field[i + 1], [c, 5.66, 0.28]], sand, 0, 0.88)
    }
  }
  roundel(f, { x: c, y: 6.04, segments: 12 }, ({ band, disc }) => {
    band(0.17, 0.08, 0.14, 0.38, sand, 0, 0.75)
    band(0.14, 0.38, 0.068, 0.34, pale)
    disc(0.068, 0.34, sand, 0, 0.65)
  })
}

function entrance(f) {
  const { box, length: w } = f, c = w / 2
  // Cornice and base return across the entrance except at the threshold.
  cornice(f, true, [[0, c - 1.17], [c + 1.17, w]])
  masonry(f, 0, 1.33, c - 1.17, 5.86)
  masonry(f, c + 1.17, 1.33, w, 5.86)
  masonry(f, c - 1.17, 5.08, c + 1.17, 5.86)
  box(c - 1.17, 0.86, -0.4, c + 1.17, 5.08, -0.32, red)
  for (const x of [c - 0.55, c + 0.55]) {
    panel(f, x - 0.4, 1.54, x + 0.4, 3.54, -0.3, 0x45545b, 9.375)
    sashFrame(f, x - 0.43, 1.5, x + 0.43, 3.58, {
      stiles: [0.04, -0.32, -0.24, red], rails: [0.05, -0.32, -0.24, red], inset: 0.04, at: [1.5, 3.53],
    })
    box(x - 0.41, 1.01, -0.31, x + 0.41, 1.39, -0.27, 0x783220)
    box(x - 0.48, 3.61, -0.32, x + 0.48, 3.82, -0.26, 0x783220)
  }
  box(c - 0.052, 0.86, -0.3, c + 0.052, 3.87, -0.2, red)
  panel(f, c - 1.03, 4.08, c + 1.03, 4.96, -0.28, 0xb8b19d, 9.375)
  sashFrame(f, c - 1.17, 4.04, c + 1.17, 5.08, {
    stiles: [0.14, -0.32, -0.14, red], rails: [0.12, -0.32, -0.14, red], inset: 0.14, at: [4.96],
  })
  box(c - 1.17, 3.86, -0.31, c + 1.17, 4.04, -0.09, red)
  for (const sign of [-1, 1]) {
    const x = c + sign * 1.31
    box(x - 0.14, 0.84, -0.39, x + 0.14, 5.28, 0.126, sand)
    box(x - 0.052, 0.9, 0.12, x + 0.052, 5.23, 0.18, pale)
    box(x - 0.1, 3.9, 0.1, x + 0.1, 4.1, 0.33, iron)
    panel(f, x - 0.084, 3.93, x + 0.084, 4.07, 0.345, pale)
  }
  // A projecting moulding wraps the lintel above the recessed transom.
  box(c - 1.45, 5.08, -0.38, c + 1.45, 5.5, 0.13, sand)
  box(c - 1.36, 5.13, 0.12, c + 1.36, 5.24, 0.18, pale)
  box(c - 1.47, 5.43, 0.11, c + 1.47, 5.51, 0.19, pale)
  box(c - 1.06, 5.34, -0.04, c + 1.06, 5.87, 0.1, sand)
  crest(f, c)
  box(0.42, 6.49, -0.39, w - 0.42, 7.56, 0.065, sand)
  box(1.19, 6.56, -0.42, w - 1.19, 7.92, 0.18, pale)
  box(1.12, 7.89, -0.45, w - 1.12, 7.96, 0.24, sand)
  lettering(f, 'BROOKLYN', c, 7.38, 0.21, 2.55, 0.31, dark, 1, 0)
  lettering(f, 'PUBLIC LIBRARY', c, 6.96, 0.21, 3.36, 0.29, dark, 1, 0)
}

function approach({ face, box }) {
  box(1.29, -0.45, -0.43, 5.34, 0.86, 1.86, sand)
  for (let i = 0; i < 5; i++) box(1.4, -0.31, 1.86 + i * 0.31, 5.23, 0.72 - i * 0.144, 2.17 + i * 0.31, sand)
  for (const x of [1.47, 4.94]) {
    box(x - 0.061, 0.86, 1.53, x + 0.061, 4.24, 1.65, iron)
    box(x - 0.13, 4.09, 1.46, x + 0.13, 4.25, 1.72, dark)
    const bulb = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, 1.59 + r * Math.sin(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      for (const [y, r, h, s] of [[4.22, 0.105, 4.35, 0.23], [4.35, 0.23, 4.53, 0.23], [4.53, 0.23, 4.65, 0.105]]) {
        face([bulb(i, y, r), bulb(i + 1, y, r), bulb(i + 1, h, s), bulb(i, h, s)], 0xfff5d8)
      }
      face([bulb(i, 4.65, 0.105), bulb(i + 1, 4.65, 0.105), [x, 4.68, 1.59]], 0xfff5d8)
    }
    for (let k = -6; k <= 6; k++) {
      const p = x + k * 0.071
      box(p, 0.85, 0.32, p + 0.026, 3.48, 0.36, iron)
    }
    for (const y of [1.17, 3.28]) box(x - 0.44, y, 0.3, x + 0.47, y + 0.055, 0.37, iron)
  }
  const start = 5.34, end = 13.62, high = 0.86, low = 0.04
  for (const z of [0.23, 1.79]) {
    face([[start, -0.33, z], [end, -0.33, z], [end, low, z], [start, high, z]], sand)
    for (let i = 0; i <= 34; i++) {
      const x = start + (end - start) * i / 34, y = high + (low - high) * i / 34
      box(x - 0.018, y, z - 0.021, x + 0.018, y + 1.14, z + 0.021, iron)
    }
    for (const y of [0.15, 0.89, 1.07]) {
      face([[start, high + y, z], [end, low + y, z], [end, low + y + 0.053, z], [start, high + y + 0.053, z]], iron)
    }
  }
  face([[start, high, 0.23], [end, low, 0.23], [end, low, 1.79], [start, high, 1.79]], sand)
}

export function draw(batch, { ring }) {
  const edge = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = edge(0)
  shell(f, ring)
  entrance(f)
  approach(f)
  wing(edge(2), [2.01, 3.71, 5.42], true)
  wing(edge(14), [2.4, 4.1, 5.8])
  wing(edge(3), [1.61])
  for (const i of [1, 13, 15]) {
    const e = edge(i)
    cornice(e, i !== 13)
    panel(e, 0, 1.33, e.length, 5.86, 0, brick)
  }
}
