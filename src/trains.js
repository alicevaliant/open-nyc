import Pbf from 'pbf'

const STOPPED = 1
const IN_TRANSIT = 2
const MAX_OBSERVATION_AGE = 180
const MAX_CLOCK_SKEW = 30

function readFeedField(tag, feed, pbf) {
  if (tag === 1) feed.timestamp = pbf.readMessage(readTimestamp, {}).time ?? 0
  if (tag === 2) feed.entities.push(pbf.readMessage(readEntity, {}))
}

function readTimestamp(tag, value, pbf) {
  if (tag === 3) value.time = pbf.readVarint()
}

function readEntity(tag, entity, pbf) {
  if (tag === 2) entity.deleted = pbf.readBoolean()
  if (tag === 3) entity.update = pbf.readMessage(readTripUpdate, { stops: [] })
  if (tag === 4) entity.vehicle = pbf.readMessage(readVehicle, { status: IN_TRANSIT })
}

function readTrip(tag, trip, pbf) {
  if (tag === 1) trip.id = pbf.readString()
  if (tag === 2) trip.startTime = pbf.readString()
  if (tag === 3) trip.startDate = pbf.readString()
  if (tag === 5) trip.route = pbf.readString()
}

function readTripUpdate(tag, update, pbf) {
  if (tag === 1) update.trip = pbf.readMessage(readTrip, {})
  if (tag === 2) update.stops.push(pbf.readMessage(readStopUpdate, {}))
}

function readStopUpdate(tag, stop, pbf) {
  if (tag === 1) stop.sequence = pbf.readVarint()
  if (tag === 2) stop.arrival = pbf.readMessage(readStopTime, {}).time
  if (tag === 4) stop.id = pbf.readString()
  if (tag === 5) stop.relationship = pbf.readVarint()
}

function readStopTime(tag, event, pbf) {
  if (tag === 2) event.time = pbf.readVarint(true)
}

function readVehicle(tag, vehicle, pbf) {
  if (tag === 1) vehicle.trip = pbf.readMessage(readTrip, {})
  if (tag === 3) vehicle.sequence = pbf.readVarint()
  if (tag === 4) vehicle.status = pbf.readVarint()
  if (tag === 5) vehicle.time = pbf.readVarint()
  if (tag === 7) vehicle.id = pbf.readString()
}

function station(id) {
  return id && /^[A-Z0-9]+[NS]$/.test(id) ? id.slice(0, -1) : ''
}

function scheduled(stop) {
  // SKIPPED or NO_DATA stops cannot supply arrival evidence.
  return stop && (!stop.relationship || stop.relationship === 3)
}

function matchingStop(vehicle, stops) {
  const matches = []
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i]
    if (vehicle.sequence && stop.sequence) {
      if (vehicle.sequence === stop.sequence && (!stop.id || stop.id === vehicle.id)) return i
    } else if (stop.id === vehicle.id) matches.push(i)
  }
  return matches.length === 1 ? matches[0] : -1
}

const edge = (route, from, to) => `${route}/${from}/${to}`
const junction = (route, to) => `${route}/${to}`
const directionBit = (dir) => (dir === 'N' ? 1 : 2)
const tripStart = (trip) => `${trip.startDate ?? ''}/${trip.startTime ?? ''}`

// Keep the snapshot-local direction evidence out of the public feed records.
const feedPaths = new WeakMap()

export function readTrains(bytes) {
  const pbf = new Pbf(bytes)
  const { timestamp = 0, entities } = pbf.readFields(readFeedField, { entities: [] })
  if (pbf.pos !== pbf.length) throw new Error('Truncated GTFS Realtime feed')
  const updates = new Map()
  const directions = new Map()
  for (const { deleted, update } of entities) {
    if (deleted || !update?.trip?.id) continue
    const { trip, stops } = update
    const list = updates.get(trip.id) ?? []
    list.push(update)
    updates.set(trip.id, list)
    if (!trip.route) continue
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1],
        b = stops[i]
      if (!scheduled(a) || !scheduled(b)) continue
      const from = station(a.id),
        to = station(b.id)
      const direction = a.id?.at(-1)
      if (!from || !to || from === to || direction !== b.id.at(-1)) continue
      const key = edge(trip.route, from, to)
      directions.set(key, (directions.get(key) ?? 0) | directionBit(direction))
    }
  }
  const trains = []
  const neighbors = new WeakMap()
  for (const { deleted, vehicle } of entities) {
    if (deleted || !vehicle?.trip?.id) continue
    const { trip, status, time = 0 } = vehicle
    const stop = station(vehicle.id)
    if (!stop || !(status === 0 || status === STOPPED || status === IN_TRANSIT)) continue
    const compatible = (updates.get(trip.id) ?? []).filter(
      ({ trip: u }) =>
        (!trip.route || !u.route || trip.route === u.route) &&
        (!trip.startDate || !u.startDate || trip.startDate === u.startDate) &&
        (!trip.startTime || !u.startTime || trip.startTime === u.startTime),
    )
    // An id can recur by service day; never match an ambiguous update.
    const exact = compatible.filter(({ trip: u }) => tripStart(u) === tripStart(trip))
    const update = exact.length === 1 ? exact[0] : compatible.length === 1 ? compatible[0] : null
    const route = trip.route || update?.trip.route
    if (!route) continue
    const direction = vehicle.id.at(-1)
    const stops = update?.stops ?? []
    const i = matchingStop(vehicle, stops)
    const arrival = scheduled(stops[i]) ? Math.max(0, stops[i].arrival ?? 0) : 0
    const train = { route, stop, direction, status, time, arrival, id: trip.id }
    const neighbor = (j) => {
      const other = stops[j]
      return scheduled(other) && other.id?.at(-1) === direction ? station(other.id) : ''
    }
    if (i >= 0) neighbors.set(train, { previous: neighbor(i - 1), next: neighbor(i + 1) })
    trains.push(train)
  }
  const feed = { timestamp, trains }
  feedPaths.set(feed, { directions, neighbors })
  return feed
}

// Static indexes live no longer than the immutable network object. Localization
// only looks at the small number of edges incident to each train's target.
const indexes = new WeakMap()
function networkIndex(network) {
  let index = indexes.get(network)
  if (index) return index
  index = { incoming: new Map(), edges: new Map() }
  for (const segment of network.segments) {
    const [route, from, to, , duration] = segment
    if (from === to || !Number.isFinite(duration) || duration <= 0) continue
    const key = junction(route, to)
    const candidates = index.incoming.get(key) ?? []
    candidates.push(segment)
    index.incoming.set(key, candidates)
    index.edges.set(edge(route, from, to), segment)
  }
  indexes.set(network, index)
  return index
}

function inbound(train, index, paths) {
  const { route, stop, direction } = train
  const { previous, next } = paths?.neighbors.get(train) ?? {}
  if (previous) return index.edges.get(edge(route, previous, stop))
  const candidates = index.incoming.get(junction(route, stop)) ?? []
  const own = directionBit(direction)
  const opposite = own ^ 3
  const continuing = next && index.edges.has(edge(route, stop, next))
  let candidate, supported
  for (const segment of candidates) {
    const from = segment[1]
    const forwardKey = edge(route, from, stop)
    const reverseKey = edge(route, stop, from)
    const evidence = paths?.directions.get(forwardKey) ?? 0
    const reverse = paths?.directions.get(reverseKey) ?? 0
    // A planned departure toward the same station does not establish a U-turn.
    if (next === from || evidence === opposite || (evidence === 0 && reverse === own)) continue
    if (candidate) return // Ambiguous approach at a branch.
    candidate = segment
    supported = evidence === own || reverse === opposite || continuing || !index.edges.has(reverseKey)
  }
  return supported ? candidate : undefined
}

function recent(timestamp, now) {
  return timestamp > 0 && now - timestamp <= MAX_OBSERVATION_AGE && timestamp - now <= MAX_CLOCK_SKEW
}

export function locateTrains(network, feed, now) {
  if (!Number.isFinite(now) || !recent(feed.timestamp, now)) return []
  const index = networkIndex(network)
  const paths = feedPaths.get(feed)
  const located = []
  for (const train of feed.trains) {
    if (!Object.hasOwn(network.stations, train.stop)) continue
    const observed = train.time || feed.timestamp
    if (!recent(observed, now) || observed - feed.timestamp > MAX_CLOCK_SKEW) continue
    if (train.status === STOPPED) {
      located.push({ ...train, segment: null, fraction: 1 })
      continue
    }
    if (train.status !== 0 && train.status !== IN_TRANSIT) continue
    if (!(train.arrival > 0)) continue
    const segment = inbound(train, index, paths)
    if (!segment) continue
    const duration = segment[4]
    const remaining = train.arrival - Math.max(now, observed)
    // Do not extrapolate past the target or onto an earlier leg when the ETA
    // is inconsistent with the representative travel time.
    if (remaining < -30 || train.arrival - observed > duration + Math.max(30, duration / 2)) continue
    const fraction = Math.min(1, Math.max(0, 1 - remaining / duration))
    located.push({ ...train, segment, fraction })
  }
  return located
}
