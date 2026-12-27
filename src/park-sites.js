import { littleClearing } from './little.js'
import { highwalkClearing } from './highwalk.js'
import { armypClearing } from './armyp.js'
import { coneyClearing } from './coney.js'
import { nybgClearing } from './nybg.js'
import { gantryClearing } from './gantry.js'
import { richmondClearing } from './richmond.js'
import { columbusClearing } from './columbus.js'
import { inSnug } from './snug.js'
import { prospectClearing } from './prospect.js'
import { inFortGreene } from './fortgreene.js'
import { inSchurz } from './schurz.js'
import { inGrange } from './grange.js'
import { marcusClearing } from './marcus.js'

// Do not thin an entire tile: these are the grounds replanted by the
// corresponding park model, not administrative neighborhood boundaries.
const playground = [
  [7727.6, 388.77],
  [7810.87, 453.04],
  [7911.81, 322.69],
  [7903.21, 311.38],
  [7897.78, 298.71],
  [7894.6, 285.58],
  [7890.98, 267.49],
  [7881.93, 250.73],
  [7874.24, 242.59],
  [7846.17, 221.77],
]
function grover(x, z) {
  if (x < 7727 || x > 7912 || z < 221 || z > 454) return false
  let inside = false,
    [a, b] = playground.at(-1)
  for (const [u, v] of playground) {
    if (v > z !== b > z && x < ((a - u) * (z - v)) / (b - v) + u) inside = !inside
    a = u
    b = v
  }
  return inside
}
export function replanted(x, z) {
  if (Math.abs(x - 1857) < 500 && Math.abs(z + 6026) < 500 && columbusClearing(x, z)) return true
  if (Math.abs(x + 566) < 500 && Math.abs(z + 3123) < 500 && littleClearing(x, z)) return true
  if (Math.abs(x - 6303) < 500 && Math.abs(z + 14292) < 500 && highwalkClearing(x, z)) return true
  if (Math.abs(x - 2869) < 500 && Math.abs(z - 4510) < 500 && armypClearing(x, z)) return true
  if (Math.abs(x - 1646) < 500 && Math.abs(z - 15675) < 500 && coneyClearing(x, z)) return true
  if (Math.abs(x - 10291) < 500 && Math.abs(z + 16713) < 500 && nybgClearing(x, z)) return true
  if (Math.abs(x - 3809) < 500 && Math.abs(z + 3432) < 500 && gantryClearing(x, z)) return true
  if (Math.abs(x + 11960) < 500 && Math.abs(z - 15886) < 500 && richmondClearing(x, z)) return true

  if (z > 2150) {
    if (z > 7500) return x < -8300 && inSnug(x, z)
    if (z > 5500) return x > 2900 && x < 3600 && prospectClearing(x, z)
    return x > 2100 && x < 2750 && z < 2850 && inFortGreene(x, z)
  }
  if (z > -7200 && z < -6400 && x > 4800 && x < 5500) return inSchurz(x, z)
  if (x > 13000) return (x - 13400.8) ** 2 + (z + 3611.9) ** 2 < 93 ** 2
  if (z < -16000)
    return (
      x > 9155 && x < 9272 && z > -16920 && z < -16727 && Math.abs(x - 9215 + 0.43 * (z + 16820)) < 48
    )
  if (z > 0) {
    const a = x - 6753,
      b = z - 1199
    return (
      (Math.abs(0.8 * a + 0.6 * b) < 72 && Math.abs(0.8 * b - 0.6 * a) < 102) ||
      grover(x, z) ||
      (x - 7255.77) ** 2 + (z - 1700.77) ** 2 < 4
    )
  }
  if (z > -9700 || z < -12600) return false
  const u = (x - 5154) * 0.87462 + (z + 12285) * 0.48481,
    v = (z + 12285) * 0.87462 - (x - 5154) * 0.48481
  return (
    (Math.abs(u) < 35 && v >= -235 && v <= 83) ||
    (x - 3747) ** 2 + (z + 10022) ** 2 < 4900 ||
    inGrange(x, z) ||
    marcusClearing(x, z) ||
    (x > 5851 && x < 5910 && z < -10809 && z > -11112)
  )
}
export function outsideGardens(points) {
  let n = 0
  for (let i = 0; i < points.length; i += 4)
    if (!replanted(points[i], points[i + 2])) {
      if (i !== n) points.copyWithin(n, i, i + 4)
      n += 4
    }
  return points.subarray(0, n)
}
