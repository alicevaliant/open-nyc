import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { housePath } from '../src/house-path.js'
import { unlisted } from '../src/geo.js'

// The earliest individual studies predate the borough directories. Some share a test.
const early = {
  1011370: ['abingdon'], 3002219: ['joralemon', 'individual'], 3002222: ['carriage'],
  5079725: ['woodrow'], 4538072: ['latimer'], 2018218: ['keeper'], 1008785: ['tredwell'],
  3347228: ['lefferts'], 5087656: ['conference'], 5157462: ['lighthouse'],
  2066596: ['edenwald', 'branch-libraries'], 4463561: ['lic-library', 'branch-libraries'],
}
const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')

// Index observations, not caveats, inferred elevations or filenames. These
// terms are search hints, never an assertion about a building's identity.
const families = {
  church: /\b(church(?! (street|st\b))|chapel|cathedral|nave|steeple|transept)\b/,
  school: /\b(school|academy|classrooms?)\b/,
  library: /\b(librar(y|ies)|reading room)\b/,
  armory: /\b(armou?ry|drill hall)\b/,
  synagogue: /\b(synagogue|jewish cent(er|re))\b/,
  rowhouse: /\b(row ?house|town ?house|brownstone|stoop)s?\b/,
  apartment: /\b(apartments?|tenements?|residential)\b/,
  tower: /\b(tower|skyscraper|high rise)s?\b/,
}
const details = {
  arch: /\b(arch(es|ed|way)?|round head(ed|s)?|arcade)s?\b/,
  steps: /\b(steps|stoops?|stairs?|staircase|stairway)\b/,
  glazing: /\b(glass|glazing|glazed)\b/,
  curtain: /\bcurtain ?walls?\b/,
  door: /\b(door(way)?|entrance|entry|portal)s?\b/,
  gable: /\bgable[ds]?\b/,
  grid: /\b(grid(ded)?|lattice)\b/,
  court: /\bcourt(yard)?s?\b/,
  curved: /\b(curve[ds]?|rounded)\b/,
  roof: /\b(roof|roofs|rooftop|roofline)\b/,
  sash: /\b(sash(es)?|divided lights?|muntins?)\b/,
  bay: /\b(bays?|oriels?)\b/,
  brick: /\bbrick(work)?\b/,
}
const patterns = Object.entries({ ...families, ...details })
const features = new Set([
  'lancet', 'dormer', 'mansard', 'cornice', 'dentil', 'parapet', 'turret', 'spire', 'dome',
  'setback', 'porch', 'canopy', 'portico', 'pilaster', 'column', 'balcony', 'mullion', 'spandrel',
  'lintel', 'transom', 'ribbon', 'shaft', 'iron', 'copper', 'bronze', 'limestone', 'sandstone',
  'terracotta', 'granite', 'stone', 'masonry',
])

function tags(text) {
  const s = text.toLowerCase().replace(/[-_]/g, ' ').replaceAll('terra cotta', 'terracotta')
  const hits = patterns.filter(([, re]) => re.test(s)).map(([k]) => k)
  for (const word of s.match(/[a-z]+/g) ?? []) {
    const stem = word.replace(/ies$/, 'y').replace(/s$/, '')
    if (features.has(stem)) hits.push(stem)
  }
  return new Set(hits)
}

// Only ratios matter. Both rings use the same map grid; no assumption that
// the first edge is a frontage or that the input repeats the closing point.
function area(ring) {
  if (!ring?.length) return 0
  let sum = 0, [a, b] = ring.at(-1)
  for (const [x, y] of ring) {
    sum += a * y - x * b
    a = x
    b = y
  }
  return Math.abs(sum) / 2
}

export function catalog({ includeHelpers = false } = {}) {
  const labels = new Map(unlisted.map(({ walk, name }) => [walk, name]))
  const entries = []
  for (const file of readdirSync(new URL('surveys/', root))) {
    if (!/^\d{7}\.json$/.test(file) || file === '1061938.json') continue // separate library pilot
    const survey = `surveys/${file}`
    const { bin, address, ring, sources, photo, sidePhoto } = JSON.parse(read(survey))
    const [model, suite = model] = early[bin] ?? [housePath(bin)]
    const source = `src/${model}.js`
    const code = read(source)
    const parts = []
    for (const [, imports] of code.matchAll(/^import\s*\{([^}]+)\}\s*from\s*['"](?:\.\/|\.\.\/\.\.\/)kit\//gm)) {
      for (const part of imports.split(',')) if (part.trim()) parts.push(part.trim().split(/\s/)[0])
    }
    const name = labels.get(`bin-${bin}`) ?? labels.get(model) ?? address
    const observations = (sources ?? [photo, sidePhoto]).map(p => p?.observed).join(' ')
    const terms = tags(`${name} ${observations}`)
    // A glass tower can otherwise match a glazed church tower more closely
    // than a study whose author called the wall a screen in the photo notes.
    if (/\bfunction curtain\(/.test(code) || parts.includes('curtainGrid')) terms.add('curtain')
    const entry = { bin, name, survey, source, test: `test/${suite}.test.js`, parts, terms, size: area(ring) }
    // A discovery hint, not proof that two implementations do the same thing.
    if (includeHelpers) entry.helpers = [...code.matchAll(/^function (\w+)\s*\(/gm)].map(m => m[1])
    entries.push(entry)
  }
  return entries
}

export function references(entries, { bin, observed = '', ring, part }) {
  const query = tags(observed)
  const size = area(ring)
  const hits = []
  const target = Number(bin)
  for (const entry of entries) {
    if (entry.bin === target || (part && !entry.parts.includes(part))) continue
    const matched = [...query].filter(term => entry.terms.has(term))
    if (!matched.length && !part) continue
    // Prefer type, then details. Similar scale breaks ties but cannot make a match.
    const { size: candidateSize } = entry
    const scale = size && candidateSize ? Math.min(size, candidateSize) / Math.max(size, candidateSize) : 0
    const score = matched.reduce((n, t) => n + (Object.hasOwn(families, t) ? 3 : 1), scale * 0.9)
    hits.push({ score, entry, matched })
  }
  hits.sort((a, b) => b.score - a.score || a.entry.bin - b.entry.bin)
  return hits.slice(0, 3).map(({ entry, matched }) => {
    const { bin, name, source, survey, test, parts } = entry
    return { bin, name, source, survey, test, parts, matched }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const batch = args.length === 1 && args[0] === '--batch'
  const part = args[0] === '--part' ? args.splice(0, 2)[1] : undefined
  if (!batch && ((!part && !args.length) || args.some(arg => arg.startsWith('--')))) {
    throw Error('Supply observed details, --part FUNCTION or --batch')
  }
  const entries = catalog()
  const results = batch
    ? JSON.parse(readFileSync(0, 'utf8')).map(job => ({ bin: job.bin, examples: references(entries, job) }))
    : references(entries, { observed: args.join(' '), part })
  console.log(JSON.stringify(results, null, 2))
}
