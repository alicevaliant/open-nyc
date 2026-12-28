// Share the actual viewer builder with the offline photo review.
import { readFileSync } from 'node:fs'
import { Batch } from '../src/tiles.js'
import { drawStudy } from '../src/study.js'
const m = new Batch()
drawStudy(m, JSON.parse(readFileSync(0, 'utf8')))
const { position, index, tint, detail } = m.pack()
if (index.length > 18000) throw Error('Review geometry budget (6000 triangles)')
console.log(JSON.stringify([position, index, tint, detail].map((a) => Array.from(a))))
