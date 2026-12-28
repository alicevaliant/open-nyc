// node scripts/village-path.js — offline street QA, not a camera path.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Mesh, Scene } from 'three'
import { eighthCorner } from '../src/eighth-corner.js'
import { ace14 } from '../src/ace14.js'
import { streetCanopy, walkSurface } from '../src/blocks.js'
import { cubbyhole } from '../src/cubbyhole.js'
import { unlisted } from '../src/geo.js'
import { mergeTrees, shellFor } from '../src/inventory.js'
import { parkDetail } from '../src/park-detail.js'
import { bindBays } from '../src/road-layout.js'
import { blocks } from '../src/road-network.js'
import { streets } from '../src/streets.js'
import { citySurface } from '../src/surfaces.js'
import { Batch, buildLayers, decode } from '../src/tiles.js'
import { villageDetail } from '../src/village-detail.js'
import { landing, stride } from '../src/walk.js'

// OpenFreeMap 14/4824/6158 transportation footways, adjusted within the
// sidewalk to clear the Jackson Square bins and the trees south of Horatio.
const bends = [
  [110.6, -2832.8], // just east of the trunk at the fork
  [106.4, -2826.5], // Greenwich Avenue crossing
  [94.1, -2810.2],
  [86, -2801], // opposite the end of West 13th
  [62, -2769.5],
  [55, -2768.6],
  [55, -2762], // Horatio Street crossing
  [49.5, -2756.4],
  [8.7, -2708.7], // turn onto West 4th and cross Jane Street
  [8.7, -2634.5],
]

function mesh({ position, index }) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return new Mesh(geometry)
}

function district() {
  const load = (name) => gunzipSync(readFileSync(`public/${name}.gz`))
  const trees = JSON.parse(load('records/southern-trees'))
  const parking = JSON.parse(load('records/parking'))
  const amenities = JSON.parse(load('records/amenities'))
  const roads = [],
    trunks = []
  // W 4th runs next to a tile seam. Both tiles supply road and tree data.
  const tiles = [4823, 4824].map((tx) => {
    const key = `${tx},6158`
    const layers = decode(load(`harbor/14-${tx}-6158`))
    const batches = buildLayers(layers, tx, 6158, () => null, undefined, undefined, {
      lots: parking[key],
      replacement: shellFor(key),
      gardens: parkDetail(amenities[key], layers, tx, 6158),
    })
    const [base] = batches
    bindBays(base.roads, base.bays)
    roads.push(base.roads)
    const crowns = streetCanopy(key, mergeTrees(base.crowns, trees[key]))
    for (let i = 0; i < crowns.length; i += 4) {
      const x = crowns[i],
        z = crowns[i + 2]
      if (x > -10 && x < 140 && z > -2870 && z < -2620) trunks.push([x, z])
    }
    return batches.map(mesh)
  })
  const street = streets(new Scene(), undefined, mesh)
  const ground = citySurface({
    street,
    tileAt: (x) => tiles[x < 0 ? 0 : 1],
    ground: () => 0,
    landmarks: mesh(new Batch().pack()),
  })
  const views = Object.entries({ ace14, cubbyhole, villageDetail, eighthCorner }).map(
    ([name, build]) => {
      const detail = new Batch()
      build(detail)
      return walkSurface(name, detail.pack())
    },
  )
  function illustrated(x, z) {
    let h = ground(x, z)
    for (const sample of views) h = sample(x, z, h)
    return h
  }
  return { roads, street, trunks, ground, illustrated }
}

// Walking over a misplaced slab is possible, so a successful traversal alone
// doesn't test the carriageway. Check the full drawing, including returns on
// the building tiles. Cars, structures and furniture are not paving.
export function auditLanes() {
  const { roads, street, illustrated } = district()
  const p = { x: 62, z: -2745, y: 1 }
  street.update(p, roads)
  let samples = 0
  for (const { x, z, dx, dz, length, w } of blocks(roads, p).roads) {
    for (let s = 0.2; s < length; s += 0.4) {
      for (const f of [-0.9, -0.5, 0, 0.5, 0.9]) {
        const u = x + s * dx - f * w * dz,
          v = z + s * dz + f * w * dx
        if (u < -26 || u > 160 || v < -2880 || v > -2600) continue
        samples++
        const h = illustrated(u, v)
        if (h > -0.76 && h < -0.61) throw Error(`Sidewalk in roadway at ${u}, ${v}: ${h}`)
      }
    }
  }
  return samples
}

export function auditVillage() {
  const { roads, street, trunks, ground, illustrated } = district()
  const station = unlisted.find((p) => p.walk === 'ace-14')
  const corner = unlisted.find((p) => p.walk === 'cubbyhole')
  if (!station || !corner) throw new Error('Missing Village sidewalk entry')
  function cross(start, finish, points, surface) {
    street.update({ ...start, y: 1 }, roads)
    const p = landing(roads, start, surface)
    if (!p) throw new Error(`Cannot land at ${start.walk}`)
    let meters = 0,
      sidewalk = 0,
      clearance = Infinity
    const entry = surface(p.x, p.z)
    if (Math.hypot(p.x - start.x, p.z - start.z) > 0.001)
      throw new Error(`Landing displaced at ${start.walk}`)
    for (const [x, z] of [...points, [finish.x, finish.z]]) {
      const distance = Math.hypot(x - p.x, z - p.z)
      const count = Math.ceil(distance / 0.2)
      p.yaw = Math.atan2(x - p.x, p.z - z)
      for (let i = 0; i < count; i++) {
        street.update(p, roads)
        stride(p, surface, 1, 0, distance / count)
        const h = surface(p.x, p.z)
        if (h < -1.04 || h > -0.63) throw new Error(`Off pavement at ${p.x}, ${p.z}: ${h}`)
        if (h > -0.72) sidewalk += distance / count
        for (const [u, v] of trunks) clearance = Math.min(clearance, Math.hypot(u - p.x, v - p.z))
      }
      if (Math.hypot(p.x - x, p.z - z) > 0.001)
        throw new Error(`Blocked approaching ${x}, ${z} at ${p.x}, ${p.z}`)
      meters += distance
    }
    const mode = surface === ground ? 'Geometry' : 'Illustrated'
    return { mode, from: start.walk, entry, meters, sidewalk, clearance }
  }
  return [ground, illustrated].flatMap((surface) => [
    cross(station, corner, bends, surface),
    cross(corner, station, bends.toReversed(), surface),
  ])
}

if (import.meta.main) {
  const rows = auditVillage().map(({ mode, from, entry, meters, sidewalk, clearance }) => ({
    mode,
    from,
    grade: entry.toFixed(2),
    meters: meters.toFixed(2),
    sidewalk: sidewalk.toFixed(2),
    nearestTrunk: clearance.toFixed(2),
  }))
  console.table(rows)
}
