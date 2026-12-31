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

// Match Three's positive corner and arithmetic order, including on a plane.
// Swapping the endpoints gives the negative corner for the batch test.
function outside({ normal, constant }, min, max) {
  const x = normal.x * (normal.x > 0 ? max.x : min.x)
  const y = normal.y * (normal.y > 0 ? max.y : min.y)
  const z = normal.z * (normal.z > 0 ? max.z : min.z)
  return x + y + z + constant < 0
}

function intersects(planes, box) {
  for (let i = 0; i < planes.length; i++) {
    if (outside(planes[i], box.min, box.max)) return false
  }
  return true
}

export function districts(object, ranges, surfaceEnd = 0) {
  if (!ranges) return
  object.material = [object.material]
  const g = object.geometry
  let boxes, parts, version
  const batch = new Box3()
  const active = []
  const firstBuilding = ranges.findIndex((start) => start >= surfaceEnd)
  function refresh() {
    if (version !== g.attributes.position.version) {
      const next = bounds(g, ranges)
      boxes = next.boxes
      parts = next.parts
      batch.makeEmpty()
      for (const box of boxes) batch.union(box)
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
    if (firstBuilding < 0 || firstBuilding >= boxes.length) return
    if (batch.distanceToPoint(eye) > shadows.reach) return
    for (let i = firstBuilding; i < boxes.length; i++) {
      if (boxes[i].distanceToPoint(eye) <= shadows.reach) shadows.add(g, ranges[i], ranges[i + 1])
    }
  }
  // Drawing a subset leaves the collision and selection indices intact.
  object.userData.cull = (frustum, shadows) => {
    refresh()
    g.clearGroups()
    // Skip planes containing the whole batch. Reflections and photographs
    // use composite tests, and expanded study chunks still need all planes.
    // Partial partitions leave their prefix and tail visible even on a miss.
    const simple =
      frustum.intersectsBox === Frustum.prototype.intersectsBox &&
      ranges[0] === 0 &&
      ranges.at(-1) === g.index.count
    if (simple) {
      active.length = 0
      for (const plane of frustum.planes) {
        if (outside(plane, batch.min, batch.max)) return
        if (outside(plane, batch.max, batch.min)) active.push(plane)
      }
    }
    let start = 0
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i]
      const visible = simple ? intersects(active, box) : frustum.intersectsBox(box)
      if (!visible || shadows?.hidden?.(box)) {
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
