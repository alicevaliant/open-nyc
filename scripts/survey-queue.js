import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import binTiles from '../src/bin-tiles.json' with { type: 'json' }
import { bundled } from '../src/data.js'
import { cellKey } from '../src/detail-cells.js'
import { ORIGIN, TILE } from '../src/geo.js'
import { validBin } from '../src/roofs.js'
import { read, reviewed } from './frontages.js'

const root = new URL('../', import.meta.url)
const byRank = (a, b) => a.rank - b.rank || (a.job.id < b.job.id ? -1 : Number(a.job.id > b.job.id))
const rank = (bin) => Math.imul(bin, 0x9e3779b1) >>> 0
const hasAddress = (address) => typeof address === 'string' && !!address.trim()

function add(cells, job, single = false) {
  const option = { job, rank: rank(job.bin) }
  let bucket = cells.get(job.cell)
  if (!bucket) {
    const [i, j] = job.cell.split(',').map(Number)
    bucket = { i, j, options: [] }
    cells.set(job.cell, bucket)
  }
  if (!single || !bucket.options.length) bucket.options.push(option)
  else if (byRank(option, bucket.options[0]) < 0) bucket.options[0] = option
}

function frontages() {
  const { tasks, signs } = reviewed(fileURLToPath(root)),
    cells = new Map()
  // Do not queue slots hidden by a dedicated storefront model.
  const visible = new Set(signs.map(([x, z]) => `${x},${z}`))
  for (const { id: face, shops } of tasks)
    for (const { reviewed: done, bin, x, z, id, address, name: expected } of shops) {
      if (done || !validBin(bin) || !hasAddress(address) || !expected || !visible.has(`${x},${z}`))
        continue
      add(cells, { bin, kind: 'frontage', cell: cellKey(x, z), address, face, id, expected })
    }
  return cells
}

function studiedBins() {
  const bins = new Set()
  for (const dir of ['surveys/', 'src/studies/']) {
    const base = new URL(dir, root)
    for (const name of readdirSync(base)) {
      if (!name.endsWith('.json')) continue
      const data = read(new URL(name, base))
      for (const { bin } of Array.isArray(data) ? data : (data.buildings ?? [data])) {
        if (validBin(Number(bin))) bins.add(Number(bin))
      }
    }
  }
  return bins
}

function buildings() {
  const cells = new Map(),
    seen = studiedBins()
  function collect(source, shard) {
    const rows = JSON.parse(gunzipSync(readFileSync(new URL(`public/records/${source}.gz`, root))))
    // Same first-vertex ownership as the cell census. Shards repeat seam rows;
    // keep only the copy in the owning tile. A tile hit does not match an OFM part.
    for (const [bin, , , , , address, , u, v] of rows) {
      if (
        seen.has(bin) ||
        !validBin(bin) ||
        !hasAddress(address) ||
        !Number.isInteger(u) ||
        !Number.isInteger(v)
      )
        continue
      const tx = ORIGIN[0] + Math.floor(u / 4096),
        ty = ORIGIN[1] + Math.floor(v / 4096)
      if (!bundled(14, tx, ty) || (shard && shard !== `${tx},${ty}`)) continue
      seen.add(bin)
      const cell = cellKey((u * TILE) / 4096, (v * TILE) / 4096)
      add(cells, { bin, kind: 'building', cell, address, tile: [tx, ty] }, true)
    }
  }
  collect('nyc')
  collect('districts')
  for (const key of binTiles) {
    const [x, y] = key.split(',').map(Number)
    if (bundled(14, x, y)) collect(`bins/${x}-${y}`, key)
  }
  return cells
}

function spread(cells, count) {
  const buckets = [...cells.values()].sort((a, b) => a.i - b.i || a.j - b.j),
    jobs = [],
    bins = new Set(),
    faces = new Set()
  const i = buckets.reduce((sum, b) => sum + b.i, 0) / buckets.length,
    j = buckets.reduce((sum, b) => sum + b.j, 0) / buckets.length
  for (const b of buckets) {
    b.options.sort(byRank)
    b.score = -((b.i - i) ** 2 + (b.j - j) ** 2)
    b.next = 0
  }
  // Start near the occupied cells' centre, then take the cell farthest from
  // its nearest selected cell. Each discarded candidate stays discarded.
  while (jobs.length < count) {
    let best
    for (const b of buckets) {
      if (best && b.score <= best.score) continue
      while (b.next < b.options.length) {
        const { bin, face } = b.options[b.next].job
        if (!bins.has(bin) && !faces.has(face)) break
        b.next++
      }
      if (b.next < b.options.length) best = b
    }
    if (!best) break
    const { job } = best.options[best.next]
    jobs.push(job)
    bins.add(job.bin)
    if (job.face) faces.add(job.face)
    best.next = best.options.length
    for (const b of buckets) {
      const distance = (best.i - b.i) ** 2 + (best.j - b.j) ** 2
      b.score = jobs.length === 1 ? distance : Math.min(b.score, distance)
    }
  }
  return jobs
}

// Offline leads only. Researchers still have to verify dated evidence,
// address/BIN, and the exact map wall or footprint before proposing a fit.
export function surveyQueue(kind, count) {
  if (kind !== 'building' && kind !== 'frontage') throw Error('Survey kind must be building or frontage')
  if (!Number.isInteger(count) || count < 1 || count > 500)
    throw Error('Survey count must be an integer from 1 to 500')
  const jobs = spread(kind === 'building' ? buildings() : frontages(), count)
  if (jobs.length !== count)
    throw Error(
      `Requested ${count} ${kind} jobs; could only select ${jobs.length} with distinct cells${kind === 'frontage' ? ', BINs and faces' : ''}`,
    )
  return jobs
}
