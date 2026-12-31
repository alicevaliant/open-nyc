import assert from 'node:assert/strict'
import test from 'node:test'
import { towerFinish } from '../src/tower-finish.js'

test('curtain daylight skips recorded finishes, plain walls, lofts, rows and the ground floor', () => {
  const day = towerFinish.slice(towerFinish.indexOf('float curtainDay'), towerFinish.indexOf('vec3 curtainSky'))
  assert.match(day, /info\.y>=2\. \|\| role<2\. \|\| role==4\. \|\| role==5\.\)return 0\.;/)
  assert.match(day, /\(1\.-night\)\*smoothstep\(facade\.y,2\.\*facade\.y,world\.y\+\.68\)/)
  assert.match(towerFinish, /if\(glass\)\{\s*#ifndef PLATE[^{}]+wall\*=[^;]*curtainDay\(\);\s*#endif/)
})

test('the daylight reflection keeps grading from 50 degrees up to the zenith', () => {
  const ramp = towerFinish.match(/,h\*\(([.\d]+)-([.\d]+)\*h\),curtainDay\(\)\)/)
  assert.ok(ramp)
  const a = Number(ramp[1]), b = Number(ramp[2])
  let last = 0
  for (const degrees of [10, 30, 50, 60, 70, 80, 90]) {
    const h = Math.sin(degrees * Math.PI / 180)
    const blue = h * (a - b * h)
    assert.ok(blue > last && blue <= 1)
    last = blue
  }
  assert.equal(last, 1)
})
