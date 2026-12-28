import { TILE, clamp } from './geo.js'
import { cutCircle, nearCircle } from './rotary.js'
import { parkIndex } from './relief.js'
import { terrainEye } from './terrain.js'

// OpenMapTiles has buffered linework. Clip each road to its owning tile
// before joining adjacent tiles, otherwise the same curb gets two rows of cars.
export function addRoad(out, x0, z0, x, z, X, Z, width, oneWay) {
  let start = 0,
    end = 1
  for (const [a, b, min] of [
    [x, X, x0],
    [z, Z, z0],
  ]) {
    if (a === b) {
      if (a < min || a >= min + TILE) return
    } else {
      const l = (min - a) / (b - a),
        r = (min + TILE - a) / (b - a)
      start = Math.max(start, Math.min(l, r))
      end = Math.min(end, Math.max(l, r))
    }
  }
  if (end <= start) return
  if (oneWay === -1) [start, end] = [end, start]
  out.push(
    x + (X - x) * start,
    z + (Z - z) * start,
    x + (X - x) * end,
    z + (Z - z) * end,
    width / 2,
    oneWay ? 1 : 0,
  )
}

// Intersections are often in the middle of a long avenue feature, not
// endpoints. Split at actual crossings, ignoring nearly parallel carriageways.
function intersect(a, b) {
  const det = a.dx * b.dz - a.dz * b.dx
  if (Math.abs(det) < 0.53) return
  const x = b.x - a.x,
    z = b.z - a.z
  const t = (x * b.dz - z * b.dx) / det,
    u = (x * a.dz - z * a.dx) / det
  if (t < -0.65 || t > a.length + 0.65 || u < -0.65 || u > b.length + 0.65) return
  function cut(r, at, other, entry, facing) {
    const span = other.w / Math.abs(det)
    // Bits 1 and 2 mark an entering arm on the left and right curbs.
    // An endpoint within the join tolerance doesn't enter that side.
    let sides = 0
    if (entry > 0.65) sides |= facing > 0 ? 1 : 2
    if (entry < other.length - 0.65) sides |= facing > 0 ? 2 : 1
    r.cuts.push({ lo: at - span, hi: at + span, sides })
  }
  cut(a, t, b, u, det)
  cut(b, u, a, t, -det)
}

// The survey rectangle extends past the terrain. CPW and Fifth lie up to
// five metres inside its blank margins. Keep the whole avenue and its city
// approaches, but not roads that continue into the surveyed park interior.
function parkMargin(x, z, dx, dz) {
  const a = terrainEye({ x, z }).u,
    b = terrainEye({ x: x + dx, z: z + dz }).u
  return Math.max(a, b) < 7 || Math.min(a, b) > 864 - 7
}

export function blocks(tiles, p) {
  const nearby = []
  for (const data of tiles)
    for (let k = 0; k < data.length; k += 6) {
      const x = data[k],
        z = data[k + 1],
        u = data[k + 2] - x,
        v = data[k + 3] - z
      const length = Math.hypot(u, v)
      if (length < 0.1) continue
      const dx = u / length,
        dz = v / length
      const along = (p.x - x) * dx + (p.z - z) * dz
      const t = clamp(along, 0, length)
      const distance = Math.hypot(x + dx * t - p.x, z + dz * t - p.z)
      if (distance > 255) continue
      // A transverse can end just outside the survey at Fifth. Looking only
      // at the closest point would spawn its lamps in the park as we pass.
      const inPark = parkIndex(x + dx * t, z + dz * t) >= 0 || parkIndex(x + u / 2, z + v / 2) >= 0
      // Empty SW corner of the rectangular survey contains the rotary and
      // the first pieces of Central Park South and Central Park West.
      if (
        inPark &&
        !parkMargin(x, z, u, v) &&
        !nearCircle(x + dx * t, z + dz * t, 66) &&
        !nearCircle(x + u / 2, z + v / 2, 66)
      )
        continue
      nearby.push({
        x,
        z,
        dx,
        dz,
        w: data[k + 4],
        oneWay: !!data[k + 5],
        length,
        distance,
        along,
        cuts: [],
      })
    }
  nearby.sort((a, b) => a.distance - b.distance)
  const roads = nearby.slice(0, 192)
  for (let i = 0; i < roads.length; i++) for (let j = 0; j < i; j++) intersect(roads[i], roads[j])
  const runs = []
  for (const road of roads) {
    if (road.distance > 205) continue
    const { along, length, cuts } = road
    let start = 0
    function emit(end) {
      const lo = Math.max(start, along - 222),
        hi = Math.min(end, along + 222)
      if (hi - lo > 1)
        runs.push({
          ...road,
          lo,
          hi,
          begin: start > 0 && lo === start,
          finish: end < length && hi === end,
        })
    }
    cutCircle(road)
    cuts.sort((a, b) => a.lo - b.lo)
    // Tile seams and shared centerline nodes can report the same junction
    // twice, once from each arm. Merge before deciding what curb to keep.
    let merged = 0
    for (const cut of cuts) {
      const previous = cuts[merged - 1]
      if (previous && cut.lo <= previous.hi) {
        previous.hi = Math.max(previous.hi, cut.hi)
        previous.sides |= cut.sides
      } else cuts[merged++] = cut
    }
    cuts.length = merged
    for (const { lo, hi } of cuts) {
      emit(lo)
      start = Math.max(start, hi)
    }
    emit(length)
  }
  return { roads, runs }
}
