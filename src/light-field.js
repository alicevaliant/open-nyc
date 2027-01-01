import * as THREE from 'three'
import { project, rad } from './geo.js'
import central from './park-fixtures.json' with { type: 'json' }
import union from './union-fixtures.json' with { type: 'json' }

// One metre per texel. Leave room for a 32 m street-layout change before
// the fade at 94 m reaches the edge; keep texel centres locked to the city.
const size = 256
// Centres of the luminous rings and projecting lenses in park-fixtures.js.
const globeHeight = 3.9
const globes = union.lamps.map(([lon, lat, y]) => ({ ...project(lon, lat), y: y + globeHeight }))
const lanterns = central.lamps.map(([lon, lat, angle, mast]) => {
  const { x, z } = project(lon, lat)
  // A mast projects its head over the path along local +v (park-fixtures).
  const arm = mast ? 1.45 : 0
  return { x: x - arm * Math.sin(angle * rad), z: z + arm * Math.cos(angle * rad), mast, baseX: x, baseZ: z }
})

// Pool channels are nonnegative and at most 255. Doubling is exact, so
// truncating to half-units keeps Math.round ties without rounding up near misses.
function roundChannel(value) {
  return (Math.trunc(2 * value) + 1) >> 1
}

export function lightField() {
  const origin = new THREE.Vector2()
  const streetMap = { value: null }
  let data, sources, terrain, displays, windows
  const gardens = []
  let changed = false
  // The near park meshes are built once. Group luminous vertices into
  // lamp heads; a cage, globe and lens should light the path only once.
  function addGarden({ position, detail }) {
    const heads = []
    for (let i = 0; i < position.length && heads.length < 128; i += 3) {
      if (detail[i + 2] !== 9) continue
      const x = position[i],
        y = position[i + 1],
        z = position[i + 2]
      const head = heads.at(-1)
      if (head && (x - head.x) ** 2 + (z - head.z) ** 2 < 1.44) continue
      if (heads.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 4)) continue
      heads.push({ x, y, z })
    }
    if (heads.length) {
      gardens.push(...heads)
      changed = true
    }
  }

  // Add compact, smooth pools in RGB. Alpha stores the local park grade in
  // fifths of a metre, matching the relief survey; city streets are flat.
  function pool(x, z, radius, r, g, b, grade = 0) {
    const u = x - origin.x - 0.5,
      v = z - origin.y - 0.5
    if (u < -radius || v < -radius || u >= size + radius || v >= size + radius) return
    const left = Math.max(0, Math.ceil(u - radius)),
      right = Math.min(size - 1, Math.floor(u + radius))
    const top = Math.max(0, Math.ceil(v - radius)),
      bottom = Math.min(size - 1, Math.floor(v + radius))
    const height = Math.round(grade * 5)
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const t = 1 - ((i - u) ** 2 + (j - v) ** 2) / (radius * radius)
        if (t <= 0) continue
        const k = (j * size + i) * 4
        const power = t * t * t
        data[k] = Math.min(255, data[k] + roundChannel(power * r))
        data[k + 1] = Math.min(255, data[k + 1] + roundChannel(power * g))
        data[k + 2] = Math.min(255, data[k + 2] + roundChannel(power * b))
        data[k + 3] = Math.max(data[k + 3], height)
      }
    }
  }

  function behindSign(x, z, signs) {
    for (const sign of signs) {
      const reach = sign[3] / 2 + 1,
        dx = sign[0] - x,
        dz = sign[1] - z
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      if (Math.hypot(dx, dz) < reach) return true
    }
    return false
  }

  // Light from an ordinary shop reaches a few metres over the pavement. A lobby lights its door.
  // Bays behind a mapped sign already have their own.
  function spill({ x, z, dx, dz, length, style }, signs) {
    const door = style === 'lobby',
      n = door ? 1 : Math.max(1, Math.round(length / 3.4))
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * length) / n,
        px = x + dx * u,
        pz = z + dz * u
      if (signs && behindSign(px, pz, signs)) continue
      if (door) pool(px + 0.9 * dz, pz - 0.9 * dx, 4, 92, 65, 36)
      else pool(px + 1.3 * dz, pz - 1.3 * dx, 5.5, 74, 52, 29)
    }
  }

  function update(p, lamps, enabled, ground, signs, panes) {
    if (!enabled || p.y >= 125) return
    if (
      data &&
      !changed &&
      sources === lamps &&
      terrain === ground &&
      displays === signs &&
      windows === panes &&
      Math.hypot(p.x - origin.x - size / 2, p.z - origin.y - size / 2) < 33
    )
      return
    if (!data) {
      data = new Uint8Array(size * size * 4)
      const texture = new THREE.DataTexture(data, size, size)
      texture.minFilter = texture.magFilter = THREE.LinearFilter
      streetMap.value = texture
    } else data.fill(0)
    changed = false
    displays = signs
    windows = panes
    sources = lamps
    terrain = ground
    origin.set(Math.round(p.x) - size / 2, Math.round(p.z) - size / 2)
    if (lamps) for (const { x, z } of lamps) pool(x, z, 16, 158, 102, 48)
    for (const { x, y, z } of gardens) pool(x, z, 9, 152, 108, 55, Math.max(0, y - 3.8))
    if (signs) {
      // Two overlapping patches along the actual display, offset toward
      // the sidewalk using the sign's outward normal (shopfronts).
      for (const [x, z, angle, width, , kind] of signs) {
        if (Math.abs(x - p.x) > 140 || Math.abs(z - p.z) > 140) continue
        const c = Math.cos(angle),
          s = Math.sin(angle)
        for (const u of [-width / 4, width / 4]) {
          pool(x + s + c * u, z - c + s * u, 6, 97, kind === 'bar' ? 41 : 66, 34)
        }
      }
    }
    if (panes) for (const wall of panes) spill(wall, signs)
    // Broad reflected colour from the Times Square LED walls. These pools
    // sit on the pedestrian side, not at the centre of the buildings.
    if (p.x > 1260 && p.x < 1860 && p.z > -5250 && p.z < -4510) {
      pool(1482, -4726, 34, 126, 37, 60) // One Times Square
      pool(1489, -4796, 31, 148, 33, 91)
      pool(1514, -4792, 26, 102, 66, 142)
      pool(1529, -4889, 32, 151, 92, 41)
      pool(1544, -4927, 32, 158, 43, 115) // Marquis
      pool(1574, -4926, 33, 94, 63, 147)
      pool(1553, -4961, 31, 111, 75, 45)
      pool(1586, -4978, 34, 75, 44, 152) // TSX
      pool(1569, -5003, 29, 147, 57, 39)
      pool(1596, -5025, 25, 195, 25, 44) // red steps
      pool(1611, -5046, 27, 61, 133, 162)
      pool(1614, -4998, 34, 150, 68, 82)
      // Four small pools directly under the LED arms on the Duffy apron.
      // Preserve the reflected screen colour in the aisle between them.
      pool(1578.93, -4993.31, 4.6, 113, 102, 79)
      pool(1588.44, -4989.85, 4.6, 113, 102, 79)
      pool(1585.28, -5010.79, 4.6, 113, 102, 79)
      pool(1594.79, -5007.34, 4.6, 113, 102, 79)
      // Recessed white strips under the two west canopies (times.js),
      // 1.24 m out from each wall. Leave the curved ticker between them pink.
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.5) / 5
        pool(1535.04 + 3.62 * t, -4920.72 - 12.67 * t, 4, 72, 66, 48)
        pool(1547.7 + 4.07 * t, -4965.05 - 13.13 * t, 4, 72, 66, 48)
      }
    }
    if (p.x > 1170 && p.x < 1800 && p.z > -5600 && p.z < -4490) {
      // West 41st–52nd: the undersides of the marquees light the pavement,
      // not just their own bulbs. Sample along the modeled lamp runs, with
      // a short throw so the opposite side of Shubert Alley stays in shade.
      function marquee(x, z, endX, endZ, count, radius = 5) {
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count
          pool(x + (endX - x) * t, z + (endZ - z) * t, radius, 120, 80, 42)
        }
      }
      marquee(1322, -4641, 1335, -4634, 4) // Nederlander
      marquee(1359, -4905, 1365.5, -4901.2, 2) // Hayes
      marquee(1387, -4905, 1400.5, -4897.7, 4) // Shubert, 44th Street
      marquee(1416, -4900, 1428, -4922, 7) // Shubert, alley return
      marquee(1419.9, -4963.3, 1431.7, -4956.7, 3) // Booth
      marquee(1349.5, -5002.5, 1358.4, -4997.5, 3) // Golden
      marquee(1494.5, -5028.6, 1524.4, -5011.6, 9, 4) // Lunt-Fontanne
      marquee(1515.3, -5183.8, 1527.4, -5177.2, 4) // Longacre
      marquee(1533.5, -5190, 1546.3, -5182.6, 4) // Walter Kerr
      marquee(1536.3, -5262.7, 1550.6, -5254.6, 4) // Eugene O’Neill
      marquee(1580.1, -5254.8, 1596.4, -5245.6, 5) // Ambassador
      marquee(1596.4, -5245.6, 1599.1, -5250.2, 2, 4)
      marquee(1643, -5478.9, 1655.6, -5471.9, 4) // Neil Simon
    }
    if (p.x > 720 && p.x < 1190 && p.z > -5520 && p.z < -4840) {
      // Curved canopy at 422 W 42nd and lantern over the ivy-framed door at 433 W 47th.
      pool(853.6, -4991.7, 4, 100, 77, 47)
      pool(856.8, -4989.9, 4, 100, 77, 47)
      pool(1037.38, -5378.28, 3.2, 93, 68, 38)
    }
    // Book carts under the two runs of red canvas at Broadway and E 12th.
    pool(1089, -2156, 8, 159, 74, 39)
    pool(1094, -2142, 8, 164, 67, 38)
    pool(1104, -2136, 8, 154, 75, 45)
    // Marquee spill along the Apollo box office and the two diner windows.
    for (const [x, z] of [
      [4530, -10687],
      [4534, -10684],
      [4538, -10682],
      [4542, -10680],
    ])
      pool(x, z, 7, 156, 65, 35)
    pool(3243, -10194, 6, 134, 74, 55)
    pool(3246, -10185, 6, 125, 74, 53)
    // Arcade screens, incandescent bulbs under the awning, then the deli.
    // Same Broadway wall frame as wonderville.js, in sidewalk metres.
    function broadway(u, depth, ...light) {
      pool(6447.21 - 0.804 * u + 0.594 * depth, 2392.19 - 0.594 * u - 0.804 * depth, ...light)
    }
    broadway(-9.1, 1.3, 4.7, 114, 42, 101)
    for (const u of [-10, -7.4, -4.8, -2.2, 0.4, 3]) broadway(u, 0.55, 4.5, 104, 72, 39)
    broadway(0.65, 1.1, 4.8, 86, 44, 16)
    for (const u of [5.6, 9.5]) broadway(u, 1.2, 6, 98, 99, 79)
    for (const { x, z } of globes) pool(x, z, 10, 154, 107, 52)
    if (ground)
      for (const { x, z, mast } of lanterns) pool(x, z, mast ? 14 : 10, 154, 107, 52, ground(x, z))
    streetMap.value.needsUpdate = true
  }
  // Positions of nearby light sources for stills, independent of the live spill texture.
  function heads({ x, z }, reach, ground) {
    const near = (o) => Math.hypot(o.x - x, o.z - z) < reach
    const found = [...gardens.filter(near), ...globes.filter(near)]
    if (ground) {
      for (const o of lanterns) {
        if (!near(o)) continue
        const y = ground(o.baseX, o.baseZ) + (o.mast ? 6.36 : globeHeight)
        found.push({ x: o.x, y, z: o.z })
      }
    }
    return found
  }
  return { uniforms: { streetMap, streetOrigin: { value: origin } }, update, addGarden, heads }
}
