import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { bars } from '../../kit/bars.js'
import { lettering } from '../../lettering.js'

const brick = 0x843c2e, mortar = 0x633830, bronze = 0x312a29
const pale = 0xd9dbd1, aluminum = 0xa4a8a0, glass = 0x355055

// The last four lights have about half the pitch of the first ten.
function ribbon(f) {
  const { box, face } = f
  const posts = Array.from({ length: 11 }, (_, i) => 3.64 + 1.812 * i)
  posts.push(22.73, 23.67, 24.60, 25.62)
  const rails = [0.64, 1.275, 1.91, 2.55, 3.19]
  for (const x of posts) box(x - 0.023, rails[0], -0.089, x + 0.023, rails[4], 0.011, bronze)
  for (let i = 1; i < posts.length; i++) {
    const x = posts[i - 1], r = posts[i]
    for (let j = 0; j < 4; j++) {
      panel(f, x, rails[j], r, rails[j + 1], -0.074,
        j === 3 || i > 10 ? 0x4a5a5a : glass, (i + j) % 3 ? 9.25 : 9.375)
    }
  }
  // Pale left jamb beside the dark first post; rails turn the far corner.
  box(3.545, rails[0], -0.1, 3.614, rails[4], 0.062, pale)
  for (const z of [-1.46, -0.74]) {
    face([[25.56, rails[0], z], [25.56, rails[0], z + 0.72],
      [25.56, rails[4], z + 0.72], [25.56, rails[4], z]], glass, 9.25)
    box(25.54, rails[0], z, 25.62, rails[4], z + 0.05, bronze)
  }
  for (const y of rails) {
    box(3.6, y - 0.036, -0.13, 25.677, y + 0.036, 0.079, pale)
    box(25.52, y - 0.036, -1.49, 25.677, y + 0.036, -0.13, aluminum)
  }
}

function front(f) {
  const { box } = f
  box(0, -0.7, -1.61, 25.52, 4.94, -0.19, mortar)
  box(0, -0.7, -0.22, 3.6, 4.94, 0, brick)
  box(3.6, -0.7, -1.49, 25.62, 0.64, 0, mortar)
  box(3.6, 3.19, -1.49, 25.62, 4.94, 0, brick)
  for (let y = 0.09; y < 4.93; y += 0.077) {
    panel(f, 0, y, y > 0.64 && y < 3.19 ? 3.59 : 25.62, y + 0.009, 0.012, mortar)
  }
  box(0, 4.94, -0.62, 25.68, 5.08, 0.07, pale)
  box(0.43, 1.51, -0.02, 1.27, 4.97, 0.084, aluminum)
  box(0.55, 2.09, 0.072, 0.99, 2.25, 0.224, bronze)
  ribbon(f)
  lettering(f, 'THE NEW YORK PUBLIC LIBRARY', 21.905, 4.20, 0.049, 6.83, 0.248, pale, 0.84)
  lettering(f, 'JEROME PARK BRANCH', 23.81, 3.89, 0.049, 2.96, 0.156, pale, 0.84)
}

function doors(f) {
  // The clear panes are only about three quarters of each leaf's width.
  // Stop the meeting stiles short of one another to leave a dark joint.
  for (const x of [26.06, 27.10]) {
    const l = x + 0.016, r = x + 1.024
    panel(f, l, 0.026, r, 2.266, -1.488, 0x243438, 9.375)
    sashFrame(f, l, 0.19, r, 2.16, {
      stiles: [0.098, -1.49, -1.327, pale],
      rails: [0.058, -1.49, -1.316, pale], at: [1.045], inset: 0.098,
    })
    trimBands(f, l, r, [
      [0.026, 0.19, 0, -1.49, -1.32, aluminum],
      [2.16, 2.266, 0, -1.49, -1.32, pale],
    ])
    // Dark glazing stops sit back from the metal face of the door.
    sashFrame(f, l + 0.098, 0.19, r - 0.098, 2.16, {
      stiles: [0.024, -1.49, -1.42, bronze],
      rails: [0.024, -1.49, -1.42, bronze], at: [0.19, 2.136], inset: 0.024,
    })
    const pull = x < 27 ? r - 0.055 : l + 0.055
    f.box(pull - 0.016, 0.91, -1.255, pull + 0.016, 1.24, -1.22, bronze)
    for (const y of [0.91, 1.21]) f.box(pull - 0.015, y, -1.33, pull + 0.015, y + 0.03, -1.254, bronze)
  }
}

function portal(f) {
  const { box } = f
  // Double doors, sidelights and two full-height panes above the leaves.
  box(25.53, -0.7, -1.7, 28.67, 6.8, -1.52, bronze)
  box(25.54, -0.35, -1.51, 28.71, 0.026, 0.09, aluminum)
  for (const x of [25.63, 26.06, 28.14, 28.57]) {
    box(x - 0.031, 0, -1.515, x + 0.031, 4.73, -1.37, pale)
  }
  box(27.069, 2.31, -1.515, 27.131, 4.73, -1.37, pale)
  for (const [l, r] of [[25.63, 26.06], [28.14, 28.57]]) {
    panel(f, l, 0.026, r, 4.72, -1.488, 0x3e4b49, 9.375)
  }
  panel(f, 26.06, 2.31, 28.14, 4.72, -1.488, 0x596967, 9.375)
  for (const y of [2.31, 4.73]) box(25.58, y - 0.044, -1.51, 28.62, y + 0.044, -1.331, aluminum)
  doors(f)
  box(28.49, -0.69, -1.72, 28.75, 7.205, 0.034, pale)
  box(25.38, 4.91, -1.8, 25.64, 7.205, 0.029, pale)
  // Divided dark strip behind the canopy, below a pale lip and ribbed soffit.
  box(25.38, 4.73, -1.83, 28.49, 5.53, -1.405, aluminum)
  panel(f, 25.63, 5.53, 28.5, 6.5, -1.485, 0x354543, 9.375)
  box(27.035, 5.53, -1.51, 27.095, 6.5, -1.38, bronze)
  box(25.63, 6.5, -1.52, 28.5, 6.86, -1.274, aluminum)
  box(25.34, 6.848, -1.66, 28.76, 7.205, 0.072, pale)
  box(25.63, 6.824, -1.31, 28.5, 6.85, -0.09, bronze)
  bars(f, { x: 25.72, count: 17, pitch: 0.168 }, [[0.018, 6.747, 6.84, -1.31, -0.119, aluminum]])
  box(25.58, 6.732, -0.146, 28.54, 6.85, 0.016, pale)
  // Set the first transverse beam back to expose the green underside at the nose.
  box(24.62, 5.43, -1.465, 28.54, 5.512, 1.82, 0x98b6b2)
  for (const x of [24.59, 28.43]) box(x, 5.236, -1.41, x + 0.146, 5.75, 1.87, pale)
  for (const z of [-1.31, -0.51, 0.29, 1.09]) {
    box(24.56, 5.294, z - 0.103, 28.58, 5.541, z, pale)
  }
  trimBands(f, 24.542, 28.613, [
    [5.456, 5.526, -0.06, 1.756, 1.922, bronze],
    [5.526, 5.773, 0, 1.787, 1.949, aluminum],
    [5.773, 5.84, -0.114, 1.73, 1.9, pale],
  ])
}

export function draw(m, { ring: [a, b, c, d] }) {
  const f = rowFrame(m, a, b, -0.68)
  const { box, face, length: w } = f
  front(f)
  portal(f)
  for (const side of [rowFrame(m, b, c, -0.68), rowFrame(m, c, d, -0.68), rowFrame(m, d, a, -0.68)]) {
    side.box(0, -0.72, -0.26, side.length, 4.93, 0, brick)
    side.box(0, 4.93, -0.39, side.length, 5.062, 0.027, aluminum)
  }
  face([[0, 4.74, -0.39], [w, 4.74, -0.39], [28.625, 4.74, -27.343], [0.299, 4.74, -27.443]], 0x8f8980, 5)
  // Laser returns trace a high strip behind the doorway with a wider middle section.
  box(25.48, 4.68, -27.31, 28.62, 7.205, -1.51, brick)
  box(22.08, 4.68, -22.98, 25.51, 7.185, -13.18, brick)
  box(25.44, 7.079, -27.33, 28.657, 7.212, -1.508, pale)
  box(22.04, 7.06, -23.02, 25.48, 7.191, -13.13, pale)
}
