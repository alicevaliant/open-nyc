// Each horizontal course projects equally beyond both jambs or wall ends.
// A negative overhang insets it; for a centered profile pass the axis twice.
// Independent heights preserve gaps, overlaps and the study’s drawing order.
// For contiguous courses of uniform width, use corniceBands instead.
export function trimBands({ box }, left, right, courses) {
  for (const [bottom, top, overhang, back, front, color] of courses) {
    box(left - overhang, bottom, back, right + overhang, top, front, color)
  }
}
