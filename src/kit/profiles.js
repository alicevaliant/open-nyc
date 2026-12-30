// Turn a sequence of (height, radius) pairs about a vertical axis.
export function turned({ face }, x, z, { profile, color, segments }) {
  if (!Number.isInteger(segments) || segments < 3) throw Error('A turned profile needs at least three sides')
  const section = (i) => {
    const t = i * Math.PI * 2 / segments
    return profile.map(([y, r]) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r])
  }
  let a = section(0)
  for (let i = 0; i < segments; i++) {
    const b = section(i + 1)
    for (let j = 1; j < a.length; j++)
      face([a[j - 1], b[j - 1], b[j], a[j]], color, 0, 0.85 + 0.14 * Math.sin(2 * Math.PI * i / segments))
    a = b
  }
}

// Sweep an upright section in front of the wall without tilting it through
// landings. Each [dx, dy, color] colors the edge to the next point, wrapping
// at the last. The path is [projection, height], from wall to sidewalk.
export function sweptRail({ face }, x, { path, section }) {
  let prev
  for (const [z, y] of path) {
    if (prev && z <= prev[0][2]) throw Error('Rail must run outwards')
    const row = section.map(([a, b]) => [x + a, y + b, z])
    if (prev) for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length
      face([row[i], prev[i], prev[j], row[j]], section[i][2])
    }
    prev = row
  }
  // Locate the head of each custom upright on the very same sweep.
  return z => {
    const i = path.findIndex(p => p[0] >= z)
    if (i < 0 || z < path[0][0]) throw RangeError('Upright outside rail')
    if (i === 0) return path[0][1]
    const [a, b] = path[i - 1], [c, d] = path[i]
    return b + (d - b) * (z - a) / (c - a)
  }
}
