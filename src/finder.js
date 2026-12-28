import { places, featured } from './geo.js'
import { storefronts } from './storefronts.js'
import { tours } from './flyby.js'
import { icon } from './icons.js'

const byName = (a, b) => a.name.localeCompare(b.name)
const sorted = places.slice().sort(byName)

export function finder(dialog, camera, visit, guide, localOnly) {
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
  function render() {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.list === mode))
    const source =
      mode === 'shops' ? storefronts.map((s) => s.stop) : mode === 'picks' ? featured : sorted
    let rows = source.filter(
      (p) =>
        (!filter.value || p.borough === filter.value) &&
        (mode === 'walk' ? p.walk : mode === 'fly' ? !p.walk : true),
    )
    if (mode === 'near') rows = rows.sort((a, b) => distance(a) - distance(b)).slice(0, 16)
    list.replaceChildren()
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
    // On short screens the postcards can push every result below the fold.
    if (dialog.open) list.scrollIntoView({ block: 'start' })
    else body.scrollTop = 0
  }
  for (const tab of tabs)
    tab.onclick = () => {
      mode = tab.dataset.list
      render()
    }
  filter.onchange = render
  dialog.onclick = (e) => {
    const r = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.x < r.left || e.x > r.right || e.y < r.top || e.y > r.bottom))
      dialog.close()
  }
  return () => {
    render()
    dialog.showModal()
  }
}
