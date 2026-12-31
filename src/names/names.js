import { plain } from './words.js'

// Local listings, street crossings and subway entrances. The viewer owns its curated destinations.
const loose = new Set(['ave', 'st', 'rd', 'pl', 'blvd', 'dr', 'ln', 'ct', 'ter', 'sq', 'pkwy', 'hwy', 'plz', 'e', 'w', 'n', 's', 'corner', 'of'])
const number = /^\d+[a-z]?(?:-\d+)?$/
const sums = (list) => {
  let n = 0
  return Float64Array.from(list, (d) => (n += d))
}
// "Upper East Side-Lenox Hill-Roosevelt Island" is a planner's name. People say the first part.
const shortArea = (name) => (name.startsWith('Bedford-S') ? 'Bed-Stuy' : name.replace(/\s*\(.*?\)/g, '').split(/-| \/ /)[0].trim())

const plural = (w) => (w.endsWith('s') ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /(x|ch|sh)$/.test(w) ? w + 'es' : w + 's')
const said = (kind) => {
  const words = kind === 'station' ? ['subway', 'station', 'subway station', 'train'] : [plain(kind)]
  return words.flatMap((w) => [w, plural(w)])
}

export function load(data, areas) {
  const labels = ['', ...areas.map((a) => shortArea(a.name))]
  const names = data.names.split('\n'),
    numbers = data.numbers.split('\n').map((s) => s.toLowerCase())
  return {
    names,
    numbers,
    shown: data.numbers.split('\n'),
    keys: names.map((n) => ' ' + plain(n)),
    kind: data.kind,
    kinds: data.kinds,
    kindSaid: data.kinds.map(said),
    kindKeys: data.kinds.map((k) => ' ' + said(k).join(' ')),
    street: data.street,
    streets: data.streets,
    streetKeys: data.streets.map((s) => ' ' + plain(s)),
    area: data.area,
    areas: labels,
    areaKeys: ['', ...areas.map((a) => ' ' + plain(a.name + ' ' + a.borough))],
    x: sums(data.x).map((v) => v / 10),
    z: sums(data.z).map((v) => v / 10),
    facing: data.facing,
    corners: { a: data.crossings.a, b: data.crossings.b, area: data.crossings.area, x: sums(data.crossings.x), z: sums(data.crossings.z) },
    stations: data.stations.map(([name, routes, area, x, z, id]) => ({
      row: { name, routes, area, x, z, id, type: 'station', where: labels[area] },
      key: ' ' + plain(name),
      more: ' ' + plain(routes) + ' subway station train',
    })),
  }
}

// From the very name down to all the words in any order. 9 is no.
function fit(key, phrase, has) {
  if (key === phrase) return 0
  const at = key.indexOf(phrase),
    ends = at >= 0 && (key.length === at + phrase.length || key[at + phrase.length] === ' ')
  if (at === 0) return ends ? 0.8 : 1
  if (!has.every((h) => h(key))) return 9
  return ends ? 1.5 : at > 0 ? 2 : 2.6
}
// Two streets away counts for more than two boroughs, and less than a better match.
const walk = (d) => 0.35 * Math.log2(1 + d / 500)
// One slip in a longer word: a letter more, less, wrong or swapped.
function slip(word, term) {
  if (term.length < 5 || word[0] !== term[0]) return false
  let i = 0
  while (i < term.length && word[i] === term[i]) i++
  if (i === term.length) return true
  const rest = (a, b) => term.slice(i + b) === word.slice(i + a, i + a + term.length - i - b)
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (word[i] === term[i + 1] && word[i + 1] === term[i] && term.slice(i + 2) === word.slice(i + 2, term.length))
}

export function seek(db, text, eye, limit = 40) {
  const joined = /\s(?:&|and|at|@)\s|[/&@]/i.test(text.trim())
  const query = /^\s*\d/.test(text) ? text.replace(/(?:,?\s+(?:apt|apartment|unit|suite|ste|floor|fl)\.?\s*#?\d+\w*|\s#\S+)$/i, ' ') : text
  const terms = plain(query.replace(/\s(?:at|@)\s|[/@]/gi, ' and ')).split(' ').filter(Boolean)
  if (!terms.length || terms.length > 16) return []
  const words = terms.map((w) => ' ' + w),
    phrase = words.join('')
  const far = (o) => Math.hypot(o.x - eye.x, o.z - eye.z)
  // A street number means that street, never the start of another one.
  // Nor is a letter in the middle of a sentence: Avenue B is not Bedford.
  const whole = terms.map((w, i) => (number.test(w) || (w.length === 1 && i < terms.length - 1) ? new RegExp(` ${w}(?: |$)`) : null))
  const has = words.map((w, i) => (whole[i] ? (k) => whole[i].test(k) : (k) => k.includes(w)))
  const table = (keys) => has.map((h) => keys.map(h))
  const inStreet = table(db.streetKeys),
    inArea = table(db.areaKeys),
    inKind = table(db.kindKeys)
  const found = []
  const add = (rank, o) => {
    const d = far(o)
    found.push({ ...o, rank: rank + walk(d), far: d })
  }
  // "bar" is a kind of place before it is the start of somebody's name.
  const thing = terms.join(' '),
    asKind = db.kindSaid.map((list) => list.includes(thing))

  const subway = said('station').includes(thing)
  for (const { key, more, row } of db.stations) {
    let rank = fit(key, phrase, has)
    if (subway) rank = Math.min(rank, 0.5)
    if (rank === 9) {
      const some = has.map((h, i) => (h(key) ? 2 : h(more) || inArea[i][row.area] ? 1 : 0))
      if (some.includes(0) || !some.includes(2)) continue
      // “Halsey L”, “14th St F”.
      const line = (w) => row.routes.toLowerCase().split(' ').includes(w)
      rank = some.some((v, i) => v === 2 && terms[i].length > 1) && some.every((v, i) => v === 2 || line(terms[i])) ? 1 : 3.4
    }
    add((rank === 1 ? 1.3 : rank) - 0.2, row)
  }

  // ---- the house, if somebody on this list has that number
  const [first, ...others] = terms
  const house = number.test(first) && others.some((w) => !loose.has(w)) ? first : null
  const homes = new Map()
  const at = (i) => ({ x: db.x[i], z: db.z[i] })
  const listing = (i) => ({
    type: 'shop', i, name: db.names[i], number: db.shown[i], street: db.streets[db.street[i]],
    where: db.areas[db.area[i]], kind: db.kinds[db.kind[i]], facing: db.facing[i] ? (db.facing[i] - 4000) / 1000 : null, ...at(i),
  })
  const more = words.length > 1
  for (let i = 0; i < db.keys.length; i++) {
    const key = db.keys[i],
      s = db.street[i],
      a = db.area[i],
      k = db.kind[i]
    let rank = fit(key, phrase, has)
    if (asKind[k] && rank > 0.5) rank = 0.5
    if (rank === 9) {
      if (house && db.numbers[i] === house && s) {
        let ok = true
        for (let w = 1; w < words.length && ok; w++) ok = inStreet[w][s] || inArea[w][a]
        if (ok) {
          const id = s + ',' + a
          if (!homes.has(id)) homes.set(id, i)
          rank = 1.9
        }
      }
      if (rank === 9) {
        let named = 0,
          ok = true
        for (let w = 0; w < words.length && ok; w++)
          if (has[w](key)) named++
          else ok = inStreet[w][s] || inArea[w][a] || inKind[w][k]
        if (!ok) continue
        if (named) rank = 3.4
        // "laundry", "books", "bar bushwick": what it is rather than what it is called.
        else if (inKind.some((row) => row[k])) rank = more ? 3.6 : 3
        else continue
      }
    }
    add(rank, listing(i))
  }
  for (const i of homes.values())
    add(db.streetKeys[db.street[i]] === words.slice(1).join('') ? -0.6 : -0.2, { type: 'address', name: `${db.shown[i]} ${db.streets[db.street[i]]}`, number: db.shown[i], street: db.streets[db.street[i]], where: db.areas[db.area[i]], ...at(i) })

  // ---- corners, and streets by themselves
  // A single letter is only a street with the word Avenue next to it.
  const exact = terms.filter((w, i) => !loose.has(w) && (w.length > 1 || number.test(w) || terms[i - 1] === 'ave'))
  const c = db.corners
  if (!house || joined || others.some((w) => number.test(w))) {
    if (exact.length > 1 && terms.every((w) => loose.has(w) || exact.includes(w))) {
      const seen = []
      for (let i = 0; i < c.a.length; i++) {
        const a = c.a[i],
          b = c.b[i]
        let left = 0,
          right = 0,
          ok = true
        for (let w = 0; w < words.length && ok; w++) {
          const l = inStreet[w][a],
            r = inStreet[w][b]
          if (!l && !r) ok = inArea[w][c.area[i]]
          else if (exact.includes(terms[w])) {
            if (l && !r) left++
            if (r && !l) right++
          }
        }
        if (!ok || !left || !right) continue
        const o = { x: c.x[i], z: c.z[i] }
        if (seen.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < 45)) continue
        seen.push(o)
        add(joined ? 0.3 : 1.7, { type: 'corner', name: `${db.streets[a]} & ${db.streets[b]}`, where: db.areas[c.area[i]], a: db.streets[a], b: db.streets[b], ...o })
      }
    }
    const whole1 = new Map()
    if (!joined && exact.length)
      db.streetKeys.forEach((key, s) => {
        if (s && words.every((_, w) => inStreet[w][s])) whole1.set(s, null)
      })
    if (whole1.size) {
      for (let i = 0; i < c.a.length; i++)
        for (const s of [c.a[i], c.b[i]]) {
          if (!whole1.has(s)) continue
          const o = { x: c.x[i], z: c.z[i] },
            d = far(o)
          if (!whole1.get(s) || d < whole1.get(s).d) whole1.set(s, { d, i, ...o })
        }
      for (const [s, o] of whole1)
        if (o) add(fit(db.streetKeys[s], phrase, has) + 0.02, { type: 'street', name: db.streets[s], where: db.areas[c.area[o.i]], x: o.x, z: o.z })
    }
  }

  // ---- nothing? Forgive one slip.
  if (!found.length) {
    const near = (key) => has.every((h, i) => h(key) || key.split(' ').some((q) => slip(q, terms[i])))
    for (const { key, row } of db.stations) if (near(key)) add(4.8, row)
    for (let i = 0; i < db.keys.length; i++)
      if (near(db.keys[i])) add(5, listing(i))
  }

  found.sort((a, b) => a.rank - b.rank || a.far - b.far)
  // Avoid repeating nearby matches for the same street or station.
  const out = [],
    tight = (s) => plain(s.split(' · ')[0]).replaceAll(' ', '')
  for (const o of found) {
    const mine = tight(o.name)
    if (o.type !== 'address' && out.some((q) => q.type !== 'shop' && q.type !== 'address' && Math.hypot(q.x - o.x, q.z - o.z) < (o.type === 'shop' ? 90 : 260) && (tight(q.name).startsWith(mine) || mine.startsWith(tight(q.name))))) continue
    out.push(o)
    if (out.length === limit) break
  }
  return out
}
