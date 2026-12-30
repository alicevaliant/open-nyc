import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Batch } from '../src/batch.js'
import { rowFrame } from '../src/row-frame.js'
import { catalog } from './study-references.js'
import { parts } from './toolkit/parts.js'
import gaps from './toolkit/gaps.json' with { type: 'json' }

// Resolve real exports, not a second table of file paths. This runs only in Node.
export async function modules() {
  const files = readdirSync(new URL('../src/kit/', import.meta.url)).filter(file => file.endsWith('.js'))
  const origins = new Map()
  for (const file of files) {
    const kit = await import(`../src/kit/${file}`)
    for (const name of Object.keys(kit)) {
      if (origins.has(name)) throw Error(`Ambiguous kit export: ${name}`)
      origins.set(name, `src/kit/${file}`)
    }
  }
  return origins
}

function example({ bin, source, survey, test }) {
  return { bin, source, survey, test }
}

function recipe(draw, origins) {
  // Show exactly what ran, without the method wrapper or the module-wide imports.
  const lines = draw.toString().split('\n').slice(1, -1)
  const indent = lines[0].search(/\S/)
  const code = lines.map(line => line.slice(indent)).join('\n')
  const calls = new Set([...code.matchAll(/\b(\w+)\(/g)].map(m => m[1]))
  const files = Map.groupBy([...calls].filter(name => origins.has(name)), name => origins.get(name))
  const imports = [...files].map(([file, names]) =>
    `import { ${names.join(', ')} } from '../../${file.slice(4)}'`).join('\n')
  return { imports, code }
}

function sample(draw) {
  const batch = new Batch()
  draw(rowFrame(batch, [0, 0], [10, 0]))
  const { position, index, tint } = batch.pack()
  return { position: [...position], index: [...index], tint: [...tint] }
}

export async function toolkit(entries, { meshes = false } = {}) {
  const origins = await modules()
  const byBin = new Map(entries.map(entry => [entry.bin, entry]))
  const cards = Object.entries(parts).map(([name, { bin, draw, ...info }]) => {
    const users = entries.filter(e => e.parts.includes(name))
    const examples = [byBin.get(bin), ...users.filter(e => e.bin !== bin).slice(0, 2)].map(example)
    return {
      name, ...info, module: origins.get(name), count: users.length, examples,
      ...recipe(draw, origins), ...(meshes && { mesh: sample(draw) }),
    }
  })
  const questions = gaps.map(({ examples, helper, ...gap }) => ({
    ...gap, helper, count: entries.filter(e => e.helpers.includes(helper)).length,
    examples: examples.map(bin => ({ ...example(byBin.get(bin)), helper })),
  }))
  return { studies: entries.length, parts: cards, gaps: questions }
}

function words(text) {
  return text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z0-9]+/g) ?? []
}

function tokens(text) {
  return words(text).map(s => s.replace(/ies$/, 'y').replace(/(ch|sh|ss|x|z)es$/, '$1').replace(/([^s])s$/, '$1'))
}

// Exact names open a recipe; observations can match several parts and gaps together.
export function search(book, query) {
  const cards = [...book.parts, ...book.gaps]
  const exact = cards.find(c => c.name.toLowerCase() === query.toLowerCase())
  if (exact) return [exact]
  const wanted = tokens(query)
  if (!wanted.length) return []
  return cards.filter(c => {
    const tags = tokens([c.name, c.title, c.family, c.helper, ...c.terms].join(' '))
    return wanted.every(word => tags.includes(word))
  })
}

// A plate for pickets is not a recipe for a whole fire escape. Let the
// modeler decide which detail to look up when the full phrase misses.
export function suggestions(book, query) {
  const retries = []
  for (const word of new Set(words(query))) {
    const hits = search(book, word)
    if (hits.length) retries.push({ word, names: hits.map(c => c.name) })
  }
  return retries.sort((a, b) => a.names.length - b.names.length).slice(0, 5)
}

// Find new prompts as the city grows. Count drawings, not call sites, and keep
// same-name hits separate from reviewed examples and verified kit imports.
export function leads(entries, query) {
  const groups = new Map()
  const words = tokens(query)
  const reviewed = new Set(gaps.map(g => g.helper))
  for (const entry of entries) {
    for (const helper of new Set(entry.helpers)) {
      if (reviewed.has(helper) || Object.hasOwn(parts, helper)) continue
      if (!groups.has(helper)) groups.set(helper, [])
      groups.get(helper).push(entry.source)
    }
  }
  return [...groups].filter(([name, paths]) => paths.length >= 2 && words.every(w => tokens(name).includes(w)))
    .sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b))
    .map(([helper, paths]) => ({ helper, count: paths.length, sources: paths.slice(0, 3) }))
}

function printLeads(found) {
  if (!found.length) return console.log('No unreviewed name matched. Search without --leads for parts and reviewed questions.')
  console.log('Unreviewed local names, not shared parts. Compare the drawings before extracting anything.')
  for (const { helper, count, sources } of found) console.log(`${helper} (${count})  ${sources.join('  ')}`)
}

function printCard(card, book) {
  const { name, title, examples, count } = card
  console.log(`\n${title} · ${name}`)
  if (card.question) {
    console.log(`Open question: ${card.question}`)
    console.log(`Compare: ${card.related.join(', ')}. Local ${card.helper}() in ${count} drawings; names alone are not evidence.`)
  } else {
    console.log(`${card.use}\nLimit: ${card.limit}`)
    console.log(`${card.module} · imported by ${count} ${count === 1 ? 'study' : 'studies'}`)
    console.log(`\n${card.imports}\n\n${card.code}\n`)
    const related = book.gaps.filter(g => g.related.includes(name))
    if (related.length) console.log(`Open questions: ${related.map(g => g.name).join(', ')}`)
  }
  for (const e of examples) console.log(`  ${e.source} · ${e.survey} · ${e.test}`)
}

const usage = `npm run toolkit -- <part or observed detail>   e.g. sashFrame or iron scrolls
                   --gaps                       reviewed design questions
                   --leads [helper]             repeated local names to inspect
                   --book NEW_DIRECTORY         make an offline illustrated copy`

async function main(args) {
  const [flag, ...rest] = args
  if (flag === '--help') return console.log(usage)
  const options = ['--book', '--gaps', '--leads']
  const words = options.includes(flag) ? rest : args
  if (words.some(s => s.startsWith('--')) || (flag === '--book' && rest.length !== 1) ||
      (flag === '--gaps' && rest.length)) throw Error(usage)
  const entries = catalog({ includeHelpers: true })
  if (flag === '--leads') return printLeads(leads(entries, rest.join(' ')))
  const book = await toolkit(entries, { meshes: flag === '--book' })
  if (flag === '--book') {
    const [dir] = rest
    book.leads = leads(entries, '')
    mkdirSync(dir) // Never overwrite files in an existing directory.
    for (const file of ['index.html', 'plot.js', 'book.js', 'paper.css']) {
      copyFileSync(new URL(`toolkit/view/${file}`, import.meta.url), join(dir, file))
    }
    writeFileSync(join(dir, 'data.js'), `window.shelf = ${JSON.stringify(book)}\n`)
    console.log(join(dir, 'index.html'))
    return
  }
  if (!args.length) {
    console.log(`Open NYC · ${book.parts.length} parts · ${book.gaps.length} open questions · ${book.studies} studies\n`)
    for (const c of book.parts) console.log(`${c.family.padEnd(12)} ${c.name.padEnd(14)} ${c.title}`)
    return console.log(`\n${usage}`)
  }
  const query = args.join(' ')
  const cards = flag === '--gaps' ? book.gaps : search(book, query)
  if (!cards.length) {
    const local = leads(entries, query)
    if (local.length) return printLeads(local)
    const retries = suggestions(book, query)
    if (retries.length) {
      console.log('No card matches the whole phrase. Try these details separately:')
      for (const { word, names } of retries) console.log(`  ${word} → ${names.join(', ')}`)
      return
    }
    console.log('No matching card. Try fewer words, or --leads with a local helper name.')
    return
  }
  if (cards.some(c => c.module)) {
    console.log('Examples assume a house module and row frame f in metres: x along wall, y above grade, +z outward.')
  }
  for (const c of cards) printCard(c, book)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2))
