// Fountain origin; the terrace axis follows the steps and the pedestrian
// tunnel under Terrace Drive (OpenFreeMap 312926830 and 2342415182).
const x0 = 2790.46733,
  z0 = -6721.59098
const c = Math.cos(0.283),
  s = Math.sin(0.283)
export function terracePoint(u, v) {
  return [x0 + c * u - s * v, z0 + s * u + c * v]
}
function local(x, z) {
  return [Math.abs((x - x0) * c + (z - z0) * s), (z - z0) * c - (x - x0) * s]
}

// The 4m LiDAR field bridges across the arcade and rounds over the stair
// cheeks. Lower just those nodes under the new paving, allowing one triangle
// of clearance beside each retaining wall. Keep the surrounding hills intact.
export function gradeBethesda(field, cols, parkPoint) {
  for (let v = 940; v <= 1052; v += 4) {
    for (let u = 456; u <= 544; u += 4) {
      const { x, z } = parkPoint(u, v)
      const [w, d] = local(x, z)
      const k = (v * cols + u) / 4
      if ((w < 16 && d > 37 && d < 70) || (w < 10 && d >= 70 && d < 85))
        field[k] = Math.min(field[k], 72)
      else if (w < 25 && d > 35 && d < 63)
        field[k] = Math.min(field[k], Math.floor(72 + Math.max(0, d - 44) * 1.55))
      else if (w < 10 && d >= 85 && d < 107)
        field[k] = Math.min(field[k], Math.floor(72 + (d - 85) * 1.23))
    }
  }
}

export function bethesdaClearing(x, z) {
  const [w, d] = local(x, z)
  return (w < 23 && d > 39 && d < 58) || (w < 6 && d > 80 && d < 104)
}
