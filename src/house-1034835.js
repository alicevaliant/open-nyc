import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 12 West 56th, looking south. The portal stands east of the three taller bays.
const brick = 0xa55d4c, header = 0x884c40, buff = 0xe1d5be, cut = 0xf0e6d2
const shade = 0xb8a68e, iron = 0x242429, slate = 0x57575c
const portal = 2.97
const bays = [5.196, 9.03, 12.9]

function flat({ face }, l, b, r, t, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

function shell(f, { ring, fit }) {
  const { face, length: w } = f
  const [[a, b], [c, e], , [i, j]] = ring, span = Math.hypot(c - a, e - b)
  const depth = ((i - a) * (e - b) - (j - b) * (c - a)) * TILE / 4096 / span
  const shift = ((i - a) * (c - a) + (j - b) * (e - b)) * TILE / 4096 / span
  const pt = (x, d, y) => [x + shift * d / depth, y, -d]
  function end(l, r, d, b, t) {
    face([pt(l, d, b), pt(r, d, b), pt(r, d, t), pt(l, d, t)], header)
  }
  function deck(l, r, d, t, a, b = a, left = -1.25, right = -1.25) {
    face([pt(l, d, a), pt(r, d, a), pt(r, t, b), pt(l, t, b)], a === b ? 0x8d8781 : slate, 5)
    for (const [x, y] of [[l, left], [r, right]]) {
      if (y !== null) face([pt(x, d, y), pt(x, t, y), pt(x, t, b), pt(x, d, a)], header, 0, 0.83)
    }
  }
  const { eave, ridge, core, rear, well, gate } = fit
  end(portal, w, 0, eave, 18.405)
  deck(portal, w, 0, 4.57, 18.405, ridge, gate)
  deck(portal, w, 4.57, 5.05, ridge, ridge, 9.22)
  deck(portal, w, 5.05, 6.84, ridge, core, 9.22)
  deck(portal, w, 6.84, 8.35, core, core, 9.22)
  // Low west returns sit between higher decks, not a step across the full lot.
  deck(portal, 12.8, 8.35, 14.82, core, core, 9.22, well)
  deck(12.8, w, 8.35, 14.82, well, well, null)
  for (const d of [8.35, 14.82]) end(12.8, w, d, well, core)
  deck(portal, w, 14.82, 15.25, core, core, 9.22)
  end(portal, w, 15.25, rear, core)
  deck(0, portal, 0, 3.42, gate, gate, -1.25, null)
  deck(0, portal, 3.42, 15.25, 9.22, 9.22, -1.25, null)
  end(0, portal, 3.42, gate, 9.22)
  end(0, portal, 15.25, 9.22, rear)
  deck(0, w, 15.25, depth, rear)
  end(0, w, depth, -1.25, rear)
  // The visible brick return behind the portal has a single pale-headed light.
  flat(f, 0.85, 6.22, 2.13, 7.88, -3.39, iron)
  flat(f, 0.95, 6.27, 2.03, 7.77, -3.365, 0x565354, 9.375)
  f.box(1.45, 6.28, -3.38, 1.53, 7.77, -3.30, iron)
  f.box(0.73, 7.88, -3.45, 2.25, 8.12, -3.23, shade)
  f.box(0.04, 9.19, -3.55, portal, 9.28, -3.31, header)
  for (let i = 0; i <= 10; i++) {
    const x = 0.13 + i * 0.27
    f.box(x, 9.28, -3.51, x + 0.039, 9.83, -3.465, iron)
  }
  f.box(0.13, 9.82, -3.52, 2.89, 9.89, -3.46, iron)
  // Slim stack near the eastern end of the ridge.
  f.box(3.93, 22.22, -5.42, 4.62, 26.66, -4.5, header)
  f.box(3.87, 26.66, -5.47, 4.68, 26.82, -4.45, slate)
}

function opening(f, x, radius, b, t, depth, color, bars) {
  const { face, box } = f, l = x - radius, r = x + radius, z = -depth
  for (const i of [l, r]) face([[i, b, z], [i, t, z], [i, t, 0], [i, b, 0]], shade, 0, 0.68)
  face([[l, b, 0], [l, b, z], [r, b, z], [r, b, 0]], shade)
  face([[l, t, 0], [l, t, z], [r, t, z], [r, t, 0]], 0x806b58)
  flat(f, l, b, r, t, z, color, 9.375)
  for (const a of [l + 0.031, r - 0.031]) box(a - 0.031, b, z, a + 0.031, t, z + 0.089, iron)
  for (const a of [b, t - 0.068]) box(l, a, z, r, a + 0.068, z + 0.092, iron)
  if (bars.length) box(x - 0.03, b, z, x + 0.03, t, z + 0.094, iron)
  for (const h of bars) box(l, h, z, r, h + 0.057, z + 0.076, iron)
}

function disk({ face }, x, y, z, a, b, color) {
  const rim = i => [x + Math.cos(Math.PI * i / 10) * a, y + Math.sin(Math.PI * i / 10) * b, z]
  for (let i = 0; i < 20; i++) face([rim(i), rim(i + 1), [x, y, z + 0.041]], color, 0, 1 - (i % 2) * 0.1)
}

function gate(f, h) {
  const { box, face } = f, x = 1.89, radius = 0.83, l = x - radius, r = x + radius
  const b = 0.278, spring = 2.865, z = -0.38
  flat(f, 0, -1.25, l, h, 0, buff)
  flat(f, r, -1.25, portal, h, 0, buff)
  flat(f, l, -1.25, r, b, 0, shade)
  for (const i of [l, r]) face([[i, b, z], [i, spring, z], [i, spring, 0], [i, b, 0]], shade)
  flat(f, l, b, r, spring, z, 0x262735, 9.375)
  const arc = (i, d, a = radius) => [x - a * Math.cos(Math.PI * i / 20), spring + a * Math.sin(Math.PI * i / 20), d]
  for (let i = 0; i < 20; i++) {
    const p = arc(i, 0), q = arc(i + 1, 0)
    face([p, q, [q[0], h, 0], [p[0], h, 0]], buff)
    face([p, q, arc(i + 1, z), arc(i, z)], shade, 0, 0.75)
    face([arc(i, z), arc(i + 1, z), [x, spring, z]], 0x303139, 9.375)
    face([arc(i, 0.021), arc(i + 1, 0.021), arc(i + 1, 0.021, 0.929), arc(i, 0.021, 0.929)], iron)
  }
  for (let j = 0; j < 2; j++) box(0.73, -0.05, z, 3.07, b * (2 - j) / 2, 0.33 * (j + 1), shade)
  for (let i = -7; i <= 7; i++) {
    const j = x + i * 0.108, a = i ? 0.014 : 0.041
    box(j - a, b, -0.119, j + a, spring + Math.sqrt(radius ** 2 - (j - x) ** 2), -0.074, iron)
  }
  for (const y of [0.4, 0.78, 1.82, 2.51, 2.79]) box(l, y, -0.124, r, y + 0.083, -0.061, iron)
  for (const d of [-0.11, 0.11]) box(x + d - 0.023, 1.27, -0.069, x + d + 0.023, 1.66, -0.016, 0xb69859)
  for (const a of [0.48, 3.08]) {
    box(a - 0.29, 0.68, 0, a + 0.29, 4.08, 0.264, cut)
    box(a - 0.36, -0.18, 0, a + 0.36, 0.72, 0.352, shade)
    box(a - 0.385, 0.72, 0, a + 0.385, 0.83, 0.411, buff)
    box(a - 0.36, 4.05, 0, a + 0.36, 4.39, 0.324, shade)
    for (const u of [-0.21, 0, 0.21]) disk(f, a + u, 4.25, 0.324, 0.109, 0.103, cut)
    box(a - 0.436, 4.39, 0, a + 0.436, 4.51, 0.448, cut)
  }
  disk(f, x, 4.11, 0.066, 0.324, 0.397, iron)
  disk(f, x, 4.11, 0.113, 0.264, 0.346, 0x284279)
  disk(f, x, 4.13, 0.162, 0.124, 0.202, 0xc4a157)
  box(0.079, 4.51, 0, 3.61, 4.96, 0.328, buff)
  box(0.012, 4.96, 0, 3.72, 5.205, 0.521, cut)
  box(0.041, 5.205, 0, 3.69, h, 0.292, shade)
  box(3.55, 1.68, 0, 4.19, 2.57, 0.066, 0x9e804a)
}

function planter(f, x, y, width) {
  const { box, face } = f, l = x - width / 2, r = x + width / 2
  box(l, y, 0.022, r, y + 0.245, 0.445, iron)
  for (const a of [y + 0.197, y + 0.68]) box(l, a, 0.018, r, a + 0.054, 0.52, iron)
  for (let i = 0; i < 16; i++) {
    const a = l + (width - 0.028) * i / 15
    box(a, y + 0.235, 0.454, a + 0.028, y + 0.681, 0.497, iron)
  }
  // Broken edge of foliage above the shallow iron tray.
  for (let i = 0; i < 11; i++) {
    const a = l + (i + 0.5) * width / 11, h = y + 0.91 + 0.08 * Math.sin(7.3 * i)
    const p = [a, h, 0.36], q = [a - 0.175, h - 0.18, 0.49], s = [a + 0.157, h - 0.16, 0.495]
    face([q, p, s], i % 3 ? 0x667c4a : 0x8a9755)
    face([q, s, [a + 0.06, y + 0.32 + 0.135 * Math.cos(i * 2), 0.568]], i % 2 ? 0x4a623b : 0x415932)
  }
}

function lunette(f, x) {
  const { box, face } = f, y = 8.49
  const arc = (i, r, z) => [x - r * Math.cos(Math.PI * i / 18), y + r * Math.sin(Math.PI * i / 18), z]
  for (let i = 0; i < 18; i++) {
    face([arc(i, 0.954, 0.087), arc(i + 1, 0.954, 0.087), [x, y, 0.087]], buff)
    face([arc(i, 0.954, 0.135), arc(i + 1, 0.954, 0.135), arc(i + 1, 1.026, 0.135), arc(i, 1.026, 0.135)], shade)
    face([arc(i, 1.026, 0), arc(i + 1, 1.026, 0), arc(i + 1, 1.026, 0.135), arc(i, 1.026, 0.135)], header)
  }
  box(x - 0.13, 9.376, 0.051, x + 0.13, 9.737, 0.22, cut)
  disk(f, x, 8.86, 0.113, 0.334, 0.348, shade)
  disk(f, x, 8.86, 0.16, 0.175, 0.263, cut)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) disk(f, x + s * (0.365 + i * 0.163), 8.72 + (i % 2) * 0.063, 0.12, 0.115, 0.141, cut)
    const a = x + s * 0.826
    box(a - 0.084, 5.52, -0.01, a + 0.084, 8.34, 0.143, buff)
    box(a - 0.113, 8.19, 0.094, a + 0.113, 8.33, 0.195, cut)
  }
  box(x - 1.006, 8.328, 0, x + 1.006, 8.49, 0.171, cut)
}

function front(f, h) {
  const { box, face, length: w } = f
  function brickwork(l, b, r, t) {
    flat(f, l, b, r, t, 0, brick)
    for (let k = Math.ceil(b * 10); k / 10 < t - 0.025; k++) {
      const y = k / 10
      flat(f, l, y, r, y + 0.011, 0.006, 0xb77762)
      const i = l + (r - l) * ((k * 19) % 37) / 37
      if (y + 0.094 < t && i + 0.211 < r) flat(f, i, y + 0.018, i + 0.211, y + 0.094, 0.008, k % 3 ? 0x9b5749 : 0xae6652)
    }
  }
  flat(f, portal, -1.25, w, 1.27, 0, buff)
  flat(f, portal, 3.93, w, 5.22, 0, buff)
  box(3.4, -0.09, 0, w, 0.732, 0.105, shade)
  box(3.4, 0.732, 0, w, 0.825, 0.149, cut)
  for (let x = 3.6; x < w; x += 0.717) flat(f, x, 0.01, x + 0.015, 0.731, 0.116, 0x887963)
  brickwork(portal, 8.32, w, 10.32)
  brickwork(portal, 12.316, w, 13.96)
  brickwork(portal, 15.4, w, h)
  box(portal, 4.884, 0, w, 5.085, 0.244, shade)
  box(portal, 5.085, 0, w, 5.22, 0.389, cut)
  box(portal, 5.22, 0, w, 5.51, 0.117, shade)
  box(portal, 8.348, 0.012, w, 8.448, 0.097, shade)
  box(portal, 13.67, 0, w, 13.77, 0.101, shade)
  box(portal, 13.77, 0, w, 13.96, 0.183, cut)
  for (let i = 0; i < 3; i++) {
    const l = i ? 7.15 + (i - 1) * 3.85 : portal, r = i < 2 ? 7.15 + i * 3.85 : w
    const x = bays[i], a = [5.174, 9.065, 12.964][i], half = i === 1 ? 1.096 : 0.732
    flat(f, l, 1.27, a - half, 3.93, 0, buff)
    flat(f, a + half, 1.27, r, 3.93, 0, buff)
    opening(f, a, half, 1.27, 3.93, 0.237, i === 1 ? 0xa1afb1 : 0x3a4649, [])
    if (i !== 1) {
      for (const s of [-1, 1]) {
        const j = a + s * 0.64
        face([[j, 1.36, -0.184], [j - s * 0.096, 1.36, -0.184], [j - s * 0.48, 3.81, -0.184], [j, 3.81, -0.184]], 0xc2bfb4)
      }
    }
    for (let y = 1.29; y < 3.91; y += 0.43) {
      flat(f, l, y, a - half, y + 0.026, 0.005, 0x928572)
      flat(f, a + half, y, r, y + 0.026, 0.005, 0x928572)
    }
    for (const q of [-1, -0.32, 0.32, 1]) {
      const p = a + half * q, j = a + (half + 0.35) * q
      face([[p, 3.93, 0.018], [p + 0.022, 3.93, 0.018], [j + 0.022, 4.873, 0.018], [j, 4.873, 0.018]], 0x978874)
    }
    box(a - 0.106, 4.63, 0, a + 0.106, 4.864, 0.197, cut)
    brickwork(l, 5.51, x - 0.735, 8.32)
    brickwork(x + 0.735, 5.51, r, 8.32)
    opening(f, x, 0.735, 5.51, 8.32, 0.244, 0x626059, [6.4, 7.02, 7.64])
    lunette(f, x)
    planter(f, x, 5.31, 2.155)
    const u = [5.295, 9.14, 12.97][i]
    for (const [b, t, bars] of [[10.32, 12.316, [10.741, 11.174, 11.62, 12.01]], [13.96, 15.4, [14.45, 14.91]]]) {
      brickwork(l, b, u - 0.674, t)
      brickwork(u + 0.674, b, r, t)
      opening(f, u, 0.674, b, t, 0.193, 0x74828b, bars)
      box(u - 0.769, t - 0.03, -0.02, u + 0.769, t + 0.113, 0.083, iron)
      const point = (j, z) => [u + j * (0.675 + 0.31 * z), t + 0.11 + 0.37 * z, 0.077]
      for (let j = -3; j < 3; j++) {
        const p = j / 3, q = p + 0.32
        face([point(p, 0), point(q, 0), point(q, 1), point(p, 1)], j % 2 ? cut : buff)
      }
      box(u - 0.08, t + 0.109, 0, u + 0.08, t + 0.555, 0.119, cut)
    }
    box(u - 0.798, 10.19, -0.018, u + 0.798, 10.32, 0.138, shade)
    box(u - 0.854, 10.28, 0.079, u + 0.854, 10.351, 0.205, cut)
  }
}

function cornice(f, h) {
  const { box, length: w } = f
  for (const [b, t, depth, color] of [[15.95, 16.14, 0.219, cut], [16.14, 16.52, 0.129, buff],
    [16.52, 16.63, 0.385, cut], [16.63, 17.08, 0.225, shade], [17.08, 17.24, 1.022, buff],
    [17.24, 17.48, 0.968, shade], [17.48, h, 1.18, cut]]) box(portal, b, 0, w, t, depth, color)
  for (let j = 0; j < 13; j++) {
    const x = portal + 0.537 + (w - portal - 1.074) * j / 12
    box(x - 0.143, 16.694, 0.21, x + 0.143, 17.08, 0.681, shade)
    box(x - 0.186, 16.812, 0.486, x + 0.186, 17.08, 0.955, cut)
    disk(f, x, 16.946, 0.956, 0.108, 0.108, shade)
  }
  for (let j = 0; j < 64; j++) {
    const x = portal + (j + 0.5) * (w - portal) / 64
    box(x - 0.052, 16.358, 0.122, x + 0.052, 16.52, 0.271, cut)
  }
  box(portal, h, -0.13, w, 18.444, 0.171, buff)
  box(portal, 18.444, -0.144, w, 18.528, 0.227, shade)
  const step = (w - portal - 0.926) / 3
  for (let j = 0; j <= 3; j++) {
    const x = portal + 0.461 + step * j
    box(x - 0.381, 18.528, -0.205, x + 0.381, 19.258, 0.214, buff)
    box(x - 0.434, 19.258, -0.263, x + 0.434, 19.397, 0.266, cut)
    if (j === 3) continue
    for (let i = 0; i < 8; i++) {
      const u = x + 0.38 + (step - 0.76) * (i + 0.5) / 8
      box(u - 0.065, 18.528, -0.081, u + 0.065, 19.062, 0.13, buff)
      box(u - 0.106, 18.702, -0.108, u + 0.106, 18.924, 0.169, cut)
    }
    box(x + 0.379, 19.062, -0.145, x + step - 0.379, 19.17, 0.186, cut)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  gate(f, spec.fit.gate)
  planter(f, 1.87, 5.553, 1.875)
  front(f, spec.fit.eave)
  cornice(f, spec.fit.eave)
}
