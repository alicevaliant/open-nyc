import { readFileSync, readdirSync } from 'node:fs'
import { early, houseBin, housePath } from '../src/house-path.js'

// One discovery path for the eager Node registry and the browser's tile manifest.
export function models() {
  const entries = new Map(Object.entries(early).map(([bin, [name]]) => [Number(bin), name]))
  const names = readdirSync(new URL('../src/houses/', import.meta.url), { recursive: true })
  for (const name of names.sort()) {
    if (!/^[^/\\]+[/\\]\d{7}\.js$/.test(name)) continue
    const bin = houseBin(`./houses/${name.replaceAll('\\', '/')}`)
    if (entries.has(bin)) throw Error(`Duplicate study ${bin}`)
    entries.set(bin, housePath(bin))
  }
  return entries
}

// Dynamic import per building would make a single dense block wait on dozens
// of requests. Bundle drawings with their own specs by *source* tile, not
// camera position. Buffer copies remain in the worker's independent registry.
const catalog = 'virtual:house-pages'
const page = 'virtual:house-tile-'
export function housePages() {
  const pages = new Map()
  return {
    name: 'house-pages',
    resolveId(id) {
      if (id === catalog || id.startsWith(page)) return '\0' + id
    },
    hotUpdate({ file, server }) {
      if (!/\/(surveys\/\d{7}\.json|src\/houses\/[^/]+\/\d{7}\.js)$/.test(file)) return
      // A move can change both the old and the new tile's import lists.
      for (const name of [catalog, ...Array.from(pages.keys(), (key) => page + key)]) {
        const mod = server.moduleGraph.getModuleById('\0' + name)
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
      server.ws.send({ type: 'full-reload' })
      return []
    },
    load(id) {
      if (id === '\0' + catalog) {
        pages.clear()
        const rows = []
        for (const [bin, model] of models()) {
          const url = new URL(`../surveys/${bin}.json`, import.meta.url)
          const spec = JSON.parse(readFileSync(url))
          if (spec.bin !== bin || spec.tile.length !== 2 || !spec.tile.every(Number.isInteger))
            throw Error(`Mismatched study ${bin}`)
          const key = spec.tile.join(',')
          if (!pages.has(key)) pages.set(key, [])
          pages.get(key).push([bin, model])
        }
        for (const [key, entries] of pages) {
          const bins = entries.map(([bin]) => bin)
          rows.push(`['${key}',[${bins}],()=>import('${page}${key}')]`)
        }
        return `export default [${rows}]`
      }
      if (!id.startsWith('\0' + page)) return
      const entries = pages.get(id.slice(1 + page.length))
      const imports = entries.map(
        ([bin, model]) =>
          `import {draw as d${bin}} from '/src/${model}.js';import s${bin} from '/surveys/${bin}.json' with { type: 'json' };`,
      )
      const rows = entries.map(([bin]) => `[${bin},s${bin},d${bin}]`)
      return `${imports.join('\n')}\nexport default [${rows}]`
    },
  }
}
