// Mark at-grade fences by index range where they are built. Keep the full
// draw order; only the static walking mesh skips the rails, posts and caps.
// Ranges are half-open, disjoint and in emission order.
export function openFences(batch, ranges) {
  const index = batch.walkIndex ?? batch.index
  const count = ranges.reduce((n, [start, end]) => n - (end - start), index.length)
  const walk = new Uint32Array(count)
  let from = 0,
    to = 0
  for (const [start, end] of ranges) {
    walk.set(index.subarray(from, start), to)
    to += start - from
    from = end
  }
  walk.set(index.subarray(from), to)
  batch.walkIndex = walk
  return batch
}
