import earcut from 'earcut'
import { Batch } from './tiles.js'

// Liberty Park, looking east along Liberty Street. Plan in metres from the NW
// corner of OSM 22926662, after OpenFreeMap 14/4823/6160. The rooftop grade
// is simplified to one level. Approach slopes and landings are illustrative.
const c = Math.cos(0.533),
  s = Math.sin(0.533),
  deck = 7.92,
  street = -0.68 - deck
const granite = 0xbdb8b3,
  pale = 0xe5dfd5,
  slate = 0x65666a,
  metal = 0x45494a,
  teak = 0xb27749,
  glass = 0x829ba5,
  glow = 0xffe1a2

export function libertyPark() {
  const mesh = new Batch()
  function vertex([x, z], y, color, light, kind) {
    // The street shader uses info.xy for local paving joints.
    return mesh.vertex(
      -873 + c * x - s * z,
      deck + y,
      353 + s * x + c * z,
      color,
      kind === -2 ? z : light,
      kind,
      x,
    )
  }
  function flat(points, y, color, kind = 0) {
    const first = mesh.pos.length / 3
    for (const point of points) vertex(point, y, color, 1, kind)
    if (points.length === 4) mesh.quad(first, first + 1, first + 2, first + 3)
    else for (const i of earcut(points.flat())) mesh.indices.push(first + i)
  }
  function face(a, b, y, h, color, light = 1, kind = 0) {
    mesh.quad(
      vertex(a, y, color, light, kind),
      vertex(b, y, color, light, kind),
      vertex(b, h, color, light, kind),
      vertex(a, h, color, light, kind),
    )
  }
  function block(points, y, h, color, top = color, kind = 0) {
    flat(points, h, top, kind)
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      face(a, b, y, h, color, 0.81 - ((dx + dz) * 0.12) / Math.hypot(dx, dz))
    }
  }
  function rect(x, z, w, d) {
    return [
      [x, z],
      [x + w, z],
      [x + w, z + d],
      [x, z + d],
    ]
  }
  function box(x, z, w, d, y, h, color) {
    block(rect(x, z, w, d), y, h, color)
  }
  // A narrow rail cap has a horizontal footprint, even on sloping runs,
  // so the walk surface treats the rail as solid instead of stepping over it.
  function rail([x, z], [X, Z], start = 0, end = start) {
    const dx = X - x,
      dz = Z - z,
      length = Math.hypot(dx, dz)
    const u = (0.065 * dz) / length,
      v = (-0.065 * dx) / length
    const a = start + 1.08,
      b = end + 1.08
    mesh.quad(
      vertex([x + u, z + v], a, pale),
      vertex([X + u, Z + v], b, pale),
      vertex([X - u, Z - v], b, pale),
      vertex([x - u, z - v], a, pale),
    )
    for (const h of [0.48, 1.06])
      mesh.quad(
        vertex([x, z], start + h, metal),
        vertex([X, Z], end + h, metal),
        vertex([X, Z], end + h - 0.07, metal),
        vertex([x, z], start + h - 0.07, metal),
      )
    const count = Math.ceil(length / 2.4)
    for (let i = 0; i < count; i++) {
      const t = i / count,
        y = start + t * (end - start)
      box(x + dx * t - 0.04, z + dz * t - 0.04, 0.08, 0.08, y - 0.16, y + 1.05, metal)
    }
  }

  block(
    [
      [2, 2.5],
      [22, 2.5],
      [22, 1.6],
      [118, 1.6],
      [118, 7.5],
      [129, 7.5],
      [129, 46],
      [91, 46],
      [89, 41],
      [74, 34.5],
      [49, 34.5],
      [49, 31.3],
      [10, 31.3],
    ],
    -10,
    0,
    slate,
    granite,
    -2,
  )
  // Three runs along the mapped steps, with two intermediate landings each.
  function stairs(from, to, z, width) {
    const sign = Math.sign(to - from),
      step = (to - from - sign * 3) / 51
    let x = from,
      y = street
    for (let i = 1; i <= 51; i++) {
      const h = street * (1 - i / 51)
      const run = step + (i === 17 || i === 34 ? sign * 1.5 : 0)
      // Overlap the longer deck edge slightly at T junctions: once packed
      // as float32, the two lines can disagree by a fraction of a millimetre.
      const lip = i === 51 ? 0.02 : 0
      flat(rect(x, z, run + sign * lip, width), h + lip, i % 2 ? 0xdedbd8 : 0xd3d1cb)
      face([x, z], [x, z + width], i === 1 ? -10 : y, h + lip, granite, 0.8)
      for (const edge of [z, z + width]) face([x, edge], [x + run, edge], -10, h, granite, 0.68)
      flat(rect(x, z, sign * 0.055, width), h + 0.008, slate)
      x += run
      y = h
    }
    for (const edge of [z, z + width]) {
      let a = from
      for (let i = 0; i < 3; i++) {
        const b = a + step * 17,
          low = street * (1 - i / 3),
          high = low - street / 3
        rail([a, edge], [b, edge], low, high)
        a = b + sign * 1.5
        if (i !== 2) rail([b, edge], [a, edge], high)
      }
    }
    flat(rect(from, z, -sign * 3, width), street, granite, -2)
  }
  stairs(2, 22, -1.5, 4)
  stairs(18, 49, 31.3, 3.2)
  stairs(136, 118, 4, 3.5)
  flat(rect(0, -6, 24, 4.5), street, granite, -2)
  flat(rect(13, 34.5, 38, 3), street, granite, -2)
  flat(rect(118, -3, 27, 7), street, granite, -2)
  flat(rect(139, 4, 6, 7), street, granite, -2)

  // East approach. Four 30 m runs; alternating level turning platforms
  // occupy their own space rather than lying underneath the raised plaza.
  for (let i = 0; i < 4; i++) {
    const x = 136.5 - i * 2.5,
      z = i % 2 ? 40 : 10,
      end = 50 - z
    const a = street * (1 - i / 4),
      b = street * (1 - (i + 1) / 4)
    function slope(u, w, y, h) {
      mesh.quad(
        vertex([u, z], y, pale),
        vertex([u + w, z], y, pale),
        vertex([u + w, end], h, pale),
        vertex([u, end], h, pale),
      )
    }
    slope(x, 2.5, a, b)
    for (const u of [x, x + 2.5]) {
      mesh.quad(
        vertex([u, z], a, slate),
        vertex([u, end], b, slate),
        vertex([u, end], -10, slate),
        vertex([u, z], -10, slate),
      )
      rail([u, z], [u, end], a, b)
    }
    if (i === 0) box(x, 7.5, 2.5, 2.5, -10, a, granite)
    const left = i === 3 ? x : x - 2.5,
      far = end === 40 ? 42.5 : 7.5
    box(left, Math.min(end, far), x + 2.5 - left, 2.5, -10, b, granite)
    rail([left, far], [x + 2.5, far], b)
    if (i !== 3) rail([left, end], [left, far], b)
    rail([x + 2.5, end], [x + 2.5, far], b)
  }

  // The living wall faces the memorial along Liberty. Break the planting
  // into offset modules in bands of ivy, periwinkle and wintercreeper.
  const leaves = [0x405c33, 0x527443, 0x658045, 0x789446, 0x97a854, 0x63833c]
  for (let i = 0; i < 96; i++) {
    for (let j = 0; j < 8; j++) {
      const x = 22 + i,
        y = street + 0.58 + 0.94 * j
      const k = Math.floor(2.95 + 1.9 * Math.sin(i / 6 + j / 2) + Math.cos(i * 3 - j))
      face([x, 1.5], [x + 0.995, 1.5], y, y + 0.935, leaves[k])
    }
  }
  box(22, 1.32, 96, 0.35, -0.58, -0.04, pale)
  box(22, -1.5, 3, 3.1, -10, 0, granite)
  rail([22, -1.5], [25, -1.5])
  rail([25, -1.5], [25, 1.66])
  rail([25, 1.66], [118, 1.66])
  rail([2, 2.5], [10, 31.3])
  rail([49, 34.5], [74, 34.5])
  rail([74, 34.5], [89, 41])
  rail([91, 46], [129, 46])
  rail([129, 46], [129, 10])
  // Screen the rear podium with alternating vertical blades, interrupted
  // at the service opening near the middle of the Cedar Street frontage.
  for (const [x, z, n] of [
    [49, 34.5, 48],
    [91, 46, 76],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = x + i * 0.5
      if (a < 65 || a > 72) {
        face([a, z + 0.15], [a + 0.4, z + 0.02], street, -0.3, glass, 0.88)
        face([a, z + 0.15], [a, z], street, -0.3, metal)
      }
    }
  }
  rail([89, 41], [91, 46])
  box(7.5, 11.8, 8.1, 5.2, 0, 1.1, slate)
  box(7.5, 11.8, 8.1, 5.2, 1.1, 3.65, glass)
  box(7, 11.3, 9.1, 6.2, 3.65, 3.9, metal)
  for (let j = 0; j < 10; j++) box(7.6 + j * 0.85, 11.7, 0.08, 0.12, 0, 3.65, pale)
  // Teak lookout, broken into individual planks with a central clear view.
  for (let i = 0; i < 52; i++) flat(rect(45 + i * 0.5, 1.69, 0.48, 2.12), 0.04, i % 3 ? teak : 0xc69161)

  // St Nicholas Greek Orthodox Church and National Shrine. West entrance
  // and four striped corner towers after Calatrava’s project description;
  // 55 ft structural dome span and 40 ribs after Thornton Tomasetti.
  const marble = 0xf9f5ed,
    joint = 0xa5a5a9,
    bronze = 0xaa8749
  function church() {
    // Low courses keep a solid footprint when the walker omits the roof.
    box(98, 10, 24, 14, 0, 1, marble)
    box(98, 10, 24, 14, 1, 10, marble)
    for (const side of [-1, 1]) {
      const z = side < 0 ? 7.95 : 21.85
      for (const [x, w] of [
        [97, 10],
        [119, 4],
      ]) {
        box(x, z, w, 4.2, 0, 0.8, joint)
        box(x, z, w, 4.2, 0.8, 12.8, marble)
        for (let j = 0; j < 12; j++) {
          const y = 1 + j * 1.02
          box(x - 0.025, z - 0.025, w + 0.05, 4.25, y, y + 0.14, joint)
        }
        // Rounded shoulders of the two long western towers.
        if (x === 97) {
          for (let j = 0; j < 10; j++) {
            const a = (Math.PI * j) / 10,
              b = a + Math.PI / 10
            const p = [x + w / 2 + 5 * Math.cos(a), z],
              q = [x + w / 2 + 5 * Math.cos(b), z]
            const h = 12.8 + 3.2 * Math.sin(a),
              H = 12.8 + 3.2 * Math.sin(b)
            mesh.quad(
              vertex(p, h, marble),
              vertex(q, H, marble),
              vertex([q[0], z + 4.2], H, marble),
              vertex([p[0], z + 4.2], h, marble),
            )
            for (const v of [z, z + 4.2])
              mesh.indices.push(
                vertex([p[0], v], h, marble, 0.88),
                vertex([q[0], v], H, marble, 0.88),
                vertex([x + w / 2, v], 12.8, marble, 0.88),
              )
          }
        }
      }
      const wall = 17 + side * 9.11
      for (let i = 0; i < 3; i++) {
        const x = 98 + 2.5 * i
        face([x, wall], [x + 2.25, wall], 4.1, 6.5, glass)
        face([x, wall], [x + 2.25, wall], 8.1, 8.8, glass)
      }
    }
    // Close the upper storeys between the folded veil and the drum.
    box(98.1, 12.1, 9.4, 9.8, 9.9, 15.35, marble)
    // Splayed portico, sheltered doors, and the folded veil on the west.
    for (let j = 0; j < 6; j++) {
      const z = 12.2 + j * 1.6
      face([97.94, z], [97.94, z + 1.57], 0, 3.8, glass)
      box(97.82, z, 0.16, 0.08, 0, 3.8, bronze)
      face([97.9, z + 0.1], [97.9, z + 1.48], 3.2, 3.66, glow, 1, 9)
    }
    const facade = (i, x) => [x + 0.06 * (i - 5) ** 2, 12 + i]
    for (let i = 0; i < 10; i++) {
      const a = facade(i, 95.55),
        b = facade(i + 1, 95.55)
      flat([a, b, [98.3, b[1]], [98.3, a[1]]], 3.8, pale)
      face(a, b, 3.8, 15.3, i % 2 ? 0xded9d0 : 0xefeae4, 1, 9)
      for (const h of [4, 7.5, 11, 14.8])
        face(facade(i, 95.51), facade(i + 1, 95.51), h, h + 0.09, joint)
      face(facade(i, 95.45), facade(i + 0.1, 95.45), 3.8, 15.3, marble)
      block([a, b, [105.5, b[1]], [105.5, a[1]]], 15.3, 15.5, marble)
    }
    for (const z of [12.1, 21.9]) box(96.75, z - 0.15, 0.32, 0.3, 0, 4, marble)
    for (let i = 0; i < 3; i++)
      box(94.5 + i * 0.45, 12, 3.5 - i * 0.45, 10, 0.11 * i, 0.11 * (i + 1), pale)

    const ray = (i, r) => [113 + r * Math.cos((i * Math.PI) / 20), 17 + r * Math.sin((i * Math.PI) / 20)]
    flat(
      Array.from({ length: 40 }, (_, i) => ray(i, 8.38)),
      1.02,
      marble,
    )
    const profile = [
      [8.38, 0],
      [8.38, 1],
      [8.38, 11.4],
      [8.36, 13.7],
      [7.85, 15.1],
      [6.78, 16.7],
      [5.16, 18.1],
      [3.13, 19.04],
      [0.55, 19.6],
    ]
    for (let i = 0; i < 40; i++) {
      const light = 0.87 - 0.1 * Math.cos((i * Math.PI) / 20)
      for (let j = 1; j < profile.length; j++) {
        const [r, y] = profile[j - 1],
          [R, h] = profile[j]
        function panel(a, b, color, kind) {
          mesh.quad(
            vertex(ray(a, r), y, color, light, kind),
            vertex(ray(b, r), y, color, light, kind),
            vertex(ray(b, R), h, color, light, kind),
            vertex(ray(a, R), h, color, light, kind),
          )
        }
        panel(i, i + 0.088, joint, 0)
        // Luminous faces are unlit in the night shader. Bake the west
        // to east gradient into the stone tint to keep the ribs legible.
        const shade = Math.round(15 + 13 * Math.cos((i * Math.PI) / 20))
        panel(i + 0.088, i + 1, marble - shade * 0x010101, 9)
      }
      // Slender peaked dormers, with shadowed reveals below the ridge.
      const left = ray(i + 0.22, 8.53),
        right = ray(i + 0.86, 8.53)
      const peak = ray(i + 0.54, 7.82)
      face(left, right, 11.6, 13.4, glass, 0.78)
      mesh.indices.push(
        vertex(left, 13.4, glass),
        vertex(right, 13.4, glass),
        vertex(peak, 15.45, glass),
      )
      for (const [edge, angle] of [
        [left, i],
        [right, i + 1],
      ]) {
        const foot = ray(angle, 8.4)
        mesh.quad(
          vertex(foot, 11.6, marble),
          vertex(edge, 11.6, marble),
          vertex(edge, 13.4, marble),
          vertex(foot, 13.4, marble),
        )
        mesh.indices.push(
          vertex(edge, 13.4, marble),
          vertex(foot, 13.4, marble),
          vertex(peak, 15.45, marble),
        )
      }
    }
    block(
      Array.from({ length: 16 }, (_, i) => ray(i * 2.5, 0.6)),
      19.55,
      19.75,
      bronze,
    )
    box(112.91, 16.91, 0.18, 0.18, 19.75, 21.8, bronze)
    box(112.91, 16.32, 0.18, 1.36, 21, 21.17, bronze)
  }
  church()

  // Adapt the garden outlines (684936386–419) to the terrace, keeping a
  // pair of through paths around the four large geometric planters.
  function bed(points, trees) {
    block(points, 0, 0.57, pale, 0x839950)
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      const t = 0.15 / Math.hypot(dx, dz)
      flat([a, b, [b[0] - dz * t, b[1] + dx * t], [a[0] - dz * t, a[1] + dx * t]], 0.58, pale)
    }
    for (const [x, z, r] of trees) tree(x, z, r)
  }
  function tree(x, z, r) {
    const color = leaves[1 + (Math.floor(x * 13) % 5)]
    const ring = (j, radius) => {
      const a = (j * Math.PI) / 3 + x
      return [x + radius * Math.cos(a), z + radius * Math.sin(a)]
    }
    const center = 2.6 + r
    box(x - 0.12, z - 0.12, 0.24, 0.24, 0.57, 1.26, 0x635344)
    box(x - 0.12, z - 0.12, 0.24, 0.24, 1.26, center, 0x635344)
    for (let i = 0; i < 6; i++) {
      const a = ring(i, r),
        b = ring(i + 1, r)
      const u = ring(i, r * 0.72),
        v = ring(i + 1, r * 0.72)
      const h = center + 0.81 * r
      mesh.indices.push(
        vertex([x, z], center - r, color, 0.58),
        vertex(a, center, color, 0.79),
        vertex(b, center, color, 0.79),
      )
      mesh.quad(
        vertex(a, center, color, 0.84),
        vertex(b, center, color, 0.82),
        vertex(v, h, color, 1.04),
        vertex(u, h, color, 1.04),
      )
      mesh.indices.push(
        vertex(u, h, color),
        vertex(v, h, color),
        vertex([x + 0.29, z - 0.32], h + 0.52 * r, color, 1.18),
      )
    }
  }
  bed(
    [
      [5, 3.1],
      [18, 3.1],
      [18, 4.2],
      [6, 5],
    ],
    [
      [7, 4, 1.6],
      [12, 3.7, 1.5],
      [17, 3.7, 1.8],
    ],
  )
  bed(
    [
      [26, 2.5],
      [37, 3.4],
      [39, 5],
      [27, 5.7],
    ],
    [
      [27, 4, 1.7],
      [32, 4, 1.5],
      [36, 4, 1.9],
    ],
  )
  bed(
    [
      [31, 9.7],
      [42, 8.4],
      [51, 8.5],
      [55, 13],
      [46, 16],
      [37, 13.7],
    ],
    [
      [34, 10, 1.9],
      [37, 12, 1.5],
      [49, 11, 2.1],
      [52, 12, 1.5],
    ],
  )
  bed(
    [
      [58, 8],
      [78, 7],
      [85, 9],
      [81, 15],
      [72, 16],
    ],
    [
      [64, 9.5, 2.2],
      [68, 11, 2.3],
      [72, 13, 1.9],
      [76, 9, 2.2],
      [80, 11, 2.3],
    ],
  )
  bed(
    [
      [88, 5],
      [89, 3],
      [94, 4],
      [95, 5.5],
      [92, 6.2],
    ],
    [
      [90, 4.5, 1.7],
      [93, 5, 1.5],
    ],
  )
  bed(
    [
      [9, 19.4],
      [27, 17.2],
      [34, 30.7],
      [13, 30.7],
    ],
    [
      [12, 21, 2.2],
      [16, 20, 2.4],
      [22, 20, 2.1],
      [26, 21, 2.3],
      [14, 27, 2.5],
      [19, 26, 2.5],
      [24, 27, 1.9],
      [29, 28, 2.1],
    ],
  )
  bed(
    [
      [39, 21.5],
      [47.5, 22],
      [55, 24],
      [60, 28],
      [53.5, 29.4],
      [49, 27.5],
    ],
    [
      [44, 23, 1.9],
      [48, 24, 2.2],
      [51, 26, 1.6],
      [55, 27, 1.9],
    ],
  )
  bed(
    [
      [62, 22],
      [71, 20.7],
      [81, 21],
      [84.5, 25],
      [80.5, 28.7],
      [67.5, 26.4],
    ],
    [
      [66, 23, 1.8],
      [70, 24, 2.3],
      [74, 22.5, 1.9],
      [77, 26, 1.6],
      [81, 24, 2.1],
    ],
  )
  bed(
    [
      [85, 31.5],
      [88, 29],
      [98, 29],
      [98, 34.6],
    ],
    [
      [89, 31, 1.6],
      [93, 31, 2.1],
      [96, 32, 1.8],
    ],
  )
  bed(
    [
      [102, 29],
      [106, 29],
      [106, 33.7],
      [116, 36.6],
      [115.5, 39],
      [102, 35.6],
    ],
    [
      [104, 31, 1.9],
      [104, 34, 1.6],
      [110, 36, 1.8],
      [114, 37, 1.9],
    ],
  )
  bed(
    [
      [121, 27],
      [124, 26],
      [124, 12],
      [127, 11],
      [126, 41],
      [118, 39],
    ],
    [
      [125.5, 15, 1.7],
      [125.5, 20, 1.9],
      [125, 25, 1.8],
      [123, 31, 2],
      [121, 37, 2.2],
    ],
  )
  bed(
    [
      [107, 29],
      [118, 28],
      [118, 31],
      [107, 31],
    ],
    [
      [110, 30, 1.5],
      [117, 29.3, 1.8],
    ],
  )
  bed(
    [
      [96, 40],
      [117, 44],
      [117, 45.5],
      [96, 45.5],
    ],
    [
      [100, 43, 1.8],
      [105, 44, 1.8],
      [111, 44, 1.7],
    ],
  )

  function seat(x, z, X, Z) {
    const d = Math.hypot(X - x, Z - z),
      u = (Z - z) / d,
      v = (x - X) / d
    function slat(a, b, y, h, color) {
      block(
        [
          [x + a * u, z + a * v],
          [X + a * u, Z + a * v],
          [X + b * u, Z + b * v],
          [x + b * u, z + b * v],
        ],
        y,
        h,
        color,
      )
    }
    slat(0.05, 0.4, 0, 0.38, slate)
    for (let i = 0; i < 5; i++) slat(0.12 * i, 0.12 * i + 0.11, 0.38, 0.48, teak)
    slat(0.02, 0.11, 0.48, 0.83, teak)
  }
  for (const ends of [
    [35, 5.3, 28, 5.8],
    [14, 18.7, 20, 18],
    [37, 13.9, 34, 11.9],
    [53, 14, 47, 15.8],
    [69, 7.3, 74, 7],
    [71, 15.7, 67, 13.4],
    [80, 15.4, 74, 16],
    [41, 21.4, 47, 21.8],
    [53.5, 29.6, 49, 27.7],
    [71, 20.5, 78, 20.7],
    [76, 28.2, 70, 27.1],
    [89, 28.8, 95, 28.8],
    [107, 33.7, 112, 35.1],
  ])
    seat(...ends)
  for (const [x, z] of [
    [14, 10],
    [26, 7],
    [38, 19],
    [53, 5],
    [65, 5],
    [81, 18],
    [87, 27],
    [95, 7],
    [119, 30],
    [115, 42],
  ]) {
    box(x, z, 0.14, 0.14, 0, 4.1, metal)
    box(x - 0.1, z - 0.1, 0.34, 0.34, 4.1, 4.35, metal)
    for (const side of [-0.11, 0.25])
      face([x - 0.08, z + side], [x + 0.22, z + side], 4.11, 4.31, glow, 1, 9)
  }
  // A simple bronze volume at the mapped site of The Sphere, not a
  // reconstruction of the sculpture's panels or their damage.
  const circle = (i, r) => [42.8 + r * Math.cos((i * Math.PI) / 8), 12 + r * Math.sin((i * Math.PI) / 8)]
  block(
    Array.from({ length: 16 }, (_, i) => circle(i, 3.5)),
    0.57,
    1.1,
    metal,
  )
  for (let i = 0; i < 16; i++) {
    const tone = i % 3 ? 0xaa7545 : 0x8a633e
    for (let j = -3; j < 4; j++) {
      const a = j * 0.385,
        b = a + 0.385
      const r = 3.2 * Math.cos(a),
        R = 3.2 * Math.cos(b)
      const y = 4 + 3.2 * Math.sin(a),
        h = 4 + 3.2 * Math.sin(b)
      mesh.quad(
        vertex(circle(i, r), y, tone, 0.95),
        vertex(circle(i + 1, r), y, tone, 0.72),
        vertex(circle(i + 1, R), h, tone, 0.86),
        vertex(circle(i, R), h, tone, 1.1),
      )
    }
  }
  flat(
    Array.from({ length: 16 }, (_, i) => circle(i, 3.2 * Math.cos(1.54))),
    4 + 3.2 * Math.sin(1.54),
    teak,
  )

  return mesh.pack()
}
