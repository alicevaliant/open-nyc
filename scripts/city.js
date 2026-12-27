import { createHash } from 'node:crypto'
import { reviewed } from './frontages.js'
import { cellKey } from '../src/detail-cells.js'

// A frontage has exactly one owner even when its awning overhangs a seam.
// A curb segment is <=50 m; its midpoint cell covers it with a 25 m apron.
export function compile({ areas, signs, tasks }) {
  const cells = new Map()
  function at(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid detail location')
    const key = cellKey(x, z)
    if (!cells.has(key)) cells.set(key, { signs: [], hydrants: [], curbs: [] })
    return cells.get(key)
  }
  for (const sign of signs) {
    const [x, z, a, w, name] = sign
    if (!Number.isFinite(a) || !(w > 0 && w <= 16) || typeof name !== 'string')
      throw Error('Invalid frontage')
    if (at(x, z).signs.push(sign) > 256) throw Error(`Too many shops in ${cellKey(x, z)}`)
  }
  const ids = new Set()
  for (const { hydrants, curbs } of areas) {
    for (const point of hydrants) {
      const [x, z, id] = point
      if (ids.has(id)) throw Error(`Duplicate hydrant ${id}`)
      ids.add(id)
      at(x, z).hydrants.push(point)
    }
    for (const line of curbs)
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [u, v] = line[i]
        if (Math.hypot(x - u, z - v) > 50.02) throw Error('Subdivide curbs to 50 m or less')
        at((x + u) / 2, (z + v) / 2).curbs.push([line[i - 1], line[i]])
      }
  }
  const index = {},
    assets = new Map()
  for (const [key, cell] of cells) {
    const body = JSON.stringify(cell)
    if (Buffer.byteLength(body) > 256 * 1024) throw Error(`Oversized detail cell ${key}`)
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 16)
    const file = `detail/${hash}.json`
    index[key] = file
    assets.set(file, body)
  }
  // Keep contributor notes and research URLs in Git, not in runtime data.
  const board = tasks.map((t) => ({
    ...t,
    shops: t.shops.map(({ edit, ...shop }) => ({ ...shop, name: edit?.name ?? shop.name })),
  }))
  const shops = tasks.flatMap(({ street, shops }) =>
    shops
      .filter((s) => s.reviewed && !s.edit?.remove)
      .map((s) => ({ name: s.edit?.name ?? s.name, street, hash: s.preview.slice(2) })),
  )
  return { index, assets, board, shops }
}

export function cityPlugin() {
  const names = ['virtual:city', 'virtual:tasks', 'virtual:shops']
  let data
  function ready() {
    return (data ??= compile(reviewed()))
  }
  return {
    name: 'city-detail',
    resolveId(id) {
      if (names.includes(id)) return '\0' + id
    },
    load(id) {
      if (id === '\0virtual:city') return `export default ${JSON.stringify(ready().index)}`
      if (id === '\0virtual:shops') return `export default ${JSON.stringify(ready().shops)}`
      if (id === '\0virtual:tasks') {
        // Avoid repeating keys across thousands of doors and block faces.
        const rows = ready().board.map((t) => [
          t.id,
          t.area,
          t.street,
          t.block,
          t.done,
          t.shops.map((s) => [s.id, s.bin, s.address, s.name, s.x, s.z, s.reviewed, s.preview]),
        ])
        return `export default ${JSON.stringify(rows)}.map(([id,area,street,block,done,doors])=>({
          id,area,street,block,done,
          shops:doors.map(([id,bin,address,name,x,z,reviewed,preview])=>({id,bin,address,name,x,z,reviewed,preview}))
        }))`
      }
    },
    buildStart() {
      data = null
    },
    generateBundle() {
      for (const [fileName, source] of ready().assets) this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      server.middlewares.use('/detail', (req, res, next) => {
        const body = ready().assets.get('detail' + req.url)
        if (!body) return next()
        res.setHeader('Content-Type', 'application/json')
        res.end(body)
      })
    },
    hotUpdate({ file, server }) {
      if (!/\/(blocks|city)\/.*\.json$/.test(file)) return
      data = null
      for (const id of names) {
        const mod = server.moduleGraph.getModuleById('\0' + id)
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
      server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}
