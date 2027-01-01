import * as THREE from 'three'
import { prepareTrees } from './branches.js'
import { Batch } from './tiles.js'
import { crossings } from './bridges.js'
import { districtScenes } from './district-scenes.js'
import { harbor } from './landmarks.js'
import { stream, mesh } from './world.js'
import { aerial } from './aerial.js'
import { paint } from './paint.js'
import { genericSign } from './storefronts.js'
import cellIndex from 'virtual:city'
import { detailWindow } from './detail-cells.js'
import { shopfronts } from './shopfronts.js'
import { unionPark } from './union-park.js'
import { buildPark, parkTrails } from './park.js'
import { streetFronts } from './fronts.js'
import { streets } from './streets.js'
import { adaptiveResolution, renderSize } from './resolution.js'
import { grades } from './grades.js'
import { pixelRatio } from './budget.js'
import { sizer } from './pace.js'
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
  scene.onBeforeRender = prepareTrees
  const camera = new THREE.PerspectiveCamera(44, 1, options.near ?? 2, 10000)
  const imagery = aerial(invalidate, localOnly)
  const { sky, material, uniforms, lights, sun } = paint(imagery)
  uniforms.treeDetail = { value: 1 }
  uniforms.treeView = { value: camera.position }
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
  const districts = districtScenes(scene, material, mesh, { lights, map, updateStand })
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
    opening = false,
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
  let grade = grades.standard,
    room,
    loading,
    loadFailed = false
  const ease = sizer()
  let refine,
    tries = 0
  function setGrade(name) {
    if (grades[name] === grade) return
    grade = grades[name]
    resizePending = true
    resolution.resetCadence()
    if (grade.still && !loading) {
      loading = import('./develop.js')
        .then(({ darkroom }) => {
          room = darkroom({ renderer, scene, mirror, uniforms, map, street, lights })
        })
        .catch((error) => {
          loadFailed = true
          console.warn('Still rendering unavailable', error)
        })
        .finally(() => {
          if (grade.still) invalidate()
        })
    }
    invalidate()
  }
  let previousGrade = grade
  function draw(p, now, target, mode, moving, spent) {
    // Wait for the last fence before recycling targets, even on a grade change.
    if (previousGrade !== grade || !illustrated) room?.release()
    else room?.cancel()
    previousGrade = grade
    uniforms.treeDetail.value = grade.leaves
    uniforms.mirrorFrom.value.set(0, 0)
    if (spent && size) ease.learn(spent, size.width * size.height)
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
    const puddles = rain && illustrated && p.y < 40 && grade.reflections
    const wet = puddles ? wetScale : 1
    const full =
      innerWidth *
      innerHeight *
      (wet * pixelRatio(innerWidth, innerHeight, devicePixelRatio, grade.pixels)) ** 2
    const resting = !moving && !poseChanged
    const steady = resolution.sample(now, moving, poseChanged)
    position.set(p.x, p.y, p.z)
    sky.position.copy(position)
    rotation.set(-p.pitch, -p.yaw, roll, 'YXZ')
    if (trees) updateStand(trees, p)
    if (!puddles) mirror.dispose(uniforms)
    variant('WET', rain && grade.reflections)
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
    // Drawing every intermediate skyline at rest quality starves the next
    // tile on slow devices. Use the existing frame budget only during the
    // initial fill. The first view, and the completed street, stay sharp.
    const filling = opening && walking && resting && status.pending
    let eased
    if (!resting) eased = Math.min(steady, ease.scale(full, 40))
    else if (filling) eased = Math.max(0.68, ease.scale(full, 120))
    else if (opening && walking) eased = 1 // restore the pre-fill resolution
    else eased = ease.rest(full)
    opening &&= walking && status.pending
    const nextScale = eased * wet
    clearTimeout(refine)
    if (!resting || filling) tries = 0
    // Keep the sharp final frame even when a drag ends without another input event.
    if (!filling && !moving && eased < 1 && tries++ < 6) refine = setTimeout(invalidate, resting ? 30 : 140)
    // The frame loop has retired the previous submission before calling draw.
    if (resizePending || nextScale !== scale) {
      size = renderSize(innerWidth, innerHeight, devicePixelRatio, nextScale, grade.pixels)
      resizePending = false
      scale = nextScale
    }
    const detail = nearby(p)
    street.update(p, status.streets, status.frustum, detail, status.streetNames, illustrated)
    const roofDetails = fronts(p, illustrated ? status.facades : [], detail.signs)
    uniforms.dusk.value = Number(mode === 'sunset')
    uniforms.night.value = Number(mode === 'night')
    uniforms.wet.value = Number(rain)
    uniforms.time.value = now * 0.001
    districts.update(p, target, illustrated)
    if (illustrated)
      lights.update(
        p,
        street.lamps,
        mode === 'night' || mode === 'sunset',
        park?.ground,
        detail.signs,
        fronts.windows,
      )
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
      districts.addCasters(casters)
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
      develop:
        grade.still && illustrated && !sectionCamera && (room || loadFailed)
          ? (report) =>
              room?.develop(
                grade.still,
                {
                  camera,
                  p,
                  status,
                  detail,
                  mode,
                  ground: park?.ground,
                  puddles,
                  hidden: [street.paving, roofDetails],
                },
                report,
              )
          : null,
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
  let inspecting = false,
    addressHighlight = false,
    storyHeight = 0
  function highlight(enabled) {
    addressHighlight = enabled
    uniforms.highlight.value = Number(inspecting || enabled)
    invalidate()
  }
  function select(place, models) {
    const story = place?.height / place?.floors
    storyHeight = story >= 2.4 && story <= 5.2 ? story : 0
    uniforms.story.value = inspecting ? 0 : storyHeight
    highlight(!!place?.highlight)
    map.select(place, models)
  }
  function setCanopy(visible) {
    showTrees = visible
    invalidate()
  }
  return {
    // On a cold street opening there is no previous view to keep drawing.
    // Admit one tile per frame as usual, and mount the authored walking
    // surfaces before testing the landing. Leave flight-only work until ascent.
    prepareStreet(target) {
      opening = true
      const pending = map.prepareStreet(target)
      districts.update(target, null, illustrated)
      return pending
    },
    draw,
    setGrade,
    print: () => (room?.show() ? canvas : null),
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
    renderInfo: renderer.info.render,
    camera,
    scene,
    cityMaterial: material,
    landmarks,
    bridges,
    street,
    walkGrade(x, z, h, previous) {
      return districts.walkGrade(x, z, h, previous, illustrated, park)
    },
    parkSurface: (i) => park?.surface[i],
    pickStation: districts.pickStation,
    modeledStair: districts.modeledStair,
    tileAt: map.tileAt,
    studyFor: map.studyFor,
    inspect(hit) {
      inspecting = !!hit
      uniforms.story.value = inspecting ? 0 : storyHeight
      highlight(addressHighlight)
      districts.inspect(hit)
    },
    nearbyBuildings: districts.nearbyBuildings,
    select,
    highlight,
    setTrees,
    setCanopy,
    ground: (x, z) => park?.ground(x, z) || 0,
  }
}
