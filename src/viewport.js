import * as THREE from 'three'
import { Batch } from './tiles.js'
import { crossings } from './bridges.js'
import { villageScenes } from './village.js'
import { harbor } from './landmarks.js'
import { stream, mesh } from './world.js'
import { aerial } from './aerial.js'
import { paint } from './paint.js'
import { sylvan } from './sylvan.js'
import { low } from './low.js'
import { genericSign } from './storefronts.js'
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
import cellIndex from 'virtual:city'
import { detailWindow } from './detail-cells.js'
import { shopfronts } from './shopfronts.js'
import { unionPark } from './union-park.js'
import { buildPark, parkTrails } from './park.js'
import { streetFronts } from './fronts.js'
import { streets } from './streets.js'
import { adaptiveResolution, renderSize } from './resolution.js'
import { rad } from './geo.js'
import { reflections, wetScale } from './reflections.js'
import { halos } from './halos.js'

export function viewport(canvas, invalidate, localOnly = false, options = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'low-power',
  })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(44, 1, options.near ?? 2, 10000)
  const imagery = aerial(invalidate, localOnly)
  const { sky, material, uniforms, lights, sun } = paint(imagery)
  const mirror = reflections(renderer, scene)
  const landmarks = mesh(harbor(new Batch()), material)
  landmarks.geometry.computeBoundingBox()
  const bridges = crossings().map((batch) => {
    const span = mesh(batch, material)
    span.geometry.computeBoundingBox()
    return span
  })
  scene.add(sky, landmarks, ...bridges)
  const fronts = streetFronts(scene, material, mesh)
  const street = streets(scene, material, mesh)
  const glow = halos(scene, uniforms)
  const map = stream(scene, material, invalidate, localOnly)
  // The sign atlas has its own material. Hide the parent even when a
  // pending cell finishes loading while inspecting the geometry.
  const shops = new THREE.Group()
  const glazing = shopGlass(uniforms)
  scene.add(shops)
  const nearby = detailWindow(
    cellIndex,
    (signs) => {
      if (!signs.length) return
      const generic = signs.filter(genericSign)
      if (!generic.length) return
      const body = shopfronts(generic, mesh, material)
      shops.add(body)
      return () => {
        shops.remove(body)
        body.traverse((part) => {
          part.geometry?.dispose()
          if (part.material && part.material !== material) {
            part.material.map?.dispose()
            part.material.dispose()
          }
        })
      }
    },
    invalidate,
  )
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
  function updateDistricts(p, target) {
    for (const district of scenes) {
      const { area, models } = district
      const near = (q) =>
        q &&
        (district.campus
          ? Math.hypot(q.x - area.x, q.z - area.z) < 2200
          : district.garden
            ? // The base shells under these models are removed even in flight.
              // Keep their replacements in view as a park fills the frame.
              Math.hypot(q.x - area.x, q.z - area.z) < Math.max(650, 1.22 * q.y)
            : q.y < 300 && Math.hypot(q.x - area.x, q.z - area.z) < 650)
      if (!district.group && (near(p) || near(target))) {
        const group = (district.group = new THREE.Group())
        scene.add(group)
        district.surfaces = []
        for (const [name, build] of Object.entries(models)) {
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
      if (district.group) district.group.visible = near(p) && (!district.illustration || illustrated)
      if (district.group?.visible && district.groves)
        for (const stand of district.groves) updateStand(stand, p)
      if (district.nightOverlay) {
        const { geometry, dayCount } = district.nightOverlay
        geometry.setDrawRange(0, uniforms.night.value ? Infinity : dayCount)
      }
      if (district.train) district.train.visible = !uniforms.cutaway.value
    }
  }
  function walkGrade(x, z, h, previous) {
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
  let park,
    loadingPark = false,
    loadingTrails = false,
    parkFailed = false,
    illustrated = true,
    showTrees = true
  function requestPark() {
    loadingPark = true
    buildPark(material, Math.min(2048, renderer.capabilities.maxTextureSize))
      .then((model) => {
        park = model
        scene.add(park.group)
        map.setGround(park.ground)
        invalidate()
      })
      .catch((error) => {
        parkFailed = true
        console.warn('Park relief unavailable', error)
        invalidate()
      })
  }
  const resolution = adaptiveResolution(invalidate)
  let resizePending = false,
    walking = false,
    scale = 1
  function optics() {
    camera.near = walking ? 0.14 : (options.near ?? 2)
    camera.aspect = innerWidth / innerHeight
    camera.fov = walking
      ? Math.max(60, Math.min(80, 70 / camera.aspect))
      : (options.fov?.(camera.aspect) ?? Math.max(43, Math.min(71, 52 / camera.aspect)))
    camera.updateProjectionMatrix()
  }
  // Let CSS follow rotation before measuring. A stale pixel width can enlarge
  // the mobile layout viewport, feeding the old landscape width back into resize.
  canvas.style.width = '100vw'
  canvas.style.height = '100dvh'
  function resize() {
    optics()
    resizePending = true
    resolution.resetCadence()
    invalidate()
  }
  addEventListener('resize', resize)
  resize()
  let size
  // Resizing clears the canvas, so do it with the picture that replaces it.
  function show(eye) {
    if (canvas.width !== size.width || canvas.height !== size.height)
      renderer.setSize(size.width, size.height, false)
    renderer.render(scene, eye)
  }
  // Compile what only a lit or a wet street needs when there is one. Programs are
  // cached, so switching back costs nothing.
  function variant(name, on) {
    if (!!material.defines[name] === on) return
    if (on) material.defines[name] = 1
    else delete material.defines[name]
    material.needsUpdate = true
  }
  function draw(p, now, target, mode, moving) {
    // After rain is night with wet pavement. Only at street level: from the air it is night.
    const rain = mode === 'rain'
    if (rain) mode = 'night'
    if (!loadingPark && [p, target].some((t) => t && Math.hypot(t.x - 3231, t.z + 7628) < 5400))
      requestPark()
    if (park) {
      park.canopy.visible = illustrated && showTrees
      park.update(p, illustrated)
      if (!loadingTrails && illustrated && p.y < 145 && park.ground(p.x, p.z)) {
        loadingTrails = true
        parkTrails(uniforms, renderer.capabilities.maxTextureSize)
          .then(invalidate)
          .catch((error) => {
            console.warn('Using base park paving', error)
          })
      }
      if (!walking && options.clampGround !== false) p.y = Math.max(p.y, park.ground(p.x, p.z) + 3)
    }
    const { position, rotation } = camera
    const roll = p.roll ?? 0
    // Drag and some camera transitions change the pose without setting moving.
    const poseChanged =
      position.x !== p.x ||
      position.y !== p.y ||
      position.z !== p.z ||
      rotation.x !== -p.pitch ||
      rotation.y !== -p.yaw ||
      rotation.z !== roll
    // Puddles only matter with your feet near them.
    const puddles = rain && illustrated && p.y < 40
    const nextScale = resolution.sample(now, moving, poseChanged) * (puddles ? wetScale : 1)
    // The frame loop has retired the previous submission before calling draw.
    if (resizePending || nextScale !== scale) {
      size = renderSize(innerWidth, innerHeight, devicePixelRatio, nextScale)
      resizePending = false
      scale = nextScale
    }
    position.set(p.x, p.y, p.z)
    sky.position.copy(position)
    rotation.set(-p.pitch, -p.yaw, roll, 'YXZ')
    if (trees) updateStand(trees, p)
    if (!rain) mirror.dispose(uniforms)
    variant('WET', rain)
    variant('LIT', mode !== 'day')
    const photos = localOnly || !illustrated ? {} : imagery.update(p, camera, moving, !!target)
    const status = map.updateView(
      p,
      (camera.getEffectiveFOV() * rad) / 2,
      camera.aspect,
      target,
      camera,
      illustrated,
      puddles && mirror.aim(camera),
    )
    const detail = nearby(p)
    street.update(p, status.streets, status.frustum, detail, status.streetNames, illustrated)
    const roofDetails = fronts(p, illustrated ? status.facades : [], detail.signs)
    uniforms.dusk.value = Number(mode === 'sunset')
    uniforms.night.value = Number(mode === 'night')
    uniforms.wet.value = Number(rain)
    uniforms.time.value = now * 0.001
    updateDistricts(p, target)
    if (illustrated)
      lights.update(p, street.lamps, mode === 'night' || mode === 'sunset', park?.ground, detail.signs, fronts.windows)
    const nearSquare = p.y < 220 && Math.hypot(p.x - 1130, p.z + 2420) < 475
    if (nearSquare && !square) {
      square = mesh(unionPark(), material)
      scene.add(square)
    }
    if (square) square.visible = nearSquare
    const sectionCamera = options.beforeRender?.(p, status.streets)
    const cast = illustrated && !sectionCamera && mode !== 'night' && p.y < 175
    const casters = cast ? map.sunCasters(p.x, p.z) : []
    if (cast) {
      if (landmarks.geometry.boundingBox.distanceToPoint(position) < 335) casters.push(landmarks)
      for (const bridge of bridges)
        if (bridge.geometry.boundingBox.distanceToPoint(position) < 335) casters.push(bridge)
      for (const district of scenes)
        if (district.group?.visible)
          for (const o of district.group.children) if (o !== district.train) casters.push(o)
      if (roofDetails) casters.push(roofDetails)
      if (trees) casters.push(trees)
      if (nearSquare) casters.push(square)
      if (park?.group.visible) {
        casters.push(park.buildings)
        for (const art of park.art) if (art.visible) casters.push(art)
        if (showTrees) casters.push(park.shadows)
      }
    }
    sun.update(p, casters, cast, mode === 'sunset')
    glow(street, illustrated && !sectionCamera && mode === 'night' && p.y < 125)
    let finish
    if (puddles && !sectionCamera) {
      mirror.draw(uniforms, [street.paving, roofDetails], size)
      finish = () => show(camera)
    } else {
      uniforms.mirrorSize.value.set(0, 0)
      show(sectionCamera ?? camera)
    }
    return {
      ...status,
      finish,
      photos,
      pending: status.pending || (!park && loadingPark && !parkFailed && !!target?.streetView?.garden),
    }
  }
  let square,
    trees = null
  function updateStand(stand, p) {
    stand.visible = illustrated
    const trunks = stand.children[0]
    trunks.visible = p.y < 250
    if (illustrated && trunks.visible) trunks.userData.near(p)
  }
  function setTrees(batch) {
    if (trees) {
      scene.remove(trees)
      trees.traverse((o) => {
        if (o.isInstancedMesh) {
          o.geometry.dispose()
          o.material.dispose()
          o.dispose()
        }
      })
      trees = null
    }
    if (batch?.length) {
      trees = map.stand(batch)
      scene.add(trees)
    }
    invalidate()
  }
  function highlight(enabled) {
    uniforms.highlight.value = Number(enabled)
    invalidate()
  }
  function select(place, models) {
    const story = place?.height / place?.floors
    uniforms.story.value = story >= 2.4 && story <= 5.2 ? story : 0
    highlight(!!place?.highlight)
    map.select(place, models)
  }
  function setCanopy(visible) {
    showTrees = visible
    invalidate()
  }
  return {
    draw,
    setIllustrated(enabled) {
      illustrated = enabled
      map.setIllustrated(enabled)
      uniforms.geometryView.value = !enabled
      shops.visible = sky.visible = enabled
      scene.background = enabled ? null : new THREE.Color(0xe3edf2)
      invalidate()
    },
    setWalking(enabled) {
      walking = enabled
      camera.zoom = 1
      optics()
    },
    gl: renderer.getContext(),
    camera,
    scene,
    cityMaterial: material,
    landmarks,
    bridges,
    street,
    walkGrade,
    parkSurface: (i) => park?.surface[i],
    pickStation,
    modeledStair: village.modeledStair,
    tileAt: map.tileAt,
    nearbyBuildings() {
      const objects = map.nearbyBuildings()
      if (village.corner?.parent.visible) objects.push(village.corner)
      return objects
    },
    select,
    highlight,
    setTrees,
    setCanopy,
    ground: (x, z) => park?.ground(x, z) || 0,
  }
}
