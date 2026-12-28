import { existsSync, readFileSync, readdirSync, lstatSync } from 'node:fs'
import { join } from 'node:path'

export const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
export function sources(root = '.') {
  return readdirSync(join(root, 'city'))
    .sort()
    .map((area) => {
      const dir = join(root, 'city', area)
      const optional = (file) => (existsSync(join(dir, file)) ? read(join(dir, file)) : [])
      return {
        area,
        shops: read(join(dir, 'frontages.json')),
        hydrants: optional('hydrants.json'),
        curbs: optional('curbs.json'),
        inspections: optional('inspections.json'),
      }
    })
}

// IDs come from the building and actual wall slot, never array order or
// tenant name. A shifted wall or changed source name needs human review.
export function catalog(areas) {
  const tasks = new Map(),
    slots = new Set(),
    signs = []
  for (const { area, shops } of areas)
    for (const { sign, bin, address, street, block } of shops) {
      const [x, z, angle, width, name] = sign
      const id = `${bin}-${Math.round(x * 100)}-${Math.round(z * 100)}`
      if (slots.has(id)) throw Error(`Duplicate frontage ${id}`)
      slots.add(id)
      const shop = {
        id,
        bin,
        address: address || '',
        name,
        x,
        z,
        reviewed: false,
        preview: `./#walk=shop:${x},${z},${angle}`,
      }
      signs.push({ shop, sign })
      if (!bin || !block || !street) continue
      const key = `${block}-${street.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      if (!tasks.has(key)) tasks.set(key, { id: key, area, street, block, shops: [], done: false })
      tasks.get(key).shops.push(shop)
    }
  return { tasks, signs }
}

function fields(row, allowed) {
  if (!row || Array.isArray(row) || typeof row !== 'object') throw Error('expected an object')
  for (const k of Object.keys(row)) if (!allowed.includes(k)) throw Error(`unknown field: ${k}`)
}
function text(s, limit) {
  return typeof s === 'string' && s.trim() && s.length <= limit && !/[\p{Cc}\p{Cf}]/u.test(s)
}
export function review(task, edits) {
  if (!Array.isArray(edits) || !edits.length || edits.length > task.shops.length)
    throw Error('expected one or more supported edits, at most one per shop')
  for (const e of edits) {
    fields(e, ['id', 'expected', 'source', 'date', 'note', 'name', 'style', 'remove'])
    const shop = task.shops.find((s) => s.id === e.id)
    if (!shop || shop.name !== e.expected) throw Error(`wrong face or stale wall/name: ${e.id}`)
    if (shop.reviewed) throw Error(`duplicate edit: ${e.id}`)
    if (
      !text(e.source, 512) ||
      !URL.canParse(e.source) ||
      new URL(e.source).protocol !== 'https:' ||
      new URL(e.source).username ||
      new URL(e.source).password
    )
      throw Error('provide a public HTTPS source')
    if (
      !text(e.date, 10) ||
      !/^\d{4}-\d\d-\d\d$/.test(e.date) ||
      !Number.isFinite(Date.parse(e.date)) ||
      new Date(e.date).toISOString().slice(0, 10) !== e.date
    )
      throw Error('date must be YYYY-MM-DD')
    if (!text(e.note, 400)) throw Error('explain what the source shows in note')
    if ('name' in e && !text(e.name, 38)) throw Error('invalid shop name')
    if ('remove' in e && (e.remove !== true || 'name' in e || 'style' in e))
      throw Error('use remove:true by itself')
    if ('style' in e) {
      fields(e.style, ['base', 'ink', 'frame', 'door', 'awning', 'canopy', 'rail'])
      if (e.style.canopy && e.style.awning && e.style.awning !== 'none')
        throw Error('choose one awning or canopy')
      for (const [k, v] of Object.entries(e.style)) {
        const ok =
          k === 'canopy'
            ? v === 'round'
            : k === 'rail'
              ? v === true
              : k === 'door'
                ? ['left', 'center', 'right'].includes(v)
                : k === 'awning'
                  ? ['none', 'flat', 'striped'].includes(v)
                  : typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
        if (!ok) throw Error(`invalid style.${k}`)
      }
    }
    shop.reviewed = true
    shop.edit = e
  }
  task.done = task.shops.every((s) => s.reviewed)
}

export function reviewed(root = '.') {
  const areas = sources(root),
    { tasks, signs } = catalog(areas)
  const dir = join(root, 'blocks')
  if (existsSync(dir))
    for (const file of readdirSync(dir).sort()) {
      const task = tasks.get(file.slice(0, -5)),
        path = join(dir, file),
        stat = lstatSync(path)
      if (!task || file !== `${task.id}.json` || !stat.isFile() || stat.size > 65536)
        throw Error(`unexpected or oversized block: ${file}`)
      try {
        review(task, read(path))
      } catch (error) {
        throw Error(`${file}: ${error.message}`)
      }
    }
  return {
    areas,
    tasks: [...tasks.values()].sort((a, b) => (a.id < b.id ? -1 : 1)),
    signs: signs
      // Starr and Cypress share one purpose-built, lettered storefront model.
      // Retain the records for review and search, not a second awning layer.
      .filter(({ shop }) => shop.bin !== 3072636 && !shop.edit?.remove)
      .map(({ sign, shop }) => {
        const e = shop.edit
        if (!e) return sign
        const copy = sign.slice()
        if (e.name) copy[4] = e.name
        if (e.style) copy.push(e.style)
        return copy
      }),
  }
}

// Fixed partition independent of open/closed status and other additions.
export function shard(tasks, spec) {
  if (!spec) return tasks
  const [i, n] = spec.split('/').map(Number)
  if (!/^\d+\/\d+$/.test(spec) || i < 1 || i > n || n > 10000)
    throw Error('use a worker fraction like 2/5')
  return tasks.filter(({ id }) => {
    let hash = 0
    for (const c of id) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0
    return hash % n === i - 1
  })
}
