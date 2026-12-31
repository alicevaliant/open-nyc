import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './plan.css'
import { geographic, project } from './geo.js'
import { areas } from './neighborhoods.js'
import { loadBytes } from './data.js'
import { subwayData, subwayLayer, stationAt, searchPlaces, badge } from './plan-subway.js'
import { centerPick, streets } from './plan-streets.js'
import { shape, district } from './plan-data.js'

const city = [
  [40.49, -74.27],
  [40.93, -73.69],
]
const historic = [
  [40.5, -74.24957],
  [40.93, -73.74956],
]
const years = [
  ['streets', 'Streets', 'Today’s street map · OpenStreetMap'],
  [
    '1898',
    '1898',
    'USGS topographic map · Four sheets. Far eastern Queens and some outer edges are outside the map.',
  ],
  ['1924', '1924', 'NYC OTI · Aerial mosaic', 'Ortho_1924_Mosaic'],
  ['1951', '1951', 'NYS Dept. of State · Aerial mosaic', 'NYC_Orthos_1951'],
  ['1996', '1996', 'City of New York · Aerial mosaic', 'Ortho_1996_Mosaic'],
  ['2024', '2024', 'NYC OTI · Aerial imagery', 'NYC_Orthos_2024'],
]
const overlays = {
  zip: ['ZIP areas', '#aa3a36'],
  community: ['Community districts', '#075da9', '8 4'],
  council: ['Council districts', '#8835aa', '3 4'],
  area: ['Neighborhoods', '#016b72'],
  parks: ['Park properties', '#247735'],
  subway: ['Subway stations & lines', '#212f45'],
}
const settings = { year: 'streets', opacity: 1, checked: new Set() }
const credit =
  '<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>'
async function records(path) {
  const bytes = await loadBytes(new URL(path, document.baseURI))
  return JSON.parse(new TextDecoder().decode(bytes))
}
async function dataFor(kind) {
  let features
  if (kind === 'area') features = areas.map((a) => shape(a.id, a.name, a.polygons))
  else if (kind === 'parks')
    features = (await records('records/parks.gz')).map(([id, name, , polys]) => shape(id, name, polys))
  else if (kind === 'subway') return subwayData(await records('subway/network.gz'))
  else features = (await records(`layers/${kind}.geojson`)).features
  return { rows: features.map((f) => district(f, kind)) }
}
function vectors(kind, rows) {
  const [, color, dashArray] = overlays[kind]
  return L.geoJSON(
    rows.map((r) => r.feature),
    {
      color,
      weight: kind === 'parks' ? 1.3 : 2,
      dashArray,
      fillOpacity: kind === 'parks' ? 0.28 : 0.07,
      interactive: false,
    },
  )
}

// Cull labels at the current zoom and keep them upright on a separate pane.
function labelPlaces(map, group, rows, selectStation) {
  group.clearLayers()
  const { x: w, y: h } = map.getSize()
  const occupied = [{ x: w / 2, y: h / 2, half: 12 }]
  if (map.getZoom() < 11) return
  for (const row of rows) {
    const { point, label, kind } = row,
      stop = kind === 'subway'
    if (!point || !label || (stop && map.getZoom() < 14)) continue
    const pos = map.latLngToContainerPoint(point),
      x = pos.x,
      y = pos.y - (stop ? 20 : 0),
      half = Math.min(95, label.length * 3.4 + 8)
    if (
      x < half ||
      y < 58 ||
      x > w - half ||
      y > h - 100 ||
      occupied.some((p) => Math.abs(y - p.y) < 26 && Math.abs(x - p.x) < p.half + half)
    )
      continue
    occupied.push({ x, y, half })
    const span = document.createElement('span')
    span.textContent = label
    span.style.color = overlays[kind][1]
    const icon = L.divIcon({
      className: 'plan-label',
      html: span,
      iconSize: [0, 0],
      iconAnchor: [0, stop ? 20 : 0],
    })
    const marker = L.marker(point, { icon, interactive: stop, keyboard: false }).addTo(group)
    if (stop) marker.on('click', () => selectStation(row))
  }
}

export function openMap(dialog, start, localOnly, year, fly, openStation) {
  const $ = (s) => dialog.querySelector(s),
    status = $('#plan-status')
  const collapsed = document.body.classList.contains('phone')
  $('#plan-options').hidden = collapsed
  const origin = geographic(start.x, start.z),
    home = [origin.lat, origin.lon]
  const map = L.map($('#plan-map'), {
    minZoom: 8,
    maxZoom: 19,
    preferCanvas: true,
    maxBounds: city,
    maxBoundsViscosity: 0.9,
    zoomControl: false,
    zoomAnimation: false,
    fadeAnimation: false,
  })
  const reset = () => map.setView(home, year === '1898' ? 13 : 14, { animate: false })
  reset()
  const labels = L.layerGroup().addTo(map),
    loaded = new Map(),
    pending = new Set()
  const search = $('#plan-search input'),
    results = $('#plan-results'),
    transit = $('#plan-transit'),
    routes = $('#plan-routes')
  transit.hidden = true
  routes.replaceChildren()
  $('#plan-options').scrollTop = 0
  $('#plan-toggle').setAttribute('aria-expanded', String(!collapsed))
  let focus = '',
    station,
    closed = false,
    sheet,
    timer
  const observer = new ResizeObserver(() => map.invalidateSize({ pan: true, animate: false }))
  observer.observe($('#plan-map'))
  function dispose() {
    closed = true
    observer.disconnect()
    clearTimeout(timer)
    map.remove()
    $('#plan-map').replaceChildren()
    for (const el of dialog.querySelectorAll('button,input,form')) {
      if (el.id === 'plan-close') continue
      el.onclick = el.onfocus = el.oninput = el.onchange = el.onsubmit = null
    }
  }
  function warn(text) {
    if (closed) return
    status.textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => {
      status.textContent = ''
    }, 6000)
  }
  status.textContent = ''
  L.control.zoom({ position: 'topright' }).addTo(map)
  map.attributionControl.setPrefix(false).addAttribution(credit)
  streets(L, localOnly, () => warn('Some street tiles are unavailable.'), city).addTo(map)
  const slider = $('#plan-blend input')
  function opacity() {
    settings.opacity = Number(slider.value) / 100
    sheet?.setOpacity(settings.opacity)
    $('#plan-blend span').textContent = settings.year + ' · ' + slider.value + '%'
  }
  slider.oninput = opacity
  function showYear([key, , caption, service]) {
    if (sheet) sheet.off('tileerror').remove()
    sheet = null
    settings.year = key
    for (const b of $('#plan-years').children) b.setAttribute('aria-pressed', b.dataset.year === key)
    $('#plan-blend').hidden = key === 'streets'
    $('#plan-caption').textContent =
      caption +
      (service ? ' · Coverage varies.' : '') +
      (key !== 'streets' && key !== '2024' ? ' Alignment is approximate.' : '')
    locate()
    if (key === 'streets') return
    const config = service
      ? {
          bounds: city,
          attribution: caption.split(' · ')[0],
        }
      : {
          bounds: historic,
          tileSize: 512,
          minNativeZoom: 10,
          maxNativeZoom: 14,
          attribution: 'USGS · 1898',
        }
    const path = service
      ? `https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`
      : './layers/1898/{z}-{x}-{y}.webp'
    sheet = L.tileLayer(path, {
      ...config,
      maxZoom: 19,
      noWrap: true,
      keepBuffer: 1,
      updateWhenIdle: true,
      zIndex: 3,
    })
    sheet.once('tileerror', () => warn(`Missing ${key} coverage. Streets may show through.`))
    slider.value = settings.opacity * 100
    opacity()
    sheet.addTo(map)
  }
  const choices = years.filter((r) => !localOnly || !r[3])
  $('#plan-years').replaceChildren(
    ...choices.map((row) => {
      const b = document.createElement('button')
      b.dataset.year = row[0]
      b.textContent = row[1]
      b.onclick = () => showYear(row)
      return b
    }),
  )
  showYear(choices.find((r) => r[0] === (year || settings.year)) || choices[0])
  function enabled() {
    return [...settings.checked].flatMap((k) => {
      const entry = loaded.get(k)
      return entry?.shown || entry?.rows || []
    })
  }
  function locate() {
    const { lat, lng } = map.getCenter(),
      rows = enabled()
    const containing = rows.filter((r) => r.contains?.(lat, lng)).map((r) => r.label)
    const area = loaded.get('area')?.rows.find((r) => r.contains(lat, lng))
    if (station && map.latLngToContainerPoint(station.point).distanceTo(map.getSize().divideBy(2)) > 2)
      station = null
    $('#plan-name').textContent = station?.name || area?.label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`
    $('#plan-enter').hidden = !station || !openStation
    $('#plan-stop').hidden = !station
    if (station) $('#plan-stop').replaceChildren(...station.routes.map((r) => badge(r)), station.borough)
    const info = containing.filter((s) => s !== area?.label).join(' · ')
    const edge = rows.some(
      (r) => ['zip', 'community', 'council'].includes(r.kind) && r.nearEdge(lat, lng),
    )
    const outside = settings.year === '1898' && !L.latLngBounds(historic).contains([lat, lng])
    $('#plan-at').textContent =
      [outside ? 'Outside 1898 coverage' : '', edge ? 'Near a simplified boundary' : '', info]
        .filter(Boolean)
        .join(' · ') || (station ? '' : 'Tap to center · Drag to move')
    labelPlaces(
      map,
      labels,
      rows.length ? rows : settings.year === 'streets' ? loaded.get('area')?.rows || [] : [],
      selectStation,
    )
  }
  function selectStation(row) {
    if (focus && !row.routes.includes(focus)) focusRoute('')
    // Stopping an in-progress pan can fire moveend at the previous center.
    map.setView(row.point, Math.max(map.getZoom(), 16), { animate: false })
    station = row
    locate()
  }
  $('#plan-enter').onclick = () => {
    if (!station) return
    dialog.close()
    openStation(station.id)
  }
  function focusRoute(route) {
    focus = route
    if (route && !station?.routes.includes(route)) station = null
    const entry = loaded.get('subway')
    entry.layer?.remove()
    entry.layer = null
    toggle('subway')
    if (route && entry.shown.length)
      map.fitBounds(
        entry.shown.map((r) => r.point),
        { padding: [32, 64], maxZoom: 15, animate: false },
      )
  }
  function legend(entry) {
    if (!routes.childElementCount) {
      for (const route of ['', ...entry.routes]) {
        const b = badge(route, 'button')
        b.dataset.route = route
        b.setAttribute('aria-label', route ? `Line ${route}` : 'All lines')
        b.onclick = () => focusRoute(focus === route ? '' : route)
        routes.append(b)
      }
    }
    for (const b of routes.children) b.setAttribute('aria-pressed', b.dataset.route === focus)
  }
  function styleLayer(kind, entry) {
    const overview = map.getZoom() < 13
    if (kind === 'subway') {
      entry.lines.resize(map.getZoom())
      entry.markers.eachLayer((m) => {
        m.setRadius(overview ? 1.75 : 4.5)
        m.setStyle({ weight: overview ? 1 : 1.8 })
      })
    } else entry.layer.setStyle({ weight: overview ? 0.75 : kind === 'parks' ? 1.3 : 2 })
  }
  map.on('zoomend', () => {
    for (const k of settings.checked) {
      const entry = loaded.get(k)
      if (entry?.layer) styleLayer(k, entry)
    }
  })
  function toggle(kind) {
    const entry = loaded.get(kind)
    if (entry) {
      const on = settings.checked.has(kind)
      if (kind === 'subway') {
        transit.hidden = !on
        if (on) legend(entry)
        else station = null
      }
      if (on) {
        entry.layer ??=
          kind === 'subway' ? subwayLayer(L, entry, focus, map.getZoom()) : vectors(kind, entry.rows)
        entry.layer.addTo(map)
        styleLayer(kind, entry)
      } else entry.layer?.remove()
    }
    locate()
  }
  function load(kind) {
    if (pending.has(kind) || loaded.has(kind)) return
    pending.add(kind)
    dataFor(kind)
      .then((entry) => {
        if (closed) return
        loaded.set(kind, entry)
        if (kind === 'area' || settings.checked.has(kind)) toggle(kind)
      })
      .catch(() => {
        if (closed) return
        settings.checked.delete(kind)
        $(`[value="${kind}"]`).checked = false
        warn(`${overlays[kind][0]} unavailable. Toggle to retry.`)
      })
      .finally(() => {
        pending.delete(kind)
        if (!closed && !pending.size && search.value) matches()
      })
  }
  function set(kind, on) {
    if (on) {
      settings.checked.add(kind)
      load(kind)
    } else settings.checked.delete(kind)
    toggle(kind)
  }
  $('#plan-checks').replaceChildren(
    ...Object.entries(overlays).map(([kind, [name, color]]) => {
      const label = document.createElement('label'),
        input = document.createElement('input')
      input.type = 'checkbox'
      input.value = kind
      input.checked = settings.checked.has(kind)
      input.style.accentColor = color
      input.onchange = () => set(kind, input.checked)
      const line = document.createElement('span')
      line.style.borderColor = color
      label.append(input, name, line)
      return label
    }),
  )
  search.value = ''
  results.replaceChildren()
  // Neighborhoods label the base map. Other overlays only need decoding when
  // checked or searched; a plain map open should not parse every park in NYC.
  let searchStarted = false,
    submitted = false
  function prepareSearch() {
    if (searchStarted) return // Retry a failed layer by toggling, not on every keystroke.
    searchStarted = true
    for (const kind of Object.keys(overlays)) load(kind)
  }
  function matches() {
    if (pending.size) {
      results.textContent = search.value.trim() ? 'Searching…' : ''
      return
    }
    const rows = searchPlaces(
      [...loaded.values()].flatMap((d) => d.rows),
      search.value,
      map.getCenter(),
    )
    results.replaceChildren(
      ...rows.map((r) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = r.label
        const detail = document.createElement('small')
        detail.textContent = {
          parks: `Park · ${r.id}`,
          area: 'Neighborhood / area',
          council: 'Council district',
          community: `Community area · ${r.id}`,
          zip: 'ZIP area',
          subway: `Subway station · ${r.borough}`,
        }[r.kind]
        b.append(detail)
        b.onclick = () => {
          search.value = ''
          results.replaceChildren()
          map.getContainer().focus({ preventScroll: true })
          $(`[value="${r.kind}"]`).checked = true
          set(r.kind, true)
          if (r.kind === 'subway') selectStation(r)
          else map.setView(r.point, r.kind === 'parks' ? 16 : 14, { animate: false })
        }
        return b
      }),
    )
    if (search.value.trim() && !rows.length) results.textContent = 'No matching place'
    if (submitted && $('#plan-search').contains(document.activeElement))
      results.querySelector('button')?.click()
    submitted = false
  }
  search.onfocus = prepareSearch
  search.oninput = () => {
    submitted = false
    if (search.value) prepareSearch()
    matches()
  }
  $('#plan-search').onsubmit = (e) => {
    e.preventDefault()
    // Honor Enter during the first load, but only for this unedited search.
    if (pending.size) submitted = true
    else results.querySelector('button')?.click()
  }
  $('#plan-toggle').onclick = () => {
    const panel = $('#plan-options')
    panel.hidden = !panel.hidden
    $('#plan-toggle').setAttribute('aria-expanded', !panel.hidden)
  }
  $('#plan-reset').onclick = reset
  $('#plan-all').onclick = () => map.fitBounds(city, { animate: false })
  $('#plan-fly').onclick = () => {
    const { lat, lng } = map.getCenter()
    dialog.close()
    fly(project(lng, lat))
  }
  map.on('moveend', locate).on('click', (e) => {
    const shown = settings.checked.has('subway') && loaded.get('subway')?.shown
    const row = shown && stationAt(shown, map, map.mouseEventToContainerPoint(e.originalEvent))
    if (row) selectStation(row)
    else centerPick(map, e.latlng)
  })
  load('area')
  for (const kind of settings.checked) load(kind)
  locate()
  return dispose
}
