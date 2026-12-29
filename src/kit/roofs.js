import earcut from 'earcut'

// Open rings of [x, z] in rowFrame coordinates. Triangulate in plan, then
// use the same rim points for adjoining walls (outline first, court last).
export function roofCap({ face }, outline, height, color, court) {
  const holes = court?.length ? [outline.length] : undefined
  const plan = holes ? outline.concat(court) : outline
  const indices = earcut(plan.flat(), holes)
  const top = plan.map(([x, z]) => [x, typeof height === 'function' ? height(x, z) : height, z])
  for (let i = 0; i < indices.length; i += 3) {
    face([top[indices[i]], top[indices[i + 1]], top[indices[i + 2]]], color, 5)
  }
  return top
}
