// Sweep a section right to left above the spring line. Each segment emits the
// study's faces in profile order. Band offsets add to both ellipse radii;
// changing only z makes a reveal. Spandrels meet the wall plane (z = 0).
export function archHead({ face }, { x, spring, radius, rise = radius, segments }, profile) {
  function station(i) {
    const angle = i * Math.PI / segments
    const u = Math.cos(angle), v = Math.sin(angle)
    return (offset, z) => [x + (radius + offset) * u, spring + (rise + offset) * v, z]
  }
  let a = station(0), b
  const section = {
    fan(z, color, kind) {
      face([a(0, z), b(0, z), [x, spring, z]], color, kind)
    },
    band(offset, z, nextOffset, nextZ, color) {
      face([a(offset, z), b(offset, z), b(nextOffset, nextZ), a(nextOffset, nextZ)], color)
    },
    spandrel(top, color) {
      const p = a(0, 0), q = b(0, 0)
      face([p, q, [q[0], top, 0], [p[0], top, 0]], color)
    },
  }
  for (let i = 1; i <= segments; i++) {
    b = station(i)
    profile(section)
    a = b
  }
}
