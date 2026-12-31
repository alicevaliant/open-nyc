import { Box3, Frustum, Matrix4 } from 'three'

// A tile can span the whole screen while most of its buildings are behind
// the camera. Bound the actual vertices, not just the roof's anchor point.
function bounds(geometry, ranges) {
  const pos = geometry.attributes.position
  const idx = geometry.userData.original || geometry.index.array
  const boxes = []
  for (let i = 1; i < ranges.length; i++) {
    const box = new Box3()
    for (let j = ranges[i - 1]; j < ranges[i]; j++) {
      const k = idx[j] * 3,
        p = pos.array
      const x = p[k],
        y = p[k + 1],
        z = p[k + 2]
      box.min.x = Math.min(box.min.x, x)
      box.max.x = Math.max(box.max.x, x)
      box.min.y = Math.min(box.min.y, y)
      box.max.y = Math.max(box.max.y, y)
      box.min.z = Math.min(box.min.z, z)
      box.max.z = Math.max(box.max.z, z)
    }
    boxes.push(box)
  }
  return boxes
}

export function districts(object, ranges, surfaceEnd = 0) {
  if (!ranges) return
  object.material = [object.material]
  const g = object.geometry
  let boxes, version
  function refresh() {
    if (version !== g.attributes.position.version) {
      boxes = bounds(g, ranges)
      version = g.attributes.position.version
    }
  }
  // The flight ray can span several tiles. Intersect only districts in
  // the live draw groups; never bring back a hidden or masked building.
  object.userData.pickGroups = (ray) => {
    refresh()
    const hits = []
    let j = 0
    for (const { start, count, materialIndex } of g.groups) {
      while (ranges[j] < start) j++
      for (; j < boxes.length && ranges[j] < start + count; j++) {
        if (ray.intersectsBox(boxes[j]))
          hits.push({ start: ranges[j], count: ranges[j + 1] - ranges[j], materialIndex })
      }
    }
    return hits
  }
  object.userData.blockers = (shadows, eye) => {
    refresh()
    for (let i = 0; i < boxes.length; i++) {
      if (ranges[i] >= surfaceEnd && boxes[i].distanceToPoint(eye) <= shadows.reach)
        shadows.add(g, ranges[i], ranges[i + 1])
    }
  }
  // Drawing a subset leaves the collision and selection indices intact.
  object.userData.cull = (frustum, shadows) => {
    refresh()
    g.clearGroups()
    let start = 0
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i]
      if (frustum.intersectsBox(box) && !shadows?.hidden?.(box)) continue
      if (ranges[i] > start) g.addGroup(start, ranges[i] - start, 0)
      start = ranges[i + 1]
    }
    if (start < g.index.count) g.addGroup(start, g.index.count - start, 0)
  }
}

export function cameraFrustum() {
  const frustum = new Frustum(),
    matrix = new Matrix4()
  return (camera) => {
    camera.updateMatrixWorld()
    return frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
  }
}
