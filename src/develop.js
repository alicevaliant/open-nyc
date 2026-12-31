import * as THREE from 'three'
import { pixelBudget } from './budget.js'
import { pacer } from './pace.js'
import { still, stillSize, patches, nudge } from './still.js'
import { lit, squares } from './lit.js'

// Loaded only when a still is requested. Keep one set of render targets, never both.
export function darkroom({ renderer, scene, mirror, uniforms, map, street, lights }) {
  const pace = pacer()
  let engine, kind
  function release() {
    engine?.release()
    engine = kind = undefined
  }
  function* redraw(frame, size, report) {
    const { camera, puddles, hidden } = frame
    const eye = camera.clone()
    const times = 8
    const plate = engine.begin(size),
      all = size.width * size.height
    yield ['begin', 1]
    for (let i = 0; i < times; i++) {
      const [dx, dy] = nudge(i)
      if (puddles) {
        const { width, height } = size
        eye.setViewOffset(width, height, dx, dy, width, height)
        mirror.aim(eye)
        mirror.draw(uniforms, hidden, size, Math.min(0.5, Math.sqrt(pixelBudget / (width * height))))
        eye.clearViewOffset()
        yield ['mirror', 1]
      }
      let area = 0
      for (const piece of patches(size.width, size.height, plate, () =>
        pace.room('draw', pixelBudget),
      )) {
        uniforms.mirrorFrom.value.set(piece.x, size.height - piece.y - piece.height)
        engine.expose(eye, piece, dx, dy)
        area += piece.width * piece.height
        report(Math.min(0.999, (i + area / all) / times))
        yield ['draw', piece.width * piece.height]
      }
      engine.show()
      yield ['show', 1]
    }
    report(1)
  }
  const suns = { day: new THREE.Vector3(-0.86, 1, 0.51), sunset: new THREE.Vector3(-0.952, 0.25, 0.306) }
  function* photograph(frame, size, report) {
    const { camera, p, status, detail, mode, ground } = frame
    const { frustum } = status
    const reach = squares(p.y).sun[2] * 1.7
    const around = {
      intersectsBox: (box) => frustum.intersectsBox(box) || box.distanceToPoint(camera.position) < reach,
    }
    map.surround(around, camera)
    street.update(p, status.streets, around, detail, status.streetNames, true)
    yield* engine.develop({
      camera,
      sun: (suns[mode] ?? suns.day).clone().normalize(),
      lamps:
        mode === 'night'
          ? [
              ...(street.lamps ?? []).map(({ x, z }) => ({ x, y: 6.5, z })),
              ...lights.heads(p, 95, ground).map((o) => ({ ...o, globe: true })),
            ]
          : null,
      pace,
      daytime: uniforms,
      size,
      report,
    })
  }

  function develop(next, frame, report) {
    if (next !== kind) {
      release()
      kind = next
      engine = kind === 'lit' ? lit(renderer, scene) : still(renderer, scene)
    }
    if (!engine.supported()) return
    const size = stillSize(
      innerWidth,
      innerHeight,
      devicePixelRatio,
      Math.min(4096, renderer.capabilities.maxTextureSize),
    )
    const expose = kind === 'lit' ? photograph : redraw
    const work = expose(frame, size, report)
    pace.reset()
    let begun = false
    const step = (took) => {
      if (begun) pace.learn(took)
      begun = true
      for (;;) {
        const { done, value } = work.next()
        if (done) return
        if (pace.spend(...value)) return step
      }
    }
    step.idle = true
    return step
  }
  return { develop, release, cancel: () => engine?.cancel(), show: () => engine?.show() }
}
