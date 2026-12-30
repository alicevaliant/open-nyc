// Stack solid courses across a wall. Share each horizontal joint exactly;
// let the study set both projections and the order of the materials.
export function corniceBands({ box }, left, right, bottom, courses) {
  for (const [top, back, front, color] of courses) {
    box(left, bottom, back, right, top, front, color)
    bottom = top
  }
}

// Across a whole wall. Insets measure to the outside edges of the end
// brackets. Fit a count between them, or hold the pitch and leave a remainder.
// Each step of a bracket is [bottom, top, back, front, color] in frame metres.
export function cornice(frame, { bottom, courses, brackets }) {
  const { length, box } = frame
  corniceBands(frame, 0, length, bottom, courses)
  if (!brackets) return
  const { left, right, width, count, pitch, steps } = brackets
  if ((count == null) === (pitch == null)) throw Error('Specify a bracket count or pitch')
  const span = length - left - right - width
  if (span < 0) return // This return wall cannot fit even one bracket.
  const n = count ?? Math.floor(span / pitch + 1e-9) + 1
  const spacing = pitch ?? (n === 1 ? 0 : span / (n - 1))
  if (!Number.isSafeInteger(n) || n < 1 || !(width > 0) || !Number.isFinite(spacing) ||
      (n > 1 && spacing < width - 1e-9)) throw Error('Invalid cornice spacing')
  const start = count === 1 ? left + span / 2 : left
  for (let i = 0; i < n; i++) {
    const x = start + i * spacing
    for (const [y, h, back, front, color] of steps) box(x, y, back, x + width, h, front, color)
  }
}
