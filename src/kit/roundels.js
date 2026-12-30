// Sweep the wall plane counterclockwise from +x (3 o’clock), or clockwise
// from +y (12 o’clock). Each sector runs from a to b. The disc starts at
// the center, the fan ends there; both traverse the rim a → b. A band goes
// a → b at the first radius, then returns at the second. Radial reverses
// that winding, crossing both radii at a first. Equal radii give a reveal.
export function roundel({ face }, { x, y, segments, clockwise = false, scaleX = 1 }, profile) {
  function station(i) {
    const angle = i * 2 * Math.PI / segments
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const u = clockwise ? sin : cos, v = clockwise ? cos : sin
    return (radius, z) => [x + radius * u * scaleX, y + radius * v, z]
  }
  let a = station(0), b
  const section = {
    disc(r, z, color, kind, light) {
      face([[x, y, z], a(r, z), b(r, z)], color, kind, light)
    },
    fan(r, z, color, kind, light) {
      face([a(r, z), b(r, z), [x, y, z]], color, kind, light)
    },
    band(r, z, nextR, nextZ, color, kind, light) {
      face([a(r, z), b(r, z), b(nextR, nextZ), a(nextR, nextZ)], color, kind, light)
    },
    radial(r, z, nextR, nextZ, color, kind, light) {
      face([a(r, z), a(nextR, nextZ), b(nextR, nextZ), b(r, z)], color, kind, light)
    },
  }
  for (let i = 0; i < segments; i++) {
    b = station(i + 1)
    profile(section, i)
    a = b
  }
}
