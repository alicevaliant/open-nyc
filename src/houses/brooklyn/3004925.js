import { rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'

// John Rankin House. Local z is positive toward Clinton Street.
const brick = 0xae523f, mortar = 0xb86651, shadow = 0x713d32, cream = 0xe8e5da
const stone = 0x99958b, edge = 0xc5c1b5, slate = 0x666568, iron = 0x322f30
const wood = 0x53331f, panel = 0x382119, brass = 0xb79560

function plane({ face }, l, bottom, r, top, z, color, kind = 0) {
  face([[l, bottom, z], [r, bottom, z], [r, top, z], [l, top, z]], color, kind)
}

function shell({ face, box, length: w }, { eave, slopes }) {
  const [left, right, front, back] = slopes
  const depth = 17.322755, shift = 0.125527
  const point = (x, d, h = eave) => [x + shift * d / depth, h, -d]
  const ring = [point(0, 0), point(w, 0), point(w, depth), point(0, depth)]
  for (let i = 1; i <= 3; i++) {
    const a = ring[i], b = ring[(i + 1) % 4]
    face([a, b, [b[0], -0.61, b[2]], [a[0], -0.61, a[2]]], brick, 0, 0.81)
  }
  const rise = w / (1 / left + 1 / right)
  const near = point(rise / left, rise / front, eave + rise)
  const far = point(rise / left, depth - rise / back, eave + rise)
  face([ring[0], ring[1], near], slate, 5)
  face([ring[1], ring[2], far, near], slate, 5, 0.92)
  face([ring[2], ring[3], far], slate, 5, 0.84)
  face([ring[3], ring[0], near, far], slate, 5, 0.96)
  for (const [d, h] of [[4.17, 15.95], [12.78, 16]]) {
    box(14.8, 14.58, -d - 0.75, 15.45, h - 0.13, -d + 0.75, brick)
    box(14.74, h - 0.13, -d - 0.8, 15.51, h, -d + 0.8, stone)
  }
}

function reveal(f, l, bottom, r, top, z, inset) {
  const loop = [[l, bottom], [l, top], [r, top], [r, bottom]]
  let a = loop[3]
  for (const b of loop) {
    f.face([[...a, z], [...b, z], [...b, inset], [...a, inset]], shadow, 0, 0.74)
    a = b
  }
}

function shutters(f, x, y, h) {
  for (const l of [x - 1.59, x + 0.81]) {
    const r = l + 0.77
    f.box(l, y - 0.28, 0, r, h, 0.064, cream)
    for (const [b, t] of [[y - 0.19, y + 0.99], [y + 1.1, h - 0.07]]) {
      plane(f, l + 0.071, b, r - 0.071, t, 0.07, 0x928f85)
      for (let j = 0; j < 21; j++) {
        const a = b + j * (t - b) / 21
        f.face([[l + 0.07, a, 0.104], [r - 0.07, a, 0.104],
          [r - 0.07, a + 0.045, 0.071], [l + 0.07, a + 0.045, 0.071]], 0xc9c9c3)
      }
    }
  }
}

function sash(f, x, b, h, z, tier) {
  const l = x - 0.805, r = x + 0.805, s = z - 0.203, { box } = f
  const rows = tier === 2 ? 2 : 3
  reveal(f, l, b, r, h, z, s)
  for (let i = 0; i < rows; i++) {
    const y = b + (h - b) * i / rows, t = b + (h - b) * (i + 1) / rows
    plane(f, l, y, r, t, s + i * 0.02, i ? 0x617283 : 0x475561, 9.375)
    plane(f, l, (y + t) / 2 - 0.012, r, (y + t) / 2 + 0.012, s + 0.048, edge)
    box(l, y, s - 0.01, r, y + 0.058, s + 0.097, cream)
  }
  for (const a of [l, r - 0.077]) box(a, b, s, a + 0.077, h, z - 0.045, cream)
  for (const a of [x - 0.25, x + 0.25]) plane(f, a - 0.014, b, a + 0.014, h, s + 0.062, cream)
  box(l, h - 0.065, s, r, h, z - 0.058, cream)
  trimBands(f, l, r, [
    [b - 0.16, b, 0.09, z - 0.015, z + 0.122, edge],
    [h, h + 0.21, 0.085, z - 0.015, z + 0.123, stone],
    [h + 0.21, h + 0.268, 0.121, z - 0.01, z + 0.181, slate],
    [h + 0.268, h + 0.345, 0.165, z - 0.01, z + 0.229, edge],
  ])
  if (!tier) shutters(f, x, b, h)
}

function front(f, { axes, tiers, eave }) {
  const { length: w, box, face } = f
  for (const [l, r, z, i] of [[0, 1.42, 0.22], [1.42, 5.64, 0, 0], [5.64, 10.76, 0.19, 1],
    [10.76, 14.95, 0, 2], [14.95, w, 0.22]]) {
    const solid = (a, b, c, t) => {
      plane(f, a, b, c, t, z, brick)
      for (let j = Math.ceil(Math.max(b, 0) / 0.087); j * 0.087 + 0.012 < Math.min(t, 13.37); j++) {
        const y = j * 0.087
        plane(f, a, y, c, y + 0.012, z + 0.019, mortar)
      }
    }
    if (z) for (const a of [l, r]) face([[a, -0.61, 0], [a, -0.61, z], [a, eave, z], [a, eave, 0]], shadow)
    let low = -0.61
    if (i != null) for (const [j, pair] of tiers.entries()) {
      const door = i === 1 && !j, x = axes[i], radius = door ? 1.1 : 0.805
      const [b, h] = door ? [1.76, 5.17] : pair
      solid(l, low, r, b)
      solid(l, b, x - radius, h)
      solid(x + radius, b, r, h)
      if (!door) sash(f, x, b, h, z, j)
      low = h
    }
    solid(l, low, r, eave)
    if (z) box(l, eave - 0.05, -0.01, r, eave, z, cream)
  }
  for (const x of [0.71, w - 0.685]) {
    box(x - 0.66, 12.77, 0.2, x + 0.66, 13.03, 0.29, stone)
    box(x - 0.68, 13.03, 0.2, x + 0.68, 13.17, 0.34, slate)
    box(x - 0.68, 13.17, 0.2, x + 0.68, 13.37, 0.41, edge)
    for (let i = 0; i < 15; i++) box(x - 0.65 + i * 0.087, 13.06, 0.33, x - 0.6 + i * 0.087, 13.17, 0.39, edge)
  }
  corniceBands(f, -0.035, w + 0.035, 13.37, [
    [13.55, -0.021, 0.38, cream], [13.63, -0.021, 0.43, edge], [14, -0.021, 0.31, cream],
    [14.19, -0.021, 0.36, stone], [14.32, -0.021, 0.59, cream], [14.47, -0.021, 0.52, slate],
    [eave, -0.021, 0.65, cream],
  ])
  for (let i = 0; i < 126; i++) {
    const x = 0.04 + i * (w - 0.155) / 125
    box(x, 14.035, 0.33, x + 0.075, 14.19, 0.492, edge)
  }
}

function portal(f, x) {
  const { box, face } = f
  reveal(f, x - 1.1, 1.76, x + 1.1, 5.17, 0.36, -0.97)
  plane(f, x - 1.1, 1.76, x + 1.1, 5.17, -0.97, panel)
  for (const sign of [-1, 1]) {
    const a = x + sign * 1.32, u = x + sign * 0.466
    box(a - 0.22, 1.68, 0.17, a + 0.22, 5.18, 0.425, stone)
    for (const y of [1.82, 4.99, 5.12]) box(a - 0.236, y, 0.14, a + 0.236, y + 0.065, 0.48, edge)
    box(u - 0.45, 1.76, -0.98, u + 0.45, 4.08, -0.904, wood)
    for (const b of [2.13, 2.96]) {
      box(u - 0.35, b, -0.93, u + 0.35, b + 0.76, -0.865, panel)
      box(u - 0.29, b + 0.06, -0.87, u + 0.29, b + 0.7, -0.831, wood)
    }
    box(u - 0.437, 1.81, -0.92, u + 0.437, 2.05, -0.864, brass)
    const knob = x + sign * 0.112
    box(knob - 0.03, 2.68, -0.896, knob + 0.03, 2.84, -0.769, brass)
    const ring = (i, r) => [u + r * Math.cos(i * Math.PI / 6), 3.45 + r * Math.sin(i * Math.PI / 6), -0.78]
    for (let i = 0; i < 12; i++) face([ring(i, 0.083), ring(i + 1, 0.083), ring(i + 1, 0.119), ring(i, 0.119)], brass)
    const s = x + sign * 1.087
    for (const b of [1.94, 2.81, 3.68]) {
      face([[s, b, -0.89], [s, b, 0.17], [s, b + 0.8, 0.17], [s, b + 0.8, -0.89]], wood)
      const t = s - 0.01 * sign
      face([[t, b + 0.07, -0.82], [t, b + 0.07, 0.1], [t, b + 0.73, 0.1], [t, b + 0.73, -0.82]], panel)
    }
  }
  const arc = (i, r) => [x + r * Math.cos(i * Math.PI / 16), 4.06 + r * Math.sin(i * Math.PI / 16), -0.894]
  for (let i = 0; i < 16; i++) {
    face([[x, 4.06, -0.894], arc(i, 0.86), arc(i + 1, 0.86)], 0x48403a, 9.25)
    face([arc(i, 0.86), arc(i + 1, 0.86), arc(i + 1, 1), arc(i, 1)], wood)
  }
  for (let i = 2; i < 16; i += 2) {
    const [a, h] = arc(i, 0.86)
    face([[x - 0.017, 4.06, -0.86], [x + 0.017, 4.06, -0.86], [a + 0.017, h, -0.86], [a - 0.017, h, -0.86]], wood)
  }
  box(x - 1.07, 4, -0.98, x + 1.07, 4.12, -0.819, wood)
  for (const [y, top, w, z, c] of [[5.17, 5.39, 1.57, 0.41, stone], [5.39, 5.47, 1.61, 0.49, edge],
    [5.47, 5.8, 1.54, 0.43, stone], [5.8, 5.91, 1.71, 0.67, edge], [5.91, 5.98, 1.66, 0.6, slate],
    [5.98, 6.07, 1.62, 0.54, stone]]) box(x - w, y, 0.14, x + w, top, z, c)
}

function court(f, x) {
  const { box, face, length: width } = f
  for (let i = 0; i < 10; i++) {
    const z = 2.42 - i * 0.217, b = (i + 1) * 0.176
    box(x - 1.53, -0.12, i === 9 ? 0.18 : z - 0.217, x + 1.53, b - 0.044, z, slate)
    box(x - 1.55, b - 0.044, i === 9 ? 0.17 : z - 0.217, x + 1.55, b, z + 0.027, stone)
  }
  for (const side of [-1, 1]) {
    const u = x + side * 1.507, p = x + side * 1.81
    for (let i = 0; i < 10; i++) {
      const z = 2.37 - i * 0.217, b = (i + 1) * 0.176
      box(u - 0.019, b, z - 0.019, u + 0.019, b + 0.767, z + 0.019, iron)
    }
    const rail = (a, t) => [[a, 0.91 + t, 2.37], [a, 2.494 + t, 0.417]]
    const strips = [[-0.034, 0], [-0.034, 0.067], [0.034, 0.067], [0.034, 0]].map(([a, t]) => rail(u + a, t))
    for (let i = 0; i < 4; i++) face([...strips[i], ...strips[(i + 1) % 4].slice().reverse()], iron)
    const l = side < 0 ? 0.12 : p, r = side < 0 ? p : width - 0.12
    box(l, -0.15, 2.3, r, 0.16, 2.52, slate)
    for (const b of [0.23, 0.98]) box(l, b, 2.388, r, b + 0.043, 2.43, iron)
    for (let a = l; a < r; a += 0.147) box(a, 0.16, 2.399, a + 0.021, 1.048, 2.425, iron)
    box(p - 0.164, -0.12, 2.22, p + 0.164, 1.22, 2.58, stone)
    box(p - 0.19, 1.22, 2.2, p + 0.19, 1.3, 2.6, edge)
    plane(f, p - 0.094, 0.19, p + 0.094, 1.14, 2.586, slate)
    for (const s of [-1, 1]) {
      face([[p - 0.163, 1.3, 2.4 + s * 0.163], [p + 0.163, 1.3, 2.4 + s * 0.163], [p, 1.68, 2.4]], stone)
      face([[p + s * 0.163, 1.3, 2.237], [p + s * 0.163, 1.3, 2.563], [p, 1.68, 2.4]], slate)
    }
    // Rounded hedge crowns behind the rail, tall only against the stairs.
    for (let j = 0; j < 8; j++) {
      const cx = p + side * (0.44 + j * 0.743), h = (j < 3 ? 2.42 : 1.66) - 0.05 * (j % 3)
      const point = (i, radius, y) => [cx + radius * Math.cos(i * Math.PI / 4), y, 1.32 + radius * Math.sin(i * Math.PI / 4)]
      for (let i = 0; i < 8; i++) {
        const a = point(i, 0.62, h - 0.25), b = point(i + 1, 0.62, h - 0.25)
        face([a, b, point(i + 1, 0.46, -0.06), point(i, 0.46, -0.06)], 0x425138, 0, 0.83 + 0.07 * (i % 3))
        face([a, b, point(i, 0, h)], 0x63724c, 0, 0.9 + 0.05 * (i % 3))
      }
    }
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec.fit)
  front(f, spec.fit)
  portal(f, spec.fit.axes[1])
  court(f, spec.fit.axes[1])
}
