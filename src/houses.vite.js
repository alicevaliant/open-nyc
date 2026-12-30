import { houseBin } from './house-path.js'

// Eager like the other studies: tile assembly and picking are synchronous.
// Vite resolves these at build time, also in the inline tile worker.
const models = import.meta.glob('./houses/*/[0-9][0-9][0-9][0-9][0-9][0-9][0-9].js', { eager: true, import: 'draw' })
const surveys = import.meta.glob(['../surveys/[0-9][0-9][0-9][0-9][0-9][0-9][0-9].json', '!../surveys/1061938.json'], {
  eager: true,
  import: 'default',
})

export const survey = bin => surveys[`../surveys/${bin}.json`]
export const houses = Object.entries(models).map(([path, draw]) => [houseBin(path), draw])
