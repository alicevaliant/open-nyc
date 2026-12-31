import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Vector3 } from 'three'

// Only recognize complete, ground-based wall quads emitted by tiles.polygon.
// Never drop either side of an elevated part, an open mesh, or a survey.
export function wallQuad(p, idx, j) {
  const a = idx[j] * 3,
    b = idx[j + 1] * 3,
    c = idx[j + 2] * 3,
    d = idx[j + 4] * 3
  return (
    p[a + 1] === -2 &&
    p[b + 1] === -2 &&
    p[c + 1] > 0 &&
    p[c + 1] === p[d + 1] &&
    idx[j + 3] === idx[j + 2] &&
    idx[j + 5] === idx[j] &&
    p[b] === p[c] &&
    p[b + 2] === p[c + 2] &&
    p[a] === p[d] &&
    p[a + 2] === p[d + 2]
  )
}

// The registry and full index stay on the CPU (walking, selection and
// collision). Only this mesh enters the scene. It shares all vertex data,
// and owns the one GPU index: a compact list of visible triangles.
export function shell(source, surfaceEnd = 0) {
  const g = source.geometry,
    positions = g.attributes.position,
    input = g.index
  const geometry = new BufferGeometry()
  for (const [key, attribute] of Object.entries(g.attributes)) geometry.setAttribute(key, attribute)
  const out = new input.array.constructor(input.count)
  const index = new BufferAttribute(out, 1).setUsage(DynamicDrawUsage)
  // Three clears ranges after bufferSubData but not the initial bufferData.
  index.onUpload(() => index.clearUpdateRanges())
  geometry.setIndex(index)
  const mesh = new Mesh(geometry, source.material)
  // Keep Three’s sphere check as well: fully offscreen batches need no upload.
  const origin = new Vector3()
  // A survey's second span is arbitrary architecture, not extruded tile
  // walls. Partition moves the ranges but preserves the split in each BIN.
  const { buildings, studies } = g.userData
  const models = (studies ?? [])
    .map(({ slot, count }) => [buildings[slot + 2] + count, buildings[slot + 3], slot])
    .filter(([start, end]) => start < end)
    .sort((a, b) => a[0] - b[0])
  let version, revision
  // A turn often changes only the end of the draw. Reuse complete groups
  // at the front when the eye and both source buffers are unchanged.
  const previous = []
  function update(eye) {
    const groups = g.groups
    let common = 0
    if (
      version === input.version &&
      revision === positions.version &&
      origin.distanceToSquared(eye) < 32 * 32
    ) {
      while (common < groups.length && common < previous.length) {
        const { start, count } = groups[common]
        if (start !== previous[common].start || count !== previous[common].count) break
        common++
      }
      if (common === groups.length && common === previous.length) return
      if (!origin.equals(eye)) common = 0
    }
    previous.length = groups.length
    version = input.version
    if (revision !== positions.version) geometry.boundingSphere = null
    revision = positions.version
    origin.copy(eye)
    const idx = input.array,
      p = positions.array
    let cursor = common ? previous[common - 1].cursor : 0,
      model = 0,
      first = out.length,
      last = 0
    // Each visible run lands at a fixed offset in the compact buffer. Trim
    // unchanged ends before overwriting it, without keeping another index.
    function copy(start, end) {
      const offset = cursor - start
      cursor += end - start
      while (start < end && idx[start] === out[start + offset]) start++
      if (start === end) return
      while (end > start + 1 && idx[end - 1] === out[end - 1 + offset]) end--
      first = Math.min(first, start + offset)
      last = end + offset
      // Avoid allocating a subarray for every short gap between hidden walls.
      if (end - start < 32) {
        for (let k = start; k < end; k++) out[k + offset] = idx[k]
      } else out.set(idx.subarray(start, end), start + offset)
    }
    for (let i = common; i < groups.length; i++) {
      const { start, count } = groups[i]
      const end = start + count
      let run = start,
        j = Math.max(start, surfaceEnd)
      while (model < models.length && models[model][1] <= j) model++
      // Frustum groups can now begin or end inside a detailed model. Do
      // not classify any of its triangles as ordinary extruded walls.
      let next = Math.max(j, models[model]?.[0] ?? Infinity)
      for (; j < end; j += 3) {
        if (j === next) {
          const [, modelEnd, slot] = models[model]
          const stop = Math.min(end, modelEnd)
          if (stop === modelEnd) model++
          if (g.userData.maskedModels?.has(slot)) {
            copy(run, j)
            run = stop
          }
          j = stop - 3
          next = models[model]?.[0] ?? Infinity
          continue
        }
        if (j + 5 < end && wallQuad(p, idx, j)) {
          const a = idx[j] * 3,
            b = idx[j + 1] * 3
          const x = eye.x - p[a],
            z = eye.z - p[a + 2],
            dx = p[b] - p[a],
            dz = p[b + 2] - p[a + 2]
          // Clockwise exteriors in map space: (dz,-dx) points out. Require
          // the entire camera reuse radius behind the plane, and keep both
          // faces within 400 m (including the 130 m picking range).
          const side = x * dz - z * dx
          if (
            side < 0 &&
            side * side > 32 * 32 * (dx * dx + dz * dz) &&
            x * x + z * z > (432 + Math.sqrt(dx * dx + dz * dz)) ** 2
          ) {
            copy(run, j)
            run = j + 6
            j += 3
            continue
          }
        }
      }
      copy(run, end)
      previous[i] = { start, count, cursor }
    }
    geometry.setDrawRange(0, cursor)
    if (first < last) {
      // A culled mesh can be updated again before Three consumes the last
      // change. Keep its entire pending span, even across a draw shrink.
      const pending = index.updateRanges[0]
      if (pending) {
        first = Math.min(first, pending.start)
        last = Math.max(last, pending.start + pending.count)
        index.clearUpdateRanges()
      }
      index.addUpdateRange(first, last - first)
      index.needsUpdate = true
    }
  }
  return { mesh, update }
}
