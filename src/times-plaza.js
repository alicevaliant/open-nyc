// Human-scale street furniture for the granite apron along the sides:
// movable red cafe chairs and tables, granite planter-benches, bollards,
// and slim LED plaza lamps. No text, logos, figures, or landmark buildings.
export function plaza(flags, grade) {
  const { face } = flags
  const g = grade

  function corners(cx, y, cd, w, dep, rot = 0) {
    const c = Math.cos(rot),
      s = Math.sin(rot)
    return [
      [-w / 2, -dep / 2],
      [w / 2, -dep / 2],
      [w / 2, dep / 2],
      [-w / 2, dep / 2],
    ].map(([x, z]) => [cx + x * c - z * s, y, cd + x * s + z * c])
  }

  // Join two rectangular sections. A shifted top makes a folding leg;
  // nested sections at one height leave the planter open in the middle.
  function sides(b, t, color, shade = [0.94, 1.03, 0.8, 0.9]) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([b[i], b[j], t[j], t[i]], color, 0, shade[i])
    }
  }

  function box(cx, y, cd, w, h, dep, color, rot = 0) {
    const b = corners(cx, y, cd, w, dep, rot)
    const t = b.map(([x, , d]) => [x, y + h, d])
    sides(b, t, color)
    face(t, color, 0, 1.08)
  }

  function cyl(cx, y, cd, r0, r1, h, n, color, kind = 0, cap = true, phase = 0) {
    const ring = (r, yy) =>
      Array.from({ length: n }, (_, i) => {
        const a = phase + (i * Math.PI * 2) / n
        return [cx + Math.cos(a) * r, yy, cd + Math.sin(a) * r]
      })
    const lo = ring(r0, y),
      hi = ring(r1, y + h)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      face([lo[i], lo[j], hi[j], hi[i]], color, kind, i % 2 ? 0.98 : 0.88)
    }
    if (!cap) return
    const c = [cx, y + h + 0.004, cd]
    for (let i = 0; i < n; i++) face([c, hi[i], hi[(i + 1) % n]], color, kind, 1.1)
  }

  // Cafe tables: brushed metal top on a dark pedestal and weighted base.
  function table(cx, cd) {
    const metal = 0x9ea6ac,
      dark = 0x2c3137
    cyl(cx, g, cd, 0.23, 0.21, 0.04, 8, dark, 0, true, 0.2)
    box(cx, g + 0.04, cd, 0.06, 0.67, 0.06, dark)
    cyl(cx, g + 0.705, cd, 0.415, 0.43, 0.024, 8, 0x58636e, 0, false, 0.2)
    cyl(cx, g + 0.729, cd, 0.43, 0.414, 0.011, 8, metal, 0, true, 0.2)
  }

  // Red folding chairs, rotated to face their table.
  function chair(cx, cd, tx, td) {
    const dx = tx - cx,
      dz = td - cd,
      len = Math.hypot(dx, dz)
    const rot = Math.atan2(-dx / len, dz / len)
    const c = Math.cos(rot),
      s = Math.sin(rot)
    const at = (lx, lz) => [cx + lx * c - lz * s, cd + lx * s + lz * c]
    const frame = 0xb81b2f,
      seat = 0xd62938,
      back = 0xc42032
    // The two rails pass alongside each other at the fold. Keep their
    // upper ends under the solid seat, inside its walk footprint.
    function section(x, z, h, depth = 0.032) {
      const [u, v] = at(x, z)
      return corners(u, g + h, v, 0.028, depth, rot)
    }
    for (const side of [-1, 1]) {
      const outer = side * 0.185,
        inner = side * 0.156
      sides(section(outer, 0.16, 0), section(outer, -0.175, 0.44), frame)
      sides(section(inner, -0.175, 0), section(inner, 0.16, 0.44), frame)
      sides(section(outer, -0.175, 0.478, 0.02), section(outer, -0.175, 0.81, 0.02), frame)
    }
    const [sx, sd] = at(0, 0.005)
    box(sx, g + 0.44, sd, 0.43, 0.038, 0.4, seat, rot)
    const [kx, kd] = at(0, -0.175)
    box(kx, g + 0.58, kd, 0.43, 0.11, 0.034, back, rot)
    box(kx, g + 0.74, kd, 0.43, 0.13, 0.034, back, rot)
  }

  function seatCluster(cx, cd, angles) {
    table(cx, cd)
    for (const a of angles) {
      const r = 0.88
      chair(cx + Math.cos(a) * r, cd + Math.sin(a) * r, cx, cd)
    }
  }

  // Side seating around the central walking line, clear of monuments and steps.
  const chairAnglesLeft = [Math.PI, Math.PI * 0.68, Math.PI * 1.32]
  const chairAnglesRight = [0, Math.PI * 0.32, Math.PI * 1.68]
  for (const d of [-5.4, -19.6]) {
    seatCluster(-3.55, d, chairAnglesLeft)
    seatCluster(3.55, d, chairAnglesRight)
  }
  seatCluster(-3.55, -29.6, [Math.PI * 0.68, Math.PI * 1.32])
  seatCluster(3.55, -29.6, [Math.PI * 0.32, Math.PI * 1.68])

  // Rectangular granite planter-benches along the outer edges.
  const granite = 0x7c8287,
    rim = 0x8a9095,
    soil = 0x3b2e24,
    wood = 0x9c6a43,
    iron = 0x252a2e
  for (const side of [-1, 1]) {
    for (const d0 of [-12.2, -25.2]) {
      const px = side * 5.52
      box(px, g, d0, 1.18, 0.55, 2.42, granite)
      const lip = corners(px, g + 0.605, d0, 1.24, 2.48)
      const opening = corners(px, g + 0.605, d0, 0.96, 2.12)
      const bed = corners(px, g + 0.56, d0, 0.96, 2.12)
      sides(corners(px, g + 0.55, d0, 1.24, 2.48), lip, rim)
      sides(lip, opening, rim, [1.1, 1.1, 1.1, 1.1])
      sides(opening, bed, granite, [0.65, 0.72, 0.68, 0.75])
      face(bed, soil)
      const greens = [0x426b3c, 0x537f48, 0x3a6136]
      for (const [i, off] of [-0.72, 0, 0.72].entries()) {
        cyl(px, g + 0.56, d0 + off, 0.36, 0.11, 0.38 + (i % 2) * 0.06, 6, greens[i], 0, true, i)
      }
      // Timber seat on the inner edge, carried by two dark steel brackets.
      const bx = side * 4.8
      box(bx, g + 0.455, d0, 0.37, 0.055, 2.12, wood)
      for (const off of [-0.76, 0.76]) box(side * 4.92, g, d0 + off, 0.055, 0.455, 0.07, iron)
    }
  }

  // Slim contemporary LED lamps on both sides, arms reaching over seating.
  for (const side of [-1, 1]) {
    for (const d0 of [-2.8, -21.4]) {
      const px = side * 5.78
      const pole = 0x2e3338,
        head = 0x24282c
      box(px, g, d0, 0.26, 0.22, 0.26, 0x3c4248)
      box(px, g + 0.22, d0, 0.105, 4.02, 0.105, pole)
      // Taper the arm to a narrow underside without lowering its clearance.
      const arm = corners(px - side * 0.4, g + 4.265, d0, 0.82, 0.085)
      const brace = corners(px - side * 0.24, g + 4.19, d0, 0.5, 0.045)
      sides(brace, arm, [pole, pole, 0x69737a, 0x69737a])
      face(brace, head)
      face(arm, 0x69737a)

      // The dark hood flares over a warm reflector around the flat LED.
      const hx = px - side * 0.72
      const hood = corners(hx, g + 4.225, d0, 0.54, 0.24)
      const rim = corners(hx, g + 4.19, d0, 0.49, 0.21)
      const lens = corners(hx, g + 4.153, d0, 0.4, 0.17)
      box(hx, g + 4.225, d0, 0.54, 0.065, 0.24, head)
      sides(hood, rim, 0x76818b)
      sides(rim, lens, [0x998c76, 0x998c76, 0xffedc7, 0xffedc7])
      face(lens, 0xfff1c8, 9)
    }
  }

  // Cast-iron bollards with reflective bands along the front curb edge.
  for (const x of [-5.72, -4.18, -2.62, 2.62, 4.18, 5.72]) {
    const d0 = 1.15,
      dark = 0x22262b
    cyl(x, g, d0, 0.09, 0.09, 0.7, 6, dark, 0, false)
    cyl(x, g + 0.7, d0, 0.092, 0.092, 0.1, 6, 0xc9ced2, 0, false)
    cyl(x, g + 0.8, d0, 0.09, 0.052, 0.13, 6, dark, 0, true)
  }
}
