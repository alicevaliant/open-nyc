// A row of solid bars, dentils or brackets. Each part of the profile is
// [halfWidth, bottom, top, back, front, color] about the same centre.
// For alternating posts, pass (zeroBasedIndex, center) => profile instead.
// x anchors station zero; first is a station index (0.5 for mid-bay).
// Divide a measured span after multiplying to preserve fitted coordinates.
export function bars({ box }, { x, count, pitch, span, divisions = count, first = 0 }, parts) {
  if ((pitch == null) === (span == null)) throw Error('Specify a bar pitch or span')
  const distance = pitch ?? span
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(divisions) || divisions < 1 ||
      !Number.isFinite(x) || !Number.isFinite(first) || !Number.isFinite(distance) || distance <= 0) {
    throw Error('Invalid bar spacing')
  }
  for (let i = 0; i < count; i++) {
    const station = first + i
    const center = x + (pitch == null ? station * span / divisions : station * pitch)
    const profile = typeof parts === 'function' ? parts(i, center) : parts
    for (const [half, bottom, top, back, front, color] of profile) {
      box(center - half, bottom, back, center + half, top, front, color)
    }
  }
}
