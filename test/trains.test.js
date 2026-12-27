import assert from 'node:assert/strict'
import test from 'node:test'
import Pbf from 'pbf'
import { locateTrains, readTrains } from '../src/trains.js'

const stamp = 1_800_000_000
const trip = (id, route = '7X', date = '20270115') => [
  [1, id],
  [3, date],
  [5, route],
]
const prediction = (id, arrival, sequence, relationship) => [
  [4, id],
  [2, arrival && [[2, arrival]]],
  [1, sequence],
  [5, relationship],
]
const update = (descriptor, ...stops) => [[1, descriptor], ...stops.map((stop) => [2, stop])]
const vehicle = (descriptor, stop, status, time = stamp, sequence) => [
  [1, descriptor],
  [7, stop],
  [4, status],
  [5, time],
  [3, sequence],
]
function fields(list, pbf) {
  for (const [tag, value] of list) {
    if (Array.isArray(value)) pbf.writeMessage(tag, fields, value)
    if (typeof value === 'string') pbf.writeStringField(tag, value)
    if (typeof value === 'number') pbf.writeVarintField(tag, value)
  }
}
function bytes(...entities) {
  const pbf = new Pbf()
  fields(
    [
      [
        1,
        [
          [1, '2.0'],
          [3, stamp],
        ],
      ],
      ...entities.map((entity) => [2, entity]),
    ],
    pbf,
  )
  return pbf.finish()
}

const stations = { A01: [], B02: [], C03: [], D04: [] }
const segment = (from, to, route = '7X') => [route, from, to, [0, 0, 1, 1], 120]
const aToB = segment('A01', 'B02')
const bToA = segment('B02', 'A01')
const bToC = segment('B02', 'C03')
const cToB = segment('C03', 'B02')
const dToB = segment('D04', 'B02')
const line = { stations, segments: [aToB, bToA, bToC, cToB] }
const junction = { stations, segments: [...line.segments, dToB, segment('B02', 'D04')] }

function approach(...stops) {
  const descriptor = trip('moving')
  return bytes([[4, vehicle(descriptor, 'B02N', 0)]], [[3, update(descriptor, ...stops)]])
}

test('decodes only vehicle entities and joins the matching service day, sequence, and stop', () => {
  const live = trip('morning')
  const pushed = bytes(
    [
      [4, vehicle(live, 'B02N', undefined, stamp - 2, 5)],
      [123, [[1, 'ignored extension']]],
    ],
    [[3, update(trip('morning', '7X', '20270114'), prediction('B02N', stamp + 30, 5))]],
    [
      [
        3,
        update(
          live,
          prediction('A01N', stamp - 60, 4),
          prediction('B02N', stamp + 60, 5),
          prediction('B02N', stamp + 260, 9),
        ),
      ],
    ],
    [[3, update(trip('scheduled only'), prediction('B02N', stamp + 40, 5))]],
    [
      [2, 1],
      [4, vehicle(trip('deleted'), 'B02N', 1)],
    ],
  )
  const padded = new Uint8Array(pushed.length + 8)
  padded.set(pushed, 4)
  assert.deepEqual(readTrains(padded.subarray(4, -4)), {
    timestamp: stamp,
    trains: [
      {
        route: '7X',
        stop: 'B02',
        direction: 'N',
        status: 2,
        time: stamp - 2,
        arrival: stamp + 60,
        id: 'morning',
      },
    ],
  })
})

test('places an incoming train on the directed inbound geometry and advances toward its target', () => {
  const feed = readTrains(approach(prediction('B02N', stamp + 60), prediction('C03N', stamp + 180)))
  const [train] = locateTrains(line, feed, stamp)
  assert.equal(train.segment, aToB)
  assert.equal(train.fraction, 0.5)
  assert.equal(locateTrains(line, feed, stamp + 30)[0].fraction, 0.75)
  assert.equal(locateTrains(line, feed, stamp + 70)[0].fraction, 1)
})

test('uses an explicit prior stop at a junction and does not guess when two approaches remain', () => {
  const predicted = prediction('B02N', stamp + 60)
  const following = prediction('C03N', stamp + 180)
  const ambiguous = readTrains(approach(predicted, following))
  assert.deepEqual(locateTrains(junction, ambiguous, stamp), [])
  const fromBranch = readTrains(approach(prediction('D04N', stamp - 60), predicted, following))
  assert.equal(locateTrains(junction, fromBranch, stamp)[0].segment, dToB)
  const missing = readTrains(approach(prediction('E05N', stamp - 60), predicted, following))
  assert.deepEqual(locateTrains(junction, missing, stamp), [])
})

test('uses same-route stop suffixes to exclude a known wrong-way approach', () => {
  const incoming = trip('incoming')
  const witness = trip('scheduled only')
  const feed = readTrains(
    bytes(
      [[4, vehicle(incoming, 'B02N', 2)]],
      [[3, update(incoming, prediction('B02N', stamp + 60), prediction('C03N', stamp + 180))]],
      [[3, update(witness, prediction('D04S', stamp + 90), prediction('B02S', stamp + 210))]],
    ),
  )
  const located = locateTrains(junction, feed, stamp)
  assert.equal(located.length, 1)
  assert.equal(located[0].segment, aToB)
})

test('pins a known stopped train and omits stale, future, unknown, and implausible positions', () => {
  const late = trip('late')
  const skipped = trip('skipped')
  const feed = readTrains(
    bytes(
      [[4, vehicle(trip('stopped'), 'B02S', 1)]],
      [[4, vehicle(trip('future'), 'B02N', 1, stamp + 60)]],
      [[4, vehicle(trip('stale'), 'B02N', 1, stamp - 300)]],
      [[4, vehicle(trip('unknown'), 'Z99N', 1)]],
      [[4, vehicle(late, 'B02N', 2)]],
      [[3, update(late, prediction('A01N', stamp + 600), prediction('B02N', stamp + 720))]],
      [[4, vehicle(skipped, 'B02N', 2)]],
      [[3, update(skipped, prediction('A01N', stamp - 60), prediction('B02N', stamp + 60, 2, 1))]],
    ),
  )
  assert.equal(feed.trains.find(({ id }) => id === 'skipped').arrival, 0)
  assert.deepEqual(locateTrains(line, feed, stamp), [{ ...feed.trains[0], segment: null, fraction: 1 }])
  assert.deepEqual(locateTrains(line, feed, stamp + 600), [])
})
