import * as T from 'three'
import { boxes } from './cutaway.js'
import { canonicalRoute, routeColor, routeInk } from './metro-routes.js'

const sides = [-1, 1]
const railHeight = 3.71
const enamel = 0xfffef1,
  steel = 0xb6ccd5,
  rubber = 0x253640

// A seated sightline goes through a real opening, including when looking back
// over your shoulder. No tinted polygons between the passenger and the station.
function bay(box, z, span, seats) {
  box(1.42, z, 1.9, 0.08, span, 0.8, enamel)
  box(1.4, z, 2.3, 0.14, span, 0.05, rubber)
  box(1.35, z, 2.285, 0.12, span, 0.046, steel)
  box(1.4, z, 3.535, 0.14, span, 0.05, rubber)
  for (const end of sides) {
    const edge = z + (end * span) / 2
    box(1.42, edge - end * 0.08, 2.92, 0.08, 0.16, 1.24, enamel)
    box(1.4, edge - end * 0.16, 2.92, 0.14, 0.052, 1.2, rubber)
    box(1.36, edge - end * 0.12, 2.92, 0.07, 0.036, 1.24, steel)

    // Seat end rail and polished stanchion. Keep the center of the bay clear.
    const pole = edge - end * 0.065
    box(1.07, pole, 2.14, 0.59, 0.037, 0.038, 0xe4f3f3)
    box(1.07, pole, 1.89, 0.59, 0.037, 0.038, steel)
    box(0.78, pole, 2.72, 0.043, 0.043, 2.44, 0x8299a8)
    box(0.757, pole, 2.72, 0.008, 0.017, 2.44, 0xffffff)
    for (const h of [1.54, railHeight, 3.92]) box(0.78, pole, h, 0.075, 0.075, 0.08, steel)
  }

  // Moulded bench with a rolled front edge and recessed toe space.
  const width = span - 0.19
  box(1.11, z, 1.503, 0.68, span, 0.006, 0x232e3c)
  box(1.2, z, 1.67, 0.38, width, 0.34, 0x687f90)
  box(1.1, z, 1.84, 0.56, width, 0.08, 0x194a7b)
  box(1.09, z, 1.91, 0.59, width, 0.09, 0x449bea)
  box(1.31, z, 2.08, 0.115, width, 0.35, 0x5aaeff)
  box(1.314, z, 2.25, 0.095, width, 0.024, 0x97d6ff)
  box(1.25, z, 1.985, 0.08, width, 0.06, 0x368ae6)
  for (let i = 1; i < seats; i++) {
    const joint = z + width * (i / seats - 0.5)
    box(1.02, joint, 1.955, 0.45, 0.014, 0.01, 0x77bffa)
    box(1.251, joint, 2.127, 0.012, 0.014, 0.224, 0x80c6ff)
  }
}

function doors(box, z) {
  box(1.42, z, 1.905, 0.08, 1.42, 0.81, steel)
  box(1.42, z, 3.43, 0.08, 1.42, 0.26, steel)
  box(1.37, z, 1.61, 0.03, 1.4, 0.19, 0x8396a3)
  box(1.27, z, 1.512, 0.25, 1.42, 0.024, 0x98a7ac)
  for (const x of [1.21, 1.25, 1.29]) box(x, z, 1.524, 0.012, 1.39, 0.004, 0x576671)
  box(1.16, z, 1.526, 0.03, 1.4, 0.008, 0xffc35b)
  for (const end of sides) {
    const pane = z + end * 0.355
    for (const h of [2.31, 3.3]) box(1.4, pane, h, 0.12, 0.5, 0.04, rubber)
    for (const edge of sides) {
      box(1.42, pane + edge * 0.3, 2.805, 0.08, 0.11, 0.99, steel)
      box(1.4, pane + edge * 0.25, 2.805, 0.12, 0.04, 0.99, rubber)
    }
    box(1.355, z + end * 0.689, 2.53, 0.07, 0.042, 2.06, 0x566b7b)
    box(1.345, z + end * 0.049, 2.11, 0.086, 0.029, 0.22, 0xeef4ee)
  }
  box(1.37, z, 2.53, 0.08, 0.04, 2.06, rubber)
  box(1.26, z, 3.575, 0.08, 1.42, 0.039, rubber)
  box(1.246, z, 3.65, 0.048, 0.22, 0.048, 0xffb650)
}

function body(box) {
  box(0, 0, 1.42, 2.92, 15.4, 0.16, 0x414f61)
  box(0, 0, 4, 2.92, 15.4, 0.1, enamel)
  box(0, 0, 3.94, 0.54, 15.3, 0.06, steel)
  for (const side of sides) {
    const wall = (x, ...args) => box(x * side, ...args)
    wall(1.36, 0, 3.755, 0.2, 15.4, 0.41, enamel)
    wall(1.2, 0, 3.94, 0.28, 15.36, 0.06, steel)
    wall(0.78, 0, railHeight, 0.038, 15.2, 0.038, 0xe6f4ff)
    wall(0.61, 0, 3.9, 0.39, 15.3, 0.1, 0x92aabc)
    for (let i = -3; i <= 3; i++) {
      wall(0.61, i * 2.18, 3.849, 0.32, 2.12, 0.036, 0xfffadc)
      wall(0.29, i * 2.18, 3.91, 0.046, 2.08, 0.05, 0x546777)
    }
    bay(wall, 0, 3.42, 7)
    wall(1.262, 0, 3.727, 0.048, 1.62, 0.348, rubber)
    for (const end of sides) {
      bay(wall, end * 4.56, 2.86, 6)
      doors(wall, end * 2.42)
      doors(wall, end * 6.7)
      wall(1.42, end * 7.555, 2.53, 0.08, 0.29, 2.06, enamel)
      for (let i = 0; i < 4; i++) wall(1.25, end * 4.56, 3.66 + i * 0.046, 0.03, 1.95, 0.022, 0x698393)
    }

    // Closed inter-car doors and window gaskets at either end of the aisle.
    box(0, side * 7.65, 2.73, 2.8, 0.1, 2.46, enamel)
    box(0, side * 7.58, 2.53, 0.95, 0.08, 2.06, rubber)
    box(0, side * 7.53, 2.53, 0.88, 0.04, 2.02, steel)
    box(0, side * 7.49, 2.81, 0.63, 0.05, 0.92, 0x14232c)
    box(0.25, side * 7.48, 2.28, 0.21, 0.08, 0.042, 0xf1fffc)
  }
}

// Both trip panels share a single texture, repainted only at boarding.
export function rideCar(group) {
  const batch = boxes(group, 560)
  batch.reset()
  body(batch.frame({ x: 0, y: 0, z: 0, dx: 0, dz: 1 }))
  batch.commit()

  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 200
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const panels = new T.InstancedMesh(
    new T.PlaneGeometry(1.55, 0.302),
    new T.MeshBasicMaterial({ map: texture }),
    2,
  )
  panels.layers.set(2)
  group.add(panels)
  for (const side of sides) {
    const matrix = new T.Matrix4().makeRotationY((-side * Math.PI) / 2)
    panels.setMatrixAt(side > 0 ? 0 : 1, matrix.setPosition(side * 1.234, 3.727, 0))
  }

  const ctx = sheet.getContext('2d')
  return (route, from, to) => {
    ctx.fillStyle = '#0b141b'
    ctx.fillRect(0, 0, sheet.width, sheet.height)
    ctx.fillStyle = routeColor(route)
    ctx.beginPath()
    ctx.arc(104, 100, 81, 0, 2 * Math.PI)
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.fillStyle = routeInk(route)
    ctx.font = 'bold 120px Inter, sans-serif'
    ctx.fillText(canonicalRoute(route), 104, 144)
    ctx.textAlign = 'left'
    for (const [label, stop, y] of [
      ['FROM', from, 79],
      ['TO', to, 164],
    ]) {
      ctx.fillStyle = '#91a8b9'
      ctx.font = 'bold 36px Inter, sans-serif'
      ctx.fillText(label, 216, y - 4)
      ctx.fillStyle = label === 'TO' ? '#ffbf50' : '#faf8ec'
      ctx.font = 'bold 70px Inter, sans-serif'
      ctx.fillText(stop.name, 353, y, 648)
    }
    texture.needsUpdate = true
  }
}
