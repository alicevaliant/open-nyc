import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { panel } from '../../kit/panel.js'

// The camera looks past the chimney of the small northwest wing toward the steeple.
const paint = 0xf3f0e9, shade = 0xc7c9c8, lip = 0xfffdf4, stone = 0xcecabf
const dark = 0x37383c, metal = 0x4f4c47, slate = 0x807f7e
const grade = -2

function siding(f, height) {
  const { box, length: w } = f
  panel(f, 0, -1.2, w, 0.44, 0, stone)
  panel(f, 0, 0.44, w, height, 0, paint)
  box(0, 0.42, -0.026, w, 0.49, 0.064, shade)
  for (let y = 0.65; y < height-0.02; y += 0.211) {
    panel(f, 0, y, w, y+0.019, 0.01, shade)
  }
  for (const a of [0, w-0.28]) box(a, 0.44, -0.01, a+0.28, height, 0.059, lip)
}

function light(f, x, w, y, h, rows, upper = 0x646261) {
  const { box } = f, a = x-w/2, b = x+w/2
  // The exposed end sash reads much lighter above its first meeting rail.
  const split = y + 4*(h-y)/rows
  panel(f, a, y, b, split, 0.037, 0x57575a, 9.25)
  panel(f, a, split, b, h, 0.037, upper, 9.25)
  for (let i = 1; i < rows; i++) {
    const t = y + i*(h-y)/rows
    if (i%4 === 0) box(a, t-0.038, 0.043, b, t+0.038, 0.125, paint)
    else panel(f, a, t-0.02, b, t+0.02, 0.072, lip)
  }
  // Keep the edges shallow so they do not close up the panes down the return.
  bars(f, { x: a, count: 4, pitch: w/5, first: 1 }, [[0.017*w, y, h, 0.035, 0.059, lip]])
  for (const t of [a-0.095, b]) box(t, y-0.1, 0, t+0.095, h+0.155, 0.178, lip)
  trimBands(f, a, b, [
    [y-0.125, y, 0.124, 0, 0.201, paint],
    [h, h+0.158, 0.126, 0, 0.163, paint],
    [h+0.158, h+0.218, 0.159, 0, 0.209, shade],
    [h+0.218, h+0.287, 0.204, 0, 0.249, lip],
  ])
}

function diamond(f) {
  const point = (u, v, z) => [5.1+(u+v)*0.161, 3.84+(u-v)*0.16, z]
  function rect(l, y, r, h, z, c, k) {
    f.face([point(l, y, z), point(r, y, z), point(r, h, z), point(l, h, z)], c, k)
  }
  // Follow the mitres from the glass out to the back edge of the casing.
  const corners = (w, z) => [point(-w, -w, z), point(w, -w, z), point(w, w, z), point(-w, w, z)]
  let inner = corners(2, 0.038)
  for (const [w, z, color] of [[2, 0.126, shade], [2.56, 0.126, lip], [2.56, 0.161, shade],
    [2.82, 0.161, paint], [2.82, 0, shade]]) {
    const outer = corners(w, z)
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4
      f.face([inner[i], inner[j], outer[j], outer[i]], color)
    }
    inner = outer
  }
  rect(-2, -2, 2, 2, 0.038, dark, 9.375)
  for (let i = -1; i <= 1; i++) {
    rect(i-0.078, -2, i+0.078, 2, 0.069, paint)
    rect(-2, i-0.078, 2, i+0.078, 0.081, paint)
  }
}

function crown(f, h) {
  const { length: w, box } = f
  for (const [y, t, z, c] of [[-0.98, 0.11, 0.146, shade], [-0.87, 0.096, 0.187, lip],
    [-0.774, 0.23, 0.117, paint], [-0.544, 0.33, 0.225, shade], [-0.214, 0.136, 0.38, paint], [-0.078, 0.078, 0.415, metal]]) {
    box(-0.045, h+y, -0.056, w+0.045, h+y+t, z, c)
  }
}

function pediment(f) {
  const { face, length: w } = f, c = w/2
  face([[0, 8.14, 0], [w, 8.14, 0], [c, 11.14, 0]], paint)
  for (let j = 0; j < 12; j++) {
    const t = 8.22+j*0.211, r = (11.12-t)*2.43
    panel(f, c-r, t, c+r, t+0.021, 0.022, shade)
  }
  for (const s of [-1, 1]) {
    for (const [y, z, t, k] of [[-0.31, 0.13, 0.25, shade], [-0.06, 0.285, 0.128, lip],
      [0.068, 0.39, 0.128, paint], [0.196, 0.428, 0.069, metal]]) {
      const x = c+s*(c+0.2), h = 8.025+y, a = 11.14+y
      face([[x, h, z], [x, h+t, z], [c, a+t, z], [c, a, z]], k)
      face([[x, h, z], [c, a, z], [c, a, -0.29], [x, h, -0.29]], k, 0, 0.7)
      face([[x, h+t, z], [c, a+t, z], [c, a+t, -0.29], [x, h+t, -0.29]], k)
    }
    for (let j = 1; j <= 31; j++) {
      const x = c+s*0.211*j, y = 10.748-j*0.087
      f.box(x-0.056, y, 0, x+0.056, y+0.152, 0.118, paint)
      f.box(x-0.053, 7.804, 0.223, x+0.053, 7.941, 0.325, paint)
    }
  }
  // Radial glazing above the roof of the addition.
  const center = [c, 8.95, 0.051]
  const p = (i, r, z) => [c+r*Math.cos(i*Math.PI/24), 8.95+r*Math.sin(i*Math.PI/24), z]
  for (let i = 0; i < 24; i++) {
    face([center, p(i, 0.56, 0.051), p(i+1, 0.56, 0.051)], dark, 9.375)
    face([p(i, 0.56, 0.14), p(i, 0.742, 0.14), p(i+1, 0.742, 0.14), p(i+1, 0.56, 0.14)], lip)
    face([p(i, 0.56, 0.14), p(i, 0.56, 0.041), p(i+1, 0.56, 0.041), p(i+1, 0.56, 0.14)], shade)
    if (i && i%4 === 0) face([[c, 8.95, 0.1], p(i-0.26, 0.56, 0.1), p(i+0.26, 0.56, 0.1)], lip)
  }
  f.box(c-0.82, 8.846, 0, c+0.82, 8.95, 0.18, lip)
}

function roofs(f) {
  const { face, box } = f
  const a = [-3.65, 8.14, -5.795], b = [11.068, 8.12, -5.099]
  const c = [11.242, 8.22, -24.686], d = [-3.187, 8.17, -25.034]
  const e = [3.77, 11.13, -5.445], g = [4.17, 11.14, -24.86]
  face([a, d, g, e], slate, 5)
  face([e, g, c, b], 0x676869, 5)
  face([c, d, g], paint)
  const l = [-0.24, 5.82, 0.24], r = [7.32, 5.82, 0.24]
  const u = [3.59, 7.37, -3.41], v = [3.59, 7.37, -5.81]
  face([l, r, u], 0xa29d94, 5)
  face([l, u, v, [-0.09, 5.82, -5.95]], slate, 5)
  face([r, u, v, [7.23, 5.82, -5.57]], 0x918e87, 5)
  // Tall square chimney through the near hip.
  box(3, 5.7, -1.075, 3.83, 11.38, -0.199, paint)
  for (let j = 0; j < 38; j++) panel(f, 3, 6.348+j*0.13, 3.83, 6.367+j*0.13, -0.186, shade)
  for (const t of [10.54, 10.94, 11.08, 11.22]) box(2.929, t, -1.145, 3.902, t+0.078, -0.132, lip)
  box(2.984, 11.38, -1.1, 3.86, 11.46, -0.18, lip)
}

function tower(f) {
  const { box, face } = f, x = 4.02, z = -22.72
  for (const [y, h, r, color] of [[9.9, 12.04, 1.879, paint], [11.88, 12.11, 2.083, shade],
    [12.11, 12.254, 2.14, lip], [12.254, 14.88, 1.705, paint], [14.48, 14.587, 1.784, shade],
    [14.772, 14.91, 1.873, lip], [14.91, 15.128, 1.955, shade], [15.128, 15.358, 2.08, lip],
    [15.358, 15.591, 1.74, paint], [15.591, 15.834, 1.36, lip]]) {
    box(x-r, y, z-r, x+r, h, z+r, color)
  }
  for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    function course(l, y, r, h, t, color) {
      const a = x+u*l-v*t, b = x+u*r-v*(t+0.051)
      const c = z+v*l+u*t, d = z+v*r+u*(t+0.051)
      box(Math.min(a, b), y, Math.min(c, d), Math.max(a, b), h, Math.max(c, d), color)
    }
    course(-0.51, 12.592, 0.51, 14.267, 1.709, shade)
    course(-0.424, 12.649, 0.424, 14.182, 1.775, dark)
    for (let i = 0; i < 14; i++) {
      const a = 12.67+i*0.108
      course(-0.408, a, 0.408, a+0.045, 1.816, metal)
    }
    for (const s of [-1, 1]) {
      course(s*0.499-0.061, 12.59, s*0.499+0.061, 14.261, 1.821, lip)
      course(s*1.384-0.192, 12.265, s*1.384+0.192, 14.53, 1.747, lip)
      course(s*1.384-0.249, 14.36, s*1.384+0.249, 14.55, 1.824, paint)
    }
    course(-0.576, 12.501, 0.576, 12.59, 1.828, lip)
    course(-0.576, 14.261, 0.576, 14.382, 1.828, lip)
  }
  const point = (i, y, t) => {
    const a = (i+0.5)*Math.PI/4, r = 0.069+(25.11-y)*0.13+t
    return [x+r*Math.cos(a), y, z+r*Math.sin(a)]
  }
  for (let i = 0; i < 8; i++) {
    const light = 0.886+0.124*Math.cos((i-1)*Math.PI/4)
    face([point(i, 15.81, 0), point(i+1, 15.81, 0), point(i+1, 25.11, 0), point(i, 25.11, 0)], paint, 0, light)
    for (let j = 0; j < 37; j++) {
      const h = 15.946+0.243*j
      face([point(i, h, 0.012), point(i+1, h, 0.012), point(i+1, h+0.022, 0.012), point(i, h+0.022, 0.012)], shade, 0, light)
    }
  }
  box(x-0.024, 25.059, z-0.024, x+0.024, 26.94, z+0.024, metal)
  box(x-0.437, 25.58, z-0.019, x+0.437, 25.619, z+0.019, metal)
  box(x-0.015, 25.58, z-0.426, x+0.015, 25.624, z+0.426, metal)
  box(x-0.73, 26.25, z-0.02, x+0.38, 26.297, z+0.02, metal)
  face([[x-0.73, 26.408, z], [x-0.18, 26.318, z], [x-0.18, 26.204, z], [x-0.73, 26.13, z]], 0xb19657)
}

function leanTo(f) {
  const { box, face } = f
  box(0.245, -1.16, 0, 2.166, 2.18, 1.037, paint)
  box(0.19, 2.024, 0, 2.218, 2.184, 1.099, shade)
  box(0.151, 2.18, 0, 2.25, 2.317, 1.184, metal)
  for (let y = 0.18; y < 2; y += 0.211) {
    panel(f, 0.245, y, 2.166, y+0.02, 1.048, shade)
    face([[0.235, y, 0], [0.235, y, 1.037], [0.235, y+0.02, 1.037], [0.235, y+0.02, 0]], shade)
  }
  // The small light is left of the pipe, on the near end, not facing the stairs.
  face([[0.215, 0.945, 0.45], [0.215, 0.945, 0.94],
    [0.215, 1.76, 0.94], [0.215, 1.76, 0.45]], dark, 9.375)
  for (const z of [0.38, 0.94]) box(0.148, 0.94, z, 0.25, 1.76, z+0.07, lip)
  box(0.124, 0.882, 0.34, 0.25, 0.945, 1.044, dark)
  box(0.142, 1.76, 0.364, 0.25, 1.834, 1.026, lip)
  box(0.116, 1.834, 0.348, 0.25, 1.876, 1.042, shade)
  box(0.746, 0.035, 1.063, 0.856, 1.852, 1.173, dark)
  box(0.689, 1.74, 1.031, 0.913, 1.796, 1.19, metal)
  box(0.746, 1.838, 1.095, 0.856, 2.216, 1.226, dark)
}

function landing(f) {
  const { box, face } = f
  box(3.698, -1.16, -0.064, 5.122, 0.81, 1.562, stone)
  for (let i = 1; i <= 4; i++) {
    const a = 1.562+(i-1)*0.288
    box(3.698, -1.16, a, 5.122, 0.81-i*0.17, a+0.288, stone)
  }
  const x = 3.741
  box(x-0.02, 1.63, 0, x+0.02, 1.682, 1.562, metal)
  face([[x, 1.68, 1.562], [x, 1.64, 1.562], [x, 0.96, 2.714], [x, 1, 2.714]], metal)
  for (let i = 1; i < 16; i++) {
    const z = i*0.171
    box(x-0.013, 0.114, z, x+0.013, 1.664-Math.max(0, z-1.562)*0.59, z+0.026, metal)
  }
  box(3.888, 0.81, 0.01, 4.992, 3.17, 0.081, shade)
  panel(f, 3.964, 0.87, 4.924, 3.083, 0.096, lip)
  box(3.793, 3.17, 0, 5.08, 3.274, 0.197, paint)
  light(f, 3.161, 0.758, 2.31, 4.36, 8)
  leanTo(f)
}

function shrub(f, x, z, r, h) {
  const point = (i, j) => {
    const a = Math.PI*i/7, b = Math.PI*j/6
    return [x+r*Math.cos(a)*Math.sin(b), h*(1-Math.cos(b))/2-0.09, z+r*Math.sin(a)*Math.sin(b)]
  }
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 6; j++) {
      const p = [point(i, j), point(i+1, j), point(i+1, j+1), point(i, j+1)]
      if (j === 0) p.shift()
      if (j === 5) p.pop()
      f.face(p, j < 3 ? 0x364523 : 0x56672c, 0, 0.81+j*0.047+0.062*Math.sin(i))
    }
  }
}

export function draw(batch, {ring}) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const side = (i, j) => rowFrame(batch, ring[i], ring[j], grade)
  const wing = side(1, 2), gable = side(6, 3), long = side(3, 4)
  for (const wall of [f, wing, side(7, 0)]) {
    siding(wall, 5.84)
    wall.box(-0.16, 5.63, -0.052, wall.length+0.16, 5.842, 0.224, lip)
    wall.box(-0.21, 5.827, -0.032, wall.length+0.21, 5.914, 0.275, metal)
  }
  for (const wall of [gable, long, side(4, 5), side(5, 6)]) {
    siding(wall, 8.18)
    crown(wall, 8.162)
    for (const x of [0.418, wall.length-0.418]) {
      wall.box(x-0.384, 0.43, 0, x+0.384, 6.832, 0.14, lip)
      wall.box(x-0.439, 6.76, 0, x+0.439, 6.916, 0.206, shade)
      wall.box(x-0.49, 6.916, 0, x+0.49, 7.088, 0.261, lip)
    }
  }
  light(gable, 12.31, 1.207, 1.79, 5.75, 12, 0x898781)
  for (const d of [3.37, 7.28, 10.97, 14.482]) light(long, d, 1.183, 1.79, 5.75, 12)
  pediment(gable)
  diamond(f)
  // Yard meets the raised service drive. Do not cover its road surface.
  f.box(-0.52, -0.12, -4.84, 10.81, 0.032, 5.239, 0x8a8682, -5)
  const a = [10.81, 0.032, -4.84], b = [10.81, 0.032, 5.239]
  const c = [14.51, 1.073, 5.239], d = [15.036, 1.073, 1.68]
  f.face([a, b, c, d], 0x8a8682, -5)
  f.face([a, d, [15.036, -0.08, 1.68]], stone)
  f.face([b, c, [14.51, -0.08, 5.239]], stone)
  f.face([c, d, [15.036, -0.08, 1.68], [14.51, -0.08, 5.239]], stone)
  landing(wing)
  roofs(f)
  tower(f)
  shrub(f, 3.27, 1.32, 1.398, 4.762)
  for (const x of [0.788, 5.846]) shrub(f, x, 0.904, 0.893, 0.991)
  for (const [x, r, h] of [[1.81, 1.397, 2.12], [4.34, 1.857, 2.81], [7.43, 1.824, 3.86], [11.86, 1.51, 1.867]]) {
    shrub(long, x, 1.83, r, h)
  }
}
