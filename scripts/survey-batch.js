// Offline coordination only. Nothing here promotes a model or writes to the viewer.
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { pathToFileURL } from 'node:url'
import { surveyQueue } from './survey-queue.js'
import { validBin } from '../src/roofs.js'

function requireThat(ok, reason) {
  if (!ok) throw Error(reason)
}
const text = (v) => typeof v === 'string' && v.trim().length > 0
const revision = (v) => text(v) && /^[a-f0-9]{40}$/.test(v)
const point = (v) => typeof v === 'string' && /^(0|-?[1-9]\d*),(0|-?[1-9]\d*)$/.test(v)

// A corridor can revisit the same atlas cell. Only the write targets are exclusive.
export function manifest(base, jobs) {
  requireThat(revision(base), 'Expected full base commit')
  requireThat(Array.isArray(jobs) && jobs.length && jobs.length <= 500, 'Expected 1–500 jobs')
  const bins = new Set(),
    faces = new Set()
  for (const job of jobs) {
    requireThat(job && validBin(job.bin) && point(job.cell), 'Invalid BIN or cell')
    requireThat(!bins.has(job.bin), `Duplicate BIN ${job.bin}`)
    bins.add(job.bin)
    if (job.kind === 'frontage') {
      requireThat(
        text(job.face) &&
          text(job.id) &&
          /^\d+--?\d+--?\d+$/.test(job.id) &&
          job.id.startsWith(`${job.bin}-`) &&
          text(job.expected),
        'Missing frontage identity',
      )
      requireThat(!faces.has(job.face), `Shared face ${job.face}`)
      faces.add(job.face)
    } else
      requireThat(
        job.kind === 'building' &&
          job.tile?.length === 2 &&
          Array.isArray(job.tile) &&
          job.tile.every(Number.isSafeInteger),
        'Expected building tile',
      )
  }
  return { base, jobs }
}
function receipt(r) {
  const { candidate, review } = r
  requireThat(
    revision(candidate) && candidate !== r.base && review?.candidate === candidate,
    'Missing or stale candidate review',
  )
  requireThat(
    text(review.reviewer) &&
      ![r.reader, r.author].some((name) => name.trim() === review.reviewer.trim()),
    'Need an independent reviewer',
  )
  requireThat(
    ['identity', 'overlay', 'geometry', 'street', 'fallback'].every((k) => text(review[k])),
    'Incomplete visual review',
  )
  requireThat(
    r.check.passed === true && r.check.candidate === candidate && text(r.check.command),
    'Missing or stale test receipt',
  )
  requireThat(
    text(r.delta) &&
      text(r.date) &&
      /^\d{4}(-\d{2}(-\d{2})?)?$/.test(r.date) &&
      Number.isFinite(Date.parse(r.date)) &&
      new Date(r.date).toISOString().startsWith(r.date),
    'Missing change or invalid evidence date',
  )
  requireThat(URL.canParse(r.source), 'Missing evidence URL')
  const u = new URL(r.source)
  requireThat(
    u.protocol === 'https:' && !u.username && !u.password,
    'Expected HTTPS evidence without credentials',
  )
}
export function checkBatch(batch, results) {
  const { base, jobs } = manifest(batch.base, batch.jobs)
  requireThat(Array.isArray(results) && results.length === jobs.length, 'Expected one report per job')
  const todo = new Map(jobs.map((job) => [job.bin, job]))
  const counts = { keep: 0, research: 0, candidate: 0 }
  for (const row of results) {
    const job = todo.get(row?.job?.bin)
    requireThat(
      job && row.base === base && isDeepStrictEqual(job, row.job),
      'Duplicate, changed or unassigned target or stale base',
    )
    todo.delete(job.bin)
    const { decision, reader, author, observed, inferred, unknown, check, next } = row
    requireThat(text(decision) && Object.hasOwn(counts, decision), 'Unknown decision')
    requireThat(
      [reader, author, observed, inferred, unknown, check?.result, next].every(text) &&
        reader.trim() !== author.trim(),
      `Incomplete reading or check for ${job.bin}`,
    )
    if (decision === 'candidate') receipt(row)
    else requireThat(!row.candidate && !row.review, 'Do not attach a candidate to a hold')
    counts[decision]++
  }
  return counts
}
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, a, b, c, ...extra] = process.argv.slice(2)
  if (mode === 'queue' && c && !extra.length)
    console.log(JSON.stringify(manifest(c, surveyQueue(a, Number(b))), null, 2))
  else if (mode === 'check' && b && !c) console.log(JSON.stringify(checkBatch(read(a), read(b))))
  else throw Error('Use queue building|frontage COUNT BASE_SHA or check MANIFEST.json REPORTS.json')
}
