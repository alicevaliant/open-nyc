// Tests and offline tools build arbitrary tiles synchronously, without Vite.
import { createRequire } from 'node:module'
import { models } from '../scripts/house-pages.js'

const require = createRequire(import.meta.url)
export const houses = await Promise.all(
  Array.from(models(), async ([bin, path]) => {
    const { draw } = await import(`./${path}.js`)
    return [bin, require(`../surveys/${bin}.json`), draw]
  }),
)
export function pageFor() {}
