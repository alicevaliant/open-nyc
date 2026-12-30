// [dx, dy] from the midpoint of the spring line. Mirror dx for the left half.
// The radius belongs to the circle, not the opening. Fit stone bands separately.
export function twoCenteredLancet({ halfSpan, rise, segments, spacing = 'angle' }) {
  if (!Number.isFinite(halfSpan) || !Number.isFinite(rise) || halfSpan <= 0 || rise <= halfSpan) {
    throw Error('A pointed lancet needs a rise greater than its positive half-span')
  }
  if (!Number.isSafeInteger(segments) || segments < 2) throw Error('Use at least two segments per arc')
  if (spacing !== 'angle' && spacing !== 'height') throw Error('Space stations by angle or height')

  // The right arc has its center to the left: (halfSpan + center)² = rise² + center².
  const center = (rise ** 2 - halfSpan ** 2) / (2 * halfSpan)
  const radius = halfSpan + center
  const sweep = Math.atan2(rise, center)
  const points = [[halfSpan, 0]]
  for (let i = 1; i < segments; i++) {
    if (spacing === 'height') {
      const y = rise * i / segments
      points.push([Math.sqrt(radius ** 2 - y * y) - center, y])
    } else {
      const t = i * sweep / segments
      points.push([radius * Math.cos(t) - center, radius * Math.sin(t)])
    }
  }
  points.push([0, rise])
  return { points, radius }
}
