import { profile } from '../address.js'
import { lotUses, lotLabels } from '../uses.js'
import { buildingRecord, localRecord } from '../records.js'
import { exteriors, exteriorFacts } from '../exteriors.js'
import { surveyed } from '../canopy.js'
import { streetTrees } from '../trees.js'
import { survey, outline } from '../block.js'

const $ = (selector) => document.querySelector(selector)

function buildingSummary(r) {
  return [
    r.lotUse && `Lot: ${lotLabels[r.lotUse]}`,
    r.year && `Built ${r.year}`,
    r.floors && `${r.floors} ${r.floors === 1 ? 'floor' : 'floors'}`,
    r.height && `${Math.round(r.height)} m roof`,
  ]
    .filter(Boolean)
    .join(' · ')
}
function facts(r) {
  const row = r.walls?.get(r.bin)
  $('#architecture').textContent = row ? exteriorFacts(row).join('\n') : ''
  $('#address').textContent = r.address || 'Selected location'
  $('#area').textContent = [r.name, r.neighbourhood, r.borough, r.postalcode]
    .filter(Boolean)
    .join(' · ')
  $('#facts').textContent = buildingSummary(r)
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
    facts(r)
    $('#highlight').checked = r.highlight
    $('#highlight').disabled = true
    $('#source').textContent = 'Looking up building…'
    const [details, walls, uses] = await Promise.all([
      localOnly
        ? localRecord(base, r.lon, r.lat)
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
      polys: details?.record ? outline(details.record) : r.ring ? [[r.ring]] : [],
    }
    if (r.ring) {
      for (const k of ['floors', 'height', 'year', 'name']) focus[k] ??= r[k]
      focus.address = r.address
    }
    focus.base = view.ground(r.x, r.z)
    facts(focus)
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

// Inspect only on a deliberate tap, never as part of a camera update. A new
// pick or leaving the sidewalk supersedes a pending local record read.
export function streetInspection(walking) {
  const base = new URL('.', document.baseURI).href
  const building = $('#building')
  let pickId = 0

  function close() {
    pickId++
    building.hidden = true
  }
  $('#close-building').onclick = close

  async function show(hit) {
    const id = ++pickId
    if (hit.record) {
      building.querySelector('h2').textContent = hit.record.address
      building.querySelector('.summary').textContent = buildingSummary(hit.record)
      building.querySelector('.architecture').textContent = hit.record.source
      building.hidden = false
      return
    }
    building.querySelector('h2').textContent = 'Reading building…'
    building.querySelector('.summary').textContent = ''
    building.querySelector('.architecture').textContent = ''
    building.hidden = false
    const [r, walls, uses] = await Promise.all([
      buildingRecord(base, hit.bin, hit),
      exteriors(base),
      lotUses(base),
    ])
    if (id !== pickId || !walking()) return
    const exterior = walls.get(hit.bin)
    building.querySelector('h2').textContent =
      hit.bin === 3043688
        ? '1182–1188 Broadway'
        : r?.address || r?.name || (hit.bin ? `Building ${hit.bin}` : 'Unidentified building')
    building.querySelector('.summary').textContent = r
      ? buildingSummary({ ...r, lotUse: uses.get(r.bbl) })
      : ''
    building.querySelector('.architecture').textContent = exterior
      ? exteriorFacts(exterior).join('\n')
      : 'Illustrated façade · No matched exterior record'
  }

  return {
    close,
    show,
    get open() {
      return !building.hidden
    },
  }
}
