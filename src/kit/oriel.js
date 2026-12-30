// Four [x, z] corners from left to right, relative to the optional x origin.
// Each facet runs from u = 0 to 1; trim may extend past either end. Relief
// adds to facade z, not the facet normal. Flare widens raised strips about x.
export function cantedOriel({ face }, { corners, x = 0, flare = 0, sideLight = 1 }, profile) {
  if (corners.length !== 4) throw Error('A canted oriel needs four plan corners')
  for (let i = 0; i < 3; i++) {
    const [a, z] = corners[i], [b, d] = corners[i + 1]
    function point(u, y, relief = 0) {
      const spanX = a + u * (b - a)
      return [x + spanX * (1 + relief * flare), y, z + u * (d - z) + relief]
    }
    function strip(l, y, r, h, relief, color, kind = 0) {
      face([point(l, y, relief), point(r, y, relief), point(r, h, relief), point(l, h, relief)],
        color, kind, i === 1 ? 1 : sideLight)
    }
    profile({ point, strip }, i)
  }
}
