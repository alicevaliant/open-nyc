import { Batch } from './tiles.js'

// Grand Army Plaza, Brooklyn. OpenFreeMap 14/4825/6162. The Soldiers' and
// Sailors' Memorial Arch (John H. Duncan, 1889-92) stands at the north
// entrance to Prospect Park, facing Bailey Fountain (Eugene Savage, 1932)
// across the oval plaza. Arch 80 x 80 x 50 ft (24.4 x 24.4 x 15.2 m),
// opening 50 x 35 ft (15.2 x 10.7 m), granite with a bronze quadriga.
// Fountain is Art Deco bronze and stone. Dimensions from NYC Parks
// monuments 1463, 1632 and highlights 11636; sculptural detail is an
// original interpretation, not a copy of the artwork.
const ax = 2868.78,
  az = 4559.1
// Local frame: u east, v north. World x = ax + u, z = az - v.
const X = (u, v) => ax + u,
  Z = (u, v) => az - v
// The arch is rotated ~11 degrees from the axis (width axis at -10.96 deg).
const archAngle = -10.96 * (Math.PI / 180),
  archCos = Math.cos(archAngle),
  archSin = Math.sin(archAngle)
const base = -0.9
const mix = (a, b, t) => a + (b - a) * t

const granite = 0xc9c0ad,
  graniteDark = 0xa89f8c,
  graniteLight = 0xd8d0bf,
  bronze = 0x507268,
  bronzeDark = 0x304d47,
  bronzeLight = 0x829989,
  iron = 0x2f3a38,
  lawn = 0x93b95f,
  path = 0xb7b0a3,
  pathLight = 0xc6bfb2,
  water = 0x3f7f9e,
  trunk = 0x594737

// Fountain center (world 2852.7, 4457.9) in local frame.
const fu = -16.3,
  fv = 100.6

// The replanted grounds: the oval plaza, the arch and the connecting walk.
export function armypClearing(x, z) {
  const u = x - ax,
    v = az - z
  // Oval plaza centered on the fountain: ~63 m east-west, ~111 m north-south.
  if (((u - fu) / 31.5) ** 2 + ((v - fv) / 55.5) ** 2 < 1) return true
  // Arch and its approach at the south end of the plaza.
  return Math.abs(u) < 16 && v > -6 && v < 46
}

export function armyp() {
  const m = new Batch()
  let seed = 1942
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const vertex = ([u, v, h], color, light = 1, kind = 0) =>
    m.vertex(X(u, v), h, Z(u, v), color, light, kind)
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map((p) => vertex(p, color, light, kind))
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  const frame =
    (u, v, h, theta = 0) =>
    (a, b, y) => [
      u + Math.cos(theta) * a - Math.sin(theta) * b,
      v + Math.sin(theta) * a + Math.cos(theta) * b,
      h + y,
    ]
  const local = frame(0, 0, 0)
  // Rotated frame for the arch (width axis at -10.96 deg from east).
  const archLocal = (a, b, y) => [archCos * a - archSin * b, archSin * a + archCos * b, y]
  const ring = (x, X, z, Z, h, p) => [p(x, z, h), p(x, Z, h), p(X, Z, h), p(X, z, h)]
  function box(x, X, z, Z, y, Y, color, p = local, kind = 0) {
    const hi = ring(x, X, z, Z, Y, p),
      lo = ring(x, X, z, Z, y, p)
    face(hi, color, 1.04, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], color, [0.95, 1, 0.74, 0.81][i], kind)
    }
  }
  const post = (x, z, r, y, Y, color, p = local, kind = 0) =>
    box(x - r, x + r, z - r, z + r, y, Y, color, p, kind)
  function mound(u, v, h, w, d, r, color, n = 6, kind = 0) {
    const at = (i) => [
      u + w * Math.cos((i * 2 * Math.PI) / n),
      v + d * Math.sin((i * 2 * Math.PI) / n),
      h,
    ]
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1)
      face([a, [u, v, h + r], b], color, 0.9 + 0.21 * rand(), kind)
      face([a, b, [u, v, h - r]], color, 0.68 + 0.14 * rand(), kind)
    }
  }
  function oval(u, v, a, b, h, color, kind = 0, n = 48) {
    const pts = []
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n
      pts.push([u + a * Math.cos(t), v + b * Math.sin(t), h])
    }
    face(pts, color, 1, kind)
  }

  // ---- Walkable ground: paved oval, grass ring, walkway, basin rim ----
  oval(fu, fv, 31.5, 55.5, base, path, -2, 56)
  oval(fu, fv, 26, 50, base + 0.06, lawn, 8, 56)
  // Radial paving joints from the fountain across the plaza.
  for (let i = 0; i < 24; i++) {
    const t = (i * 2 * Math.PI) / 24
    const a = [fu + 9.5 * Math.cos(t), fv + 9.5 * Math.sin(t)],
      b = [fu + 30 * Math.cos(t), fv + 54 * Math.sin(t)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / l,
      dz = (b[1] - a[1]) / l
    const n = Math.ceil(l / 2)
    let prev
    for (let j = 0; j <= n; j++) {
      const tt = (j / n) * l
      const [p, q] = [-0.12, 0.12].map((k) => [
        a[0] + tt * dx - k * dz,
        a[1] + tt * dz + k * dx,
        base + 0.03,
      ])
      if (prev) face([...prev, q, p], pathLight, 1, -2)
      prev = [p, q]
    }
  }
  // Walkway from the arch (south) straight to the fountain (north-west).
  {
    const line = [
      [0, -6],
      [-16.3, 100.6],
    ]
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [u, v] = line[i],
        l = Math.hypot(u - a, v - b),
        dx = (u - a) / l,
        dz = (v - b) / l
      const n = Math.ceil(l / 1.85)
      let prev
      for (let j = 0; j <= n; j++) {
        const t = mix(-0.35, l + 0.35, j / n)
        const [p, q] = [-3, 3].map((k) => [a + t * dx - k * dz, b + t * dz + k * dx, base + 0.02])
        if (prev) face([...prev, q, p], pathLight, 1, -2)
        prev = [p, q]
      }
    }
  }
  const walkEnd = m.indices.length

  // ---- Bailey Fountain (Art Deco, bronze and stone) ----
  // The pond (water 1092777252) is the fountain basin at y = 0. Build the
  // stone wall and bronze figures around and above it.
  function fountain() {
    const n = 40
    const basin = (r, h) => {
      const pts = []
      for (let i = 0; i < n; i++) {
        const t = (i * 2 * Math.PI) / n
        pts.push([fu + r * Math.cos(t), fv + r * Math.sin(t), h])
      }
      return pts
    }
    // Basin rim (stone ring) and outer wall down to the plaza.
    const outer = basin(9.5, 0.15),
      inner = basin(8.6, 0.15)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      face([outer[i], outer[j], inner[j], inner[i]], graniteLight, 1, 0)
      face(
        [
          [outer[i][0], outer[i][1], base - 0.1],
          [outer[j][0], outer[j][1], base - 0.1],
          outer[j],
          outer[i],
        ],
        granite,
        0.82,
      )
    }
    // Water surface (replaces the cut pond).
    face(basin(8.4, 0.0), water, 1, 3)
    // Central pedestal (stepped stone) rising from the water.
    for (const [r, h] of [
      [4.2, 0.5],
      [3.2, 1.0],
      [2.2, 1.5],
    ]) {
      const p = basin(r, 0.1),
        q = basin(r, 0.1 + h)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        face(
          [p[i], p[j], q[j], q[i]],
          i % 2 ? granite : graniteDark,
          0.9 + 0.1 * Math.cos((i * 2 * Math.PI) / n),
        )
      }
      face(q, graniteLight, 1.05)
    }
    // Abstracted bronze figures: a central column with radiating forms
    // (Wisdom, Felicity, Neptune, Triton and the cornucopia boy are
    // suggested, not copied).
    const col = (r, y0, y1, color) => {
      const p = basin(r, 0.1 + y0),
        q = basin(r, 0.1 + y1)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        face([p[i], p[j], q[j], q[i]], color, 0.9 + 0.1 * Math.cos((i * 2 * Math.PI) / n))
      }
      face(q, color, 1.05)
    }
    // Central column (Neptune's prow).
    col(1.1, 1.5, 3.2, bronzeDark)
    col(0.7, 3.2, 4.6, bronze)
    // Four radiating figures around the column.
    for (let k = 0; k < 4; k++) {
      const t = (k * 2 * Math.PI) / 4 + 0.4
      const cu = fu + 2.6 * Math.cos(t),
        cv = fv + 2.6 * Math.sin(t)
      col(0.45, 1.5, 2.6, bronzeLight)
      mound(cu, cv, 0.1 + 2.9, 0.3, 0.3, 0.35, bronze, 6)
      // arms reaching outward
      for (const side of [-1, 1]) {
        const au = cu + side * 0.5 * Math.cos(t + Math.PI / 2),
          av = cv + side * 0.5 * Math.sin(t + Math.PI / 2)
        box(au - 0.12, au + 0.12, av - 0.12, av + 0.12, 0.1 + 2.3, 0.1 + 2.7, bronzeLight)
      }
    }
    // Top finial.
    mound(fu, fv, 0.1 + 4.9, 0.4, 0.4, 0.5, bronzeLight, 6)
    // Water jets arcing from the basin.
    for (let k = 0; k < 8; k++) {
      const t = (k * 2 * Math.PI) / 8 + 0.2
      const ju = fu + 5.5 * Math.cos(t),
        jv = fv + 5.5 * Math.sin(t)
      // A thin vertical jet (abstracted as a narrow column of water).
      const jet = (r, y0, y1) => {
        const p = [],
          q = []
        for (let i = 0; i < 6; i++) {
          const a = (i * 2 * Math.PI) / 6
          p.push([ju + r * Math.cos(a), jv + r * Math.sin(a), y0])
          q.push([ju + r * Math.cos(a), jv + r * Math.sin(a), y1])
        }
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6
          face([p[i], p[j], q[j], q[i]], water, 1.1, 3)
        }
      }
      jet(0.12, 0.1, 1.6)
      // spray head
      mound(ju, jv, 1.7, 0.3, 0.3, 0.25, water, 6, 3)
    }
  }
  fountain()

  // ---- Soldiers' and Sailors' Memorial Arch ----
  // A Beaux-Arts triumphal arch: two fluted granite piers, a coffered
  // barrel vault, an inscribed attic and a bronze quadriga.
  function turn(u, v, n, profile, flute = 0) {
    let prev
    for (const [y, r, col, shift = 0] of profile) {
      const row = []
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n,
          cut = i % 2 ? flute : 0
        row.push(
          vertex(
            [u + (r - cut) * Math.cos(a), v + shift + (r - cut) * Math.sin(a), y],
            col,
            0.93 + 0.12 * Math.cos(a + 0.42) - cut * 1.9,
          ),
        )
      }
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], prev[j], row[j], row[i])
        }
      prev = row
    }
    const [y, , col, shift = 0] = profile.at(-1)
    const center = vertex([u, v + shift, y], col)
    for (let i = 0; i < n; i++) m.indices.push(center, prev[i], prev[(i + 1) % n])
  }
  function arch() {
    const W = 12.2,
      D = 7.6,
      H = 24.4,
      openW = 5.35,
      openH = 15.2
    // Rotate a local (u,v) point into the arch's rotated frame.
    const R = (u, v) => [archCos * u - archSin * v, archSin * u + archCos * v]
    const pier = (side) => {
      const u0 = side * openW,
        u1 = side * W
      // Main pier body (rotated).
      box(u0, u1, -D, D, base, base + H, granite, archLocal)
      // Fluted engaged columns at the four corners of each pier.
      for (const [cu, cv] of [
        [u0 + 0.7, -D + 0.7],
        [u0 + 0.7, D - 0.7],
        [u1 - 0.7, -D + 0.7],
        [u1 - 0.7, D - 0.7],
      ]) {
        const [ru, rv] = R(cu, cv)
        turn(
          ru,
          rv,
          12,
          [
            [base, 0.55, granite],
            [base + 0.6, 0.55, graniteDark],
            [base + H - 1.2, 0.5, graniteLight],
            [base + H, 0.55, granite],
          ],
          0.06,
        )
      }
      // Base plinth.
      box(u0 - 0.4, u1 + 0.4, -D - 0.4, D + 0.4, base - 0.3, base + 0.6, graniteDark, archLocal)
      // Capital band.
      box(u0, u1, -D, D, base + H - 1.2, base + H, graniteLight, archLocal)
    }
    pier(-1)
    pier(1)
    // Arch barrel (coffered underside of the opening).
    const n = 16
    for (let i = 0; i < n; i++) {
      const t0 = (i * Math.PI) / n,
        t1 = ((i + 1) * Math.PI) / n
      const y0 = base + openH * Math.sin(t0),
        y1 = base + openH * Math.sin(t1)
      const r0 = openW * Math.cos(t0),
        r1 = openW * Math.cos(t1)
      for (const side of [-1, 1]) {
        const a = R(side * r0, -D),
          b = R(side * r1, -D),
          c = R(side * r1, D),
          d = R(side * r0, D)
        face(
          [
            [a[0], a[1], y0],
            [b[0], b[1], y1],
            [c[0], c[1], y1],
            [d[0], d[1], y0],
          ],
          i % 2 ? graniteDark : granite,
          0.7,
        )
      }
    }
    // Voussoir band around the arch opening (north and south faces).
    for (const faceSign of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const t0 = (i * Math.PI) / n,
          t1 = ((i + 1) * Math.PI) / n
        const y0 = base + openH * Math.sin(t0),
          y1 = base + openH * Math.sin(t1)
        const r0 = openW * Math.cos(t0),
          r1 = openW * Math.cos(t1)
        for (const side of [-1, 1]) {
          const a = R(side * r0, faceSign * D),
            b = R(side * r1, faceSign * D),
            c = R(side * (r1 + 0.4), faceSign * D),
            d = R(side * (r0 + 0.4), faceSign * D)
          face(
            [
              [a[0], a[1], y0],
              [b[0], b[1], y1],
              [c[0], c[1], y1],
              [d[0], d[1], y0],
            ],
            i % 2 ? graniteLight : granite,
            0.9,
          )
        }
      }
    }
    // Attic above the opening.
    box(-W, W, -D, D, base + openH, base + H, granite, archLocal)
    box(-W - 0.3, W + 0.3, -D - 0.3, D + 0.3, base + H, base + H + 0.5, graniteLight, archLocal)
    box(-W, W, -D, D, base + H - 2.4, base + H - 1.6, graniteLight, archLocal)
    // ---- Quadriga (bronze, abstracted) ----
    const qy = base + H + 0.5
    box(-3.5, 3.5, -2.5, 2.5, qy, qy + 0.4, bronzeDark, archLocal)
    // Four horses, each a body with a neck and head.
    for (const hx of [-2.4, -0.8, 0.8, 2.4]) {
      box(hx - 0.35, hx + 0.35, -1.6, -0.4, qy + 0.4, qy + 2.2, bronze, archLocal)
      box(hx - 0.2, hx + 0.2, -0.5, -0.1, qy + 2.0, qy + 2.6, bronze, archLocal)
      const [hu, hv] = R(hx, -0.1)
      mound(hu, hv, qy + 2.8, 0.28, 0.28, 0.38, bronzeLight, 6)
      for (const lx of [hx - 0.25, hx + 0.25])
        for (const lz of [-1.5, -0.5])
          box(lx - 0.07, lx + 0.07, lz - 0.07, lz + 0.07, qy + 0.4, qy + 1.2, bronzeDark, archLocal)
    }
    // Chariot body.
    box(-1.6, 1.6, 0.4, 2.2, qy + 0.4, qy + 1.6, bronzeLight, archLocal)
    // Chariot wheel.
    for (const wx of [-1.2, 1.2]) {
      const w = (a) => {
        const [ru, rv] = R(wx + 0.5 * Math.cos(a), 1.3 + 0.5 * Math.sin(a))
        return [ru, rv, qy + 0.9]
      }
      const [cu, cv] = R(wx, 1.3)
      for (let i = 0; i < 8; i++) {
        const a = (i * 2 * Math.PI) / 8,
          b = ((i + 1) * 2 * Math.PI) / 8
        face([w(a), w(b), [cu, cv, qy + 0.9]], bronzeDark, 0.8)
      }
    }
    // Columbia figure (abstracted standing form).
    {
      const [cu, cv] = R(0, 0.6)
      col2(cu, cv, qy + 1.6, qy + 3.4, bronze)
      mound(cu, cv, qy + 3.7, 0.35, 0.35, 0.4, bronzeLight, 6)
    }
    // Trumpeter figures at the front corners.
    for (const tx of [-2.6, 2.6]) {
      const [cu, cv] = R(tx, -1.8)
      col2(cu, cv, qy + 0.4, qy + 1.8, bronzeDark)
      mound(cu, cv, qy + 2.1, 0.25, 0.25, 0.3, bronze, 6)
    }
  }
  function col2(u, v, y0, y1, color) {
    const n = 8
    const p = [],
      q = []
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n
      p.push([u + 0.3 * Math.cos(t), v + 0.3 * Math.sin(t), y0])
      q.push([u + 0.3 * Math.cos(t), v + 0.3 * Math.sin(t), y1])
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      face([p[i], p[j], q[j], q[i]], color, 0.9 + 0.1 * Math.cos((i * 2 * Math.PI) / n))
    }
    face(q, color, 1.05)
  }
  arch()

  // ---- Lamps (glowing, kind 9) ----
  function lamp(u, v, h = base) {
    post(u, v, 0.19, h - 0.1, h + 0.43, iron)
    post(u, v, 0.075, h + 0.43, h + 3.38, iron)
    post(u, v, 0.17, h + 3.14, h + 3.27, iron)
    mound(u, v, h + 3.58, 0.275, 0.275, 0.46, 0xffe5a2, 6, 9)
    post(u, v, 0.24, h + 3.81, h + 3.91, iron)
    post(u, v, 0.05, h + 3.91, h + 4.12, iron)
  }
  for (let i = 0; i < 12; i++) {
    const t = (i * 2 * Math.PI) / 12
    lamp(fu + 27 * Math.cos(t), fv + 48 * Math.sin(t))
  }
  for (const side of [-1, 1]) {
    lamp(side * 14, -2)
    lamp(side * 14, 2)
  }

  // ---- Benches ----
  function bench(u, v, angle) {
    const p = frame(u, v, base, angle)
    for (const a of [-0.8, 0.8]) box(a - 0.06, a + 0.06, -0.22, 0.21, -0.18, 0.5, iron, p)
    for (const b of [-0.2, 0, 0.2]) box(-1.2, 1.2, b - 0.087, b + 0.087, 0.49, 0.56, 0x486550, p)
    for (const a of [-0.81, 0.81]) post(a, 0.235, 0.045, 0.5, 1.05, iron, p)
    for (const y of [0.69, 0.88]) box(-1.2, 1.2, 0.23, 0.31, y, y + 0.16, 0x526f56, p)
  }
  for (let i = 0; i < 8; i++) {
    const t = (i * 2 * Math.PI) / 8 + 0.3
    bench(fu + 21 * Math.cos(t), fv + 42 * Math.sin(t), t + Math.PI / 2)
  }

  // ---- Gardens: hedges, flower beds and trees ----
  function bed(u, v, r, color) {
    const h = base + 0.06
    mound(u, v, h + 0.26, r, r * 0.78, 0.64, rand() < 0.5 ? 0x588046 : 0x3c673c)
    for (let i = 0; i < 4; i++)
      mound(
        u + (rand() - 0.5) * r,
        v + (rand() - 0.5) * r,
        h + 0.78 + 0.23 * rand(),
        0.26,
        0.26,
        0.2,
        color,
        4,
      )
  }
  for (let i = 0; i < 16; i++) {
    const t = (i * 2 * Math.PI) / 16 + 0.15
    bed(fu + 27 * Math.cos(t), fv + 48 * Math.sin(t), 1.5, [0xf4ccda, 0xf0c656, 0xb296c8][i % 3])
  }
  // Low boxwood hedges ringing the inner paved circle.
  for (let i = 0; i < 24; i++) {
    const t = (i * 2 * Math.PI) / 24
    const hu = fu + 16.5 * Math.cos(t),
      hv = fv + 16.5 * Math.sin(t)
    box(hu - 0.5, hu + 0.5, hv - 0.5, hv + 0.5, base + 0.06, base + 0.7, 0x4c7846)
  }

  const trees = []
  function tree(u, v, r) {
    const h = base + 0.06
    post(u, v, r * 0.057, h - 0.25, h + 1.85 * r, trunk)
    trees.push([u, v, h, r])
  }
  // Dense ring of trees around the oval.
  for (let i = 0; i < 48; i++) {
    const t = (i * 2 * Math.PI) / 48 + 0.08
    const u = fu + 30 * Math.cos(t),
      v = fv + 50 * Math.sin(t)
    tree(u, v, 3.0 + rand() * 1.8)
  }
  // Inner ring of smaller trees.
  for (let i = 0; i < 24; i++) {
    const t = (i * 2 * Math.PI) / 24 + 0.25
    const u = fu + 20 * Math.cos(t),
      v = fv + 38 * Math.sin(t)
    tree(u, v, 2.4 + rand() * 1.2)
  }
  // Trees flanking the arch approach.
  for (const side of [-1, 1]) {
    tree(side * 17, -8, 3.6)
    tree(side * 17, 8, 3.6)
    tree(side * 20, 0, 3.8)
    tree(side * 15, -16, 3.4)
    tree(side * 15, 16, 3.4)
  }
  // Scattered trees in the grass ring.
  for (let i = 0; i < 20; i++) {
    const t = (i * 2 * Math.PI) / 20 + 0.4
    const u = fu + 24 * Math.cos(t),
      v = fv + 44 * Math.sin(t)
    tree(u, v, 2.6 + rand() * 1.4)
  }
  // A second scattered ring.
  for (let i = 0; i < 16; i++) {
    const t = (i * 2 * Math.PI) / 16 + 0.6
    const u = fu + 27 * Math.cos(t),
      v = fv + 47 * Math.sin(t)
    tree(u, v, 2.8 + rand() * 1.5)
  }

  for (const [u, v, h, r] of trees) {
    const color = [0x4c7846, 0x659246, 0x779940, 0x487045][Math.floor(rand() * 4)]
    // Layered canopy: a central crown and two side lobes, each a fuller cone.
    for (const [cu, cv, cr, cy] of [
      [u, v, r, h + 2 * r],
      [u + 0.59 * r, v + 0.43 * r, r * 0.68, h + 1.82 * r],
      [u - 0.59 * r, v - 0.43 * r, r * 0.68, h + 1.82 * r],
    ]) {
      const n = 8
      const at = (i) => [
        cu + cr * Math.cos((i * 2 * Math.PI) / n),
        cv + cr * Math.sin((i * 2 * Math.PI) / n),
        cy,
      ]
      for (let i = 0; i < n; i++) {
        const a = at(i),
          b = at(i + 1)
        face([a, [cu, cv, cy + 1.25 * cr], b], color, 0.9 + 0.21 * rand(), 8)
        face([a, b, [cu, cv, cy - 0.5 * cr]], color, 0.68 + 0.14 * rand(), 8)
      }
    }
  }
  const packed = m.pack()
  // Only the ground, grass and basin rim are walkable; the fountain
  // pedestal, arch, quadriga and tree canopies are structures.
  packed.walkIndex = packed.index.subarray(0, walkEnd)
  return packed
}
