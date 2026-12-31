// Clear summer air over the harbour, from the textbook sizes of the atmosphere, in metres.
// Worked out for eight colours of light across the rainbow, because three are not enough to
// tell a blue sky from a grey one, and only then turned into red, green and blue.
// Brightness is measured against a white card square to the sun above the atmosphere: 1.
const earth = 6360e3,
  space = 6420e3
// Wavelength in nanometres, sunlight there, what ozone takes, and what the eye makes of it (CIE 1931).
const bands = [
  [410, 1.7, 0.006e-6, 0.0435, 0.0012, 0.2074],
  [450, 2.05, 0.1e-6, 0.3362, 0.038, 1.7721],
  [490, 1.95, 0.57e-6, 0.032, 0.208, 0.4652],
  [530, 1.87, 1.37e-6, 0.1655, 0.862, 0.0422],
  [570, 1.83, 2.57e-6, 0.7621, 0.952, 0.0021],
  [610, 1.72, 2.6e-6, 1.0026, 0.503, 0.0003],
  [650, 1.58, 1.43e-6, 0.2835, 0.107, 0],
  [690, 1.47, 0.57e-6, 0.0227, 0.0082, 0],
]
const all = bands.map((_, k) => k)
// Air scatters blue far more than red. City haze, good for about 40 km, hardly minds.
const air = { height: 8000, scatter: bands.map(([nm]) => 5.802e-6 * (680 / nm) ** 4) }
const haze = { height: 1300, scatter: bands.map(([nm]) => 6.4e-5 * (550 / nm) ** 1.3), lost: 1.08, forward: 0.74 }
// Light on its second bounce and later comes much the same from everywhere, and bluer.
const again = air.scatter.map((s) => (0.2 + 2.2 * s * air.height) / (4 * Math.PI))

const whole = bands.reduce((sum, [, sun, , , y]) => sum + sun * y, 0)
function colour(light) {
  const [X, Y, Z] = [3, 4, 5].map((c) => all.reduce((sum, k) => sum + light[k] * bands[k][1] * bands[k][c], 0) / whole)
  return [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z,
  ].map((c) => Math.max(0, c))
}

const path = (r, up) => Math.sqrt(r * r * (up * up - 1) + space * space) - r * up
// Steps are short near the ground, where the air is.
function* walk(up, n) {
  const length = path(earth, up)
  for (let i = 0; i < n; i++) {
    const a = length * (i / n) ** 2,
      b = length * ((i + 1) / n) ** 2,
      t = (a + b) / 2
    yield [Math.sqrt(earth * earth + t * t + 2 * earth * t * up) - earth, b - a]
  }
}
const amounts = (h) => [
  Math.exp(-h / air.height),
  Math.exp(-h / haze.height),
  Math.max(0, 1 - Math.abs(h - 25e3) / 15e3),
]
const left = ([a, b, o]) =>
  all.map((k) => Math.exp(-(air.scatter[k] * a + haze.scatter[k] * haze.lost * b + bands[k][2] * o)))

// sun: a unit vector toward it. Heights above a flat city are all this needs of the Earth.
export function atmosphere(sun) {
  const climb = Math.max(sun.y, 0.03)
  // How much sun reaches each height.
  const levels = [...walk(climb, 48)]
  const above = [0, 0, 0],
    table = []
  for (const [h, step] of levels.toReversed()) {
    const at = amounts(h)
    const through = left(above.map((x, k) => x + (at[k] * step) / 2))
    for (let k = 0; k < 3; k++) above[k] += at[k] * step
    table.unshift([h, through])
  }
  const sunAt = (h) => {
    let i = 1
    while (i < table.length - 1 && table[i][0] < h) i++
    const [h0, a] = table[i - 1],
      [h1, b] = table[i],
      f = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)))
    return a.map((x, k) => x + (b[k] - x) * f)
  }
  const direct = colour(left(above))

  // What a patch of sky does to a white card that sees nothing else.
  function sky({ x, y, z }) {
    const facing = x * sun.x + y * sun.y + z * sun.z,
      g = haze.forward
    const even = (3 / (16 * Math.PI)) * (1 + facing * facing),
      ahead = (1 - g * g) / (4 * Math.PI * (1 + g * g - 2 * g * facing) ** 1.5)
    const passed = [0, 0, 0],
      out = all.map(() => 0)
    for (const [h, step] of walk(Math.max(y, 0.004), 20)) {
      const at = amounts(h),
        seen = left(passed.map((p, k) => p + (at[k] * step) / 2)),
        lit = sunAt(h)
      for (const k of all)
        out[k] +=
          Math.PI * seen[k] * lit[k] * step *
          (air.scatter[k] * at[0] * (even + again[k]) + haze.scatter[k] * at[1] * (ahead + again[k]))
      for (let k = 0; k < 3; k++) passed[k] += at[k] * step
    }
    return colour(out)
  }
  return { direct, sky }
}

// After dark the only light up there is the city's own, strongest low down, and stronger still
// when wet cloud throws it back. Here 1 is a white card right under a street lamp's worth.
export function cityGlow(wet, width = 4, height = 40) {
  const low = wet ? [0.05, 0.038, 0.036] : [0.021, 0.0175, 0.0165],
    high = wet ? [0.02, 0.0168, 0.0195] : [0.0024, 0.004, 0.0072]
  const sky = ({ y }) => {
    const t = 1 - Math.exp(-4 * Math.max(0, y))
    return low.map((c, k) => c + (high[k] - c) * t)
  }
  const data = new Float32Array(width * height * 4)
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++)
      data.set([...sky({ y: Math.sin((Math.PI / 2) * (j / (height - 1)) ** 2) }), 1], 4 * (j * width + i))
  return { direct: [0, 0, 0], sky, data, width, height }
}

// The same sky as a picture the shaders can look things up in: across, the bearing from the
// sun (both sides match); up, the square root of the height, for a crisp horizon.
export function dome(sun, width = 48, height = 40) {
  const { direct, sky } = atmosphere(sun),
    data = new Float32Array(width * height * 4)
  const bearing = Math.atan2(sun.z, sun.x)
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const up = (Math.PI / 2) * (j / (height - 1)) ** 2,
        turn = bearing + (Math.PI * i) / (width - 1)
      const colour = sky({
        x: Math.cos(up) * Math.cos(turn),
        y: Math.sin(up),
        z: Math.cos(up) * Math.sin(turn),
      })
      data.set([...colour, 1], 4 * (j * width + i))
    }
  return { direct, sky, data, width, height }
}
