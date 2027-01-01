import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { curtainGrid } from '../../kit/curtain.js'
import { roofCap } from '../../kit/roofs.js'

const silver = 0xb6bdb8, blade = 0xd6dbd6, gasket = 0x253338, reveal = 0x172428
const glass = [0x355454, 0x516f70, 0x456865, 0x335556, 0x56766e]
const high = [0x88a3a6, 0x789699, 0x7c9798, 0x85a09f]

// The three wide lights at the foot have no central dark divider.
function lobby(f, seams, h) {
  const w = f.length
  panel(f, 0, -0.52, w, h, 0, gasket)
  const bays = [0, ...seams, w]
  const panes = [0x273b3e, 0xa27b52, 0x805f43, 0xb08e61, 0x324043]
  for (const [i, color] of panes.entries()) {
    const a = bays[i], b = bays[i + 1]
    if (i === 0 || i === 4) {
      panel(f, a, 0.07, b, h, 0.021, color, 9.375)
      continue
    }
    // Warm glass down to the foot of each wide opening, not just over the doors.
    panel(f, a, 0.07, b, 3.06, 0.021, color, 9.25)
    panel(f, a, 3.16, b, h, 0.035, 0xbe9861, 9.25)
  }
  f.box(seams[0], 0.08, 0.005, seams[3], 0.19, 0.046, 0xb08e61)
  f.box(seams[0], 3.06, 0.005, seams[3], 3.16, 0.075, 0xe2c086)
  for (const x of bays) f.box(x - 0.06, 0, -0.01, x + 0.06, h, 0.155, blade)
  const [, l, r] = seams
  // Seat the door frame inside the blades and return its hardware to the pane.
  const mid = (l + r) / 2
  for (const x of [l + 0.095, mid, r - 0.095])
    f.box(x - 0.035, 0.095, 0.01, x + 0.035, 2.405, 0.14, gasket)
  for (const y of [0.05, 2.45]) f.box(l + 0.06, y - 0.045, 0.01, r - 0.06, y + 0.045, 0.145, gasket)
  for (const x of [mid - 0.12, mid + 0.12])
    f.box(x - 0.018, 0.8, 0.01, x + 0.018, 1.37, 0.17, silver)
}

function northCrown(f, bottom, rim) {
  // Preserve the dark strip's bounds; its setback is inferred, not a laser depth.
  const l = 0.62, r = f.length - l, head = rim - 1.11
  panel(f, 0, bottom, l, head, 0, silver)
  panel(f, r, bottom, f.length, head, 0, silver)
  panel(f, 0, head, f.length, rim, 0, silver)
  rectReveal(f, l, bottom, r, head, { to: -0.155, color: silver, light: [1, 0.72, 0.5, 0.8] })
  panel(f, l, bottom, r, head, -0.155, gasket)
}

function curtain(f, side, fit) {
  const w = f.length, front = side === 0
  const count = Math.round(w / 2.25)
  const bays = front ? [0, ...fit.seams, w] : Array.from({length: count + 1}, (_, i) => w * i / count)
  const levels = [...fit.shaft, ...Array.from({length: 17}, (_, i) => fit.shaft[2] + (i + 1) * fit.pitch)]
  if (front) lobby(f, fit.seams, fit.lobby)
  else panel(f, 0, -0.52, w, fit.lobby, 0, 0x334744, 9.375)
  curtainGrid(f, {
    bays, levels, bottom: fit.lobby, z: 0,
    glass(col, row) {
      const tones = row > 8 ? high : glass
      return tones[(row + 2 * col + side) % tones.length]
    },
    rail(y, row) {
      const lo = row ? levels[row - 1] : fit.lobby
      const sill = lo + (row ? 1.61 : 1.79)
      panel(f, 0, lo, w, sill, 0.026, !front && row > 8 ? 0x415459 : 0x203035)
      panel(f, 0, lo, w, lo + 0.08, 0.04, reveal)
      panel(f, 0, sill - 0.045, w, sill + 0.025, 0.043, gasket)
      if (front && row < 4) {
        // Partial pale blinds and warm interior patches visible through the glass.
        const i = [1, 3, 1, 2][row], l = bays[i], r = bays[i + 1]
        panel(f, l, sill, r, y, 0.021, 0xb29258, 9.25)
        const mid = (l + r) / 2
        panel(f, l, sill + (row === 0 ? 0.8 : 1.65), mid, y, 0.035, 0x758d81)
        panel(f, mid, sill + (row === 0 ? 0.91 : 1.42), r, y, 0.035, 0x637675)
      }
    },
    mullion: {half: 0.063, back: -0.025, front: 0.155, color: front ? blade : silver},
  })
  if (front) {
    for (const x of fit.seams) {
      f.box(x - 0.031, 0, 0.146, x + 0.031, levels.at(-1), 0.19, 0xe2e1d5)
    }
  }
  for (let i = 1; i < bays.length; i++) {
    if (bays[i] - bays[i - 1] < 1) continue
    const x = (bays[i - 1] + bays[i]) / 2
    f.box(x - 0.021, front ? fit.lobby : 0, front ? -0.01 : 0.008, x + 0.021, levels.at(-1), 0.075, gasket)
  }
  if (front) northCrown(f, levels.at(-1), fit.rim)
  else {
    panel(f, 0, levels.at(-1), w, fit.rim, 0, silver)
    panel(f, 0.62, levels.at(-1), w - 0.62, fit.rim - 1.11, 0.025, gasket)
  }
  f.box(0, fit.roof, -0.18, w, fit.rim, -0.012, 0x84918d)
  f.box(0, fit.rim - 0.12, -0.21, w, fit.rim + 0.015, 0.075, silver)
}

export function draw(batch, {ring, fit}) {
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68))
  walls.forEach((f, i) => curtain(f, i, fit))
  const f = walls[0], k = TILE / 4096
  const [a, b] = ring, u = (b[0] - a[0]) * k / f.length, v = (b[1] - a[1]) * k / f.length
  roofCap(f, ring.map(([x, z]) => [
    k * ((x - a[0]) * u + (z - a[1]) * v),
    k * ((z - a[1]) * u - (x - a[0]) * v),
  ]), fit.roof, 0x828b89)
  // Raised patches, mirrored from the west-origin laser sections.
  for (const [l, r, a, b] of [[5.9, 8, 4, 12], [2, 7, 20, 30]])
    f.box(f.length - r, fit.roof - 0.05, -b, f.length - l, fit.screen, -a, 0x657573)
}
