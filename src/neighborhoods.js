import data from './boroughs.json' with { type: 'json' }
import { clamp, constrain, rad } from './geo.js'

// The production bundle carries offsets. Restore each ring independently
// before directory, direct links, and map overlays share the same records.
export function unpackAreas(data) {
  if (!data.deltas) return data
  const rows = data.deltas
  for (const row of rows) {
    for (const ring of row[7].flat()) {
      for (let i = 2; i < ring.length; i++) ring[i] += ring[i - 2]
      for (let i = 0; i < ring.length; i++) ring[i] /= 10
    }
  }
  return rows
}
const rows = unpackAreas(data)

// Interior points, not centroids. An NTA may include water, islands or
// industrial land, so these are flight targets, never automatic landings.
export const areas = rows.map(([id, name, borough, kind, x, z, radius, polygons]) => {
  const y = clamp(radius * 1.65, 450, 1500),
    angle = 29 * rad
  const view = constrain({
    x: x - 0.57 * y * Math.sin(angle),
    z: z + 0.57 * y * Math.cos(angle),
    y,
    pitch: 1,
    yaw: angle,
  })
  view.yaw = Math.atan2(x - view.x, view.z - z)
  view.pitch = Math.atan2(y - 8, Math.hypot(view.x - x, view.z - z))
  return { id, name, borough, x, z, view, polygons, type: kind === '0' ? 'Neighborhood' : 'NYC area' }
})
export const neighborhood = (id) => areas.find((a) => a.id === id.toUpperCase())

export function directory(dialog, go) {
  const $ = (selector) => dialog.querySelector(selector),
    map = $('svg'),
    list = $('section'),
    input = $('input'),
    boro = $('select'),
    caption = $('output')
  const palette = {
    Manhattan: '#da7956',
    'The Bronx': '#45866a',
    Brooklyn: '#527cb3',
    Queens: '#cc9739',
    'Staten Island': '#9773ae',
  }
  const items = areas.slice().sort((a, b) => a.name.localeCompare(b.name))
  const rows = new Map()
  let active
  function mark(area) {
    if (active) for (const el of rows.get(active)) el.classList.remove('current')
    active = area
    if (active) for (const el of rows.get(active)) el.classList.add('current')
    caption.textContent = active ? `${active.name} · ${active.id}` : 'Choose an area to fly there'
  }
  function choose(area) {
    dialog.close()
    go(area)
  }
  function init() {
    for (const borough of Object.keys(palette)) boro.add(new Option(borough, borough))
    for (const area of items) {
      const { id, borough, name, polygons } = area
      const path = document.createElementNS(map.namespaceURI, 'path')
      path.setAttribute(
        'd',
        polygons
          .flat()
          .map((r) => 'M' + r.join(' ') + 'Z')
          .join(''),
      )
      path.setAttribute('fill', palette[borough])
      const btn = document.createElement('button'),
        meta = document.createElement('small')
      btn.textContent = name
      meta.textContent = borough + ' · ' + id
      btn.append(meta)
      btn.style.setProperty('--area', palette[borough])
      btn.onfocus = () => mark(area)
      for (const el of [btn, path]) {
        el.onpointerenter = () => mark(area)
        el.onclick = () => choose(area)
      }
      rows.set(area, [btn, path])
      map.append(path)
      list.append(btn)
    }
    input.oninput = boro.onchange = filter
  }
  function filter() {
    const terms = input.value.trim().toLowerCase().split(/\s+/)
    let count = 0,
      only
    for (const [a, [button, path]] of rows) {
      const text = [a.name, a.id, a.borough].join(' ').toLowerCase()
      const hit = (!boro.value || a.borough === boro.value) && terms.every((t) => text.includes(t))
      button.hidden = !hit
      path.classList.toggle('dim', !hit)
      if (hit) {
        count++
        only = a
      }
    }
    list.scrollTop = 0
    mark(count === 1 ? only : null)
    $('p').textContent = count
      ? `${count} of ${areas.length} areas · NYC Planning, 2020`
      : 'No matches. Try a different borough or name.'
  }
  return () => {
    if (!rows.size) init()
    input.value = boro.value = ''
    filter()
    dialog.showModal()
  }
}
