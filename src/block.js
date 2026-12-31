import { wallFinish } from './exteriors.js'
import { project } from './geo.js'
import { cityRows } from './address.js'
import { Batch } from './tiles.js'
import { loadRoof } from './roofs.js'

export function outline(row) {
  return (
    row?.the_geom?.coordinates.map((poly) =>
      poly.map((ring) => ring.map(([lon, lat]) => project(lon, lat))),
    ) || []
  )
}
function inside(ring, x, z) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i],
      b = ring[j]
    if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) hit = !hit
  }
  return hit
}
export function contains(polys, x, z) {
  return polys?.some(([outer, ...holes]) => inside(outer, x, z) && !holes.some((h) => inside(h, x, z)))
}

// Keep the aerial survey's wall and roof triangles intact. Reconstruct facade
// coordinates from each wall plane rather than painting floors on sloped roofs.
export function surveyBatch(entries, selection, ground) {
  const m = new Batch()
  for (const [bin, { model, row }] of entries) {
    const first = m.indices.length
    const exterior = selection.walls?.get(bin)
    const finish = exterior && wallFinish(exterior)
    const a = model.positions,
      modern = Number(row.construction_year) > 1960 && model.height > 32
    const base = ground?.(a[0], a[2]) || 0
    const tint = finish?.color ?? (modern ? 0x879dac : 0xcdb79e)
    const kind = finish?.kind ?? (modern ? 2 : 1)
    const active = bin === selection.bin ? 10 : 0
    for (let i = 0; i < a.length; i += 9) {
      const dx = a[i + 3] - a[i],
        dy = a[i + 4] - a[i + 1],
        dz = a[i + 5] - a[i + 2]
      const ex = a[i + 6] - a[i],
        ey = a[i + 7] - a[i + 1],
        ez = a[i + 8] - a[i + 2]
      const nx = dy * ez - dz * ey,
        ny = dz * ex - dx * ez,
        nz = dx * ey - dy * ex
      const norm = Math.hypot(nx, ny, nz)
      if (!norm) continue
      const roof = Math.abs(ny) / norm > 0.4
      const light = 0.73 + 0.32 * Math.max(0, (-nx * 0.86 + nz * 0.51) / norm)
      for (let j = i; j < i + 9; j += 3) {
        const u = (a[j] * nz - a[j + 2] * nx) / norm
        m.indices.push(
          m.vertex(
            a[j],
            a[j + 1] + base,
            a[j + 2],
            roof ? 0xc8c1b8 : tint,
            roof ? 1 : light + 2 * (finish?.finish || 0),
            active + (roof ? 5 : kind),
            u,
          ),
        )
      }
    }
    if (m.indices.length > first) m.buildings.push(a[0], a[2], first, m.indices.length, bin)
  }
  return m.pack()
}

// The city scene is a 2014 survey. Don't substitute it for later construction,
// or when the height and current footprint disagree with the old geometry.
export function compatible(row, model) {
  if (!row || !model || Number(row.construction_year) > 2014) return false
  const h = Number(row.height_roof) * 0.3048
  if (!(h > 0) || Math.abs(h - model.height) > Math.max(5, 0.23 * h)) return false
  const polys = outline(row)
  const a = model.positions
  let low = Infinity,
    high = -Infinity,
    west = Infinity,
    east = -Infinity
  for (let i = 0; i < a.length; i += 3) {
    west = Math.min(west, a[i])
    east = Math.max(east, a[i])
    low = Math.min(low, a[i + 2])
    high = Math.max(high, a[i + 2])
  }
  return polys.some(([ring]) => {
    const x = ring.map((p) => p.x),
      z = ring.map((p) => p.z)
    return (
      Math.max(
        Math.abs(Math.min(...x) - west),
        Math.abs(Math.max(...x) - east),
        Math.abs(Math.min(...z) - low),
        Math.abs(Math.max(...z) - high),
      ) < 6
    )
  })
}

export async function survey(place, signal) {
  if (!place.record || place.year > 2014) return null
  const { lon, lat, bin } = place
  const where = `within_box(the_geom,${lat + 0.0019},${lon - 0.0025},${lat - 0.0019},${lon + 0.0025})`
  const [model, rows] = await Promise.all([
    loadRoof(lon, lat, bin, signal),
    cityRows(
      '5zhs-2jue',
      'the_geom,bin,height_roof,construction_year',
      { $where: where, $limit: 800 },
      signal,
    ).catch(() => []),
  ])
  if (!model) return null
  const entries = new Map()
  if (compatible(place.record, model))
    entries.set(bin, { model, row: place.record, polys: outline(place.record) })
  for (const row of rows) {
    const id = Number(row.bin),
      other = model.neighbors?.get(id)
    if (other && compatible(row, other)) entries.set(id, { model: other, row, polys: outline(row) })
  }
  return entries.size ? entries : null
}

// Building index ranges are independent even if the source tile puts several
// disjoint buildings in one feature. Undo changes before a subsequent selection.
export function applySelection(geometry, place, entries, illustrated = true, marker = place) {
  const data = geometry.userData
  if (data.original) {
    geometry.index.array.set(data.original)
    geometry.index.needsUpdate = true
    if (!data.studies) delete data.original
  }
  const { buildings } = data
  const idx = geometry.index.array
  if (data.studies) {
    data.original ??= idx.slice()
    // The shell can skip whole model spans instead of uploading degenerate
    // triangles. Keep the CPU masks for picking, collision and shadows.
    data.maskedModels = new Set()
    for (const { slot, count } of data.studies) {
      const first = buildings[slot + 2],
        split = first + count
      if (illustrated) idx.fill(0, first, split)
      else {
        data.maskedModels.add(slot)
        idx.fill(0, split, buildings[slot + 3])
      }
    }
    geometry.index.needsUpdate = true
  }
  if (entries && place && buildings) {
    const nearby = [...entries.values()]
    for (let i = 0; i < buildings.length; i += 5) {
      const x = buildings[i],
        z = buildings[i + 1],
        id = buildings[i + 4]
      if (Math.abs(x - place.x) > 380 || Math.abs(z - place.z) > 380) continue
      if (entries.has(id) || (!id && nearby.some((v) => contains(v.polys, x, z)))) {
        // Keep the BufferAttribute alive when hiding a replaced base mesh.
        data.original ??= idx.slice()
        data.maskedModels?.add(i)
        idx.fill(0, buildings[i + 2], buildings[i + 3])
        geometry.index.needsUpdate = true
      }
    }
  }
  markBuilding(geometry, marker)
}

// Inspection can change without rebuilding the address survey or touching
// its index masks. Restore exact packed material codes, including fractions.
export function markBuilding(geometry, place) {
  const data = geometry.userData
  const { buildings } = data
  const { detail } = geometry.attributes
  if (data.marked) {
    for (const [id, code] of data.marked) detail.array[id] = code
    detail.needsUpdate = true
    delete data.marked
  }
  if (!place || !buildings?.length) return
  const source = geometry.index.array
  for (let i = 0; i < buildings.length; i += 5) {
    const x = buildings[i],
      z = buildings[i + 1],
      id = buildings[i + 4]
    // A mesh-local marker (unmatched part or replacement filing) cannot
    // light any other building, even one with the same number.
    if (place.part) {
      if (place.part.geometry !== geometry.id || place.part.slot !== i) continue
    } else if (id ? id !== place.bin : !contains(place.polys, x, z)) continue
    for (let k = buildings[i + 2]; k < buildings[i + 3]; k += 3) {
      // Suppressed triangles have three zero indices. Vertex zero can
      // still be a real corner of another face.
      if (source[k] === source[k + 1]) continue
      data.marked ??= new Map()
      for (let j = k; j < k + 3; j++) {
        const offset = source[j] * 3 + 2
        const code = detail.array[offset]
        // Negative kinds are ground finishes; +10 would change their meaning.
        if (code >= 0 && code < 9.5) data.marked.set(offset, code)
      }
    }
  }
  if (data.marked) {
    for (const [id, code] of data.marked) detail.array[id] = code + 10
    detail.needsUpdate = true
  }
}
