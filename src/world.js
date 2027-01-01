import * as THREE from 'three'
import TileWorker from './worker.js?worker'
import { applySelection, markBuilding, surveyBatch } from './block.js'
import { cameraFrustum, districts } from './culling.js'
import { shell } from './shell.js'
import { streetShadows } from './occlusion.js'
import { maxTiles } from './budget.js'
import { streetCanopy, streetTree } from './blocks.js'
import { bindBays } from './road-layout.js'
import { grove } from './grove.js'
import { bundled } from './data.js'
import { liftBuildings } from './relief.js'
import { visible, ORIGIN, TILE } from './geo.js'

const missingRadius = 3300

export function mesh(batch, material) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(batch.position, 3))
  geometry.setAttribute('detail', new THREE.BufferAttribute(batch.detail, 3))
  geometry.setAttribute('tint', new THREE.BufferAttribute(batch.tint, 3, true))
  geometry.userData.buildings = batch.buildings
  if (batch.upperStart != null) geometry.userData.upperStart = batch.upperStart
  if (batch.studies) geometry.userData.studies = batch.studies
  if (batch.overhangs) geometry.userData.overhangs = batch.overhangs
  geometry.setIndex(new THREE.BufferAttribute(batch.index, 1))
  return new THREE.Mesh(geometry, material)
}

function display(object) {
  return object.userData.shell?.mesh ?? object
}

export function stream(scene, material, onChange, localOnly = false) {
  let ground = null
  let illustrated = true
  let inspection = null,
    selection = null,
    entries = null,
    detail = null
  const leaf = new THREE.TextureLoader().load('./foliage.png', () => onChange())
  const frustumFor = cameraFrustum(),
    mirrorFor = cameraFrustum()
  const tiles = new Map(),
    pending = new Set(),
    failures = new Map()
  let wanted = []
  const base = new URL('.', document.baseURI).href
  // Completed tiles still occupy one of the two request slots. Admit at
  // most one per fenced draw; discard stale results before allocating meshes.
  const ready = new Map()
  let worker
  function workerError(error) {
    // A missing worker script can't reply to either outstanding request.
    worker?.terminate()
    worker = null
    ready.clear()
    pending.clear()
    console.warn('Map worker unavailable. Reload to try again.', error)
    onChange()
  }
  try {
    worker = new TileWorker()
    worker.onerror = worker.onmessageerror = workerError
    worker.onmessage = ({ data }) => {
      ready.set(data.key, data)
      onChange()
    }
  } catch (error) {
    workerError(error)
  }
  function install({ key, batches, names, error, studiesMissing }) {
    ready.delete(key)
    pending.delete(key)
    if (error) {
      failures.set(key, performance.now() + 15000)
      console.warn(`Could not load ${key}`, error)
    } else {
      failures.delete(key)
      const objects = batches.map((batch) => {
        const object = mesh(batch, material)
        object.userData.tileLayer = true
        if (batch.ranges) {
          object.userData.shell = shell(object, batch.surfaceEnd)
          districts(object, batch.ranges, batch.surfaceEnd)
        }
        return object
      })
      for (const o of objects) {
        if (ground) liftBuildings(o.geometry, ground)
        updateBuilding(o.geometry)
      }
      const points = streetCanopy(key, batches[0].crowns)
      if (points?.length) {
        objects[0].userData.crowns = points
        const trees = []
        for (let i = 0; i < points.length; i += 4)
          trees.push(streetTree(key, points[i], points[i + 1], points[i + 2], points[i + 3]))
        display(objects[0]).add(grove(trees, leaf, material.uniforms))
      }
      objects[0].userData.roads = batches[0].roads
      bindBays(batches[0].roads, batches[0].bays)
      objects[0].userData.names = names
      objects[0].userData.studiesMissing = studiesMissing
      tiles.set(key, objects)
      scene.add(...objects.map(display))
    }
  }
  function update(p, canopy, previous) {
    let deferred = false
    if (ready.size) {
      for (const key of ready.keys())
        if (!wanted.some((t) => t.key === key)) {
          ready.delete(key)
          pending.delete(key)
        }
      const next = wanted.find((t) => ready.has(t.key))
      if (next) install(ready.get(next.key))
      if (ready.size) onChange()
    }
    const now = performance.now()
    for (const [key, until] of failures) if (now >= until) failures.delete(key)
    for (const pair of tiles.values()) for (const obj of pair) obj.visible = false
    for (const t of wanted) {
      const pair = tiles.get(t.key)
      if (pair) {
        pair[0].visible = true
        for (const trees of display(pair[0]).children) {
          trees.visible = canopy && t.distance < 2650
          if (!trees.visible) continue
          const [trunks, crowns] = trees.children
          const dx = Math.max(0, Math.abs((t.x - ORIGIN[0] + 0.5) * TILE - p.x) - TILE * 0.5)
          const dz = Math.max(0, Math.abs((t.y - ORIGIN[1] + 0.5) * TILE - p.z) - TILE * 0.5)
          const range = Math.hypot(dx, dz, p.y)
          trunks.visible = t.distance < 1600 && range < 350
          if (trunks.visible) trunks.userData.near?.(p)
          if (!crowns.boundingSphere) crowns.computeBoundingSphere()
          crowns.count = crowns.instanceMatrix.count / (range < 600 ? 1 : range < 1500 ? 2 : 4)
        }
        pair[1].visible = t.distance < 2250
        pair[2].visible = t.distance < 3050
        tiles.delete(t.key)
        tiles.set(t.key, pair)
      } else if (worker && pending.size < 2 && !pending.has(t.key) && !failures.has(t.key)) {
        // A tiny turn can swap just one distant tile in a full street view.
        // Confirm it on the next draw before asking the worker to build it.
        if (
          previous &&
          wanted.length === maxTiles &&
          t.distance >= missingRadius &&
          !previous.some((other) => other.key === t.key) &&
          wanted.every((other) => other === t || tiles.has(other.key))
        ) {
          deferred = true
          onChange()
          continue
        }
        pending.add(t.key)
        worker.postMessage({ ...t, base, localOnly })
      }
    }
    while (tiles.size > maxTiles) {
      const [key, objects] = tiles.entries().next().value
      scene.remove(...objects.map(display))
      for (const obj of objects)
        display(obj).traverse((o) => {
          o.geometry?.dispose()
          if (o.isInstancedMesh) {
            o.dispose()
            o.material.dispose()
          }
        })
      tiles.delete(key)
    }
    return pending.size > 0 || deferred
  }
  function updateBuilding(geometry) {
    applySelection(geometry, selection, entries, illustrated, inspection ?? selection)
  }
  function select(place, models = null) {
    selection = place
    entries = models
    for (const group of tiles.values()) for (const o of group) updateBuilding(o.geometry)
    if (detail) {
      scene.remove(detail)
      detail.geometry.dispose()
      detail = null
    }
    if (models) {
      detail = mesh(surveyBatch(models, { walls: place.walls }, ground), material)
      markBuilding(detail.geometry, inspection ?? selection)
      scene.add(detail)
    }
    onChange()
  }
  return {
    select,
    inspect(hit) {
      inspection = hit
      for (const group of tiles.values())
        for (const o of group) markBuilding(o.geometry, hit ?? selection)
      if (detail) markBuilding(detail.geometry, hit ?? selection)
      onChange()
    },
    studyFor(studyBin) {
      // A private reply port keeps a note out of the tile admission queue.
      // An unavailable worker must not block the municipal record.
      if (!worker) return Promise.resolve(null)
      return new Promise((resolve) => {
        const { port1, port2 } = new MessageChannel()
        const timer = setTimeout(() => finish(null), 2500)
        function finish(notes) {
          clearTimeout(timer)
          port1.close()
          resolve(notes)
        }
        port1.onmessage = ({ data }) => finish(data)
        worker.postMessage({ studyBin }, [port2])
      })
    },
    setIllustrated(enabled) {
      illustrated = enabled
      for (const group of tiles.values())
        for (const { geometry } of group) if (geometry.userData.studies) updateBuilding(geometry)
    },
    stand(points) {
      const stand = grove(points, leaf, material.uniforms)
      stand.userData.crowns = Float32Array.from(points.flatMap((t) => [t.x, t.y, t.z, t.height]))
      return stand
    },
    sunCasters(x, z) {
      const nearby = []
      // Include off-camera tiles to the southwest, even behind the viewer.
      for (let a = x - 1200; a <= x + 300 + TILE; a += TILE)
        for (let b = z - 300; b <= z + 730 + TILE; b += TILE) {
          const tile = this.tileAt(a, b)
          if (tile) nearby.push(...tile)
        }
      return nearby
    },
    nearbyBuildings(reach = 130) {
      const objects = detail ? [detail] : []
      for (const t of wanted) {
        if (t.distance <= TILE * 0.71 + reach && tiles.has(t.key)) objects.push(...tiles.get(t.key))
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
    // Photographs also need nearby districts behind the eye for shadows and reflections.
    surround(frustum, camera, shadows) {
      for (const objects of tiles.values())
        for (const o of objects) {
          const proxy = o.userData.shell
          if (!proxy) continue
          proxy.mesh.visible = o.visible
          if (o.visible) {
            o.userData.cull(frustum, shadows)
            proxy.update(camera.position)
            // Keep the parent of a visible stand even if no ground survives.
            if (!proxy.mesh.geometry.drawRange.count && !proxy.mesh.children.length)
              proxy.mesh.visible = false
          }
        }
    },
    // Cold start only: don't compete with the worker for the rest of the
    // skyline before the landing block has supplied its collision mesh.
    prepareStreet(point) {
      const x = ORIGIN[0] + Math.floor(point.x / TILE)
      const y = ORIGIN[1] + Math.floor(point.z / TILE)
      if (localOnly && !bundled(14, x, y)) return false
      wanted = [{ key: `${x},${y}`, x, y, distance: 0 }]
      return update(point, false)
    },
    updateView(p, vertical, aspect, target, camera, canopy = true, mirrored = null) {
      const previous = !target && p.y < 125 && tiles.size === maxTiles ? wanted : null
      wanted = visible(p, vertical, aspect)
      if (target) {
        // Prioritize the landing site over scenery passed at high speed.
        const targetTiles = visible(target, vertical, aspect).slice(0, 6)
        wanted = [...targetTiles, ...wanted.filter((t) => !targetTiles.some((d) => d.key === t.key))]
      }
      if (localOnly) wanted = wanted.filter((t) => bundled(14, t.x, t.y))
      wanted = wanted.slice(0, maxTiles)
      const loading = update(p, canopy, previous)
      const seen = frustumFor(camera),
        below = mirrored && mirrorFor(mirrored)
      // A puddle at your feet shows the tops of towers that are off the screen.
      const frustum = below
        ? { intersectsBox: (b) => seen.intersectsBox(b) || below.intersectsBox(b) }
        : seen
      const shadows = streetShadows(camera)
      if (shadows) {
        for (const objects of tiles.values())
          for (const o of objects) if (o.visible) o.userData.blockers?.(shadows, camera.position)
        shadows.merge()
      }
      this.surround(frustum, camera, shadows)
      const streets =
        p.y < 125
          ? wanted
              .filter((t) => t.distance < TILE * 0.71 + 260)
              .map((t) => tiles.get(t.key)?.[0].userData)
              .filter((data) => data?.roads?.length)
          : []
      return {
        frustum,
        pending: loading,
        facades:
          canopy && p.y < 200
            ? wanted
                .filter((t) => t.distance < TILE * 0.71 + 225)
                .flatMap((t) => tiles.get(t.key)?.map((o) => o.geometry) ?? [])
            : [],
        streets: streets.map((t) => t.roads),
        streetNames: streets.map((t) => t.names),
        outside: localOnly && !wanted.some((t) => t.distance < 1550),
        missing: wanted.filter((t) => t.distance < missingRadius && !tiles.has(t.key)).length,
        workerFailed: !worker,
        studiesMissing: illustrated && wanted.some((t) => tiles.get(t.key)?.[0].userData.studiesMissing),
        failed: !worker || wanted.some((t) => failures.has(t.key) && t.distance < 4500),
      }
    },
  }
}
