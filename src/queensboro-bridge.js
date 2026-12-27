// Ed Koch Queensboro Bridge: double cantilever steel truss on four river piers.
// Stations and geometry follow bundled OpenFreeMap tiles 14-4825-6157.gz and
// 14-4826-6157.gz (carriageways 1989246312 / 1989246272 / 329472902 and bridge
// deck polygon 5009060082). Local metres, y up, x east, z south.
const X0 = 3678.7,
  Z0 = -5059.35
// Unit vector along the bridge and its left normal, fitted to both main-span
// carriageways so the deck overlays the mapped road centreline.
const UX = 0.8672874844543376,
  UZ = 0.4978076127470001,
  NX = -UZ,
  NZ = UX

// Documented main-bridge spans (west to east, m): 143.1 anchor, 360.3 West
// Channel cantilever, 192.0 Roosevelt Island anchor, 299.9 East Channel
// cantilever, 139.9 anchor. Piers P1-P4 sit on the mapped pier widenings.
const A1 = -25.1,
  P1 = 118,
  P2 = 478.3,
  P3 = 670.3,
  P4 = 970.2,
  A2 = 1110.1
const WEST_END = -151.5,
  EAST_END = 1904
const DECK_Y = 41.2, // 135 ft historical clearance above the river
  WEST_Y = 14.35,
  GRADE = -0.84, // tile streets are at -0.9 m
  LOWER_Y = 33.6,
  BOTTOM_Y = 30,
  DECK_HALF = 15.5,
  LOWER_HALF = 12.1,
  TRUSS_T = 13.6,
  RAIL_T = 15.35,
  LEG_T = 17.05,
  BALCONY_Y = 101.5,
  FLAG_Y = 123.7

const STEEL = 0x71838c,
  STEEL_LIGHT = 0x96a8b0,
  STEEL_DARK = 0x46555e,
  STONE = 0xc2b192,
  STONE_LIGHT = 0xd8c9aa,
  ROAD = 0x4d5158,
  LOWER_ROAD = 0x464b52,
  WALK = 0xaca699,
  RAIL = 0x5f7078,
  GOLD = 0xe6c36a,
  LAMP = 0xffe2a2

export function queensboroBridge(B) {
  const P = (s, t, y, color, light = 1, kind = 0) =>
    B.vertex(X0 + UX * s + NX * t, y, Z0 + UZ * s + NZ * t, color, light, kind)

  // Local-axis quad: four [s, t, y] points.
  function quad(a, b, c, d, color, light = 1, kind = 0) {
    B.quad(
      P(...a, color, light, kind),
      P(...b, color, light, kind),
      P(...c, color, light, kind),
      P(...d, color, light, kind),
    )
  }

  // Single triangle, used for cap fans without repeating a vertex.
  function tri(a, b, c, color, light = 1, kind = 0) {
    B.indices.push(P(...a, color, light, kind), P(...b, color, light, kind), P(...c, color, light, kind))
  }

  // A steel member between two [s,t,y] points, as two crossed plates. Cheap
  // enough for dense lattice, readable in silhouette from either side.
  function member(a, b, w, color, light = 1) {
    const ds = b[0] - a[0],
      dt = b[1] - a[1],
      dy = b[2] - a[2]
    // Perpendicular in plan, then cross with the member axis. A projection
    // onto (s,y) alone loses every horizontal portal across the road.
    const h = Math.hypot(ds, dt)
    const len = Math.hypot(h, dy)
    const u = h ? ds / h : 1,
      v = h ? dt / h : 0
    function plate(x, z, y, shade) {
      const edge = ([s, t, height], k) => [s + k * x, t + k * z, height + k * y]
      quad(edge(a, w / 2), edge(b, w / 2), edge(b, -w / 2), edge(a, -w / 2), color, shade)
    }
    plate((-u * dy) / len, (-v * dy) / len, h / len, light)
    plate(-v, u, 0, light * 0.86)
  }

  // One shared section for pavement, soffit, railing and supports. The
  // cross-axis (ns,nt) turns with each ramp, including near-90° bends.
  function section(s, t, y, half, ns = 0, nt = 1) {
    const point = (offset, dy = 0) => [s + ns * offset, t + nt * offset, y + dy]
    const edge = (side, dy = 0, inset = 0) => point(side * (half - inset), dy)
    // A branch inherits half of the parent's last cross section so the
    // two turns share an edge without a gap or two overlapping surfaces.
    const branch = (side) => section(...point((side * half) / 2), half / 2, ns, nt)
    return { s, y, half, point, edge, branch }
  }

  function slab(a, b, depth, top, side) {
    quad(a.edge(-1), b.edge(-1), b.edge(1), a.edge(1), top)
    quad(a.edge(-1, -depth), b.edge(-1, -depth), b.edge(1, -depth), a.edge(1, -depth), side, 0.52)
    for (const c of [-1, 1])
      quad(a.edge(c), b.edge(c), b.edge(c, -depth), a.edge(c, -depth), side, c > 0 ? 0.94 : 0.72)
  }

  // The city has flat streets. Share the climb to river clearance between
  // the curved ramps and the west anchor span, not just the final turn.
  const westDrop = (s) => (DECK_Y - WEST_Y) * Math.max(0, (P1 - s) / (P1 - WEST_END))

  // Faceted octagonal masonry pier with tapered batter and a waterline shelf.
  function pier(s, along, across, bottom, top, footScale = 1.16) {
    const c = Math.min(along, across) * 0.34
    const ring = (a, b, y, k) => {
      const A = a * k,
        C = b * k,
        q = c * k
      return [
        [s + A, C - q, y],
        [s + A - q, C, y],
        [s - A + q, C, y],
        [s - A, C - q, y],
        [s - A, -C + q, y],
        [s - A + q, -C, y],
        [s + A - q, -C, y],
        [s + A, -C + q, y],
      ]
    }
    const low = ring(along, across, bottom, footScale),
      high = ring(along, across, top, 1)
    const lights = [0.78, 0.94, 0.72, 0.86, 0.69, 0.9, 0.76, 1]
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      quad(low[i], low[j], high[j], high[i], STONE, lights[i])
    }
    // Cap top as a triangle fan (no repeated-vertex degenerate quad).
    for (let i = 1; i < 7; i++) tri(high[0], high[i], high[i + 1], STONE_LIGHT, 1)
    // Low waterline shelf at the base.
    const shelf = ring(along, across, bottom, footScale * 1.14)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      quad(shelf[i], shelf[j], low[j], low[i], STONE, 0.65)
    }
  }

  // Four-column steel tower; the legs start on the masonry pier and are tied
  // by horizontal lacing and X-braces, so they stay open above the roadway.
  function tower(s) {
    const base = LOWER_Y - 1.25
    pier(s, 5.8, 19.6, -2, base - 2.35, 1.22)
    pier(s, 6.7, 20.5, base - 3.15, base, 1)

    for (const st of [-1, 1]) {
      for (const ss of [-1, 1]) {
        const s0 = s + ss * 2.55,
          t0 = st * LEG_T
        const w0 = 1.02,
          w1 = 0.76
        const p0 = [
          [s0 - w0, t0 - w0, base],
          [s0 + w0, t0 - w0, base],
          [s0 + w0, t0 + w0, base],
          [s0 - w0, t0 + w0, base],
        ]
        const p1 = [
          [s0 - w1, t0 - w1, BALCONY_Y],
          [s0 + w1, t0 - w1, BALCONY_Y],
          [s0 + w1, t0 + w1, BALCONY_Y],
          [s0 - w1, t0 + w1, BALCONY_Y],
        ]
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4
          quad(p0[i], p0[j], p1[j], p1[i], i % 2 ? STEEL : STEEL_LIGHT, [0.72, 0.88, 0.95, 1][i])
        }
      }
    }

    // Side lacing and X-bracing between the paired legs.
    const braces = [50, 62.5, 75, 87.5]
    for (const st of [-1, 1]) {
      const t0 = st * LEG_T,
        a0 = s - 2.55,
        a1 = s + 2.55
      for (let i = 0; i < braces.length; i++) {
        const y = braces[i]
        member([a0, t0, y], [a1, t0, y], 0.8, i % 2 ? STEEL_LIGHT : STEEL)
        if (i < braces.length - 1) {
          const y2 = braces[i + 1]
          member([a0, t0, y], [a1, t0, y2], 0.46, STEEL_DARK, 0.92)
          member([a1, t0, y], [a0, t0, y2], 0.46, STEEL_DARK, 0.92)
        }
      }
    }

    // Portal cross-bracing over the two roadways.
    for (const y of [56, 74, 94]) {
      for (const x of [s - 2.55, s + 2.55])
        member([x, -LEG_T, y], [x, LEG_T, y], 0.95, y === 94 ? STEEL_LIGHT : STEEL, 0.95)
    }
    for (const y of [56, 74]) {
      const y2 = y === 56 ? 74 : 94
      member([s - 1.5, -LEG_T, y], [s + 1.5, LEG_T, y2], 0.4, STEEL_DARK, 0.88)
      member([s - 1.5, LEG_T, y], [s + 1.5, -LEG_T, y2], 0.4, STEEL_DARK, 0.88)
    }

    // Balcony deck, parapet, flagpole and a small red beacon.
    slab(
      section(s - 4.2, 0, BALCONY_Y, 21.2),
      section(s + 4.2, 0, BALCONY_Y, 21.2),
      0.9,
      STEEL_LIGHT,
      STEEL,
    )
    const gy = BALCONY_Y + 1.1
    for (const y of [BALCONY_Y + 1.1, BALCONY_Y + 0.55]) {
      member([s - 4.2, -21.2, y], [s + 4.2, -21.2, y], 0.3, STEEL, 0.9)
      member([s - 4.2, 21.2, y], [s + 4.2, 21.2, y], 0.3, STEEL, 0.9)
      member([s - 4.2, -21.2, y], [s - 4.2, 21.2, y], 0.3, STEEL, 0.88)
      member([s + 4.2, -21.2, y], [s + 4.2, 21.2, y], 0.3, STEEL, 0.88)
    }
    for (const side of [-1, 1])
      for (const along of [-1, 1])
        member(
          [s + along * 4.2, side * 21.2, BALCONY_Y],
          [s + along * 4.2, side * 21.2, gy],
          0.25,
          STEEL,
          0.9,
        )
    member([s, 0, BALCONY_Y], [s, 0, FLAG_Y], 0.45, STEEL_LIGHT, 0.96)
    quad(
      [s, 0, FLAG_Y - 2.2],
      [s + 1.45, 0, FLAG_Y - 2.65],
      [s + 1.45, 0, FLAG_Y - 4.0],
      [s, 0, FLAG_Y - 3.55],
      0xb64b38,
    )
    quad(
      [s - 0.28, -0.28, FLAG_Y],
      [s + 0.28, -0.28, FLAG_Y],
      [s + 0.28, 0.28, FLAG_Y],
      [s - 0.28, 0.28, FLAG_Y],
      0xff6a45,
      1,
      9,
    )
  }

  // Upper chord profile: cantilever arms rise from low midspan hinges toward
  // the four tower peaks, matching the reference elevation silhouette.
  const TOP_NODES = [
    [A1, 52],
    [P1, 88],
    [P2, 84],
    [P3, 86],
    [P4, 88],
    [A2, 52],
  ]
  const SAGS = [7, 27, 12, 25, 7]
  function topY(s) {
    for (let i = 0; i < TOP_NODES.length - 1; i++) {
      const [a, ya] = TOP_NODES[i],
        [b, yb] = TOP_NODES[i + 1]
      if (s <= b + 1e-6) {
        const u = Math.max(0, (s - a) / (b - a))
        return ya + (yb - ya) * u - 4 * SAGS[i] * u * (1 - u)
      }
    }
    return TOP_NODES[TOP_NODES.length - 1][1]
  }

  function truss() {
    const panels = [6, 16, 9, 14, 6]
    const nodes = [A1]
    for (let i = 0; i < TOP_NODES.length - 1; i++) {
      const a = TOP_NODES[i][0],
        b = TOP_NODES[i + 1][0],
        n = panels[i]
      for (let k = 1; k <= n; k++) nodes.push(a + ((b - a) * k) / n)
    }
    for (const side of [-1, 1]) {
      const t = side * TRUSS_T
      for (let i = 0; i < nodes.length; i++) {
        const s = nodes[i],
          yt = topY(s)
        const bottom = BOTTOM_Y - westDrop(s)
        member([s, t, bottom], [s, t, yt], 0.68, STEEL_DARK, 0.95)
        if (i < nodes.length - 1) {
          const s2 = nodes[i + 1],
            yt2 = topY(s2)
          const bottom2 = BOTTOM_Y - westDrop(s2)
          member([s, t, yt], [s2, t, yt2], 1.0, side < 0 ? STEEL : STEEL_LIGHT)
          member([s, t, bottom], [s2, t, bottom2], 0.95, STEEL, 0.86)
          member([s, t, bottom], [s2, t, yt2], 0.44, STEEL_DARK, 0.9)
          member([s2, t, bottom2], [s, t, yt], 0.44, STEEL_DARK, 0.9)
        }
      }
    }
    // Lateral bracing between the two truss planes at regular intervals.
    for (let i = 0; i < nodes.length; i += 5) {
      const s = nodes[i],
        y = topY(s)
      member([s, -TRUSS_T, y], [s, TRUSS_T, y], 0.62, STEEL_LIGHT, 0.9)
    }
  }

  // Bents outside the lower traffic lanes carry the upper deck. Only
  // cross-brace below traffic; never draw an X through the lower road.
  function bent(a, upperY) {
    const half = a.half * 0.85
    for (const c of [-1, 1]) {
      member(a.point(c * half, -1.2), a.point(c * half, -1 - a.y), 0.78, STEEL_DARK)
      member(a.point(c * half, -2), a.point(-c * half, -1 - a.y), 0.35, STEEL_DARK)
      if (upperY) member(a.edge(c, -1.5, -0.5), a.edge(c, upperY - a.y - 1.45, -0.5), 0.9, STEEL)
    }
    member(a.edge(-1, -1.5, -0.5), a.edge(1, -1.5, -0.5), 0.85, STEEL)
    if (upperY) {
      const h = upperY - a.y - 1.45
      member(a.edge(-1, h, -0.5), a.edge(1, h, -0.5), 0.85, STEEL)
    }
  }

  // Where two ramps run almost on top of each other, carry the high one
  // from its outside shoulder rather than putting a bent in the lower lane.
  function cantilever(a, side) {
    const foot = a.edge(side, -1 - a.y, 0.8)
    const post = a.edge(side, -1.45, 0.8)
    member(foot, post, 1.4, STEEL_DARK)
    member(post, a.edge(-side, -1.45), 0.95, STEEL)
    member(a.edge(side, -3.2, 0.8), a.point(0, -1.45), 0.6, STEEL_DARK)
  }

  function lamp(a, c) {
    const at = (y, inset = 0.15) => a.edge(c, y, inset)
    member(at(0), at(5.7), 0.16, STEEL_DARK, 0.95)
    quad(at(5.62), at(5.86, 1.5), at(5.64, 1.5), at(5.4), STEEL, 0.9)
    quad(at(5.65, 1.35), at(5.65, 1.73), at(5.38, 1.73), at(5.38, 1.35), LAMP, 1.5, 9)
  }

  function railing(a, b, c, walk) {
    const edge = (p, h, inset = DECK_HALF - RAIL_T) => p.edge(c, h, inset)
    const light = c > 0 ? 1 : 0.85
    quad(edge(a, 0.1, 0), edge(b, 0.1, 0), edge(b, 0.1, walk), edge(a, 0.1, walk), WALK, light)
    quad(edge(a, 0.1, walk), edge(b, 0.1, walk), edge(b, 0, walk), edge(a, 0, walk), WALK, 0.7)
    for (const [h, low] of [
      [1.25, 1.04],
      [0.72, 0.58],
    ])
      quad(edge(a, h), edge(b, h), edge(b, low), edge(a, low), RAIL, light)
    member(edge(a, 0), edge(a, 1.32), 0.2, RAIL, light)
  }

  function mainDeck() {
    const upper = (s) => {
      // Flare out to the full mapped width between the two Manhattan arms.
      const u = Math.max(0, (A1 - s) / (A1 - WEST_END))
      return section(s, 1.15 * u, DECK_Y - westDrop(s), DECK_HALF + 2.25 * u)
    }
    const lower = (s) => section(s, 0, LOWER_Y - westDrop(s), LOWER_HALF)
    // The lower lanes meet the street grid under the two upper arms. A
    // battered stone abutment follows the rise instead of a flat 5 m roof.
    const foot = section(-265, 0, GRADE, 9),
      west = lower(WEST_END)
    slab(foot, west, 1.1, LOWER_ROAD, STEEL_DARK)
    for (const c of [-1, 1]) {
      quad(
        foot.edge(c),
        west.edge(c),
        west.edge(c, -1 - west.y, -0.5),
        foot.edge(c, -1 - foot.y, -0.5),
        STONE,
        c > 0 ? 1 : 0.82,
      )
      railing(foot, west, c, 0.5)
    }
    quad(
      west.edge(-1),
      west.edge(1),
      west.edge(1, -1 - west.y, -0.5),
      west.edge(-1, -1 - west.y, -0.5),
      STONE,
      0.72,
    )
    // Guard the open nose between the two upper-level turns.
    const nose = (t, h) => [WEST_END, t, WEST_Y + h]
    quad(nose(-7.7, -1.65), nose(11, -1.65), nose(11, 1.15), nose(-7.7, 1.15), STEEL)
    for (let i = 0; i < 12; i++) {
      const t = -7 + i * 1.45
      const sign = (x, h) => [WEST_END + 0.04, x, WEST_Y + h]
      quad(sign(t, 0.1), sign(t + 0.55, 0.1), sign(t + 1.05, 1), sign(t + 0.5, 1), GOLD)
    }
    for (const s of [WEST_END, -90, A1, A2]) bent(lower(s), upper(s).y)
    const stations = [WEST_END, A1, P1, A2]
    for (let j = 1; j < stations.length; j++) {
      const start = stations[j - 1],
        end = stations[j]
      const a = upper(start),
        b = upper(end)
      slab(a, b, 1.65, ROAD, STEEL_DARK)
      slab(lower(start), lower(end), 1.25, LOWER_ROAD, STEEL_DARK)
      for (const t of [-0.34, 0.34]) {
        const lead = start === WEST_END ? Math.sign(t) * 9.35 : t
        quad(
          a.point(lead - 0.08, 0.02),
          b.point(t - 0.08, 0.02),
          b.point(t + 0.08, 0.02),
          a.point(lead + 0.08, 0.02),
          GOLD,
          0.95,
        )
      }
      const n = Math.ceil((end - start) / 18)
      for (let i = 0; i < n; i++) {
        const x = upper(start + ((end - start) * i) / n)
        const y = upper(start + ((end - start) * (i + 1)) / n)
        const left = lower(x.s),
          right = lower(y.s)
        for (const c of [-1, 1]) {
          railing(x, y, c, 2.35)
          quad(left.edge(c), right.edge(c), right.edge(c, 1), left.edge(c, 1), RAIL, 0.8)
          if (i % 5 === 1) lamp(x, c)
        }
      }
    }
  }

  // Sweep a road along its mapped centreline. Subdivide long runs for
  // lamps and bents; interpolate altitude by distance, not index.
  function approach(path, startY, endY, half, { endHalf = half, color = ROAD, under, join } = {}) {
    const points = []
    let length = 0
    for (let i = 1; i < path.length; i++) {
      const [s, t] = path[i - 1],
        ds = path[i][0] - s,
        dt = path[i][1] - t
      const d = Math.hypot(ds, dt)
      const n = Math.ceil(d / 28)
      for (let j = 0; j < n; j++) points.push([s + (ds * j) / n, t + (dt * j) / n, length + (d * j) / n])
      length += d
    }
    points.push([...path.at(-1), length])
    let lastBent = 0,
      lastLamp = -30
    const sections = points.map(([s, t, d], i) => {
      const a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)]
      const ds = b[0] - a[0],
        dt = b[1] - a[1]
      const len = Math.hypot(ds, dt),
        f = d / length
      return section(
        s,
        t,
        startY + (endY - startY) * f,
        half + (endHalf - half) * f,
        -dt / len,
        ds / len,
      )
    })
    if (join) sections[0] = join
    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i],
        b = sections[i + 1]
      const [s, t, d] = points[i]
      slab(a, b, 1.1, color, STEEL_DARK)
      for (const c of [-1, 1]) {
        // Solid crash parapet on the approach viaducts.
        quad(a.edge(c), b.edge(c), b.edge(c, 1.15), a.edge(c, 1.15), RAIL, c > 0 ? 1 : 0.82)
        if (d - lastLamp >= 62 && !under) lamp(a, c)
      }
      if (d - lastLamp >= 62) lastLamp = d
      // Within the lower roadway footprint use the lower bent's extended
      // portal, never a free-standing column in the traffic lanes.
      const overLower = !under && s > A2 && s < EAST_END && Math.abs(t) < 18
      if (!overLower && d - lastBent >= 50 && a.y > 2) {
        if (s > -256 && s < WEST_END) cantilever(a, Math.sign(t))
        else if (s > 1530 && s < 1725 && t > 85 && a.y > 8) cantilever(a, -1)
        else bent(a, under?.(s))
        lastBent = d
      }
    }
    return sections.at(-1)
  }

  function manhattanApproach() {
    // 329472932 and 5446167162 + 5446167172. The two widths and the
    // outer edges at the join come from polygons 10164958572 / 10164958632.
    approach(
      [
        [-288.2, 63.4],
        [-289.8, 35.1],
        [-288.9, 30.4],
        [-285.6, 23.3],
        [-281.2, 19.2],
        [-275.7, 16.1],
        [-269.7, 14.7],
        [-254.9, 14.1],
        [-199.7, 14.95],
        [WEST_END, 14.95],
      ],
      GRADE,
      WEST_Y,
      6.7,
      { endHalf: 3.95 },
    )
    approach(
      [
        [-270.9, -153.7],
        [-269.8, -79.1],
        [-267.7, -63.7],
        [-264.7, -53.9],
        [-260.3, -44.4],
        [-250.7, -32.2],
        [-237.7, -21.4],
        [-225.9, -16.2],
        [-208.1, -13.4],
        [-186, -12.15],
        [WEST_END, -12.15],
      ],
      GRADE,
      WEST_Y,
      5.2,
      { endHalf: 4.45 },
    )
  }

  function queensApproach() {
    // The lower roadway and paths continue straight to Queens Plaza. The
    // upper lanes taper and split south above it, not into the lower lanes.
    const fork = 1434.4
    const high = (s) => {
      if (s < fork) return DECK_Y - ((DECK_Y - 27) * (s - A2)) / (fork - A2)
      if (s < 1710) return 27 - (6.5 * (s - fork)) / (1700.1 - fork)
    }
    approach(
      [
        [A2, 0],
        [EAST_END, 0],
      ],
      LOWER_Y,
      GRADE,
      LOWER_HALF,
      {
        endHalf: 13.8,
        color: LOWER_ROAD,
        under: high,
      },
    )
    approach(
      [
        [A2, 0],
        [fork, 0],
      ],
      DECK_Y,
      high(fork),
      DECK_HALF,
      { endHalf: 8 },
    )

    // 1989246332 / 3870403132: outer curve. 5479368432 / 464202942:
    // higher crossing, returning west along 5479368322 to the local feeders.
    const outer = approach(
      [
        [fork, 4],
        [1448.4, 4],
        [1555.2, 18.3],
        [1695.1, 18.3],
        [1702, 19.6],
        [1705.6, 21.2],
        [1712.1, 26.3],
        [1716, 30.3],
        [1720.3, 41.4],
        [1720.2, 53],
        [1713.2, 119.1],
      ],
      27,
      11,
      4,
    )
    // Closely spaced 464202932 and 5479368432 share one wider slab.
    const flare = approach(
      [
        [fork, -4],
        [1453.3, -4],
        [1538.7, -0.8],
      ],
      27,
      high(1538.7),
      4,
      { endHalf: 7.2 },
    )
    const inbound = approach(
      [
        [1538.7, -0.8],
        [1700.1, -0.8],
      ],
      high(1538.7),
      high(1700.1),
      7.2,
      { join: flare },
    )
    const inner = approach(
      [
        [1700.1, -0.8],
        [1714, 1.5],
        [1721.9, 5.4],
        [1728.3, 8.1],
        [1732.6, 18.2],
        [1733, 33.6],
      ],
      high(1700.1),
      19,
      7.2,
      { join: inbound },
    )
    const local = approach(
      [
        [1733, 33.6],
        [1727, 56],
        [1718, 147.7],
        [1716.9, 153.3],
        [1714.7, 161.5],
        [1709.8, 168.5],
        [1696.2, 175.8],
        [1686.3, 176.8],
        [1553.3, 168.6],
        [1538, 167.5],
        [1521.6, 161.7],
        [1506.8, 150.4],
        [1499.4, 141.1],
        [1491.1, 125],
        [1489, 115.7],
        [1491.6, 86.6],
      ],
      19,
      6,
      4,
      { join: inner.branch(1) },
    )
    approach(
      [
        [1491.6, 86.6],
        [1491, 54.6],
        [1490.5, 19.4],
      ],
      6,
      GRADE,
      3.6,
      { join: local.branch(-1) },
    )
    approach(
      [
        [1491.6, 86.6],
        [1502.9, 19.1],
      ],
      6,
      GRADE,
      3.6,
      { join: local.branch(1) },
    )
    approach(
      [
        [1713.2, 119.1],
        [1709.2, 126.6],
        [1706.9, 157.2],
        [1702, 166.8],
        [1693.9, 170.9],
        [1684.5, 172.6],
        [1666.6, 171.4],
        [1565.4, 165.3],
      ],
      11,
      GRADE,
      3.4,
      { join: outer.branch(1) },
    )

    // Paired south-east curves (57005710 and 2201409282), truncated at
    // the edge of the bundled tile. Bring both down to city grade there.
    approach(
      [
        [1713.2, 119.1],
        [1714.4, 133],
        [1716.5, 140.2],
        [1724.2, 151.9],
        [1730, 157.4],
        [1741.5, 162.9],
        [1747, 164.4],
        [1833.1, 172.4],
        [1865, 177.1],
        [1886.2, 183.1],
        [1925.8, 199.5],
        [1951.3, 214.7],
        [2076.9, 302.7],
        [2101.7, 324],
        [2142, 362.5],
      ],
      11,
      GRADE,
      3.6,
      { join: outer.branch(-1) },
    )
    approach(
      [
        [1733, 33.6],
        [1737, 56],
        [1728.6, 128.5],
        [1728.5, 137.5],
        [1730.9, 144.4],
        [1736.3, 150.2],
        [1746.1, 155.5],
        [1843.2, 165.5],
        [1865.3, 169.5],
        [1895.8, 178.1],
        [1925.5, 189.8],
        [1956.1, 206.7],
        [2162.4, 350.7],
      ],
      19,
      GRADE,
      3.6,
      { join: inner.branch(-1) },
    )
  }

  mainDeck()
  truss()
  for (const s of [P1, P2, P3, P4]) tower(s)
  for (const s of [A1, A2]) pier(s, 5.6, 19.2, -2, LOWER_Y - westDrop(s) - 1.25, 1.2)
  queensApproach()
  manhattanApproach()
  return B
}
