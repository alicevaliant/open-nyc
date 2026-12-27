import { clamp, rad } from './geo.js'

// Seconds, east, south, altitude (metres), bearing and downward pitch (degrees).
// Keep bearings unwrapped across north. Each row is an actual camera pose,
// not a look-at target: a scrub lands on the same frame as playback.
const harbor = [
  [0, -2850, 2460, 151, -117, 9],
  [7, -3130, 2690, 104, -101, 9],
  [12, -3285, 2782, 81, -77, 8],
  [17, -3364, 2825, 70, -40, 0],
  [22, -3405, 2859, 70, -11, 0],
  [28, -3425, 2925, 93, 8, 10],
  [35, -3290, 2985, 122, 44, 3],
  [44, -2900, 2810, 104, 49, 1],
  [54, -2350, 2465, 62, 53, 3],
  [60, -2068, 2292, 27, 44, 9],
  [64, -1900, 2194, 35, 47, 1],
  [74, -1330, 2040, 84, 60, 6],
  [82, -850, 1990, 65, 54, 9],
  [89, -533, 1900, 35, 15, 6],
  [94, -431, 1790, 21, -40, 7],
  [97, -408, 1703, 24, -95, 9],
  [101, -446, 1554, 83, -64, 3],
  [106, -510, 1408, 196, -29, 4],
  [110, -572, 1290, 283, -13, 7],
]
const river = [
  [0, 3080, -1320, 252, 198, 11],
  [11, 2770, -540, 149, 191, 10],
  [17, 2675, -135, 82, 195, 13],
  [21, 2615, 86, 75, 219, 8],
  [28, 2410, 473, 104, 254, 6],
  [36, 1930, 657, 84, 263, 6],
  [43, 1515, 665, 42, 258, 2],
  [48, 1290, 689, 22, 252, -2],
  [53, 1090, 741, 17, 253, -2],
  [57, 923, 785, 19, 251, -4],
  [62, 756, 855, 20, 247, -2],
  [66, 633, 927, 17, 253, -2],
  [70, 505, 1006, 23, 271, -3],
  [76, 261, 1190, 54, 293, -4],
  [82, 65, 1450, 97, 309, -4],
  [90, -120, 1730, 138, 325, 0],
  [97, -323, 1920, 180, 344, 4],
  [104, -690, 2040, 222, 363, 5],
  [110, -1020, 2035, 285, 378, 11],
]

// Cubic Hermite interpolation. Derivatives are per second, so passing
// closely spaced keys doesn't create a sudden change of speed.
export function waterfrontCamera(side, seconds) {
  const track = side === 'harbor' ? harbor : river
  const t = clamp(seconds, 0, track.at(-1)[0])
  const i = Math.max(
    1,
    track.findIndex((key) => key[0] >= t),
  )
  const a = track[Math.max(0, i - 2)],
    b = track[i - 1],
    c = track[i],
    d = track[Math.min(track.length - 1, i + 1)]
  const span = c[0] - b[0],
    u = (t - b[0]) / span
  function at(k) {
    const start = (c[k] - a[k]) / (c[0] - a[0]),
      end = (d[k] - b[k]) / (d[0] - b[0])
    return b[k] + (c[k] - b[k]) * u * u * (3 - 2 * u) + span * u * (1 - u) * ((1 - u) * start - u * end)
  }
  return { x: at(1), z: at(2), y: at(3), yaw: at(4) * rad, pitch: at(5) * rad }
}
