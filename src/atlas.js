import './atlas.css'
import { geographic, project, constrain, clamp } from './geo.js'
import { blockRecords } from './records.js'
import { streetName } from './address.js'
import { describeBuilding, readStudy, snapshotSource } from './building.js'
import { buildingDetails } from './ui/building-info.js'
import { parkSurvey } from './park.js'
import { parkIndex } from './relief.js'
import fixtures from './park-fixtures.json' with { type: 'json' }
import { contains } from './block.js'

const size = 256
const scale = 2
const colors = [0xf1eee6, 0xc0d19d, 0xa6c393, 0xd1dfa6, 0xdac8a7, 0x85c0ca, 0xfff8e9, 0xb6b2ac, 0xeee9db]
const marks = {
  selected: '#bc3d16',
  known: '#718da2',
  unknown: '#b9c2c8',
  peaks: '#296033',
  crown: '#296033bc',
  benches: '#9c4a19',
  lamps: '#58409a',
}
const points = (list) => list.map(([lon, lat]) => project(lon, lat))
const benches = points(fixtures.benches),
  lamps = points(fixtures.lamps)
const arrows = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowRight: [1, 0] }

function element(tag, text = '', className = '') {
  const el = document.createElement(tag)
  el.textContent = text
  if (className) el.className = className
  return el
}

function keyGroup(entries) {
  return entries.map(([label, color, shape]) => {
    const key = element('span', label, `atlas-key ${shape}`)
    key.style.setProperty('--mark', color)
    return key
  })
}

export function atlas(view, select, fly) {
  const dialog = document.querySelector('#atlas')
  const $ = (q) => dialog.querySelector(q)
  const sheet = $('#sheet'),
    ctx = sheet.getContext('2d'),
    button = $('#fly-block'),
    coords = $('#coords'),
    readout = $('#readout'),
    basis = $('#basis'),
    canopy = $('#canopy'),
    canopyControl = $('#canopy-control')
  const steps = [...dialog.querySelectorAll('[data-step]')].map((el) => ({
    el,
    step: el.dataset.step.split(',').map(Number),
  }))
  const base = new URL('.', document.baseURI).href
  let generation = 0
  canopy.onchange = () => view.setCanopy(canopy.checked)

  const frame = element('div', '', 'atlas-frame')
  const north = element('span', '↑ N', 'atlas-north')
  const ruler = element('span', '64 m', 'atlas-ruler')
  north.setAttribute('aria-hidden', 'true')
  ruler.setAttribute('aria-hidden', 'true')
  sheet.before(frame)
  frame.append(sheet, north, ruler)
  $('#atlas-heading').before(element('p', 'Local reference', 'atlas-kicker'))
  $('.atlas-nav span').textContent = 'Step 256 m'
  const hint = element(
    'p',
    'Pick a point on the sheet, or use arrow keys when it has focus.',
    'atlas-hint',
  )
  hint.id = 'atlas-sheet-hint'
  $('.atlas-nav').after(hint)
  sheet.setAttribute('aria-describedby', hint.id)

  const heading = element('h3'),
    label = element('p', '', 'atlas-label'),
    summary = element('p', '', 'atlas-summary'),
    metrics = element('dl'),
    details = element('div', '', 'record')
  readout.append(label, heading, summary, metrics, details)
  const legend = element('div', '', 'atlas-legend')
  const buildingKeys = keyGroup([
    ['Year known', marks.known, 'footprint'],
    ['Year unknown', marks.unknown, 'footprint'],
  ])
  const parkKeys = keyGroup([
    ['Canopy peak', marks.peaks, 'point'],
    ['Bench', marks.benches, 'point'],
    ['Lamp', marks.lamps, 'point'],
  ])
  legend.append(...keyGroup([['Selected point', marks.selected, 'point']]), ...buildingKeys, ...parkKeys)
  canopyControl.after(legend)

  function describe(kind, title, text, facts = []) {
    details.textContent = ''
    label.textContent = kind
    heading.textContent = title
    summary.textContent = text
    summary.hidden = !text
    metrics.hidden = !facts.length
    metrics.replaceChildren(
      ...facts.map(([name, value]) => {
        const field = element('div')
        field.append(element('dt', name), element('dd', value))
        return field
      }),
    )
  }
  function showCoords({ lat, lon }) {
    coords.textContent = `${lat.toFixed(5)}, ${lon.toFixed(5)}`
  }
  function resetInput() {
    sheet.onclick = sheet.onkeydown = button.onclick = null
    button.disabled = true
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    generation++
    resetInput()
    for (const { el } of steps) el.onclick = null
  })

  async function render(x, z, selected) {
    const id = ++generation
    const left = x - size / 2,
      top = z - size / 2
    const inFrame = (p) => p.x >= left && p.x < left + size && p.z >= top && p.z < top + size
    showCoords(geographic(x, z))
    resetInput()
    // Keep keyboard focus in place if the sheet is already focused.
    if (document.activeElement !== sheet) sheet.tabIndex = -1
    legend.hidden = basis.hidden = true
    canopyControl.hidden = canopy.checked
    button.textContent = 'Fly here in 3D'
    ctx.resetTransform()
    ctx.clearRect(0, 0, sheet.width, sheet.height)
    describe('Bundled records', 'Reading this square…', '')
    for (const {
      el,
      step: [dx, dz],
    } of steps) {
      const next = { x: x + size * dx, z: z + size * dz }
      const bounded = constrain({ ...next, y: 100, pitch: 0, yaw: 0 })
      el.disabled = bounded.x !== next.x || bounded.z !== next.z
      el.onclick = () => render(next.x, next.z)
    }
    const [rows, park] = await Promise.all([
      blockRecords(base, x, z),
      Math.hypot(x - 3231, z + 7628) < 2400 ? parkSurvey().catch(() => null) : null,
    ])
    if (id !== generation || !dialog.open) return
    let background,
      inPark = false
    if (park) {
      const image = ctx.createImageData(size, size)
      for (let i = 0; i < size * size; i++) {
        const k = park.surface[parkIndex(left + (i % size) + 0.5, top + Math.floor(i / size) + 0.5)] || 0
        inPark ||= !!k
        const c = colors[k]
        image.data[4 * i] = c >> 16
        image.data[4 * i + 1] = (c >> 8) & 255
        image.data[4 * i + 2] = c & 255
        image.data[4 * i + 3] = 255
      }
      if (inPark) {
        background = document.createElement('canvas')
        background.width = background.height = size
        background.getContext('2d').putImageData(image, 0, 0)
      }
    }
    const peaks = park?.trees.filter(inFrame) || [],
      seats = benches.filter(inFrame),
      lights = lamps.filter(inFrame)
    const city = rows.map((row) => {
      const path = new Path2D()
      for (const p of row.ring) path.lineTo(p.x, p.z)
      path.closePath()
      return { row, path, polygons: [[row.ring]] }
    })
    function dot(p, r, color) {
      ctx.beginPath()
      ctx.arc(p.x, p.z, r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
    function paint(p, active) {
      ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale)
      if (background) ctx.drawImage(background, left, top)
      else {
        ctx.fillStyle = '#f1eee6'
        ctx.fillRect(left, top, size, size)
      }
      for (const tree of peaks) dot(tree, Math.max(1.5, tree.height * 0.18), marks.crown)
      for (const p of seats) dot(p, 1.7, marks.benches)
      for (const p of lights) dot(p, 1.7, marks.lamps)
      ctx.lineWidth = 0.9
      ctx.strokeStyle = '#faf9f6'
      for (const record of city) {
        if (record === active) continue
        ctx.fillStyle = record.row.year ? marks.known : marks.unknown
        ctx.fill(record.path)
        ctx.stroke(record.path)
      }
      if (active) {
        ctx.fillStyle = '#f6ad91'
        ctx.fill(active.path)
        ctx.strokeStyle = marks.selected
        ctx.lineWidth = 1.8
        ctx.stroke(active.path)
      }
      dot(p, 5.6, marks.selected)
      dot(p, 3.9, '#fffdf8')
      dot(p, 2.2, marks.selected)
    }
    const parkItems = [peaks, seats, lights]
    for (let i = 0; i < parkKeys.length; i++) parkKeys[i].hidden = !parkItems[i].length
    for (const key of buildingKeys) key.hidden = !city.length
    legend.hidden = false
    basis.textContent = [
      inPark ? 'USGS LiDAR · Crown heights are estimates, not surveyed trunks.' : '',
      seats.length || lights.length
        ? '© OpenStreetMap · Mapped benches and lamps are not a complete inventory.'
        : '',
      city.length
        ? 'NYC Footprints · Dec 2026 · Exteriors only. PLUTO floors may be lot estimates.'
        : '',
    ]
      .filter(Boolean)
      .join('\n')
    basis.hidden = !basis.textContent
    canopyControl.hidden = !inPark && canopy.checked
    button.disabled = false
    sheet.tabIndex = 0
    let cursor = { x, z }
    function inspect(point, initial = false) {
      cursor = point
      let active,
        ambiguous = false
      for (const record of city) {
        // Opening from a 3D pick: the wall can be outside the surveyed
        // footprint. Preserve its identity rather than switching buildings.
        const match =
          initial && selected
            ? record.row.bin === selected.bin
            : contains(record.polygons, point.x, point.z)
        if (!match) continue
        if (active) {
          active = null
          ambiguous = true
          break
        }
        active = record
      }
      let near,
        distance = 6
      if (!initial && !active && !ambiguous)
        for (const t of peaks) {
          const delta = Math.hypot(t.x - point.x, t.z - point.z)
          if (delta < distance) {
            near = t
            distance = delta
          }
        }
      const p = near ? { x: near.x, z: near.z } : point
      const position = geographic(p.x, p.z)
      showCoords(position)
      paint(p, active)
      if (active) {
        const row = active.row
        const fromPick = initial && selected
        const info =
          fromPick ||
          describeBuilding({ ...row, address: streetName(row.address), source: snapshotSource })
        const address = info.title
        const facts = [
          ['Built', row.year],
          ['Floors', row.floors],
          ['Roof height', row.height && `${row.height} m`],
          ['Building ID', row.bin],
        ].filter(([, value]) => value)
        const extra = [info.lot && `Lot: ${info.lot}`, ...info.architecture].filter(Boolean)
        const text = extra.join(' · ') || (facts.length ? '' : 'Exterior outline only.')
        describe('Building record', address, text, facts)
        buildingDetails(details, info)
        // A sheet already has its outlines. Keep stepping around it local:
        // no new city-wide record downloads or second point lookup.
        if (!fromPick)
          readStudy(view.studyFor, row.bin).then((study) => {
            if (!study || id !== generation || !dialog.open || cursor !== point) return
            buildingDetails(details, { ...info, study })
          })
        button.textContent = 'Inspect building in 3D'
        button.onclick = () => {
          dialog.close()
          select({ ...row, ...position, ...p, address, highlight: true })
        }
      } else {
        if (near)
          describe(
            'Estimated canopy peak',
            `${near.height.toFixed(1)} m above ground`,
            'Local laser returns estimate height, not the crown shape or species.',
          )
        else if (ambiguous)
          describe(
            'Selected point',
            'Overlapping footprints',
            'No single building record matches this point. Pick a nearby outline or fly to the marker.',
          )
        else if (inPark)
          describe(
            'Selected point',
            'Central Park',
            `${peaks.length} canopy peaks · ${seats.length} mapped benches · ${lights.length} lamps. Pick a green dot for its height.`,
          )
        else if (city.length)
          describe(
            'Selected point',
            'City footprints',
            'Pick a footprint to see its building record, or fly to the marker.',
          )
        else
          describe(
            'Selected point',
            'No bundled footprints here',
            'Footprint coverage is partial, especially beyond Manhattan and Downtown Brooklyn.',
          )
        button.textContent = 'Fly here in 3D'
        button.onclick = () => {
          dialog.close()
          fly(p)
        }
      }
    }
    sheet.onclick = (e) => {
      const r = sheet.getBoundingClientRect()
      if (!r.width || !r.height) return
      inspect({
        x: left + (size * (e.clientX - r.left)) / r.width,
        z: top + (size * (e.clientY - r.top)) / r.height,
      })
    }
    sheet.onkeydown = (e) => {
      if (!Object.hasOwn(arrows, e.key) || e.altKey || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      if (e.repeat) return // One repaint per deliberate key press, never a draw loop.
      const [dx, dz] = arrows[e.key]
      const next = {
        x: clamp(cursor.x + dx * 8, left + 0.5, left + size - 0.5),
        z: clamp(cursor.z + dz * 8, top + 0.5, top + size - 0.5),
      }
      if (next.x !== cursor.x || next.z !== cursor.z) inspect(next)
    }
    inspect(cursor, true)
  }
  return ({ x, z }, selected) => {
    if (!dialog.open) dialog.showModal()
    return render(x, z, selected)
  }
}
