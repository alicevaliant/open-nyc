import { readFileSync } from 'node:fs'
import { register } from 'node:module'
import assert from 'node:assert/strict'
import test from 'node:test'
import { project, geographic } from '../src/geo.js'

// Node has no stylesheet loader; Vite handles this side-effect import in the app.
register(
  new URL(
    `data:text/javascript,${encodeURIComponent(`
  export function load(url, context, next) {
    if (url.endsWith('/src/atlas.css')) return { format: 'module', source: '', shortCircuit: true }
    if (url.endsWith('/src/worker.js?worker&inline')) {
      return { format: 'module', source: 'export default class TileWorker {}', shortCircuit: true }
    }
    return next(url, context)
  }
`)}`,
  ),
)

function element() {
  return {
    children: [],
    querySelector() {
      return null
    },
    set textContent(value) {
      this.children = []
      this.text = value
    },
    get textContent() {
      return this.text
    },
    style: { setProperty() {} },
    setAttribute() {},
    before() {},
    after() {},
    append(...children) {
      this.children.push(...children)
    },
    replaceChildren(...children) {
      this.children = children
    },
  }
}

function stubDialog() {
  const elements = new Map()
  const querySelector = (key) => {
    if (!elements.has(key)) elements.set(key, element())
    return elements.get(key)
  }
  const dialog = querySelector('#atlas')
  const sheet = querySelector('#sheet')
  const west = { dataset: { step: '-1,0' } }
  let paints = 0
  Object.assign(dialog, {
    querySelector,
    querySelectorAll: () => [west],
    showModal() {
      this.open = true
    },
    close() {
      this.open = false
      this.onclose()
    },
    addEventListener(name, listener) {
      this['on' + name] = listener
    },
  })
  Object.assign(sheet, {
    width: 512,
    height: 512,
    getContext: () =>
      new Proxy(
        {},
        {
          get: (_, key) => () => {
            if (key === 'setTransform') paints++
          },
        },
      ),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 256, height: 256 }),
  })
  return { dialog, sheet, west, querySelector, paintCount: () => paints }
}

const coordsText = (x, z) => {
  const { lat, lon } = geographic(x, z)
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`
}

test('local atlas distinguishes building inspection from point flight and ignores stale sheets', async (t) => {
  const { dialog, sheet, west, querySelector, paintCount } = stubDialog()
  let finishFetch
  const payload = readFileSync(new URL('../public/records/nyc.gz', import.meta.url))
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url) === 'http://127.0.0.1:5180/records/districts.gz') return new Response('[]')
    assert.equal(String(url), 'http://127.0.0.1:5180/records/nyc.gz')
    await new Promise((resolve) => {
      finishFetch = resolve
    })
    return new Response(payload)
  })
  globalThis.document = { baseURI: 'http://127.0.0.1:5180/', querySelector, createElement: element }
  globalThis.Path2D = class {
    lineTo() {}
    closePath() {}
  }
  t.after(() => {
    delete globalThis.document
    delete globalThis.Path2D
  })
  const { atlas } = await import('../src/atlas.js')
  const actions = []
  const notes = Promise.withResolvers()
  const open = atlas(
    { studyFor: () => notes.promise },
    (value) => actions.push(['building', value]),
    (value) => actions.push(['flight', value]),
  )
  const button = querySelector('#fly-block')
  const point = project(-73.985656, 40.748441)
  const old = open({ x: 20000, z: 20000 })
  assert.equal(button.disabled, true)
  assert.equal(sheet.onclick, null)
  const latest = open(point)
  finishFetch()
  await Promise.all([old, latest])
  assert.equal(fetch.mock.callCount(), 2)
  assert.equal(paintCount(), 1)
  assert.equal(sheet.tabIndex, 0)
  assert.equal(button.textContent, 'Inspect building in 3D')
  button.onclick()
  assert.equal(dialog.open, false)
  assert.equal(actions[0][0], 'building')
  assert.equal(actions[0][1].bin, 1015862)
  assert.equal(actions[0][1].highlight, true)

  // The wall hit can be in the street. The BIN, not its projected
  // coordinates, determines which outline the atlas should select.
  const offWall = { x: point.x + 75, z: point.z }
  await open(offWall, { bin: 1015862, title: 'Selected tower', architecture: ['Art Deco'] })
  const [, heading, summary, , details] = querySelector('#readout').children
  const disclosure = details.children[0]
  notes.resolve({ bin: 1015862, address: 'Old', sources: [], limits: [] })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(details.children[0], disclosure)
  assert.equal(heading.textContent, 'Selected tower')
  assert.equal(summary.textContent, 'Art Deco')
  assert.equal(fetch.mock.callCount(), 2)
  button.onclick()
  assert.equal(actions.pop()[1].bin, 1015862)

  const empty = { x: 20000, z: 20000 }
  await open(empty)
  await west.onclick()
  assert.equal(querySelector('#coords').textContent, coordsText(empty.x - 256, empty.z))
  const event = { key: 'ArrowRight', preventDefault: t.mock.fn() }
  sheet.onkeydown(event)
  assert.equal(event.preventDefault.mock.callCount(), 1)
  sheet.onkeydown({ ...event, repeat: true })
  assert.equal(querySelector('#coords').textContent, coordsText(empty.x - 248, empty.z))
  assert.equal(button.textContent, 'Fly here in 3D')
  button.onclick()
  assert.deepEqual(actions[1], ['flight', { x: empty.x - 248, z: empty.z }])
})
