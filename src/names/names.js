import { plain } from './words.js'

// Local listings, street crossings and subway entrances. The viewer owns its curated destinations.
const loose = new Set(['ave', 'st', 'rd', 'pl', 'blvd', 'dr', 'ln', 'ct', 'ter', 'sq', 'pkwy', 'hwy', 'plz', 'e', 'w', 'n', 's', 'corner', 'of'])
const number = /^\d+[a-z]?(?:-\d+[a-z]?)?$/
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
    boroughs: ['', ...areas.map((a) => plain(a.borough ?? '').replace(/^the /, ''))],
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
  if (at === 0 && ends) return 0.8
  if (!has.every((h) => h(key))) return 9
  if (at === 0) return 1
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
  const query = /^\s*\d/.test(text) ? text.replace(/(?:,?\s+(?:apt|apartment|unit|suite|ste|floor|fl)\.?\s*#?\d+\w*|\s#\S+)$/i, ' ') : text
  // Keep the two sides of “3rd Ave & 7th St” distinct before plain drops the separator.
  const parts = query.trim()
    .replace(/\b([ensw])(\d{1,3})(?=(?:st|nd|rd|th)\b|\s+st(?:reet)?\b)/gi, '$1 $2')
    .split(/\s+(?:and|at)\s+|[/&@]/i)
  const joined = parts.length > 1
  if (joined) parts[0] = parts[0].replace(/^corner\s+of\s+/i, '')
  const split = parts.length === 2 ? plain(parts[0]).split(' ').length : 0
  const terms = plain(parts.join(' ')).split(' ').filter(Boolean)
  if (!terms.length || terms.length > 16) return []
  const words = terms.map((w) => ' ' + w),
    phrase = words.join('')
  const far = (o) => Math.hypot(o.x - eye.x, o.z - eye.z)
  // A street number means that street, never the start of another one.
  // Nor is a letter in the middle of a sentence: Avenue B is not Bedford.
  const avenueLetter = (i) => i !== split && terms[i - 1] === 'ave' && /^[a-z]$/.test(terms[i])
  const whole = terms.map((w, i) => (number.test(w) || (w.length === 1 && (i < terms.length - 1 || avenueLetter(i))) ? new RegExp(` ${w}(?: |$)`) : null))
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

  const transit = said('station')
  const subway = transit.includes(thing)
  const route = terms.length === 2 && terms.find((w, i) => w.length === 1 && transit.includes(terms[1 - i]))
  let stopWithLine = false
  for (const { key, more, row } of db.stations) {
    const line = (w) => row.routes.toLowerCase().split(' ').includes(w)
    // “1 train” means a stop served by the 1, not a stop named 1 Av.
    if (route) {
      if (line(route)) add(0.3, row)
      continue
    }
    let rank = fit(key, phrase, has)
    if (subway) rank = Math.min(rank, 0.5)
    if (rank === 9) {
      const some = has.map((h, i) => (h(key) ? 2 : h(more) || inArea[i][row.area] ? 1 : 0))
      if (some.includes(0) || !some.includes(2)) continue
      // “Halsey L”, “14th St F”.
      rank = some.some((v, i) => v === 2 && terms[i].length > 1) && some.every((v, i) => v === 2 || line(terms[i])) ? 1 : 3.4
      if (rank === 1 && terms.length === 3 && terms[1] === 'st' && line(terms[2])) stopWithLine = true
    }
    add((rank === 1 ? 1.3 : rank) - 0.2, row)
  }

  // ---- the house, if somebody on this list has that number
  const [first, ...others] = terms
  // A trailing borough qualifies the street; it isn't part of the house or the street name.
  const borough = db.boroughs.find((b) => b && thing.endsWith(' ' + b))
  const streetTerms = borough ? thing.slice(0, -borough.length).trim().replace(/ the$/, '').split(' ') : terms
  const inBorough = (a) => !borough || db.boroughs[a] === borough
  const ordinal = /^\s*\d+(?:st|nd|rd|th)\b/i.test(query)
  const namedPart = (w, i) => !loose.has(w) || avenueLetter(i)
  const house = !joined && !ordinal && !stopWithLine && number.test(first) && streetTerms.some((w, i) => i && namedPart(w, i)) ? first : null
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
      if (house && db.numbers[i] === house && s && inBorough(a)) {
        let ok = true, street = false
        for (let w = 1; w < streetTerms.length && ok; w++) {
          if (inStreet[w][s]) street ||= namedPart(terms[w], w)
          else ok = inArea[w][a]
        }
        if (ok && street) {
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
  const houseStreet = words.slice(1, streetTerms.length).join('')
  for (const i of homes.values())
    add(db.streetKeys[db.street[i]] === houseStreet ? -0.6 : -0.2, { type: 'address', name: `${db.shown[i]} ${db.streets[db.street[i]]}`, number: db.shown[i], street: db.streets[db.street[i]], where: db.areas[db.area[i]], ...at(i) })

  // ---- corners, and streets by themselves
  // A single letter is only a street with the word Avenue next to it.
  const exact = streetTerms.filter((w, i) => avenueLetter(i) || (!loose.has(w) && (w.length > 1 || number.test(w))))
  const c = db.corners
  if (!house || others.some((w) => number.test(w))) {
    if (exact.length > 1 && streetTerms.every((w) => loose.has(w) || exact.includes(w))) {
      const matches = (a, b, area) => {
        let left = false, right = false
        for (let w = 0; w < streetTerms.length; w++) {
          const l = inStreet[w][a], r = inStreet[w][b]
          if (!l && !r) {
            if (!inArea[w][area] || loose.has(terms[w])) return false
            continue
          }
          if (split && !(w < split ? l : r)) return false
          if (exact.includes(terms[w])) {
            if (split ? w < split : l && !r) left = true
            if (split ? w >= split : r && !l) right = true
          }
        }
        return left && right
      }
      const sides = split ? [words.slice(0, split).join(''), words.slice(split, streetTerms.length).join('')] : []
      const seen = []
      for (let i = 0; i < c.a.length; i++) {
        const a = c.a[i], b = c.b[i], area = c.area[i]
        if (!inBorough(area) || (!matches(a, b, area) && !(split && matches(b, a, area)))) continue
        const o = { x: c.x[i], z: c.z[i] }
        if (seen.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < 45)) continue
        seen.push(o)
        // Prefer Broadway itself over a nearby East or West Broadway.
        const direct = Number(sides.includes(db.streetKeys[a])) + Number(sides.includes(db.streetKeys[b]))
        add(joined ? 0.3 - 0.2 * direct : 1.7, { type: 'corner', name: `${db.streets[a]} & ${db.streets[b]}`, where: db.areas[c.area[i]], a: db.streets[a], b: db.streets[b], ...o })
      }
    }
    const whole1 = new Map()
    if (!joined && exact.length)
      db.streetKeys.forEach((key, s) => {
        if (s && streetTerms.every((_, w) => inStreet[w][s])) whole1.set(s, null)
      })
    if (whole1.size) {
      for (let i = 0; i < c.a.length; i++)
        for (const s of [c.a[i], c.b[i]]) {
          if (!whole1.has(s) || !inBorough(c.area[i])) continue
          const o = { x: c.x[i], z: c.z[i] },
            d = far(o)
          if (!whole1.get(s) || d < whole1.get(s).d) whole1.set(s, { d, i, ...o })
        }
      const streetPhrase = ' ' + streetTerms.join(' '), streetHas = has.slice(0, streetTerms.length)
      for (const [s, o] of whole1)
        if (o) add(fit(db.streetKeys[s], streetPhrase, streetHas) + 0.02, { type: 'street', name: db.streets[s], where: db.areas[c.area[o.i]], x: o.x, z: o.z })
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
