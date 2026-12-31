import { places, project, unlisted } from '../geo.js'
import { normalizeText } from '../station-finder.js'

function destination(id) {
  const { x, z, name, borough } = places.find((p) => p.walk === id || p.slug === id)
  return { name: name.split(' · ')[0], borough, point: { x, z } }
}

// Use the map location only; do not expose an unlisted camera or its link.
function onMap(name) {
  const { x, z, borough } = unlisted.find((p) => p.name === name)
  return { name, borough, point: { x, z } }
}

export const categories = [
  {
    name: 'Historical buildings',
    path: 'M3 36H45M8 36V24H13V17H17V11H21V6H24V1M24 6H27V11H31V17H35V24H40V36M17 21V32M22 14V32M26 14V32M31 21V32M5 36V19H11M43 36V17H37',
    rows: [
      onMap('Alice Austen House'),
      destination('apollo'),
      destination('belvedere'),
      destination('flatiron'),
      destination('grange-library'),
      onMap('Lefferts Historic House'),
    ],
  },
  {
    name: 'Museums',
    path: 'M3 35H45M6 31H42M8 27H40M10 27V16M17 27V16M24 27V16M31 27V16M38 27V16M5 13H43L24 3Z M22 9H26',
    rows: [
      destination('amnh'),
      destination('guggenheim'),
      onMap('Museum of Arts and Design'),
      destination('met'),
      onMap('Merchant’s House Museum'),
      destination('museum'),
    ],
  },
  {
    name: 'Parks',
    path: 'M2 35H46M15 35V23M10 28C4 28 3 22 6 19C4 12 10 6 15 6C22 6 25 13 24 18C28 26 22 30 15 27M33 35V19L29 15M32 23C28 21 27 19 28 16C24 11 29 3 34 3C39 3 42 9 40 13C47 21 37 26 33 23M22 35L25 31',
    rows: ['bryant', 'central-park', 'gantry', 'maria', 'prospect', 'washington-square'].map(destination),
  },
  {
    name: 'Train stations',
    path: 'M11 32L6 37M37 32L42 37M12 32H36Q39 32 39 28V10Q39 4 24 4Q9 4 9 10V28Q9 32 12 32M14 12H34V22H14ZM24 12V22M15 27H17M31 27H33M21 8H27M15 36H33',
    rows: [
      // MTA stations 235, 409, 701 from the subway network, without loading the full overlay.
      { name: 'Atlantic Av–Barclays Center', borough: 'Brooklyn', point: project(-73.977666, 40.684359) },
      { name: 'Burnside Avenue', borough: 'Bronx', point: project(-73.907684, 40.853453) },
      { name: 'Flushing–Main Street', borough: 'Queens', point: project(-73.83003, 40.7596) },
      destination('grand-central'),
      destination('moynihan'),
      destination('penn-station'),
    ],
  },
]

export const streetViews = ['fresh-pond', 'strand', 'sylvan'].map((id) =>
  places.find((p) => p.walk === id),
)

const choices = categories
  .flatMap(({ name, rows }) => rows.map((row) => ({ ...row, category: name })))
  .sort((a, b) => a.name.localeCompare(b.name))

function searchText(text) {
  return normalizeText(text.replace(/[’']/g, ''))
}

// Expand the MTA abbreviation in the index so Av, Ave and Avenue all match.
const labels = choices.map(({ name, borough, category }) =>
  searchText(`${name} ${borough} ${category}`).replace(/\bav\b/g, 'avenue'),
)

export function exploreChoices(group, query) {
  if (!query.trim()) return choices.filter((row) => row.category === group.name)
  const text = searchText(query)
  if (!text) return []
  const terms = text.split(' ')
  return choices.filter((_, i) => terms.every((term) => labels[i].includes(term)))
}
