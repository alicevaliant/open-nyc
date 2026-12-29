import { rowFrame } from './row-frame.js'

// La Casina. Local x runs down 160th Street; positive z is out over the walk.
const salmon = 0xb96455, grey = 0x737982, tile = 0x19191f, steel = 0xbeb9b1
const dark = 0x332e2c, rail = 0x47474b, edge = 0xe0dcd1, shadow = 0x776e67

function panel({ face }, a, y, b, h, z, tint, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], tint, kind)
}

function shell(f) {
  const { face, box } = f
  // Each radial pair is a hip from the low plane to the truncated crown.
  const runs = [
    [[1.975, 5.041, -2.75], [5.55, 6.81, -6.63]],
    [[13.47, 5.041, -2.75], [10.21, 6.81, -6.63]],
    [[14.75, 4.352, -16.0], [10.21, 6.81, -11.04]],
    [[0.57, 4.352, -16.0], [5.55, 6.81, -11.04]],
  ]
  for (let i = 0; i < 4; i++) {
    const [a, b] = runs[i], [c, d] = runs[(i + 1) % 4]
    face([a, c, d, b], 0x69625d, 0, [1, 0.94, 0.86, 1.03][i])
  }
  face(runs.map((r) => r[1]), 0x736963)
  // Raised patch at the centre of the cap, not a second full storey.
  const peak = [7.99, 8.33, -8.87]
  const base = [[6.51, 7.35, -7.86], [8.81, 7.35, -7.86], [8.81, 7.35, -10], [6.51, 7.35, -10]]
  box(6.51, 6.8, -10, 8.81, 7.35, -7.86, shadow)
  for (let i = 0; i < 4; i++) face([base[i], base[(i + 1) % 4], peak], 0x807b73, 0, 1 - i * 0.044)
  for (const [l, r, h] of [[9.49, 10.94, 5.94], [12.61, 13.6, 5.73]]) {
    box(l, 4.04, -19.22, r, h, -17.19, 0x857d73)
    box(l - 0.03, h, -19.25, r + 0.03, h + 0.05, -17.16, 0xa09788)
  }
  // Preserve the notch at the back. The low roof drains away from the street.
  const plan = [[-0.037, 2.75], [15.342, 2.75], [15.009, 20.039], [9.354, 19.613], [9.194, 23.658], [-0.319, 23.485]]
  const roof = plan.map(([x, d]) => [x, 5.184 - 0.052 * Math.max(2.75, d), -d])
  for (let i = 1; i < plan.length; i++) {
    const a = roof[i], b = roof[(i + 1) % plan.length]
    face([a, b, [b[0], -1.4, b[2]], [a[0], -1.4, a[2]]], 0x897665)
  }
  face([roof[0], roof[1], roof[2], roof[3]], 0x68635e)
  face([roof[0], roof[3], roof[4], roof[5]], 0x68635e)
  const left = [0, 3.88, 0], right = [15.395, 3.88, 0]
  face([left, right, roof[1], roof[0]], 0x68635e)
  for (const [a, b] of [[left, roof[0]], [right, roof[1]]]) {
    face([a, b, [b[0], -1.4, b[2]], [a[0], -1.4, a[2]]], 0x897665)
  }
  box(4.68, 3.16, -1.65, 11.42, 6.61, 0, shadow)
}

// Follow each folded ribbon from the left return, around both radiused
// corners and onto the right return. Solid caps are visible from below.
function ribbon({ face }, y, h, outset, tint, nose = false) {
  const l = nose ? 7.71 : 4.89, r = nose ? 8.005 : 11.06
  const z = nose ? 1.48 : 0.58, radius = (nose ? 0.295 : 0.31) + outset
  const back = nose ? 0.852 : -0.07
  const strip = [[l - radius, back, 0.73]]
  for (const side of [0, 1]) {
    for (let i = 0; i <= 8; i++) {
      const a = (i + side * 8) * Math.PI / 16
      const light = 0.68 + 0.32 * Math.sin(a) + (i === 4 ? 0.31 : 0)
      strip.push([(side ? r : l) - radius * Math.cos(a), z + radius * Math.sin(a), light])
    }
  }
  strip.push([r + radius, back, 0.78])
  for (let i = 1; i < strip.length; i++) {
    const [a, b] = strip[i - 1], [c, d, light] = strip[i]
    face([[a, y, b], [c, y, d], [c, h, d], [a, h, b]], tint, 0, light)
    for (const t of [y, h]) face([[a, t, b], [c, t, d], [(l + r) / 2, t, back]], tint, 0, t === y ? 0.42 : 1)
  }
}

function marquee(f) {
  const { box } = f
  // Six descending steps at either shoulder, lapped like the sheet metal.
  for (let i = 0; i < 6; i++) {
    const y = i ? 3.93 + 0.525 * (i - 1) : 3.16
    const h = 3.93 + i * 0.525
    const z = 0.11 + 0.036 * i
    for (const [a, b] of [[0.91 * i, 4.68], [11.22, 15.395 - 0.555 * i]]) {
      box(a, y, -0.32, b, h, z, i % 2 ? 0xb6b1ac : 0xbfbab4)
      panel(f, a, y, b, y + 0.015, z + 0.008, shadow)
    }
  }
  box(-0.01, 3.12, -0.04, 15.4, 3.17, 0.145, steel)
  ribbon(f, 3.133, 6.803, 0, steel)
  for (let i = 0; i <= 6; i++) {
    const y = 3.145 + i * 0.598
    ribbon(f, y - 0.029, y, 0.046, dark)
    ribbon(f, y, y + 0.092, 0.057, edge)
  }
  for (const x of [5.66, 6.92, 8.48, 10.37]) panel(f, x, 3.17, x + 0.016, 6.78, 0.9, 0x978d86)
  ribbon(f, 3.134, 6.87, 0, 0xb7b3ae, true)
  for (const y of [3.094, 6.814]) ribbon(f, y, y + 0.127, 0.062, edge, true)
  ribbon(f, 5.07, 5.083, 0.009, shadow, true)
  for (const x of [7.376, 8.306]) box(x, 3.27, 0.96, x + 0.033, 6.79, 1.54, edge)
}

function street(f) {
  const { box } = f
  for (const [a, b, l, r] of [[0, 5.32, 1.72, 3.63], [9.94, 15.395, 11.64, 13.65]]) {
    for (const [x, u] of [[a, l], [r, b]]) {
      panel(f, x, -1.4, u, 1.79, 0, grey)
      panel(f, x, 1.79, u, 3.83, 0, salmon)
    }
    panel(f, l, -1.4, r, 1.11, 0, grey)
    panel(f, l, 2.55, r, 3.83, 0, salmon)
    // The two light, opaque display panels sit inside narrow shadow reveals.
    panel(f, l, 1.11, r, 2.55, -0.095, 0x9bb5b6)
    for (const x of [l, r]) box(x - 0.035, 1.1, -0.12, x + 0.035, 2.58, 0.024, dark)
    box(l - 0.047, 2.53, -0.11, r + 0.047, 2.59, 0.045, dark)
    box(l - 0.045, 1.09, -0.113, r + 0.045, 1.14, 0.063, shadow)
  }
  // Paired caps on the red service plate.
  box(14.08, 0.47, 0, 14.54, 0.71, 0.046, 0xaa352c)
  for (const x of [14.2, 14.41]) box(x - 0.056, 0.53, 0.04, x + 0.056, 0.65, 0.15, rail)
  box(14.19, 0.8, 0, 14.44, 0.94, 0.019, edge)
  // The black lower band continues into the fluted recess.
  for (const side of [0, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side ? 9.94 - 0.285 * (i + 1) : 5.32 + 0.285 * i
      const z = -i * 0.12
      box(x, -1.4, -1.08, x + 0.285, 1.79, z, tile)
      box(x, 1.79, -1.08, x + 0.285, 3.77, z, 0xab5247)
      for (let j = 0; j < 8; j++) panel(f, x, 0.35 + j * 0.18, x + 0.285, 0.36 + j * 0.18, z + 0.01, 0x39343a)
      panel(f, x, 0.21, x + 0.012, 1.79, z + 0.012, 0x39343a)
    }
  }
  box(6.745, 0.19, -1.06, 8.515, 3.69, -0.91, tile)
  box(6.71, 0.17, -0.915, 8.55, 0.365, -0.62, shadow)
  box(6.73, 2.42, -0.95, 8.53, 3.18, -0.794, 0x232124)
  for (const x of [6.76, 7.63]) {
    box(x, 0.364, -0.925, x + 0.87, 2.465, -0.868, 0x91583d)
    panel(f, x + 0.133, 0.63, x + 0.737, 2.35, -0.857, 0x425354, 9.26)
    for (let i = 0; i < 14; i++) panel(f, x + 0.134, 0.705 + i * 0.119, x + 0.736, 0.728 + i * 0.119, -0.838, dark)
  }
  for (const x of [7.56, 7.7]) box(x - 0.017, 1.16, -0.87, x + 0.017, 1.55, -0.757, edge)
}

function access(f) {
  const { face, box } = f
  box(4.82, -0.44, 0.025, 9.99, 0.211, 1.428, 0xa79883)
  box(5.32, -0.14, -0.91, 9.94, 0.222, 0.42, 0x844934)
  box(4.52, -0.35, 0.05, 4.82, 0.106, 1.428, 0x948673)
  const ramp = (x) => 0.211 - (x - 9.99) * 0.071
  for (const z of [0.04, 1.428]) {
    face([[9.99, -0.45, z], [13, -0.45, z], [13, ramp(13), z], [9.99, 0.211, z]], shadow)
  }
  face([[9.99, 0.211, 0.04], [13, ramp(13), 0.04], [13, ramp(13), 1.428], [9.99, 0.211, 1.428]], 0xa79883)
  for (const z of [0.21, 1.366]) {
    for (const x of [10.14, 11.04, 12, 12.78]) box(x - 0.018, ramp(x) - 0.05, z - 0.018, x + 0.018, ramp(x) + 1, z + 0.018, rail)
    for (const y of [0.715, 0.985]) {
      const strip = (x) => [[x, ramp(x) + y, z - 0.024], [x, ramp(x) + y, z + 0.024], [x, ramp(x) + y + 0.041, z + 0.024], [x, ramp(x) + y + 0.041, z - 0.024]]
      const a = strip(9.96), b = strip(13.02)
      for (let i = 0; i < 4; i++) face([a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]], rail)
    }
  }
  for (const x of [5.18, 7.47, 8.32, 9.17, 10.02]) box(x - 0.02, 0.18, 1.346, x + 0.02, 1.222, 1.386, rail)
  for (const y of [0.928, 1.19]) {
    box(7.19, y, 1.341, 10.1, y + 0.044, 1.391, rail)
    box(4.54, y - 0.104, 1.341, 5.19, y - 0.06, 1.391, rail)
  }
  for (const [x, y] of [[4.54, 0.84], [7.19, 0.94], [13.02, 0.49]]) box(x - 0.019, y, 1.346, x + 0.019, y + 0.289, 1.387, rail)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  street(f)
  marquee(f)
  access(f)
}
