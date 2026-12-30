// Node counterpart of the Vite globs. Tests and offline tools need no build.
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
export const survey = bin => require(`../surveys/${bin}.json`)
const files = readdirSync(new URL('./', import.meta.url)).filter(name => /^house-\d{7}\.js$/.test(name))
export const houses = await Promise.all(files.sort().map(async name => {
  const { draw } = await import(`./${name}`)
  return [Number(name.slice('house-'.length, -'.js'.length)), draw]
}))
