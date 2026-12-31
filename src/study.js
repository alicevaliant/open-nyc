import { ORIGIN, TILE } from './geo.js'
import { fifth, hudson, openingStudy } from './shop-openings.js'
import { pennStudy } from './penn-plaza.js'
import { gardenStudy } from './madison-square-garden.js'
import { circleStudies } from './circle.js'
import { rowHouse } from './row-house.js'
import terrace from './studies/sylvan-roofs.json' with { type: 'json' }
import { lettering } from './lettering.js'
import library from './studies/1061938.json' with { type: 'json' }
import { houses, pageFor } from '#houses'
import woodrowSpec from '../surveys/5079725.json' with { type: 'json' }

// An OFM feature may contain many buildings. Never transfer a survey to
// another part, a buffered copy, or a different revision of the frontage.

// The western tile clips the same church to a triangular sliver. Keep
// its original indices for Geometry but draw the survey only in 4815.
const woodrowClip = {
  bin: woodrowSpec.bin,
  feature: woodrowSpec.feature,
  tile: [4814, 6170],
  ring: [[-36800, 41991], [-36800, 41947], [-36815, 41953]],
}
// The eastern buffer contains an unassigned sliver of the Bronx Library Center.
// Suppress only that exact triangle in Illustrated, retain it in Geometry.
const bronxLibraryClip = {
  bin: undefined,
  feature: 2760554620,
  tile: [4829, 6151],
  ring: [[20416, -36635], [20423, -36635], [20416, -36711]],
}

const drawing = new Map()
const byTile = new Map()
function register(spec) {
  const key = spec.tile.join(',')
  if (!byTile.has(key)) byTile.set(key, new Map())
  byTile.get(key).set(spec.bin, spec)
}
for (const spec of [library, woodrowClip, bronxLibraryClip, ...terrace]) register(spec)

function registerHouses(entries) {
  // Don't admit a partial page if one of its entries is malformed.
  const bins = new Set()
  for (const [bin, spec, draw] of entries) {
    if (drawing.has(bin) || bins.has(bin)) throw Error(`Duplicate study ${bin}`)
    if (spec?.bin !== bin || !Array.isArray(spec.tile) || typeof draw !== 'function')
      throw Error(`Mismatched study ${bin}`)
    bins.add(bin)
  }
  for (const [bin, spec, draw] of entries) {
    drawing.set(bin, { spec, draw })
    register(spec)
  }
}
registerHouses(houses)

// Only preparation is asynchronous. Once admitted, the matching, fitting and
// drawing functions below use the very same registry as the offline tools.
const pages = new Map()
export function prepareStudies(key) {
  const load = pageFor(key)
  if (!load) return true
  // Cache failures too: retrying a stale module URL won't repair an old build.
  if (!pages.has(load)) pages.set(load, loadPage(load, key))
  return pages.get(load)
}

async function loadPage(load, key) {
  let timer
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Study page timed out')), 8000)
    })
    const page = await Promise.race([load(), deadline])
    registerHouses(page.default)
    return true
  } catch (error) {
    console.warn(`Studies unavailable for ${key}. Reload to try again.`, error)
    return false
  } finally {
    clearTimeout(timer)
  }
}

// Only the worker needs the full survey archive. Return readings, not
// control points, mesh recipes or the drawing functions themselves.
export function studyNotes(bin) {
  if (!drawing.has(bin)) return null
  const { spec: s } = drawing.get(bin)
  const sources = (s.sources ?? [s.photo]).map((p) => ({
    url: p.url,
    credit: p.credit ?? s.photoCredit,
    date: p.date ?? s.date,
    dateNote: p.dateNote,
    license: p.license ?? s.license,
    observed: [p.observed].flat().join(' '),
  }))
  return { bin, address: s.address, sources, limits: [s.caveats ?? s.inferred].flat() }
}

const special = new Map([fifth, hudson].map((site) => [site.tile, openingStudy(site)]))
const pennTile = '4824,6157'
special.set(pennTile, (...args) => gardenStudy(...args) ?? pennStudy(...args))
// A neighboring tile may repeat all or part of a surveyed wall in its buffer.
// Only hide the recorded copy in Illustrated; leave other parts of the BIN alone.
const buffersByTile = new Map()
for (const [tile, bin, feature, height, ring] of [
  ['4825,6156', 1046764, 2048762140, 19, [[4155,534],[4150,531],[4146,539],[4140,536],[4133,549],[4125,545],[4135,523],[4132,522],[4150,490],[4160,496],[4160,524],[4155,534]]],
  ['4823,6160', 1079153, 3112909522, 92, [[3595,-57],[3583,-64],[3593,-64],[3611,-53],[3594,-24],[3580,-33],[3595,-57]]],
  ['4833,6152', 2082433, 2848294240, 10, [[4120,1469],[4116,1451],[4157,1440],[4160,1451],[4160,1459],[4120,1469]]],
  ['4823,6165', 3396582, 2485651250, 22, [[4154,899],[4156,900],[4158,897],[4160,899],[4160,918],[4153,913],[4149,914],[4145,911],[4154,899]]],
  ['4823,6165', 3396582, 2485651250, 22, [[4160,924],[4160,994],[4160,1010],[4140,1035],[4094,999],[4122,964],[4126,967],[4136,954],[4134,953],[4139,947],[4136,945],[4144,936],[4146,938],[4150,932],[4152,934],[4160,924]]],
  ['4827,6157', 4005016, 2805997260, 28, [[11,3134],[-64,3243],[-64,3137],[-38,3099],[11,3134]]],
  ['4824,6159', 1001674, 2862750682, 165, [[-6,3635],[52,3672],[-58,3847],[-64,3843],[-64,3803],[18,3674],[-16,3652],[-6,3635]]],
  ['4824,6159', 1001905, 33633700, 30, [[-54,3221],[-50,3215],[-64,3206],[-64,3188],[-59,3179],[37,3236],[18,3265],[-54,3221]]],
  ['4825,6156', 1036082, 1461172232, 215, [[1781,4125],[1844,4160],[1690,4160],[1687,4159],[1720,4099],[1778,4131],[1781,4125]]],
  ['4824,6157', 1034221, 2661706662, 31, [[4160,2050],[4125,2030],[4158,1971],[4160,1972],[4160,2050]]],
  ['4824,6160', 1001143, 2780763692, 20, [[-57,1991],[-34,2016],[-46,2026],[-64,2006],[-64,1957],[-45,1980],[-57,1991]]],
  ['4823,6160', 1001320, 36963790, 19, [[4160,1713],[4142,1685],[4159,1674],[4152,1663],[4160,1657],[4160,1713]]],
  ['4823,6159', 1002288, 2496642630, 24, [[4159,2811],[4145,2803],[4160,2777],[4160,2810],[4159,2811]]],
  ['4824,6158', 1006818, 33574330, 17, [[3106,4160],[3105,4138],[3112,4138],[3111,4130],[3118,4129],[3116,4107],[3140,4105],[3163,4118],[3164,4136],[3150,4137],[3152,4160],[3106,4160]]],
  ['4824,6159', 1006836, 33403970, 24, [[3296,-64],[3282,-38],[3235,-64],[3296,-64]]],
  ['4823,6158', 1011170, 2496653440, 15, [[4160,3364],[4142,3368],[4131,3311],[4160,3305],[4160,3364]]],
  ['4824,6158', 1011698, 2478508330, 26, [[-28,1737],[-30,1736],[-64,1798],[-64,1706],[-23,1728],[-28,1737]]],
  ['4825,6158', 1017019, 2866071822, 92, [[-64,198],[-49,206],[-64,234],[-64,198]]],
  ['4824,6157', 1017084, 2652748622, 15, [[4102,4120],[4149,4146],[4142,4160],[4079,4160],[4102,4120]]],
  ['4825,6157', 1017084, 2652748622, 15, [[6,4120],[53,4146],[46,4160],[-17,4160],[6,4120]]],
  ['4825,6158', 1017084, 2652748622, 15, [[6,24],[53,50],[-11,166],[-59,139],[6,24]]],
  ['4825,6157', 1017124, 2651492260, 19, [[22,3848],[-64,3801],[-42,3761],[8,3789],[15,3776],[51,3796],[22,3848]]],
  ['4824,6157', 1017602, 2652999830, 31, [[4160,3011],[4158,3014],[4100,2982],[4137,2914],[4160,2926],[4160,3011]]],
  ['4825,6158', 1018279, 2478642150, 16, [[-22,841],[-21,840],[-24,838],[-9,810],[36,835],[20,865],[-22,841]]],
  ['4825,6158', 1018895, 2481431210, 21, [[423,-24],[404,-34],[420,-64],[442,-64],[437,-56],[434,-57],[427,-44],[432,-41],[423,-24]]],
  ['4824,6155', 1030880, 2692419310, 19, [[4160,3516],[4101,3484],[4100,3481],[4102,3478],[4105,3477],[4106,3478],[4116,3460],[4113,3458],[4132,3423],[4160,3438],[4160,3516]]],
  ['4824,6155', 1033718, 2708982032, 40, [[4160,3076],[4109,3048],[4122,3026],[4126,3028],[4141,3000],[4160,3010],[4160,3076]]],
  ['4825,6157', 1034203, 35631880, 42, [[-64,2026],[-38,2040],[-54,2070],[-64,2064],[-64,2026]]],
  ['4824,6157', 1034215, 2652729940, 57, [[4137,2148],[4107,2131],[4134,2082],[4160,2097],[4160,2105],[4137,2148]]],
  ['4825,6156', 1046670, 2651479750, 55, [[4138,800],[4141,793],[4114,778],[4128,754],[4160,771],[4160,805],[4157,810],[4138,800]]],
  ['4825,6156', 1046765, 2048762140, 19, [[4132,522],[4124,517],[4118,527],[4112,524],[4136,482],[4150,490],[4132,522]]],
  ['4826,6155', 1046842, 2669265620, 74, [[-15,3931],[44,3963],[11,4022],[-12,4009],[-6,3998],[-15,3992],[-18,3998],[-44,3984],[-15,3931]]],
  ['4826,6156', 1047971, 2668696430, 45, [[680,2],[653,50],[637,41],[641,35],[641,30],[624,21],[619,31],[605,23],[631,-25],[680,2]]],
  ['4826,6156', 1048902, 2646223290, 5, [[1644,-5],[1672,-58],[1681,-62],[1705,-49],[1704,-40],[1676,13],[1644,-5]]],
  ['4826,6154', 1056039, 36236630, 25, [[-64,2121],[-27,2142],[-34,2154],[-30,2156],[-31,2158],[-27,2160],[-44,2190],[-52,2187],[-59,2199],[-64,2196],[-64,2121]]],
  ['4826,6154', 1058803, 35716050, 24, [[2677,28],[2633,3],[2651,-30],[2637,-38],[2650,-62],[2709,-30],[2677,28]]],
  ['4826,6154', 1059496, 36295540, 32, [[-16,1510],[-49,1569],[-64,1560],[-64,1536],[-42,1496],[-16,1510]]],
  ['4826,6152', 1062235, 36607160, 13, [[2861,4089],[2890,4106],[2860,4160],[2849,4160],[2829,4149],[2861,4089]]],
  ['4826,6153', 1062244, 36282640, 11, [[2700,-29],[2685,-37],[2700,-64],[2719,-64],[2700,-29]]],
  ['4826,6152', 1063531, 2718820390, 15, [[4160,407],[4153,420],[4156,422],[4135,459],[4130,456],[4129,458],[4075,429],[4081,419],[4078,417],[4090,396],[4093,397],[4098,387],[4109,393],[4118,378],[4149,396],[4151,392],[4160,397],[4160,407]]],
  ['4826,6151', 1064361, 2750609830, 20, [[4148,2438],[4148,2441],[4160,2444],[4160,2510],[4121,2500],[4124,2484],[4123,2484],[4125,2476],[4126,2477],[4130,2460],[4129,2460],[4136,2435],[4148,2438]]],
  ['4827,6154', 1074330, 36257080, 14, [[-47,2954],[-16,2971],[-23,2983],[-33,2978],[-62,3031],[-64,3030],[-64,2984],[-47,2954]]],
  ['4826,6154', 1076680, 2712859170, 35, [[36,1657],[38,1660],[38,1663],[35,1666],[33,1666],[30,1663],[30,1658],[24,1655],[-41,1773],[-64,1761],[-64,1591],[40,1649],[36,1657]]],
  ['4823,6159', 1077426, 2780932252, 40, [[3404,4160],[3410,4150],[3404,4146],[3421,4116],[3494,4160],[3404,4160]]],
  ['4823,6159', 1079146, 11015128672, 17, [[3735,4160],[3746,4144],[3772,4160],[3735,4160]]],
  ['4823,6160', 1079215, 2780422580, 33, [[3815,19],[3801,10],[3800,12],[3684,-61],[3686,-64],[3867,-64],[3815,19]]],
  ['4823,6160', 1079216, 1094581250, 68, [[3886,61],[3868,50],[3887,18],[3865,4],[3846,36],[3816,17],[3867,-64],[3874,-64],[3897,-49],[3882,-23],[3903,-11],[3918,-37],[3939,-24],[3886,61]]],
  ['4825,6157', 1081059, 2651492900, 43, [[-51,1962],[-61,1980],[-64,1978],[-64,1955],[-51,1962]]],
  ['4824,6159', 1081966, 36976950, 15, [[3841,4160],[3837,4111],[3882,4107],[3887,4160],[3841,4160]]],
  ['4827,6152', 2002870, 36607340, 18, [[3045,4122],[3011,4107],[2994,4147],[3022,4160],[2944,4160],[2976,4091],[2971,4089],[2986,4055],[3060,4088],[3045,4122]]],
  ['4829,6153', 2005755, 37436230, 15, [[18,2883],[-24,2936],[-51,2915],[-37,2897],[-41,2894],[-37,2889],[-33,2893],[-27,2885],[-22,2889],[-17,2882],[-37,2866],[-30,2857],[-24,2861],[-19,2854],[18,2883]]],
  ['4828,6151', 2014129, 2760618820, 18, [[3112,-64],[3107,-55],[3109,-50],[3105,-43],[3097,-40],[3088,-46],[3081,-33],[3065,-42],[3068,-48],[3052,-58],[3048,-52],[3042,-56],[3045,-61],[3043,-63],[3043,-64],[3112,-64]]],
  ['4825,6163', 3026500, 2418104090, 14, [[-9,209],[38,239],[20,266],[-26,236],[-9,209]]],
  ['4825,6163', 3026581, 2418119690, 29, [[-64,263],[-28,286],[-26,282],[-14,290],[-21,301],[-24,299],[-43,329],[-38,333],[-43,340],[-42,341],[-55,361],[-56,360],[-61,368],[-64,367],[-64,263]]],
  ['4826,6160', 3071480, 2411593170, 16, [[4150,2400],[4137,2350],[4123,2354],[4119,2338],[4160,2327],[4160,2397],[4150,2400]]],
  ['4824,6160', 3250346, 2418237040, 18, [[3277,4141],[3281,4141],[3281,4160],[3171,4160],[3172,4132],[3223,4134],[3224,4120],[3258,4121],[3258,4125],[3278,4125],[3277,4141]]],
  ['4824,6167', 3385667, 2488455990, 21, [[4160,2041],[4085,2052],[4079,2009],[4160,1997],[4160,2041]]],
  ['4831,6159', 4079979, 2505372770, 14, [[3110,4160],[3112,4159],[3112,4160],[3110,4160]]],
  ['4831,6159', 4079979, 2505372770, 14, [[3114,4160],[3120,4155],[3124,4160],[3114,4160]]],
  ['4831,6159', 4079979, 2505372770, 14, [[3149,4160],[3160,4152],[3155,4145],[3203,4110],[3201,4107],[3214,4098],[3216,4101],[3218,4100],[3245,4137],[3213,4160],[3149,4160]]],
  ['4831,6157', 4112147, 2846208550, 18, [[3753,-20],[3755,-21],[3766,5],[3750,12],[3756,29],[3723,43],[3700,-12],[3713,-17],[3709,-24],[3723,-30],[3726,-22],[3734,-26],[3729,-38],[3742,-44],[3753,-20]]],
  ['4832,6156', 4430341, 2488660610, 11, [[736,4160],[738,4159],[734,4149],[749,4143],[753,4154],[750,4155],[752,4160],[736,4160]]],
]) {
  if (!buffersByTile.has(tile)) buffersByTile.set(tile, new Map())
  const local = buffersByTile.get(tile)
  if (!local.has(bin)) local.set(bin, [])
  local.get(bin).push({ feature, height, ring })
}

export function studiesFor(key) {
  const fit = groundStudiesFor(key)
  if (key !== pennTile) return fit
  // Only the Penn Plaza matcher opts into elevated features (the cantilever
  // and two wings). Ordinary studies still never see positive base heights.
  const study = (...args) => fit(...args)
  study.elevated = pennStudy
  return study
}

function groundStudiesFor(key) {
  const primary = primaryStudiesFor(key)
  const buffers = buffersByTile.get(key)
  if (!buffers) return primary
  return (feature, rings, bin) => {
    const copies = buffers.get(bin)
    if (copies && feature.extent === 4096 && rings.length === 1) {
      const points = rings[0]
      for (const copy of copies) {
        if (copy.feature !== feature.id || copy.height !== feature.properties.render_height ||
            feature.properties.render_min_height || copy.ring.length !== points.length) continue
        if (copy.ring.every(([x, y], i) => points[i].x === x && points[i].y === y)) return () => {}
      }
    }
    return primary?.(feature, rings, bin)
  }
}

function primaryStudiesFor(key) {
  const opening =
    key === '4824,6156' || key === '4825,6156'
      ? circleStudies(...key.split(',').map(Number))
      : special.get(key)
  const local = byTile.get(key)
  if (!local) return opening
  const [tx, ty] = key.split(',').map(Number)
  return (feature, rings, bin) => {
    const spec = local.get(bin)
    if (!spec) return opening?.(feature, rings, bin)
    if (feature.id !== spec.feature || feature.extent !== 4096 || rings.length !== 1) return
    const points = rings[0].slice(0, -1)
    if (points.length !== spec.ring.length) return
    const match = (p, [x, z]) =>
      p.x + (tx - ORIGIN[0]) * 4096 === x && p.y + (ty - ORIGIN[1]) * 4096 === z
    const start = points.findIndex((p) => match(p, spec.ring[0]))
    if (
      start >= 0 &&
      spec.ring.every((pair, i) => match(points[(start + points.length - i) % points.length], pair))
    )
      return spec === woodrowClip || spec === bronxLibraryClip ? () => {} : (m) => drawStudy(m, spec)
  }
}

export function drawStudy(m, spec) {
  const draw = drawing.get(spec.bin)?.draw
  if (draw) return draw(m, spec)
  if (spec.fit?.rearHeight != null) return rowHouse(m, spec)
  // The library photo constrains just the street plane. Carry the laser profile
  // back along both mapped side walls, interpolating the small taper of the lot.
  const [a, b, c, d] = spec.ring.map((p) => p.map((v) => (v * TILE) / 4096))
  const w = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / w,
    v = (b[1] - a[1]) / w
  const grade = -0.68
  const { stone, trim, brick, sash, pane, door } = Object.fromEntries(
    Object.entries(spec.palette).map(([key, hex]) => [key, parseInt(hex, 16)]),
  )
  const height = spec.planes[0][2],
    depth = spec.planes.at(-1)[1]
  const edge = (from, to, t, h) => [
    from[0] + ((to[0] - from[0]) * t) / depth,
    h + grade,
    from[1] + ((to[1] - from[1]) * t) / depth,
  ]
  const left = (t, h) => edge(a, d, t, h),
    right = (t, h) => edge(b, c, t, h)
  const quad = (points, color, light = 1, kind = 0) =>
    m.quad(...points.map((p) => m.vertex(...p, color, light, kind)))
  let prev = -1.32
  for (const [t, T, y, Y] of spec.planes) {
    quad([left(t, y), right(t, y), right(T, Y), left(T, Y)], 0x756e68, 1.06)
    quad([left(t, -1.32), left(T, -1.32), left(T, Y), left(t, y)], brick, 0.74)
    quad([right(t, -1.32), right(T, -1.32), right(T, Y), right(t, y)], brick, 0.89)
    if (prev !== y)
      quad(
        [left(t, prev), right(t, prev), right(t, y), left(t, y)],
        t === 0 ? stone : brick,
        t === 0 ? 1 : 0.79,
        t === 0 ? 0.25 : 0,
      )
    prev = Y
  }
  quad([left(depth, -1.32), right(depth, -1.32), right(depth, prev), left(depth, prev)], brick, 0.69)
  const face = (points, color, kind = 0, light = 1) =>
    quad(
      points.map(([x, y, z]) => [a[0] + u * x - v * z, grade + y, a[1] + v * x + u * z]),
      color,
      light,
      kind || (color === sash || color === door ? 0 : 0.25),
    )
  function panel(l, y, r, h, z, color, back, kind = 0) {
    const ring = (q) => [
      [l, y, q],
      [r, y, q],
      [r, h, q],
      [l, h, q],
    ]
    const front = ring(z)
    face(front, color, kind)
    if (back === undefined) return
    const rear = ring(back)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([front[i], front[j], rear[j], rear[i]], color, 0, [0.49, 0.79, 1.04, 0.66][i])
    }
  }
  // Course spacing, relief, sash subdivisions and colours are illustrative.
  const [base, , frieze] = spec.levels
  for (let i = 1; i * 0.48 < frieze; i++) {
    const y = i * 0.48,
      joint = y < base ? 0.044 : 0.019
    panel(0, y, w, y + joint, 0.01, 0x988f80)
    for (let x = i % 2 ? 0.83 : 1.66; x < w; x += 1.66) panel(x, y - 0.48, x + joint, y, 0.01, 0xaca493)
  }
  for (const y of spec.levels) {
    panel(0, y - 0.09, w, y, 0.09, 0x9a907d, 0)
    panel(-0.04, y, w + 0.04, y + 0.18, 0.19, trim, 0)
  }
  for (const x of [0, w - 0.32]) panel(x, 0, x + 0.32, height - 0.4, 0.09, stone, 0)
  panel(0, 0, w, 0.59, 0.12, 0x938577, 0)
  for (let x = 0.16; x < w - 0.12; x += 0.21)
    panel(x, height - 0.84, x + 0.116, height - 0.57, 0.24, trim, 0.01)
  for (const [y, z, h] of [
    [-0.58, 0.29, 0.16],
    [-0.42, 0.43, 0.25],
    [-0.17, 0.69, 0.17],
  ])
    panel(-z * 0.5, height + y, w + z * 0.5, height + y + h, z, trim, 0)
  const shadow = 0x958977
  function oval(cx, cy, rx, ry, z, color) {
    const at = (i) => [cx + rx * Math.cos((i * Math.PI) / 8), cy + ry * Math.sin((i * Math.PI) / 8), z]
    for (let i = 0; i < 16; i += 2) face([[cx, cy, z], at(i), at(i + 1), at(i + 2)], color)
  }
  if (spec.ornament.frieze) {
    for (const side of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const x = w / 2 + side * w * (0.211 + 0.022 * i)
        panel(x - 0.11, frieze + 0.24, x + 0.11, frieze + 0.87, 0.06, shadow)
        face(
          [
            [x - 0.13, frieze + 0.53, 0.1],
            [x, frieze + 0.88, 0.1],
            [x + 0.13, frieze + 0.53, 0.1],
            [x, frieze + 0.22, 0.1],
          ],
          trim,
        )
      }
  }
  if (spec.legend)
    lettering({ face }, spec.legend, w / 2, frieze + 0.4, 0.066, w * 0.385, 0.32, 0x846a46, 1.1, 0)

  for (const [kind, l, y, r, h] of spec.openings) {
    const cx = (l + r) / 2,
      rad = (r - l) / 2,
      entry = kind === 'entry',
      arch = entry || kind === 'arch'
    const spring = arch ? h - rad : h
    panel(l - 0.07, y - 0.07, r + 0.07, spring + 0.025, 0.061, sash)
    panel(
      l + 0.04,
      y + 0.05,
      r - 0.04,
      spring - 0.06,
      0.076,
      entry ? 0xa78a62 : pane,
      undefined,
      entry ? 9.25 : 9.375,
    )
    for (const x of [l - 0.18, r + 0.05]) panel(x, y - 0.075, x + 0.13, spring + 0.03, 0.17, stone, 0.01)
    panel(l - 0.14, y - 0.105, r + 0.14, y, 0.21, trim, 0.01)
    panel(l - 0.09, spring - 0.085, r + 0.09, spring + 0.04, 0.13, sash)
    const columns = rad > 0.96 ? 4 : 2
    for (let j = 1; j < columns; j++) {
      const x = l + (j * (r - l)) / columns,
        thickness = j === columns / 2 ? 0.048 : 0.021
      panel(x - thickness, y, x + thickness, spring, 0.104, sash)
    }
    for (let j = 1; j < 4; j++) {
      const p = y + (spring - y) * [0, 0.19, 0.48, 0.72][j]
      const bar = j === 3 && h - y > 3 ? 0.103 : 0.025
      panel(l, p - bar, r, p + bar, 0.108, sash)
    }
    if (arch) {
      const p = (i, r, z) => [
        cx + r * Math.cos((i * Math.PI) / 24),
        spring + r * Math.sin((i * Math.PI) / 24),
        z,
      ]
      for (let i = 0; i < 24; i++) {
        face([p(i, 0, 0.072), p(i, rad, 0.072), p(i + 1, rad, 0.072), p(i + 1, 0, 0.072)], pane, 9.375)
        for (const [lo, hi, z, color] of [
          [rad - 0.07, rad + 0.055, 0.12, sash],
          [rad + 0.055, rad + 0.29, 0.19, trim],
        ])
          face([p(i, lo, z), p(i, hi, z), p(i + 1, hi, z), p(i + 1, lo, z)], color)
        if (i % 2 === 0)
          face(
            [
              p(i, rad + 0.3, 0.05),
              p(i, rad + 0.75, 0.05),
              p(i + 0.105, rad + 0.75, 0.05),
              p(i + 0.105, rad + 0.3, 0.05),
            ],
            shadow,
          )
        if (i % 4 === 0)
          face([p(i, 0, 0.1), p(i, rad, 0.1), p(i + 0.28, rad, 0.1), p(i + 0.28, 0, 0.1)], sash)
      }
      panel(l - 0.075, spring - 0.095, r + 0.075, spring + 0.065, 0.14, sash)
      face(
        [
          [cx - 0.14, h + 0.25, 0.22],
          [cx + 0.14, h + 0.25, 0.22],
          [cx + 0.36, base - 0.09, 0.22],
          [cx - 0.36, base - 0.09, 0.22],
        ],
        trim,
      )
      if (entry) {
        oval(cx, base - 0.77, 0.49, 0.82, 0.225, shadow)
        oval(cx, base - 0.77, 0.37, 0.68, 0.242, trim)
        oval(cx, base - 0.77, 0.26, 0.49, 0.253, 0xb5a58f)
        if (spec.ornament.lanterns)
          for (const x of [l - 1, r + 1]) {
            panel(x - 0.075, 2.25, x + 0.075, 2.74, 0.32, sash, 0.04)
            panel(x - 0.18, 2.62, x + 0.18, 3.32, 0.43, 0xffd99a, 0.13, 9.25)
            for (const y of [2.57, 3.32]) panel(x - 0.26, y, x + 0.26, y + 0.09, 0.49, sash, 0.01)
            for (const dx of [-0.195, 0, 0.195])
              panel(x + dx - 0.024, 2.64, x + dx + 0.024, 3.32, 0.456, sash)
            panel(x - 0.05, 3.41, x + 0.05, 3.55, 0.32, sash, 0.21)
          }
        panel(l - 0.02, 0, r + 0.02, 3.11, 0.118, sash)
        for (const x of [cx - 0.45, cx + 0.45]) {
          panel(x - 0.43, 0, x + 0.43, 2.47, 0.141, door)
          panel(x - 0.32, 0.64, x + 0.32, 2.31, 0.157, 0x273336)
          panel(x - 0.02, 0.94, x + 0.02, 1.38, 0.18, 0xdfb773)
        }
        panel(l - 0.15, 2.92, r + 0.15, 3.03, 0.32, sash, 0.12)
      }
    } else if (kind === 'bow' || kind === 'gable') {
      panel(l - 0.36, h + 0.04, r + 0.36, h + 0.62, 0.18, stone, 0)
      panel(l - 0.54, h + 0.62, r + 0.54, h + 0.77, 0.33, trim, 0)
      for (const x of [l - 0.24, r + 0.07]) {
        panel(x - 0.05, y, x + 0.18, h + 0.59, 0.2, shadow, 0.02)
        panel(x, y, x + 0.14, h + 0.62, 0.235, trim, 0.19)
        panel(x - 0.08, h + 0.1, x + 0.2, h + 0.29, 0.28, stone, 0.15)
      }
      panel(l - 0.19, h + 0.14, r + 0.19, h + 0.24, 0.222, shadow)
      panel(l - 0.31, h + 0.52, r + 0.31, h + 0.62, 0.257, shadow)
      const steps = kind === 'bow' ? 16 : 2
      function crest(i, off) {
        const f = (i * 2) / steps - 1
        return [cx + f * (rad + 0.49), h + 0.77 + off + 0.68 * (1 - f * f), 0.24]
      }
      for (let i = 0; i < steps; i++) {
        const a = crest(i, 0),
          b = crest(i + 1, 0)
        face([[a[0], h + 0.77, 0.21], [b[0], h + 0.77, 0.21], b, a], 0xbbae99)
        face([a, b, crest(i + 1, 0.08), crest(i, 0.08)], shadow)
        face([crest(i, 0.08), crest(i + 1, 0.08), crest(i + 1, 0.18), crest(i, 0.18)], trim)
      }
    }
  }
}
