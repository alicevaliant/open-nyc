import { areas } from './neighborhoods.js'
import { properties } from './park-directory.js'
import { geosearch } from './address.js'
import { fitted as modeled } from './storefronts.js'
import { tours } from './flyby.js'
import { places, featured } from './geo.js'

const aliases = {
  'Madison Square Garden · Eighth Avenue': ['MSG', 'Madison Square Garden'],
  'Madison Square Garden · Roof': ['MSG roof'],
  'NYC Resistor': ['Resistor NYC', 'NYCR', '87 Third Avenue', '87 3rd Avenue'],
  'NYC Resistor · Rooftop': ['Resistor roof', 'N2YCR'],
  'East River': ['East River flyby', 'Three bridges', 'Bridge flyby', 'East River bridges'],
  'New York Harbor': [
    'Harbor flyby',
    'New York Harbour',
    'Liberty flyby',
    'Staten Island Ferry',
    'NY Harbor',
  ],
  'Central Park West': ['West flyby', 'CPW', 'Central Park West flyby'],
  'Fifth Avenue': ['East flyby', 'Central Park East', 'Central Park East flyby', 'Museum Mile'],
  'Generation Records': ['Generation Records Thompson Street', 'Record store'],
  'Strand Book Store': ['The Strand', 'Strand Bookstore', '828 Broadway', '18 miles of books'],
  'Fort Greene Park': ['Fort Greene'],
  'World Trade Center · Memorial Plaza': ['WTC Plaza', 'World Trade Center campus', '9/11 Plaza'],
  'Perelman Performing Arts Center': ['PAC', 'PAC NYC'],
  'Liberty Park · St. Nicholas': ['St Nicholas', 'Liberty Park'],
  '9/11 Memorial': ['9/11', 'North Pool', 'WTC Memorial', 'September 11 Memorial', 'Reflecting Absence'],
  'The Oculus': ['Oculus', 'WTC Transportation Hub'],
  'Duffy Square · Red Steps': ['Red Steps', 'Duffy Square'],
  'American Museum of Natural History': ['AMNH', 'Natural History Museum', 'Upper West Side', 'UWS'],
  'Columbia University · Low Library': ['Columbia University', 'Low Memorial Library'],
  'Apollo Theater': ['Apollo Theatre', '125th Street'],
  'Guggenheim Museum': ['Guggenheim', 'Solomon R. Guggenheim Museum'],
  'Metropolitan Museum of Art': ['The Met', 'Met Museum', 'Met steps'],
  'Cathedral of St. John the Divine': ['St John the Divine', 'Morningside Heights'],
  'Yorkville Bank': ['Yorkville', 'Upper East Side', 'UES'],

  'Washington Square Dog Run': ['Dog park', 'Dog run', 'WSP dogs'],
  'Robin Kovary Run for Small Dogs': ['Small dog run'],
  'Washington Square Chess Tables': ['Chess', 'Chess plaza'],
  'Washington Square Park': ['Greenwich Village', 'NYU', 'WSP'],
  'Kosciuszko Street · J': ['Kosciuszko St', 'J train'],
  'Union Square · 14th Street': ['14 St-Union Sq', '14th Street Union Square', 'Union Square'],
  'Pacific Street · Boerum Hill': ['Brownstones', 'Italianate brownstones', 'Pacific Street'],
  'Lower Manhattan': ['Downtown Manhattan', 'Financial District', 'FiDi'],
  'One World Trade Center': [
    '1 World Trade Center',
    'World Trade Center',
    '1 WTC',
    'One WTC',
    'WTC',
    'Freedom Tower',
  ],
  'Queensboro Bridge': ['Ed Koch Queensboro Bridge', '59th Street Bridge'],
  'Grand Central Terminal': ['Grand Central', 'Grand Central Station', 'GCT'],
  'Flatiron Building': ['Flatiron', 'Fuller Building'],
  'New York Stock Exchange': ['NYSE', 'Wall Street', 'Broad Street'],
  'Empire State Building': ['Empire State', 'ESB'],
  'Statue of Liberty': ['Lady Liberty'],
  'Long Island City': ['LIC'],
  'Yankee Stadium': ['Yankees Stadium'],
  'The Battery': ['Battery Park'],
  'Governors Island': ['Governor Island'],
  'Fifth Avenue & 34th Street': [
    'Fifth & 34th',
    '5th Avenue & West 34th Street',
    '5th Avenue & East 34th Street',
  ],
  'Flushing Meadows Corona Park': ['Flushing Meadows Park', 'Flushing Meadow Park'],
  'Bethesda Fountain': ['Bethesda Terrace'],
}
const boroughAliases = {
  Brooklyn: ['bk', 'bklyn'],
  Queens: ['qns'],
  'The Bronx': ['bx'],
  'Staten Island': ['si'],
}
const wordAliases = new Map([
  ['fifth', '5'],
  ['avenue', 'ave'],
  ['av', 'ave'],
  ['street', 'st'],
  ['saint', 'st'],
  ['fort', 'ft'],
  ['east', 'e'],
  ['west', 'w'],
  ['square', 'sq'],
  ['ctr', 'center'],
])
function normalize(text) {
  const words =
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/\b(?:[a-z]\.)+[a-z]\b/g, (s) => s.replaceAll('.', ''))
      .replace(/['’]/g, '')
      .match(/[a-z0-9]+/g) || []
  return words
    .filter((word) => word !== 'and' && word !== 'at')
    .map((word) => wordAliases.get(word) || word.replace(/^(\d+)(?:st|nd|rd|th)$/, '$1'))
    .join(' ')
}

// Normalize only the small, bundled catalog ahead of time. Original place records go to visit().
function entry(item) {
  const names = [item.name, ...(item.id ? [item.id] : aliases[item.name] || [])].map(normalize)
  const fields = names.map((name) => name.split(' '))
  const context = [item.borough, ...(boroughAliases[item.borough] || [])]
  if (item.park && item.slug !== 'central-park') context.push('Central Park')
  const areas = context.map(normalize)
  const qualified = names.flatMap((name) =>
    areas.flatMap((area) => [`${name} ${area}`, `${area} ${name}`]),
  )
  const areaWords = areas.join(' ').split(' ')
  return { item, names, fields, qualified, withArea: fields.map((field) => [...field, ...areaWords]) }
}

const matchesWords = (field, terms, match) =>
  terms.every((term) => field.some((word) => match(word, term)))
const sameWord = (word, term) => word === term
const startsWord = (word, term) => word.startsWith(term)

// Match one insertion, deletion, substitution or adjacent transposition in a longer word.
function nearWord(word, term) {
  if (term.length < 5 || Math.abs(word.length - term.length) > 1 || !/^[a-z]+$/.test(term)) return false
  if (word.length < term.length) [word, term] = [term, word]
  let i = 0
  while (i < term.length && word[i] === term[i]) i++
  if (word.length !== term.length) return word.slice(i + 1) === term.slice(i)
  if (word.slice(i + 1) === term.slice(i + 1)) return true
  return word[i] === term[i + 1] && word[i + 1] === term[i] && word.slice(i + 2) === term.slice(i + 2)
}
function typoMatch(field, terms) {
  let typo = false
  for (const term of terms) {
    if (field.some((word) => startsWord(word, term))) continue
    if (typo || !field.some((word) => nearWord(word, term))) return false
    typo = true
  }
  return typo
}

const catalog = [...places, ...tours].map(entry)
const directory = [...areas, ...properties].map(entry)
const authored = new Set(catalog.map(({ item, names }) => item.borough + ':' + names[0]))
function landmarks(key, localOnly) {
  const terms = key.split(' ')
  const direct = []
  const nearby = []
  for (const source of !localOnly && key.length >= 3 ? [catalog, directory] : [catalog])
    for (const { item, names, fields, qualified, withArea } of source) {
      let rank = Infinity
      if (names.includes(key) || qualified.includes(key)) rank = 0
      else if (names.some((name) => name.startsWith(key))) rank = 1
      else if (fields.some((field) => matchesWords(field, terms, sameWord))) rank = 2
      else if (fields.some((field) => matchesWords(field, terms, startsWord))) rank = 3
      else if (withArea.some((field) => matchesWords(field, terms, startsWord))) rank = 4
      if (rank < Infinity) {
        // A modeled park has both an authored view and a property record.
        // Keep the authored result on a name match and the GIS ID on direct lookup.
        if (
          item.id &&
          authored.has(item.borough + ':' + names[0]) &&
          !names[1].startsWith(key) &&
          !key.includes(names[1])
        )
          continue
        // Keep an exact landmark alias ahead of an NTA with the same name.
        if (item.polygons && rank === 0 && names[1] !== key) rank = 0.5
        direct.push({ item, rank })
      }
    }
  if (direct.length) return direct.sort((a, b) => a.rank - b.rank)
  for (const { item, fields, withArea } of catalog) {
    if (fields.some((field) => typoMatch(field, terms))) nearby.push({ item, rank: 5 })
    else if (withArea.some((field) => typoMatch(field, terms))) nearby.push({ item, rank: 6 })
  }
  return nearby.sort((a, b) => a.rank - b.rank)
}

export function search({
  input,
  popup,
  list,
  localOnly,
  onOpen,
  visit,
  select,
  shops = [],
  walkShop,
  play,
}) {
  const replaced = new Set(modeled.map((s) => s.hash).filter(Boolean))
  const storefronts = shops
    .filter((shop) => !replaced.has(shop.hash))
    .map((shop) => ({ ...shop, key: normalize(shop.name) }))
  let timer, controller
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  status.hidden = true
  list.setAttribute('role', 'group')
  list.setAttribute('aria-label', 'Search results')
  list.append(status)

  function cancel() {
    clearTimeout(timer)
    timer = undefined
    controller?.abort()
    controller = undefined
  }
  function close() {
    cancel()
    popup.hidden = true
    input.setAttribute('aria-expanded', 'false')
  }
  function choose(action) {
    close()
    input.blur()
    input.value = ''
    action()
  }
  function row(title, subtitle, action) {
    const button = document.createElement('button')
    const small = document.createElement('small')
    button.type = 'button'
    small.textContent = subtitle
    button.append(title, small)
    button.onclick = () => choose(action)
    list.insertBefore(button, status)
  }
  function note(text = '') {
    status.hidden = !text
    status.textContent = text
  }
  function clear() {
    while (list.firstElementChild !== status) list.firstElementChild.remove()
    list.scrollTop = 0
    note()
  }
  function show(complete = false, composing = false) {
    cancel()
    if (popup.hidden) onOpen()
    popup.hidden = false
    input.setAttribute('aria-expanded', 'true')
    clear()
    const q = input.value.trim()
    if (!localOnly && !composing && play && q.toLowerCase() === 'updraft') {
      if (complete) choose(play)
      else row('Updraft', 'Play · Midtown rooftops', play)
      return
    }
    const key = normalize(q)
    if (!q) {
      for (const tour of tours) row(tour.name, 'Flyby · ' + tour.borough, () => visit(tour))
      for (const stop of featured.slice(0, 6)) {
        row(stop.name, 'Walk · ' + stop.borough, () => visit(stop))
      }
      if (complete) list.firstElementChild.focus()
      return
    }
    const matches = key ? landmarks(key, localOnly) : []
    const doors =
      key.length >= 3 && /[a-z]/.test(key) && !localOnly
        ? storefronts.filter((s) => s.key.includes(key))
        : []
    if (matches.length || doors.length) {
      if (complete && !matches.length && doors.length === 1) {
        choose(() => walkShop(doors[0].hash))
        return
      }
      const first = matches[0]
      if (
        complete &&
        key &&
        first &&
        !doors.length &&
        (matches.length === 1 || (first.rank === 0 && matches[1].rank > 0))
      ) {
        choose(() => visit(first.item))
        return
      }
      for (const { item } of key ? matches.slice(0, 48) : matches) {
        const area =
          item.park && item.slug !== 'central-park'
            ? 'Central Park'
            : (modeled.find((s) => s.stop === item)?.street ?? item.borough)
        row(
          item.name,
          item.id
            ? `${area} · ${item.type} · ${item.id}`
            : `${item.tour ? 'Flyby' : item.walk ? 'Walk' : 'Fly'} · ${area}`,
          () => visit(item),
        )
      }
      for (const s of doors) row(s.name, `Walk · ${s.street}`, () => walkShop(s.hash))
      if (complete) list.firstElementChild.focus()
      return
    }
    if (localOnly || q.length < 3 || !/[\p{L}\p{N}]/u.test(q) || composing) {
      note(localOnly ? 'No matching landmarks. Try a name or borough.' : 'Enter an NYC street address.')
      return
    }
    note('Searching NYC GeoSearch…')
    controller = new AbortController()
    const { signal } = controller
    timer = setTimeout(
      async () => {
        try {
          const results = await geosearch(
            q,
            complete,
            AbortSignal.any([signal, AbortSignal.timeout(8500)]),
          )
          if (signal.aborted) return
          if (complete && results.length === 1) {
            choose(() => select(results[0]))
            return
          }
          for (const r of results)
            row(r.address, [r.borough, r.postalcode].filter(Boolean).join(' · '), () => select(r))
          note(results.length ? '' : 'No matches. Try a house number, street and borough.')
        } catch {
          if (!signal.aborted) note('NYC GeoSearch is unavailable. Try again.')
        }
      },
      complete ? 0 : 350,
    )
  }
  if (localOnly) {
    input.placeholder = 'Local map · find a landmark'
    input.setAttribute('aria-label', input.placeholder)
  }
  function open() {
    if (popup.hidden) show()
  }
  function exit(e) {
    // Some browsers don't move focus to a button on click; leave null targets to pointer dismissal.
    if (e.relatedTarget && e.relatedTarget !== input && !list.contains(e.relatedTarget)) close()
  }
  function escape(e) {
    e.preventDefault()
    e.stopPropagation()
    input.focus()
    close()
  }
  input.onfocus = input.onclick = open
  input.onfocusout = list.onfocusout = exit
  input.oninput = (e) => show(false, e.isComposing)
  input.onkeydown = (e) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) show(true)
    } else if (e.key === 'Escape' && !popup.hidden) {
      escape(e)
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !popup.hidden) {
      const result = e.key === 'ArrowDown' ? list.firstElementChild : status.previousElementSibling
      if (result?.matches('button')) {
        e.preventDefault()
        result.focus()
      }
    }
  }
  list.onkeydown = (e) => {
    if (!e.target.matches('button')) return
    e.stopPropagation()
    if (e.key === 'Escape') {
      escape(e)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = e.key === 'ArrowDown' ? e.target.nextElementSibling : e.target.previousElementSibling
      if (next?.matches('button')) next.focus()
      else input.focus()
    }
  }
  return close
}
