import { test } from 'node:test'
import assert from 'node:assert/strict'
import { search } from '../src/search.js'

function widget(t, localOnly = false, shops = [], lookup) {
  let active
  class Element {
    constructor(tag, parent) {
      this.tag = tag
      this.parent = parent
      this.children = []
      this.attributes = new Map()
    }
    get firstElementChild() {
      return this.children[0]
    }
    get previousElementSibling() {
      return this.parent.children[this.parent.children.indexOf(this) - 1]
    }
    get nextElementSibling() {
      return this.parent.children[this.parent.children.indexOf(this) + 1]
    }
    setAttribute(name, value) {
      this.attributes.set(name, value)
    }
    contains(node) {
      return node === this || this.children.includes(node)
    }
    matches(tag) {
      return this.tag === tag
    }
    append(...nodes) {
      for (const node of nodes) {
        if (typeof node !== 'string') node.parent = this
        this.children.push(node)
      }
    }
    insertBefore(node, other) {
      node.parent = this
      this.children.splice(this.children.indexOf(other), 0, node)
    }
    remove() {
      this.parent.children.splice(this.parent.children.indexOf(this), 1)
    }
    key(key) {
      const event = {
        key,
        target: this,
        preventDefault() {
          this.defaultPrevented = true
        },
        stopPropagation() {
          this.stopped = true
        },
      }
      ;(this.onkeydown || this.parent?.onkeydown)?.(event)
      return event
    }
    focus() {
      if (active === this) return
      const previous = active
      active = this
      previous?.blur(this)
      this.onfocus?.()
    }
    blur(relatedTarget = null) {
      if (active === this) active = null
      ;(this.onfocusout || this.parent?.onfocusout)?.({ relatedTarget })
    }
  }
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('Unexpected network request')
  })
  globalThis.document = {
    createElement: (tag) => new Element(tag),
    get activeElement() {
      return active
    },
  }
  t.after(() => delete globalThis.document)
  const input = new Element('input'),
    popup = new Element('section'),
    list = new Element('div', popup)
  input.value = ''
  popup.hidden = true
  const visits = [],
    addresses = []
  const close = search({
    input,
    popup,
    list,
    localOnly,
    onOpen() {},
    shops,
    lookup,
    eye: () => ({ x: 12, z: 34, y: 56 }),
    locate: lookup && ((item) => visits.push(item)),
    play: () => visits.push('play'),
    walkShop: (hash) => visits.push(hash),
    visit: (item) => visits.push(item.name),
    select: (address) => addresses.push(address.address),
  })
  t.after(close)
  return {
    input,
    popup,
    list,
    visits,
    addresses,
    close,
    active: () => active,
    type(value) {
      input.focus()
      input.value = value
      input.oninput({})
    },
    titles: () => list.children.filter((el) => el.tag === 'button').map((el) => el.children[0]),
  }
}

test('the rooftop shortcut is exact, opt-in and unavailable on local-only links', (t) => {
  const s = widget(t, false)
  s.type('updra')
  assert.deepEqual(s.titles(), [])
  s.type(' Updraft ')
  assert.deepEqual(s.titles(), ['Updraft'])
  assert.deepEqual(s.visits, [])
  s.input.key('Enter')
  s.type('updraft')
  s.list.firstElementChild.onclick()
  assert.deepEqual(s.visits, ['play', 'play'])
  const local = widget(t, true)
  local.type('updraft')
  local.input.key('Enter')
  assert.deepEqual(local.titles(), [])
  assert.deepEqual(local.visits, [])
  assert.equal(fetch.mock.callCount(), 0)
})

test('shop search disambiguates streets, keeps local-only mode offline and opens a fitted walk', (t) => {
  const shops = [
    { name: 'Blue Café', street: '6th Avenue', hash: '#walk=shop:1,-2,0' },
    { name: 'Blue Coffee', street: 'Broadway', hash: '#walk=shop:2,3,0' },
  ]
  const s = widget(t, false, shops)
  s.type('Blue')
  s.input.key('Enter')
  assert.equal(s.visits.length, 0)
  assert.deepEqual(
    s.titles().slice(-2),
    shops.map((shop) => shop.name),
  )
  assert.ok(s.titles().includes('Blue Heron Park'))
  s.type('Blue Café')
  s.input.key('Enter')
  assert.deepEqual(s.visits, [shops[0].hash])
  assert.equal(fetch.mock.callCount(), 0)
  const offline = widget(t, true, shops)
  offline.type('Blue Coffee')
  assert.deepEqual(offline.titles(), [])
})

test('local aliases and word order resolve immediately without sending a geocode', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const s = widget(t)
  for (const [query, name] of [
    ['1 W.T.C.', 'One World Trade Center'],
    ['D.U.M.B.O.', 'DUMBO'],
    ['Saint George, SI', 'St. George'],
    ['Fort Greene, BKLYN', 'Fort Greene Park'],
    ['34th St. at 5 Ave', 'Fifth Avenue & 34th Street'],
    ['Times Sq.', 'Times Square'],
    ['MSG', 'Madison Square Garden · Eighth Avenue'],
    ['MSG roof', 'Madison Square Garden · Roof'],
    ['UWS', 'American Museum of Natural History'],
    ['Upper West Side', 'American Museum of Natural History'],
    ['UES', 'Yorkville Bank'],
    ['Upper East Side', 'Yorkville Bank'],
    ['Central Park, Manhattan', 'Central Park'],
    ['Bethseda Fountain, Central Park', 'Bethesda Fountain'],
    ['Governors’ Island', 'Governors Island'],
  ]) {
    s.type(query)
    assert.equal(s.titles()[0], name, query)
    t.mock.timers.tick(350)
    s.input.key('Enter')
    assert.equal(s.visits.at(-1), name, query)
    assert.equal(s.popup.hidden, true)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('local-only address attempts stay offline; ambiguous results are not auto-selected', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const s = widget(t, true)
  s.type('350 5th Ave, Manhattan')
  s.input.key('Enter')
  assert.deepEqual(s.titles(), [])
  t.mock.timers.tick(9000)
  assert.equal(fetch.mock.callCount(), 0)
  s.type('Queens')
  assert.ok(s.titles().length > 1)
  const first = s.list.firstElementChild
  first.focus()
  first.key('ArrowUp')
  assert.equal(s.active(), s.input)
  assert.equal(s.list.firstElementChild, first, 'returning to the field preserves rendered results')
  s.input.key('ArrowUp')
  assert.equal(s.active(), s.list.children.at(-2))
  assert.equal(s.active().key('Escape').stopped, true)
  assert.equal(s.active(), s.input)
  assert.equal(s.input.value, 'Queens')
  assert.equal(s.popup.hidden, true)
  s.input.key('Enter')
  assert.equal(s.active(), s.list.firstElementChild)
  assert.deepEqual(s.visits, [])
})

test('address submit keeps raw spelling and stale geocoder responses cannot replace local results', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const s = widget(t)
  const pending = []
  fetch.mock.mockImplementation(
    (url, { signal }) => new Promise((resolve) => pending.push({ url, signal, resolve })),
  )
  const response = {
    ok: true,
    json: () => ({
      features: [
        {
          geometry: { coordinates: [-73.98566, 40.74844] },
          properties: { name: '350 5 AVENUE', borough: 'Manhattan' },
        },
      ],
    }),
  }
  s.type('350 5th Ave., Manhattan')
  t.mock.timers.tick(349)
  assert.equal(pending.length, 0)
  t.mock.timers.tick(1)
  assert.equal(pending.length, 1)
  s.type('ESB')
  assert.equal(pending[0].signal.aborted, true)
  pending[0].resolve(response)
  await new Promise(setImmediate)
  assert.deepEqual(s.titles(), ['Empire State Building'])
  s.type('350 5th Ave., Manhattan')
  s.input.key('Enter')
  t.mock.timers.tick(1)
  assert.equal(pending.length, 2)
  const url = new URL(pending[1].url)
  assert.equal(url.pathname, '/v2/search')
  assert.equal(url.searchParams.get('text'), '350 5th Ave., Manhattan')
  pending[1].resolve(response)
  await new Promise(setImmediate)
  assert.deepEqual(s.addresses, ['350 5th Avenue'])
  assert.equal(s.popup.hidden, true)
})

test('NYC Parks accepts IDs and leaves duplicate names to the visitor', (t) => {
  const s = widget(t)
  s.type('b032')
  s.input.key('Enter')
  assert.deepEqual(s.visits, ['Fort Greene Park'])
  s.type('Bushwick Playground')
  s.input.key('Enter')
  assert.equal(s.titles().filter((x) => x === 'Bushwick Playground').length, 2)
  assert.equal(s.visits.length, 1)
  s.type('b310')
  s.input.key('Enter')
  assert.equal(s.visits[1], 'Bushwick Playground')
  s.type('Harlem')
  s.input.key('Enter')
  assert.equal(s.visits[2], 'Harlem')
  const local = widget(t, true)
  local.type('B032')
  assert.deepEqual(local.titles(), [])
})

test('planning areas are searchable by code or name without geocoding', (t) => {
  const s = widget(t)
  s.type('BK0101')
  s.input.key('Enter')
  assert.deepEqual(s.visits, ['Greenpoint'])
  s.type('Claremont Village')
  assert.ok(s.titles().some((name) => name.includes('Claremont Village')))
  const offline = widget(t, true)
  offline.type('BK0101')
  assert.deepEqual(offline.titles(), [])
})

test('quick picks, avenue aliases and the storefront resolve without geocoding', (t) => {
  const s = widget(t)
  s.type('')
  assert.deepEqual(s.titles().slice(0, 5), [
    'Central Park West',
    'Fifth Avenue',
    'East River',
    'New York Harbor',
    'NYC Resistor',
  ])
  assert.ok(s.titles().length <= 10)
  for (const [text, place] of [
    ['Bridge flyby', 'East River'],
    ['Staten Island Ferry', 'New York Harbor'],
    ['CPW', 'Central Park West'],
    ['Central Park East', 'Fifth Avenue'],
    ['5th Avenue', 'Fifth Avenue'],
    ['NYC Resistor', 'NYC Resistor'],
  ]) {
    s.type(text)
    assert.equal(s.titles()[0], place, text)
    s.input.key('Enter')
    assert.equal(s.visits.at(-1), place)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('a hand-built storefront replaces its old search row, but not a branch on another street', (t) => {
  const name = 'Generation Records'
  const s = widget(t, false, [
    { name, street: 'Thompson Street', hash: '#walk=shop:398.98,-1661.75,-0.9936' },
    { name, street: 'Saint Marks Place', hash: '#walk=shop:1301.17,-1654.48,0.4636' },
  ])
  s.type(name)
  assert.deepEqual(s.titles(), [name, name])
  s.input.key('Enter')
  const first = s.active()
  assert.equal(first.children[1].textContent, 'Walk · Thompson Street')
  assert.equal(first.nextElementSibling.children[1].textContent, 'Walk · Saint Marks Place')
  first.onclick()
  assert.deepEqual(s.visits, [name])
})

test('unlisted street bookmarks are absent from markers, quick picks, shops and local suggestions', async (t) => {
  const { places, unlisted, featured } = await import('../src/geo.js')
  const { storefronts } = await import('../src/storefronts.js')
  const s = widget(t, false, [
    { name: 'Caffe Reggio', street: 'MacDougal Street', hash: '#walk=shop:301.67,-1820.48,2.1588' },
    { name: 'Kings Kolache', street: 'Starr Street', hash: '#walk=shop:7063.94,643.76,2.2296' },
  ])
  assert.deepEqual(storefronts.map((s) => s.stop.walk).sort(), ['generation', 'strand'])
  for (const walk of [
    'kolache',
    'wonderville',
    'mamouns',
    'bens',
    'reggio',
    'circo',
    'lemon',
    'nonna',
    'valentino',
    'toms',
  ]) {
    const link = unlisted.find((p) => p.walk === walk)
    assert.ok(link.streetView)
    assert.ok(![...places, ...featured, ...storefronts.map((s) => s.stop)].some((p) => p.walk === walk))
    s.type(link.name.split(' · ')[0])
    assert.deepEqual(s.titles(), [])
  }
})

test('Broadway bookstore aliases and its landmark open the same local walk', (t) => {
  const s = widget(t, true)
  for (const q of ['The Strand', 'Strand Bookstore', '828 Broadway']) {
    s.type(q)
    s.input.key('Enter')
    assert.equal(s.visits.at(-1), 'Strand Book Store')
  }
})

const settle = () => new Promise(setImmediate)
const station = {
  name: 'Halsey St', type: 'station', id: 'L19', routes: 'L', where: 'Bushwick',
  far: 500, rank: 1.4, x: 380, z: 320,
}

test('local lookup is lazy, survives rapid Enter, and ignores superseded replies', async (t) => {
  const pending = []
  const s = widget(t, false, [], (q, eye, signal) =>
    new Promise((resolve) => pending.push({ q, eye, signal, resolve })),
  )
  s.type('')
  s.type('H')
  assert.equal(pending.length, 0)
  s.type('Halsey L')
  const first = pending[0]
  assert.equal(first.q, 'Halsey L')
  assert.deepEqual(first.eye, { x: 12, z: 34 })
  s.input.key('Enter')
  pending.at(-1).resolve([station])
  await settle()
  assert.equal(s.visits[0], station)
  assert.ok(first.signal.aborted)
  s.type('MSG')
  first.resolve([station])
  await settle()
  assert.equal(s.titles()[0], 'Madison Square Garden · Eighth Avenue')
  assert.ok(!s.titles().includes(station.name))
  s.input.key('Enter')
  assert.equal(s.visits[1], s.titles()[0])
  pending.at(-1).resolve([station])
  await settle()
  assert.equal(s.popup.hidden, true)
  assert.equal(fetch.mock.callCount(), 0)
})

test('local mode resolves known house numbers and never geocodes a miss or index failure', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const address = { ...station, type: 'address', name: '350 5th Avenue', rank: 0.7 }
  const s = widget(t, true, [], async (q) => {
    if (q.startsWith('350')) return [address, { ...address, type: 'shop', name: 'Coffee' }]
    if (q.startsWith('999')) throw Error('Missing index')
    return []
  })
  for (const query of ['350 5th Ave', '999 Other Place', '123 Other Place']) {
    s.type(query)
    s.input.key('Enter')
    await settle()
    t.mock.timers.tick(10000)
  }
  assert.deepEqual(s.visits, [address])
  assert.equal(fetch.mock.callCount(), 0)
})

test('indexed branches keep distinct locations, reviewed doors win ties and focused rows stay put', async (t) => {
  const hash = '#walk=shop:380,320,0'
  const shop = { ...station, type: 'shop', name: 'Blue Café', street: 'Bergen Street', number: '15' }
  const other = { ...shop, x: 2400, street: 'Broadway', number: '89' }
  const s = widget(t, false, [{ ...shop, hash }], async () => [shop, other, other])
  s.type('Blue Café')
  await settle()
  assert.deepEqual(s.titles(), [shop.name, other.name])
  const first = s.list.firstElementChild
  assert.equal(first.children[1].textContent, 'Walk · Bergen Street')
  assert.match(first.nextElementSibling.children[1].textContent, /89 Broadway/)
  first.onclick()
  assert.deepEqual(s.visits, [hash])
  s.type('Blue')
  s.input.key('ArrowDown')
  const focused = s.active()
  await settle()
  assert.ok(s.active() === focused && s.list.firstElementChild === focused)
  focused.key('Escape')
  assert.equal(s.popup.hidden, true)
})

test('a missing local index still allows GeoSearch submission', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const s = widget(t, false, [], async () => { throw Error('Worker unavailable') })
  s.type('462 1st Street, Brooklyn')
  s.input.key('Enter')
  await settle()
  t.mock.timers.tick(1)
  await settle()
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(new URL(fetch.mock.calls[0].arguments[0]).pathname, '/v2/search')
})

test('a local street number yields to the matching city building record online', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { project } = await import('../src/geo.js')
  const coordinates = [-73.98566, 40.74844]
  const address = { ...station, type: 'address', name: '350 5th Avenue', ...project(...coordinates) }
  const s = widget(t, false, [], async () => [address])
  fetch.mock.mockImplementation(async () => ({
    ok: true,
    json: () => ({
      features: [{ geometry: { coordinates }, properties: { name: '350 5 AVENUE', borough: 'Manhattan' } }],
    }),
  }))
  s.type('350 5th Ave., Manhattan')
  await settle()
  assert.match(s.list.firstElementChild.children[1].textContent, /Address/)
  t.mock.timers.tick(350)
  await settle()
  assert.deepEqual(s.titles(), [address.name])
  s.list.firstElementChild.onclick()
  assert.deepEqual(s.addresses, [address.name])
  assert.equal(s.visits.length, 0)
})

test('corners use their local coordinates and the index cannot reintroduce unlisted storefronts', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { fitted, storefronts } = await import('../src/storefronts.js')
  const { stop } = fitted.find((s) => !storefronts.includes(s))
  const corner = { ...station, type: 'corner', name: 'Avenue B & East 6th Street' }
  const s = widget(t, false, [], async (q) => q === stop.name
    ? [{ ...station, type: 'shop', name: stop.name, x: stop.x + 10, z: stop.z }]
    : [corner])
  s.type(stop.name)
  await settle()
  assert.deepEqual(s.titles(), [])
  t.mock.timers.tick(1000)
  s.type('Avenue B & 6th St')
  await settle()
  s.list.firstElementChild.onclick()
  assert.equal(s.visits[0], corner)
  assert.equal(fetch.mock.callCount(), 0)
})

test('leaving the field disarms a delayed Enter without dismissing a pending click', async (t) => {
  const s = widget(t, true, [], async () => [station])
  s.type('Halsey L')
  s.input.key('Enter')
  s.input.blur()
  await settle()
  assert.equal(s.visits.length, 0)
  assert.equal(s.popup.hidden, false)
  s.list.firstElementChild.onclick()
  assert.equal(s.visits[0], station)
})

test('a held Enter cannot confirm the first of several suggestions', (t) => {
  const s = widget(t, true)
  s.type('Queens')
  s.input.key('Enter')
  const first = s.active()
  assert.ok(first === s.list.firstElementChild)
  const event = first.key('Enter')
  assert.ok(!event.defaultPrevented)
  event.repeat = true
  s.list.onkeydown(event)
  assert.ok(event.defaultPrevented)
})

async function submitBuilding(t, localOffset = 0) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { project } = await import('../src/geo.js')
  const coordinates = [-73.98566, 40.74844]
  const { x, z } = project(...coordinates)
  const address = { ...station, type: 'address', name: '350 5th Avenue', x: x + localOffset, z }
  const s = widget(t, false, [], async () => [address])
  fetch.mock.mockImplementation(async () => ({
    ok: true,
    json: () => ({
      features: [{ geometry: { coordinates }, properties: { name: '350 5 AVENUE', borough: 'Manhattan' } }],
    }),
  }))
  s.type('350 5th Ave')
  s.input.key('Enter')
  await settle()
  return s
}

test('browsing and returning to the field cancels a delayed Enter, not the building lookup', async (t) => {
  const s = await submitBuilding(t)
  t.mock.timers.tick(1)
  s.input.key('ArrowDown')
  assert.ok(s.active() === s.list.firstElementChild)
  s.active().key('ArrowUp')
  await settle()
  assert.ok(s.active() === s.input)
  assert.equal(s.addresses.length, 0)
  assert.equal(s.titles().length, 1)
  s.list.firstElementChild.onclick()
  assert.deepEqual(s.addresses, ['350 5th Avenue'])
  assert.equal(fetch.mock.callCount(), 1)
})

test('Enter chooses the city record when it resolves the local address', async (t) => {
  const s = await submitBuilding(t)
  t.mock.timers.tick(1)
  await settle()
  assert.deepEqual(s.addresses, ['350 5th Avenue'])
  assert.equal(s.visits.length, 0)
})

test('Enter leaves a conflicting local address and city building for the visitor to choose', async (t) => {
  const s = await submitBuilding(t, 2000)
  t.mock.timers.tick(1)
  await settle()
  assert.equal(s.addresses.length + s.visits.length, 0)
  assert.deepEqual(s.titles(), ['350 5th Avenue', '350 5th Avenue'])
  s.list.firstElementChild.onclick()
  assert.deepEqual(s.addresses, ['350 5th Avenue'])
})

test('a city reply past the deadline falls back to the local address', async (t) => {
  const timeout = new AbortController()
  t.mock.method(AbortSignal, 'timeout', () => timeout.signal)
  const s = await submitBuilding(t)
  t.mock.timers.tick(1)
  timeout.abort()
  await settle()
  assert.equal(s.addresses.length, 0)
  assert.equal(s.visits.length, 1)
  assert.equal(fetch.mock.callCount(), 1)
})
