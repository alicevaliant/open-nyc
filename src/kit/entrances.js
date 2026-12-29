// Descend from the landing edge (z = start, y = height) towards +z and
// sidewalk level (y = 0). The landing supplies the top of the first riser.
// Body and tread each specify [left, right, color]. Return the last riser's
// z, excluding its projecting nosing, for setting out the foot of the rail.
export function cappedSteps({ box }, {
  start, height, risers, run, bottom, thickness, nosing,
  body: [left, right, masonry], tread: [a, b, cap],
}) {
  for (let i = 1; i < risers; i++) {
    const z = start + i * run, y = height * (risers - i) / risers
    box(left, bottom, z - run, right, y - thickness, z, masonry)
    box(a, y - thickness, z - run, b, y, z + nosing, cap)
  }
  return start + (risers - 1) * run
}
