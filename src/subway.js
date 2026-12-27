import { platformView } from './platform.js'
import { Vector3 } from 'three'
import { railGraph, nearestStation, heading } from './rail.js'
import { subwayModel, trainPose } from './cutaway.js'
import { subscribe } from './subway-feed.js'
import { loadBytes } from './data.js'
import './subway.css'
const $ = (id) => document.getElementById(id)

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
  for (const s of stations.sort((a, b) => a.name.localeCompare(b.name))) {
    select.add(new Option(`${s.name} · ${s.routes} (${s.borough})`, s.id))
  }
  let active = false,
    trains = [],
    unsubscribe,
    station,
    watch,
    platform,
    below = false
  function surface() {
    if (!below) return
    below = false
    document.body.classList.remove('on-platform')
    $('platform').textContent = 'Platform'
    service(station)
    invalidate()
  }
  function service(s) {
    $('rail-service').textContent =
      `${s.structure === 'Subway' ? 'Underground' : s.structure} · ${s.entries.length} mapped entrances`
  }
  function choose(s) {
    surface()
    station = s
    select.value = s.id
    service(s)
    watch = null
    $('train-status').textContent = ''
  }
  function center(s, wide = false) {
    choose(s)
    const yaw = 0.98 - heading(s)
    go(camera(s, yaw, wide ? 275 : 73, wide ? 250 : 86))
  }
  select.onchange = () => center(graph.stops.get(select.value))
  $('platform').onclick = enter
  function enter() {
    if (below) return center(station)
    center(station)
    platform ??= platformView(view.scene)
    platform.enter(station)
    below = true
    $('platform').textContent = 'Cutaway'
    $('rail-service').textContent = 'Platform · Drag to look · W/S walk · A/D turn'
    document.body.classList.add('on-platform')
  }
  const union = ['R20', '635', 'L03']
  $('street-exit').onclick = () =>
    exit(
      union.includes(station.id)
        ? graph.stops.get('635').entries[0]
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
      if (
        x < w ||
        x > innerWidth - w ||
        y < 92 ||
        y > innerHeight - 118 ||
        (x - w < panel.right + 6 && y < panel.bottom + 26)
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
    model.update(p, roads, active, trains)
    if (below) return platform.draw(view.camera.aspect)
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
    move: (...args) => platform.move(...args),
  }
}
