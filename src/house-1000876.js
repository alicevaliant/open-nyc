import { rowFrame } from './row-frame.js'

// Water Street first. The open service well is at the Pine Street end.
const white = 0xe6e7e4, joint = 0x89969d, lintel = 0xc4cdcd, metal = 0x303d46
const blue = [0x385366, 0x30495e, 0x435f72, 0x344d60]

function sheet({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function base(f, i, l, r, header, water) {
  // The heavy intermediate beam stops short of the tall dark corner light.
  const divided = water && i >= 1 && i <= 3
  const z = divided ? -0.92 : -0.36
  const { box } = f
  sheet(f, l, -1.1, r, header, z, 0x20303c, 9.375)
  box(l, -1.1, z, r, 0.21, -0.11, 0x62696c)
  for (let j = 1; j < 6; j++) {
    const a = l + j * (r - l) / 6
    box(a - 0.039, 0.21, z, a + 0.039, header, z + 0.085, metal)
  }
  if (divided) {
    box(l, 3.26, z, r, 4.22, 0.06, white)
    box(l, 3.1, z, r, 3.26, 0, joint)
    box(l, 2.62, z, r, 2.72, z + 0.11, lintel)
    if (i === 2) {
      // Door divisions are approximate behind the flags and pedestrians.
      const a = (l + r) / 2
      for (const x of [a - 0.69, a + 0.69]) {
        box(x - 0.69, 0.04, z, x + 0.69, 2.62, z + 0.13, metal)
        sheet(f, x - 0.61, 0.18, x + 0.61, 2.51, z + 0.15, 0x334756, 9.25)
        box(x - 0.51, 0.98, z + 0.15, x + 0.51, 1.04, z + 0.23, lintel)
      }
    }
  } else {
    box(l, 3.03, z, r, 3.15, z + 0.125, joint)
  }
}

function elevation(f, side, fit) {
  const { box, length: w } = f, bays = side % 2 ? 3 : 7
  const { beam, pitch, cap } = fit
  const spacing = w / bays
  const roofLine = beam + 30 * pitch + 0.55
  for (let i = 0; i <= bays; i++) {
    const x = spacing * i
    const l = i === 0 ? 0 : x - 0.5, r = i === bays ? w : x + 0.5
    // Continuous piers proud of the spandrels. The narrower joints carry
    // their centers through the blind panels of the crown.
    box(l, -1.1, -1, r, roofLine, 0.14, white)
    box(l, roofLine, -0.38, r, cap, 0.07, white)
    if (i === bays) break
    const end = (i + 1) * spacing - 0.5
    base(f, i, r, end, beam - 0.54, side === 0)
    for (let floor = 0; floor < 30; floor++) {
      const y = beam + pitch * floor
      sheet(f, r, y + 0.52, end, y + pitch - 0.51, -0.266,
        blue[(floor + i * 3 + side) % 4], 9.375)
    }
    for (let j = 1; j < 4; j++) {
      const a = r + j * (end - r) / 4
      sheet(f, a - 0.032, beam, a + 0.032, roofLine, -0.21, metal)
    }
    sheet(f, r, roofLine, end, cap, -0.22, 0xd6dad8)
    for (let j = 1; j < 4; j++) {
      const a = r + j * (end - r) / 4
      sheet(f, a - 0.023, roofLine, a + 0.023, cap, -0.19, 0xb0bbbf)
    }
  }
  for (let i = 0; i <= 30; i++) {
    const y = beam + pitch * i
    box(0.34, y - 0.55, i === 0 ? -1 : -0.39, w - 0.34, y + 0.55, 0.05, white)
    sheet(f, 0.38, y - 0.7, w - 0.38, y - 0.53, -0.18, metal)
    sheet(f, 0.38, y + 0.54, w - 0.38, y + 0.63, -0.14, joint)
  }
  box(0, cap - 0.91, -0.24, w, cap - 0.78, 0.09, joint)
  box(0, cap - 0.28, -0.52, w, cap, 0.12, white)
}

export function draw(batch, { ring, fit }) {
  const edges = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % 4], -0.9))
  edges.forEach((f, i) => elevation(f, i, fit))
  const { box, length: w } = edges[0], d = edges[1].length
  const { cap, deck } = fit
  // High plate, low raised strip and an open lower deck behind the screen.
  box(0.19, deck - 0.5, 0.19 - d, w - 0.19, deck, -0.19, 0x636c6e)
  box(0.25, deck, 0.25 - d, 35.65, cap, -0.25, 0x929b9c)
  box(9, cap, -17, 26, fit.strip, -9, 0xb1babc)
  box(42, deck, -20, 52, 122, -6, 0x787f80)
  box(46, 122, -19, 49, 126, -7, 0x939b9a)
}
