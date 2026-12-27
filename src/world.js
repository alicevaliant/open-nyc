import * as THREE from 'three'
import TileWorker from './worker.js?worker&inline'
import { applySelection, surveyBatch } from './block.js'
import { cameraFrustum, districts } from './culling.js'
import { maxTiles } from './budget.js'
import { grove } from './grove.js'
import { bundled } from './data.js'
import { liftBuildings } from './relief.js'
import { visible, ORIGIN, TILE } from './geo.js'

export function mesh(batch, material) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(batch.position, 3))
  geometry.setAttribute('detail', new THREE.BufferAttribute(batch.detail, 3))
  geometry.setAttribute('tint', new THREE.BufferAttribute(batch.tint, 3, true))
  geometry.userData.buildings = batch.buildings
  geometry.setIndex(new THREE.BufferAttribute(batch.index, 1))
  return new THREE.Mesh(geometry, material)
}

export function stream(scene, material, onChange, localOnly = false) {
  let ground = null
  let selection = null,
    entries = null,
    detail = null
  const worker = new TileWorker()
  const leaf = new THREE.TextureLoader().load('./foliage.png', () => onChange())
  const frustumFor = cameraFrustum()
  const tiles = new Map(),
    pending = new Set(),
    failures = new Map()
  let wanted = []
  const base = new URL('.', document.baseURI).href
  worker.onmessage = ({ data: { key, batches, names, error } }) => {
    pending.delete(key)
    if (error) {
      failures.set(key, performance.now() + 15000)
      console.warn(`Could not load ${key}`, error)
    } else {
      failures.delete(key)
      const objects = batches.map((batch) => {
        const object = mesh(batch, material)
        districts(object, batch.ranges)
        return object
      })
      for (const o of objects) {
        if (ground) liftBuildings(o.geometry, ground)
        applySelection(o.geometry, selection, entries)
      }
      const points = batches[0].crowns
      if (points?.length) {
        const trees = []
        for (let i = 0; i < points.length; i += 4)
          trees.push({ x: points[i], y: points[i + 1], z: points[i + 2], height: points[i + 3] })
        objects[0].add(grove(trees, leaf, material.uniforms))
      }
      objects[0].userData.roads = batches[0].roads
      objects[0].userData.names = names
      tiles.set(key, objects)
      scene.add(...objects)
    }
    update()
    onChange()
  }
  function update() {
    const now = performance.now()
    for (const [key, until] of failures) if (now >= until) failures.delete(key)
    for (const pair of tiles.values()) for (const obj of pair) obj.visible = false
    for (const t of wanted) {
      const pair = tiles.get(t.key)
      if (pair) {
        pair[0].visible = true
        for (const trees of pair[0].children) {
          trees.visible = t.distance < 2650
          trees.children[0].visible = t.distance < 1600
        }
        pair[1].visible = t.distance < 2250
        pair[2].visible = t.distance < 3050
        tiles.delete(t.key)
        tiles.set(t.key, pair)
      } else if (pending.size < 2 && !pending.has(t.key) && !failures.has(t.key)) {
        pending.add(t.key)
        worker.postMessage({ ...t, base, localOnly })
      }
    }
    while (tiles.size > maxTiles) {
      const [key, objects] = tiles.entries().next().value
      scene.remove(...objects)
      for (const obj of objects)
        obj.traverse((o) => {
          o.geometry?.dispose()
          if (o.isInstancedMesh) {
            o.dispose()
            o.material.dispose()
          }
        })
      tiles.delete(key)
    }
  }
  function select(place, models = null) {
    selection = place
    entries = models
    for (const group of tiles.values())
      for (const o of group) applySelection(o.geometry, selection, entries)
    if (detail) {
      scene.remove(detail)
      detail.geometry.dispose()
      detail = null
    }
    if (models) {
      detail = mesh(surveyBatch(models, place, ground), material)
      scene.add(detail)
    }
    onChange()
  }
  return {
    select,
    nearbyBuildings() {
      const objects = detail ? [detail] : []
      for (const t of wanted) {
        if (t.distance <= TILE * 0.71 + 130 && tiles.has(t.key)) objects.push(...tiles.get(t.key))
      }
      return objects
    },
    tileAt(x, z) {
      const tx = ORIGIN[0] + Math.floor(x / TILE)
      const ty = ORIGIN[1] + Math.floor(z / TILE)
      return tiles.get(`${tx},${ty}`)
    },
    setGround(sample) {
      ground = sample
      for (const group of tiles.values()) for (const o of group) liftBuildings(o.geometry, ground)
      if (entries) select(selection, entries)
    },
    updateView(p, vertical, aspect, target, camera) {
      wanted = visible(p, vertical, aspect)
      if (target) {
        // Prioritize the landing site over scenery passed at high speed.
        const targetTiles = visible(target, vertical, aspect).slice(0, 6)
        wanted = [...targetTiles, ...wanted.filter((t) => !targetTiles.some((d) => d.key === t.key))]
      }
      if (localOnly) wanted = wanted.filter((t) => bundled(14, t.x, t.y))
      wanted = wanted.slice(0, maxTiles)
      update()
      const frustum = frustumFor(camera)
      for (const objects of tiles.values())
        for (const o of objects) {
          if (o.visible) o.userData.cull?.(frustum)
        }
      return {
        pending: pending.size > 0,
        facades:
          p.y < 55
            ? wanted
                .filter((t) => t.distance < TILE * 0.71 + 130)
                .flatMap((t) => tiles.get(t.key)?.map((o) => o.geometry) ?? [])
            : [],
        streets:
          p.y < 125
            ? wanted
                .filter((t) => t.distance < TILE * 0.71 + 260)
                .map((t) => tiles.get(t.key)?.[0].userData.roads)
                .filter((r) => r?.length)
            : [],
        outside: localOnly && !wanted.some((t) => t.distance < 1550),
        missing: wanted.filter((t) => t.distance < 3300 && !tiles.has(t.key)).length,
        failed: wanted.some((t) => failures.has(t.key) && t.distance < 4500),
      }
    },
  }
}
