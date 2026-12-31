import pages from 'virtual:house-pages'

// A note lookup by BIN can arrive before that tile, or during its import.
// Both requests share one module and register it just once.
export const houses = []
const loaders = new Map()
for (const [key, bins, load] of pages) {
  loaders.set(key, load)
  for (const bin of bins) loaders.set(bin, load)
}
export const pageFor = (key) => loaders.get(key)
