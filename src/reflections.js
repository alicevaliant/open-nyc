import { LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, SRGBColorSpace, Vector3, Vector4, WebGLRenderTarget } from 'three'

// After rain a street is a mirror. Draw the lit city once from beneath the
// pavement, at half size, and let the pavement look itself up in that picture
// (wet.js). What shows in a puddle is the actual sign across the road.
// The mirror sits a few centimetres above the highest flagstone, so a reflection
// starts inside whatever stands on the street and never leaves a gap under it.
export const level = -0.655
const share = 0.5
// Both pictures together stay inside the pixel budget one picture has to itself.
export const wetScale = 1 / Math.hypot(1, share)

export function reflections(renderer, scene) {
  const eye = new PerspectiveCamera()
  eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false
  const flip = new Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * level, 0, 0, 1, 0, 0, 0, 0, 1)
  const plane = new Plane(),
    up = new Vector3(0, 1, 0),
    origin = new Vector3(0, level, 0),
    cut = new Vector4(),
    corner = new Vector4()
  let target
  function aim(camera) {
    camera.updateMatrixWorld()
    eye.matrixWorld.multiplyMatrices(flip, camera.matrixWorld)
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert()
    eye.projectionMatrix.copy(camera.projectionMatrix)
    return eye
  }
  // Lengyel's oblique near plane: nothing at or below the pavement is drawn.
  function clip() {
    const e = eye.projectionMatrix.elements
    plane.setFromNormalAndCoplanarPoint(up, origin).applyMatrix4(eye.matrixWorldInverse)
    cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    corner.set(
      (Math.sign(cut.x) + e[8]) / e[0],
      (Math.sign(cut.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14],
    )
    cut.multiplyScalar(2 / cut.dot(corner))
    e[2] = cut.x
    e[6] = cut.y
    e[10] = cut.z + 1
    e[14] = cut.w
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  }
  // Culling needs the plain mirrored view, so aim() comes first and draw() last.
  function draw(uniforms, hidden, { width, height }, scale = share) {
    const w = Math.max(1, Math.round(width * scale)),
      h = Math.max(1, Math.round(height * scale))
    if (!target) {
      target = new WebGLRenderTarget(w, h, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true })
      // The painted signs encode for the screen. Without this flag three.js hands
      // a texture linear values and every sign comes back too dark.
      target.isXRRenderTarget = true
      target.texture.colorSpace = SRGBColorSpace
    } else if (target.width !== w || target.height !== h) target.setSize(w, h)
    clip()
    const shown = hidden.filter((o) => o?.visible)
    for (const o of shown) o.visible = false
    uniforms.mirrorMap.value = null
    uniforms.mirrorSize.value.set(0, 0)
    renderer.setRenderTarget(target)
    renderer.render(scene, eye)
    renderer.setRenderTarget(null)
    for (const o of shown) o.visible = true
    uniforms.mirrorMap.value = target.texture
    uniforms.mirrorSize.value.set(1 / width, 1 / height)
  }
  function dispose(uniforms) {
    if (!target) return
    uniforms.mirrorMap.value = null
    uniforms.mirrorSize.value.set(0, 0)
    target.dispose()
    target = null
  }
  return { aim, draw, dispose }
}
