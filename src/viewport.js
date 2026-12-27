import * as THREE from 'three'
import { Batch } from './tiles.js'
import { harbor } from './landmarks.js'
import { stream, mesh } from './world.js'
import { aerial } from './aerial.js'
import { paint } from './paint.js'
import { buildPark } from './park.js'
import { streetFronts } from './fronts.js'
import { streets } from './streets.js'
import { pixelRatio } from './budget.js'
import { rad } from './geo.js'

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
  const { sky, material, uniforms, coverage } = paint(imagery)
  const landmarks = mesh(harbor(new Batch()), material)
  scene.add(sky, landmarks)
  const fronts = streetFronts(scene, material, mesh)
  const street = streets(scene, material, mesh)
  const map = stream(scene, material, invalidate, localOnly)
  let park,
    loadingPark = false,
    showTrees = true
  function requestPark() {
    loadingPark = true
    buildPark(material, Math.min(2048, renderer.capabilities.maxTextureSize))
      .then((model) => {
        park = model
        park.canopy.visible = showTrees
        scene.add(park.group)
        map.setGround(park.ground)
        invalidate()
      })
      .catch((error) => console.warn('Park relief unavailable', error))
  }
  let resizePending = false,
    walking = false
  function optics() {
    camera.near = walking ? 0.14 : (options.near ?? 2)
    camera.aspect = innerWidth / innerHeight
    camera.fov = walking
      ? Math.max(60, Math.min(80, 70 / camera.aspect))
      : (options.fov?.(camera.aspect) ?? Math.max(43, Math.min(71, 52 / camera.aspect)))
    camera.updateProjectionMatrix()
  }
  function resize() {
    optics()
    resizePending = true
    canvas.style.width = `${innerWidth}px`
    canvas.style.height = `${innerHeight}px`
    invalidate()
  }
  addEventListener('resize', resize)
  resize()
  function draw(p, now, target, mode, moving) {
    // Only reallocate the drawing buffer when the previous frame is done.
    if (resizePending) {
      const ratio = pixelRatio(innerWidth, innerHeight, devicePixelRatio)
      const width = Math.max(1, Math.floor(innerWidth * ratio))
      const height = Math.max(1, Math.floor(innerHeight * ratio))
      if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
      resizePending = false
    }
    if (!loadingPark && [p, target].some((t) => t && Math.hypot(t.x - 3231, t.z + 7628) < 5400))
      requestPark()
    if (park) {
      park.update(p)
      if (!walking && options.clampGround !== false) p.y = Math.max(p.y, park.ground(p.x, p.z) + 3)
    }
    camera.position.set(p.x, p.y, p.z)
    sky.position.copy(camera.position)
    camera.rotation.set(-p.pitch, -p.yaw, p.roll ?? 0, 'YXZ')
    const photos = localOnly ? {} : imagery.update(p, camera, moving, !!target)
    const status = map.updateView(p, (camera.fov * rad) / 2, camera.aspect, target, camera)
    street.update(p, status.streets)
    fronts(p, status.facades)
    coverage.update(status.loaded)
    uniforms.dusk.value = Number(mode === 'sunset')
    uniforms.night.value = Number(mode === 'night')
    uniforms.time.value = now * 0.001
    renderer.render(scene, camera)
    return { ...status, photos }
  }
  let trees = null
  function setTrees(batch) {
    if (trees) {
      scene.remove(trees)
      trees.geometry.dispose()
      trees = null
    }
    if (batch?.index.length) {
      trees = mesh(batch, material)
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
    if (park) park.canopy.visible = visible
    invalidate()
  }
  return {
    draw,
    setWalking(enabled) {
      walking = enabled
      optics()
    },
    gl: renderer.getContext(),
    camera,
    scene,
    landmarks,
    street,
    tileAt: map.tileAt,
    select,
    highlight,
    setTrees,
    setCanopy,
    ground: (x, z) => park?.ground(x, z) || 0,
  }
}
