// Node counterpart of the Vite globs. Tests and offline tools need no build.
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { houseBin } from './house-path.js'

const require = createRequire(import.meta.url)
export const survey = bin => require(`../surveys/${bin}.json`)
const files = readdirSync(new URL('./houses/', import.meta.url), { recursive: true })
  .filter(name => /^[^/\\]+[/\\]\d{7}\.js$/.test(name))
export const houses = await Promise.all(files.sort().map(async name => {
  const path = `./houses/${name.replaceAll('\\', '/')}`
  const bin = houseBin(path)
  const { draw } = await import(path)
  return [bin, draw]
}))
