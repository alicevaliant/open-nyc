// A flush rectangle in rowFrame coordinates. Pass a frame, not a batch:
// the frame owns orientation, grade, and the local origin for glass.
export function panel({ face }, l, y, r, h, z, color, kind = 0, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, light)
}
