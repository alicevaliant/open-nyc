import plazaSite from './plaza.json' with { type: 'json' }
import { loadBytes } from './data.js'
import { twoWTC, sevenWTC } from './wtc-site.js'
import { museum } from './museum.js'
import { threeWTC, fourWTC } from './wtc-east.js'
import { oculus } from './oculus.js'
import { cathedral } from './cathedral.js'
import { flatiron } from './flatiron.js'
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

const campusParts = new Set([
  9601465092,
  9601465102,
  2742858290,
  2742858312, // 3 & 4 WTC
  15307404182, // duplicate 7 WTC mass
  11247264372,
  11244995842, // PAC
  2780336150,
  11250678062,
  11250678072, // plaza vents
])

// These are specific to the checked-in vector tile revision. The museum is
// one of eight buildings encoded as a single multipolygon, not the whole ID.
// A feature can carry hundreds of unrelated buildings. Only the rings
// under the park models, including the buffered copy of Poe Cottage.
const gardenShells = new Map([
  [
    '4825,6161',
    [
      [2961575762, 1193, 1345],
      [2961575822, 1196, 1351],
      [2961575832, 1195, 1353],
    ],
  ],
  [
    '4826,6156',
    [
      [2646223080, 3289, 979],
      [2668643170, 3199, 1109],
    ],
  ],
  ['4825,6163', [[2418103790, 3114, 810]]],
  [
    '4819,6164',
    [
      [2441615150, 1772, 1273],
      [555759590, 1668, 1196],
      [555759590, 1775, 1146],
      [555759590, 1801, 1125],
      [2441608630, 1753, 1277],
      [2441607740, 1762, 1317],
    ],
  ],
  [
    '4828,6150',
    [
      [2751235120, 3977, 3776],
      [2751235120, 4079, 3652],
    ],
  ],
  ['4829,6150', [[2763011900, -17, 3652]]],
])
export function shellFor(key) {
  const cuts = gardenShells.get(key)
  if (cuts)
    return (id, a, extent) =>
      extent === 4096 && cuts.some(([feature, x, y]) => feature === id && x === a.x && y === a.y)
        ? false
        : null
  if (key === '4823,6159') return (id) => (id === 15307404182 || id === 15473517342 ? false : null) // 7 WTC in tile buffer
  if (key === '4823,6160')
    return (id, a, extent) => {
      if (extent !== 4096) return null
      if (id === 2780336072 && a.x === 2859 && a.y === 443) return twoWTC
      if (id === 15473517342 && a.x === 2536 && a.y === 39) return sevenWTC
      if (id === 2780336062 && a.x === 2628 && a.y === 515) return oculus
      if (id === 11247264342 && a.x === 2383 && a.y === 584) return museum
      if (
        (id === 11247264352 && a.x === 2395 && a.y === 569) ||
        (id === 11247264360 && a.x === 2447 && a.y === 608) ||
        (id === 2780535410 && a.x === 2474 && a.y === 580)
      )
        return false
      if (id === 9601465112 && a.x === 2642 && a.y === 692) return threeWTC
      if (id === 2742858302 && a.x === 2586 && a.y === 831) return fourWTC
      // False removes only an auxiliary extrusion already included in another model.
      if (campusParts.has(id)) return false
      if (
        id === 2761751500 &&
        ((a.x === 2346 && a.y === 909) ||
          (a.x === 2397 && a.y === 1009) ||
          (a.x === 2160 && a.y === 826))
      )
        return false
      return null
    }
  // This building crosses a tile edge. Both clipped halves need the same shell.
  if (key === '4824,6158' || key === '4824,6159') {
    const north = key === '4824,6158'
    return (id, a, extent) => {
      if (north && id === 7642375152 && extent === 4096 && a.x === 2675 && a.y === 1484) return false // Flatiron inset roof
      if (north && id === 2647688962 && extent === 4096 && a.x === 2666 && a.y === 1599) return flatiron
      return id === (north ? 2478507060 : 75976580) &&
        extent === 4096 &&
        a.x === 1037 &&
        a.y === (north ? 4066 : -30)
        ? parkHouse
        : null
    }
  }
  if (key === '4826,6153')
    return (id, a, extent) =>
      id === 2718146290 && extent === 4096 && a.x === 2366 && a.y === 2221 ? false : null
  if (key === '4826,6155')
    return (id, a, extent) =>
      id === 2669159600 && extent === 4096 && a.x === 218 && a.y === 3548 ? spiral : null
  if (key === '4825,6154')
    return (id, a, extent) =>
      id === 36248333 && extent === 4096 && a.x === 3641 && a.y === 2337 ? cathedral : null
}

// These grounds have their own individually placed trees.
export function outsidePlaza(crowns) {
  const border = plazaSite.border
  let length = 0
  for (let i = 0; i < crowns.length; i += 4) {
    const x = crowns[i],
      z = crowns[i + 2]
    let inside = false
    if (x > -880 && x < -680 && z > 120 && z < 420) {
      let [a, b] = border.at(-1)
      for (const [u, v] of border) {
        if (v > z !== b > z && x < a + ((z - b) * (u - a)) / (v - b)) inside = !inside
        a = u
        b = v
      }
    }
    // The elevated Liberty Park model carries its own trees.
    const u = (x + 873) * Math.cos(0.533) + (z - 353) * Math.sin(0.533),
      v = (z - 353) * Math.cos(0.533) - (x + 873) * Math.sin(0.533)
    if (!inside && !(u > 0 && u < 141 && v > 0 && v < 43)) {
      crowns.copyWithin(length, i, i + 4)
      length += 4
    }
  }
  return crowns.subarray(0, length)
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
