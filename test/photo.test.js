import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3 } from 'three'
import { darkroom } from '../src/develop.js'
import { lit } from '../src/lit.js'
import { still } from '../src/still.js'

// Record submissions without a graphics context. No scene or camera changes may survive a yield.
function setup() {
  const size = { width: 80, height: 64 }
  const camera = new PerspectiveCamera(45, 1.5)
  const material = new ShaderMaterial({ fragmentShader: '#ifdef PLATE\n#endif' })
  const mesh = new Mesh(undefined, material),
    hidden = new Mesh()
  const scene = new Scene().add(mesh, hidden)
  const targets = new Set()
  const skies = new Set()
  const sheets = new Set()
  const renderer = {
    domElement: size,
    autoClear: true,
    alpha: 1,
    mipmaps: 0,
    getClearAlpha() {
      return this.alpha
    },
    setClearAlpha(a) {
      this.alpha = a
    },
    setRenderTarget(t) {
      this.target = t
      if (!t || targets.has(t)) return
      targets.add(t)
      t.addEventListener('dispose', () => targets.delete(t))
    },
    clear() {},
    render(frame) {
      if (frame !== scene) {
        const { material, geometry } = frame.children[0]
        for (const part of [material, geometry]) {
          if (sheets.has(part)) continue
          sheets.add(part)
          part.addEventListener('dispose', () => sheets.delete(part))
        }
      }
      const sky = frame.children[0]?.material.uniforms?.heaven?.value
      if (sky && !skies.has(sky)) {
        skies.add(sky)
        sky.addEventListener('dispose', () => skies.delete(sky))
      }
      if (this.target?.texture.generateMipmaps) this.mipmaps++
    },
  }
  const options = {
    camera,
    size,
    count: 1,
    lamps: [],
    sun: new Vector3(1, 1, 1).normalize(),
    daytime: { toSun: { value: new Vector3() }, wet: { value: 0 } },
    pace: { room: (_, most) => most },
  }
  function check() {
    assert.ok(!renderer.target && renderer.autoClear && renderer.alpha === 1)
    assert.ok(mesh.material === material && mesh.visible && hidden.visible)
    assert.ok(camera.view === null && camera.aspect === 1.5)
  }
  return { renderer, scene, options, targets, skies, sheets, check }
}

test('a new drawing cannot print the previous view or a partial exposure', () => {
  const {
    renderer,
    scene,
    options: { camera, size },
    targets,
    check,
  } = setup()
  const large = still(renderer, scene)
  large.begin(size)
  const piece = { x: 0, y: 0, width: 40, height: 64 }
  large.expose(camera, piece, 0, 0)
  check()
  assert.equal(large.show(), false)
  large.expose(camera, { ...piece, x: 40 }, 0, 0)
  assert.equal(large.show(), true)
  large.cancel()
  assert.equal(large.show(), false)
  large.begin(size)
  assert.equal(large.show(), false)
  assert.equal(targets.size, 2)
  large.release()
  assert.equal(targets.size, 0)
})

test('a photograph replaces an interrupted one, and blurs the surroundings only after each bounce', () => {
  const { renderer, scene, options, targets, sheets, check } = setup()
  const photo = lit(renderer, scene)
  const first = photo.develop(options)
  assert.equal(first.next().value[0], 'plate')
  check()
  const next = photo.develop(options)
  assert.equal(first.next().done, true)
  for (const [kind] of next) {
    check()
    if (kind !== 'show') assert.equal(photo.show(), false)
  }
  assert.equal(renderer.mipmaps, 2)
  assert.equal(photo.show(), true)
  const third = photo.develop(options)
  assert.equal(photo.show(), false)
  third.next()
  photo.release()
  assert.equal(third.next().done, true)
  assert.equal(sheets.size, 0)
  assert.equal(photo.show(), false)
  assert.equal(targets.size, 0)
})

test('lighting reuses the sky across views, but never across different weather', () => {
  const { renderer, scene, options, skies } = setup()
  const photo = lit(renderer, scene)
  const sample = () => {
    for (const [kind] of photo.develop(options)) if (kind === 'around') break
    assert.equal(skies.size, 1)
    return [...skies][0]
  }
  const dry = sample()
  options.camera.position.x += 12
  assert.ok(sample() === dry)
  options.daytime.wet.value = 1
  assert.ok(sample() !== dry)
  photo.release()
  assert.equal(skies.size, 0)
})

test('a failed plate restores the live scene, camera and clear state', () => {
  const { renderer, scene, options, check } = setup()
  const photo = lit(renderer, scene)
  renderer.render = () => {
    throw new Error('interrupted')
  }
  assert.throws(() => photo.develop(options).next(), /interrupted/)
  check()
  assert.equal(photo.show(), false)
  photo.release()
})

test('wet High finishes exactly once, leaves the camera alone, and releases on a grade change', (t) => {
  const {
    renderer,
    scene,
    options: { camera },
    targets,
    check,
  } = setup()
  Object.assign(globalThis, { innerWidth: 40, innerHeight: 32, devicePixelRatio: 1 })
  t.after(() => {
    delete globalThis.innerWidth
    delete globalThis.innerHeight
    delete globalThis.devicePixelRatio
  })
  renderer.capabilities = { maxTextureSize: 2048 }
  renderer.extensions = { has: () => true }
  let reflections = 0
  const mirror = {
    aim(eye) {
      assert.ok(eye !== camera && eye.view.enabled)
    },
    draw() {
      reflections++
    },
  }
  const uniforms = { mirrorFrom: { value: new Vector3() } }
  const room = darkroom({ renderer, scene, mirror, uniforms })
  const progress = []
  const begin = () => room.develop('drawn', { camera, puddles: true }, (n) => progress.push(n))
  begin()(16)
  room.cancel()
  assert.equal(room.show(), false)
  let step = begin()
  for (let i = 0; step && i < 100; i++) {
    assert.equal(step.idle, true)
    step = step(16)
    check()
  }
  assert.equal(step, undefined)
  assert.equal(reflections, 8)
  assert.equal(progress.filter((n) => n === 1).length, 1)
  assert.equal(progress.at(-1), 1)
  assert.equal(room.show(), true)
  // The photographic shadow atlas does not fit; retain no High targets.
  assert.equal(
    room.develop('lit', { camera }, () => {}),
    undefined,
  )
  assert.equal(targets.size, 0)
  assert.equal(room.show(), false)
  room.release()
})
