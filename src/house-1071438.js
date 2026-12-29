import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const concrete = 0xb5a89c, cap = 0xd2c6b6, rib = 0xc6b8aa, shade = 0x7a6b64
const bronze = 0x544b47, dark = 0x343133, sky = 0x7c969e
const deck = 36.39, top = 37.59, belt = 9.81
const levels = [belt, 13.62, 17.43, 21.24, 25.05, 28.86, 32.67]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Both streets have a long, nearly equal run. The paired windows stop short
// of the corner where the lights turn into a continuous ribbon instead.
function street(f, fifth) {
  const { box, length: w } = f
  const pitch = 4.13
  const centers = [-2, -1, 0, 1, 2].map(i => w / 2 + i * pitch)
  const seams = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map(i => w / 2 + i * pitch)
  for (const y of levels) {
    let start = 0
    const low = y + (y === belt ? 0.55 : 0.34), high = y + 2.91
    box(0, y, -0.27, w, low, 0, concrete)
    for (const x of centers) {
      const l = x - 1.38, r = x + 1.38
      box(start, low, -0.27, l, high, 0, concrete)
      panel(f, l, low, r, high, -0.234, dark)
      for (const a of [l, x]) {
        panel(f, a + 0.066, low + 0.085, a + 1.314, high - 0.086, -0.217, sky, 9.375)
      }
      box(x - 0.077, low, -0.23, x + 0.077, high, -0.035, rib)
      box(l - 0.06, low - 0.082, -0.09, r + 0.06, low, 0.082, cap)
      start = r
    }
    box(start, low, -0.27, w, high, 0, concrete)
    box(0, high, -0.27, w, y + 3.81, 0, concrete)
  }
  for (const x of seams) {
    for (const side of [-1, 1]) {
      const a = x + side * 0.29
      box(a - 0.078, belt, 0, a + 0.078, 35.75, 0.127, rib)
    }
    for (const y of levels.slice(1)) {
      for (const d of [-0.36, 0.28]) {
        box(x - 0.412, y + d, 0.012, x + 0.412, y + d + 0.084, 0.154, cap)
      }
      panel(f, x - 0.087, y - 0.087, x + 0.087, y + 0.087, 0.016, bronze)
    }
  }
  box(0, 36.48, -0.27, w, top - 0.13, 0, concrete)
  box(0, 35.64, -0.02, w, 35.87, 0.166, shade)
  box(0, 35.81, 0, w, 35.95, 0.215, cap)
  box(0, top - 0.13, -0.33, w, top, 0.153, cap)
  box(0, 8.19, -0.43, w, belt, 0, concrete)
  box(0, belt - 0.29, 0, w, belt - 0.16, 0.124, shade)
  box(0, belt - 0.16, 0, w, belt, 0.26, cap)
  for (const x of seams) {
    for (const y of [9.01, 36.7]) {
      panel(f, x - 0.225, y - 0.225, x + 0.225, y + 0.225, 0.021, bronze)
      panel(f, x - 0.146, y - 0.146, x + 0.146, y + 0.146, 0.034, dark)
    }
  }

  // The two existing Fifth Avenue shop overlays need their original wall plane.
  const base = fifth ? 4.61 : -0.46
  if (fifth) panel(f, 0, -0.46, w, base, 0, concrete)
  let start = 0
  for (const x of centers) {
    const l = x - 1.49, r = x + 1.49
    box(start, base, -0.43, l, 8.19, 0, rib)
    for (let y = fifth ? 5.78 : 1.02; y < 8; y += 1.19) panel(f, start, y, l, y + 0.072, 0.019, shade)
    panel(f, l, base, r, 8.19, -0.395, bronze)
    panel(f, l + 0.095, 4.93, r - 0.095, 8.08, -0.372, 0x485966, 9.375)
    if (!fifth) {
      panel(f, l + 0.095, 0.22, r - 0.095, 4.61, -0.372, 0x485966, 9.375)
      box(x - 0.039, 0, -0.38, x + 0.039, 4.64, -0.255, dark)
    }
    box(l, 4.61, -0.37, r, 4.93, -0.15, bronze)
    start = r
  }
  box(start, base, -0.43, w, 8.19, 0, rib)
  for (let y = fifth ? 5.78 : 1.02; y < 8; y += 1.19) panel(f, start, y, w, y + 0.072, 0.019, shade)
}

function turn(f, panes) {
  const { box, length: w } = f
  panel(f, 0, -0.46, w, top, 0, concrete)
  for (const y of levels) panel(f, 0, y + 0.11, w, y + 2.78, 0.037, sky, 9.375)
  for (const [y, h] of [[0.19, 4.66], [4.93, 8.13]]) {
    panel(f, 0, y, w, h, 0.037, 0x526370, 9.375)
  }
  for (let i = 0; i < panes; i++) {
    const x = i * w / panes
    box(x, 0, 0, x + 0.073, 35.48, 0.087, bronze)
  }
  box(0, 4.66, 0, w, 4.93, 0.139, bronze)
  for (const h of [belt, 35.55, top]) box(0, h - 0.15, -0.12, w, h, 0.133, cap)
}

export function draw(batch, spec) {
  const ring = spec.ring
  // The other map parts already supply the setback tower. No second stack.
  const triangles = earcut(ring.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    for (let j = i; j < i + 3; j++) {
      const [u, v] = ring[triangles[j]]
      batch.indices.push(batch.vertex(u * TILE / 4096, deck - 0.68, v * TILE / 4096, 0x918b80, 1, 5))
    }
  }
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    if (i === 0 || i === 6) street(f, i === 0)
    else if (i >= 2 && i <= 4) turn(f, i === 2 ? 1 : 2)
    else {
      const h = i === 1 || i === 5 ? top : deck
      panel(f, 0, -0.46, f.length, h, 0, shade)
      if (h === top) {
        for (const y of [belt, 35.86, top]) f.box(0, y - 0.14, 0, f.length, y, 0.126, cap)
      }
    }
  }
}
