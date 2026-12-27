import * as THREE from 'three'
import { project, rad } from './geo.js'
import central from './park-fixtures.json' with { type: 'json' }
import union from './union-fixtures.json' with { type: 'json' }

// One metre per texel. Leave room for a 32 m street-layout change before
// the fade at 94 m reaches the edge; keep texel centres locked to the city.
const size = 256
const globes = union.lamps.map(([lon, lat]) => project(lon, lat))
const lanterns = central.lamps.map(([lon, lat, angle, mast]) => {
  const { x, z } = project(lon, lat)
  // A mast projects its head over the path along local +v (park-fixtures).
  const arm = mast ? 1.45 : 0
  return { x: x - arm * Math.sin(angle * rad), z: z + arm * Math.cos(angle * rad), mast }
})

export function lightField() {
  const origin = new THREE.Vector2()
  const streetMap = { value: null }
  let data, sources, terrain, displays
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
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const t = 1 - ((i - u) ** 2 + (j - v) ** 2) / (radius * radius)
        if (t <= 0) continue
        const k = (j * size + i) * 4
        const power = t * t * t
        data[k] = Math.min(255, data[k] + Math.round(power * r))
        data[k + 1] = Math.min(255, data[k + 1] + Math.round(power * g))
        data[k + 2] = Math.min(255, data[k + 2] + Math.round(power * b))
        data[k + 3] = Math.max(data[k + 3], Math.round(grade * 5))
      }
    }
  }

  function update(p, lamps, enabled, ground, signs) {
    if (!enabled || p.y >= 125) return
    if (
      data &&
      !changed &&
      sources === lamps &&
      terrain === ground &&
      displays === signs &&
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
  return { uniforms: { streetMap, streetOrigin: { value: origin } }, update, addGarden }
}
