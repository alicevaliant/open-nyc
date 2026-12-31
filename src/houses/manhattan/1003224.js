import { turned } from '../../kit/profiles.js'
import { rowFrame } from '../../row-frame.js'

const ivory = 0xe5dcc9, ledge = 0xf1e8d5, biscuit = 0xb8afa2, brick = 0xb58c7b
const metal = 0x839193, recess = 0x42464a, stone = 0x50585b
const panes = [0x627982, 0x75858a, 0x4b626d, 0x576974, 0x69828f]

// A curtain wall turning the Jefferson corner: projected fins over three
// levels below the terrace; a separate, deeper glass box above the opening.
function curtain(face, side, wall, a, b, count, levels, zone) {
  const pt = (x, y, d) => side ? [wall - d, y, x] : [x, y, wall + d]
  function pane(l, y, r, h, d, tint, kind = 0) {
    face([pt(l, y, d), pt(r, y, d), pt(r, h, d), pt(l, h, d)], tint, kind)
  }
  const base = levels[0], top = levels.at(-1)
  const step = (b - a) / count
  // Half-width end lights on the projecting box and at the corner below.
  const split = zone === 'cap' || zone === 'base'
  const bays = split ? count + 1 : count
  const seam = i => a + (split ? i - 0.5 : i) * step
  for (let i = 0; i < bays; i++) {
    const l = i ? seam(i) : a, r = i === bays - 1 ? b : seam(i + 1)
    for (let j = 1; j < levels.length; j++) {
      const color = zone === 'cap' ? (j === 2 ? 0x94adb5 : 0x586e7a) : panes[(i * 3 + j) % 5]
      const head = levels[j] - (zone === 'base' ? 0.86 : 0)
      pane(l, levels[j - 1], r, head, 0.026, color, 9.375)
    }
    pane(l, base, l + 0.065, top, 0.094, metal)
    face([pt(l, base, 0.026), pt(l, base, 0.094), pt(l, top, 0.094), pt(l, top, 0.026)], recess)
    face([pt(l + 0.065, base, 0.026), pt(l + 0.065, base, 0.094), pt(l + 0.065, top, 0.094), pt(l + 0.065, top, 0.026)], recess)
  }
  for (const y of levels) {
    if (zone === 'base' && y > base) pane(a, y - 0.86, b, y, 0.026, 0x344149)
    pane(a, y - 0.085, b, y + 0.085, 0.102, metal)
    if (!split) pane(a, y - 0.06, b, y + 0.02, 0.11, recess)
    face([pt(a, y - 0.085, 0), pt(a, y - 0.085, 0.102), pt(b, y - 0.085, 0.102), pt(b, y - 0.085, 0)], recess)
  }
}

function podium({ face, box }) {
  box(-21.1, -0.42, -53, 0, 11, -0.65, stone)
  box(0, -0.42, -30.7, 62.4, 11, -0.65, stone)
  box(0, -0.42, -32.83, 2.5, 11, -30.7, biscuit)
  box(14, -0.42, -32.7, 62.4, 11, -30.7, biscuit)
  box(17.15, -0.42, -49.9, 37.3, 5.67, -32.7, biscuit)
  box(37.3, -0.42, -53.9, 62.3, 4.17, -32.7, biscuit)
  box(62.4, -0.42, -32.5, 81.1, 11, -4.65, biscuit)
  for (const side of [false, true]) {
    curtain(face, side, side ? -21.1 : -0.65, side ? -19.65 : -21.1, side ? -0.65 : 62.4,
      side ? 15 : 65, [1.16, 4.25, 7.64, 10.46], 'base')
  }
  box(-21.1, 10.55, -1, 62.4, 10.98, -0.53, metal)
  // The second round pier on Jefferson is well beyond the Madison setback.
  // Return the open slot and its rail past it; the inner wall is inferred.
  box(-21.1, 11, -52.95, 0, 13.4, -13.4, stone)
  box(-18.7, 11, -13.4, 0, 13.4, -4.9, stone)
  curtain(face, true, -18.7, -13.4, -4.9, 7, [11, 13.4])
  const pier = { profile: [[11, 0.37], [13.4, 0.37]], color: ivory, segments: 12 }
  for (const x of [-20.56, -13.9, -6.8, -0.55]) turned({ face }, x, -1.32, pier)
  turned({ face }, -20.56, -6.6, pier)
  box(-21.08, 11, -13.4, -20.99, 11.54, -0.85, 0x819699, 9.375)
  box(-21.1, 11.54, -13.4, -20.96, 11.61, -0.9, metal)
  box(-21.1, 11, -0.85, 0, 11.54, -0.75, 0x819699, 9.375)
  box(-21.1, 11.54, -0.9, 0, 11.61, -0.67, metal)
  box(-21.1, 13.4, -52.95, 0, 18.14, 0.98, stone)
  const levels = [13.43, 14.15, 17.42, 18.12]
  curtain(face, false, 0.98, -21.1, 0, 16, levels, 'cap')
  curtain(face, true, -21.1, -19.65, 0.98, 16, levels, 'cap')
  box(-14, 18.14, -44, -3.1, 21.8, -7.8, metal)
  box(-11, 21.8, -41, -4.4, 24.14, -28, stone)
  box(-11, 21.8, -25, -4.4, 24.13, -10, stone)
  box(0, 11, -15.2, 12.9, 14.46, -4.8, biscuit)
  box(0, 14.46, -15.2, 12.9, 18.1, -10, metal)
}

function tower({ box, face }) {
  // The two upper blocks shift relative to the long row of brick spandrels.
  box(12.9, 11, -32.7, 81.1, 46.54, -4.65, ivory)
  box(-2.45, 18.14, -32.83, 0, 53.33, -15.2, ivory)
  box(0, 11, -32.83, 12.9, 53.33, -15.2, ivory)
  box(12.9, 46.54, -32.83, 28.9, 53.33, -15.2, ivory)
  box(28.9, 46.54, -27.8, 76.65, 53.07, -9.45, biscuit)
  box(2.6, 53.33, -25.3, 9.4, 55.57, -17.5, metal)
  box(53.6, 53.07, -22.7, 61, 57.23, -14.4, metal)
  box(69.8, 53.07, -26, 75.1, 58.27, -11.5, stone)
  const rect = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  // Vertical expansion joints and slot in the pale west wall.
  for (const [x, l, r, base, top, slit] of [[-2.45, -32.83, -15.2, 18.14, 53.33, -24], [12.9, -15.2, -4.65, 14.46, 46.54, -14.6]]) {
    const strip = (a, y, b, h, offset, color, kind = 0) => face([[x - offset, y, a], [x - offset, y, b],
      [x - offset, h, b], [x - offset, h, a]], color, kind)
    strip(slit, base, slit + 1.3, top - 0.55, 0.04, 0x50616d, 9.375)
    for (let y = top - 3.5; y > base; y -= 3.5) {
      strip(l, y, r, y + 0.042, 0.022, biscuit)
      strip(slit, y, slit + 1.3, y + 0.22, 0.06, metal)
    }
    for (let z = l + 1.5; z < r; z += 1.5) strip(z, base, z + 0.023, top, 0.018, 0xc7bfac)
  }
  curtain(face, false, -15.2, -2.45, 12.9, 12, [18.18, 21.6, 25.1, 28.6, 32.1, 35.6, 39.1, 42.6, 46.5])
  for (let j = 0; j < 11; j++) {
    const y = 47.1 + 0.5 * j
    rect(-2.1, y, 12.6, y + 0.28, -15.14, stone)
    box(-2.1, y, -15.15, 12.6, y + 0.08, -15.01, ledge)
  }
  box(12.86, 46.42, -5.1, 81.15, 46.69, -3.94, ledge)
  // Three narrow lights per bay; two adjacent recessed curtain panels.
  for (let i = 0; i < 10; i++) {
    const cx = 12.9 + (i + 0.5) * 6.82
    const l = cx - 2.21, r = cx + 2.21
    rect(l, 11.05, r, 46.35, -4.6, brick)
    for (const x of [l - 0.21, r]) box(x, 11, -4.65, x + 0.21, 46.42, -4.04, ivory)
    if (i === 3 || i === 4) {
      curtain(face, false, -4.6, l, r, 3, [14.7, 18.25, 21.8, 25.35, 28.9, 32.45, 36, 39.55])
      box(l, 14.43, -4.6, r, 14.7, -4.18, biscuit)
    }
    for (let j = 0; j < 9; j++) {
      if ((i === 3 || i === 4) && j > 0 && j < 8) continue
      const y = j === 8 ? 40.5 : 11.64 + 3.55 * j, h = j === 8 ? 45.58 : y + 1.66
      for (let k = -1; k <= 1; k++) {
        const x = cx + 1.38 * k
        rect(x - 0.59, y, x + 0.59, h, -4.54, recess)
        rect(x - 0.5, y + 0.1, x + 0.5, h - 0.09, -4.485, panes[(j + k + 1) % 5], 9.375)
        rect(x - 0.59, y - 0.065, x + 0.59, y + 0.035, -4.46, metal)
        if (j === 8) rect(x - 0.5, h - 1.08, x + 0.5, h - 1, -4.44, metal)
      }
    }
    for (let j = 0; j < 6; j++) rect(l, 39.58 + 0.12 * j, r, 39.65 + 0.12 * j, -4.47, biscuit)
  }
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  podium(frame)
  tower(frame)
}
