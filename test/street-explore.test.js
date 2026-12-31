import assert from 'node:assert/strict'
import test from 'node:test'
import { places } from '../src/geo.js'
import { categories, exploreChoices, streetViews } from '../src/ui/explore.js'

test('Explore accepts mixed field order and common spellings without changing map targets', () => {
  const search = (text) => exploreChoices(categories[0], text).map((row) => row.name)
  assert.deepEqual(search('train stations Queens'), ['Flushing–Main Street'])
  assert.deepEqual(search('Brooklyn Hernandez'), ['María Hernández Park'])
  assert.deepEqual(search('Merchants House'), ['Merchant’s House Museum'])
  assert.deepEqual(search('Atlantic Avenue Barclays'), ['Atlantic Av–Barclays Center'])
  assert.deepEqual(search(' --- '), [])
  for (const group of categories)
    for (const { name } of group.rows) assert.deepEqual(search(name), [name])
  // These labels also belong to flights at different coordinates.
  for (const walk of ['bryant', 'prospect']) {
    const { x, z } = places.find((p) => p.walk === walk)
    const [row] = exploreChoices(categories[0], walk)
    assert.deepEqual(row.point, { x, z })
  }
})

async function widget(t) {
  const nodes = new Map()
  const tabs = ['picks', 'stand', 'near'].map((list) => ({ dataset: { list }, setAttribute() {} }))
  class Element {
    children = []
    dataset = {}
    value = ''
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, new Element())
      return nodes.get(selector)
    }
    querySelectorAll(selector) { return selector === '[data-list]' ? tabs : [] }
    add() {}
    after(node) { this.nextElementSibling = node }
    append(...nodes) { this.children.push(...nodes) }
    replaceChildren(...nodes) {
      this.children = nodes
      nodes.forEach((node, i) => {
        node.previousElementSibling = nodes[i - 1]
        node.nextElementSibling = nodes[i + 1]
      })
    }
    get firstElementChild() { return this.children[0] }
    get lastElementChild() { return this.children.at(-1) }
    setAttribute(name, value) { this[name] = value }
    matches(tag) { return this.tag === tag }
    focus() { document.activeElement = this }
    click() { this.onclick() }
    showModal() { this.open = true }
    close() { this.open = false }
  }
  globalThis.document = new Element()
  document.createElement = (tag) => Object.assign(new Element(), { tag })
  globalThis.Option = Element
  t.after(() => {
    delete globalThis.document
    delete globalThis.Option
  })
  const { finder } = await import('../src/finder.js')
  const dialog = new Element(),
    camera = { x: 0, z: 0 },
    plans = [],
    visits = []
  const get = (selector) => dialog.querySelector(selector)
  get('#finder-list').offsetTop = 400
  get('.finder-body').offsetTop = 100
  get('select').parentElement = { offsetHeight: 50 }
  const record = (list) => (item) => {
    assert.ok(!dialog.open)
    list.push(item)
  }
  const open = finder(dialog, camera, record(visits), assert.fail, true, record(plans))
  open()
  return { get, tabs, camera, plans, visits, open }
}

test('Explore navigates the current results and keeps plan and camera actions separate', async (t) => {
  const { get, open, plans, visits } = await widget(t)
  const input = get('#place-query'), choices = get('#choices')
  function key(key, options) {
    const target = document.activeElement
    const owner = target === input ? input : choices
    owner.onkeydown({ key, target, preventDefault() {}, ...options })
  }
  input.focus()
  input.value = '---'
  input.oninput()
  key('Enter')
  input.value = 'Queens'
  input.oninput()
  for (const options of [{ isComposing: true }, { ctrlKey: true }, { repeat: true }])
    key('Enter', options)
  assert.equal(plans.length, 0)
  const [first, last] = choices.children
  for (const target of [first, last, input]) {
    key('ArrowDown')
    assert.ok(document.activeElement === target)
  }
  key('ArrowUp')
  assert.ok(document.activeElement === last)
  last.click()
  open()
  input.focus()
  key('Enter')
  const rows = exploreChoices(categories[0], 'Queens')
  assert.deepEqual(plans, [rows[1].point, rows[0].point])
  open()
  assert.equal(last.children[1].textContent, 'Parks · Queens')
  get('#categories').children[2].click()
  assert.equal(input.value, '')
  assert.ok(choices.children.includes(last))
  assert.equal(last.children[1].textContent, 'Queens')
  for (const [i, button] of get('#streets div').children.entries()) {
    if (i) open()
    button.click()
    assert.ok(visits[i] === streetViews[i])
  }
  assert.equal(visits.length, 3)
  assert.equal(plans.length, 2)
})

test('More views reuses unchanged Stand cards but refreshes Nearby after moving', async (t) => {
  const { get, tabs, open, camera, visits } = await widget(t)
  const list = get('#finder-list'), filter = get('select')
  get('h2').nextElementSibling.click()
  assert.equal(get('.finder-guides').hidden, true)
  tabs[1].onclick()
  filter.value = 'Queens'
  filter.onchange()
  const card = list.children[1]
  get('.finder-body').scrollTop = 0
  card.click()
  open()
  assert.equal(get('.finder-body').scrollTop, 250)
  assert.ok(list.children[1] === card)
  assert.equal(visits[0].borough, 'Queens')
  filter.value = ''
  filter.onchange()
  for (const [i, place] of streetViews.entries()) {
    camera.x = place.x
    camera.z = place.z
    if (!i) tabs[2].onclick()
    else open()
    list.firstElementChild.click()
    assert.ok(visits.at(-1) === place)
  }
})
