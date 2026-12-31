import test from 'node:test'
import assert from 'node:assert/strict'
import { pavement } from '../src/pavement.js'

test('grazing views spread the granite highlight without adding light', () => {
  const profile = pavement.match(
    /float lip=\(1\.-smoothstep\(([.\d]+),([.\d]+)\+aa\.y,abs\(info\.y\)\)\)\*([.\d]+)\/\(([.\d]+)\+aa\.y\)/,
  )
  assert.ok(profile)
  const [core, edge, gain, width] = profile.slice(1).map(Number)
  const resolved = (core + edge) / 2
  assert.ok(core > 0 && edge > core && resolved < 0.23 / 2)
  for (const aa of [0, 0.02, 0.12, 0.3, 1]) {
    const peak = gain / (width + aa)
    // Area before cropping to the real cap. Cropping can only reduce it.
    const area = peak * (core + (edge + aa - core) / 2)
    assert.ok(peak > 0 && peak <= 1)
    assert.ok(Math.abs(area - resolved) < 1e-6)
  }
})
