import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb47e5b, dark = 0x684733, stone = 0xe0dac6, reveal = 0xa09580
const iron = 0x363942, pane = 0x505f6b, cream = 0xebe4cc, frame = 0xccc5ac, roof = 0x797878

function sheet(f, l, b, r, t, z, tint, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

function arc(x, y, r, i) {
  return [x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12)]
}

function opening(f, x, tier, [b, t, w], holes, door) {
  const l = x - w, r = x + w, arch = tier === 0 || tier === 5
  const y = arch ? t - w : t, tint = !tier ? stone : tier === 5 ? cream : frame
  const edge = [[l, b], [r, b], [r, y]]
  if (arch) {
    for (let i = 1; i <= 12; i++) {
      const a = arc(x, y, w, i - 1), c = arc(x, y, w, i), d = arc(x, y, w + 0.137, i)
      edge.push(c)
      f.face([[x, y, -0.229], [...a, -0.229], [...c, -0.229]], pane, 9.375)
      f.face([[...a, 0.052], [...c, 0.052], [...d, 0.052], [...arc(x, y, w + 0.137, i - 1), 0.052]], tint)
      if (tier && i % 3 === 0 && i < 12) {
        f.face([[x - 0.027, y, -0.117], [x + 0.027, y, -0.117], [c[0] + 0.027, c[1], -0.117], [c[0] - 0.027, c[1], -0.117]], tint)
      }
    }
    sheet(f, l, y - 0.045, r, y + 0.057, -0.115, tint)
    f.box(x - 0.121, t + 0.029, -0.01, x + 0.121, t + 0.273, 0.117, stone)
  } else edge.push([l, y])
  holes.push(edge)
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i], c = edge[(i + 1) % edge.length]
    f.face([[...a, 0], [...c, 0], [...c, -0.244], [...a, -0.244]], tier ? dark : reveal, 0, 0.86)
  }
  sheet(f, l, b, r, y, -0.229, door ? 0x663d26 : tier === 0 ? 0x303940 : pane, door ? 0 : 9.375)
  if (tier) {
    const n = tier === 5 ? 2 : 4
    for (let j = 1; j < n; j++) {
      const u = l + 2 * w * j / n, a = tier === 5 ? 0.061 : 0.019
      sheet(f, u - a, b, u + a, y, -0.141, tint)
    }
    const rows = [0, 6, 4, 4, 3, 2][tier]
    for (let j = 1; j < rows; j++) {
      const v = b + j * (y - b) / rows, a = j * 2 === rows ? 0.043 : 0.018
      sheet(f, l, v - a, r, v + a, -0.129, tint)
    }
    for (const u of [l, r - 0.052]) sheet(f, u, b, u + 0.052, y, -0.105, tint)
    if (tier === 1) {
      for (const u of [l - 0.124, r]) sheet(f, u, b, u + 0.124, y, 0.04, stone)
      sheet(f, l - 0.124, y, r + 0.124, y + 0.164, 0.04, stone)
    }
  }
  if (!door) f.box(l - 0.063, b - 0.082, -0.226, r + 0.063, b, 0.115, stone)
}

function wing(m, a, b, fit, south) {
  const f = rowFrame(m, a, b, -0.68), w = f.length
  const { box } = f
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const bond = wallPlan(w, 27.26, 1, w, 6, 0, 'blank')
  for (const [low, high] of [[-0.51, 5.844], [5.844, 27.26]]) {
    const base = low < 0, holes = []
    for (const [i, x] of fit.axes.entries()) for (const [tier, dim] of fit.levels.entries()) {
      if ((tier === 0) !== base) continue
      const door = south && base && i === 4
      opening(f, x, tier, door ? [-0.086, dim[1], dim[2]] : dim, holes, door)
    }
    const pts = [[0, low], [w, low], [w, high], [0, high]], cuts = []
    for (const hole of holes) {
      cuts.push(pts.length)
      pts.push(...hole)
    }
    const ids = pts.map(([x, y]) => m.vertex(
      a[0] * TILE / 4096 + Math.cos(angle) * x, y - 0.68, a[1] * TILE / 4096 + Math.sin(angle) * x,
      base ? stone : brick, base ? 1 : 3, base ? 0 : bond.code, x / 2.4,
    ))
    for (const i of earcut(pts.flat(), cuts)) m.indices.push(ids[i])
  }
  for (const [y, h, z, tint] of [
    [5.374, 5.52, 0.079, reveal], [5.52, 5.677, 0.124, stone], [5.677, 5.905, 0.226, cream],
    [21.814, 22.02, 0.089, dark], [22.02, 22.337, 0.229, stone],
    [26.521, 26.733, 0.122, stone], [26.733, 27.065, 0.213, dark], [27.065, 27.259, 0.392, stone],
    [27.259, 27.682, 0.221, cream], [27.682, 27.819, 0.26, reveal],
  ]) box(0, y, -0.315, w, h, z, tint)
  const edges = [0, ...fit.axes.flatMap(x => [x - 0.856, x + 0.856]), w]
  for (let i = 0; i < edges.length; i += 2) sheet(f, edges[i], 5.905, edges[i + 1], 6.72, 0.023, stone)
  for (const [i, x] of fit.axes.entries()) {
    for (const u of [x - 1.173, x + 1.173]) box(u - 0.118, 22.33, -0.03, u + 0.118, 26.53, 0.125, 0xc08d6a)
    if (i === 0 || i === 4) continue
    for (let j = -5; j <= 5; j++) {
      const u = x + j * 0.153
      sheet(f, u - 0.031, 22.453, u + 0.031, 23.342, 0.031, dark)
    }
  }
  for (let i = 0; i < 35; i++) {
    const u = (i + 0.5) * w / 35
    box(u - 0.117, 26.822, 0.155, u + 0.117, 27.066, 0.329, stone)
  }
  if (south) for (const x of [fit.axes[3], fit.axes[4]]) {
    box(x - 0.47, 15.236, -0.019, x + 0.294, 15.721, 0.323, reveal)
    sheet(f, x - 0.391, 15.337, x + 0.207, 15.647, 0.329, iron)
  }
}

function shell(f, plan) {
  const { box, face } = f
  const point = (i, h) => [plan[i][0], h, -plan[i][1]]
  const main = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15]
  for (const [path, height] of [[main, 27.26], [[9, 10, 11, 12], 9.952]]) {
    const ids = earcut(path.flatMap(i => plan[i]))
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => point(path[j], height)), roof, 5)
    for (let i = 0; i < path.length; i++) {
      const a = path[i], b = path[(i + 1) % path.length]
      if (a === 0 || a === 4 || (a === 12 && b === 9)) continue
      face([point(a, -0.51), point(b, -0.51), point(b, height), point(a, height)], brick, 0, a % 2 ? 0.88 : 0.78)
    }
  }
  for (const [x, d, r, back, h] of [
    [21.72, 51.64, 41.998, 55.32, 13.394], [25.48, 53.39, 38.725, 60.68, 16.717],
    [10.762, 26.82, 52.243, 36.441, 30.93], [16.656, 29.475, 25.052, 36.814, 36.784],
    [37.941, 29.483, 45.814, 36.351, 36.894], [25.052, 29.617, 37.941, 36.439, 33.215],
  ]) {
    box(x, d > 50 ? 9.92 : 27.17, -back, r, h - 0.204, -d, 0x926b59)
    box(x - 0.065, h - 0.204, -back - 0.061, r + 0.065, h, -d + 0.06, roof, 5)
  }
  // Both low deck and pitched upper returns occur across each wing. Leave
  // the structure open as at the visible Fifth Avenue corners.
  for (const [ridge, slope, axis, front] of [[32.8, 0.181, 9.639, 0], [32.791, 0.178, 52.883, -0.452]]) {
    const left = axis - 8.993, right = axis + 8.63
    for (const y of [28.14, 30.342]) {
      box(left, y, -front - 0.583, right, y + 0.099, -front - 0.442, iron)
    }
    for (let i = 0; i <= 9; i++) {
      const x = left + i * (right - left) / 9
      box(x - 0.051, 27.24, -front - 0.611, x + 0.051, 30.435, -front - 0.451, iron)
    }
    for (const s of [-1, 1]) {
      const edge = s < 0 ? left : right
      const end = axis + s * 6.423
      box(edge - 0.067, 30.281, -36.63, edge + 0.067, 30.441, -front - 0.44, iron)
      box(end - 0.067, 30.281, -54.752, end + 0.067, 30.441, -36.63, iron)
      box(Math.min(edge, end), 30.281, -36.672, Math.max(edge, end), 30.441, -36.531, iron)
      for (let i = 0; i <= 12; i++) {
        const d = 0.537 + front + i * 4.5, x = i < 9 ? edge : end
        const y = ridge - slope * Math.abs(axis - x), h = i === 0 ? 30.463 : ridge
        box(x - 0.066, 27.209, -d - 0.064, x + 0.066, i ? y : h, -d + 0.064, iron)
        if (i === 0) continue
        face([[x, y, -d], [axis, h, -d], [axis, h + 0.092, -d], [x, y + 0.092, -d]], iron)
        face([[x, y, -d], [axis, h, -d], [axis, h, -d - 0.095], [x, y, -d - 0.095]], iron)
      }
    }
    box(axis - 0.059, ridge - 0.079, -54.652, axis + 0.059, ridge + 0.042, -4.79 - front, iron)
  }
}

function court(m, ring) {
  const back = rowFrame(m, ring[2], ring[3], -0.68)
  // Oblique glimpse of the upper court. Continue the measured pitch into the hidden half.
  for (const [y, h] of [[6.203, 8.731], [10.506, 12.743], [14.438, 16.655], [18.527, 20.752], [22.435, 25.298]]) {
    for (let i = 0; i < 7; i++) {
      const x = back.length / 2 + (i - 3) * 3.159
      sheet(back, x - 0.816, y, x + 0.816, h, 0.04, pane, 9.375)
      sheet(back, x - 0.038, y, x + 0.038, h, 0.082, frame)
      sheet(back, x - 0.816, y + 0.965, x + 0.816, y + 1.033, 0.082, frame)
      back.box(x - 0.892, y - 0.11, -0.01, x + 0.892, y, 0.144, stone)
    }
  }
  for (const y of [21.691, 25.747, 27.168]) back.box(-0.041, y, -0.121, back.length + 0.041, y + 0.243, 0.21, stone)
  // U-shaped low gallery. Blue-grey transoms run above the glazed lobby.
  const f = rowFrame(m, ring[0], ring[1], -0.68), { box } = f
  box(19.166, 5.267, -19.721, 43.337, 5.848, -11.968, stone)
  box(19.241, 4.311, -12.539, 42.864, 5.312, -12.149, reveal)
  box(23.486, 0.561, -12.331, 39.19, 4.877, -12.088, iron)
  for (let j = 0; j < 10; j++) {
    const x = 23.674 + j * 1.528
    sheet(f, x, 0.883, x + 1.447, 3.79, -12.038, 0x5e756e, 9.375)
    sheet(f, x, 3.938, x + 1.447, 4.693, -12.038, pane, 9.375)
    if (j === 4 || j === 5) box(x + (j === 4 ? 1.23 : 0.12), 1.54, -12.04, x + (j === 4 ? 1.31 : 0.2), 2.67, -11.927, stone)
  }
  for (const x of [23.44, 28.001, 34.437, 39.02]) box(x - 0.178, 0.512, -12.392, x + 0.178, 5.266, -11.818, stone)
  for (let i = 0; i < 5; i++) box(22.871, -0.316, -12.361 + i * 0.422, 39.43, 0.812 * (1 - i / 5), -11.933 + i * 0.422, reveal)
  for (const side of [false, true]) {
    const a = side ? 39.142 : 18.996, b = side ? 43.08 : 23.777, edge = side ? a : b
    box(a, 5.32, -12.174, b, 5.842, 0.118, stone)
    box(a, -0.201, -11.966, b, 0.623, 0.096, reveal)
    box(a, 0.531, -12.268, b, 5.393, -11.913, dark)
    for (const z of [-11.741, -5.984, -0.147]) {
      box(edge - 0.201, 0.527, z - 0.261, edge + 0.201, 5.367, z + 0.261, stone)
    }
    const x = side ? edge + 0.242 : edge - 0.242
    for (let j = 0; j < 24; j++) {
      const z = -0.429 - j * 0.47
      f.face([[x, 0.611, z], [x, 0.611, z - 0.462], [x, 4.363, z - 0.462], [x, 4.363, z]], j % 2 ? 0x915334 : 0x80462c)
    }
    box(edge - 0.178, 4.361, -11.95, edge + 0.179, 4.611, -0.194, cream)
  }
}

export function draw(m, { ring, fit }) {
  shell(rowFrame(m, ring[0], ring[1], -0.68), fit.plan)
  wing(m, ring[0], ring[1], fit, false)
  wing(m, ring[4], ring[5], fit, true)
  court(m, ring)
}
