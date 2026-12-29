import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, Mesh, Object3D, PerspectiveCamera, Scene, Vector2, Vector3, Vector4 } from 'three'
import { reflections, level, wetScale } from '../src/reflections.js'
import { pixelBudget } from '../src/budget.js'
import { renderSize } from '../src/resolution.js'
import { halos } from '../src/halos.js'
import { fixture } from '../src/curbside.js'
import { vehicle } from '../src/vehicles.js'
import { streets } from '../src/streets.js'
import { layout, fleet } from '../src/road-layout.js'
import { farLights } from '../src/far-lights.js'
import { Batch } from '../src/tiles.js'
import { paint } from '../src/paint.js'
import { aerial } from '../src/aerial.js'

function view() {
  const camera = new PerspectiveCamera(68, 1.6, 0.14, 10000)
  camera.position.set(1586, 1.02, -5010)
  camera.rotation.set(-0.12, -0.51, 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}
function stage() {
  const calls = []
  const renderer = {
    setRenderTarget: (t) => calls.push(['target', t]),
    render: (scene, camera) =>
      calls.push(['render', camera, scene.children.filter((o) => o.visible).length]),
  }
  const uniforms = { mirrorMap: { value: null }, mirrorSize: { value: new Vector2() } }
  return { calls, renderer, uniforms, scene: new Scene() }
}

test('the mirrored eye sees a sign exactly where the pavement should show it', () => {
  const { renderer, scene } = stage()
  const camera = view(),
    eye = reflections(renderer, scene).aim(camera)
  for (const [x, y, z] of [[1600, 9, -5040], [1579, 0.4, -5031], [1622, 61, -5090]]) {
    const image = new Vector3(x, 2 * level - y, z).project(camera),
      seen = new Vector3(x, y, z).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix)
    assert.ok(image.distanceTo(seen) < 1e-4, `${x},${y},${z}`)
  }
})

test('nothing below the pavement reaches the puddles, and hidden layers come back', () => {
  const { calls, renderer, scene, uniforms } = stage()
  const paving = new Object3D(),
    away = new Object3D(),
    street = new Object3D()
  away.visible = false
  scene.add(paving, away, street)
  const mirror = reflections(renderer, scene),
    eye = mirror.aim(view())
  mirror.draw(uniforms, [paving, away, undefined], { width: 1200, height: 750 })
  const [bind, render, unbind] = calls
  assert.equal(render[2], 1, 'only the street is drawn into the mirror')
  assert.deepEqual([paving.visible, away.visible, street.visible], [true, false, true])
  assert.deepEqual([bind[1].width, bind[1].height, unbind[1]], [600, 375, null])
  const depth = (y) => {
    const c = new Vector4(1600, y, -5040, 1).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix)
    return c.z + c.w
  }
  assert.ok(depth(level + 0.05) > 0 && depth(level - 0.05) < 0)
  assert.equal(uniforms.mirrorMap.value, bind[1].texture)
  mirror.dispose(uniforms)
  assert.deepEqual([uniforms.mirrorMap.value, uniforms.mirrorSize.value.x], [null, 0])
})

test('the street and its reflection share one pixel budget', () => {
  for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 3], [3440, 1440, 1], [3840, 2160, 2]]) {
    const { calls, renderer, scene, uniforms } = stage(),
      size = renderSize(w, h, dpr, wetScale)
    const mirror = reflections(renderer, scene)
    mirror.aim(view())
    mirror.draw(uniforms, [], size)
    const target = calls[0][1]
    assert.ok(size.width * size.height + target.width * target.height <= pixelBudget * 1.002, `${w}x${h}`)
  }
})

test('halos sit on the lit lens of each lamp and signal', () => {
  const scene = new Scene(),
    show = halos(scene, { night: { value: 1 }, wet: { value: 0 } })
  const glow = scene.children[0]
  // Lens height and reach, measured from the fixtures rather than repeated here.
  function lens(type, colour) {
    const m = new Batch()
    fixture(m, type)
    const at = []
    for (let i = 0; i < m.pos.length; i += 3)
      if (((m.colors[i] << 16) | (m.colors[i + 1] << 8) | m.colors[i + 2]) === colour)
        at.push([m.pos[i + 1], m.pos[i + 2]])
    const mid = (k) => (Math.min(...at.map((p) => p[k])) + Math.max(...at.map((p) => p[k]))) / 2
    return [mid(0), mid(1)]
  }
  show({ lamps: [{ x: 10, z: 20 }], signals: [{ type: 'red', x: 5, y: -0.68, z: 7, rotation: 0 }] }, true)
  assert.equal(glow.geometry.instanceCount, 2)
  const [lamp, signal] = [0, 1].map((i) => [...glow.geometry.attributes.at.array.slice(4 * i, 4 * i + 4)])
  assert.ok(Math.abs(lamp[1] - (lens('lamp', 0xffefba)[0] - 0.68)) < 0.09)
  const [h, reach] = lens('red', 0xff2020)
  assert.ok(Math.abs(signal[1] - (h - 0.68)) < 0.02 && Math.abs(signal[2] - (7 + reach)) < 0.02)
  show({ lamps: [{ x: 1, z: 1 }] }, false)
  assert.equal(glow.visible, false)
  show({ lamps: Array.from({ length: 400 }, (_, i) => ({ x: i, z: 0 })), signals: [] }, true)
  assert.equal(glow.geometry.instanceCount, 192)
})

test('a cab on duty glows at its roof light, which keeps its daytime cream', () => {
  const m = new Batch()
  vehicle(m, 'taxi')
  const lit = [],
    cream = (i) => (m.colors[i] * m.detail[i + 1]) / 255
  for (let i = 0; i < m.pos.length; i += 3)
    if (m.pos[i + 1] > 1.47 && m.detail[i + 1] > 1.34) lit.push(i)
  assert.equal(lit.length, 32)
  // Facets still read by day: the product of tint and light, as before.
  const sides = lit.map(cream)
  assert.ok(Math.min(...sides) > 0.8 && Math.max(...sides) < 1.16 && Math.max(...sides) - Math.min(...sides) > 0.25)
  const heights = lit.map((i) => m.pos[i + 1]),
    middle = (Math.min(...heights) + Math.max(...heights)) / 2
  const tiles = [[-110, -110, 110, 110, 10, 0]],
    p = { x: 0, y: 1, z: 0 }
  const street = streets(new Scene(), undefined, ({ position }) =>
    new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3))),
  )
  street.update(p, tiles)
  const cabs = layout(tiles, p).items.filter(({ type }) => fleet[type]?.[0] === 'taxi')
  assert.ok(cabs.length > 0)
  assert.equal(street.cabs.length, cabs.length)
  for (const [i, { x, y, z }] of cabs.entries()) {
    const at = street.cabs[i]
    assert.ok(at.x === x && at.z === z && Math.abs(at.y - y - middle) < 0.01)
  }
})

test('far windows and lamp pools exist only after dark, and no light is a texture or a loop', () => {
  const { material } = paint(aerial(() => {}, true)),
    code = material.fragmentShader
  assert.ok(code.includes(farLights))
  // Everything new sits between #ifdef LIT and #endif, so a day view compiles none of it.
  const day = code.replace(/#ifdef LIT[\s\S]*?#endif/g, '')
  assert.equal(material.defines.LIT, undefined)
  assert.doesNotMatch(day, /farWindows|lampPools|lowSun|lampRoom/)
  assert.doesNotMatch(farLights.replace(/\/\/.*$/gm, ''), /texture|\bfor\b|\bwhile\b|dFdx|dFdy|fwidth/)
})

test('a dry street never samples the mirror, and drawn buildings are never fogged', () => {
  const images = aerial(() => {}, true),
    { material, sky, uniforms } = paint(images)
  assert.equal(uniforms.mirrorSize.value.x, 0)
  const code = material.fragmentShader,
    gate = code.lastIndexOf('#ifdef WET'),
    end = code.indexOf('#endif', gate)
  // Without the define neither the sampler nor the lookups exist.
  assert.equal(material.defines.WET, undefined)
  assert.ok(gate > 0 && end > gate)
  assert.equal(code.split('textureLod(mirrorMap').length - 1, 3)
  assert.equal(code.slice(gate, end).split('textureLod(mirrorMap').length - 1, 3)
  assert.match(code, /#ifdef WET\s+uniform sampler2D mirrorMap/)
  // Geometry view returns before any of it.
  assert.ok(code.indexOf('if(geometryView)') < gate)
  assert.match(sky.material.fragmentShader, /wet>0\./)
  assert.equal(code.slice(code.indexOf('void main'), gate).includes('wet'), false)
})

test('After rain is offered beside Night, with an icon', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'),
    icons = readFileSync(new URL('../src/icons.js', import.meta.url), 'utf8')
  assert.match(html, /data-mode="night"[^\n]*\n\s*<button data-mode="rain"><i data-icon="rain"><\/i>After rain</)
  assert.match(icons, /\brain: 'M/)
})
