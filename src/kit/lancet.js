// Sweep one quadratic half from jamb (side = -1 or +1) to cusp, so the study
// can interleave its jambs and tracery. Bow adds vertical lift between the
// endpoints; each band offset increases both the half-span and the rise.
export function lancetHalf({ face }, { x, spring, side, radius, rise, segments, bow = 0 }, profile) {
  function station(i) {
    const t = i / segments
    const u = 1 - t * t, v = (1 + bow) * t - bow * t * t
    return (offset, z) => [x + side * (radius + offset) * u, spring + (rise + offset) * v, z]
  }
  let a = station(0), b, i
  const section = {
    fan(z, color, kind, centerLast = false) {
      const center = [x, spring, z], p = a(0, z), q = b(0, z)
      face(centerLast ? [p, q, center] : [center, p, q], color, kind)
    },
    band(offset, z, nextOffset, nextZ, color) {
      face([a(offset, z), b(offset, z), b(nextOffset, nextZ), a(nextOffset, nextZ)], color)
    },
    // A flat course winds across its width before climbing the curve.
    course(inner, outer, z, color) {
      face([a(inner, z), a(outer, z), b(outer, z), b(inner, z)], color)
    },
    spandrel(top, z, color, meetsCusp = false) {
      const p = a(0, z), q = b(0, z), corner = [p[0], top, z]
      face(meetsCusp && i === segments - 1 ? [p, q, corner] : [p, q, [q[0], top, z], corner], color)
    },
  }
  for (i = 0; i < segments; i++) {
    b = station(i + 1)
    profile(section, i)
    a = b
  }
}
