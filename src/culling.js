import { Box3, Frustum, Matrix4 } from 'three'

// A tile can span the whole screen while most of its buildings are behind
// the camera. Bound the actual vertices, not just the roof's anchor point.
function bounds(geometry, ranges) {
  const p = geometry.attributes.position.array
  const idx = geometry.userData.original || geometry.index.array
  function span(start, end) {
    const box = new Box3()
    for (let j = start; j < end; j++) {
      const k = idx[j] * 3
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
    return box
  }

  // Partition gives dense studies a district of their own. Split only the
  // model, never its placeholder walls, a neighbouring BIN or a road.
  const { studies, buildings } = geometry.userData
  const models = new Map()
  for (const study of studies ?? []) models.set(buildings[study.slot + 2], study)
  const boxes = [],
    parts = []
  const stride = 256 * 3
  for (let i = 0; i + 1 < ranges.length; i++) {
    const start = ranges[i],
      end = ranges[i + 1]
    const study = models.get(start)
    if (!study || buildings[study.slot + 3] !== end || end - start - study.count < 2 * stride) {
      boxes.push(span(start, end))
      continue
    }
    const split = start + study.count
    const box = span(start, split)
    const chunks = []
    for (let j = split; j < end; j += stride) {
      const stop = Math.min(end, j + stride)
      const chunk = span(j, stop)
      // Keep the original district bounds for blockers and occlusion. Allow
      // for float32 camera rounding at the new, finer frustum edges only.
      box.union(chunk)
      chunks.push({ start: j, end: stop, box: chunk.expandByScalar(0.01) })
    }
    boxes.push(box)
    parts[i] = { slot: study.slot, chunks }
  }
  return { boxes, parts }
}

export function districts(object, ranges, surfaceEnd = 0) {
  if (!ranges) return
  object.material = [object.material]
  const g = object.geometry
  let boxes, parts, version
  function refresh() {
    if (version !== g.attributes.position.version) {
      const next = bounds(g, ranges)
      boxes = next.boxes
      parts = next.parts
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
      // Several live groups can now intersect the same study district.
      while (ranges[j + 1] <= start) j++
      for (let i = j; i < boxes.length && ranges[i] < start + count; i++) {
        if (!ray.intersectsBox(boxes[i])) continue
        const from = Math.max(start, ranges[i])
        const to = Math.min(start + count, ranges[i + 1])
        hits.push({ start: from, count: to - from, materialIndex })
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
      if (!frustum.intersectsBox(box) || shadows?.hidden?.(box)) {
        if (ranges[i] > start) g.addGroup(start, ranges[i] - start, 0)
        start = ranges[i + 1]
        continue
      }
      const model = parts[i]
      if (!model || g.userData.maskedModels?.has(model.slot)) continue
      for (const chunk of model.chunks) {
        if (frustum.intersectsBox(chunk.box)) continue
        if (chunk.start > start) g.addGroup(start, chunk.start - start, 0)
        start = chunk.end
      }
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
