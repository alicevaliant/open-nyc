import { rowFrame } from '../../row-frame.js'

const stone = 0xc8b59e, roof = 0x626362, brick = 0x896451

// West 88th. Depth is positive north into the lot. The barrel covers only
// the first six metres; behind it the broad roof falls to each aisle.
function shell({ face, box, length: w }) {
  const left = d => -0.514 * d / 22.065
  const p = (x, y, d) => [x, y, -d]
  function strip(x, X, y, Y, l, r, h, H, f, b, front = stone) {
    const a = p(x, y, f), c = p(X, Y, f), u = p(l, h, b), v = p(r, H, b)
    face([a, c, v, u], roof)
    if (f === 0) face([p(x, 15.35, f), p(X, 15.35, f), c, a], front)
    else face([p(x, -1, f), p(X, -1, f), c, a], front)
    face([p(l, -1, b), p(r, -1, b), v, u], brick, 0, 0.8)
  }
  function end(x, X, y, Y, f, b) {
    face([p(x, -1, f), p(X, -1, b), p(X, Y, b), p(x, y, f)], brick, 0, 0.84)
  }
  const barrel = [
    [0, 15.41], [3.1, 15.41], [4.5, 17.08], [6.1, 18.64], [7.8, 19.77],
    [9.5, 20.56], [11.1, 21.05], [11.9, 21.15], [12.8, 21.04], [14.3, 20.53],
    [16, 19.71], [17.6, 18.55], [19.1, 17.18], [20.6, 15.41], [w, 15.41],
  ]
  for (let i = 1; i < barrel.length; i++) {
    const [x, y] = barrel[i - 1], [X, Y] = barrel[i]
    strip(x, X, y, Y, x === 0 ? left(5.9) : x, X === w ? w + left(5.9) : X, y, Y, 0, 5.9)
  }
  ashlar({ face, box, length: w }, barrel)
  parapet({ face, box }, barrel)
  for (const x of [0, w]) end(x, x + left(5.9), 15.41, 15.41, 0, 5.9)
  const aisle = x => Math.min(11.22 + 0.633 * x, 14.88, 26.304 - 0.6444 * x)
  for (const [f, b, l, r, L, R] of [
    [5.88, 22.065, left(5.88), w + left(5.88), -0.514, 23.401],
    [22.04, 26.64, 1.114, 22.39, 1.079, 22.356],
  ]) {
    for (const [x, X, a, c] of [[l, 5.78, L, 5.78], [5.78, 17.73, 5.78, 17.73], [17.73, r, 17.73, R]]) {
      strip(x, X, aisle(x), aisle(X), a, c, aisle(a), aisle(c), f, b, brick)
    }
    end(l, L, aisle(l), aisle(L), f, b)
    end(r, R, aisle(r), aisle(R), f, b)
  }
  // High blocks and narrow longitudinal run in the scan. Function unknown.
  box(5.7, 14.81, -10.38, 10.65, 18.86, -7.9, roof)
  box(9.13, 14.81, -7.93, 10.61, 18.86, -5.86, roof)
  box(10.62, 14.81, -10.44, 17.1, 17.88, -7.77, roof)
  box(13, 14.81, -21.9, 14.6, 17.13, -10.42, roof)
}

const buff = 0xdfd2ba, cool = 0xb3b2aa, shadow = 0x74685c, dark = 0x2a2627, bronze = 0x7eaaa1
const center = 11.79, spring = 8.22

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function line({ face }, [x, y], [X, Y], z, width, color) {
  const t = width / (2 * Math.hypot(X - x, Y - y)), a = (y - Y) * t, b = (X - x) * t
  face([[x - a, y - b, z], [X - a, Y - b, z], [X + a, Y + b, z], [x + a, y + b, z]], color)
}

function ashlar(f, barrel) {
  const { face, box, length: w } = f
  const palette = [stone, buff, 0xcab599, 0xccbcad, 0xd6c8b2, 0xc4b9a6, 0xc4ad96, 0xc8c1b6, 0xb6aea4]
  // Clip each course against the splayed entrance, leaving the reveal open.
  function course(l, r, L, R, y, h, i) {
    const quad = (a, b, u, v, Y, H, z, col) => face([[a, Y, z], [b, Y, z], [v, H, z], [u, H, z]], col)
    quad(l, r, L, R, y, h, -0.015, 0xa49683)
    let j = i
    while (r > l && R > L) {
      const X = Math.max(l, L) + 0.59 + (j * 13 % 7) * 0.129
      const last = X + 0.33 > Math.min(r, R)
      quad(l, last ? r : X, L, last ? R : X, y + 0.013, h, y >= 15.38 ? 0.019 : 0.003, palette[(i * 5 + j * 7) % palette.length])
      if (last) break
      l = L = X + 0.012
      j++
    }
  }
  const edge = y => 4.55 * Math.sqrt(Math.max(0, 1 - (Math.max(0, y - spring) / 7.04) ** 2))
  for (let i = 0; i < 47; i++) {
    const y = 15.38 * i / 47, h = 15.38 * (i + 1) / 47
    course(0, center - edge(y), 0, center - edge(h), y, h, i)
    course(center + edge(y), w, center + edge(h), w, y, h, i + 3)
  }
  function boundary(y, side) {
    for (let j = 1; j < barrel.length; j++) {
      const i = side === 1 ? j : barrel.length - j - 1
      const [a, b] = barrel[i - side], [x, h] = barrel[i]
      if (y <= h && h > b) return a + (x - a) * (y - b) / (h - b)
    }
    return 11.9
  }
  for (let i = 0; i < 17; i++) {
    const y = 15.38 + i * 0.327, h = y + 0.327
    course(boundary(y, 1), boundary(y, -1), boundary(h, 1), boundary(h, -1), y, h, 47 + i)
  }
  for (const [l, r] of [[0, 3.05], [4.68, 7.1], [16.48, 18.91], [20.62, w]]) {
    box(l, -1, -0.1, r, 0.77, 0.11, stone)
    box(l, 0.65, -0.12, r, 0.82, 0.16, buff)
  }
  for (const x of [3.86, 19.75]) {
    panel(f, x - 0.29, x + 0.29, 4.69, 8.3, 0.02, shadow)
    panel(f, x - 0.22, x + 0.22, 4.75, 8.26, 0.035, 0x323642, 9.375)
    for (const y of [5, 6.51]) panel(f, x - 0.23, x + 0.23, y, y + 0.061, 0.05, dark)
    panel(f, x - 0.82, x + 0.82, -1, 2.2, 0.021, dark)
    face([[x - 0.82, 2.2, 0.021], [x + 0.82, 2.2, 0.021], [x, 2.71, 0.021]], shadow)
    for (const s of [-1, 1]) {
      line(f, [x, 2.71], [x + s * 0.82, 2.2], 0.055, 0.08, shadow)
      panel(f, x + s * 0.36 - 0.34, x + s * 0.36 + 0.34, 0, 2.07, 0.048, 0x453833)
    }
  }
}

function portal(f) {
  const { face, box } = f
  // The successive rings run back to the plane of the rose. Their lower
  // ends continue down the jamb as a cluster of engaged columns.
  const rings = [[4.79, 7.35, 0.045, buff], [4.55, 7.05, 0.09, shadow], [4.23, 6.69, 0.075, buff],
    [4.12, 6.53, -0.11, shadow], [3.88, 6.19, -0.42, stone], [3.62, 5.84, -0.78, cool],
    [3.36, 5.43, -1.14, stone], [3.1, 5.03, -1.55, cool], [2.84, 4.65, -1.96, buff], [2.63, 4.36, -2.36, shadow]]
  function at([r, h, z], t) {
    return [center + r * Math.cos(t), spring + h * Math.sin(t), z]
  }
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1], b = rings[i]
    for (let j = 0; j < 44; j++) {
      const t = j * Math.PI / 44, T = (j + 1) * Math.PI / 44
      face([at(a, t), at(a, T), at(b, T), at(b, t)], a[3], 0, j % 2 ? 0.91 : 1)
      if (i === 2) {
        const mid = at([4.39, 6.87, 0.11], (t + T) / 2)
        for (const u of [t, T]) line(f, mid, at([4.54, 7, 0.11], u), 0.11, 0.061, buff)
      }
    }
    for (const s of [-1, 1]) {
      const x = center + s * a[0], X = center + s * b[0]
      face([[x, 0, a[2]], [X, 0, b[2]], [X, spring, b[2]], [x, spring, a[2]]], shadow)
      for (let j = 0; j < 8; j++) {
        const p = (n, y) => [x + 0.163 * Math.cos(n * Math.PI / 4), y, a[2] + 0.163 * Math.sin(n * Math.PI / 4)]
        face([p(j, 0.49), p(j + 1, 0.49), p(j + 1, 8.03), p(j, 8.03)], i % 2 ? stone : buff, 0, 0.85 + 0.14 * Math.sin(j))
      }
      for (const [y, h, r, col] of [[0, 0.58, 0.209, stone], [7.78, 8.06, 0.205, shadow], [8.02, 8.23, 0.24, buff]]) {
        box(x - r, y, a[2] - r, x + r, h, a[2] + r, col)
      }
    }
  }
  box(center - 4.65, -1, -2.6, center + 4.65, 0.13, 0.22, cool)
  panel(f, center - 2.65, center + 2.65, 0.11, spring + 0.01, -2.36, stone)
  for (let i = 0; i < 44; i++) face([[center, spring, -2.36], at(rings.at(-1), i * Math.PI / 44), at(rings.at(-1), (i + 1) * Math.PI / 44)], stone)
  panel(f, center - 1.59, center + 1.59, 0.11, 3.64, -2.32, dark)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const p = (n, r, h, z) => [center + s * r * (1 - (n / 12) ** 2), 3.64 + n / 12 * h, z]
      face([p(i, 1.6, 2.45, -2.32), p(i + 1, 1.6, 2.45, -2.32), [center, 3.64, -2.32]], dark)
      face([p(i, 1.6, 2.45, -2.29), p(i + 1, 1.6, 2.45, -2.29), p(i + 1, 1.95, 2.93, -2.29), p(i, 1.95, 2.93, -2.29)], buff)
    }
    const x = center + s * 0.732
    panel(f, x - 0.697, x + 0.697, 0.15, 3.46, -2.28, 0x493330)
    for (const y of [0.32, 1.85]) panel(f, x - 0.55, x + 0.55, y, y + 1.34, -2.24, 0x322629)
    const l = center + s * 4.49
    box(l - 0.16, 2.83, 0.11, l + 0.16, 3.81, 0.42, bronze)
    panel(f, l - 0.105, l + 0.105, 2.94, 3.7, 0.44, 0xffe4a9)
  }
  rose(f)
}

function rose(f) {
  const { face } = f
  const p = (i, r, z) => [center + r * Math.cos(i * Math.PI / 24), 9.97 + r * Math.sin(i * Math.PI / 24), z]
  for (let i = 0; i < 48; i++) {
    face([p(i, 2.28, -2.31), p(i + 1, 2.28, -2.31), p(i, 0, -2.31)], 0x293044, 9.375)
    for (const [r, R, col] of [[0.56, 0.69, stone], [1.39, 1.49, cool], [2.07, 2.18, shadow], [2.18, 2.35, buff]]) {
      face([p(i, r, -2.27), p(i, R, -2.27), p(i + 1, R, -2.27), p(i + 1, r, -2.27)], col)
    }
    if (i % 2 === 0) line(f, p(i, 0.64), p(i, 2.1), -2.25, 0.074, stone)
    if (i % 8 === 0) line(f, p(i + 4, 1.42), p(i + 20, 1.42), -2.21, 0.105, buff)
  }
}

function parapet(f, section) {
  const { face, box } = f
  for (let i = 1; i < section.length; i++) {
    const [x, y] = section[i - 1], [X, Y] = section[i]
    const p = (t, dy, z) => [x + (X - x) * t, y + (Y - y) * t + dy, z]
    const band = (h, z, H, Z, col) => face([p(0, h, z), p(1, h, z), p(1, H, Z), p(0, H, Z)], col)
    band(-0.89, -0.01, -0.8, 0.12, shadow)
    band(-0.8, 0.12, -0.68, 0.22, buff)
    band(-0.68, 0.22, 0.23, 0.22, cool)
    band(0.23, 0.22, 0.37, 0.29, buff)
    band(0.37, 0.29, 0.45, 0.25, bronze)
    band(0.45, 0.25, 0, -0.43, bronze)
    const n = Math.max(1, Math.round(Math.hypot(X - x, Y - y) / 1.15))
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n
      const diamond = [p(t, 0.16, 0.26), p(t + 0.28 / n, -0.22, 0.26), p(t, -0.6, 0.26), p(t - 0.28 / n, -0.22, 0.26)]
      face(diamond, shadow)
      for (let k = 0; k < 4; k++) line(f, diamond[k], diamond[(k + 1) % 4], 0.29, 0.068, buff)
      for (const h of [-0.46, -0.12]) line(f, p(t - 0.52 / n, h), p(t - 0.34 / n, h), 0.25, 0.115, shadow)
    }
  }
  // Green metal over the two corners. Heights from the scan, not the
  // cropped right summit or the tree-obscured left edge of the frame.
  for (const x of [1.8, 21.86]) {
    for (const [r, y, h, color] of [[1.29, 15.39, 16.24, bronze], [1.37, 16.16, 16.33, cool], [1.14, 16.29, 17.39, bronze]]) {
      box(x - r, y, -1.38 - r, x + r, h, -1.38 + r, color)
    }
    for (let i = 0; i < 20; i++) {
      const p = (n, r, h) => [x + r * Math.cos(n * Math.PI / 10), h, -1.38 + r * Math.sin(n * Math.PI / 10)]
      for (let j = 0; j < 5; j++) {
        const q = (n, t) => p(n, 1.11 * Math.cos(t * Math.PI / 12), 17.38 + 1.21 * Math.sin(t * Math.PI / 12))
        face([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], bronze, 0, i % 2 ? 0.88 : 1)
        if (j === 4) face([q(i, 5), q(i + 1, 5), [x, 18.59, -1.38]], bronze)
      }
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  portal(f)
}
