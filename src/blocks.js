import { outsideGardens } from './park-sites.js'
import square from './washington-data.json' with { type: 'json' }
import districts from './neighborhoods.json' with { type: 'json' }
import { TILE, ORIGIN, rad, project } from './geo.js'
import { indexSurface } from './surfaces.js'

export { districts }
// The original grove already owns the instancing and distance limits. Replace
// estimated crowns within each inventory disk, once, in the owning tile.
const wells = square.wells.map((p) => project(...p))
function plantedWell([x, z]) {
  return wells.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 2.5 ** 2)
}
export function streetCanopy(key, points) {
  const [tx, ty] = key.split(',').map(Number)
  const x = (tx - ORIGIN[0]) * TILE,
    z = (ty - ORIGIN[1]) * TILE
  for (const area of Object.values(districts)) {
    const { radius: r, plants } = area
    if (area.x + r < x || area.x - r >= x + TILE || area.z + r < z || area.z - r >= z + TILE) continue
    const next = []
    for (let i = 0; i < points.length; i += 4)
      if ((points[i] - area.x) ** 2 + (points[i + 2] - area.z) ** 2 > r * r)
        next.push(points[i], points[i + 1], points[i + 2], points[i + 3])
    for (const tree of plants)
      if (
        tree[0] >= x &&
        tree[0] < x + TILE &&
        tree[1] >= z &&
        tree[1] < z + TILE &&
        !(area === districts.village && plantedWell(tree))
      )
        next.push(tree[0], tree[2], tree[1], tree[3])
    points = new Float32Array(next)
  }
  return outsideGardens(points)
}
// Crown widths are illustrative. The generic spread crosses the casements
// at 75½ Bedford and the garden fronts at 39–41 Commerce. Keep the original
// inventory positions and heights; adjust only individual silhouettes.
export function streetTree(key, x, y, z, height) {
  const tree = { x, y, z, height }
  if (key === '4823,6158') {
    const at = (u, v) => x === Math.fround(u) && z === Math.fround(v)
    if (at(-86.78, -1946.06) || at(-143.52, -1962.52) || at(-136.51, -1946.59)) tree.spread = 0.55
  }
  // The mapped tree beside Woodrow reaches through the portico at full spread.
  if (key === '4815,6170' && x === Math.fround(-16639.27) && z === Math.fround(18997.213)) tree.spread = 0.54
  // A smaller canopy over the stoop at 29 East Fourth Street.
  if (key === '4824,6159' && x === Math.fround(967.92) && z === Math.fround(-1515.05)) tree.spread = 0.55
  return tree
}

// Ignore overhead structure for walkers, not for aircraft. A box with no
// horizontal faces at walking height needs its own solid footprint.
const arch = project(-73.9971025, 40.7312347)
function inside(x, z, angle, w, d) {
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad)
  return Math.abs(x * c + z * s) < w / 2 && Math.abs(z * c - x * s) < d / 2
}
export function walkSurface(name, { position, index, walkIndex = index }) {
  // Retain the entire run up to the raised entrances, but not the vaulted roof.
  const ceiling =
    {
      low: 8.45,
      metsteps: 4.05,
      amnh: 4.05,
      times: 5.55,
      pac: 5.8,
      libertyPark: 9.65,
      morningside: 15.5,
      jackie: 5.4,
      grange: 14,
      fortgreene: 16.5,
      schurz: 12,
      prospect: 3.6,
      marcus: 22.5,
      columbus: 5,
      armyp: 15.5,
      little: 20,
      nybg: Infinity,
      richmond: Infinity,
      coney: 4.1,
      gantry: 3,
      highwalk: 26,
    }[name] ?? 1.65
  const low = []
  for (let i = 0; i < walkIndex.length; i += 3) {
    const a = walkIndex[i],
      b = walkIndex[i + 1],
      c = walkIndex[i + 2]
    if (Math.max(position[a * 3 + 1], position[b * 3 + 1], position[c * 3 + 1]) < ceiling)
      low.push(a, b, c)
  }
  const sample = indexSurface(position, low)
  return (x, z, h) => {
    if (name === 'washington') {
      const u = x - arch.x,
        v = z - arch.z
      if (Math.abs(u * 0.843 + v * 0.538) > 4.4 && inside(u, v, 32.56, 20, 7.6)) return 3
    }
    return sample(x, z, h)
  }
}
