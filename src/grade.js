// A centerline can be several metres further from the door than the width
// assumed by the street renderer. Join the back of its sidewalk to the
// exposed facade, never the entire block (which may contain a park or lot).
export const sidewalkWidth = (halfRoad) => (halfRoad >= 6 ? 9.5 : 5.35)
export const footing = -2.05

export function approaches(lots) {
  // A conservative lot bound is enough: tuck paving below asphalt where the
  // two might meet. Never cover stall markings or fill a parking court.
  const bounds = (lots ?? []).map(([ring]) => {
    let l = Infinity,
      r = -Infinity,
      t = Infinity,
      b = -Infinity
    for (const [x, z] of ring) {
      l = Math.min(l, x)
      r = Math.max(r, x)
      t = Math.min(t, z)
      b = Math.max(b, z)
    }
    return { l, r, t, b }
  })
  const pending = []
  const fit = {}
  function add(layer, x, z, X, Z, len, w, entrance = false) {
    const half = fit.slope * len * 0.5
    const back = sidewalkWidth(w / 2)
    if (fit.depth + Math.abs(half) < back - 0.15) return
    // Stop inside the sidewalk and below its top. Taper at angled corners.
    const depth = (d) => Math.max(0, Math.min(13, d - back + 0.65))
    const a = depth(fit.depth - half),
      b = depth(fit.depth + half)
    pending.push({ entrance, nearby: fit.nearby, layer, offset: layer.detail.length + 2, x, z, X, Z, a, b, len })
  }
  function finish(m) {
    for (const { entrance, nearby, layer, offset, x, z, X, Z, a, b, len } of pending) {
      // Only now do we know whether a second polygon made this a party wall.
      if (!entrance && layer.detail[offset] % 1 < 3 / 16) continue
      const dx = (Z - z) / len,
        dz = (x - X) / len
      const path = [
        [x, z, 0, 0],
        [X, Z, len, 0],
      ]
      if (b > 0) path.push([X + b * dx, Z + b * dz, len, b])
      if (a > 0) path.push([x + a * dx, z + a * dz, 0, a])
      if (path.length < 3) continue
      const besideLot = bounds.some(
        ({ l, r, t, b }) =>
          !(
            path.every((p) => p[0] < l) ||
            path.every((p) => p[0] > r) ||
            path.every((p) => p[1] < t) ||
            path.every((p) => p[1] > b)
          ),
      )
      // A return measured from one street can run over a second street at a
      // corner. Keep such paving below the asphalt, as for parking courts.
      const crosses = nearby?.some((r) => {
        let min = Infinity,
          max = -Infinity,
          left = Infinity,
          right = -Infinity
        for (const [u, v] of path) {
          const s = (u - r.x) * r.dx + (v - r.z) * r.dz
          const t = (v - r.z) * r.dx - (u - r.x) * r.dz
          min = Math.min(min, s)
          max = Math.max(max, s)
          left = Math.min(left, t)
          right = Math.max(right, t)
        }
        return min < r.length && max > 0 && left < r.w && right > -r.w
      })
      const y = besideLot || crosses ? -0.985 : -0.725
      const start = m.pos.length / 3
      for (const [u, v, s, d] of path) m.vertex(u, y, v, 0xb7b0a3, d, -2, s)
      for (let j = 2; j < path.length; j++) m.indices.push(start, start + j - 1, start + j)
      // A vertical return on each exposed edge; the building closes the back.
      const edge = m.pos.length / 3
      for (const [u, v] of path) {
        m.vertex(u, y, v, 0x91897c, 0.91)
        m.vertex(u, footing, v, 0x72685c, 0.8)
      }
      for (let j = 1; j < path.length; j++) {
        const i = edge + 2 * j,
          next = j + 1 === path.length ? edge : i + 2
        m.quad(i, next, next + 1, i + 1)
      }
    }
  }
  return { fit, add, finish }
}
