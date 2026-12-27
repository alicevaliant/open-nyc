import earcut from 'earcut'

// Two inks on the arcade wall. Coordinates in cm, measured up from the sidewalk.
export function cosmos(face) {
  const bone = 0xfff1d4,
    black = 0x121117
  let depth = 115,
    ink = bone
  function layer(mm, color) {
    depth = mm
    ink = color
  }
  const point = (x, y) => [x / 100, y / 100, depth / 1000]
  function fill(...xy) {
    const t = earcut(xy)
    const at = (i) => point(xy[2 * i], xy[2 * i + 1])
    for (let i = 0; i < t.length; i += 3) {
      const c = at(t[i + 2])
      face([at(t[i]), at(t[i + 1]), c, c], ink)
    }
  }
  function oval(x, y, a, b = a, tilt = 0, width = 0) {
    const n = width ? 56 : a < 10 ? 10 : 28
    const c = Math.cos(tilt),
      s = Math.sin(tilt)
    function rim(i, inset = 0) {
      const angle = (i * Math.PI * 2) / n
      const u = (a - inset) * Math.cos(angle),
        v = (b - inset) * Math.sin(angle)
      return point(x + c * u - s * v, y + s * u + c * v)
    }
    if (width) {
      for (let i = 0; i < n; i++) face([rim(i), rim(i + 1), rim(i + 1, width), rim(i, width)], ink)
    } else {
      for (let i = 0; i < n / 2; i++) face([rim(i), rim(i + 1), rim(-i - 1), rim(-i)], ink)
    }
  }
  function flare(x, y, r) {
    fill(
      x - r,
      y,
      x - 2,
      y + 2,
      x,
      y + r * 1.5,
      x + 2,
      y + 2,
      x + r,
      y,
      x + 2,
      y - 2,
      x,
      y - r * 1.5,
      x - 2,
      y - 2,
    )
  }

  // Sweep around the foreground gauntlet, keeping the projection panes clear.
  oval(243, 65, 212, 49, 0.14, 4)
  oval(292, 66, 159, 36, -0.21, 2)
  oval(313, 89, 19)
  oval(408, 81, 5)
  for (const [x, y, r] of [
    [21, 246, 10],
    [46, 273, 6],
    [16, 98, 7],
    [463, 77, 9],
    [413, 242, 8],
    [627, 230, 12],
    [677, 249, 6],
    [550, 31, 8],
    [561, 70, 5],
  ])
    flare(x, y, r)
  for (const [x, y] of [
    [36, 174],
    [131, 265],
    [251, 119],
    [357, 31],
    [534, 245],
    [430, 265],
    [582, 251],
    [652, 195],
    [674, 164],
    [608, 52],
    [489, 58],
  ])
    oval(x, y, 3)
  layer(117, black)
  oval(319, 93, 15)

  // Folds open out toward the bottom of the wall.
  layer(119, bone)
  fill(94, 85, 135, 125, 181, 113, 211, 87, 233, 87, 276, 52, 306, 47, 357, 12, 410, 2, 131, 2, 99, 49)
  layer(121, black)
  fill(112, 36, 127, 69, 159, 99, 183, 112, 151, 80, 129, 40)
  fill(151, 20, 165, 62, 190, 86, 210, 91, 186, 73, 168, 51)
  fill(184, 32, 202, 67, 225, 79, 203, 59)
  fill(202, 9, 225, 34, 258, 49, 283, 49, 248, 39, 221, 23)
  fill(243, 13, 268, 30, 293, 33, 312, 26, 291, 29, 270, 24)
  fill(52, 106, 137, 131, 172, 101, 164, 79, 134, 54, 95, 42)
  layer(123, bone)
  fill(58, 101, 128, 132, 165, 103, 159, 86, 132, 61, 97, 49)
  layer(125, black)
  fill(51, 113, 126, 142, 144, 115, 142, 96, 111, 76, 76, 69)
  layer(127, bone)
  fill(
    66,
    80,
    52,
    104,
    46,
    137,
    21,
    178,
    21,
    189,
    26,
    194,
    34,
    193,
    53,
    171,
    35,
    221,
    37,
    232,
    44,
    235,
    51,
    232,
    73,
    185,
    65,
    248,
    70,
    259,
    79,
    259,
    86,
    252,
    94,
    192,
    106,
    240,
    113,
    246,
    122,
    244,
    126,
    237,
    114,
    166,
    117,
    153,
    128,
    165,
    139,
    166,
    143,
    160,
    142,
    151,
    131,
    131,
    123,
    108,
    107,
    93,
    83,
    82,
  )
  layer(129, black)
  fill(60, 142, 65, 155, 83, 169, 106, 175, 85, 165)
  fill(74, 107, 83, 130, 101, 145, 112, 148, 96, 136, 83, 120)
  fill(54, 121, 69, 104, 97, 99, 75, 98, 61, 104)
  fill(96, 117, 103, 133, 114, 140, 106, 131)
  fill(61, 181, 72, 186, 69, 181)
  fill(40, 168, 47, 171, 44, 167)
  fill(74, 212, 88, 215, 85, 211)
  fill(107, 211, 121, 209, 116, 207)
  fill(48, 207, 57, 212, 57, 208)
  fill(79, 193, 93, 195, 87, 191)
  fill(119, 150, 134, 161, 127, 154)
  fill(82, 139, 101, 158, 110, 159, 98, 153)
  fill(79, 78, 96, 88, 84, 79)
  fill(87, 65, 110, 74, 121, 80, 114, 73, 98, 65)
  oval(124, 87, 3)
  oval(133, 96, 3)
  fill(179, 36, 186, 50, 199, 63, 190, 51)
  fill(229, 7, 254, 24, 242, 13)
  fill(258, 16, 282, 24, 270, 18)

  // Ribbed air line. Sample quadratic bends at roughly one rib per 11 cm.
  const hose = []
  function bend(x, y, u, v, a, b, count) {
    for (let i = hose.length ? 1 : 0; i <= count; i++) {
      const t = i / count,
        s = 1 - t
      const dx = s * (u - x) + t * (a - u),
        dy = s * (v - y) + t * (b - v)
      const len = Math.hypot(dx, dy)
      hose.push([
        s * s * x + 2 * s * t * u + t * t * a,
        s * s * y + 2 * s * t * v + t * t * b,
        -dy / len,
        dx / len,
      ])
    }
  }
  bend(139, 77, 218, 1, 288, 38, 16)
  bend(288, 38, 372, 84, 415, 52, 13)
  bend(415, 52, 520, -23, 550, 134, 20)
  function tube(radius, gap) {
    for (let i = 1; i < hose.length; i++) {
      const [x, y, c, s] = hose[i - 1],
        [a, b, u, v] = hose[i]
      const X = x + (a - x) * gap,
        Y = y + (b - y) * gap
      face(
        [
          point(X + c * radius, Y + s * radius),
          point(a + u * radius, b + v * radius),
          point(a - u * radius, b - v * radius),
          point(X - c * radius, Y - s * radius),
        ],
        ink,
      )
    }
  }
  layer(130, black)
  tube(9, 0)
  oval(139, 77, 17)
  layer(132, bone)
  oval(139, 77, 13)
  layer(133, black)
  oval(139, 77, 9)
  layer(134, bone)
  tube(5, 0.17)
  oval(139, 77, 5)

  // Small ringed planet inside the lower orbit.
  oval(380, 98, 20)
  layer(135, black)
  oval(380, 98, 39, 9, 0.47, 6)
  layer(136, bone)
  oval(380, 98, 37, 7, 0.47, 3)

  // Far boot, backpack and raised arm.
  fill(
    574,
    116,
    605,
    140,
    627,
    129,
    635,
    115,
    627,
    84,
    610,
    64,
    611,
    39,
    606,
    35,
    596,
    41,
    586,
    69,
    591,
    82,
    598,
    102,
  )
  fill(498, 180, 525, 224, 537, 225, 575, 207, 592, 181, 577, 154)
  fill(
    498,
    194,
    503,
    228,
    528,
    254,
    539,
    258,
    553,
    270,
    573,
    272,
    583,
    269,
    566,
    262,
    557,
    254,
    565,
    249,
    562,
    245,
    544,
    245,
    531,
    227,
    530,
    194,
  )
  layer(138, black)
  fill(588, 79, 603, 72, 614, 71, 609, 67, 587, 74)
  fill(593, 88, 615, 79, 605, 80)
  fill(594, 47, 594, 64, 601, 39)
  fill(522, 251, 535, 244, 540, 237, 537, 232, 531, 241, 519, 247)
  fill(507, 231, 524, 225, 534, 215, 528, 215, 521, 223)
  fill(533, 224, 565, 203, 584, 176, 568, 164, 526, 196)
  fill(
    473,
    146,
    503,
    209,
    522,
    214,
    574,
    191,
    614,
    161,
    642,
    149,
    642,
    124,
    611,
    95,
    569,
    104,
    547,
    116,
    517,
    113,
  )

  // Torso and foreshortened second leg.
  layer(140, bone)
  fill(
    478,
    154,
    509,
    208,
    527,
    206,
    566,
    190,
    613,
    154,
    646,
    141,
    654,
    126,
    657,
    93,
    670,
    70,
    671,
    47,
    666,
    39,
    650,
    50,
    631,
    77,
    624,
    95,
    612,
    113,
    583,
    115,
    557,
    125,
    526,
    122,
  )
  layer(142, black)
  fill(550, 198, 557, 186, 555, 157, 545, 132, 532, 123, 544, 144, 551, 170)
  fill(562, 191, 567, 180, 565, 156, 554, 132, 547, 128, 559, 150, 564, 170)
  fill(573, 181, 588, 169, 583, 153, 569, 162)
  fill(570, 128, 583, 147, 592, 172, 593, 159, 585, 142)
  fill(588, 121, 603, 139, 608, 155, 609, 144, 599, 126)
  fill(603, 109, 624, 124, 646, 128, 622, 120, 612, 109)
  fill(624, 94, 635, 103, 655, 110, 635, 99)
  fill(628, 82, 644, 90, 660, 94, 661, 88, 645, 86, 631, 78)
  fill(640, 77, 649, 71, 668, 41, 658, 49, 647, 68)
  fill(490, 154, 508, 198, 534, 193, 546, 178, 541, 151, 513, 110)

  // Near arm drifts back towards the tether.
  layer(144, bone)
  oval(578, 167, 4)
  fill(
    498,
    165,
    514,
    192,
    533,
    188,
    541,
    176,
    536,
    155,
    517,
    119,
    500,
    104,
    478,
    99,
    454,
    106,
    438,
    104,
    423,
    111,
    424,
    115,
    438,
    116,
    429,
    123,
    433,
    126,
    451,
    119,
    485,
    126,
  )
  layer(146, black)
  oval(527, 179, 4)
  fill(502, 158, 518, 172, 527, 187, 525, 176, 516, 165)
  fill(501, 139, 515, 139, 531, 129, 528, 125, 515, 136)
  fill(495, 134, 509, 132, 516, 124, 506, 130)
  fill(479, 109, 489, 121, 503, 121, 491, 118)
  fill(461, 98, 463, 116, 468, 126, 473, 126, 468, 115, 466, 98)
  fill(450, 107, 453, 120, 455, 113)

  // Dark elliptical visor: no face, just the reflection of another sky.
  oval(465, 182, 55, 51, 0.45)
  layer(148, bone)
  oval(465, 182, 51, 47, 0.45)
  layer(150, black)
  oval(453, 178, 37, 32, -0.5)
  oval(501, 193, 10, 14, -0.3)
  fill(465, 139, 485, 147, 501, 167, 505, 178, 502, 161, 488, 145)
  layer(152, bone)
  oval(501, 193, 6, 10, -0.3)
  flare(445, 185, 10)
  oval(459, 174, 2)
  oval(436, 168, 2)
  fill(445, 205, 463, 201, 478, 188, 482, 176, 470, 190, 461, 197)
}
