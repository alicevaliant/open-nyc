import * as THREE from 'three'

const ink = 0x132039,
  slate = 0x30405c,
  black = 0x0b1223
const orange = 0xff521b,
  red = 0xd62a12,
  sun = 0xffac22,
  cream = 0xfff3d6
const { sin, cos, max, min } = Math
const { lerp, damp, clamp } = THREE.MathUtils

function joint(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group()
  parent.add(node)
  node.position.set(x, y, z)
  return node
}

// Loft chamfered sections of clothing. Each ring is [height, width, depth, z offset].
function sculpt(node, material, draw) {
  const positions = [],
    colors = []
  const tint = new THREE.Color()
  function tri(c, a, b, d) {
    positions.push(...a, ...b, ...d)
    tint.setHex(c)
    for (let i = 0; i < 3; ++i) colors.push(tint.r, tint.g, tint.b)
  }
  function quad(c, a, b, d, e) {
    tri(c, a, b, d)
    tri(c, a, d, e)
  }
  function loft(c, sections, x = 0, cut = 0.58) {
    let last
    for (const [y, w, d, z = 0] of sections) {
      const ring = [
        [cut, 1],
        [-cut, 1],
        [-1, cut],
        [-1, -cut],
        [-cut, -1],
        [cut, -1],
        [1, -cut],
        [1, cut],
      ].map(([i, k]) => [x + (i * w) / 2, y, z + (k * d) / 2])
      for (let i = 0; i < 8; ++i) {
        const j = (i + 1) % 8
        if (last) quad(c, last[i], ring[i], ring[j], last[j])
        else tri(c, [x, y, z], ring[i], ring[j])
      }
      last = ring
    }
    for (let i = 1; i < 7; ++i) tri(c, last[0], last[i + 1], last[i])
  }
  draw(loft, tri, quad)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  node.add(new THREE.Mesh(geo, material))
}

function kite(wing, material) {
  // Stations along the span: leading spar, raised crease, trailing edge.
  // Duplicated color boundaries across the strips keep stripes crisp at oblique angles.
  const rows = [
    [0, 0, 0, -0.23, 0.09, -0.65, 0],
    [0.77, 0.26, 0.1, -0.18, 0.23, -1.18, 0.02],
    [1.42, 0.21, 0.2, -0.26, 0.31, -0.92, 0.07],
    [1.89, 0.11, 0.23, -0.36, 0.34, -0.75, 0.13],
    [2.01, 0.08, 0.24, -0.38, 0.35, -0.78, 0.14],
    [2.39, -0.04, 0.27, -0.47, 0.37, -0.87, 0.19],
    [2.52, -0.09, 0.29, -0.5, 0.38, -0.9, 0.22],
    [2.69, -0.17, 0.32, -0.54, 0.4, -0.94, 0.29],
    [2.95, -0.32, 0.46, -0.6, 0.48, -1.02, 0.53],
  ]
  const bands = [orange, orange, orange, ink, cream, ink, orange, red]
  const stations = rows.map(([x, y, z, h, k, b, t]) => [
    [x, y, z],
    [x, lerp(y, h, 0.18), lerp(z, k, 0.18)],
    [x, h, k],
    [x, lerp(b, h, 0.09), lerp(t, k, 0.09)],
    [x, b, t],
  ])
  sculpt(wing, material, (_, tri, quad) => {
    bands.forEach((color, i) => {
      const a = stations[i],
        b = stations[i + 1]
      const underside = i < 3 ? red : color
      const strips = [ink, color, underside, ink]
      strips.forEach((c, j) => quad(c, a[j], a[j + 1], b[j + 1], b[j]))
    })
    const a = stations.at(-1),
      tip = [3.08, -1.09, 0.72]
    for (let i = 0; i < 4; ++i) tri(i ? orange : ink, a[i], a[i + 1], tip)
    // Laminated ivory dart on the inner membrane.
    tri(cream, [0.33, -0.22, 0.17], [1.78, -0.41, 0.35], [0.78, -0.47, 0.19])
    tri(cream, [0.78, -0.55, 0.175], [1.4, -0.49, 0.277], [0.81, -0.71, 0.15])
  })
  return joint(wing, 3.08, -1.09, 0.72)
}

export function createRider() {
  const root = new THREE.Group()
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const hips = joint(root),
    chest = joint(hips),
    head = joint(chest, 0, 0.65, -0.04)
  sculpt(chest, material, (loft, tri) => {
    loft(ink, [
      [-0.1, 0.38, 0.26],
      [0.12, 0.45, 0.31],
    ])
    loft(red, [
      [0.02, 0.46, 0.36],
      [0.12, 0.49, 0.37],
    ])
    loft(orange, [
      [0.09, 0.49, 0.37],
      [0.22, 0.44, 0.34],
      [0.5, 0.59, 0.39],
      [0.61, 0.49, 0.33],
      [0.65, 0.31, 0.28],
    ])
    for (const s of [-1, 1]) {
      loft(
        ink,
        [
          [0.17, 0.07, 0.3],
          [0.5, 0.085, 0.42],
          [0.64, 0.08, 0.23],
        ],
        s * 0.17,
      )
      loft(
        cream,
        [
          [0.38, 0.09, 0.412],
          [0.43, 0.09, 0.43],
        ],
        s * 0.17,
      )
    }
    // Courier pack, flap and paper-plane patch.
    loft(
      black,
      [
        [0.1, 0.34, 0.18, 0.22],
        [0.17, 0.41, 0.24, 0.22],
        [0.53, 0.41, 0.24, 0.22],
        [0.59, 0.34, 0.19, 0.22],
      ],
      0,
      0.78,
    )
    loft(
      slate,
      [
        [0.37, 0.423, 0.25, 0.225],
        [0.54, 0.425, 0.26, 0.22],
        [0.58, 0.36, 0.22, 0.22],
      ],
      0,
      0.78,
    )
    loft(orange, [
      [0.17, 0.42, 0.26, 0.217],
      [0.21, 0.42, 0.26, 0.217],
    ])
    for (const s of [-1, 1])
      tri(cream, [0, 0.53, 0.36], [s * 0.132, 0.29, 0.36], [s * 0.019, 0.34, 0.36])
    loft(sun, [
      [0.57, 0.31, 0.35],
      [0.64, 0.46, 0.43],
      [0.71, 0.39, 0.42],
    ])
  })
  sculpt(head, material, (loft) => {
    loft(ink, [
      [0, 0.28, 0.28, -0.045],
      [0.15, 0.4, 0.41],
      [0.29, 0.39, 0.4],
    ])
    loft(black, [
      [0.072, 0.3, 0.32, -0.075],
      [0.15, 0.41, 0.41, -0.064],
      [0.22, 0.4, 0.41, -0.052],
    ])
    loft(orange, [
      [0.117, 0.42, 0.36, 0.045],
      [0.221, 0.45, 0.5],
      [0.31, 0.38, 0.42],
      [0.37, 0.22, 0.27],
    ])
    loft(
      cream,
      [
        [0.12, 0.075, 0.03, 0.22],
        [0.22, 0.075, 0.516],
        [0.314, 0.075, 0.43],
        [0.376, 0.07, 0.275],
      ],
      0,
      0.93,
    )
    for (const s of [-1, 1])
      loft(
        slate,
        [
          [0.072, 0.06, 0.12],
          [0.2, 0.072, 0.16],
        ],
        s * 0.206,
      )
  })
  const limbs = [-1, 1].map((s) => {
    const thigh = joint(hips, s * 0.118),
      shin = joint(thigh, 0, -0.44),
      shoe = joint(shin, 0, -0.44)
    const arm = joint(chest, s * 0.286, 0.51),
      forearm = joint(arm, 0, -0.32)
    sculpt(thigh, material, (loft) => {
      loft(ink, [
        [-0.48, 0.16, 0.18],
        [-0.27, 0.227, 0.25],
        [-0.04, 0.233, 0.272],
        [0.04, 0.19, 0.2],
      ])
      loft(slate, [
        [-0.32, 0.23, 0.25],
        [-0.248, 0.235, 0.26],
      ])
    })
    sculpt(shin, material, (loft) => {
      loft(ink, [
        [-0.44, 0.14, 0.15],
        [-0.14, 0.2, 0.225, 0.016],
        [0.045, 0.176, 0.178],
      ])
      loft(cream, [
        [-0.36, 0.17, 0.185],
        [-0.305, 0.18, 0.196],
      ])
    })
    sculpt(shoe, material, (loft) => {
      loft(cream, [
        [-0.134, 0.19, 0.35, -0.072],
        [-0.082, 0.207, 0.37, -0.075],
      ])
      loft(orange, [
        [-0.087, 0.21, 0.37, -0.075],
        [-0.02, 0.2, 0.36, -0.075],
        [0.038, 0.185, 0.2],
        [0.091, 0.165, 0.177],
      ])
      loft(black, [
        [-0.14, 0.177, 0.31, -0.07],
        [-0.132, 0.19, 0.35, -0.072],
      ])
    })
    sculpt(arm, material, (loft) => {
      loft(orange, [
        [-0.37, 0.15, 0.16],
        [-0.23, 0.204, 0.218],
        [0.01, 0.222, 0.251],
        [0.091, 0.148, 0.18],
      ])
      loft(cream, [
        [-0.2, 0.217, 0.237],
        [-0.087, 0.226, 0.25],
      ])
    })
    sculpt(forearm, material, (loft) => {
      loft(red, [
        [-0.27, 0.127, 0.134],
        [-0.09, 0.19, 0.202],
        [0.04, 0.165, 0.18],
      ])
      loft(orange, [
        [-0.207, 0.169, 0.177],
        [-0.056, 0.194, 0.21],
      ])
      loft(ink, [
        [-0.43, 0.097, 0.12, -0.027],
        [-0.34, 0.139, 0.15],
        [-0.24, 0.151, 0.158],
      ])
      loft(sun, [
        [-0.269, 0.154, 0.16],
        [-0.222, 0.163, 0.171],
      ])
    })
    const wing = joint(chest, s * 0.107, 0.48, 0.238)
    const tip = kite(wing, material)
    return { s, thigh, shin, shoe, arm, forearm, wing, tip }
  })

  const scarf = joint(chest, -0.1, 0.65, 0.16)
  sculpt(scarf, material, (_, tri, quad) => {
    const a = [0, 0, 0],
      b = [-0.09, 0, 0],
      c = [-0.24, -0.28, 0.23],
      d = [-0.11, -0.31, 0.265]
    const e = [-0.23, -0.66, 0.32],
      f = [-0.39, -0.6, 0.32]
    quad(sun, a, b, c, d)
    quad(sun, c, d, e, f)
    tri(sun, f, e, [-0.42, -0.82, 0.29])
  })

  const walkSpeed = 2.7,
    strideLength = 1.6,
    walkSupport = 0.52,
    sole = 0.14
  let stride = 0,
    drive = 0,
    sprint = 0,
    air = 0,
    open = 0,
    landing = 1,
    landingForce = 0,
    lastVy = 0,
    wasGrounded = true
  function pose({
    dt,
    time,
    grounded,
    gliding,
    speed: velocity,
    vy,
    turn,
    clearance = Infinity,
    flare = 0,
  }) {
    const speed = Math.abs(velocity)
    drive = damp(drive, grounded ? min(speed / walkSpeed, 1) : 0, 12, dt)
    sprint = damp(sprint, grounded ? clamp((speed - walkSpeed) / 8.3, 0, 1) : 0, 10, dt)
    air = damp(air, grounded ? 0 : 1, 19, dt)
    open = damp(open, gliding ? 1 : 0, gliding ? 10 : 15, dt)
    if (grounded) stride = (stride + dt * clamp(velocity / strideLength, -2.85, 2.85) + 1) % 1
    if (grounded && !wasGrounded) {
      landing = 0
      landingForce = clamp(-lastVy / 28, 0.22, 1)
    }
    wasGrounded = grounded
    lastVy = vy
    landing = grounded ? min(1, landing + dt * 3.2) : 1
    const recover = 1 - landing
    const impact = landingForce * 12.2 * landing * recover ** 4
    const rush = clamp(vy / 32, 0, 1)
    const push = rush * (1 - air)
    const dive = clamp(-vy / 24, 0, 1)
    const approach = grounded ? 1 : vy < 0 ? clamp(1 - clearance / max(2.5, -vy * 0.21), 0, 1) : 0
    const tuck = clamp((-vy - 5) / 31, 0, 1) * (1 - approach)
    const sweep = clamp((speed - 48) / 38, 0, 1)
    const brake = clamp((30 - speed) / 16, 0, 1)
    const angle = 2 * Math.PI * stride
    const bob = sin(time * 2.8)
    const weight = 0.5 - 0.5 * cos(2 * angle)
    const height =
      lerp(0.85, 0.753 - 0.045 * sprint + 0.065 * weight, drive) + 0.007 * bob - 0.23 * impact
    // Boot contact returns as soon as the root meets the roof; the torso and fabric
    // can still be coming out of the flight pose.
    const legAir = air * (1 - approach),
      legOpen = lerp(tuck, 1 - 0.45 * brake, open) * (1 - approach)
    hips.position.y = lerp(height + sole, 0.98, legAir) + 0.08 * push
    const twist = -drive * cos(angle + 0.15)
    // Roll about the hips rather than the feet. Level out before the inside
    // wing touches down, keeping the boot contact solver vertical on foot.
    const bank = turn * open * (1 - approach)
    hips.rotation.z = grounded ? 0 : -0.45 * bank - 0.08 * turn * air * (1 - open)
    chest.rotation.set(
      lerp(
        -0.045 - 0.1 * drive - 0.19 * sprint - 0.49 * impact - 0.12 * air - 0.42 * push - 1.56 * tuck,
        -1.23 - 0.16 * sweep + 0.34 * brake + 0.26 * flare + 0.56 * approach,
        open,
      ),
      -0.16 * twist - 0.14 * turn + 0.29 * bank,
      -0.12 * turn + 0.2 * bank + twist * 0.035,
      'YXZ',
    )
    head.position.z = -0.04 + 0.115 * open
    head.rotation.set(-0.66 * chest.rotation.x + bob * 0.025, -turn * 0.32 + 0.09 * twist, 0.07 * bank)
    const wind = clamp(speed / 35, 0, 1)
    const flutter = sin(8 * time) * (0.025 + 0.08 * wind) + sin(13 * time + 1) * 0.038 * open
    scarf.rotation.set(
      lerp(-0.21 * drive - 0.37 * sprint - 0.29 * air, 0.15 - 0.22 * dive, open) + flutter,
      -turn * (0.16 + 0.21 * wind) + 0.12 * sin(5 * time) * (0.3 + 0.7 * wind),
      0.06 * bank + flutter * 0.34,
    )
    const support = lerp(walkSupport, 0.41, sprint)
    const halfStep = drive * lerp(strideLength * walkSupport * 0.5, 0.49, sprint)
    const swingHeight = drive * (0.17 + 0.19 * sprint)
    const wingFlutter = sin(6 * time) * (0.014 + 0.012 * dive + 0.013 * sweep) * open
    const wingSweep = 0.99 * (1 - open) + open * (0.27 * sweep - 0.09 * brake)
    const flex = open * (0.45 * (1 - open) + 0.09 * flare)
    for (const { s, thigh, shin, shoe, arm, forearm, wing } of limbs) {
      const phase = (stride + (s > 0 ? 0.5 : 0)) % 1
      let forward, lift, pitch
      if (phase < support) {
        const p = phase / support
        const heel = max(0, 1 - p * 5),
          toe = max(0, (p - 0.74) / 0.26)
        forward = halfStep * (1 - 2 * p)
        lift = 0
        pitch = 0.2 * heel ** 2 * (3 - 2 * heel) - 0.34 * toe ** 2 * (3 - 2 * toe)
      } else {
        const t = (phase - support) / (1 - support)
        const arch = 4 * t * (1 - t)
        // Match the backward contact velocity at both ends of the swing.
        const sweep = t * t * (3 - 2 * t)
        const carry = ((2 * (1 - support)) / support) * t * (1 - t) * (1 - 2 * t)
        forward = halfStep * (2 * sweep - 1 - carry)
        lift = swingHeight * arch * arch
        pitch = lerp(-0.34, 0.2, sweep) - 0.12 * arch * arch
      }
      pitch *= drive
      // Rock on the heel/toe instead of pivoting through the roof. These are the
      // black tread and cream midsole extents on the two lowest shoe rings.
      const lean = sin(pitch),
        level = cos(pitch)
      const contact = max(
        sole * level + lean * (pitch > 0 ? 0.085 : -0.225),
        0.134 * level + lean * (pitch > 0 ? 0.103 : -0.247),
      )
      const down = height + sole - contact - lift
      const bend = Math.acos(min(1, Math.hypot(forward, down) / 0.88))
      const kneeUp = s > 0 ? 1.12 + rush * 0.3 : -0.19 - 0.35 * push
      const thighAngle = lerp(Math.atan2(forward, down) + bend, kneeUp, legAir)
      thigh.rotation.set(
        lerp(thighAngle, -1.18 + s * (0.09 + turn * 0.25), legOpen),
        0,
        s * 0.184 * legAir,
      )
      shin.rotation.x = lerp(
        lerp(-2 * bend, s > 0 ? -1.62 : -0.89 + 0.29 * push, legAir),
        -0.39,
        legOpen,
      )
      shoe.rotation.x = lerp(pitch - thigh.rotation.x - shin.rotation.x, -0.49 - 0.29 * push, legAir)
      arm.rotation.set(
        lerp(-0.13 - s * (0.47 + 0.41 * sprint) * twist + 0.51 * impact, -s * 0.97 * rush, air) *
          (1 - open) -
          0.36 * push,
        0,
        s *
          lerp(
            0.17 + 0.02 * bob + impact * 0.48,
            1.31 - rush * 0.62 + s * 0.14 * bank - 0.97 * tuck * (1 - open),
            air,
          ),
        'ZXY',
      )
      forearm.rotation.x = lerp(
        0.27 + 0.42 * drive + 0.45 * sprint + 0.24 * impact,
        0.22 + rush * 0.61,
        air,
      )
      wing.visible = open > 0.045
      wing.scale.set(s * open, open, open)
      wing.rotation.set(
        s * (wingFlutter - 0.04 * dive * open),
        0.088 * bank + s * (wingFlutter - 0.075 * dive * open - flex),
        -s * wingSweep - 0.09 * bank + s * wingFlutter,
      )
    }
  }
  function reset() {
    stride = drive = sprint = air = open = landingForce = lastVy = 0
    landing = 1
    wasGrounded = true
    pose({ dt: 0, time: 0, grounded: true, gliding: false, speed: 0, vy: 0, turn: 0 })
  }
  reset()
  return { root, pose, reset, tips: limbs.map((limb) => limb.tip) }
}
