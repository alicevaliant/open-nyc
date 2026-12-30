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
