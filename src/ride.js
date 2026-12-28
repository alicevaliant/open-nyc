import { clamp } from './geo.js'

// Preserve the GTFS variant and stop pair; the same service can take a
// different branch or skip a local stop. Durations are median running times.
export function departures(graph, id) {
  const options = []
  for (const [segment, path] of graph.paths) {
    if (path.from.id !== id) continue
    const [route, from, to, , seconds] = segment
    options.push({ ...path, seconds, key: [from, route, to].join(',') })
  }
  return options
}

export function rideLink(hash) {
  const match = /^#ride=(([A-Z0-9]+),[A-Z0-9]+,[A-Z0-9]+)$/.exec(hash)
  if (match) return { id: match[2], ride: match[1] }
}

export function clock(seconds) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

// Constant cruise with a linear acceleration and braking ramp. Position and
// suspension are functions of trip time so scrubbing works in both directions.
export function ridePose(trip, seconds, reduced = false) {
  const t = clamp(seconds, 0, trip.seconds)
  const ramp = Math.min(16, trip.seconds / 4)
  const cruise = trip.length / (trip.seconds - ramp)
  const remaining = trip.seconds - t
  const velocity = cruise * Math.min(1, t / ramp, remaining / ramp)
  const distance =
    t < ramp
      ? (velocity * t) / 2
      : remaining < ramp
        ? trip.length - (velocity * remaining) / 2
        : (t - ramp / 2) * cruise
  const amount = reduced ? 0 : Math.min(1, velocity / 9)
  const lift = amount * (0.021 * Math.sin(0.47 * distance) + 0.011 * Math.sin(0.91 * distance))
  const roll = amount * (0.009 * Math.sin(0.22 * distance) + 0.004 * Math.sin(0.43 * distance))
  return { distance, velocity, lift, roll }
}
