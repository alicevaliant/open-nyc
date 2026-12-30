// Follow a sloping wall edge. Courses are [low, high, front, color, topColor?];
// both offsets are vertical and signed. Supply back to return the high edge.
// By default draw along the slope first. Plumb-first winding starts up the
// end of the fascia and turns back into the wall first on the return.
export function rakeBands({ face }, [x, y], [r, h], courses, { back, plumbFirst = false } = {}) {
  for (const [low, high, front, color, topColor = color] of courses) {
    const a = [x, y + low, front], b = [r, h + low, front]
    const c = [x, y + high, front], d = [r, h + high, front]
    face(plumbFirst ? [a, c, d, b] : [a, b, d, c], color)
    if (back == null) continue
    const p = [x, y + high, back], q = [r, h + high, back]
    face(plumbFirst ? [c, p, q, d] : [c, d, q, p], topColor)
  }
}

// One square-cut bar centered on a chord. Unlike a rake course, its width
// is perpendicular to the chord. A raised bar exposes both long sides.
export function traceryBar({ face }, [x, y], [r, h], width, z, color, reveal) {
  const dx = r - x, dy = h - y, length = Math.hypot(dx, dy)
  if (!length) throw Error('A tracery bar needs distinct endpoints')
  const k = width / (2 * length), u = dy * k, v = dx * k
  const a = [x + u, y - v, z], b = [r + u, h - v, z]
  const c = [r - u, h + v, z], d = [x - u, y + v, z]
  face([a, b, c, d], color)
  if (!reveal) return
  const { back, shade } = reveal
  face([[a[0], a[1], back], [b[0], b[1], back], b, a], shade)
  face([[c[0], c[1], back], [d[0], d[1], back], d, c], shade)
}
