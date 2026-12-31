import plazaSite from './plaza.json' with { type: 'json' }
import { loadBytes } from './data.js'
import { twoWTC, sevenWTC } from './wtc-site.js'
import { museum } from './museum.js'
import { threeWTC, fourWTC } from './wtc-east.js'
import { oculus } from './oculus.js'
import { cathedral } from './cathedral.js'
import { flatiron } from './flatiron.js'
import { parkHouse } from './park-house.js'
import { eldorado } from './eldorado.js'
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
    '4823,6158',
    [
      [207808750, 2951, 1255],
      [207808750, 2956, 1272],
      [207808750, 2935, 1232],
      [207808750, 2823, 1228],
    ],
  ],
  [
    '4817,6168',
    [
      [11137695090, 2265, 2346],
      [2462438400, 2241, 2391],
      [2462438400, 2250, 2348],
      [2462437800, 2223, 2308],
    ],
  ],
  ['4824,6168', [[2484747422, 3618, 1870]]],
  [
    '4826,6158',
    [
      [2651590730, 232, 602],
      [2651592470, 73, 779],
    ],
  ],
  ['4825,6158', [[2478642500, 4160, 777]]],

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
])
// The Conservatory straddles the seam by Poe Cottage. Keep the buffered
// copies in both tiles in sync without hiding other buildings in the feature.
const palmHouse = new Set([
  2848357392, 3349630490, 3349613770, 3339332470, 3349591640, 3349603332, 3355874772,
])
function circleShell(id, a, offset) {
  return (
    Math.abs(a.x - offset) < 8 &&
    a.y >= 3058 &&
    a.y <= 3069 &&
    [2598881012, 2598880992, 2598880982, 2598880972, 2598880962, 2598880952, 6089474522].includes(id)
  )
}
export function shellFor(key) {
  if (key === '4825,6155')
    return (id, a, extent) =>
      extent === 4096 && id === 2708795642 && a.x === 2648 && a.y === 2094 ? eldorado : null
  if (key === '4829,6150' || key === '4829,6151') {
    const edge = key === '4829,6150' ? 4096 : 0
    return (id, a, extent) =>
      extent === 4096 &&
      ((edge === 4096 && id === 2763011900 && a.x === -17 && a.y === 3652) ||
        (palmHouse.has(id) && a.x >= 2070 && a.x <= 2310 && Math.abs(a.y - edge) <= 180))
        ? false
        : null
  }
  // Columbus Circle crosses the tile edge; both copies are in the apron.
  if (key === '4824,6156' || key === '4825,6156') {
    if (key === '4825,6156')
      return (id, a, extent) =>
        extent === 4096 &&
        ([13170004490, 13170004480, 13170004510, 2783630232].includes(id) || circleShell(id, a, 0))
          ? false
          : null
    const offset = 4096
    return (id, a, extent) => (extent === 4096 && circleShell(id, a, offset) ? false : null)
  }
  if (key === '4825,6162')
    return (id, a, extent) =>
      extent === 4096 &&
      a.x >= 2216 &&
      a.x <= 2259 &&
      a.y >= 1866 &&
      a.y <= 1892 &&
      [2961575950, 2961575780, 2961575990, 5535993660, 5535993680, 206795030].includes(id)
        ? false
        : null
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
  // The 3×3 neighborhood is symmetric. When estimates are fewer, probe
  // from them instead of inserting nine keys per trunk. Keep forward
  // expansion for keys too large to reverse integer offsets exactly.
  const probe =
    crowns.length &&
    trees.length > crowns.length / 4 &&
    trees.every((t) => Math.abs(key(t[0], t[2])) < 2 ** 52)
  function covered(center) {
    if (!probe) return bins.has(center)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) if (bins.has(center + 65536 * i + j)) return true
    return false
  }
  const result = new Float32Array(crowns.length + 4 * trees.length)
  let k = 0
  for (const tree of trees) {
    if (crowns.length) {
      const center = key(tree[0], tree[2])
      if (probe) bins.add(center)
      else {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) bins.add(center + 65536 * i + j)
      }
    }
    result.set(tree, k)
    k += 4
  }
  for (let i = 0; i < crowns.length; i += 4) {
    if (covered(key(crowns[i], crowns[i + 2]))) continue
    result.set(crowns.subarray(i, i + 4), k)
    k += 4
  }
  return k === result.length ? result : result.slice(0, k)
}
