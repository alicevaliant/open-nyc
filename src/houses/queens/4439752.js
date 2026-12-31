import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const brick = 0x985e48, edge = 0xa66e54, deep = 0x703f32
const metal = 0x454444, rail = 0x3b3737, frame = 0xadaea7, stone = 0x685851
const wall = 0x737f79, dark = 0x273137
const rect = (l, y, r, h) => [[l, y], [r, y], [r, h], [l, h]]

// Seen from the south: horizontal coordinates on this return run toward the street.
function side({ face, box }, x) {
  return {
    face: (pts, ...args) => face(pts.map(([u, h, z]) => [x - z, h, u]), ...args),
    box: (l, y, z, r, h, t, ...args) => box(x - t, y, l, x - z, h, r, ...args),
  }
}

function arc(x, y, h, r) {
  const pts = [[x - r, y]]
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * i / 12
    pts.push([x - r * Math.cos(a), h + r * Math.sin(a)])
  }
  return [...pts, [x + r, y]]
}

function opening(f, z, [x, y, top, r, type]) {
  const { face, box } = f
  const blind = type === 'blind', vent = type === 'vent', entry = type === 'entry'
  const shoulderLight = type === 'shoulder'
  const stepped = entry || shoulderLight || type === 'tower'
  const h = top - r
  const lip = blind ? 0.06 : entry ? 0.2 : 0.113
  const back = z - (blind ? 0.105 : entry ? 0.36 : 0.24)
  const cut = arc(x, y, h, r), outer = arc(x, y, h, r + lip)
  // The deep round openings have a second brick edge before the inset frame.
  const inset = stepped ? 0.072 : 0
  const inner = stepped ? arc(x, y, h, r - inset) : cut
  const rim = arc(x, y, h, r - inset - 0.045)
  const step = z - (entry ? 0.16 : 0.095)
  for (let j = 0; j < cut.length; j++) {
    const k = (j + 1) % cut.length, head = j > 0 && j < cut.length - 2
    if (!k) {
      face([[...cut[j], back], [...cut[k], back], [...cut[k], z], [...cut[j], z]], deep, 0, 0.78)
      continue
    }
    if (stepped) {
      face([[...inner[j], back], [...inner[k], back], [...inner[k], step], [...inner[j], step]], deep, 0, 0.63)
      face([[...inner[j], step], [...inner[k], step], [...cut[k], step], [...cut[j], step]], brick)
    }
    const start = stepped ? step : back
    face([[...cut[j], start], [...cut[k], start], [...cut[k], z + 0.027], [...cut[j], z + 0.027]], deep, 0, 0.78)
    if (stepped) face([[...outer[j], z], [...outer[k], z], [...outer[k], z + 0.027], [...outer[j], z + 0.027]], deep)
    face([[...cut[j], z + 0.027], [...cut[k], z + 0.027], [...outer[k], z + 0.027], [...outer[j], z + 0.027]],
      head && j % 2 ? 0x8b503e : edge)
    if (!blind) face([[...inner[j], back + 0.038], [...inner[k], back + 0.038],
      [...rim[k], back + 0.038], [...rim[j], back + 0.038]], frame)
  }
  const pane = blind ? 0x804937 : vent || shoulderLight ? dark : 0x40505c
  const kind = blind || vent ? 0 : 9.375
  face(rect(x - r, y, x + r, h).map(p => [...p, back]), pane, kind)
  for (let j = 1; j <= 12; j++) face([[x, h, back], [...cut[j], back], [...cut[j + 1], back]],
    shoulderLight ? 0x616868 : pane, shoulderLight ? 0 : kind)
  if (blind) return cut
  box(x - r - 0.045, y - 0.059, back, x + r + 0.045, y + 0.017, z + 0.069, metal)
  if (shoulderLight) {
    // Dark split light beneath an opaque head, not the tower's through mullion.
    const half = r - inset
    for (const dx of [-half + 0.05, 0, half - 0.05])
      box(x + dx - 0.03, y, back, x + dx + 0.03, h, back + 0.061, metal)
    for (const v of [y + 0.46, h - 0.07])
      box(x - half, v, back, x + half, v + 0.07, back + 0.068, 0x727977)
  } else if (vent) {
    for (let v = y + 0.08; v < top - 0.05; v += 0.107) {
      const w = Math.sqrt(r * r - Math.max(0, v - h) ** 2) - 0.018
      face([[x - w, v, back + 0.066], [x + w, v, back + 0.066],
        [x + w, v + 0.039, back + 0.025], [x - w, v + 0.039, back + 0.025]], 0x929795)
    }
  } else {
    box(x - 0.021, y, back, x + 0.021, top - 0.015, back + 0.073, frame)
    for (const v of entry ? [h] : [y + 0.53, h - 0.55])
      box(x - r, v, back, x + r, v + 0.035, back + 0.067, frame)
  }
  if (entry) {
    for (const u of [x - r, x, x + r]) box(u - 0.08, y, back, u + 0.08, h, back + 0.097, 0xae793d)
    for (const v of [y, h - 0.153]) box(x - r, v, back, x + r, v + 0.153, back + 0.102, 0xb98449)
    for (const u of [x - 0.12, x + 0.12]) box(u - 0.017, y + 0.66, back + 0.04, u + 0.017, y + 1.13, back + 0.16, 0xd7ae72)
  }
  return cut
}

function pierced(f, outline, z, openings) {
  const pts = outline.slice(), holes = []
  for (const op of openings) {
    holes.push(pts.length)
    pts.push(...opening(f, z, op))
  }
  const indices = earcut(pts.flat(), holes)
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map(j => [...pts[j], z]), brick)
  }
}

function belt(f, l, r, z, y, n) {
  const { box } = f
  panel(f, l, y + 0.08, r, y + 0.68, z + 0.017, 0x844d3b)
  box(l, y, z - 0.04, r, y + 0.085, z + 0.117, edge)
  box(l, y + 0.58, z - 0.03, r, y + 0.681, z + 0.108, brick)
  box(l, y + 0.68, z - 0.04, r, y + 0.766, z + 0.131, stone)
  for (let j = 0; j <= n; j++) {
    const x = l + j * (r - l) / n
    box(x - 0.056, y + 0.08, z - 0.01, x + 0.056, y + 0.585, z + 0.119, edge)
  }
}

// Recessed vertical panels extend through the brick piers into arched heads.
function pier(f, x, z, width, top, split, turret = false) {
  const { box } = f
  const l = x - width / 2, r = x + width / 2
  box(l, 0.64, z - 0.26, r, split, z + (turret ? 0.043 : 0.087), 0x8a503c)
  // The thin turrets have another blind arch below the cap; the tower panels are square here.
  for (const u of [l, r - 0.138]) box(u, 0.61, z - 0.26, u + 0.138, turret ? 5.12 : split, z + 0.18, edge)
  if (turret) pierced(f, rect(l, 5.12, r, split), z + 0.18,
    [[x, 5.19, split - 0.27, width * 0.31, 'blind']])
  for (const y of [4.38, 5.06, split - 0.167]) box(l, y, z + 0.075, r, y + 0.117, z + 0.2, brick)
  box(l, split, z - 0.24, r, top, z + 0.043, deep)
  pierced(f, rect(l, split, r, top), z + 0.18, [[x, split + 0.13, top - 0.29, width * 0.292, 'blind']])
}

function stairs({ box, face }) {
  box(1.68, -0.53, -0.79, 3.72, 1.05, 0.68, stone)
  for (let j = 0; j < 6; j++) {
    const d = 0.68 + 0.305 * j
    box(1.72, -0.53, d, 3.68, 0.9 - j * 0.15, d + 0.305, 0x756e69)
  }
  for (const x of [1.7, 3.7]) {
    box(x - 0.073, -0.54, -0.33, x + 0.073, 1.09, 0.68, 0x714a3e)
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.073
      face([[u, -0.54, 0.68], [u, -0.54, 2.51], [u, 0.19, 2.51], [u, 1.09, 0.68]], stone)
    }
    face([[x - 0.073, 1.09, 0.68], [x + 0.073, 1.09, 0.68],
      [x + 0.073, 0.19, 2.51], [x - 0.073, 0.19, 2.51]], 0x754d42)
    box(x - 0.073, -0.54, 2.49, x + 0.073, 0.19, 2.51, stone)
    for (const y of [1.22, 1.92]) {
      box(x - 0.02, y, -0.35, x + 0.02, y + 0.043, 0.69, rail)
      face([[x, y, 0.68], [x, y + 0.043, 0.68], [x, y - 0.857, 2.51], [x, y - 0.9, 2.51]], rail)
    }
    for (let j = -6; j <= 12; j++) {
      const h = 1.07 - 0.075 * Math.max(0, j), t = 0.68 + 0.1525 * j
      box(x - 0.012, h, t - 0.012, x + 0.012, h + 0.864, t + 0.012, rail)
    }
  }
}

// Stagger the exposed brick courses in the broad uninterrupted panels.
function bond({ face }, l, r, y, h, z) {
  const tones = [0x8d5340, 0x9f624c, brick, 0x915744, 0xa36750]
  for (let j = 0; y + j * 0.079 < h - 0.079; j++) {
    const v = y + j * 0.079
    for (let k = 0; ; k++) {
      const x = l + (k + j % 2 / 2) * 0.217
      if (x + 0.208 > r) break
      if ((k * 5 + j * 3) % 7 < 3) continue
      face(rect(x, v, x + 0.208, v + 0.069).map(p => [...p, z + 0.014]), tones[(k + j * 3 + k * j) % 5])
    }
  }
}

function belfry(f) {
  const { box, face } = f
  const left = side(f, 0.42)
  box(0.22, -1.34, -3.38, 5.18, 0.66, -0.18, stone)
  box(0.77, 0.61, -3.33, 5.01, 20.19, -0.97, brick)
  box(4.74, 0.61, -1.01, 5.01, 20.19, -0.43, brick)
  box(0.42, 0.61, -3.33, 0.8, 20.19, -3.02, brick)
  pierced(f, rect(0.42, 0.64, 5.01, 20.21), -0.55, [
    [2.86, 1.06, 3.79, 0.91, 'entry'], [2.7, 5.14, 8.84, 0.58, 'tower'], [2.7, 10.89, 12.56, 0.27, 'vent'],
    [1.72, 16.74, 18.77, 0.31, 'vent'], [2.7, 16.74, 19.49, 0.41, 'vent'], [3.68, 16.74, 18.77, 0.31, 'vent'],
  ])
  pierced(left, rect(-3.33, 0.64, -0.55, 20.21), 0, [[-1.38, 16.74, 19.08, 0.29, 'vent']])
  for (const x of [0.8, 4.61]) pier(f, x, -0.43, 0.78, 20.18, 16.6)
  for (const d of [0.72, 2.92]) pier(left, -d, 0, 0.71, 20.18, 16.6)
  belt(f, 1.2, 4.21, -0.55, 4.36, 5)
  belt(left, -2.57, -1.06, 0, 4.36, 3)
  box(2.01, 9.38, -0.56, 3.39, 10.0, -0.46, 0xbebbb1)
  for (const y of [15.87, 16.31, 16.57]) {
    box(1.15, y, -0.56, 4.27, y + 0.11, -0.4, edge)
    left.box(-2.57, y, -0.02, -1.06, y + 0.11, 0.13, edge)
  }
  for (let i = 0; i < 6; i++) {
    const s = 0.11 * i, y = 20.13 + i * 0.154
    box(0.38 - s, y, -3.19 - s, 5.02 + s, y + 0.155, -0.22 + s, i % 2 ? 0x493d35 : 0x594940)
  }
  for (const t of [-3.72, 0.35]) face([[1.05, 21.04, t], [4.35, 21.04, t], [2.7, 22.67, t]], metal)
  for (const sign of [-1, 1]) {
    const x = 2.7 + 1.65 * sign
    face([[x, 21.04, 0.35], [2.7, 22.67, 0.35], [2.7, 22.67, -3.72], [x, 21.04, -3.72]], metal)
    for (let j = 0; j < 5; j++) {
      const t = 0.26 + 0.023 * j, y = 20.34 + j * 0.148
      face([[x, y, t], [2.7, y + 1.63, t], [2.7, y + 1.78, t], [x, y + 0.15, t]], j % 2 ? metal : 0x5d5046)
    }
  }
  bond(f, 1.2, 4.21, 12.79, 15.81, -0.55)
  bond(f, 1.21, 1.93, 5.21, 9.12, -0.55)
  bond(f, 3.47, 4.21, 5.21, 9.12, -0.55)
  bond(left, -2.52, -1.11, 5.24, 15.78, 0)
  stairs(f)
}

function shoulder(f, west) {
  const { box, face } = f
  const x = west ? -3.72 : 9.42, end = west ? 0.74 : 4.86
  const l = Math.min(x, end), r = Math.max(x, end)
  const a = [x, 10.27], b = [end, 13.59]
  box(l, -1.35, -3.78, r, 0.7, -2.35, stone)
  box(l, 0.68, -3.78, r, 10.2, -2.9, brick)
  pierced(f, [[l, 0.68], [r, 0.68], ...(west ? [b, a] : [a, b])], -2.57,
    west ? [[-0.92, 0.78, 3.53, 0.58, 'shoulder'], [-1.02, 5.16, 8.32, 0.44, 'vent']] : [])
  face([[...a, -3.78], [...b, -3.78], [end, 10.13, -3.78], [x, 10.13, -3.78]], brick)
  face([[...a, -2.35], [...b, -2.35], [...b, -3.78], [...a, -3.78]], stone)
  for (let j = 0; j < 4; j++) {
    const t = -2.33 - 0.05 * j, y = 10.27 - 0.13 * j
    face([[x, y, t], [end, y + 3.32, t], [end, y + 3.18, t], [x, y - 0.14, t]], j === 0 ? stone : j % 2 ? edge : deep)
  }
  if (west) {
    bond(f, -3.21, -1.72, 0.79, 4.32, -2.57)
    bond(f, -3.21, -1.68, 5.2, 9.92, -2.57)
    bond(f, -1.62, 0.21, 8.56, 11.09, -2.57)
  } else {
    bond(f, 5.1, 8.91, 0.79, 4.32, -2.57)
    bond(f, 5.1, 8.91, 5.18, 9.88, -2.57)
  }
  belt(f, l + 0.31, r - 0.31, -2.57, 4.36, 7)
  box(x - 0.48, -1.35, -3.14, x + 0.48, 0.68, -1.97, stone)
  box(x - 0.41, 0.67, -3.02, x + 0.41, 13.91, -2.31, brick)
  pier(f, x, -2.26, 0.92, 13.92, 10.71, true)
  if (west) pier(side(f, x - 0.39), -2.56, 0, 0.89, 13.92, 10.71, true)
  for (const h of [10.66, 13.84]) box(x - 0.59, h, -3.11, x + 0.56, h + 0.16, -1.99, edge)
  box(x - 0.62, 14, -3.14, x + 0.59, 14.05, -1.97, metal)
}

function addition(f) {
  const { box } = f
  box(-3.93, -1.34, -8.03, 9.54, 9.13, -3.36, wall)
  box(-6.08, -1.34, -33.52, 9.49, 9.06, -7.96, wall)
  box(-4.59, -1.34, -34.68, 9.45, 9.08, -33.49, wall)
  box(-3.95, 8.97, -8.01, -3.62, 9.4, -3.36, wall)
  box(9.09, 8.96, -34.69, 9.49, 9.85, -7.98, brick)
  box(-6.1, 8.96, -33.55, -5.92, 9.68, -7.99, brick)
  // Higher transverse block behind the front and three distinct raised groups.
  box(0.93, 9, -8.69, 4.84, 12.55, -3.29, wall)
  box(0.83, 12.53, -8.8, 4.94, 12.94, -8.47, metal)
  box(1.86, 9, -14.4, 3.76, 10.87, -12.44, wall)
  box(1.91, 9, -27.08, 4.06, 11.28, -19.14, metal)
  box(3.36, 9, -34.61, 9.27, 12.11, -28.64, wall)
  const flank = side(f, -3.93)
  for (const y of [0.89, 4.56]) {
    const h = y > 4 ? 8.46 : 4.04
    flank.box(-6.66, y, 0, -3.56, h, 0.036, 0x394947, 9.375)
    for (const u of [-6.63, -5.37, -4.15, -3.57]) flank.box(u - 0.05, y, 0, u + 0.05, h, 0.149, metal)
  }
  flank.box(-7.79, 0.83, 0, -6.89, 3.08, 0.04, 0x566259)
  flank.box(-7.43, 1.68, 0.04, -7.26, 2.93, 0.07, dark, 9.375)
  const further = side(f, -6.08)
  for (const d of [8.36, 12.28, 16.2]) further.box(-d - 0.3, -1.32, -0.08, -d + 0.3, 9.73, 0.18, brick)
  for (const [l, r] of [[-11.96, -8.7], [-15.86, -12.6]]) {
    for (const [y, h] of [[0.94, 3.63], [5.27, 7.6]]) {
      further.box(l, y, -0.045, r, h, 0.04, 0x5b7479, 9.375)
      for (const x of [l, l + 0.82, l + 1.64, r]) further.box(x - 0.044, y, 0, x + 0.044, h, 0.113, frame)
      further.box(l, h - 1.14, 0, r, h - 1.07, 0.115, frame)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  belfry(f)
  shoulder(f, true)
  shoulder(f, false)
  addition(f)
}
