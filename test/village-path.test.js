import assert from 'node:assert/strict'
import test from 'node:test'
import { auditVillage, auditLanes } from '../scripts/village-path.js'

test('the sidewalk never continues through the Village carriageways', () => {
  assert.ok(auditLanes() > 18000)
})

test('both Village landings connect on foot, with and without illustrated detail', () => {
  const rows = auditVillage()
  assert.equal(rows.length, 4)
  for (const { mode, from, entry, meters, sidewalk, clearance } of rows) {
    const label = `${mode}, ${from}`
    assert.ok(Math.abs(entry + 0.68) < 0.02, `${label}: not on the sidewalk (${entry})`)
    assert.ok(meters > 250 && sidewalk > 0.84 * meters, `${label}: ${sidewalk} of ${meters} m paved`)
    assert.ok(Number.isFinite(clearance) && clearance > 1, `${label}: trunk distance ${clearance}`)
  }
})
