import { loadBytes } from './data.js'

// PLUTO describes a tax lot, not each building or individual tenant on it.
export const lotLabels = {
  house: 'Residential · house',
  apartment: 'Residential · apartments',
  mixed: 'Mixed · housing and retail',
  retail: 'Commercial · retail',
  office: 'Commercial · office',
  other: 'Other use',
}
let cachedBase, pending
export function lotUses(base) {
  if (!pending || cachedBase !== base) {
    cachedBase = base
    pending = loadBytes(new URL('records/uses.gz', base))
      .then((bytes) => new Map(JSON.parse(new TextDecoder().decode(bytes))))
      .catch(() => new Map())
  }
  return pending
}
