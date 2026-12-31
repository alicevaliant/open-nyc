import * as THREE from 'three'
import { markBuilding } from './block.js'
import { villageScenes } from './village.js'
import { sylvan } from './sylvan.js'
import { low } from './low.js'
import { macdougal } from './macdougal.js'
import { generationFront } from './generation-front.js'
import { reggioFront } from './reggio-front.js'
import { strand } from './strand.js'
import { shopGlass } from './shop-glass.js'
import { henrietta } from './henrietta.js'
import { gingers } from './gingers.js'
import { cooperYard } from './cooper-yard.js'
import { circo } from './circo.js'
import { lemon } from './lemon.js'
import { nonna } from './nonna.js'
import { valentino } from './valentino.js'
import { resistor } from './resistor.js'
import { radioRoof } from './radioRoof.js'
import { boerum } from './boerum.js'
import { kolache } from './kolache.js'
import { starr } from './starr.js'
import { carnegie } from './carnegie.js'
import { amnh } from './amnh.js'
import { metsteps } from './metsteps.js'
import { yorkville } from './yorkville.js'
import { apollo } from './apollo.js'
import { toms } from './toms.js'
import { underBridge } from './spiral.js'
import { squareGrounds } from './square-grounds.js'
import { squareSeats } from './square-seats.js'
import { dogRuns } from './dog-runs.js'
import { parkHouseContains } from './park-house.js'
import { exchange } from './exchange.js'
import { times } from './times.js'
import { bryant } from './bryant.js'
import { plaza } from './plaza.js'
import { pac, oneWTC } from './wtc-north.js'
import { libertyPark } from './liberty-park.js'
import { inPool } from './memorial.js'
import { underOculus } from './oculus.js'
import { terminal } from './terminal.js'
import { garibaldi } from './garibaldi.js'
import { washington } from './washington.js'
import { broadwayEl } from './broadway-el.js'
import { jTrain } from './j-train.js'
import { wonderville } from './wonderville.js'
import { heisser } from './heisser.js'
import { little } from './little.js'
import { highwalk } from './highwalk.js'
import { armyp } from './armyp.js'
import { coney } from './coney.js'
import { nybg } from './nybg.js'
import { gantry } from './gantry.js'
import { richmond } from './richmond.js'
import { columbus } from './columbus.js'
import { prospect } from './prospect.js'
import { unisphere } from './unisphere.js'
import { poe } from './poe.js'
import { snug } from './snug.js'
import { schurz } from './schurz.js'
import { fortgreene } from './fortgreene.js'
import { grange } from './grange.js'
import { farm } from './farm.js'
import { maria } from './maria.js'
import { grover } from './grover.js'
import { jackie } from './jackie.js'
import { marcus } from './marcus.js'
import { morningside } from './morningside.js'
import { districts, walkSurface } from './blocks.js'

function near(q, district) {
  if (!q) return false
  const { area } = district
  if (district.campus) return Math.hypot(q.x - area.x, q.z - area.z) < 2200
  // The base shells under these models are removed even in flight.
  // Keep their replacements in view as a park fills the frame.
  if (district.garden) return Math.hypot(q.x - area.x, q.z - area.z) < Math.max(650, 1.22 * q.y)
  return q.y < 300 && Math.hypot(q.x - area.x, q.z - area.z) < 650
}

// Keep meshes, walking surfaces and station picks together for the life of one viewport.
export function districtScenes(scene, material, mesh, { lights, map, updateStand }) {
  const { uniforms } = material
  const glazing = shopGlass(uniforms)
  const village = villageScenes()
  const scenes = [
    ...village.districts,
    { garden: true, area: { x: 5444, z: -13453 }, models: { sylvan } },
    { garden: true, area: { x: 1857, z: -6026 }, models: { columbus } },

    { garden: true, area: { x: -566, z: -3123 }, models: { little } },
    { garden: true, area: { x: 6303, z: -14292 }, models: { highwalk } },
    { garden: true, area: { x: 2869, z: 4510 }, models: { armyp } },
    { garden: true, area: { x: 1646, z: 15675 }, models: { coney } },
    { garden: true, area: { x: 10291, z: -16713 }, models: { nybg } },
    { garden: true, area: { x: 3809, z: -3432 }, models: { gantry } },
    { garden: true, area: { x: -11960, z: 15886 }, models: { richmond } },

    { garden: true, area: { x: 3259, z: 5912 }, models: { prospect } },
    { garden: true, area: { x: 13401, z: -3612 }, models: { unisphere } },
    { garden: true, area: { x: 9251, z: -16889 }, models: { poe } },
    { garden: true, area: { x: -8480, z: 7970 }, models: { snug } },
    { garden: true, area: { x: 5094, z: -6816 }, models: { schurz } },
    { garden: true, area: { x: 2394, z: 2467 }, models: { fortgreene } },

    { garden: true, area: { x: 7255, z: 1695 }, models: { heisser } },
    { garden: true, area: { x: 4639, z: -11506 }, models: { grange } },
    { garden: true, area: { x: 5886, z: -10950 }, models: { farm } },
    { garden: true, area: { x: 6753, z: 1199 }, models: { maria } },
    { garden: true, area: { x: 7819, z: 337 }, models: { grover } },
    { garden: true, area: { x: 5154, z: -12285 }, models: { jackie } },
    { garden: true, area: { x: 5088, z: -10042 }, models: { marcus } },
    { garden: true, area: { x: 3788, z: -9999 }, models: { morningside } },

    { area: { x: -772, z: 242 }, campus: true, models: { pac, oneWTC, libertyPark, plaza } },
    { area: { x: 1580, z: -4980 }, models: { times } },
    { area: { x: 1718, z: -4431 }, models: { bryant } },
    { area: { x: 2221, z: -4263 }, models: { terminal } },
    { area: { x: -601, z: 794 }, models: { exchange } },
    { area: { x: 3549, z: -10501 }, models: { low } },
    { illustration: true, area: { x: 1100, z: -2140 }, models: { strand } },
    { illustration: true, area: { x: -223, z: -1905 }, models: { henrietta } },
    { illustration: true, area: { x: 1652, z: 4742 }, models: { gingers } },
    { illustration: true, area: { x: 8643, z: 2332 }, models: { cooperYard } },
    { area: { x: 6934, z: 1490 }, models: { circo, lemon } },
    { area: { x: 8985, z: 725 }, models: { nonna, valentino } },
    { illustration: true, area: { x: 1884, z: 3385 }, models: { resistor, radioRoof, boerum } },
    { area: { x: 7064, z: 649 }, models: { kolache, starr } },
    { area: { x: 3880, z: -7826 }, models: { carnegie } },
    { area: { x: 2614, z: -7453 }, models: { amnh } },
    { area: { x: 3480, z: -7255 }, models: { metsteps } },
    { area: { x: 4190, z: -7148 }, models: { yorkville } },
    { area: { x: 4536, z: -10687 }, models: { apollo } },
    { area: { x: 3245, z: -10190 }, models: { toms } },
    {
      area: districts.village,
      models: {
        reggioFront,
        generationFront,
        macdougal,
        washington,
        garibaldi,
        squareGrounds,
        squareSeats,
        dogRuns,
      },
    },
    { area: districts.broadway, models: { broadwayEl, wonderville, jTrain } },
  ]

  function mount(district) {
    const group = (district.group = new THREE.Group())
    scene.add(group)
    district.surfaces = []
    for (const [name, build] of Object.entries(district.models)) {
      const batch = build()
      if (district.garden || name === 'washington') lights.addGarden(batch)
      const object = mesh(batch, material)
      if (batch.glass) object.add(mesh(batch.glass, glazing))
      if (batch.trees?.length) {
        const grove = map.stand(batch.trees)
        object.add(grove)
        object.userData.crowns = grove.userData.crowns
        ;(district.groves ??= []).push(grove)
      }
      if (name === 'broadwayEl' || name === district.stationName) district.station = object
      if (name === 'eighthCorner') {
        village.corner = object
        object.geometry.userData.record = village.filing
      }
      if (name === 'jTrain') district.train = object
      if (batch.dayCount != null)
        district.nightOverlay = { geometry: object.geometry, dayCount: batch.dayCount }
      group.add(object)
      if (!['jTrain', 'terminal', 'oneWTC', 'radioRoof'].includes(name))
        district.surfaces.push(walkSurface(name, batch))
    }
  }

  function update(p, target, illustrated) {
    for (const district of scenes) {
      // A destination can warm the model, but only the camera puts it on screen.
      const visible = near(p, district)
      if (!district.group && (visible || near(target, district))) mount(district)
      if (district.group) district.group.visible = visible && (!district.illustration || illustrated)
      if (district.group?.visible && district.groves)
        for (const stand of district.groves) updateStand(stand, p)
      if (district.nightOverlay) {
        const { geometry, dayCount } = district.nightOverlay
        geometry.setDrawRange(0, uniforms.night.value ? Infinity : dayCount)
      }
      if (district.train) district.train.visible = !uniforms.cutaway.value
    }
  }

  function walkGrade(x, z, h, previous, illustrated, park) {
    if (x < -730 && x > -830 && z > 160 && z < 365 && inPool(x, z, 27.9)) return 2
    if (underOculus(x, z)) h = -0.68
    if (underBridge(x, z)) return -0.65
    if (parkHouseContains(x, z)) h = -0.845
    for (const { area, surfaces, illustration } of scenes)
      if (
        (!illustration || illustrated) &&
        surfaces &&
        Math.abs(x - area.x) < 630 &&
        Math.abs(z - area.z) < 630
      )
        for (const sample of surfaces) h = sample(x, z, h)
    return park ? park.walk(x, z, h, previous) : h
  }

  function pickStation(ray) {
    for (const { station, stationId, group } of scenes) {
      if (!station || !group.visible) continue
      const hit = ray.intersectObject(station, false)[0]
      if (!hit || hit.point.y < -0.25) continue
      if (stationId) return stationId
      const { x, z, y } = hit.point
      const u = x - 6445.79,
        v = z - 2376.28,
        s = 0.8 * u + 0.6 * v,
        t = -0.6 * u + 0.8 * v
      if (y < 5 && Math.abs(s + (t < 0 ? 55 : 72)) < 5 && Math.abs(Math.abs(t) - 8.76) < 1.4)
        return 'J31'
    }
  }

  function addCasters(casters) {
    for (const district of scenes)
      if (district.group?.visible)
        for (const o of district.group.children) if (o !== district.train) casters.push(o)
  }

  return {
    update,
    addCasters,
    walkGrade,
    pickStation,
    modeledStair: village.modeledStair,
    inspect(hit) {
      if (village.corner) markBuilding(village.corner.geometry, hit?.record ? hit : null)
      map.inspect(hit)
    },
    nearbyBuildings(reach) {
      const objects = map.nearbyBuildings(reach)
      if (village.corner?.parent.visible) objects.push(village.corner)
      return objects
    },
  }
}
