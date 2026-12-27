import { loadBytes } from './data.js'
import { cathedral } from './cathedral.js'
import { parkHouse } from './park-house.js'
import { spiral } from './spiral.js'

// Share optional inventories across this worker's tile requests, not the
// render thread. A missing inventory must not take out the base map.
export function inventory(name) {
  let pending
  return async (base, key) => {
    pending ??= loadBytes(new URL(`records/${name}.gz`, base))
      .then((bytes) => JSON.parse(new TextDecoder().decode(bytes)))
      .catch((error) => {
        console.warn(`${name} unavailable`, error)
        return {}
      })
    return (await pending)[key]
  }
}

// These are specific to the checked-in vector tile revision. The museum is
// one of eight buildings encoded as a single multipolygon, not the whole ID.
export function shellFor(key) {
  // This building crosses a tile edge. Both clipped halves need the same shell.
  if (key === '4824,6158' || key === '4824,6159') {
    const north = key === '4824,6158'
    return (id, a, extent) =>
      id === (north ? 2478507060 : 75976580) &&
      extent === 4096 &&
      a.x === 1037 &&
      a.y === (north ? 4066 : -30)
        ? parkHouse
        : null
  }
  if (key === '4826,6155')
    return (id, a, extent) =>
      id === 2669159600 && extent === 4096 && a.x === 218 && a.y === 3548 ? spiral : null
  if (key === '4825,6154')
    return (id, a, extent) =>
      id === 36248333 && extent === 4096 && a.x === 3641 && a.y === 2337 ? cathedral : null
}

// Thin estimates only near measured trunks, preserving unsurveyed parkland.
export function mergeTrees(crowns, trees) {
  if (!trees?.length) return crowns
  const bins = new Set(),
    key = (x, z) => Math.floor(x / 6) * 65536 + Math.floor(z / 6)
  const result = new Float32Array(crowns.length + 4 * trees.length)
  let k = 0
  for (const tree of trees) {
    const [x, , z] = tree
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) bins.add(key(x, z) + 65536 * i + j)
    result.set(tree, k)
    k += 4
  }
  for (let i = 0; i < crowns.length; i += 4) {
    if (bins.has(key(crowns[i], crowns[i + 2]))) continue
    result.set(crowns.subarray(i, i + 4), k)
    k += 4
  }
  return result.slice(0, k)
}
