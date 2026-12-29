// Hand-built commercial fronts on Starr and Cypress. Match wall midpoints,
// not whole buffered tile features that also contain neighboring buildings.
export function starrFront(x, z) {
  if (Math.abs(x - 7060) > 120 || Math.abs(z - 660) > 118) return false
  const dx = x - 7083.11,
    dz = z - 634.99,
    along = -0.615 * dx + 0.789 * dz,
    side = 0.789 * dx + 0.615 * dz
  return (
    Math.hypot(x - 7046.9, z - 665.77) < 0.25 ||
    Math.hypot(x - 7057.31, z - 628.88) < 0.25 ||
    Math.hypot(x - 7094.2, z - 657.62) < 1 ||
    (along > 11 && along < 104 && Math.abs(side - 10.3) < 0.6) ||
    (along > 81 && along < 140 && (Math.abs(side + 9.45) < 0.6 || Math.abs(side + 15.7) < 0.6))
  )
}

// Match midpoint, not lot: a shop and its neighbors can share a BIN.
// Bridge tile seams with the same world-space center on either copy.
const modeled = [
  [1652.197, 4741.836], // 363 Fifth Avenue
  // Christopher Street: the inn and the adjoining visitor center.
  [148.451, -2207.078],
  [155.919, -2208.436],
  // 281 West 12th and the West 4th return
  [13.352, -2635.007],
  [9.957, -2640.891],
  // 48–52 Eighth Avenue
  [31.908, -2733.899],
  [28.061, -2729.373],
  [27.382, -2728.694], // Clipped copy of No. 50 in 4823/6158
  [23.761, -2724.621],
  // 828 Broadway and East 12th Street
  [1091.885, -2153.22],
  [1111.347, -2134.437],
  // Knickerbocker, Hart, Himrod
  [6797.97, 1384.26],
  [6791.86, 1398.97],
  [7072.02, 1590.19],
  [7059.8, 1599.92],
  // Fresh Pond Road and Madison
  [8973.15, 664.86],
  [8995.55, 786.84],
  [8993.28, 780.95],
  [8979.26, 781.63],
  // Third Avenue between Dean and Bergen, including the two returns
  [1870.8, 3379.3],
  [1877.36, 3366.4],
  [1864.69, 3391.07],
  [1872.16, 3400.34],
  [1889.13, 3408.94],
  [1885.28, 3351.01],
  [1902.03, 3346.49],
  [1845.91, 3382.01],
  [1859.49, 3354.86],
  [1847.27, 3425.92],
  [1874.19, 3423.43],
  [6447.21, 2392.19],
]
export function modeledFront(x, z) {
  return starrFront(x, z) || modeled.some(([a, b]) => Math.abs(x - a) < 0.2 && Math.abs(z - b) < 0.2)
}
