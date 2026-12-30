import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'

const stone = 0xbba696, edge = 0xd1bca9, shade = 0x897365, recess = 0x51433b
const sash = 0x443d37, bronze = 0xa68a62, tile = 0x974e3e
const grade = -0.68

// The rear edge meets the independently mapped base of the tower. The
// connector climbs back to it between the two measured hipped roofs.
function roofs(f, ring, { eave, ridge }) {
  const unit = TILE / 4096
  const [[a, b], [c, d]] = ring
  const u = (c - a) * unit / f.length, v = (d - b) * unit / f.length
  const p = ring.map(([x, z]) => [
    ((x - a) * u + (z - b) * v) * unit, eave, ((z - b) * u - (x - a) * v) * unit,
  ])
  for (const [i, j, k, l, x, z, back] of [
    [7, 6, 5, 0, -9, 13.28, -9.18], [2, 3, 4, 1, 33.73, 12.84, -9.32],
  ]) {
    const tip = [x, ridge, z], end = [x, ridge, back]
    f.face([p[i], p[j], tip], tile, 5)
    f.face([p[j], p[k], end, tip], tile, 5)
    f.face([p[l], p[i], tip, end], tile, 5)
    f.face([p[k], end, [x, eave, back]], stone)
    p.push(end)
  }
  f.face([p[0], p[1], p[9], p[8]], tile, 5)
  f.face([p[8], p[9], [33.73, eave, -9.32], [-9, eave, -9.18]], stone)
  for (const x of [3.45, 19.45]) {
    f.box(x - 0.51, eave, -4.6, x + 0.51, 26.4, -3.5, stone)
    f.box(x - 0.64, 26.4, -4.72, x + 0.64, 26.72, -3.38, shade)
  }
}

// Each tier is cut into the masonry. A round head and its spandrel share
// the spring line of the rectangular light beneath.
function tier(f, centers, bottom, top, y, h, radius, rounded, arcade = false) {
  const z = arcade ? -0.66 : -0.21
  const trim = arcade ? bronze : sash
  const glass = arcade ? 0x28282a : h < 8 ? 0x5b4739 : h < 12 ? 0x8e999d : 0x687b82
  // Keep the rusticated joints on the piers, not across the glass.
  function pier(a, b) {
    panel(f, a, bottom, b, top, 0, stone)
    if (bottom < 0) {
      for (let h = 0.95; h < 7.5; h += 0.46) panel(f, a, h, b, h + 0.036, 0.022, shade)
    }
  }
  let left = 0
  for (const x of centers) {
    const l = x - radius, r = x + radius
    pier(left, l)
    panel(f, l, bottom, r, y, 0, stone)
    if (rounded) {
      archHead(f, { x, spring: h, radius, segments: arcade ? 16 : 10 }, a => {
        a.spandrel(top, stone)
        a.fan(z, glass, 9.375)
        a.band(0, z, 0, 0.06, recess)
        a.band(0, 0.06, 0.11, 0.09, edge)
        a.band(0.11, 0.09, 0.16, 0.025, shade)
        if (arcade) a.band(-0.18, z + 0.03, -0.12, z + 0.03, bronze)
      })
    } else {
      panel(f, l, h, r, top, 0, stone)
      f.face([[l, h, z], [r, h, z], [r, h, 0], [l, h, 0]], recess)
    }
    for (const a of [l, r]) {
      f.face([[a, y, z], [a, y, 0], [a, h, 0], [a, h, z]], shade)
      if (h < 18) panel(f, a - 0.07, y, a + 0.07, h, 0.055, edge)
    }
    f.face([[l, y, z], [r, y, z], [r, y, 0], [l, y, 0]], edge)
    dividedLight(f, l, y, r, h, z, glass, { trim, bars: [
      { columns: arcade ? 4 : 1, z: z + 0.02, half: 0.033 },
      { rows: arcade ? 5 : 2, z: z + 0.04, half: 0.041 },
    ] })
    left = r
  }
  pier(left, f.length)
}

function court(f, center) {
  const w = f.length
  const bays = center ? [1.57, 6.62, 11.65, 16.55, 21.79]
    : Array.from({ length: 7 }, (_, i) => w * (i + 0.5) / 7)
  const lights = center ? [1.57, 5.85, 7.39, 10.78, 12.52, 15.78, 17.32, 21.79] : bays
  if (center) {
    // Bring the arcade sill up to the higher court datum within the
    // flattened street scene; the photograph obscures the actual paving.
    for (let n = 0; n < 4; n++) {
      f.box(3.4, -0.42, 1.6 - 0.4 * (n + 1), w - 3.4, 0.15 * (n + 1), 1.6 - 0.4 * n, edge)
    }
    const arcade = [5.13, 8.39, 11.65, 14.91, 18.17]
    // Small flank lights have separate stone piers and a higher sill.
    const strip = (a, length) => ({ length, face(points, ...args) {
      f.face(points.map(([x, y, z]) => [x + a, y, z]), ...args)
    } })
    tier(strip(0, 3.2), [1.57], -1.4, 8.15, 1.66, 5.19, 0.67, true)
    tier(strip(3.2, w - 6.4), arcade.map(x => x - 3.2), -1.4, 8.15, 0.6, 5.17, 1.405, true, true)
    tier(strip(w - 3.2, 3.2), [1.69], -1.4, 8.15, 1.66, 5.19, 0.67, true)
    for (const x of [6.76, 10.02, 13.28, 16.54]) {
      f.box(x - 0.22, 0.4, -0.12, x + 0.22, 5, 0.15, stone)
      f.box(x - 0.34, 4.86, -0.19, x + 0.34, 5.15, 0.24, edge)
    }
    for (const x of [2.92, 20.24]) {
      for (let y = 8.6; y < 19.94; y += 0.51) f.box(x - 0.34, y, 0, x + 0.34, y + 0.415, 0.13, stone)
    }
  } else {
    tier(f, bays, -1.4, 8.15, 1.28, 5.19, 0.73, true)
    const x = bays[3]
    f.box(x - 1.13, 8.08, 0, x + 1.13, 8.54, 0.82, edge)
    for (const a of [-0.72, 0, 0.72]) f.box(x + a - 0.12, 7.61, 0, x + a + 0.12, 8.08, 0.58, shade)
  }
  if (center) {
    f.box(0, -0.6, 0, 3.4, 0.83, 0.105, shade)
    f.box(w - 3.4, -0.6, 0, w, 0.83, 0.105, shade)
  } else f.box(0, -0.6, 0, w, 0.83, 0.105, shade)
  tier(f, lights, 8.15, 12.9, 8.61, 11.16, 0.588, false)
  tier(f, lights, 12.9, 17.85, 13.62, 15.62, 0.565, true)
  tier(f, lights, 17.85, 21.78, 18.69, 19.78, 0.446, false)
  for (const x of bays) {
    const b = center && x > 2 && x < 21 ? 1.81 : 1.04
    for (const y of [11.77, 16.98]) {
      f.box(x - b, y - 0.31, 0, x + b, y, 0.155, stone)
      f.box(x - b - 0.1, y, 0, x + b + 0.1, y + 0.136, 0.31, edge)
    }
    f.box(x - b, 13.42, 0, x + b, 13.6, 0.23, shade)
  }
  for (let x = 0.35; x < w; x += 0.64) f.box(x - 0.106, 20.65, 0, x + 0.106, 20.98, 0.34, edge)
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], grade))
  roofs(walls[0], ring, fit)
  walls.forEach((f, i) => {
    const w = f.length
    if (i === 0 || i === 1 || i === 7) court(f, i === 0)
    else panel(f, 0, -1.4, w, fit.eave, 0, stone)
    if (i === 4) return
    corniceBands(f, 0, w, 7.52, [[7.68, 0, 0.18, shade], [7.81, 0, 0.29, edge], [8.38, 0, 0.09, stone], [8.54, 0, 0.22, edge]])
    f.box(0, 13.39, 0, w, 13.48, 0.11, shade)
    f.box(0, 18.46, 0, w, 18.6, 0.15, shade)
    corniceBands(f, 0, w, 20.23, [[20.42, 0, 0.19, shade], [20.98, 0, 0.1, stone], [21.22, 0, 0.43, shade], [21.46, 0, 0.57, edge], [fit.eave, 0, 0.37, shade]])
  })
}
