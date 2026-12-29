import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// West End Avenue, W 105th to the right. Keep both deep court cuts.
function shell(batch, ring) {
  const grade = -0.68, roof = 43.02
  const path = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  const ids = path.map(([x, z]) => batch.vertex(x, grade + roof, z, 0x79716a, 1, 5))
  for (const i of earcut(path.flat())) batch.indices.push(ids[i])
  const frames = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % ring.length], grade))
  for (const [i, f] of frames.entries()) {
    const w = f.length
    if ([0, 1, 9, 15].includes(i)) continue
    const street = i === 16 || i === 17
    const top = street ? 45.06 : 43.35
    f.face([[0, -1.4, 0], [w, -1.4, 0], [w, roof, 0], [0, roof, 0]],
      brick, 0, street ? 0.93 : 0.75)
    f.box(0, roof, -0.34, w, top, 0, brick)
    f.box(-0.03, top, -0.38, w + 0.03, top + 0.08, 0.05, stone)
  }
  // Footprints estimated from clusters above the roof. No inferred machinery.
  const { box } = frames[0]
  for (const [l, b, r, d, h] of [
    [9.9, -11.9, 13.4, -9.2, 46.54], [10.6, -44.5, 13.5, -41.8, 46.72],
    [3.6, -35.5, 10.9, -26.7, 46.44], [4.4, -29.5, 7.7, -26.8, 49.33],
    [14, -28, 17.8, -24, 53.66],
  ]) {
    box(l, roof, b, r, h - 0.14, d, brick)
    box(l - 0.06, h - 0.14, b - 0.06, r + 0.06, h, d + 0.06, 0x70665c, 5)
  }
  return frames
}

const brick = 0x72655d, stone = 0xd8d1c5, trim = 0xf1e8dc, shade = 0x9d8871
const sash = 0x302c29
const levels = [1.62, 5.22, 8.77, 12.02, 15.3, 18.6, 21.9, 25.17, 28.47, 31.8, 35.1, 38.78, 41.78]

function panel(f, a, b, c, d, z, color, kind = 0) {
  f.face([[a, b, z], [c, b, z], [c, d, z], [a, d, z]], color, kind)
}

// Punched windows: the glass sits behind the plane of the piers.
function light(f, l, r, y, h, i, door) {
  const { face } = f, d = door ? -0.39 : -0.18
  for (const x of [l, r]) face([[x, y, 0], [x, y, d], [x, h, d], [x, h, 0]], 0x544439)
  face([[l, h, 0], [r, h, 0], [r, h, d], [l, h, d]], 0x43372f)
  face([[l, y, d], [r, y, d], [r, y, 0.12], [l, y, 0.12]], stone)
  panel(f, l - 0.05, y - 0.08, r + 0.05, y, 0.12, trim)
  panel(f, l, y, r, h, d, door ? 0x252220 : 0x374554, i % 3 ? 9.375 : 9.25)
  const rail = door ? 2.47 : y + (h - y) * 0.53
  panel(f, l, rail - 0.044, r, rail + 0.044, d + 0.025, sash)
  if (r - l > 1.65) panel(f, (l + r) / 2 - 0.055, y, (l + r) / 2 + 0.055, h, d + 0.045, sash)
}

function balcony(f, a, b, y) {
  const { box } = f
  box(a, y - 0.2, 0, b, y, 0.84, stone)
  box(a, y + 0.65, 0.59, b, y + 0.77, 0.8, trim)
  for (const x of [a + 0.12, (a + b) / 2, b - 0.12]) {
    box(x - 0.11, y, 0.49, x + 0.11, y + 0.68, 0.81, stone)
    box(x - 0.11, y - 0.48, 0, x + 0.11, y - 0.2, 0.53, shade)
  }
  for (let x = a + 0.37; x < b - 0.25; x += 0.28)
    panel(f, x - 0.052, y, x + 0.052, y + 0.68, 0.7, trim)
}

function crest(f, x, r) {
  const p = (i, h) => [x + r * Math.cos(i * Math.PI / 8), h + 0.54 * Math.sin(i * Math.PI / 8), 0.11]
  for (let i = 0; i < 8; i++) {
    f.face([p(i, 42.88), p(i + 1, 42.88), p(i + 1, 43.12), p(i, 43.12)], trim)
  }
  for (const u of [x - r, x + r]) panel(f, u - 0.09, 37.41, u + 0.09, 42.93, 0.11, trim)
}

const lintels = { 4: [2], 5: [1, 5], 6: [0], 7: [0, 1], 8: [0] }

function elevation(f, groups, avenue, middle) {
  const { length: w, box } = f
  let floor = -1.4
  for (const [i, center] of levels.entries()) {
    const color = i < 3 || i > 9 ? stone : brick
    const y = i === 0 ? 0.12 : center - (i === 11 ? 0.73 : 1.02)
    const h = i === 0 ? 2.99 : center + (i === 11 ? 0.73 : 1.02)
    const top = i === 2 ? 10.95 : i === 9 ? 33.7 : i === 12 ? 45.06 : h + 0.31
    panel(f, 0, floor, w, y, 0, color)
    let last = 0
    for (const [j, [x, width, pair]] of groups.entries()) {
      const door = avenue && !i && j === 1
      const half = door ? 1.11 : width / 2
      for (const offset of pair && !door ? [-0.75, 0.75] : [0]) {
        const l = x + offset - half, r = x + offset + half
        panel(f, last, y, l, h, 0, color)
        light(f, l, r, y, h, i + j, door)
        last = r
      }
      if (door) {
        box(x - 1.53, h, 0, x + 1.53, h + 0.4, 0.31, trim)
        for (const a of [x - 1.25, x + 1.25]) box(a - 0.13, 0, 0, a + 0.13, h, 0.21, stone)
      }
      const span = pair ? 1.49 : half + 0.13
      if (i === 9 || (avenue && lintels[i]?.includes(j)))
        panel(f, x - span, h + 0.05, x + span, h + 0.25, 0.09, stone)
      if (i === 12) crest(f, x, span)
    }
    panel(f, last, y, w, h, 0, color)
    panel(f, 0, h, w, top, 0, color)
    floor = top
  }
  // The parapet returns around the lower membrane, behind the outer skin.
  box(0, 43.02, -0.35, w, 45.06, -0.02, stone)
  for (const [y, depth, height] of [
    [7.26, 0.32, 0.2], [10.73, 0.24, 0.22], [33.55, 0.24, 0.15],
    [36.56, 0.64, 0.32], [37.05, 0.78, 0.21], [39.91, 0.16, 0.13], [45.06, 0.18, 0.08],
  ]) box(-0.02, y, -0.36, w + 0.02, y + height, depth, trim)
  // A second, much longer run of short uprights just above the corbel band.
  box(0, 37.79, 0.39, w, 37.91, 0.61, trim)
  for (let x = 0.19; x < w; x += 0.32)
    panel(f, x - 0.064, 37.26, x + 0.064, 37.79, 0.51, stone)
  for (let i = 1; i < groups.length; i++) {
    const x = (groups[i - 1][0] + groups[i][0]) / 2
    box(x - 0.14, 37.26, 0, x + 0.14, 37.79, 0.62, trim)
    box(x - 0.17, 35.97, 0, x + 0.17, 36.56, 0.46, stone)
    if (!avenue && i !== 1 && i !== groups.length - 1) continue
    panel(f, x - 0.26, 40.15, x + 0.26, 42.82, 0.025, shade)
    panel(f, x - 0.18, 40.22, x + 0.18, 42.76, 0.046, stone)
    panel(f, x - 0.47, 8.11, x + 0.47, 9.54, 0.027, shade)
    panel(f, x - 0.39, 8.2, x + 0.39, 9.45, 0.046, stone)
    f.face([[x, 8.32, 0.08], [x + 0.3, 8.85, 0.08], [x, 9.33, 0.08], [x - 0.3, 8.85, 0.08]], shade)
  }
  for (const y of [13.58, 30.18]) {
    const a = avenue ? 9.12 : middle ? 4.38 : 4.52
    const b = avenue ? 16.96 : middle ? 9.01 : 10.4
    balcony(f, a, b, y)
  }
  for (const x of avenue ? [6.77, 19.6] : [groups[0][0], groups.at(-1)[0]])
    balcony(f, x - 1.83, x + 1.83, 23.58)
}

export function draw(batch, { ring }) {
  const frames = shell(batch, ring)
  elevation(frames[0], [
    [2.67, 1.38], [6.77, 1.24, true], [11.1, 1.94], [15.1, 1.94], [19.6, 1.24, true], [24.02, 1.38],
  ], true, false)
  // The middle wing has two close-set sashes in place of the outer wings' three.
  for (const i of [1, 15]) elevation(frames[i], [
    [2.38, 1.34], [5.74, 1.08], [7.48, 1.08], [9.24, 1.08], [12.53, 1.34],
  ], false, false)
  elevation(frames[9], [[2.74, 1.43], [5.83, 1.05], [7.44, 1.05], [10.98, 1.43]], false, true)
}
