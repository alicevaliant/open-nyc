import { ridePanel } from './ride-panel.js'
import { platformView } from './platform.js'
import { Vector3 } from 'three'
import { railGraph, nearestStation, heading } from './rail.js'
import { subwayModel, trainPose } from './cutaway.js'
import { subscribe } from './subway-feed.js'
import { loadBytes } from './data.js'
import { allRoutes, routeColor, routeInk } from './metro-routes.js'
import {
  boroughName,
  finderResults,
  routeCounts,
  stationInfo,
  stationRoutes,
  toggleRoute,
} from './station-finder.js'
import './subway.css'
const $ = (id) => document.getElementById(id)
const RESULT_LIMIT = 80

function camera(point, yaw, rise, distance) {
  return {
    x: point.x - Math.sin(yaw) * distance,
    z: point.z + Math.cos(yaw) * distance,
    y: point.y + rise,
    yaw,
    pitch: Math.atan2(rise, distance),
  }
}
export async function subway(view, localOnly, invalidate, go, exit) {
  const bytes = await loadBytes(new URL('subway/network.gz', document.baseURI))
  const network = JSON.parse(new TextDecoder().decode(bytes))
  const graph = railGraph(network),
    model = subwayModel(view, graph)
  const select = $('station'),
    labels = $('rail-tags')
  const stations = [...graph.stops.values()].filter((s) => s.path)
  const sorted = [...stations].sort((a, b) => a.name.localeCompare(b.name))
  for (const s of sorted) {
    select.add(new Option(`${s.name} · ${s.routes} (${s.borough})`, s.id))
  }
  let active = false,
    trains = [],
    unsubscribe,
    station,
    watch,
    platform,
    ride,
    below = false
  let query = '',
    selectedRoutes = []

  function bullet(route, small = false) {
    const span = document.createElement('span')
    span.className = small ? 'route-bullet small' : 'route-bullet'
    span.textContent = route
    span.style.background = routeColor(route)
    span.style.color = routeInk(route)
    return span
  }
  function renderStation(s) {
    const info = stationInfo(s)
    const name = $('rail-station-name')
    name.textContent = info.name
    name.title = `MTA station ID ${info.id}`
    $('rail-station-routes').replaceChildren(...info.routes.map((route) => bullet(route)))
    $('rail-service').textContent = info.summary
  }
  const finder = $('rail-finder'),
    routeBar = $('route-filters'),
    search = $('station-search'),
    list = $('station-list'),
    count = $('station-count')
  const counts = routeCounts(sorted),
    chips = new Map()
  function routeChip(route, text, title) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'route-chip'
    button.textContent = text
    button.title = title
    if (route) {
      button.style.background = routeColor(route)
      button.style.color = routeInk(route)
    }
    button.onclick = () => {
      selectedRoutes = route ? toggleRoute(selectedRoutes, route) : []
      syncChips()
      renderFinder()
      invalidate()
    }
    return button
  }
  const allChip = routeChip('', 'All', 'Show all routes')
  allChip.classList.add('all')
  routeBar.append(allChip)
  for (const route of allRoutes(network)) {
    const chip = routeChip(route, route, `${route} · ${counts[route] ?? 0} stations`)
    chips.set(route, chip)
    routeBar.append(chip)
  }
  function syncChips() {
    allChip.setAttribute('aria-pressed', String(!selectedRoutes.length))
    for (const [route, chip] of chips) {
      chip.setAttribute('aria-pressed', String(selectedRoutes.includes(route)))
    }
  }
  function renderFinder() {
    if (!finder.open) return
    const result = finderResults(sorted, {
      query,
      routes: selectedRoutes,
      selectedId: station?.id ?? '',
      limit: RESULT_LIMIT,
    })
    list.replaceChildren(
      ...result.rows.map((s) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'station-row'
        button.setAttribute('aria-current', String(s === station))
        const name = document.createElement('span')
        name.className = 'station-row-name'
        name.textContent = s.name
        const meta = document.createElement('span')
        meta.className = 'station-row-meta'
        for (const route of stationRoutes(s)) meta.append(bullet(route, true))
        const place = document.createElement('span')
        place.className = 'station-row-borough'
        place.textContent = boroughName(s.borough)
        meta.append(place)
        button.append(name, meta)
        button.onclick = () => center(s)
        return button
      }),
    )
    if (!result.total && (query.trim() || selectedRoutes.length)) {
      const empty = document.createElement('p')
      empty.className = 'station-empty'
      empty.textContent = 'No stations match this filter.'
      list.append(empty)
    }
    count.textContent =
      `${result.total} station${result.total === 1 ? '' : 's'}` +
      (result.truncated ? ` · showing ${result.rows.length}` : '') +
      (result.mismatch ? ' · current stop outside filter' : '')
    list.scrollTop = 0
  }
  finder.ontoggle = () => {
    renderFinder()
    invalidate()
  }
  syncChips()
  search.oninput = () => {
    query = search.value
    renderFinder()
  }
  search.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      list.querySelector('button')?.click()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      if (!query) finder.open = false
      search.value = ''
      query = ''
      renderFinder()
    }
  }

  const more = $('platform-more')
  function expand(expanded) {
    more.setAttribute('aria-expanded', String(expanded))
    more.textContent = expanded ? 'Less' : 'More'
    if (!expanded) finder.open = false
    $('rail-panel').scrollTop = 0
  }
  more.onclick = () => expand(more.getAttribute('aria-expanded') !== 'true')
  function surface() {
    if (!below) return
    ride.leave()
    below = false
    document.body.classList.remove('on-platform', 'open-air')
    $('platform').textContent = 'Platform'
    if (station) renderStation(station)
    invalidate()
  }
  function choose(s) {
    surface()
    station = s
    select.value = s.id
    renderStation(s)
    watch = null
    $('train-status').textContent = ''
    finder.open = false
    $('rail-panel').scrollTop = 0
  }
  function center(s, wide = false) {
    choose(s)
    const yaw = 0.98 - heading(s)
    go(camera(s, yaw, wide ? 275 : 73, wide ? 250 : 86))
  }
  select.onchange = () => {
    const s = graph.stops.get(select.value)
    if (s) center(s)
  }
  $('platform').onclick = () => enter()
  function enter(key) {
    if (below) return center(station)
    center(station)
    platform ??= platformView(view.scene, graph, view.cityMaterial.uniforms)
    ride ??= ridePanel(view, graph, platform, invalidate, (stop) => {
      choose(stop)
      enter()
    })
    platform.enter(station)
    below = true
    $('platform').textContent = 'Cutaway'
    expand(false)
    $('rail-service').textContent = document.body.classList.contains('phone')
      ? 'Drag to look · Pinch to zoom'
      : 'Drag to look · Scroll to zoom · W/S walk · A/D turn · R reset'
    document.body.classList.add('on-platform')
    document.body.classList.toggle('open-air', station.structure !== 'Subway')
    ride.prepare(station.id, key)
  }
  const union = ['R20', '635', 'L03']
  $('street-exit').onclick = () =>
    exit(
      union.includes(station.id)
        ? (graph.stops.get('635')?.entries[0] ?? station)
        : station.entries.find((e) => e.type === 'Stair') || station,
      station.id,
    )
  function square() {
    choose(graph.stops.get('R20'))
    go(camera({ x: 1122, z: -2370, y: -18 }, 0.33, innerWidth < 620 ? 275 : 246, 158))
  }
  $('junction').onclick = square
  function trainInfo(t) {
    return `${t.route} · ${t.status === 1 ? 'At' : 'Toward'} ${graph.stops.get(t.stop).name}`
  }
  function focus(t) {
    const a = trainPose(graph, t)
    if (!a) return
    choose(graph.stops.get(t.stop))
    watch = t.id
    $('train-status').textContent = trainInfo(t)
    go(camera(a, 0.64 - Math.atan2(a.dx, a.dz), 45, 40))
  }
  $('find-train').onclick = () => {
    const available = trains.filter((t) => trainPose(graph, t) && graph.stops.get(t.stop).path)
    function distance(t) {
      const a = trainPose(graph, t)
      return Math.hypot(a.x - station.x, a.z - station.z)
    }
    const closest =
      available.sort((a, b) => distance(a) - distance(b)).find((t) => t.id !== watch) ?? available[0]
    if (closest) focus(closest)
    else $('train-status').textContent = 'No matching trains'
  }
  function open(point, id) {
    active = true
    view.cityMaterial.uniforms.cutaway.value = 1
    $('rail-detail').hidden = false
    document.body.classList.add('xray')
    trains = []
    $('find-train').disabled = true
    const stop = graph.stops.get(id) ?? nearestStation(graph, point)
    if (id === 'union-square' || (!id && union.includes(stop.id))) square()
    else center(stop, !id)
    unsubscribe?.()
    unsubscribe = subscribe(network, localOnly, (list, status) => {
      trains = list
      $('rail-status').textContent = status
      $('find-train').disabled = !list.length
      if (watch) {
        const t = list.find((t) => t.id === watch)
        $('train-status').textContent = t ? trainInfo(t) : 'Report no longer available'
      }
      invalidate()
    })
  }
  function close() {
    unsubscribe?.()
    surface()
    active = false
    document.body.classList.remove('xray')
    view.cityMaterial.uniforms.cutaway.value = 0
    labels.replaceChildren()
    invalidate()
  }
  const pos = new Vector3(),
    buttons = []
  function tags(p) {
    const rects = [],
      panel = $('rail-panel').getBoundingClientRect()
    let n = 0
    function label(a, text, isTrain, click) {
      if (!a || Math.hypot(a.x - p.x, a.z - p.z) > 2200 || n >= 10) return
      pos.set(a.x, a.y + 6, a.z).project(view.camera)
      if (Math.abs(pos.z) > 1) return
      const x = ((1 + pos.x) * innerWidth) / 2,
        y = ((1 - pos.y) * innerHeight) / 2 - 15
      const w = isTrain ? 26 : Math.min(90, 12 + text.length * 3.5)
      const left = x - w,
        right = x + w,
        top = y - 30,
        bottom = y
      if (
        left < 4 ||
        right > innerWidth - 4 ||
        top < 78 ||
        bottom > innerHeight - 112 ||
        (left < panel.right + 6 &&
          right > panel.left - 6 &&
          top < panel.bottom + 6 &&
          bottom > panel.top - 6)
      )
        return
      if (rects.some((r) => Math.abs(r.x - x) < r.w + w + 5 && Math.abs(r.y - y) < 33)) return
      rects.push({ x, y, w })
      const btn = (buttons[n] ??= document.createElement('button'))
      if (!btn.isConnected) labels.append(btn)
      btn.hidden = false
      btn.className = isTrain ? 'run' : 'stop'
      btn.textContent = text
      btn.style.left = x + 'px'
      btn.style.top = y + 'px'
      btn.onclick = click
      n++
    }
    for (const t of trains) {
      const s = graph.stops.get(t.stop)
      if (s.path) label(trainPose(graph, t), t.route, true, () => focus(t))
    }
    const name = (s) =>
      union.includes(s.id) ? { 635: 'Lexington Av', R20: 'Broadway', L03: 'Canarsie · L' }[s.id] : s.name
    label(station, name(station), false, () => center(station))
    for (const s of stations) if (s !== station) label(s, name(s), false, () => center(s))
    for (; n < buttons.length; n++) buttons[n].hidden = true
  }
  function update(p, roads) {
    if (ride?.active) return ride.draw(view.camera.aspect)
    if (below) return platform.draw(view.camera.aspect, trains)
    model.update(p, roads, active, trains)
    if (active) tags(p)
  }
  return {
    open,
    close,
    update,
    enter,
    pick: model.pick,
    get below() {
      return below
    },
    surface,
    zoom: (scale) => ride.controls.zoom(scale),
    reset: () => ride.controls.reset(),
    move: (...args) => ride.controls.move(...args),
  }
}
