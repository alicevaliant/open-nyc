import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xa65640, terracotta = 0xc2785c, shadow = 0x5a3029, slate = 0x595252
const iron = 0x302f31, stone = 0xb1937e, frame = 0xe7ddc8, shade = 0x753829
const glass = [0x506070, 0x697783, 0x526674, 0x45545f]

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// The three fingers in the court drain below the street wings.
function shell(batch, ring) {
  const points = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  const height = i => (i >= 7 && i <= 28 && (i - 7) % 8 <= 5) ? 19.31 : 19.89
  const ids = points.map(([x, z], i) => batch.vertex(x, height(i) - 0.68, z, slate))
  for (const i of earcut(points.flat())) batch.indices.push(ids[i])
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    panel(f, 0, -1, f.length, i === 0 || i === 1 || i === 44 ? 21.75 : 20.4, 0, brick)
  }
}

function gable({ face, box }, x, w, top, eave, d) {
  const l = x - w / 2, r = x + w / 2
  for (const z of [0.08, -d]) {
    face([[l, eave, z], [x, top, z], [r, eave, z]], brick)
    face([[l, 21.72, z], [l, eave, z], [r, eave, z], [r, 21.72, z]], brick)
  }
  box(x - 0.43, top - 0.65, -0.46, x + 0.43, top + 0.09, 0.16, terracotta)
  for (const t of [l, r]) {
    box(t - 0.23, 21.52, -0.3, t + 0.23, eave + 0.29, 0.14, brick)
    face([[t, eave, 0.12], [x, top, 0.12], [x, top - 0.17, 0.12], [t, eave - 0.17, 0.12]], terracotta)
    face([[t, 19.4, 0.08], [t, eave, 0.08], [t, eave, -d], [t, 19.4, -d]], brick)
    face([[t, eave, 0.08], [x, top, 0.08], [x, top, -d], [t, eave, -d]], slate)
  }
}

// Elliptic brick archivolt. With a fill the inner fan closes the head of a light.
function arc(f, x, y, w, rise, z, thickness, color, fill, kind = 0) {
  const point = (i, t) => {
    const a = i * Math.PI / 10
    return [x + (w / 2 + t) * Math.cos(a), y + (rise + t) * Math.sin(a), z]
  }
  for (let i = 0; i < 10; i++) {
    const p = point(i, 0), q = point(i + 1, 0)
    f.face([p, q, point(i + 1, thickness), point(i, thickness)], color, 0, i % 2 ? 1 : 0.92)
    if (fill) f.face([[x, y, z], p, q], fill, kind)
  }
}

function bands(f, l, r, z = 0) {
  for (const [y, t, p, color] of [
    [5.15, 5.3, 0.14, shadow], [5.3, 5.44, 0.22, stone], [7.56, 8.04, 0.1, stone],
    [16.5, 16.66, 0.16, shadow], [16.66, 17.43, 0.11, brick], [17.43, 17.63, 0.2, shadow],
    [17.63, 17.83, 0.29, stone], [20.61, 20.72, 0.1, shadow], [21.19, 21.42, 0.23, shade],
    [21.42, 21.63, 0.34, stone],
  ]) f.box(l, y, z - 0.03, r, t, z + p, color)
  for (let x = l + 0.12; x < r - 0.14; x += 0.43)
    panel(f, x, 20.73, x + 0.17, 21.19, z + 0.04, shadow)
}

const floors = [[5.48, 7.46], [8.59, 10.56], [11.71, 13.66], [14.7, 16.4], [17.88, 19.55]]
function light(f, x, j, w, z = 0, arch = j === 4) {
  const [b, h] = floors[j], head = arch ? h - 0.49 : h
  const l = x - w / 2, r = x + w / 2, tint = glass[(Math.floor(x * 3) + j) % glass.length]
  panel(f, l - 0.045, b - 0.07, r + 0.045, head, z + 0.021, shadow)
  panel(f, l, b, r, head, z + 0.04, frame)
  panel(f, l + 0.073, b + 0.093, r - 0.073, head - 0.075, z + 0.06, tint, 9.375)
  panel(f, l, b + 0.74, r, b + 0.81, z + 0.079, frame)
  panel(f, l - 0.09, b - 0.104, r + 0.09, b, z + 0.083, stone)
  if (arch) {
    arc(f, x, head, w - 0.12, 0.49, z + 0.06, 0.074, frame, tint, 9.375)
    arc(f, x, head, w + 0.31, 0.71, z + 0.046, 0.102, terracotta)
  } else if (j === 1 || j === 2) {
    panel(f, l - 0.055, h + 0.17, r + 0.055, h + 0.25, z + 0.042, shade)
    panel(f, l - 0.09, h + 0.25, r + 0.09, h + 0.31, z + 0.059, terracotta)
  }
}

// Projecting three-sided piers with a narrow sash on each return.
function bay(f, x, corner = false) {
  for (const [b, h] of [[5.03, 5.39], [7.56, 8.03], [8.23, 8.34], [16.53, 16.74], [17.46, 17.81], [20.27, 20.69]])
    f.box(x - 1.94, b, -0.02, x + 1.94, h, 0.52, b === 7.56 ? stone : shade)
  panel(f, x - 0.99, 5.04, x + 0.99, 20.67, 0.445, brick)
  const facet = (sign) => ({ face(points, ...args) {
    f.face(points.map(([u, y, z]) => [x + sign * (0.99 + u), y, 0.445 * (1 - u / 0.95) + z]), ...args)
  } })
  for (const s of [-1, 1]) {
    const side = facet(s)
    panel(side, 0, 5.04, 0.95, 20.67, 0, brick)
    if (!corner) for (let j = 0; j < 5; j++) light(side, 0.48, j, 0.44, 0, false)
  }
  for (let j = 0; j < 5; j++) light(f, x, j, 1.19, 0.445, false)
}

function portal(f, x) {
  const { box } = f
  panel(f, x - 1.16, -0.54, x + 1.16, 1.6, 0.075, iron)
  arc(f, x, 1.6, 2.32, 1.15, 0.075, 0.56, terracotta, iron)
  arc(f, x, 1.6, 3.5, 1.8, 0.097, 0.16, shade)
  arc(f, x, 1.6, 3.95, 2.05, 0.089, 0.092, terracotta)
  for (const s of [-1, 1]) {
    const t = x + 1.45 * s
    box(t - 0.29, -0.68, 0, t + 0.29, 1.6, 0.15, terracotta)
    panel(f, x + 0.534 * s - 0.44, 0.26, x + 0.534 * s + 0.44, 1.86, 0.096, 0x403534)
  }
  box(x - 2.42, 4.03, 0.009, x + 2.42, 4.19, 0.193, shade)
  box(x - 2.56, 4.19, 0.005, x + 2.56, 4.28, 0.243, stone)
  box(x - 0.115, 3.49, 0.033, x + 0.115, 3.75, 0.147, stone)
}

function double(f, x, j) {
  const [b, h] = floors[j], t = h - 0.71
  panel(f, x - 1.05, b, x + 1.05, t, 0.05, glass[j % 4], 9.375)
  arc(f, x, t, 2.1, 0.74, 0.05, 0.17, shade, glass[j % 4], 9.375)
  panel(f, x - 0.066, b, x + 0.066, h, 0.085, frame)
  panel(f, x - 1.05, t - 0.04, x + 1.05, t + 0.04, 0.075, frame)
  f.box(x - 1.13, b - 0.13, -0.01, x + 1.13, b, 0.123, stone)
  if (j === 1 || j === 2) {
    for (let i = -2; i <= 2; i++) for (const y of [b - 0.45, b - 0.76])
      panel(f, x + i * 0.38 - 0.127, y, x + i * 0.38 + 0.127, y + 0.16, 0.06, shade)
  }
}

function rail(f, l, r) {
  for (let i = 0; i < 4; i++) {
    const y = floors[i][0] - 0.24
    f.box(l, y - 0.09, 0, r, y, 0.92, iron)
    panel(f, l, y + 0.86, r, y + 0.94, 0.93, iron)
    for (let x = l; x < r; x += 0.21) panel(f, x, y, x + 0.038, y + 0.9, 0.93, iron)
    for (const x of [l, r]) f.box(x - 0.026, y, 0.1, x + 0.026, y + 0.92, 0.89, iron)
    if (i === 3) break
    const t = floors[i + 1][0] - 0.29
    f.face([[l, y, 0.68], [l + 0.19, y, 0.68], [r, t, 0.68], [r - 0.19, t, 0.68]], iron)
  }
}

function ground(f, l, r) {
  const n = Math.ceil((r - l) / 2.1)
  panel(f, l, -0.37, r, 4.07, 0.033, 0x2b3033, 9.375)
  for (let i = 0; i <= n; i++) {
    const x = l + i * (r - l) / n
    f.box(x - 0.122, -0.58, 0, x + 0.122, 4.12, 0.158, shade)
  }
  f.box(l, 2.66, -0.01, r, 2.82, 0.105, brick)
  f.box(l, 4.1, -0.01, r, 4.26, 0.13, shadow)
}

function crest(f, x, y) {
  arc(f, x, y, 1.66, 0.79, 0.133, 0.15, shade, brick)
  arc(f, x, y, 2.15, 1.04, 0.136, 0.16, terracotta)
  for (const t of [x - 3.61, x + 3.62]) {
    f.box(t - 0.25, 21.42, -0.14, t + 0.25, 22.52, 0.09, brick)
    arc(f, t, 22.52, 0.39, 0.24, 0.1, 0.09, shade, terracotta)
  }
}

function java(f) {
  bands(f, 0, f.length)
  for (const [l, r] of [[0.24, 8.9], [13.75, f.length]]) {
    panel(f, l, 22.32, r, 22.38, 0.014, iron)
    for (let x = l; x < r; x += 0.24) panel(f, x, 21.74, x + 0.026, 22.33, 0.015, iron)
  }
  f.box(-0.03, 21.59, -0.4, 0.49, 22.48, 0.05, brick)
  f.face([[-0.04, 22.48, 0.06], [0.24, 22.86, 0.06], [0.53, 22.48, 0.06]], stone)
  gable(f, 11.3, 4.62, 25.41, 22.45, 7.49)
  crest(f, 11.3, 22.35)
  bay(f, 2.97)
  for (const x of [6.07, 7.93, 14.30, 16.87]) {
    for (let j = 0; j < 5; j++) light(f, x, j, 1.11)
  }
  for (let j = 0; j < 5; j++) double(f, 11.43, j)
  ground(f, 0.26, 8.75)
  portal(f, 11.58)
}

function franklin(f) {
  bands(f, 0, f.length)
  gable(f, 32, 8.72, 27.01, 22.76, 4.97)
  crest(f, 32, 23.62)
  bay(f, 56.62, true)
  for (let j = 0; j < 5; j++) light(f, 53.69, j, 1.12, 0, false)
  light(f, 59.63, 4, 1.24)
  // Stone square and lozenge between the second and third floor bands.
  f.box(58.94, 8.61, 0, 60.42, 10.47, 0.106, stone)
  panel(f, 59.02, 8.71, 60.34, 10.37, 0.113, shadow)
  for (const [r, z, color] of [[0.62, 0.134, stone], [0.45, 0.157, slate], [0.32, 0.185, stone]])
    f.face([[59.68 - r, 9.54, z], [59.68, 9.54 - r, z], [59.68 + r, 9.54, z], [59.68, 9.54 + r, z]], color)
  for (const x of [2.9, 6, 8.55, 11.12, 13.66, 15.98, 20.62, 22.81, 25.14, 27.54,
    35.73, 38.26, 40.68, 43.06, 49.44, 51.92]) {
    for (let j = 0; j < 5; j++) light(f, x, j, 1.25)
  }
  for (const x of [18.38, 46.46]) {
    portal(f, x)
    for (let j = 0; j < 5; j++) double(f, x, j)
  }
  // Tall dark arch behind the mid-block crossing signals in the photograph.
  panel(f, 29.05, 8.38, 33.69, 14.46, 0.046, shadow)
  arc(f, 31.37, 14.46, 4.64, 2.17, 0.047, 0.23, terracotta, shadow)
  for (const x of [30.33, 32.43]) {
    light(f, x, 0, 1.48)
    light(f, x, 4, 1.48)
  }
  for (const [l, r] of [[11.75, 15.05], [22.11, 25.93], [37.56, 41.56], [48.72, 52.71]]) rail(f, l, r)
  for (const x of [36.03, 38.69, 41.29, 43.03, 49.7, 51.89]) {
    panel(f, x - 0.55, 0.95, x + 0.55, 3.21, 0.043, glass[0], 9.375)
    arc(f, x, 3.21, 1.1, 0.37, 0.044, 0.14, shade, glass[0], 9.375)
    f.box(x - 0.66, 0.82, 0.002, x + 0.66, 0.95, 0.112, stone)
  }
  ground(f, 53.11, f.length - 0.16)
}

// The 2008 view is from across Java; only the north wing roof is fitted on India.
export function draw(batch, { ring }) {
  shell(batch, ring)
  const wall = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  franklin(wall(0))
  java(wall(1))
  gable(wall(44), 23.12, 6.07, 25.8, 22.35, 7.55)
}
