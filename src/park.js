import * as THREE from 'three'
import { Batch } from './tiles.js'
import { mesh } from './world.js'
import { loadBytes } from './data.js'
import { readPark } from './relief.js'
import { parkDraw, terrainDistanceSquared, terrainEye, terrainRange, terrainSectors } from './terrain.js'
import { trailTexture } from './park-finish.js'
import { parkLandmarks } from './park-landmarks.js'
import { indexSurface } from './surfaces.js'
import mapped from './park-fixtures.json' with { type: 'json' }
import { fixtureRange } from './park-fixtures.js'
import { parkEdge } from './park-edge.js'
import { parkWalk } from './park-walk.js'
import { belvedere } from './belvedere.js'
import { needle, needleClearing } from './needle.js'
import { bethesda } from './bethesda.js'
import { balto } from './balto.js'
import { northgarden } from './northgarden.js'
import { mallart } from './mallart.js'
import { bethesdaClearing } from './bethesda-grade.js'
import { grove } from './grove.js'

// RGB is leaf-on land cover, alpha distinguishes the lake, paving, grass
// and the exterior. Filter the colored surface, not categorical indices.
const cover = [0, 0x829858, 0x576f41, 0x93af59, 0xbca887, 0x427e81, 0xd6c4a3, 0x8a867e, 0xbca987]
function texture({ surface, width, length }, limit) {
  const h = Math.min(length, limit)
  const rgba = new Uint8Array(width * h * 4)
  for (let i = 0; i < width * h; i++) {
    const row = Math.floor(((Math.floor(i / width) + 0.5) * length) / h)
    const k = surface[row * width + (i % width)],
      rgb = cover[k]
    rgba[i * 4] = rgb >> 16
    rgba[i * 4 + 1] = rgb >> 8
    rgba[i * 4 + 2] = rgb
    rgba[i * 4 + 3] = !k ? 0 : k === 5 ? 80 : k <= 3 ? 170 : k === 6 ? 255 : 193
  }
  const map = new THREE.DataTexture(rgba, width, h)
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}
let pending
export function parkSurvey() {
  pending ??= loadBytes(new URL('central-park.gz', document.baseURI)).then(readPark)
  return pending
}
export async function parkTrails(uniforms, limit) {
  const data = await loadBytes(new URL('park-trails.gz', document.baseURI))
  uniforms.trailMap.value = trailTexture(data, limit)
  uniforms.hasTrails.value = true
}
export async function buildPark(material, limit) {
  const base = new URL('.', document.baseURI)
  const [survey, leaf] = await Promise.all([
    parkSurvey(),
    new THREE.TextureLoader().loadAsync(new URL('foliage.png', base).href),
  ])
  const { ground } = survey
  const trees = survey.trees.filter(({ x, z }) => !bethesdaClearing(x, z) && !needleClearing(x, z))
  const castle = belvedere(ground)
  const batches = [
    castle,
    mallart(ground),
    needle(ground),
    bethesda(ground),
    balto(ground),
    northgarden(ground),
    ...parkEdge(survey),
  ]
  const art = batches.map((batch) => {
    const object = mesh(batch, material)
    object.geometry.computeBoundingSphere()
    return object
  })
  const walk = parkWalk(survey, batches)
  const group = new THREE.Group()
  material.uniforms.parkMap.value = texture(survey, limit)
  const details = new Batch()
  parkLandmarks(details, ground)
  const fixtures = new Batch()
  // Seat court lamps on the modeled masonry instead of burying their
  // bases in the hill. Omit one mapped light inside the SW pavilion.
  const court = indexSurface(castle.position, castle.walkIndex)
  const furnitureRange = fixtureRange(fixtures, (x, z) => court(x, z, ground(x, z)), {
    ...mapped,
    lamps: mapped.lamps.filter(([lon, lat]) => lon !== -73.9691939 || lat !== 40.7794166),
  })
  const furniture = mesh(fixtures.pack(), material)
  // The long axis spans over four kilometres. Use separate bounds so the
  // renderer can skip whole sectors behind or beyond a low camera.
  const canopy = new THREE.Group()
  // Only the relief needs alpha cutouts. Leaving discard in the shared city
  // shader can force late depth testing even on opaque street fragments.
  const relief = new THREE.ShaderMaterial({
    vertexShader: material.vertexShader,
    fragmentShader: material.fragmentShader,
    side: material.side,
    uniforms: material.uniforms,
    defines: { PARK_RELIEF: 1 },
  })
  const terrain = [],
    groves = [],
    indices = new Map()
  for (const sector of terrainSectors(survey)) {
    const surface = mesh(sector, relief)
    if (indices.has(sector.index)) surface.geometry.setIndex(indices.get(sector.index))
    else indices.set(sector.index, surface.geometry.index)
    // Six chunks per 432-triangle fine row keep each box local.
    terrain.push({ surface, sector, draw: parkDraw(surface, 72) })
    group.add(surface)
    const peaks = trees.filter((t) => t.v >= sector.vStart && t.v < sector.vEnd)
    if (peaks.length) {
      const stand = grove(peaks, leaf, material.uniforms)
      canopy.add(stand)
      groves.push({ stand, sector, count: peaks.length })
    }
  }
  const buildings = mesh(details.pack(), material)
  const drawFurniture = parkDraw(furniture)
  for (const object of [buildings, ...art]) parkDraw(object)
  group.add(buildings, furniture, canopy, ...art)
  function update(p, illustrated = true) {
    const distance = Math.hypot(p.x - 3231, p.z + 7628)
    group.visible = distance < 5400
    if (!group.visible) return
    for (const object of art) {
      const { center, radius } = object.geometry.boundingSphere
      object.visible = Math.hypot(center.x - p.x, center.z - p.z) < radius + 825
    }
    const eye = terrainEye(p)
    for (const { surface, sector, draw } of terrain) {
      const range = terrainRange(sector, eye)
      surface.visible = !!range
      if (range) draw(range)
    }
    if (canopy.visible)
      for (const { stand, sector, count } of groves) {
        const [trunks, crowns] = stand.children
        if (!trunks.boundingSphere) trunks.computeBoundingSphere()
        const { x, z } = trunks.boundingSphere.center
        const distance = Math.hypot(x - p.x, z - p.z)
        stand.visible = distance < 3000
        if (!stand.visible) continue
        const nearby = terrainDistanceSquared(sector, eye, 40) // canopy reaches above the ground
        trunks.visible = distance < 1150 && nearby < 320 * 320
        if (trunks.visible) trunks.userData.near?.(p)
        // Establish full bounds before dropping cards; Three.js otherwise
        // bounds the reduced instance set, then reuses it at full density.
        if (!crowns.boundingSphere) crowns.computeBoundingSphere()
        crowns.count = count * (nearby < 730 * 730 ? 4 : nearby < 1600 * 1600 ? 2 : 1)
      }
    const range = illustrated && distance < 3000 && p.y < 260 && furnitureRange(eye.v)
    furniture.visible = !!range
    if (range) drawFurniture(range)
  }
  const shadows = {
    userData: { crowns: Float32Array.from(trees.flatMap((t) => [t.x, t.y, t.z, t.height])) },
  }
  return { group, ground, update, canopy, shadows, buildings, art, walk, surface: survey.surface }
}
