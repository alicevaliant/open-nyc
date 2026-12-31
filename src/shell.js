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
export function shell(source, surfaceEnd) {
  const g = source.geometry,
    positions = g.attributes.position,
    input = g.index
  const geometry = new BufferGeometry()
  for (const [key, attribute] of Object.entries(g.attributes)) geometry.setAttribute(key, attribute)
  const out = new input.array.constructor(input.count)
  const index = new BufferAttribute(out, 1).setUsage(DynamicDrawUsage)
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
  let version,
    revision,
    previous = []
  function update(eye) {
    const groups = g.groups
    if (
      version === input.version &&
      revision === positions.version &&
      origin.distanceToSquared(eye) < 32 * 32 &&
      previous.length === groups.length &&
      groups.every(({ start, count }, i) => start === previous[i].start && count === previous[i].count)
    )
      return
    previous = groups.slice()
    version = input.version
    if (revision !== positions.version) geometry.boundingSphere = null
    revision = positions.version
    origin.copy(eye)
    const idx = input.array,
      p = positions.array
    let cursor = 0,
      model = 0
    for (const { start, count } of groups) {
      const end = start + count
      let j = start
      if (j < surfaceEnd) {
        const stop = Math.min(end, surfaceEnd)
        out.set(idx.subarray(j, stop), cursor)
        cursor += stop - j
        j = stop
      }
      while (model < models.length && models[model][1] <= j) model++
      let next = models[model]?.[0] ?? Infinity
      for (; j < end; j += 3) {
        if (j === next) {
          const [, stop, slot] = models[model++]
          if (!g.userData.maskedModels?.has(slot)) {
            out.set(idx.subarray(j, stop), cursor)
            cursor += stop - j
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
            j += 3
            continue
          }
        }
        out[cursor++] = idx[j]
        out[cursor++] = idx[j + 1]
        out[cursor++] = idx[j + 2]
      }
    }
    geometry.setDrawRange(0, cursor)
    index.clearUpdateRanges()
    if (cursor) {
      index.addUpdateRange(0, cursor)
      index.needsUpdate = true
    }
  }
  return { mesh, update }
}
