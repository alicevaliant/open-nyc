import { rowFrame } from './row-frame.js'

// Howard Alley and the west return, seen above the Brooklyn Bridge truss.
// Bay centres and widths in metres. The narrow lights flank the SW corner.
const south = [[3.91, 0.87], [7.48, 3.18], [12.28, 3.13], [17.25, 3.33],
  [22.25, 3.52], [26.98, 3.14], [31.81, 3.01], [36.28, 2.21]]
const west = [[2.91, 2.87], [7.58, 3.19], [12.46, 3.46], [17.21, 3.5],
  [22.31, 3.5], [27.23, 3.31], [31.01, 1.41]]
const wall = 0xd3d6ce, trim = 0xe5e6de, stone = 0xb6bbba, sash = 0x453e39, glass = 0x445969

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function opening(f, l, r, y, arch) {
  const { face } = f, mid = (l + r) / 2, half = mid - l
  const height = arch ? 2.58 : 2.51, rise = arch ? Math.min(0.62, half) : 0
  const spring = y + height - rise, z = -0.19
  panel(f, l, y, r, spring, z, glass, 9.375)
  for (const x of [l, r]) {
    face([[x, y, 0], [x, y, z], [x, spring, z], [x, spring, 0]], stone, 0, 0.74)
    panel(f, x === l ? l : r - 0.08, y, x === l ? l + 0.08 : r, spring, -0.12, sash)
  }
  face([[l, y, 0], [r, y, 0], [r, y, z], [l, y, z]], trim)
  if (!arch) {
    face([[l, spring, 0], [r, spring, 0], [r, spring, z], [l, spring, z]], stone, 0, 0.6)
    panel(f, l, spring - 0.08, r, spring, -0.11, sash)
  } else {
    const rim = (i, depth) => [mid + half * Math.cos(i * Math.PI / 8),
      spring + rise * Math.sin(i * Math.PI / 8), depth]
    for (let i = 0; i < 8; i++) {
      const a = rim(i, 0), b = rim(i + 1, 0), c = rim(i + 1, z), d = rim(i, z)
      face([a, b, c, d], sash)
      face([c, d, [mid, spring, z]], glass, 9.375)
      face([a, b, [b[0], y + height + 0.08, 0], [a[0], y + height + 0.08, 0]], wall)
    }
  }
  const bars = r - l < 1.5 ? 1 : 3
  for (let i = 1; i < bars; i++) {
    const x = l + (r - l) * i / bars
    panel(f, x - 0.056, y, x + 0.056, spring + 0.87 * rise, -0.1, sash)
  }
  panel(f, l, y + 1.23, r, y + 1.32, -0.09, sash)
}

function elevation(f, bays, alley, observed) {
  const { length, box } = f
  // The truss cuts off the lower rows. Continue the cadence above a plain base;
  // omit the unobserved entrances, and simplify the two unseen returns.
  panel(f, 0, -0.55, length, 5.9, 0, stone)
  for (const [x, width] of bays) panel(f, x - width / 2, 0, x + width / 2, 4.95, 0.018, 0x939894)
  box(0, 5.78, -0.06, length, 6.03, 0.15, trim)
  const levels = [6.58, 10.63, 14.68, 18.73, 22.78, 26.83, 30.9, 34.95, 38.85]
  let base = 5.9
  for (const y of levels) {
    const arch = observed && y === 38.85
    const top = y + (arch ? 2.66 : 2.51)
    panel(f, 0, base, length, y, 0, wall)
    // Recessed joints stop against each reveal, including the narrow end bays.
    function pier(l, r) {
      panel(f, l, y, r, top, 0, wall)
      if (observed && y >= 22) {
        for (let j = 0; j < 5; j++) {
          const h = y + 0.26 + j * 0.49
          panel(f, l, h, r, h + 0.045, 0.013, stone)
        }
      }
    }
    let edge = 0
    for (const [x, width] of bays) {
      const count = arch && width >= 3 ? 3 : 1
      const span = width / count
      for (let i = 0; i < count; i++) {
        const l = x - width / 2 + i * span + (count > 1 ? 0.09 : 0)
        const r = x - width / 2 + (i + 1) * span - (count > 1 ? 0.09 : 0)
        pier(edge, l)
        opening(f, l, r, y, arch)
        edge = r
      }
      if (!arch) {
        panel(f, x - width / 2, top, x + width / 2, top + 0.12, 0.025, 0x726860)
        panel(f, x - width / 2, y - 0.075, x + width / 2, y, 0.033, 0x6f6a65)
      }
      if (arch) {
        box(x - width / 2 - 0.18, y - 0.25, -0.05, x + width / 2 + 0.18, y, 0.3, trim)
        for (let i = 0; i <= count; i++) {
          const c = x - width / 2 + i * span
          box(c - 0.09, y - 0.61, 0, c + 0.09, y - 0.24, 0.19, stone)
        }
      }
    }
    pier(edge, length)
    base = top
  }
  panel(f, 0, base, length, 45.91, 0, wall)
  box(0, 41.87, -0.03, length, 42.06, 0.16, trim)
  box(0, 45.27, -0.03, length, 45.45, 0.15, stone)
  if (alley && observed) {
    for (let i = 0; i < 35; i++) {
      const x = (i + 0.5) * length / 35
      box(x - 0.15, 45.41, -0.05, x + 0.15, 45.88, 0.52, 0x876e5c)
    }
    box(0, 45.84, -0.22, length, 46.2, 0.72, 0x675044)
  } else box(0, 45.81, -0.21, length, 46.13, 0.26, trim)
}

// Roof plate and stepped service core above the Water Street wall; −z runs inland.
function rooftop({ face, box, length }) {
  const deck = 45.91, cap = 0x77716c, curb = 0xa69887
  face([[0, deck, 0], [length, deck, 0], [length + 0.208, deck, -34.896], [0.208, deck, -34.896]], cap)
  box(0.35, deck - 0.02, -8.55, 36.6, 49, -4.38, curb)
  box(30.5, deck - 0.02, -31.7, 35.35, 49, -8.55, curb)
  box(7.7, deck - 0.02, -21.8, 14, 50.49, -12.9, curb)
  box(14, deck - 0.02, -24, 23.6, 48.99, -12.8, cap)
  box(14, 48.98, -23.7, 21, 52.85, -14.05, curb)
  box(14.7, 52.83, -23.73, 20, 58.98, -19.57, 0x9a8475)
  const rim = (i, y) => {
    const t = i * Math.PI / 12
    return [17.37 + 2.16 * Math.cos(t), y, -17.15 + 2.16 * Math.sin(t)]
  }
  for (let i = 0; i < 24; i++) {
    const a = rim(i, 57.25), b = rim(i + 1, 57.25)
    face([rim(i, 52.8), rim(i + 1, 52.8), b, a], 0x736055)
    face([a, b, [17.37, 58.59, -17.15]], 0x57514e)
  }
}

export function draw(batch, { ring: [sw, se, ne, nw] }) {
  const water = rowFrame(batch, ne, nw, -0.68)
  elevation(rowFrame(batch, sw, se, -0.68), south, true, true)
  elevation(rowFrame(batch, nw, sw, -0.68), west, false, true)
  elevation(water, south, false, false)
  elevation(rowFrame(batch, se, ne, -0.68), west, false, false)
  rooftop(water)
}
