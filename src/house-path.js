// The earliest individual studies predate the borough directories. Some share a test.
export const early = {
  1011370: ['abingdon'], 3002219: ['joralemon', 'individual'], 3002222: ['carriage'],
  5079725: ['woodrow'], 4538072: ['latimer'], 2018218: ['keeper'], 1008785: ['tredwell'],
  3347228: ['lefferts'], 5087656: ['conference'], 5157462: ['lighthouse'],
  2066596: ['edenwald', 'branch-libraries'], 4463561: ['lic-library', 'branch-libraries'],
}

// The first digit of an NYC building identification number is its borough.
const boroughs = [null, 'Manhattan', 'Bronx', 'Brooklyn', 'Queens', 'Staten Island']

export function houseBorough(bin) {
  const borough = boroughs[Math.floor(bin / 1e6)]
  if (!borough) throw Error(`Invalid building number: ${bin}`)
  return borough
}

export function housePath(bin) {
  return `houses/${houseBorough(bin).toLowerCase().replace(' ', '-')}/${bin}`
}

export function houseBin(path) {
  const bin = Number(path.slice(path.lastIndexOf('/') + 1, -'.js'.length))
  if (path !== `./${housePath(bin)}.js`) throw Error(`Misfiled building: ${path}`)
  return bin
}
