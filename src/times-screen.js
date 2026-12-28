// Packed detail.xy = metres along and up the video wall, not a lighting value.
export const monitor = 9.0625

// Alice Valiant's eye sigil. Mirror the first cubic of the 800-unit master
// across both axes, with a 52-unit stroke and round joins at the two tips.
export function eyeScreen({ face }, x, y, w, h) {
  const scale = Math.min(w, h) / 950
  const point = (a, b) => [x + a * scale, y + h / 2 + (b - 8) * scale, 0.81]
  const draw = (points) => face(points, 0x171717, monitor)
  for (const side of [-1, 1]) {
    for (const half of [-1, 1]) {
      let last
      for (let i = 0; i <= 20; i++) {
        const t = i / 20,
          u = 1 - t
        const a = 369 * u ** 3 + 3 * 260 * u * u * t + 3 * 131 * u * t * t
        const b = 3 * 126 * u * u * t + 3 * 224 * u * t * t + 224 * t ** 3
        const da = -109 * u * u - 2 * 129 * u * t - 131 * t * t
        const db = 126 * u * u + 2 * 98 * u * t
        const r = 26 / Math.hypot(da, db)
        const edge = (k) => point(side * (a + k * db), half * (b - k * da))
        const next = [edge(r), edge(-r)]
        if (last) draw([...last, next[1], next[0]])
        last = next
      }
    }
    const tip = (i) =>
      point(side * (369 + 26 * Math.cos((i * Math.PI) / 12)), 26 * Math.sin((i * Math.PI) / 12))
    for (let i = -6; i < 6; i++) draw([point(side * 369, 0), tip(i), tip(i + 1)])
  }
  const iris = (i, r) => point(r * Math.cos((i * Math.PI) / 32), r * Math.sin((i * Math.PI) / 32))
  for (let i = 0; i < 64; i++) draw([iris(i, 97), iris(i, 149), iris(i + 1, 149), iris(i + 1, 97)])
}
