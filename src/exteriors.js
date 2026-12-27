import { loadBytes } from './data.js'

// scripts/exteriors.py keeps the two sources distinct. Only join by a real
// building ID, never reuse the material of a neighbor on the same tax lot.
let cachedBase, pending
export function exteriors(base) {
  if (!pending || cachedBase !== base) {
    cachedBase = base
    pending = loadBytes(new URL('records/exteriors.gz', base))
      .then((bytes) => {
        const out = new Map()
        for (const row of JSON.parse(new TextDecoder().decode(bytes))) out.set(row[0], row)
        return out
      })
      .catch(() => new Map()) // An optional supplement cannot block the city.
  }
  return pending
}

export function exteriorFacts([, primary, secondary, style, type, materials, types, year, district]) {
  const join = (values) => values.filter(Boolean).join(' · ')
  const label = (s) =>
    s
      .toLowerCase()
      .replace(/(^|; )\w/g, (c) => c.toUpperCase())
      .replace('eifs', 'EIFS')
  const architecture = join([style, type])
  const materialsLPC = join([primary, secondary])
  return [
    architecture,
    materialsLPC && `LPC · ${materialsLPC}`,
    district,
    year && `DOB ${year} · ${label(materials || types)}`,
  ].filter(Boolean)
}

// Family numbers occupy the high part of the wall light channel in paint.js.
// A BIN identifies a building, not individual elevations. Colors, placement
// and the mix of cladding and trim remain illustrative.
function palette(name, bin) {
  if (/brick/i.test(name)) {
    if (/buff|yellow|tan|beige/i.test(name)) return [1, 0xdcb079]
    if (/white|light/i.test(name)) return [1, 0xe6d9be]
    if (/gray|black|dark/i.test(name)) return [1, 0x78665e]
    if (/red/i.test(name)) return [1, 0xba5941]
    return [1, [0xad5a47, 0xb8684e, 0xb37860, 0x965448, 0xc17d5d][bin % 5]]
  }
  if (/brownstone|sandstone/i.test(name)) return [2, [0x92604a, 0x985e46, 0xa7755c][bin % 3]]
  if (/limestone|marble/i.test(name)) return [2, 0xe8ddc5]
  if (/granite/i.test(name)) return [2, 0xb2aba4]
  if (/stone/i.test(name)) return [2, 0xccb99e]
  if (/terra cotta/i.test(name)) return [2, 0xd59469]
  if (/cast iron/i.test(name)) return [3, [0xc8c9b8, 0x95aba4, 0xf0e5cf][bin % 3]]
  if (/stucco|plaster/i.test(name)) return [4, 0xe1c8aa]
  if (/concrete/i.test(name)) return [4, 0xb6b2a8]
  if (/^(clapboard|wood)$/i.test(name)) return [5, 0xb2c3ba]
  if (/^glass$/i.test(name)) return [6, 0x85afc4]
}

export function wallFinish([bin, primary, secondary, style, type, materials, types]) {
  // Frame construction alone does not establish a visible surface. DOB
  // lists are unordered; don't interpret their first entry as dominant.
  // On the Empire State Building the LPC lists brick before the limestone
  // facing. See https://www.esbnyc.com/about/architecture-design
  let surface =
    bin === 1015862 && secondary === 'Indiana Limestone'
      ? palette(secondary, bin)
      : palette(primary, bin) || palette(secondary, bin)
  if (!surface) {
    if (types === 'BRICK MASONRY') surface = palette('Brick', bin)
    else if (!materials.includes(';')) surface = palette(materials, bin)
    else if (
      materials.split('; ').sort().join('; ') === 'GLASS; METAL' &&
      types.includes('CURTAIN WALL')
    )
      surface = palette('Glass', bin)
  }
  const [family, color] = surface || []
  const masonry = /masonry/i.test(primary) || materials.split('; ').includes('MASONRY')
  let front
  if (/store|commercial/i.test(type)) front = /loft/i.test(type) ? 'loft' : 'shop'
  else if (/^(row house|town house|two-family house|free-standing house)$/i.test(type)) front = 'row'
  else if (/apartment|tenement|residential|flats|office building/i.test(type)) front = 'lobby'
  else if (/church|synagogue|garage|school|warehouse/i.test(type)) front = 'side'
  // Bands of eight reserve the low bits for the surface family.
  const accent =
    style === 'Art Deco' ? 8 : style === 'Greek Revival' ? 16 : /italianate/i.test(style) ? 24 : 0
  const trim = /brownstone/i.test(secondary) ? 32 : /limestone|marble/i.test(secondary) ? 64 : 0
  return {
    color,
    kind: family === 6 ? 2 : family || masonry ? 1 : undefined,
    finish: (family || 0) + accent + trim,
    front,
  }
}
