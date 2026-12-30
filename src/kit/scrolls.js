// Sample an inward spiral from its outer end. Start and signed sweep are
// radians; taper is the fraction of the starting radius lost by the last
// station. The drawing maps each radial direction and radius to its own
// plane and section, e.g. a tube centre or both edges of a flat strip.
export function ironScroll({ radius, segments, start = 0, sweep, taper }, station) {
  if (!Number.isSafeInteger(segments) || segments < 1) throw Error('A scroll needs a positive segment count')
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isFinite(taper) || taper <= 0 || taper > 1) {
    throw Error('Invalid scroll radius or taper')
  }
  if (!Number.isFinite(start) || !Number.isFinite(sweep) || sweep === 0) throw Error('Invalid scroll angles')
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments, angle = start + sweep * t
    return station(Math.cos(angle), Math.sin(angle), radius * (1 - taper * t))
  })
}
