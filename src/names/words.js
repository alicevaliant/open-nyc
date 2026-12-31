// The same words however they are typed: no accents, no punctuation, one spelling
// for the parts of an address New Yorkers write six ways.
const same = {
  avenue: 'ave', av: 'ave', aves: 'ave', street: 'st', str: 'st', saint: 'st', road: 'rd', place: 'pl', boulevard: 'blvd', blvrd: 'blvd', bl: 'blvd', drive: 'dr', lane: 'ln', court: 'ct', terrace: 'ter', terr: 'ter', square: 'sq', parkway: 'pkwy', pky: 'pkwy', highway: 'hwy', plaza: 'plz', turnpike: 'tpke', expressway: 'expy',
  bway: 'broadway', brdwy: 'broadway',
  east: 'e', west: 'w', north: 'n', south: 's', fort: 'ft', mount: 'mt', center: 'ctr', centre: 'ctr', theatre: 'theater',
  first: '1', second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', seventh: '7', eighth: '8', ninth: '9', tenth: '10', eleventh: '11', twelfth: '12',
}
export const plain = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`]/g, '')
    .replace(/\b(?:[a-z]\.){2,}/g, (s) => s.replaceAll('.', ''))
    .replace(/&|\+/g, ' and ')
    .match(/[a-z0-9]+(?:-\d+(?:[a-z]\b)?)?/g)
    ?.map((w) => (Object.hasOwn(same, w) ? same[w] : w.replace(/^(\d+)(?:st|nd|rd|th)$/, '$1')))
    .filter((w) => w !== 'and')
    .join(' ') ?? ''
