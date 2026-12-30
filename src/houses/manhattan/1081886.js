import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { curtainGrid } from '../../kit/curtain.js'
import { cappedSteps } from '../../kit/entrances.js'

const brick = 0xe4c996, buff = 0xc9af82, concrete = 0xadb1a9, edge = 0xd9dbd2
const dark = 0x303537, steel = 0x969d9c, roof = 0x858783
const blue = [0x457ea1, 0x4c86a9, 0x538aae], glass = [0x455967, 0x657988, 0x516a78]

// West 186th. Two ribbons of opening lights between three blue fields.
function returnWall(f, h) {
  const end = f.length - 1.75
  panel(f, end, 4.3, f.length, h, 0, brick)
  const bays = Array.from({ length: 19 }, (_, i) => end * i / 18)
  curtainGrid(f, {
    bays, bottom: 4.3, levels: [6.04, 6.86, 7.66, 9.16, 10.05, 10.87, h], z: 0,
    glass(i, j) {
      return (j % 3 === 0 ? blue : glass)[(i + j) % 3]
    },
    rail(y) { f.box(0, y - 0.044, -0.035, end, y + 0.016, 0.08, steel) },
    mullion: { half: 0.047, back: -0.05, front: 0.12, color: edge },
  })
  for (const col of [10, 14]) {
    for (const y of [7.16, 10.43]) {
      const x = bays[col] + 0.72
      f.box(x - 0.44, y, 0.02, x + 0.44, y + 0.55, 0.64, steel)
      panel(f, x - 0.38, y + 0.07, x + 0.38, y + 0.48, 0.65, dark)
      for (let i = 0; i < 5; i++) {
        const a = y + 0.09 + 0.08 * i
        f.box(x - 0.37, a, 0.64, x + 0.37, a + 0.027, 0.67, concrete)
      }
    }
  }
}

function entrance(f, stair, h) {
  const w = stair.length
  curtainGrid(stair, {
    bays: [0.29, 1.18, 2.08, w - 0.29], bottom: 1.08,
    levels: [3.72, 4.72, 6.2, 8.59, 11.06, h - 0.14], z: 0,
    glass(i, j) { return [0x293033, 0x303940, 0x343e43][(i + j) % 3] },
    rail(y) { stair.box(0, y - 0.04, -0.04, w, y + 0.035, 0.065, dark) },
    mullion: { half: 0.037, back: -0.045, front: 0.092, color: dark },
  })
  for (const x of [0, w - 0.29]) stair.box(x, -0.48, -0.24, x + 0.29, h + 0.12, 0.16, brick)
  stair.box(0.29, h - 0.14, -0.16, w - 0.29, h, 0.04, dark)
  f.box(6.34, -0.52, 0.42, 9.62, 1.08, 1.94, concrete)
  f.box(6.14, 3.62, 0.54, 9.69, 3.8, 2.32, edge)
  f.box(6.14, 3.59, 0.57, 9.69, 3.65, 2.34, steel)
  const end = cappedSteps(f, {
    start: 1.94, height: 1.08, risers: 6, run: 0.3, bottom: -0.4, thickness: 0.046,
    nosing: 0.023, body: [6.38, 9.56, steel], tread: [6.38, 9.56, 0xe6ba55],
  })
  for (const x of [6.18, 9.56]) {
    f.box(x, -0.48, 0.65, x + 0.2, 1.73, end, concrete)
    f.box(x - 0.02, 1.73, 0.65, x + 0.22, 1.79, end, edge)
  }
}

// Perforated screen, simplified as inset fields with open diagonal webs.
function screen({ box, face }) {
  for (const [a, b] of [[-0.86, 2.06], [3.68, 6.2], [9.72, 15.44]]) {
    box(a, -0.5, 3.25, b, 0.44, 3.46, concrete)
    box(a, 2.11, 3.22, b, 2.23, 3.49, edge)
    const count = Math.round((b - a) / 0.32), dx = (b - a) / count
    for (let i = 0; i < count; i++) {
      const x = a + dx * i
      for (let j = 0; j < 5; j++) {
        const y = 0.44 + j * 0.334
        for (const s of [1, -1]) {
          const p = (u, v) => [x + dx * u, y + 0.167 * (1 + s * (2 * v - 1)), 3.37]
          face([p(0, 0), p(0.24, 0), p(1, 0.76), p(1, 1)], concrete)
          face([p(0, 0), p(0, 0.24), p(0.76, 1), p(1, 1)], concrete)
        }
      }
      box(x, 2.22, 3.32, x + 0.035, 3.17, 3.36, dark)
    }
    box(a, 3.11, 3.32, b, 3.16, 3.37, dark)
    for (let i = 0; i <= count; i += 1) {
      if (i % 4 && i !== count) continue
      const x = a + i * dx
      box(x - 0.085, -0.4, 3.2, x + 0.085, 2.3, 3.52, steel)
    }
  }
}

export function draw(batch, spec) {
  const { ring, fit: { deck, parapet } } = spec
  const frame = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = frame(0)
  const scale = f.length / 194
  const plan = ring.map(([x, z]) => {
    const a = x - ring[0][0], b = z - ring[0][1]
    return [(-5 * a + 13 * b) * scale, (-13 * a - 5 * b) * scale]
  })
  roofCap(f, plan, deck, roof)
  roofCap(f, plan, 4.3, 0x898a81)
  for (let i = 0; i < ring.length; i++) {
    const g = frame(i)
    if (i !== 2 && i !== 7) panel(g, 0, 4.3, g.length, parapet, 0, i === 0 || i === 4 ? brick : buff)
    g.box(0, deck - 0.03, -0.16, g.length, parapet - 0.05, -0.01, buff)
    g.box(0, parapet - 0.05, -0.18, g.length, parapet + 0.01, 0.025, steel)
  }
  f.box(6.64, deck - 0.04, -27.45, 9.6, 14.54, -22.8, steel)
  // The open corner is carried on posts; the shaded inner wall is inferred.
  f.box(3.85, -0.56, -27.62, 15.42, 4.28, -3.62, 0x766b59)
  for (const z of [-0.37, -7.32, -14.59, -21.85, -27.3]) {
    f.box(0.07, -0.56, z - 0.31, 0.72, 4.32, z + 0.31, edge)
    f.box(0.05, -0.56, z - 0.33, 0.74, 1.33, z + 0.33, dark)
    f.box(0.1, 3.86, z - 0.23, 4.05, 4.31, z + 0.23, concrete)
  }
  f.box(14.72, -0.56, -0.85, 15.35, 4.33, -0.2, edge)
  f.box(2.27, 8.44, -0.03, 4.04, 10.3, 0.105, 0xb1a58c)
  panel(f, 2.49, 8.79, 3.82, 10.01, 0.125, 0x897e69)
  returnWall(frame(7), parapet)
  entrance(f, frame(2), parapet)
  screen(f)
}
