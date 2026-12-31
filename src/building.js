import { streetName } from './address.js'
import { buildingRecord, localRecord } from './records.js'
import { exteriors, exteriorFacts } from './exteriors.js'
import { lotUses, lotLabels } from './uses.js'
import { validBin } from './roofs.js'
import { houseBorough } from './house-path.js'
import { geographic, project } from './geo.js'

// The local outline omits holes and is quantized. This is neither parcel
// area nor usable floor space, and is not a measurement of the rendered mesh.
function outlineArea(ring) {
  if (!ring?.length) return
  let sum = 0,
    prev = ring.at(-1)
  for (const p of ring) {
    sum += prev.x * p.z - p.x * prev.z
    prev = p
  }
  return Math.round(Math.abs(sum) / 2) || undefined
}

// No graphics, camera or DOM state escapes in this record. Both the selected
// point (local metres) and the exterior outline belong to this snapshot.
export function describeBuilding(row, exterior, notes) {
  const bin = validBin(row.bin) ? row.bin : undefined
  const study = bin && notes?.bin === bin ? notes : undefined
  const address = bin === 3043688 ? '1182–1188 Broadway' : row.address || study?.address
  const title = address || row.name || (bin ? `Building ${bin}` : 'Unidentified building')
  const lot = lotLabels[row.lotUse]
  const summary = [
    lot && `Lot: ${lot}`,
    row.year && `Built ${row.year}`,
    row.floors && `${row.floors} ${row.floors === 1 ? 'floor' : 'floors'}`,
    row.height && `${+row.height.toFixed(1)} m roof`,
  ]
    .filter(Boolean)
    .join(' · ')
  const architecture = bin && exterior?.[0] === bin ? exteriorFacts(exterior) : []
  const point =
    Number.isFinite(row.x) && Number.isFinite(row.z)
      ? { x: row.x, z: row.z, ...geographic(row.x, row.z) }
      : undefined
  return {
    title,
    summary,
    address,
    name: row.name,
    bin,
    bbl: row.bbl,
    borough: row.borough || (bin ? houseBorough(bin) : undefined),
    neighbourhood: row.neighbourhood,
    postalcode: row.postalcode,
    year: row.year,
    floors: row.floors,
    height: row.height,
    lot,
    point,
    ring: row.ring,
    outlineArea: outlineArea(row.ring),
    architecture,
    study,
    source: row.source,
  }
}

// Missing photographic notes must not take down the municipal record.
export async function readStudy(studyFor, bin) {
  if (!studyFor || !validBin(bin)) return
  try {
    const notes = await studyFor(bin)
    if (notes?.bin === bin) return notes
  } catch {
    // The tile worker may already be gone.
  }
}

export const snapshotSource = 'NYC Building Footprints · AddressPoint · PLUTO'

// A wall can lie outside the surveyed footprint, especially at a party
// line. Never substitute the building under the cursor for a mesh BIN.
// Conversely a 2D point requires a single containing footprint, not proximity.
export async function readBuilding(base, hit, studyFor) {
  if (hit.record) {
    // Direct filings can supersede a demolished building on the very same BIN.
    return describeBuilding({ x: hit.x, z: hit.z, ...hit.record })
  }
  const point = !('bin' in hit) && !hit.ring
  if (!point && !hit.ring && !validBin(hit.bin)) return describeBuilding({ x: hit.x, z: hit.z })
  const { lon, lat } = hit
  if (point && ![lon, lat].every(Number.isFinite)) return null
  const footprint = hit.ring
    ? hit
    : point
      ? localRecord(base, lon, lat)
      : buildingRecord(base, hit.bin, hit)
  const [row, walls, uses, notes] = await Promise.all([
    footprint,
    exteriors(base),
    lotUses(base),
    point ? footprint.then((r) => readStudy(studyFor, r?.bin)) : readStudy(studyFor, hit.bin),
  ])
  if (point && !row) return null
  const bin = row?.bin ?? hit.bin
  return describeBuilding(
    {
      ...(point ? project(lon, lat) : { x: hit.x, z: hit.z }),
      bin,
      ...row,
      address: streetName(row?.address),
      lotUse: uses.get(row?.bbl),
      source: row ? snapshotSource : undefined,
    },
    walls.get(bin),
    notes,
  )
}
