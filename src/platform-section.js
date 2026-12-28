import { heading, trainOffset } from './rail.js'
import { boxes, carriage, platform } from './cutaway.js'
import { routeColor, routesFor } from './metro-routes.js'

// A platform is a street-level illustration, not an arbitrary slice through
// all nearby lines. Unroll the final approach onto the same straight rails as
// the island. Do not let a crossing branch drive through this station.
export function platformTrain(stop, graph, train) {
  const path = graph.paths.get(train.segment)
  let distance = 0
  if (path) {
    if (path.from === stop) distance = train.fraction * path.length
    else if (path.to === stop) distance = (train.fraction - 1) * path.length
    else return
    if (Math.abs(distance) > 164) return
  } else if (train.stop !== stop.id) return
  const direction = stop.headings.get(train.route + train.direction) ?? heading(stop)
  const dz = Math.cos(direction - heading(stop)) < 0 ? -1 : 1
  const x = -dz * trainOffset(train.route, stop.islands - 1)
  return { x, z: distance * dz, dz }
}

// At most one consist per illustrated track at any point. A stopped report
// takes precedence over a coincident ETA on the same simplified track.
export function platformTrains(stop, graph, reports) {
  const candidates = []
  for (const train of reports) {
    const pose = platformTrain(stop, graph, train)
    if (pose) candidates.push({ ...pose, route: train.route })
  }
  const stock = []
  for (const pose of candidates.sort((a, b) => Math.abs(a.z) - Math.abs(b.z))) {
    if (!stock.some((s) => s.x === pose.x && Math.abs(s.z - pose.z) < 128)) stock.push(pose)
  }
  return stock
}

export function platformStock(group, graph) {
  // Only centers within ±112 m: at most 15 cars per lane at 15.95 m spacing.
  const batch = boxes(group, 4 * 15 * 54)
  let last, station
  return (stop, reports) => {
    if (station === stop && reports === last) return
    station = stop
    last = reports
    batch.reset()
    for (const { x, z, dz, route } of platformTrains(stop, graph, reports)) {
      for (let i = 0; i < 8; i++) {
        const center = z + (3.5 - i) * 15.95 * dz
        if (Math.abs(center) > 112) continue
        const box = batch.frame({ x, y: 0, z: center, dx: 0, dz })
        carriage(box, route, true, i === 0, i === 7, true)
      }
    }
    batch.commit()
  }
}

function tunnel(box, width, islands, through) {
  box(0, 0, 5.43, width * 2, 86, 0.5, 0x172530)
  for (const side of [-1, 1]) {
    box(0, side * 65.5, 5.43, width * 2, 19, 0.5, 0x172530)
    for (const x of islands) {
      const top = islands.length === 2 ? 10.5 : 8
      const span = width / islands.length - 1.52
      for (const edge of [-1, 1]) {
        box(x + edge * (1.52 + span / 2), side * 49.5, 5.43, span, 13, 0.5, 0x172530)
        box(x + edge * 1.58, side * 49.5, (top + 3.5) / 2, 0.12, 13, top - 3.5, 0x638185)
      }
      box(x, side * 49.5, top, 3.2, 13, 0.2, 0xf8dfb4)
      box(x, side * 56, (top + 3.5) / 2, 3, 0.12, top - 3.5, 0x2e4856)
    }
  }
  for (let z = -68; z <= 68; z += 8) {
    if (Math.abs(z) < 43 || Math.abs(z) > 56) box(0, z, 4.99, width * 2, 0.32, 0.38, 0x385061)
    for (const side of [-1, 1]) box(side * (width - 0.13), z, 2.41, 0.28, 0.31, 4.82, 0x365261)
  }
  for (const side of [-1, 1]) {
    for (const d of [0.5, 1, 1.5]) box(side * (width - d), 0, 4.69, 0.15, 144, 0.15, 0x385061)
    for (const y of [0.8, 0.94, 1.08]) box(side * (width - 0.3), 0, y, 0.12, 146, 0.1, 0x151b22)
    if (!through) box(0, side * 74, 3, width * 2 + 4, 0.4, 10, 0x070d13)
  }
}

function canopy(box, cut) {
  box(0, 0, 5.04, 5.58, 80, 0.28, 0x284758)
  for (const side of [-1, 1]) {
    // A covered landing beyond the stair, rather than a flight into empty sky.
    box(0, side * 51.4, 5.31, 3.1, 3.4, 0.3, 0x40545a)
    box(0, side * 53, 4.75, 3.1, 0.18, 6.5, 0x396462)
    box(0, side * 47, 8, 3.34, 12.3, 0.3, 0x315052)
    for (const edge of [-1, 1]) box(edge * 1.51, side * 47, 4.75, 0.12, 12, 6.5, 0x456c73)
    box(side * 2.73, 0, 4.91, 0.14, 80, 0.42, 0x396462)
    box(side * 2.73, 0, 4.71, 0.17, 80, 0.065, 0xdfd8aa)
    box(side * 6.45, 0, cut ? 3 : 0.84, 0.2, 214, cut ? 6 : 1.8, 0x435460)
    box(side * 6.45, 0, cut ? 6 : 1.77, 0.32, 214, 0.12, 0xb6c4c4)
    for (let z = -96; z <= 96; z += 4)
      box(side * 6.33, z, cut ? 3 : 0.9, 0.22, 0.16, cut ? 6 : 1.8, 0x293b45)
  }
}

export function stationSection(batch, stop, finish, through = false) {
  batch.reset()
  const box = batch.frame({ x: 0, y: 0, z: 0, dx: 0, dz: 1 })
  const underground = stop.structure === 'Subway'
  const islands = stop.islands === 2 ? [-6.3, 6.3] : [0]
  const width = islands.length === 2 ? 12.7 : 6.4
  const accent = parseInt(routeColor(routesFor(stop.routes)[0]).slice(1), 16)
  if (underground) tunnel(box, width, islands, through)
  else canopy(box, stop.structure === 'Open Cut')
  box(0, 0, -0.52, width * 2 + 0.2, 214, 1, 0x14202a)
  for (const x of islands) {
    platform(batch.frame({ x, y: 0, z: 0, dx: 0, dz: 1 }), x, accent, true)
    for (const side of [-1, 1]) {
      const lane = x + side * 4.45
      for (let z = -104; z <= 104; z += 1.5) box(lane, z, 0.05, 2.45, 0.28, 0.15, 0x444147)
      for (const r of [-0.73, 0.73]) {
        box(lane + r, 0, 0.19, 0.13, 212, 0.17, 0x697889)
        box(lane + r, 0, 0.28, 0.15, 212, 0.04, 0xb4c4c9)
      }
      for (let z = -36; z <= 36; z += 8) {
        box(x + side * 1.68, z, 4.63, 0.37, 5.75, 0.14, 0x1c3037)
        for (const dx of [-0.074, 0.074]) box(x + side * 1.68 + dx, z, 4.54, 0.11, 5.6, 0.08, 0xfff5d8)
      }
    }
  }
  finish(stop, width, islands, box, through)
  batch.commit()
}
