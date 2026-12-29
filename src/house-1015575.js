import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const stone = 0xd6c7b4, pale = 0xefe2ce, shade = 0x998674, dark = 0x534744
const brick = 0x904e43, mortar = 0x64372f, glass = 0x303b49, bronze = 0x705638

function panel({ face }, l, b, r, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

// This BIN continues across the block, with a narrow neck and open court.
// The south (mailing address) side is deliberately just massing.
function envelope(f, ring) {
  const [[x, z], [u, v]] = ring
  const scale = f.length / ((u - x) ** 2 + (v - z) ** 2)
  const plan = ring.map(([a, b]) => [
    scale * ((a - x) * (u - x) + (b - z) * (v - z)),
    scale * ((b - z) * (u - x) - (a - x) * (v - z)),
  ])
  const pt = (i, y) => [plan[i][0], y, plan[i][1]]
  const roof = earcut(plan.flat())
  for (let i = 0; i < roof.length; i += 3) {
    f.face(roof.slice(i, i + 3).map(j => pt(j, 78.79)), 0x766e68, 5)
  }
  for (let i = 1; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    f.face([pt(i, -0.8), pt(j, -0.8), pt(j, 78.79), pt(i, 78.79)], stone, 0, 0.83)
  }
  const { box } = f
  box(0.08, 78.72, -29.83, 26.28, 79.25, -0.03, 0x7c7672, 5)
  box(8, 79.16, -28.2, 15, 87.1, -23.7, shade)
  box(13.22, 78.75, -42.21, 19.77, 84.39, -30, shade)
  box(19.77, 78.75, -42.21, 51.7, 84.39, -36.37, shade)
  box(42.72, 78.75, -36.37, 51.7, 84.39, -30, shade)
  box(13.22, 78.75, -52.9, 18.21, 84.39, -42.21, shade)
}

function diamond({ face }, x, y, rx, ry, z, width, color) {
  const outline = w => [[x - rx + w, y, z], [x, y + ry - w, z], [x + rx - w, y, z], [x, y - ry + w, z]]
  const a = outline(0), b = outline(width)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([a[i], a[j], b[j], b[i]], color)
  }
}

// Stone surrounds project from the wall, their inner returns shadow the glass.
function sash(f, x, y, w, h, z, lip, divided = false) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l, y, r, y + h, z + 0.025, glass, 9.375)
  for (const a of [l - 0.18, r]) f.box(a, y, z, a + 0.18, y + h, z + lip, pale)
  f.box(l - 0.19, y + h, z, r + 0.19, y + h + 0.23, z + lip, stone)
  f.box(l - 0.26, y - 0.14, z, r + 0.26, y, z + lip + 0.1, pale)
  for (const a of [l, r - 0.12]) f.box(a, y - 0.4, z, a + 0.12, y - 0.14, z + lip, shade)
  panel(f, l, y + h * 0.38, r, y + h * 0.38 + 0.08, z + 0.06, dark)
  if (divided) {
    for (const a of [l + w * 0.25, x, r - w * 0.25]) {
      f.box(a - 0.047, y, z, a + 0.047, y + h, z + 0.13, dark)
    }
  }
}

function arch(f, x, spring, radius, rise, z) {
  const pt = (i, s, d) => {
    const a = Math.PI * i / 12
    return [x + s * Math.cos(a), spring + rise * s / radius * Math.sin(a), z + d]
  }
  for (let i = 0; i < 12; i++) {
    f.face([[x, spring, z + 0.025], pt(i, radius, 0.025), pt(i + 1, radius, 0.025)], glass, 9.375)
    f.face([pt(i, radius, 0.025), pt(i + 1, radius, 0.025), pt(i + 1, radius, 0.44), pt(i, radius, 0.44)], shade)
    f.face([pt(i, radius, 0.44), pt(i + 1, radius, 0.44), pt(i + 1, radius + 0.26, 0.44), pt(i, radius + 0.26, 0.44)], pale)
  }
  f.box(x - 0.17, spring + rise - 0.15, z, x + 0.17, spring + rise + 0.47, z + 0.59, stone)
}

function ledge({ box }, l, r, y, z, projection, count) {
  box(l, y - 0.29, z, r, y - 0.13, z + projection * 0.85, shade)
  box(l, y - 0.13, z, r, y, z + projection, pale)
  const step = (r - l) / count
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * step
    box(x - 0.12, y - 0.57, z, x + 0.12, y - 0.29, z + projection * 0.68, stone)
  }
}

function crest(f, x, y, width, z, color) {
  const pt = (i, r) => [x + r * width * Math.cos(i * Math.PI / 8), y + width * 1.38 * r * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) f.face([pt(i, 1), pt(i + 1, 1), pt(i + 1, 0.68), pt(i, 0.68)], color)
  for (const a of [x - width * 1.14, x + width * 1.14]) diamond(f, a, y, 0.22, 0.28, z + 0.02, 0.14, color)
}

function lower(f, c) {
  const { length: w, face, box } = f
  for (let i = 0; i < 16; i++) {
    const y = 10.4 + i * 0.54
    panel(f, 0, y, w, y + 0.028, 0.012, shade)
  }
  for (const a of [-1, 0, 1]) {
    const x = c + 5.5 * a
    sash(f, x, 10.75, 4.14, 6.94, 0.036, 0.24, true)
    box(x - 2.1, 13.33, 0.09, x + 2.1, 14.95, 0.2, dark)
    for (const y of [13.38, 14.89]) box(x - 2.1, y, 0.08, x + 2.1, y + 0.12, 0.4, shade)
    for (const u of [x - 0.85, x + 0.85]) {
      box(u - 0.08, 10.65, 0.12, u + 0.08, 14.68, 0.44, bronze)
      box(u - 0.17, 14.52, 0.12, u + 0.17, 14.71, 0.53, stone)
    }
    const hood = t => [x + t, 15.38 - 0.53 * (a ? Math.abs(t) : t * t), 0.54]
    for (let i = 0; i < 10; i++) {
      const p = hood(-1 + i / 5), q = hood(-1 + (i + 1) / 5)
      face([p, q, [q[0], q[1] - 0.14, 0.54], [p[0], p[1] - 0.14, 0.54]], pale)
    }
    for (const t of [-1, 1]) {
      const u = x + t * 1.82
      box(u - 0.18, 17.17, 0.08, u + 0.18, 18.92, 0.49, shade)
      diamond(f, u, 17.85, 0.18, 0.47, 0.52, 0.1, bronze)
    }
  }
  ledge(f, 0, w, 19.14, 0, 0.56, 53)
  box(0, 19.14, 0, w, 21.48, 0.22, shade)
  ledge(f, 0, w, 22.04, 0, 1.23, 46)
  for (const x of [c - 2.75, c + 2.75]) {
    box(x - 0.47, 17.45, 0, x + 0.47, 19.45, 0.59, stone)
    crest(f, x, 18.82, 0.39, 0.63, bronze)
    diamond(f, x, 17.63, 0.22, 0.48, 0.65, 0.16, bronze)
  }
}

function tapestry(f, c) {
  const half = 7.12, l = c - half, r = c + half
  panel(f, l, 22.04, r, 57.32, 0.018, brick)
  // Clip two crossing families of mortar bands to the inset brick panel.
  for (let y = 7; y < 71; y += 1.3) {
    const a = Math.max(-half, (22.05 - y) / 1.27)
    const b = Math.min(half, (57.24 - y) / 1.27)
    if (b <= a) continue
    for (const sign of [-1, 1]) {
      const p = (x, dy) => [c + sign * x, y + 1.27 * x + dy, 0.033]
      f.face([p(a, 0), p(b, 0), p(b, 0.05), p(a, 0.05)], mortar)
    }
  }
  for (const t of [-5.23, -1.44, 1.44, 5.23]) {
    for (const y of [35.91, 43.56, 50.81]) {
      if (y > 50 && Math.abs(t) < 2) continue
      diamond(f, c + t, y, 0.94, 1.31, 0.067, 0.15, pale)
      diamond(f, c + t, y, 0.24, 0.35, 0.071, 0.17, stone)
    }
    for (const y of [31.71, 39.02, 46.64, 53.14]) {
      if (y > 53 && Math.abs(t) < 2) continue
      sash(f, c + t, y, 1.49, 2.27, 0.045, 0.31)
    }
  }
  ledge(f, c - 3.08, c + 3.08, 55.48, 0, 0.82, 10)
  for (const x of [c - 2.76, c - 0.42, c + 0.42, c + 2.76]) {
    f.box(x - 0.26, 52.51, 0.045, x + 0.26, 54.91, 0.49, stone)
    f.box(x - 0.33, 53.23, 0.045, x + 0.33, 53.48, 0.64, pale)
  }
  for (const a of [0, r]) {
    f.box(a, 22.04, 0, a + l, 57.32, 0.26, stone)
    for (let i = 0; i < 67; i++) {
      const y = 22.13 + i * 0.52
      panel(f, a, y, a + l, y + 0.026, 0.275, shade)
    }
    for (const y of [23.14, 31.71, 39.02, 46.64, 53.14]) sash(f, a + l / 2, y, 1.52, y < 24 ? 3.56 : 2.27, 0.28, 0.22)
  }
}

function stateWindows(f, c) {
  for (const x of [c - 5.23, c + 5.23]) {
    sash(f, x, 23.44, 1.49, 2.44, 0.05, 0.39)
    for (const u of [x - 1.03, x + 1.03]) f.box(u - 0.13, 23.11, 0.07, u + 0.13, 26.98, 0.48, stone)
    ledge(f, x - 1.32, x + 1.32, 27.16, 0, 0.78, 6)
    crest(f, x, 27.64, 0.45, 0.53, pale)
  }
  sash(f, c, 23.35, 2.52, 3.02, 0.05, 0.42, true)
  arch(f, c, 26.37, 1.26, 0.82, 0.05)
  for (const x of [c - 1.71, c + 1.71]) {
    f.box(x - 0.25, 23.14, 0.04, x + 0.25, 28.97, 0.62, stone)
    f.box(x - 0.32, 27.65, 0.04, x + 0.32, 28.51, 0.76, pale)
  }
  ledge(f, c - 2.18, c + 2.18, 29.45, 0.05, 0.91, 7)
  crest(f, c, 30.13, 0.62, 0.62, pale)
  ledge(f, c - 3.12, c + 3.12, 23.28, 0, 0.64, 9)
}

function crown(f, c) {
  const w = f.length
  ledge(f, 0, w, 57.51, 0, 0.72, 41)
  ledge(f, 0, w, 62.44, 0, 0.81, 35)
  for (const y of [58.47, 70.32]) {
    for (const a of [-1, 1]) {
      for (const t of [0.97, 3.74, 5.65, 10.81]) sash(f, c + a * t, y, 1.23, 1.95, 0.01, 0.19)
      for (const t of [2.43, 7.89]) crest(f, c + a * t, y + 1, 0.68, 0.45, pale)
    }
  }
  for (const x of [3.1, w - 3.1]) sash(f, x, 63.85, 1.45, 2.66, 0.05, 0.22)
  for (const a of [-1, 0, 1]) {
    const x = c + 5.12 * a
    sash(f, x, 62.76, 2.82, 3.37, 0.05, 0.36, true)
    arch(f, x, 66.13, 1.41, 1.42, 0.05)
    for (const t of [x - 1.89, x + 1.89]) {
      f.box(t - 0.19, 62.44, 0.01, t + 0.19, 68.97, 0.5, pale)
      f.box(t - 0.3, 68.97, 0.01, t + 0.3, 69.33, 0.66, stone)
    }
  }
  ledge(f, 0, w, 74.69, 0.03, 1.56, 26)
  for (let i = 0; i < 25; i++) {
    const x = (i + 0.5) * w / 25
    f.box(x - 0.21, 72.96, 0.04, x + 0.21, 74.11, 0.88, stone)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const c = f.length / 2
  envelope(f, ring)
  // The photo starts about ten metres above the street. Do not reconstruct
  // an unseen entrance or carry this scheme around to West 23rd Street.
  panel(f, 0, -0.8, f.length, 78.79, 0, stone)
  lower(f, c)
  tapestry(f, c)
  stateWindows(f, c)
  crown(f, c)
}
