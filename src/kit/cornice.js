// Stack solid courses across a wall. Share each horizontal joint exactly;
// let the study set both projections and the order of the materials.
export function corniceBands({ box }, left, right, bottom, courses) {
  for (const [top, back, front, color] of courses) {
    box(left, bottom, back, right, top, front, color)
    bottom = top
  }
}
