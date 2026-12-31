import assert from 'node:assert/strict'
import test from 'node:test'
import { frameReadout } from '../src/frame-readout.js'

function setup() {
  const panel = { hidden: true },
    canvas = { width: 648, height: 402 }
  const toggle = {
    checked: false,
    click() {
      this.checked = !this.checked
      this.onchange()
    },
  }
  let requests = 0
  const stats = frameReadout(panel, toggle, () => requests++)
  const render = { calls: 15, triangles: 23040 }
  const draw = (now) => stats.begin(render, false)?.(now, render, canvas)
  return { panel, stats, render, canvas, draw, requests: () => requests }
}

test('frame stats need no clock or refresh while disabled and only request one initial frame', () => {
  const { stats, render, panel, draw, requests } = setup()
  assert.equal(stats.begin(render, false), undefined)
  stats.toggle()
  draw(0)
  assert.equal(panel.textContent, '648×402\n23,040 triangles · 15 calls')
  for (let i = 1; i <= 9; i++) draw((i * 100) / 3)
  assert.match(panel.textContent, /30.0 fps · 33.3 ms/)
  draw(1800)
  assert.doesNotMatch(panel.textContent, /fps/)
  stats.toggle()
  assert.equal(requests(), 1)
  assert.ok(panel.hidden)
})

test('a reflection is counted once even when the next render resets the same object', () => {
  const { stats, render, panel, canvas } = setup()
  stats.toggle()
  const finish = stats.begin(render, true)
  render.calls = 25
  render.triangles = 98000
  finish(0, render, canvas)
  assert.match(panel.textContent, /121,040 triangles · 40 calls/)
  const pending = stats.begin(render, true)
  stats.toggle()
  pending(1000, render, canvas)
  assert.equal(panel.textContent, '')
})
