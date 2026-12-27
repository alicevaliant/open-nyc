import { waterfrontCamera } from './waterfront.js'
import { parkPoint } from './relief.js'
import { clamp, rad } from './geo.js'

// The two avenue centerlines are at u ≈ 3 and 864 in the park survey.
// Travel above the park side, looking obliquely out at the facades. Give
// the Met roof room, and pull back for the Eldorado's pair of towers.
const duration = 110
// Chapters: start time, label and optional best shot, in seconds.
const parkTime = (metres) => (metres / 4060) * duration
const routes = {
  west: {
    name: 'Central Park West',
    pair: 'east',
    shortcut: 'West side',
    direction: 'Northbound',
    chapters: [
      [0, 'Columbus Circle'],
      [parkTime(530), 'Upper West Side', 22],
      [parkTime(1300), 'Museum of Natural History', 39],
      [parkTime(1890), 'Reservoir', 54],
      [parkTime(2270), 'The Eldorado', 65.8],
      [parkTime(2700), 'North Meadow', 82],
      [parkTime(3390), 'North Woods', 95],
      [parkTime(3790), 'Frederick Douglass Circle', 107],
    ],
  },
  east: {
    name: 'Fifth Avenue',
    pair: 'west',
    shortcut: 'East side',
    direction: 'Southbound',
    chapters: [
      [0, 'Duke Ellington Circle'],
      [parkTime(290), 'Conservatory Garden', 15],
      [parkTime(810), 'Museum Mile', 27],
      [parkTime(1370), 'Cooper Hewitt', 40],
      [parkTime(1610), 'Guggenheim Museum', 45],
      [parkTime(1960), 'The Met', 58],
      [parkTime(2450), 'Upper East Side', 76],
      [parkTime(3250), 'Central Park Zoo', 94],
      [parkTime(3800), 'Grand Army Plaza', 107],
    ],
  },
  river: {
    name: 'East River',
    pair: 'harbor',
    shortcut: 'River',
    direction: 'Southbound',
    chapters: [
      [0, 'Williamsburg'],
      [8, 'Williamsburg Bridge', 12],
      [23, 'East River bend', 29],
      [36, 'Manhattan Bridge', 47],
      [53, 'Brooklyn Bridge', 58],
      [68, 'South Street Seaport', 74],
      [80, 'The Battery', 89],
      [96, 'Lower Manhattan', 107],
    ],
  },
  harbor: {
    name: 'New York Harbor',
    pair: 'river',
    shortcut: 'Harbor',
    direction: 'Inbound',
    chapters: [
      [0, 'Liberty Island'],
      [10, 'Statue of Liberty', 17],
      [27, 'Upper Bay', 38],
      [48, 'Harbor crossing', 60],
      [67, 'East River mouth', 72],
      [84, 'Staten Island Ferry', 95],
      [100, 'One World Trade Center', 110],
    ],
  },
}
export function routeCamera(side, fraction) {
  if (side === 'river' || side === 'harbor') return waterfrontCamera(side, fraction * duration)
  const west = side === 'west'
  const along = 4060 * clamp(fraction, 0, 1)
  const v = west ? 15 + along : 4120 - along
  const focus = (center, span) => (1 + Math.cos(Math.PI * Math.min(1, Math.abs(v - center) / span))) / 2
  const tower = west ? focus(2470, 420) : 0
  const mile = west ? 0 : focus(2530, 350)
  const natural = west ? focus(1710, 350) : 0
  const museum = west ? 0 : focus(1860, 390)
  const ends = focus(0, 640) + focus(4136, 560)
  const inset =
    48 + 67 * tower + 46 * museum + 20 * mile + 9 * natural + 15 * ends + 9 * Math.sin(v / 223)
  const y = 56 + 50 * tower + 42 * museum - 3 * mile + 43 * ends + 6 * Math.sin(v / 257)
  const yaw =
    (west ? 29 : 209) -
    32 -
    18 * tower -
    12 * mile -
    10 * natural -
    5 * Math.sin(v / 283) +
    9 * ends +
    20 * museum
  const pitch = 22 + 5 * ends + 7 * museum - 15 * tower + 2 * Math.cos(v / 358)
  return { ...parkPoint(west ? inset : 864 - inset, v), y, yaw: yaw * rad, pitch: pitch * rad }
}
export const tours = Object.entries(routes).map(([side, route]) => {
  const view = routeCamera(side, 0)
  return {
    tour: side,
    name: route.name,
    borough: side === 'west' || side === 'east' ? 'Central Park' : 'Waterfront',
    x: view.x,
    z: view.z,
    view,
  }
})

// One clock: the existing frame loop supplies dt and caps long gaps. No
// timer runs while paused, hidden or inspecting the destination finder.
export function flyby(panel, camera, invalidate, reducedMotion, visit) {
  const range = panel.querySelector('input'),
    title = panel.querySelector('strong'),
    chapter = panel.querySelector('select')
  const play = panel.querySelector('[data-toggle]')
  let side,
    elapsed = 0,
    playing = false
  function pause() {
    playing = false
    play.textContent = elapsed >= duration ? 'Replay' : 'Play'
  }
  function toggle() {
    if (playing) return pause()
    if (elapsed >= duration) seek(0)
    playing = true
    play.textContent = 'Pause'
    invalidate()
  }
  function seek(seconds) {
    elapsed = clamp(seconds, 0, duration)
    const progress = elapsed / duration
    Object.assign(camera, routeCamera(side, progress))
    range.value = elapsed
    const index = routes[side].chapters.findLastIndex(([offset]) => offset <= elapsed)
    if (chapter.selectedIndex !== index) chapter.selectedIndex = index
    if (elapsed === duration) pause()
  }
  function stop() {
    if (!side) return
    side = null
    playing = false
    panel.hidden = true
    document.body.classList.remove('touring')
    invalidate()
  }
  play.onclick = toggle
  panel.querySelector('[data-exit]').onclick = stop
  const flip = panel.querySelector('[data-flip]')
  flip.onclick = () => visit(tours.find((t) => t.tour === routes[side].pair))
  chapter.onpointerdown = pause
  chapter.onfocus = pause
  chapter.onchange = () => {
    seek(Number(chapter.value))
    pause()
    invalidate()
  }
  range.max = duration
  range.oninput = () => {
    seek(Number(range.value))
    pause()
    invalidate()
  }
  return {
    start(route) {
      side = route
      chapter.replaceChildren(
        ...routes[side].chapters.map(([offset, name, shot]) => new Option(name, shot ?? offset)),
      )
      title.textContent = routes[side].name + ' · ' + routes[side].direction
      flip.textContent = routes[routes[side].pair].shortcut
      panel.hidden = false
      document.body.classList.add('touring')
      seek(0)
      pause()
      if (!reducedMotion.matches) toggle()
      invalidate()
    },
    get active() {
      return !!side
    },
    get playing() {
      return playing
    },
    tick(dt) {
      if (playing) seek(elapsed + Math.max(0, dt))
    },
    pause,
    toggle,
    stop,
  }
}
