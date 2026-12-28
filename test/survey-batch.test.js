import { test } from 'node:test'
import assert from 'node:assert/strict'
import { manifest, checkBatch } from '../scripts/survey-batch.js'
import { surveyQueue } from '../scripts/survey-queue.js'

const base = 'a'.repeat(40),
  candidate = 'b'.repeat(40)
const job = {
  bin: 1027461,
  kind: 'frontage',
  cell: '7,-28',
  face: '101115-west-62nd-street',
  id: '1027461-176873--635197',
  expected: 'TKTS',
}
const batch = manifest(base, [job])
const hold = {
  job,
  base,
  reader: 'one',
  author: 'two',
  decision: 'research',
  observed: 'roof only',
  inferred: 'no inference',
  unknown: 'entrance',
  check: { result: 'no facade; fit not run' },
  next: 'obtain a dated street view',
}
const trial = {
  ...hold,
  decision: 'candidate',
  candidate,
  source: 'https://example.org/source',
  date: '2024',
  delta: 'recess the entrance',
  check: { result: 'passed', command: 'node --test', passed: true, candidate },
  review: {
    reviewer: 'three',
    candidate,
    identity: 'matched slot',
    overlay: 'aligned header',
    street: 'oblique checked',
    geometry: 'walk clear',
    fallback: 'original intact',
  },
}

test('a dry run can return fifty distinct holds, never manufactured approvals', () => {
  const jobs = surveyQueue('frontage', 50),
    reports = jobs.map((job) => ({ ...hold, job })).reverse()
  assert.deepEqual(checkBatch(manifest(base, jobs), reports), { keep: 0, research: 50, candidate: 0 })
  assert.throws(() => checkBatch(manifest(base, jobs), reports.slice(1)), /one report/)
  assert.throws(() => checkBatch(manifest(base, jobs), [reports[1], ...reports.slice(1)]), /Duplicate/)
})
test('shared write targets collide even with different slots or tile hints', () => {
  assert.throws(() => manifest(base, [job, { ...job, face: 'other' }]), /Duplicate BIN/)
  assert.throws(() => manifest(base, [job, { ...job, bin: 1027462, id: '1027462-1-2' }]), /Shared face/)
  assert.throws(() => manifest(base, [{ ...job, id: '1027461-invalid' }]), /identity/)
  const other = { kind: 'building', bin: 1027462, tile: [4824, 6156], cell: job.cell }
  assert.equal(manifest(base, [job, other]).jobs.length, 2)
  assert.throws(() => manifest(base, [other, { ...other, tile: [4825, 6156] }]), /Duplicate BIN/)
})
test('the exact assigned target and base travel with the reading', () => {
  assert.equal(checkBatch(batch, [hold]).research, 1)
  for (const overrides of [
    { job: { ...job, expected: 'changed' } },
    { job: { ...job, id: job.id + '1' } },
    { base: candidate },
    { author: hold.reader },
    { observed: '' },
    { decision: 'accepted' },
    { check: null },
    { candidate },
  ])
    assert.throws(() => checkBatch(batch, [{ ...hold, ...overrides }]))
})
test('a candidate needs independent visual review and passing checks on the same revision', () => {
  assert.equal(checkBatch(batch, [trial]).candidate, 1)
  const { check, review } = trial
  for (const patch of [
    { review: null },
    { review: { ...review, candidate: base } },
    { review: { ...review, reviewer: 'one' } },
    { review: { ...review, street: '' } },
    { check: { ...check, passed: false } },
    { check: { ...check, candidate: base } },
    { source: 'http://example.org' },
    { date: '2024-02-31' },
    { delta: '' },
  ])
    assert.throws(() => checkBatch(batch, [{ ...trial, ...patch }]))
})
