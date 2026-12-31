import { describeBuilding, readBuilding, readStudy, snapshotSource } from '../building.js'
import { profile, streetName } from '../address.js'
import { lotUses } from '../uses.js'
import { buildingRecord, localRecord } from '../records.js'
import { exteriors } from '../exteriors.js'
import { surveyed } from '../canopy.js'
import { streetTrees } from '../trees.js'
import { survey, outline } from '../block.js'

const $ = (selector) => document.querySelector(selector)

function identity(r) {
  return [r.name !== r.title && r.name, r.neighbourhood, r.borough, r.postalcode]
    .filter(Boolean)
    .join(' · ')
}

// Use the same disclosure on the street, on the map and at an address.
// Text comes from several outside data sets. Never interpret it as markup.
export function buildingDetails(container, r) {
  const expanded = container.querySelector('details')?.open
  container.textContent = ''
  const ids = [r.bin && `BIN ${r.bin}`, r.bbl && `BBL ${r.bbl}`].filter(Boolean)
  if (!ids.length && !r.outlineArea) return
  const details = document.createElement('details')
  const add = (text, tag = 'div') => {
    const el = document.createElement(tag)
    el.textContent = text
    details.append(el)
    return el
  }
  details.open = !!expanded
  add(r.study ? 'Building record & photographic study' : 'Building record', 'summary')
  if (ids.length) add(ids.join(' · '))
  if (r.outlineArea)
    add(`Exterior outline ≈ ${r.outlineArea.toLocaleString('en-US')} m² · includes courtyards`)
  if (r.source) add(r.source)
  if (r.ring && r.floors) add('Floor count may be a tax-lot estimate.')
  if (r.study) {
    add(r.study.address, 'strong')
    for (const source of r.study.sources) {
      const link = add(
        [source.credit || 'Source', source.date, source.license].filter(Boolean).join(' · '),
        'a',
      )
      if (source.url.startsWith('https://')) {
        link.href = source.url
        link.target = '_blank'
        link.rel = 'noreferrer'
      }
      if (source.dateNote) add(source.dateNote)
      add(source.observed)
    }
    add('Limits and inferences', 'strong')
    for (const note of r.study.limits) add(note)
  }
  container.append(details)
}

export function showBuilding(container, r) {
  container.querySelector('h2').textContent = r.title
  container.querySelector('.summary').textContent = [identity(r), r.summary].filter(Boolean).join(' · ')
  container.querySelector('.architecture').textContent =
    r.architecture.join('\n') ||
    (!r.ring && r.source) ||
    (!r.bin && !r.ring ? 'No matching NYC building record' : '')
  buildingDetails(container.querySelector('.record'), r)
}

function facts(r, study) {
  const info = describeBuilding(r, r.walls?.get(r.bin), study)
  $('#architecture').textContent = info.architecture.join('\n')
  $('#address').textContent = info.title
  $('#area').textContent = identity(info)
  $('#facts').textContent = info.summary
  buildingDetails($('#info .record'), info)
}

// The navigation that opened this panel also cancels the lookup and any
// follow-up survey. Clearing the panel drops its orbit target and overlays.
export function buildingSelection(view, localOnly, recenter) {
  const base = new URL('.', document.baseURI).href
  let focus = null

  function clear() {
    focus = null
    $('#info').hidden = true
    $('#pin').hidden = true
    view.select(null)
    view.setTrees(null)
  }

  async function select(r, signal) {
    $('#info').hidden = false
    $('#info .record').textContent = ''
    $('#info').scrollTop = 0
    facts(r)
    $('#highlight').checked = r.highlight
    $('#highlight').disabled = true
    $('#source').textContent = 'Looking up building…'
    // A selected atlas outline already identifies the building. A wall hit
    // may not even be inside it; don't re-resolve that point to a neighbor.
    const local = !localOnly && !r.ring && r.bin ? buildingRecord(base, r.bin, r) : null
    const [details, walls, uses] = await Promise.all([
      localOnly
        ? r.ring
          ? r
          : localRecord(base, r.lon, r.lat)
        : profile(r, AbortSignal.any([signal, AbortSignal.timeout(4500)])),
      exteriors(base),
      lotUses(base),
    ])
    if (signal.aborted) return
    focus = {
      ...r,
      ...details,
      lotUse: uses.get(details?.bbl || r.bbl),
      walls,
      source: details?.record || r.ring || details?.ring ? snapshotSource : undefined,
    }
    if (r.ring) {
      for (const k of ['floors', 'height', 'year', 'name']) focus[k] ??= r[k]
    } else if (localOnly && details?.address) focus.address = streetName(details.address)
    focus.polys = focus.record ? outline(focus.record) : focus.ring ? [[focus.ring]] : []
    focus.base = view.ground(r.x, r.z)
    facts(focus)
    const current = focus
    // Supplements can arrive after recentering. They enrich the readout,
    // not the orbit, survey masks or a newer navigation.
    Promise.all([local, readStudy(view.studyFor, current.bin)]).then(([supplement, study]) => {
      if (signal.aborted || focus !== current || (!supplement && !study)) return
      const row = { ...current }
      if (supplement?.bin === current.bin && current.bin) {
        for (const k of ['floors', 'height', 'year', 'name', 'ring']) row[k] ??= supplement[k]
        if (!row.bbl) row.bbl = supplement.bbl
        row.lotUse = uses.get(row.bbl)
        row.source = snapshotSource
      }
      facts(row, study)
    })
    $('#highlight').disabled = false
    view.select(focus)
    recenter()
    $('#source').textContent = localOnly
      ? 'Local model'
      : focus.record
        ? 'NYC footprint'
        : r.ring
          ? 'Local footprint'
          : 'Map model'
    if (localOnly || surveyed(focus.x, focus.z)) return
    streetTrees(focus, AbortSignal.any([signal, AbortSignal.timeout(8000)]), view.ground)
      .then((trees) => {
        if (!signal.aborted) view.setTrees(trees)
      })
      .catch(() => {}) // Parks coverage is optional
    const models = await survey(focus, AbortSignal.any([signal, AbortSignal.timeout(12000)])).catch(
      () => null,
    )
    if (signal.aborted || !models) return
    view.select(focus, models)
    if (models.has(focus.bin)) {
      focus.tip = models.get(focus.bin).model.height
      $('#source').textContent = '2014 survey mesh'
    }
  }

  $('#highlight').onchange = (e) => {
    if (!focus) return
    focus.highlight = e.target.checked
    view.highlight(focus.highlight)
  }

  return {
    select,
    clear,
    get target() {
      return focus
    },
    get pending() {
      return !focus && !$('#info').hidden
    },
  }
}

// A pick never moves the camera or replaces an address orbit. The next
// pick, dismissal or mode switch invalidates both the read and its marker.
export function streetInspection(enabled, view) {
  const base = new URL('.', document.baseURI).href
  const building = $('#building')
  let pickId = 0,
    target = null

  function close() {
    pickId++
    target = null
    if (!building.hidden) view?.inspect(null)
    building.hidden = true
  }
  $('#close-building').onclick = close

  async function show(hit) {
    const id = ++pickId
    target = null
    building.querySelector('h2').textContent = 'Reading building…'
    for (const q of ['.summary', '.architecture', '.record']) building.querySelector(q).textContent = ''
    building.hidden = false
    building.scrollTop = 0
    view?.inspect(hit)
    const info = await readBuilding(base, hit, view?.studyFor)
    if (id !== pickId) return
    if (!enabled() || !info) return close()
    target = info
    showBuilding(building, info)
    return info
  }

  return {
    close,
    show,
    get target() {
      return target
    },
    get open() {
      return !building.hidden
    },
  }
}
