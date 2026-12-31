import { places, featured } from './geo.js'
import { storefronts } from './storefronts.js'
import { tours } from './flyby.js'
import { stands } from './stand.js'
import { icon } from './icons.js'
import { categories, exploreChoices, streetViews } from './ui/explore.js'

const byName = (a, b) => a.name.localeCompare(b.name)
const sorted = places.slice().sort(byName)

function explore(dialog, choose, openPlan) {
  const catalog = document.createElement('div')
  catalog.id = 'catalog'
  catalog.innerHTML = `
    <div id="categories" role="group" aria-label="Map destinations"></div>
    <label id="lookup">
      <i></i><input type="search" id="place-query" placeholder="Search all four categories"
        aria-label="Search all four categories" aria-controls="choices" autocomplete="off">
    </label>
    <div id="choices" role="group" aria-label="Show on map"></div>
    <div id="streets"><strong>Street views</strong><div></div></div>`
  dialog.append(catalog)
  const groups = catalog.querySelector('#categories'),
    query = catalog.querySelector('#place-query'),
    choices = catalog.querySelector('#choices'),
    streets = catalog.querySelector('#streets div')
  icon(catalog.querySelector('#lookup i'), 'search')
  let active = categories[0]

  // Each catalog row owns one button, even when it appears in several searches.
  const pins = new Map()
  function result(row, searching) {
    if (!pins.has(row)) {
      const button = document.createElement('button'),
        label = document.createElement('span'),
        where = document.createElement('small'),
        symbol = document.createElement('i')
      label.textContent = row.name
      icon(symbol, 'pin')
      button.append(label, where, symbol)
      button.title = 'Show on map'
      button.onclick = () => {
        dialog.close()
        openPlan(row.point)
      }
      pins.set(row, { button, where })
    }
    const { button, where } = pins.get(row)
    where.textContent = searching ? `${row.category} · ${row.borough}` : row.borough
    return button
  }
  function populate() {
    const text = query.value.trim()
    for (const button of groups.children)
      button.setAttribute('aria-pressed', String(!text && categories[button.dataset.group] === active))
    const rows = exploreChoices(active, text)
    choices.replaceChildren(...rows.map((row) => result(row, text)))
    if (!rows.length) choices.textContent = 'No matches. Try another place or borough.'
    choices.scrollTop = 0
  }
  for (const [index, group] of categories.entries()) {
    const button = document.createElement('button')
    button.dataset.group = index
    button.innerHTML = `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="${group.path}"/></svg>`
    button.append(group.name)
    button.onclick = () => {
      active = group
      query.value = ''
      populate()
    }
    groups.append(button)
  }
  for (const place of streetViews) {
    const button = document.createElement('button')
    button.textContent = place.name.split(' · ')[0]
    button.onclick = () => choose(place)
    streets.append(button)
  }
  query.oninput = populate
  query.onkeydown = choices.onkeydown = (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const { key, target } = event
    if (key === 'Enter' && target === query) {
      event.preventDefault()
      if (!event.repeat) choices.firstElementChild?.click()
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const down = key === 'ArrowDown'
      let next
      if (target === query) next = down ? choices.firstElementChild : choices.lastElementChild
      else if (target.matches('button'))
        next = (down ? target.nextElementSibling : target.previousElementSibling) ?? query
      if (next) {
        event.preventDefault()
        next.focus()
      }
    }
  }
  populate()
  return catalog
}

export function finder(dialog, camera, visit, guide, localOnly, openPlan) {
  const body = dialog.querySelector('.finder-body'),
    list = dialog.querySelector('#finder-list'),
    filter = dialog.querySelector('select')
  const tabs = dialog.querySelectorAll('[data-list]')
  let mode = 'picks'
  for (const borough of [...new Set(places.map((p) => p.borough))].sort())
    filter.add(new Option(borough, borough))
  function choose(place) {
    dialog.close()
    visit(place)
  }
  for (const button of dialog.querySelectorAll('[data-tour]'))
    button.onclick = () => choose(tours.find((t) => t.tour === button.dataset.tour))
  dialog.querySelector('.finder-guides').hidden = localOnly
  for (const id of ['areas', 'park'])
    dialog.querySelector('#' + id + '-link').onclick = () => {
      dialog.close()
      guide(id === 'park')
    }
  const distance = (place) => Math.hypot(place.x - camera.x, place.z - camera.z)
  function renderStands() {
    const intro = document.createElement('div'),
      title = document.createElement('strong')
    title.textContent = `Places to stand · ${stands.length} of 100`
    intro.className = 'stand-intro'
    intro.append(title, 'Choose a view. Drag to look around, scroll or pinch to zoom. Try Night for a second look.')
    list.append(intro)
    for (const { place, cue } of stands) {
      if (filter.value && place.borough !== filter.value) continue
      const button = document.createElement('button'),
        preview = document.createElement('img'),
        where = document.createElement('small'),
        look = document.createElement('span')
      button.className = 'stand-card'
      preview.alt = ''
      preview.loading = 'lazy'
      preview.src = `stand/${place.walk}.webp`
      where.textContent = place.borough
      look.textContent = cue
      button.append(preview, where, place.name, look)
      button.onclick = () => choose(place)
      list.append(button)
    }
  }
  function showResults() {
    body.scrollTop = list.offsetTop - body.offsetTop - filter.parentElement.offsetHeight
  }
  let renderedMode, renderedBorough
  function render(scrollToResults = true) {
    // Only Nearby depends on the camera. Keep the other lists (and previews)
    // intact when reopening the same collection.
    if (mode === 'near' || mode !== renderedMode || filter.value !== renderedBorough) {
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.list === mode))
      list.replaceChildren()
      if (mode === 'stand') renderStands()
      else renderStops()
      renderedMode = mode
      renderedBorough = filter.value
    }
    if (scrollToResults) showResults()
    else body.scrollTop = 0
  }
  function renderStops() {
    const source =
      mode === 'shops' ? storefronts.map((s) => s.stop) : mode === 'picks' ? featured : sorted
    let rows = source.filter(
      (p) =>
        (!filter.value || p.borough === filter.value) &&
        (mode === 'walk' ? p.walk : mode === 'fly' ? !p.walk : true),
    )
    if (mode === 'near') rows = rows.sort((a, b) => distance(a) - distance(b)).slice(0, 16)
    for (const place of rows) {
      const button = document.createElement('button'),
        symbol = document.createElement('i'),
        label = document.createElement('span'),
        small = document.createElement('small')
      icon(symbol, place.walk ? 'walk' : 'fly')
      const d = distance(place)
      const where =
        mode === 'near'
          ? (d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km') + ' away'
          : place.borough
      const front = storefronts.find((s) => s.stop === place)
      small.textContent = (front ? front.type : place.walk ? 'Walk' : 'Fly') + ' · ' + where
      label.append(place.name, small)
      button.append(symbol, label)
      button.onclick = () => choose(place)
      list.append(button)
    }
    if (!rows.length) list.textContent = 'No stops here. Try another borough.'
  }
  for (const tab of tabs)
    tab.onclick = () => {
      mode = tab.dataset.list
      render()
    }
  filter.onchange = () => render()
  dialog.onclick = (e) => {
    const r = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.x < r.left || e.x > r.right || e.y < r.top || e.y > r.bottom))
      dialog.close()
  }
  const catalog = explore(dialog, choose, openPlan)
  const more = document.createElement('button')
  more.id = 'finder-more'
  more.type = 'button'
  more.textContent = 'More views'
  const title = dialog.querySelector('h2')
  title.textContent = 'Explore'
  title.after(more)
  body.hidden = true
  more.onclick = () => {
    body.hidden = !body.hidden
    catalog.hidden = !body.hidden
    more.textContent = body.hidden ? 'More views' : 'Categories'
    if (!body.hidden) render(mode === 'stand')
  }
  return () => {
    dialog.showModal()
    if (!body.hidden) render(mode === 'stand')
  }
}
