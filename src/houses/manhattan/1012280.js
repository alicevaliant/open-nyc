import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

// Along the avenue and inward, in metres. Each ruling joins the foot of a
// fold to its crown. The last number subdivides the face to the next fold.
const skirts = [
  [0.6, 0.6, 0.5, 0.2, 6], [2.2, 2.5, 7.7, 3.8, 3],
  [5.8, 0, 11, 0, 7], [14, 1.9, 20.2, 2.8, 3],
  [17.5, 0.2, 22.4, -0.1, 7], [25.8, 2.2, 32.1, 2.6, 3],
  [29.2, 0.45, 34.3, -0.3, 7], [36.8, 1.8, 43.5, 2.8, 3],
  [39, 0, 46, 0, 6], [52.8, 1.6, 53.5, 1.6, 4],
  [55.2, 7, 54.9, 6.2, 4], [56, 12.5, 56.3, 12.4, 5],
  [56.2, 18.9, 56.3, 18.8, 4], [61.1, 20.8, 61.1, 20.8, 6],
  [66.8, 35.8, 66.8, 35.8, 4], [49.9, 42.1, 49.9, 42.1, 3],
  [43.8, 26.6, 43.8, 26.6, 2], [42.2, 28.2, 42.2, 28.2, 2],
  [34, 28.5, 34, 28.5, 2], [29.3, 32.8, 29.3, 32.8, 1],
  [27.1, 31.6, 27.1, 31.6, 4], [10.6, 38.9, 10.6, 38.9, 3],
  [4.8, 24.4, 4.8, 24.4, 2], [7.4, 18.9, 7.4, 18.9, 3],
  [3.6, 13.3, 3.6, 13.3, 3],
]
const crown = [
  [5.8, 7.7, 12.8, 9.8, 7], [14.2, 2.9, 21, 5, 3],
  [17.2, 4.7, 23.9, 7.2, 7], [26.1, 3.2, 32, 5.2, 3],
  [27.2, 4.7, 34.3, 7.3, 7], [37.1, 2.9, 42.9, 5.3, 3],
  [40.5, 4.7, 46.8, 7.9, 2], [43.1, 8.7, 48.7, 10.7, 3],
  [40.8, 12.1, 46.1, 14.7, 8], [50.7, 19.8, 53.4, 23.3, 3],
  [47.8, 21.2, 51.9, 26.4, 3], [55.5, 28.3, 54.5, 29.6, 3],
  [51.7, 32.3, 51.7, 32.3, 2], [47.4, 33.5, 47.4, 33.5, 2],
  [42.8, 24.2, 42.8, 24.2, 2], [36.5, 26.5, 36.5, 26.5, 2],
  [27.8, 26.7, 27.8, 26.7, 2], [23.1, 31.1, 23.1, 31.1, 2],
  [15.9, 27.3, 15.9, 27.3, 2], [10.6, 25.7, 12.5, 25.7, 3],
  [8.8, 15.4, 11.9, 15.4, 3],
]

const seam = 0x90a2b0, milk = 0xe3edf0, bloom = 0xb7cbd9, veil = 0x90a8bb

export function draw(batch) {
  const { face } = rowFrame(batch, [-740, -7856], [-754, -7755], -0.68)
  // Bands fade toward the clear strip rather than reading as punched windows.
  function tier(profile, base, deck, top, bands) {
    const levels = [[base, milk]]
    for (const [y, mid] of bands) {
      levels.push([y, seam], [y + 0.095, milk], [mid - 1.25, bloom],
        [mid - 0.88, veil], [mid - 0.53, 0x53758f, 9.375],
        [mid + 0.53, veil], [mid + 0.98, bloom], [mid + 1.57, milk])
    }
    for (let y = top - 6.4; profile === crown && y < top - 1; y += 3.2)
      levels.push([y, seam], [y + 0.075, milk])
    levels.push([top - 0.16, seam], [top, milk])
    const roof = []
    for (let i = 0; i < profile.length; i++) {
      const [x, d, u, v, panels] = profile[i], [r, s, w, z] = profile[(i + 1) % profile.length]
      const n = i >= (profile === crown ? 12 : 14) ? 1 : panels
      const point = (f, y) => {
        const k = (y - base) / (top - base)
        return [(x + f * (r - x)) * (1 - k) + (u + f * (w - u)) * k, y,
          -(d + f * (s - d)) * (1 - k) - (v + f * (z - v)) * k]
      }
      for (let j = 0; j < n; j++) {
        const l = j / n, edge = l + 0.06 / n, right = (j + 1) / n
        const light = 0.91 + 0.077 * Math.cos(Math.atan2(z - v, w - u) + l - 0.5)
        face([point(l, base), point(edge, base), point(edge, top), point(l, top)], seam)
        for (let a = 1; a < levels.length; a++) {
          const [y, color, kind] = levels[a - 1], high = levels[a][0]
          face([point(edge, y), point(right, y), point(right, high), point(edge, high)], color, kind, light)
        }
      }
      // Bridge the moving outer edge to the top of the inner parapet.
      function inside([a, y, b]) {
        return [a * 0.98 + 0.6, y, b * 0.98 - 0.36]
      }
      const a = inside(point(0, deck)), b = inside(point(1, deck))
      const c = inside(point(1, top)), d0 = inside(point(0, top))
      roof.push(a)
      face([a, b, c, d0], 0x839198)
      face([point(0, top), point(1, top), c, d0], 0xccd8df)
    }
    const tris = earcut(roof.flatMap(([x, , z]) => [x, z]))
    for (let i = 0; i < tris.length; i += 3)
      face(tris.slice(i, i + 3).map(j => roof[j]), 0x99a5af)
  }
  tier(skirts, -0.45, 23.06, 24.28, [[0, 2.3], [6.4, 8.1], [10.45, 12.1], [14.5, 16.15], [18.55, 20.2]])
  tier(crown, 23, 46.79, 48.02, [[25, 28.6], [30.55, 33], [35.15, 37.6]])
}
