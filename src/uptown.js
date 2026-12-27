// Axes measured on the 59th, 96th and 125th St centerlines (metres).
// Include both sidewalks, following the diagonal west end of 125th.
export function uptown(x, z) {
  const cross = 0.875 * x + 0.484 * z,
    north = 0.484 * x - 0.875 * z
  return (
    cross > -2530 && cross < 1020 && north > 6125 && north < 11575 + Math.max(0, -cross - 1650) * 0.5
  )
}

// Work queues, not administrative boundaries. Split down the middle of
// Central Park, then at W 110th and E 96th respectively. The continuous
// survey above remains the sole clipping boundary.
export function neighborhood(x, z) {
  const west = 0.875 * x + 0.484 * z < -860
  const north = 0.484 * x - 0.875 * z
  if (north >= (west ? 10310 : 9170)) return 'harlem'
  return west ? 'uws' : 'ues'
}

// Clear space for hand-drawn storefronts before fitting signs and trim.
export function reserved(x, z) {
  // Central Park West face of the natural history museum.
  const dx = x - 2634.51,
    dz = z + 7441.73
  if (Math.abs(dx * 0.875 + dz * 0.484 + 28.5) < 10 && Math.abs(dz * 0.875 - dx * 0.484) < 82)
    return true
  return (
    Math.hypot(x - 4193.97, z + 7158.01) < 1 ||
    Math.hypot(x - 4204.38, z + 7138.78) < 1 ||
    Math.hypot(x - 4536.6, z + 10686.7) < 10 ||
    Math.hypot(x - 3245, z + 10190) < 9
  )
}
