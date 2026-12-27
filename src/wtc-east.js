import earcut from 'earcut'
import { Batch } from './tiles.js'

// 3 and 4 World Trade Center, Lower Manhattan. Two of the towers that
// replaced the original World Trade Center complex, on the east side of the
// memorial plaza between Greenwich Street (west) and Church Street (east).
//
// 3 WTC (175 Greenwich Street): Richard Rogers / Rogers Stirk Harbour +
// Partners, completed 2018. 329 m, 80 floors. A stepped glass tower with
// exposed stainless-steel K-bracing at the corners, setbacks with landscaped
// terraces at the 17th, 60th and 76th floors, and a flat rectangular crown
// (the originally proposed rooftop masts were dropped in 2015).
//
// 4 WTC (150 Greenwich Street): Fumihiko Maki / Maki and Associates, opened
// 2013. 298 m, 72 floors. A minimalist reflective silver-glass tower: a
// parallelogram lower section that steps back near the 57th floor into a
// narrower trapezoidal upper section with a chiseled, asymmetrical crown.
//
// Footprints and first vertices from the bundled OpenMapTiles tile
// 14-4823-6160 (extent 4096). Heights are the published architectural
// heights; the tile's render heights (352 and 310) are approximations.
// Building geometry © OpenStreetMap contributors (ODbL). Ornament, glass
// patterning and smaller dimensions are faithful interpretations, not
// survey data.
//
// Coordinates are world metres (x east, z south, y up). Grade is -0.68.

const grade = -0.68

// Materials.
const glass = 0x5a7d8c, // blue-gray reflective curtain wall (3 WTC)
  silver = 0x9fb4bd, // reflective silver glass (4 WTC)
  steel = 0xb8c2c8, // stainless-steel bracing and mullions
  steelLo = 0x8a959c,
  spandrel = 0x6b7f88,
  roof = 0x5a6368,
  roofHi = 0x7a848a,
  lobbyRecess = 0x2a3a42,
  lobbyGlass = 0x6f93a3,
  canopy = 0x9aa6ac,
  podium = 0x7d8f98 // low retail podium cladding

// ---------------------------------------------------------------------------
// World-coordinate helpers
// ---------------------------------------------------------------------------

function wvertex(m, x, z, y, color, light = 1, kind = 0) {
  return m.vertex(x, y + grade, z, color, light, kind)
}

// A vertical wall between two world points a=[x,z], b=[x,z].
function wwall(m, a, b, y0, y1, color, light = 1, kind = 0) {
  m.quad(
    wvertex(m, a[0], a[1], y0, color, light, kind),
    wvertex(m, b[0], b[1], y0, color, light, kind),
    wvertex(m, b[0], b[1], y1, color, light, kind),
    wvertex(m, a[0], a[1], y1, color, light, kind),
  )
}

// A flat horizontal polygon (roof/floor), triangulated with earcut.
function wflat(m, ring, y, color, light = 1, kind = 0) {
  const tris = earcut(ring.flat())
  const ids = ring.map(([x, z]) => wvertex(m, x, z, y, color, light, kind))
  for (const j of tris) m.indices.push(ids[j])
}

// Outward unit normal of a facade segment a->b, away from the centroid.
function outwardNormal(centroid, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  const n1 = [-dz / len, dx / len],
    n2 = [dz / len, -dx / len]
  const mx = (a[0] + b[0]) / 2 - centroid[0],
    mz = (a[1] + b[1]) / 2 - centroid[1]
  return n1[0] * mx + n1[1] * mz > n2[0] * mx + n2[1] * mz ? n1 : n2
}

function centroid(ring) {
  let x = 0,
    z = 0
  for (const [px, pz] of ring) {
    x += px
    z += pz
  }
  return [x / ring.length, z / ring.length]
}

// Extrude a polygon into a solid podium: walls + roof + floor.
function podiumSolid(m, ring, y0, y1, color, light = 1, kind = 0) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    wwall(m, a, b, y0, y1, color, light, kind)
  }
  wflat(m, ring, y1, color, light, kind)
}

// A thin projecting band on a facade plane (world coords), offset outward.
function wband(m, a, b, y0, y1, n, out, color, light = 1, kind = 0) {
  const A = [a[0] + n[0] * out, a[1] + n[1] * out],
    B = [b[0] + n[0] * out, b[1] + n[1] * out]
  m.quad(
    wvertex(m, A[0], A[1], y0, color, light, kind),
    wvertex(m, B[0], B[1], y0, color, light, kind),
    wvertex(m, B[0], B[1], y1, color, light, kind),
    wvertex(m, A[0], A[1], y1, color, light, kind),
  )
}

// A glass curtain wall on a facade segment (world coords) with spandrel
// bands and vertical mullions.
function wcurtain(m, a, b, y0, y1, n, floors, glassColor, opts = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const ux = (b[0] - a[0]) / len,
    uz = (b[1] - a[1]) / len
  const story = (y1 - y0) / floors
  const mullions = opts.mullions ?? Math.max(5, Math.round(len / 2.4))
  const bandEvery = opts.bandEvery ?? 1
  const out = opts.out ?? 0.08
  wwall(m, a, b, y0, y1, glassColor, opts.light ?? 0.92, 2)
  for (let f = 1; f < floors; f += bandEvery) {
    const y = y0 + f * story
    wband(m, a, b, y - 0.14, y + 0.14, n, out, spandrel, 0.82)
  }
  for (let i = 1; i < mullions; i++) {
    const t = i / mullions
    const cx = a[0] + ux * len * t,
      cz = a[1] + uz * len * t
    const w = 0.09
    wband(m, [cx - ux * w, cz - uz * w], [cx + ux * w, cz + uz * w], y0, y1, n, out, steel, 0.9)
  }
}

// A single diagonal steel band between two points on the facade plane.
function wdiag(m, p, q, n, out, w) {
  const dx = q[0] - p[0],
    dz = q[1] - p[1],
    dy = q[2] - p[2]
  const len = Math.hypot(dx, dy, dz)
  if (len < 1e-6) return
  const px = -dz / len,
    pz = dx / len
  const A = [p[0] + n[0] * out + px * w, p[1] + n[1] * out + pz * w, p[2]]
  const B = [p[0] + n[0] * out - px * w, p[1] + n[1] * out - pz * w, p[2]]
  const C = [q[0] + n[0] * out - px * w, q[1] + n[1] * out - pz * w, q[2]]
  const D = [q[0] + n[0] * out + px * w, q[1] + n[1] * out + pz * w, q[2]]
  m.quad(
    wvertex(m, A[0], A[1], A[2], steel, 1.05),
    wvertex(m, B[0], B[1], B[2], steel, 1.05),
    wvertex(m, C[0], C[1], C[2], steel, 1.05),
    wvertex(m, D[0], D[1], D[2], steel, 1.05),
  )
}

// A K-brace: four diagonals meeting at a central node.
function wkbrace(m, a, b, y0, y1, n, out) {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const ym = (y0 + y1) / 2
  const w = 0.3
  wdiag(m, [a[0], a[1], y0], [mid[0], mid[1], ym], n, out, w)
  wdiag(m, [b[0], b[1], y0], [mid[0], mid[1], ym], n, out, w)
  wdiag(m, [mid[0], mid[1], ym], [a[0], a[1], y1], n, out, w)
  wdiag(m, [mid[0], mid[1], ym], [b[0], b[1], y1], n, out, w)
}

// A glass lobby entrance at street level.
function wlobby(m, a, b, n, y0, y1, glassColor) {
  const depth = 0.7
  const A = [a[0] - n[0] * depth, a[1] - n[1] * depth],
    B = [b[0] - n[0] * depth, b[1] - n[1] * depth]
  m.quad(
    wvertex(m, A[0], A[1], y0, lobbyGlass, 0.9, 2),
    wvertex(m, B[0], B[1], y0, lobbyGlass, 0.9, 2),
    wvertex(m, B[0], B[1], y1, lobbyGlass, 0.9, 2),
    wvertex(m, A[0], A[1], y1, lobbyGlass, 0.9, 2),
  )
  m.quad(
    wvertex(m, a[0], a[1], y0, lobbyRecess, 0.6),
    wvertex(m, A[0], A[1], y0, lobbyRecess, 0.6),
    wvertex(m, A[0], A[1], y1, lobbyRecess, 0.6),
    wvertex(m, a[0], a[1], y1, lobbyRecess, 0.6),
  )
  m.quad(
    wvertex(m, b[0], b[1], y0, lobbyRecess, 0.6),
    wvertex(m, B[0], B[1], y0, lobbyRecess, 0.6),
    wvertex(m, B[0], B[1], y1, lobbyRecess, 0.6),
    wvertex(m, b[0], b[1], y1, lobbyRecess, 0.6),
  )
  wband(m, a, b, y1, y1 + 0.2, n, 0.6, canopy, 1.0)
}

// Add glass lobby entrances to the east (Church St) and west (Greenwich St)
// faces of a polygon: the two street-facing sides of the WTC towers.
function streetLobbies(m, ring, y0, y1, glassColor) {
  const c = centroid(ring)
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 4) continue
    const n = outwardNormal(c, a, b)
    // East face (Church St): normal points +x. West face (Greenwich): -x.
    if (Math.abs(n[0]) < 0.7) continue
    const ux = (b[0] - a[0]) / len,
      uz = (b[1] - a[1]) / len
    // A wide glazed entrance band across the middle of the face.
    const t0 = 0.3,
      t1 = 0.7
    const e0 = [a[0] + ux * len * t0, a[1] + uz * len * t0],
      e1 = [a[0] + ux * len * t1, a[1] + uz * len * t1]
    wlobby(m, e0, e1, n, y0, y1, glassColor)
  }
}

// ---------------------------------------------------------------------------
// 3 World Trade Center
// ---------------------------------------------------------------------------

// Full site footprint (feature 1668393812, the hidden parent polygon).
const threeSite = [
  [-687.039, 283.324],
  [-654.905, 299.618],
  [-656.262, 302.786],
  [-653.547, 304.596],
  [-653.094, 303.239],
  [-651.284, 303.691],
  [-649.474, 300.523],
  [-603.761, 323.605],
  [-610.098, 335.825],
  [-606.024, 337.636],
  [-627.749, 379.727],
  [-677.082, 354.382],
  [-675.271, 351.214],
  [-677.082, 350.308],
  [-676.177, 348.951],
  [-679.345, 347.593],
  [-680.703, 350.308],
  [-701.975, 339.446],
]
// Tower footprint (feature 9601465112), a parallelogram.
const threeTower = [
  [-658.073, 313.196],
  [-655.81, 314.101],
  [-653.999, 310.48],
  [-608.74, 333.11],
  [-610.098, 335.825],
  [-606.024, 337.636],
  [-621.865, 368.865],
  [-673.461, 343.972],
]
const threeHeight = 329
const threeFloors = 80
const threeSetbacks = [62.5, 218.8, 285.0]

export function threeWTC() {
  const batch = new Batch()
  const m = batch

  // Podium: the full site footprint, two stories of retail + lobby.
  podiumSolid(m, threeSite, 0, 12, podium, 0.9, 1)
  // Glazed lobby band on the podium's street faces.
  const siteC = centroid(threeSite)
  for (let i = 0; i < threeSite.length; i++) {
    const a = threeSite[i],
      b = threeSite[(i + 1) % threeSite.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 4) continue
    const n = outwardNormal(siteC, a, b)
    // Mullions on the podium.
    const ux = (b[0] - a[0]) / len,
      uz = (b[1] - a[1]) / len
    for (let k = 1; k < Math.max(3, Math.round(len / 3)); k++) {
      const t = k / Math.max(3, Math.round(len / 3))
      const cx = a[0] + ux * len * t,
        cz = a[1] + uz * len * t
      wband(
        m,
        [cx - ux * 0.09, cz - uz * 0.09],
        [cx + ux * 0.09, cz + uz * 0.09],
        0,
        12,
        n,
        0.08,
        steel,
        0.9,
      )
    }
  }

  // Lobby entrances on the Church (east) and Greenwich (west) street faces.
  streetLobbies(m, threeSite, 0, 5.5, glass)

  // The stepped tower, inset from the tower footprint at each setback.
  const towerC = centroid(threeTower)
  const sections = [
    { y0: 12, y1: threeSetbacks[0], inset: 0, bandEvery: 1 },
    { y0: threeSetbacks[0], y1: threeSetbacks[1], inset: 3, bandEvery: 2 },
    { y0: threeSetbacks[1], y1: threeSetbacks[2], inset: 6, bandEvery: 2 },
    { y0: threeSetbacks[2], y1: threeHeight, inset: 9, bandEvery: 2 },
  ]

  for (let si = 0; si < sections.length; si++) {
    const { y0, y1, inset, bandEvery } = sections[si]
    // Inset the tower footprint toward its centroid.
    const ring = threeTower.map(([x, z]) => {
      const dx = x - towerC[0],
        dz = z - towerC[1]
      const d = Math.hypot(dx, dz)
      const f = d > 1e-6 ? Math.max(0, d - inset) / d : 0
      return [towerC[0] + dx * f, towerC[1] + dz * f]
    })
    const c = centroid(ring)
    const floors = Math.max(1, Math.round(((y1 - y0) / threeHeight) * threeFloors))
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (len < 0.5) continue
      const n = outwardNormal(c, a, b)
      wcurtain(m, a, b, y0, y1, n, floors, glass, { light: 0.9, bandEvery })
    }
    // K-bracing at the four corners.
    const braceH = (y1 - y0) / 4
    for (let b = 0; b < 4; b++) {
      const by0 = y0 + b * braceH,
        by1 = by0 + braceH
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i],
          b = ring[(i + 1) % ring.length]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (len < 4) continue
        const n = outwardNormal(c, a, b)
        const ux = (b[0] - a[0]) / len,
          uz = (b[1] - a[1]) / len
        // Brace near each end of the face.
        const e0 = [a[0] + ux * 4, a[1] + uz * 4],
          e1 = [b[0] - ux * 4, b[1] - uz * 4]
        wkbrace(m, [a[0], a[1]], e0, by0, by1, n, 0.25)
        wkbrace(m, e1, [b[0], b[1]], by0, by1, n, 0.25)
      }
    }
    if (si < sections.length - 1) wflat(m, ring, y1, roof, 0.9, 5)
  }

  // Crown: flat roof, parapet and a mechanical penthouse.
  const crownRing = threeTower.map(([x, z]) => {
    const dx = x - towerC[0],
      dz = z - towerC[1]
    const d = Math.hypot(dx, dz)
    const f = d > 1e-6 ? Math.max(0, d - 9) / d : 0
    return [towerC[0] + dx * f, towerC[1] + dz * f]
  })
  wflat(m, crownRing, threeHeight, roofHi, 1.0, 5)
  const crownC = centroid(crownRing)
  for (let i = 0; i < crownRing.length; i++) {
    const a = crownRing[i],
      b = crownRing[(i + 1) % crownRing.length]
    wwall(m, a, b, threeHeight, threeHeight + 1.2, steel, 1.0)
  }
  // Mechanical penthouse.
  const pu = towerC[0] - 6,
    pv = towerC[1] - 4
  wwall(m, [pu, pv], [pu + 12, pv], threeHeight + 1.2, threeHeight + 4.5, steelLo, 0.8)
  wwall(m, [pu + 12, pv], [pu + 12, pv + 8], threeHeight + 1.2, threeHeight + 4.5, steelLo, 0.85)
  wwall(m, [pu + 12, pv + 8], [pu, pv + 8], threeHeight + 1.2, threeHeight + 4.5, steelLo, 0.9)
  wwall(m, [pu, pv + 8], [pu, pv], threeHeight + 1.2, threeHeight + 4.5, steelLo, 0.75)
  wflat(
    m,
    [
      [pu, pv],
      [pu + 12, pv],
      [pu + 12, pv + 8],
      [pu, pv + 8],
    ],
    threeHeight + 4.5,
    roof,
    1.0,
    5,
  )

  return batch.pack()
}

// ---------------------------------------------------------------------------
// 4 World Trade Center
// ---------------------------------------------------------------------------

// Podium footprint (feature 2742858312).
const fourPodium = [
  [-695.186, 362.076],
  [-634.99, 396.02],
  [-662.599, 452.142],
  [-672.103, 446.711],
  [-658.073, 395.115],
  [-662.599, 393.757],
  [-660.336, 389.684],
  [-698.354, 367.96],
]
// Triangle (feature 2742858290, ring 1).
const fourTri = [
  [-709.216, 361.623],
  [-683.418, 376.106],
  [-723.246, 411.409],
]
// Tower footprint (feature 2742858302), a trapezoid.
const fourTower = [
  [-683.418, 376.106],
  [-660.336, 389.684],
  [-662.599, 393.757],
  [-658.073, 395.115],
  [-672.103, 446.711],
  [-721.889, 418.65],
  [-719.173, 413.219],
  [-723.246, 411.409],
]
const fourHeight = 298
const fourSetback = 236

export function fourWTC() {
  const batch = new Batch()
  const m = batch

  // Podium: the podium polygon and the triangle, two stories.
  podiumSolid(m, fourPodium, 0, 12, podium, 0.9, 1)
  podiumSolid(m, fourTri, 0, 12, podium, 0.85, 1)
  // Mullions on the podium.
  for (const ring of [fourPodium, fourTri]) {
    const c = centroid(ring)
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (len < 4) continue
      const n = outwardNormal(c, a, b)
      const ux = (b[0] - a[0]) / len,
        uz = (b[1] - a[1]) / len
      for (let k = 1; k < Math.max(3, Math.round(len / 3)); k++) {
        const t = k / Math.max(3, Math.round(len / 3))
        const cx = a[0] + ux * len * t,
          cz = a[1] + uz * len * t
        wband(
          m,
          [cx - ux * 0.09, cz - uz * 0.09],
          [cx + ux * 0.09, cz + uz * 0.09],
          0,
          12,
          n,
          0.08,
          steel,
          0.9,
        )
      }
    }
  }

  // Lobby entrances on the Church (east) and Greenwich (west) street faces.
  streetLobbies(m, fourPodium, 0, 5.5, silver)
  streetLobbies(m, fourTri, 0, 5.5, silver)

  // Lower tower: the full trapezoid, floors 3-56.
  const towerC = centroid(fourTower)
  const lowerFloors = 54
  for (let i = 0; i < fourTower.length; i++) {
    const a = fourTower[i],
      b = fourTower[(i + 1) % fourTower.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 0.5) continue
    const n = outwardNormal(towerC, a, b)
    wcurtain(m, a, b, 12, fourSetback, n, lowerFloors, silver, { light: 0.9, bandEvery: 2 })
  }

  // Upper tower: a narrower trapezoid, floors 57-72.
  const inset = 4
  const upperRing = fourTower.map(([x, z]) => {
    const dx = x - towerC[0],
      dz = z - towerC[1]
    const d = Math.hypot(dx, dz)
    const f = d > 1e-6 ? Math.max(0, d - inset) / d : 0
    return [towerC[0] + dx * f, towerC[1] + dz * f]
  })
  const upperC = centroid(upperRing)
  for (let i = 0; i < upperRing.length; i++) {
    const a = upperRing[i],
      b = upperRing[(i + 1) % upperRing.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 0.5) continue
    const n = outwardNormal(upperC, a, b)
    wcurtain(m, a, b, fourSetback, fourHeight, n, 16, silver, { light: 0.92, bandEvery: 1 })
  }
  // Sky terrace at the setback.
  wflat(m, upperRing, fourSetback, roof, 0.9, 5)

  // Chiseled crown.
  wflat(m, upperRing, fourHeight, roofHi, 1.0, 5)
  for (let i = 0; i < upperRing.length; i++) {
    const a = upperRing[i],
      b = upperRing[(i + 1) % upperRing.length]
    wwall(m, a, b, fourHeight, fourHeight + 1.2, steel, 1.0)
  }

  return batch.pack()
}
