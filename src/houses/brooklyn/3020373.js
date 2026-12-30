import { rowFrame } from '../../row-frame.js'

const stone = 0xb3a897, cap = 0xcfc3ac, joint = 0x847967, roof = 0x49484a
const recess = 0x302e2d, pane = 0x465056, lead = 0x373635, lime = 0xd7cdba

// Local x along Seventh Avenue, d = -z back along Carroll Street.
function mass({ face, box }) {
  const gable = (a, b, high, low, y = -0.45) => {
    const u = [a[0], high, -a[1]], v = [b[0], low, -b[1]]
    face([[a[0], y, -a[1]], [b[0], y, -b[1]], v, u], stone)
  }
  const ridge = 25.12, peak = 5.71, cross = 21.39
  for (const [x, end, offset] of [[-5.55, -6.16, 4.9], [17.43, 19.53, 0]]) {
    const eave = ridge - Math.abs(x - peak) * 1.097
    const val = x < 0 ? -0.26 : 11.68
    gable([x, offset], [x, 45.67], eave, eave)
    gable([peak, 0], [x, 0], ridge, eave)
    for (const [d, limit] of [[15.52, 0], [27.26, 33.85]]) {
      const h = 18.57
      gable([end, d], [end, cross], h, ridge)
      gable([end, d], [val, d], h, h)
      face([[peak, ridge, -cross], [val, h, -d], [end, h, -d], [end, ridge, -cross]], roof, 5)
      face([[peak, ridge, -cross], [val, h, -d], [val, h, -limit], [peak, ridge, -limit]], roof, 5)
      face([[val, h, -limit], [x, eave, -limit], [x, eave, -d], [val, h, -d]], roof, 5)
    }
    const rim = x < 0 ? -1.36 : 12.78
    face([[peak, ridge, -33.85], [x, eave, -33.85], [x, eave, -40.94], [rim, 17.33, -40.94]], roof, 5)
    face([[peak, ridge, -33.85], [rim, 17.33, -40.94], [peak, 17.33, -40.94]], roof, 5)
  }
  // Transverse rear range, then a short projection within the last two metres.
  box(-5.6, -0.42, -45.7, 20.82, 12.31, -31.65, stone)
  for (const [x, near] of [[-5.6, -5.55], [20.82, 17.43]]) {
    gable([x, 35.3], [x, 40.94], 12.31, 17.33, 12.28)
    gable([x, 40.94], [x, 45.7], 17.33, 12.31, 12.28)
    const rim = x < 0 ? -1.36 : 12.78
    face([[x, 12.31, -35.3], [near, 12.31, -35.3], [rim, 17.33, -40.94], [x, 17.33, -40.94]], roof, 5)
  }
  face([[-5.6, 17.33, -40.94], [20.82, 17.33, -40.94], [20.82, 12.31, -45.7], [-5.6, 12.31, -45.7]], roof, 5)
  box(3.4, -0.45, -48, 11.5, 12.65, -45.65, stone)
  box(17.42, -0.45, -6.08, 22, 7.12, -0.12, stone)
  box(11.73, -0.4, -6.12, 17.83, 14.2, 0.04, stone)
  for (const d of [0.04, -6.12])
    face([[11.73, 14.2, d], [14.78, 18.66, d], [17.83, 14.2, d]], stone)
  for (const x of [11.73, 17.83])
    face([[x, 14.2, 0.04], [14.78, 18.66, 0.04], [14.78, 18.66, -6.12], [x, 14.2, -6.12]], roof, 5)
}

// Translate either elevation into the same right/up/out frame.
function elevation(frame, side = false) {
  const face = (points, color, kind) => frame.face(side ? points.map(([x, y, z]) => [-z, y, x]) : points, color, kind)
  const box = (l, y, z, r, h, t, c) => side ? frame.box(-t, y, l, -z, h, r, c) : frame.box(l, y, z, r, h, t, c)
  const panel = (l, y, r, h, z, c, kind) => face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
  function ring(x, y, z, r, w, color, n = 20) {
    const p = (i, s) => [x + s * Math.sin(i * 2 * Math.PI / n), y + s * Math.cos(i * 2 * Math.PI / n), z]
    for (let i = 0; i < n; i++) {
      if (r === 0) face([[x, y, z], p(i, w), p(i + 1, w)], color)
      else face([p(i, r), p(i + 1, r), p(i + 1, r + w), p(i, r + w)], color)
    }
  }
  function head(x, h, r, rise, z, w, color, depth = 0, n = 5) {
    for (const s of [-1, 1]) {
      const p = (i, a, t = z) => {
        const k = i / n
        return [x + s * (r + a) * (1 - k * k), h + (rise + a) * (1.54 * k - 0.54 * k * k), t]
      }
      for (let i = 0; i < n; i++) {
        const a = p(i, 0), b = p(i + 1, 0)
        if (!w) face([[x, h, z], a, b], color)
        else face([a, b, p(i + 1, w), p(i, w)], color)
        if (depth) face([a, b, p(i + 1, 0, z - depth), p(i, 0, z - depth)], joint)
      }
    }
  }
  function lancet(x, y, h, r, z, color = pane) {
    panel(x - r, y, x + r, h, z + 0.02, color)
    head(x, h, r, 1.28 * r, z + 0.02, 0, color)
    head(x, h, r, 1.28 * r, z + 0.16, 0.13, cap, 0.16)
    for (const a of [x - r - 0.13, x + r]) box(a, y, z, a + 0.13, h, z + 0.16, cap)
    box(x - r - 0.19, y - 0.14, z, x + r + 0.19, y, z + 0.2, joint)
  }
  function rose(x, y, z, r) {
    ring(x, y, z + 0.07, 0, r + 0.28, recess, 40)
    ring(x, y, z + 0.09, 0, r, 0x475258, 40)
    ring(x, y, z + 0.14, r, 0.2, cap, 40)
    ring(x, y, z + 0.17, r * 0.24, 0.14, lime, 24)
    ring(x, y, z + 0.18, 0, r * 0.24, lead)
    for (let j = 0; j < 8; j++) {
      const a = Math.PI * (j + 0.5) / 4, u = Math.cos(a), v = Math.sin(a)
      const p = (d, l) => [x + r * (d * u - l * v), y + r * (d * v + l * u), z + 0.19]
      ring(...p(0.71, 0), r * 0.25, 0.11, cap, 16)
      for (const s of [-1, 1]) face([p(0.24, 0.1 * s), p(0.24, 0.14 * s), p(0.66, 0.28 * s), p(0.66, 0.24 * s)], cap)
      for (let k = 0; k < 3; k++) {
        const t = (k - 1) * Math.PI * 0.6
        const [a, b] = p(0.71 + 0.15 * Math.cos(t), 0.15 * Math.sin(t))
        ring(a, b, z + 0.215, 0.087 * r, 0.046, stone, 8)
      }
      ring(...p(0.39, 0), 0.09 * r, 0.06, lime, 8)
    }
    head(x, y, r + 0.35, r * 1.19, z + 0.32, 0.36, cap, 0.31, 10)
    head(x, y, r + 0.71, r * 1.19 + 0.36, z + 0.39, 0.09, joint, 0.11, 10)
    for (const s of [-1, 1]) {
      const a = x + (r + 0.52) * s
      box(a - 0.18, y - r - 0.26, z, a + 0.18, y, z + 0.32, cap)
    }
  }
  function entrance(x, z, r, h, rise) {
    panel(x - r, 0.84, x + r, h, z + 0.06, recess)
    head(x, h, r, rise, z + 0.06, 0, recess)
    for (let i = 0; i < 3; i++) {
      const w = r + 0.24 * i, t = z + 0.43 + i * 0.28
      head(x, h, w, rise + i * 0.24, t, 0.24, i === 1 ? joint : cap, 0.36, 10)
      for (const l of [x - w - 0.24, x + w]) {
        box(l, 0.84, z, l + 0.24, h, t, i === 1 ? stone : cap)
        box(l - 0.04, h - 0.28, z, l + 0.28, h, t + 0.05, lime)
      }
    }
    for (const l of [x - r, x]) {
      panel(l + 0.07, 0.83, l + r - 0.07, 3.92, z + 0.1, 0x443934)
      panel(l + 0.2, 1.23, l + r - 0.2, 3.69, z + 0.12, 0x251e1a)
    }
    box(x - 0.1, 0.8, z, x + 0.1, 4.05, z + 0.21, cap)
    box(x - r, 3.89, z, x + r, 4.14, z + 0.24, cap)
    for (const s of [-1, 1]) {
      const a = x + s * (r + 0.76)
      face([[a, h, z + 1.02], [a, h + 0.52, z + 1.02], [x, h + rise + 2.67, z + 1.02], [x, h + rise + 2.15, z + 1.02]], stone)
    }
    ring(x, h + rise + 1.31, z + 1, 0, 0.61, recess)
    ring(x, h + rise + 1.31, z + 1.03, 0.46, 0.15, cap)
    box(x - r - 0.79, -0.35, z, x + r + 0.79, 0.84, z + 1.12, stone)
    for (let i = 1; i < 5; i++) box(x - r, 0, z + 0.84 + i * 0.28, x + r, 0.84 - 0.17 * i, z + 1.12 + i * 0.28, stone)
  }
  return { face, box, panel, head, rose, entrance, lancet }
}

function pinnacle(f, x, y, z, r, h, color) {
  for (let i = 0; i < 8; i++) {
    const p = j => [x + r * Math.sin(j * Math.PI / 4), y, z + r * Math.cos(j * Math.PI / 4)]
    f.face([p(i), p(i + 1), [x, y + h, z]], color)
  }
}

function tower(f, front, side) {
  const { box, face } = f
  const x = -3.8, z = -1.92
  const block = (r, y, h, c) => box(x - r, y, z - r, x + r, h, z + r, c)
  block(3.25, -0.46, 22.1, stone)
  block(3.07, 22.1, 34.15, stone)
  block(2.93, 34.15, 37.05, cap)
  for (const h of [1.26, 6.8, 13.32, 21.96, 33.95, 36.96])
    block(h < 30 ? 3.46 : 3.21, h, h + 0.2, joint)
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    const a = x + 2.86 * dx, b = z + 2.86 * dz
    for (const [y, h, r] of [[-0.46, 6.82, 0.99], [6.82, 13.29, 0.86], [13.29, 21.95, 0.76], [21.95, 29.6, 0.57]]) {
      box(a - r, y, b - r, a + r, h, b + r, stone)
      box(a - r - 0.08, h, b - r - 0.08, a + r + 0.08, h + 0.24, b + r + 0.08, cap)
    }
    pinnacle(f, a, 29.84, b, 0.76, 3.16, stone)
    pinnacle(f, a + 0.78 * dx, 13.53, b, 0.4, 1.55, cap)
  }
  for (const [e, u, v] of [[front, x, z], [side, z, -x]]) {
    for (const s of [-1, 1]) {
      if (e === front) e.lancet(u + 1.03 * s, 2.02, 4.89, 0.44, v + 3.25)
      e.lancet(u + 1.03 * s, 9.05, 11.5, 0.42, v + 3.25)
      e.lancet(u + 1.03 * s, 15.68, 18.92, 0.43, v + 3.25)
      e.head(u + 1.03 * s, 18.92, 0.84, 1.15, v + 3.49, 0.2, cap, 0.18)
      const a = u + 1.16 * s
      e.lancet(a, 24.05, 31.13, 0.82, v + 3.07, recess)
      e.head(a, 31.13, 1.02, 1.34, v + 3.35, 0.16, cap, 0.16)
      for (let j = 0; j < 5; j++) {
        const h = 24.48 + j * 1.28
        e.box(a - 0.8, h, v + 3.1, a + 0.8, h + 0.16, v + 3.42, 0x6e8279)
      }
    }
    for (let j = 0; j < 4; j++) e.lancet(u + (j - 1.5) * 1.28, 34.58, 35.72, 0.36, v + 2.93, joint)
    e.box(u - 1.48, 37.05, v + 1.12, u + 1.48, 41.12, v + 2.81, stone)
    e.lancet(u, 37.49, 40.17, 0.59, v + 2.81, recess)
    e.face([[u - 1.48, 41.12, v + 2.81], [u + 1.48, 41.12, v + 2.81], [u, 43.15, v + 2.81]], stone)
  }
  side.entrance(z, -x + 3.25, 1.36, 5.26, 1.95)
  block(0.1, 63.04, 63.1, joint)
  const section = [[37.05, 4.14], [41.92, 2.32], [46.21, 1.98], [46.55, 2.09], [46.65, 1.94], [54.19, 1.09], [54.4, 1.18], [54.55, 1.08], [60.36, 0.44], [60.59, 0.56], [61.04, 0.32], [63.1, 0.1]]
  for (let j = 1; j < section.length; j++) {
    const p = (i, [y, r]) => {
      // Square at the arcade, then octagonal above the dormers.
      const radius = y === 37.05 && i % 2 === 0 ? 2.93 : r
      return [x + radius * Math.cos(i * Math.PI / 4), y, z + radius * Math.sin(i * Math.PI / 4)]
    }
    for (let i = 0; i < 8; i++) face([p(i, section[j - 1]), p(i + 1, section[j - 1]), p(i + 1, section[j]), p(i, section[j])], section[j][0] - section[j - 1][0] < 0.5 ? joint : stone)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const front = elevation(f), side = elevation(f, true)
  mass(f)
  tower(f, front, side)
  // Projecting foot and courses return around the visible Carroll wall.
  for (const [a, b] of [[-15.51, -5.17], [-45.52, -27.27]]) {
    side.box(a, -0.3, 5.54, b, 1.21, 5.76, joint)
    side.box(a, 1.21, 5.54, b, 1.51, 5.87, cap)
    for (let i = 0; i < 20; i++) side.panel(a, 1.52 + i * 0.55, b, 1.55 + i * 0.55, 5.57, 0xa09584)
  }
  front.rose(5.35, 13.9, 0, 3.04)
  front.entrance(6.4, 0, 2.65, 6.1, 3.25)
  side.rose(-22.3, 13.45, 6.16, 2.83)
  for (let i = -1; i <= 1; i++) {
    front.lancet(5.69 + 0.92 * i, 21.46, 22.67, 0.29, 0, recess)
    side.lancet(-21.39 + 0.92 * i, 21.46, 22.67, 0.29, 6.16, recess)
    front.lancet(14.78 + 0.81 * i, 14.5, 15.71, 0.26, 0.05)
    side.lancet(-22.3 + i * 1.04, 3.22, 8.98, 0.39, 6.16)
  }
  front.box(-0.8, 18.85, -0.08, 12.21, 19.13, 0.29, cap)
  side.box(-27.77, 18.47, 5.93, -15.09, 18.75, 6.49, cap)
  front.box(11.67, 14.16, -0.08, 17.87, 14.45, 0.31, cap)
  front.lancet(14.78, 8.21, 11.07, 0.97, 0.06)
  front.box(14.68, 8.21, 0.06, 14.88, 11.48, 0.24, cap)
  for (const [e, u, v, top] of [[front, 11.62, 0.04, 19.05], [front, 17.32, 0.05, 14.4], [side, -15.63, 6.16, 18.7], [side, -27.08, 6.16, 18.7]]) {
    for (const [y, h, r] of [[-0.45, 6.74, 0.89], [6.74, 13.21, 0.69], [13.21, top, 0.54]]) {
      e.box(u - r, y, v - 0.64, u + r, h, v + r, stone)
      e.box(u - r - 0.08, h - 0.2, v - 0.7, u + r + 0.08, h, v + r + 0.09, joint)
    }
    e.box(u - 0.42, top, v - 0.38, u + 0.42, top + 1.85, v + 0.46, stone)
    pinnacle(e, u, top + 1.85, v, 0.74, 2.74, cap)
  }
  for (const [e, x, z] of [[front, 5.71, 0], [side, -21.39, 6.16]]) {
    e.box(x - 0.08, 25, z - 0.15, x + 0.08, 26.68, z + 0.12, lead)
    e.box(x - 0.5, 26.07, z - 0.15, x + 0.5, 26.22, z + 0.12, lead)
  }
}
