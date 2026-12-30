import { rowFrame } from '../../row-frame.js'

const stone = 0x785e52, dusk = 0x5b4742, ash = 0x987a66, pale = 0xb49779
const arch = 0x493738, lip = 0xa48671, inset = 0x272324, lead = 0x86a68a, glass = 0x364842

// Local z projects out from Fifth Avenue. Wrap the same tracery around the tower.
function wall(f, x, z, u, v) {
  function face(points, ...style) {
    f.face(points.map(([a, h, d]) => [x + u * a - v * d, h, z + v * a + u * d]), ...style)
  }
  function flat(l, y, r, h, d, c, kind = 0) {
    face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], c, kind)
  }
  function box(l, y, r, h, d, c, back = -0.04) {
    flat(l, y, r, h, d, c)
    for (const edge of [l, r]) {
      face([[edge, y, back], [edge, y, d], [edge, h, d], [edge, h, back]], c, 0, 0.77)
    }
    for (const top of [h, y]) {
      face([[l, top, back], [r, top, back], [r, top, d], [l, top, d]], c, 0, top === y ? 0.53 : 1.05)
    }
  }
  return { face, flat, box }
}

function diagonal({ face }, x, y, r, h, depth, width, color) {
  face([[x, y, depth], [x + width, y, depth], [r + width, h, depth], [r, h, depth]], color)
}

// Cut the entire pointed head from its bay, then turn the jamb back to the lights.
function lancet(w, x, half, sill, apex, bell = false) {
  const { flat, face, box } = w
  const spring = apex - 1.34 * half, back = -0.26
  flat(x - half, sill, x + half, spring, back, bell ? inset : glass, bell ? 0 : 9.375)
  for (const side of [-1, 1]) {
    function point(i, r, d) {
      const t = i / 5
      return [x + side * (half + r) * (1 - t * t), spring + t * (apex - spring + r), d]
    }
    const a = x + side * half
    face([[a, sill, 0], [a, sill, back], point(0, 0, back), point(0, 0, 0)], dusk)
    for (let i = 0; i < 5; i++) {
      const seg = (r, d, R, D, c) => face([point(i, r, d), point(i + 1, r, d), point(i + 1, R, D), point(i, R, D)], c)
      seg(0, back, 0, 0, arch)
      seg(0, 0, 0.18, 0.14, dusk)
      seg(0.18, 0.14, 0.26, 0.01, lip)
      face([point(i, 0, back), point(i + 1, 0, back), [x, spring, back]], bell ? inset : glass)
      const fill = [point(i, 0, 0), point(i + 1, 0, 0), [a, point(i + 1, 0, 0)[1], 0]]
      if (i) fill.push([a, point(i, 0, 0)[1], 0])
      face(fill, stone)
    }
  }
  box(x - half - 0.12, sill - 0.16, x + half + 0.12, sill, 0.17, lip, back)
  const n = bell ? 2 : 3, delta = 2 * half / n, head = spring - 0.36 * half
  for (let i = 0; i <= n; i++) {
    const a = x - half + delta * i
    flat(a - 0.054, sill, a + 0.054, head + (i && i < n ? half : 0), -0.144, lead)
    if (i === n) break
    const m = a + delta / 2
    for (const p of [a, a + delta]) diagonal(w, p - 0.04, head, m - 0.04, head + delta * 0.5, -0.132, 0.08, lead)
    if (!bell) {
      // Interleaved lozenges inside each tall green light.
      for (let j = 0; j < 6; j++) {
        const y = sill + j * (head - sill) / 6, h = y + (head - sill) / 6
        diagonal(w, a, y, a + delta - 0.05, h, -0.21, 0.05, lead)
        diagonal(w, a, h, a + delta - 0.05, y, -0.21, 0.05, lead)
      }
      const bar = sill + (head - sill) * 0.43
      flat(a, bar - 0.06, a + delta, bar + 0.06, -0.13, lead)
      for (const p of [a, a + delta]) diagonal(w, p - 0.04, bar, m - 0.04, bar + delta / 2, -0.125, 0.08, lead)
    }
  }
  for (const s of [-1, 1]) diagonal(w, x - 0.06 + s * 0.36 * half, spring + half * 0.43, x - 0.06, apex - 0.19, -0.13, 0.12, lead)
  if (bell) for (let i = 1; i <= 12; i++) {
    const y = sill + i * (head - sill) / 13
    flat(x - half, y, x + half, y + 0.117, -0.18, lead)
  }
}

function bay(w, x, width, y, h, half, sill, apex, bell = false) {
  const { flat } = w
  flat(x - width / 2, y, x - half, h, 0, stone)
  flat(x + half, y, x + width / 2, h, 0, stone)
  flat(x - half, y, x + half, sill, 0, stone)
  flat(x - half, apex, x + half, h, 0, stone)
  lancet(w, x, half, sill, apex, bell)
}

function pinnacle({ face }, x, z, radius, levels) {
  function point(i, [y, r]) {
    const a = (i + 0.5) * Math.PI / 4
    return [x + radius * r * Math.cos(a), y, z + radius * r * Math.sin(a)]
  }
  for (let j = 1; j < levels.length; j++) {
    const a = levels[j - 1], b = levels[j]
    for (let i = 0; i < 8; i++) {
      const patch = [point(i, a), point(i + 1, a), point(i + 1, b)]
      if (b[1]) patch.push(point(i, b))
      face(patch, a[2], 0, 0.82 + (i % 3) * 0.09)
    }
  }
}

function fret(w, l, r, y, h, n) {
  w.flat(l, y, r, h, 0.035, dusk)
  const step = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + i * step
    diagonal(w, x, y, x + step - 0.1, h, 0.09, 0.1, lip)
    diagonal(w, x, h, x + step - 0.1, y, 0.09, 0.1, lip)
  }
}

function tower(f) {
  const width = 8.1
  for (const [x, z, u, v] of [[6.51, 2.82, 1, 0], [14.61, 2.82, 0, -1], [14.61, -5.28, -1, 0], [6.51, -5.28, 0, 1]]) {
    const w = wall(f, x, z, u, v), { flat, box } = w
    if (u === 1) {
      // The base is obscured in the photograph. Leave one dark pointed recess.
      flat(0, -1.2, 2.56, 18.5, 0, stone)
      flat(5.54, -1.2, width, 18.5, 0, stone)
      flat(2.56, 6.6, 5.54, 18.5, 0, stone)
      flat(2.56, -1.2, 5.54, 4.46, -0.39, inset)
      for (const a of [2.56, 5.54]) {
        const tip = [4.05, 6.6, 0]
        w.face([[a, 4.46, 0], [a, 6.6, 0], tip], stone)
        w.face([[a, 4.46, 0], [4.05, 4.46, -0.39], tip], arch)
        w.face([[a, 4.46, 0], [a, 4.46, -0.39], [4.05, 4.46, -0.39]], arch)
        box(a - 0.14, -1.2, a + 0.14, 4.46, 0.23, ash, -0.4)
        diagonal(w, a - 0.14, 4.44, 3.91, 6.6, 0.13, 0.28, lip)
      }
    } else flat(0, -1.2, width, 18.5, 0, stone)
    for (let j = 0; j < 37; j++) {
      const y = 0.42 + j * 0.45
      for (const l of [0.81, 5.79]) {
        const a = l + (j % 3) * 0.317
        flat(a, y, a + 0.85, y + 0.406, 0.02, j % 4 === 0 ? 0x81675a : 0x6f5448)
      }
    }
    bay(w, 4.05, width, 18.5, 31, 1.75, 19.86, 29.34)
    fret(w, 0, width, 18.1, 19.5, 10)
    for (const a of [2.025, 6.075]) {
      bay(w, a, 4.05, 31, 38.76, 1.01, 31.97, 37.15, true)
      box(a - 0.73, 40.54, a + 0.73, 41.57, 0.09, ash, -0.39)
    }
    box(0, 38.76, width, 40.54, 0, stone, -0.38)
    flat(0, 38.76, width, 40.54, -0.38, dusk)
    for (const y of [17.8, 19.52, 30.7, 39.83]) box(0, y, width, y + 0.29, 0.285, ash)
    box(3.8, 31, 4.3, 41.3, 0.18, ash)
    for (let i = 0; i < 30; i++) {
      const a = i % 2 ? 0.73 : 6.22
      flat(a, 20.21 + i * 0.65, a + 1.12, 20.55 + i * 0.65, 0.013, i % 3 ? dusk : lip)
    }
    pinnacle(f, x, z, 0.81, [[-1.2, 1, stone], [17.72, 1, lip], [18.12, 1.24, stone], [18.34, 1, stone],
      [30.64, 1, lip], [31, 1.14, ash], [31.2, 0.94, stone], [39.86, 0.94, lip], [40.22, 1.26, ash],
      [40.48, 0.93, ash], [44.4, 0.93, pale], [44.6, 1.03, dusk], [47.3, 0.26, lip], [47.52, 0.39, dusk], [48, 0]])
    pinnacle(f, x + u * 4.05, z + v * 4.05, 0.38, [[40.5, 1, pale], [42.25, 1, dusk], [44.1, 0]])
  }
  f.face([[6.51, 38.76, 2.82], [14.61, 38.76, 2.82], [14.61, 38.76, -5.28], [6.51, 38.76, -5.28]], 0x746e62, 5)
}

function nave(f) {
  // The south bays are irregular: the front corner stands farther from the
  // first middle buttress than those behind it do from one another.
  const south = wall(f, 0, -20.1, 0, 1)
  const stations = [20.1, 15.4, 10.7, 6.05, 0.26]
  for (const [i, d] of stations.entries()) {
    const a = 20.1 - d
    if (i) {
      const width = stations[i - 1] - d
      bay(south, a - width / 2, width, -1.2, 12.55, 1.32, 1.78, 11.12)
    }
    south.box(a - 0.37, -1.19, a + 0.37, 8.21, 0.72, stone)
    south.box(a - 0.45, 7.87, a + 0.45, 8.23, 0.81, ash)
    south.box(a - 0.29, 8.23, a + 0.29, 14.85, 0.48, dusk)
    south.box(a - 0.36, 12.13, a + 0.36, 12.53, 0.6, lip)
    const top = i === 4 ? 21.65 : 20.26
    pinnacle(f, -0.13, -d, 0.51, [[14.38, 1, stone], [16.66, 1, pale], [16.94, 1.19, ash],
      [17.23, 0.92, lip], [top - 0.64, 0.28, stone], [top - 0.42, 0.43, pale], [top, 0]])
  }
  south.flat(0, 12.55, 19.84, 14.38, 0, stone)
  fret(south, 0, 19.84, 12.94, 14.15, 28)
  for (const y of [1.31, 12.48, 14.14]) south.box(0, y, 19.84, y + 0.24, 0.25, lip)
  bay(wall(f, 0, -0.26, 1, 0), 3.255, 6.51, -1.2, 12.5, 1.25, 1.76, 10.94)
  bay(wall(f, 14.61, -0.26, 1, 0), 3.4, 6.8, -1.2, 12.5, 1.25, 1.76, 10.94)
  const height = x => 18.96 - 0.695 * Math.abs(x - 10.45)
  for (const [l, r] of [[0, 6.51], [14.61, 21.41]]) {
    const a = height(l) + 2.55, b = height(r) + 2.55
    f.face([[l, 12.5, -0.26], [r, 12.5, -0.26], [r, b, -0.26], [l, a, -0.26]], stone)
    const pitch = s => a + (b - a) * s / 8
    for (let i = 0; i < 8; i++) {
      const x = l + (r - l) * i / 8, X = l + (r - l) * (i + 1) / 8
      const y = pitch(i), Y = pitch(i + 1)
      f.face([[x, y - 1.62, -0.22], [X, Y - 1.62, -0.22], [X, Y - 0.47, -0.22], [x, y - 0.47, -0.22]], dusk)
      for (const [s, t] of [[1.62, 0.47], [0.47, 1.62]]) {
        f.face([[x, y - s, -0.14], [x + 0.15, y - s, -0.14], [X, Y - t, -0.14], [X - 0.15, Y - t, -0.14]], lip)
      }
    }
    f.face([[l, a - 0.47, 0], [r, b - 0.47, 0], [r, b, 0], [l, a, 0]], lip)
    f.face([[l, a, 0], [r, b, 0], [r, b, -0.26], [l, a, -0.26]], ash)
  }
  pinnacle(f, 21.25, -0.3, 0.53, [[-1, 1, stone], [16.24, 1, lip], [16.52, 1.2, ash], [21.3, 0]])
  for (const [l, r, front, rear] of [[0, 6.05, 0.26, 34.27], [6.05, 10.45, 0.26, 41.95], [10.45, 21.41, 0.26, 41.95]]) {
    const a = height(l), b = height(r)
    f.face([[l, a, -front], [r, b, -front], [r, b, -rear], [l, a, -rear]], 0x676765, 5)
    f.face([[l, -1.1, -rear], [r, -1.1, -rear], [r, b, -rear], [l, a, -rear]], dusk)
  }
  wall(f, 0, -34.27, 0, 1).flat(0, -1.16, 14.17, height(0), 0, stone)
  wall(f, 6.05, -41.95, 0, 1).flat(0, -1.16, 7.68, height(6.05), 0, dusk)
  wall(f, 21.41, -0.26, 0, -1).flat(0, -1.17, 41.69, height(21.41), 0, stone)
}

function wings({ face, box }) {
  // Lower side ranges: the scan shows the cross ridge and the much lower
  // rear, but the south view doesn't resolve their elevations.
  box(6.07, -1.2, -49.1, 21.55, 9.13, -41.94, dusk)
  box(18.08, 9.12, -48.96, 21.54, 11.83, -41.91, stone)
  const ridge = [[21.68, 12.25], [24.25, 12.77], [29.38, 16.82], [34.22, 13.02]]
  box(-20.38, -1.2, -34.22, 3.4, 12.25, -21.68, stone)
  for (let i = 1; i < ridge.length; i++) {
    const [d, y] = ridge[i - 1], [D, Y] = ridge[i]
    face([[-20.38, y, -d], [3.4, y, -d], [3.4, Y, -D], [-20.38, Y, -D]], 0x686364, 5)
    for (const x of [-20.38, 3.4]) face([[x, 12.21, -d], [x, 12.21, -D], [x, Y, -D], [x, y, -d]], dusk)
  }
  face([[-20.38, 12.25, -34.22], [3.4, 12.25, -34.22], [3.4, 13.02, -34.22], [-20.38, 13.02, -34.22]], dusk)
  box(-20.42, -1.2, -21.69, -15.62, 12.15, -10.49, stone)
  box(-15.63, -1.2, -21.69, -12.39, 12.15, -12.48, dusk)
  box(-3.05, -1.2, -21.7, 0.1, 9.25, -20.18, dusk)
  for (const x of [-20.42, -12.39]) {
    face([[x, 12.15, -12.48], [-16.6, 13.33, -12.48], [-16.6, 13.33, -21.69], [x, 12.15, -21.69]], 0x746762, 5)
    face([[x, 12.15, -12.48], [-16.6, 13.33, -12.48], [-16.6, 12.15, -12.48]], stone)
  }
}

export function draw(batch, { ring }) {
  const [a, , , , , b, c] = ring
  const f = rowFrame(batch, a, [a[0] + b[1] - c[1], a[1] + c[0] - b[0]], -0.68)
  nave(f)
  wings(f)
  tower(f)
}
