import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const brick = 0xa0816c, mortar = 0xa88874, jamb = 0x745948, lintel = 0x896954
const panel = 0xd2bfa7, shadow = 0x58473f, metal = 0x292628, rim = 0x423c39
const pale = 0xf6ebd2, glass = 0x424a50, dark = 0x22232a

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function masonry(f, a, b, y, h) {
  rect(f, a, y, b, h, 0, brick)
  for (let i = Math.ceil(Math.max(0, y) / 0.083); i * 0.083 + 0.009 < h; i++) {
    const at = i * 0.083
    rect(f, a, at, b, at + 0.009, 0.006, mortar)
    if (at > 4.542) continue
    for (let x = a + (i % 2 ? 0.127 : 0.254); x < b - 0.01; x += 0.254) {
      rect(f, x, Math.max(y - 0.001, at - 0.074), x + 0.009, at, 0.006, mortar)
    }
  }
}

function portal(f, l, r, depth) {
  const { box } = f, x = (l + r) / 2
  box(l, -1.19, -depth, r, 0.094, 0.059, lintel)
  box(l - 0.039, 0.092, -depth, l + 0.025, 2.35, 0.003, jamb)
  box(r - 0.025, 0.092, -depth, r + 0.039, 2.35, 0.003, jamb)
  box(l - 0.047, 2.31, -depth, r + 0.047, 2.501, 0.043, lintel)
  for (let a = l; a < r; a += 0.081) rect(f, a, 2.31, a + 0.01, 2.501, 0.049, mortar)
  rect(f, l, 0.094, r, 2.31, -depth, metal)
  for (const p of [l, x]) {
    rect(f, p + 0.089, 0.29, p + (x - l) - 0.089, 2.085, 0.009 - depth, dark, 9.375)
    box(p + 0.039, 1.02, 0.012 - depth, p + 0.064, 1.317, 0.082 - depth, rim)
  }
}

function grille(f) {
  const { box } = f
  for (const h of [0.417, 2.255]) box(3.4, h, 0, 10.94, h + 0.041, 0.197, metal)
  for (let i = 0; i <= 72; i++) {
    const a = 3.4 + i * 7.54 / 72
    box(a, 0.434, 0.151, a + 0.024, 2.277, 0.187, metal)
  }
  for (const [i, x] of [4.02, 4.94, 5.86].entries()) {
    box(x - 0.416, 0.596, 0.148, x + 0.416, 1.706, 0.238, metal)
    rect(f, x - 0.372, 0.651, x + 0.372, 1.654, 0.247, pale)
    rect(f, x - 0.372, 1.034, x + 0.372, 1.654, 0.252, i < 2 ? 0xacc8d4 : 0xc0bdbb)
  }
  for (const [a, y, b, h] of [[7.073, 0.268, 7.298, 2.55], [6.468, 1.872, 7.905, 2.085]]) {
    box(a, y, 0.191, b, h, a > 7 ? 0.303 : 0.309, pale)
    rect(f, a + 0.031, y + 0.032, b - 0.031, h - 0.032, a > 7 ? 0.321 : 0.317, lintel)
  }
  lettering(f, 'GOD IS LOVE', 4.027, 1.872, 0.213, 0.894, 0.133, pale, 0.9)
  lettering(f, 'JAPANESE AMERICAN', 9.92, 1.875, 0.213, 1.59, 0.129, pale, 0.9)
  lettering(f, 'UNITED CHURCH', 9.92, 1.703, 0.213, 1.322, 0.129, pale, 0.9)
}

// Continuous exposed aggregate bands between the two strips of paired panes.
function ribbons(f) {
  const { box } = f, l = 3.32, r = 12.363
  for (const [y, h] of [[4.796, 6.489], [8.133, 9.911], [11.564, 13.48]]) {
    box(l, y, -0.223, r, h, 0.054, panel)
    for (const x of [5.83, 9.696]) rect(f, x, y, x + 0.018, h, 0.061, mortar)
  }
  for (const [y, h] of [[6.489, 8.133], [9.911, 11.564]]) {
    const mid = (y + h) / 2
    box(l, y, -0.236, r, y + 0.069, 0.128, panel)
    box(l, h - 0.056, -0.234, r, h, 0.051, shadow)
    for (let i = 0; i < 7; i++) {
      const a = l + i * (r - l) / 7, b = a + (r - l) / 7
      for (const [bottom, top, tint] of [[y, mid, glass], [mid, h, 0x515761]]) {
        rect(f, a, bottom, b, top, -0.188, tint, 9.375)
      }
      box(a, mid - 0.037, -0.204, b, mid + 0.036, -0.106, rim)
    }
    for (let i = 0; i <= 7; i++) {
      const x = l + i * (r - l) / 7
      box(x - 0.059, y, -0.219, x + 0.059, h, -0.039, metal)
      rect(f, x - 0.048, y, x + 0.013, h, -0.028, rim)
    }
    box(3.287, y, -0.214, l, h, 0.046, jamb)
    box(r, y, -0.214, 12.388, h, 0.046, jamb)
  }
}

function front(f) {
  const { box } = f
  masonry(f, 0, 0.578, -1.2, 2.31)
  masonry(f, 2.259, 11.178, -1.2, 2.31)
  masonry(f, 12.328, f.length, -1.2, 2.31)
  masonry(f, 0, f.length, 2.31, 4.796)
  masonry(f, 0, 3.32, 4.796, 13.48)
  masonry(f, 12.363, f.length, 4.796, 13.48)
  portal(f, 0.578, 2.259, 0.478)
  portal(f, 11.178, 12.328, 0.277)
  grille(f)
  for (const x of [1.192, 1.584, 3.898, 6.659, 9.182, 11.685]) {
    box(x - 0.113, 2.971, 0, x + 0.113, 3.379, 0.159, dark)
  }
  box(1.148, 3.426, 0, 2.1, 4.402, 0.064, metal)
  for (let h = 3.478; h < 4.378; h += 0.09) box(1.182, h, 0.057, 2.071, h + 0.037, 0.095, rim)
  lettering(f, '255', 1.45, 2.541, 0.063, 0.346, 0.116, pale)
  box(1.592, 6.619, 0, 1.674, 11.5, 0.113, metal)
  box(0.975, 10.304, 0, 2.235, 10.394, 0.121, metal)
  ribbons(f)
}

// The low rear band follows the notch behind the neighboring building.
function shell({ face, box, length }) {
  const outline = [[0, 0], [length, 0], [12.779, -17.012], [18.054, -16.854], [17.96, -18.876], [-0.063, -18.639]]
  const rear = 5.74, roof = 12.45
  const pt = (i, h) => [outline[i][0], h, outline[i][1]]
  for (let i = 1; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    face([pt(i, -1.2), pt(j, -1.2), pt(j, rear), pt(i, rear)], brick)
  }
  for (const ids of [[0, 1, 2, 5], [2, 3, 4], [2, 4, 5]]) face(ids.map(i => pt(i, rear)), 0x68645e)
  const high = [[0, 0], [length, 0], [12.786, -16.37], [-0.055, -16.37]]
  const p = (i, h) => [high[i][0], h, high[i][1]]
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    face([p(i, rear), p(j, rear), p(j, roof), p(i, roof)], brick)
  }
  face(high.map((_, i) => p(i, roof)), 0x68645e)
  box(0, 12.4, -0.74, length, 13.48, -0.009, brick)
  box(0.3, 12.4, -11.99, 2.83, 14.94, -8.4, 0x94918b)
  box(9.27, 12.4, -11.17, 12.1, 16.38, -7.2, 0x99948c)
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(frame)
  front(frame)
}
