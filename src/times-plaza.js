// Human-scale street furniture for the granite apron along the sides:
// movable red cafe chairs and tables, granite planter-benches, bollards,
// and slim LED plaza lamps. No text, logos, figures, or landmark buildings.
export function plaza(flags, grade) {
  const { face } = flags
  const g = grade

  function corners(cx, cd, w, dep, rot) {
    const c = Math.cos(rot),
      s = Math.sin(rot)
    return [
      [-w / 2, -dep / 2],
      [w / 2, -dep / 2],
      [w / 2, dep / 2],
      [-w / 2, dep / 2],
    ].map(([x, z]) => [cx + x * c - z * s, cd + x * s + z * c])
  }

  function box(cx, y, cd, w, h, dep, color, kind = 0, rot = 0) {
    const b = corners(cx, cd, w, dep, rot)
    const t = b.map(([x, d]) => [x, y + h, d])
    const shade = [0.94, 1.03, 0.8, 0.9]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([[b[i][0], y, b[i][1]], [b[j][0], y, b[j][1]], t[j], t[i]], color, kind, shade[i])
    }
    face(t, color, kind, 1.08)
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
    cyl(cx, g + 0.015, cd, 0.23, 0.21, 0.025, 8, dark, 0, true, 0.2)
    box(cx, g + 0.04, cd, 0.06, 0.67, 0.06, dark)
    cyl(cx, g + 0.705, cd, 0.415, 0.43, 0.035, 8, metal, 0, true, 0.2)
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
    for (const lx of [-0.185, 0.185]) {
      const [fx, fd] = at(lx, 0.16)
      box(fx, g, fd, 0.032, 0.45, 0.032, frame, 0, rot)
      const [bx, bd] = at(lx, -0.175)
      box(bx, g, bd, 0.032, 0.86, 0.032, frame, 0, rot)
    }
    const [sx, sd] = at(0, 0.005)
    box(sx, g + 0.44, sd, 0.43, 0.038, 0.4, seat, 0, rot)
    const [kx, kd] = at(0, -0.175)
    box(kx, g + 0.58, kd, 0.43, 0.29, 0.034, back, 0, rot)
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
      box(px, g + 0.55, d0, 1.24, 0.055, 2.48, rim)
      face(
        [
          [px - 0.48, g + 0.61, d0 - 1.06],
          [px + 0.48, g + 0.61, d0 - 1.06],
          [px + 0.48, g + 0.61, d0 + 1.06],
          [px - 0.48, g + 0.61, d0 + 1.06],
        ],
        soil,
      )
      const greens = [0x426b3c, 0x537f48, 0x3a6136]
      for (const [i, off] of [-0.72, 0, 0.72].entries()) {
        cyl(px, g + 0.6, d0 + off, 0.36, 0.11, 0.34 + (i % 2) * 0.06, 6, greens[i], 0, true, i)
      }
      // Timber seat on the inner edge, carried by two dark steel brackets.
      const bx = side * 4.8
      box(bx, g + 0.455, d0, 0.37, 0.055, 2.12, wood)
      for (const off of [-0.76, 0.76]) box(side * 4.92, g, d0 + off, 0.055, 0.45, 0.07, iron)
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
      const armX = px - side * 0.4
      box(armX, g + 4.19, d0, 0.82, 0.075, 0.085, pole)
      const hx = px - side * 0.72
      box(hx, g + 4.16, d0, 0.54, 0.13, 0.24, head)
      face(
        [
          [hx - 0.2, g + 4.153, d0 - 0.085],
          [hx + 0.2, g + 4.153, d0 - 0.085],
          [hx + 0.2, g + 4.153, d0 + 0.085],
          [hx - 0.2, g + 4.153, d0 + 0.085],
        ],
        0xfff1c8,
        9,
      )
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
