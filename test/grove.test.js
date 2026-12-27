import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { grove } from '../src/grove.js'

const point = (x, z, height = 16) => ({ x, y: 2, z, height })
const plant = (trees) => grove(trees, new THREE.Texture(), {}).children

test('a layered stand shares a finite, outward-wound skeleton with tapered forks and root flare', () => {
  const trees = [point(0, 0), point(10, 12), point(-30, 60)]
  const [trunks, crowns, ...rest] = plant(trees)
  assert.equal(rest.length, 0)
  assert.ok(trunks.isInstancedMesh && crowns.isInstancedMesh)
  assert.equal(trunks.count, trees.length)
  assert.equal(crowns.count, trees.length * 4)
  const { index, attributes } = trunks.geometry
  assert.ok(index.count / 3 <= 140)
  const { position, normal } = attributes
  const v = (attr, i) => new THREE.Vector3().fromBufferAttribute(attr, i)
  let roots = 0,
    forks = 0
  for (let i = 0; i < position.count; i++) {
    const { x, y, z } = v(position, i)
    if (Math.abs(y) < 0.01 && Math.hypot(x, z) > 0.035) roots++
    if (y > 0.3 && Math.hypot(x, z) > 0.16) forks++
  }
  assert.ok(roots && forks)
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    const face = new THREE.Triangle(v(position, a), v(position, b), v(position, c))
    const outward = v(normal, a).add(v(normal, b)).add(v(normal, c))
    assert.ok(face.getNormal(new THREE.Vector3()).dot(outward) > 0)
  }
})

test('cell updates preserve the full stand sphere, skip unchanged cells, and restore trees after jumps', () => {
  const trees = []
  for (let x = -700; x < 700; x += 33) for (let z = -700; z < 700; z += 39) trees.push(point(x, z))
  const [trunks] = plant(trees)
  const bounds = trunks.boundingSphere.clone()
  const matrix = new THREE.Matrix4()
  for (const x of [63.99, 64, -0.01, -64, -64.01, 2000, 0]) {
    const z = -x
    trunks.userData.near({ x, z })
    const visible = new Set()
    for (let i = 0; i < trunks.count; i++) {
      trunks.getMatrixAt(i, matrix)
      const p = new THREE.Vector3().setFromMatrixPosition(matrix)
      visible.add(`${p.x}:${p.z}`)
    }
    assert.equal(visible.size, trunks.count)
    assert.ok(visible.size < trees.length / 4)
    for (const p of trees)
      if (Math.hypot(p.x - x, p.z - z) <= 175) assert.ok(visible.has(`${p.x}:${p.z}`))
    if (x === 2000) assert.equal(trunks.count, 0)
    assert.ok(trunks.boundingSphere.equals(bounds))
  }
  const { version } = trunks.instanceMatrix
  trunks.userData.near({ x: 24, z: 23 })
  assert.equal(trunks.instanceMatrix.version, version)
})

test('changing stand membership does not change a tree’s pose, palette or reduced crown', () => {
  const sapling = point(65, -223, 6)
  const [a, c] = plant([sapling])
  const [b, d] = plant([point(150, -190, 30), sapling])
  const matrix = (m, i) => {
    const value = new THREE.Matrix4()
    m.getMatrixAt(i, value)
    return value
  }
  assert.deepEqual(matrix(a, 0), matrix(b, 1))
  for (let i = 0; i < 4; i++) {
    const { elements } = matrix(c, i)
    assert.deepEqual(matrix(c, i), matrix(d, i * 2 + 1))
    assert.ok(elements[13] - elements[5] / 2 > sapling.y + 2)
    const color = new THREE.Color(),
      other = new THREE.Color()
    c.getColorAt(i, color)
    d.getColorAt(i * 2 + 1, other)
    assert.deepEqual(color, other)
  }
})

test('the distant layer keeps the tree height; lower clumps reach the forks but clear the walk', () => {
  const trees = Array.from({ length: 48 }, (_, i) => point(i * 4.3, i * 0.51, [4, 6, 16, 31][i % 4]))
  const [, crowns] = plant(trees)
  const widths = []
  const matrix = new THREE.Matrix4()
  for (const [i, { y, height }] of trees.entries()) {
    crowns.getMatrixAt(i, matrix)
    const peak = matrix.elements[13] - y
    const top = peak + matrix.elements[5] / 2
    assert.ok(top >= height && top <= 1.05 * height)
    if (height === 16) widths.push(matrix.elements[0])
    let low = peak
    for (let j = 0; j < 4; j++) {
      crowns.getMatrixAt(i + j * trees.length, matrix)
      const center = matrix.elements[13] - y
      const radius = matrix.elements[5] / 2
      assert.ok(center - radius >= 2.4 && center + radius <= top + 1e-5)
      low = Math.min(low, center)
    }
    if (height >= 16) assert.ok(peak - low > 0.18 * height)
  }
  assert.ok(Math.max(...widths) > 1.3 * Math.min(...widths))
})

test('near foliage has solid cores and fixed sprays around the forks, not view-facing planes', () => {
  const [wood] = plant([point(0, 0)])
  const leaves = wood.children[0]
  assert.ok(leaves.isInstancedMesh)
  const {
    index,
    attributes: { position, normal, uv },
  } = leaves.geometry
  assert.ok(index.count / 3 <= 600)
  const sides = new Set()
  let solid = 0,
    edge = 0
  const v = (i) => new THREE.Vector3().fromBufferAttribute(position, index.getX(i))
  for (let i = 0; i < index.count; i += 3) {
    const a = v(i),
      b = v(i + 1),
      c = v(i + 2)
    assert.ok(new THREE.Triangle(a, b, c).getArea() > 1e-6)
    assert.ok(a.y > 0.18 && a.y < 1.12 && Math.hypot(a.x, a.z) < 0.52)
    if (a.x !== 0 && a.z !== 0) sides.add(`${Math.sign(a.x)}:${Math.sign(a.z)}`)
    const j = index.getX(i)
    assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(normal, j).length() - 1) < 1e-6)
    if (uv.getX(j) < 0) solid++
    else edge++
  }
  assert.equal(sides.size, 4)
  assert.ok(solid > 0 && edge > 0)
})

test('near crowns keep the correct bark transform and tint across cell jumps and empty ranges', () => {
  const trees = [point(332, -76), point(-31, 21), point(529, 20), point(108, 0)]
  const [wood] = plant(trees),
    leaves = wood.children[0]
  const matrices = leaves.instanceMatrix.array.slice(),
    colors = leaves.instanceColor.array.slice()
  for (const x of [0, 512, 2000, -1, 335, 0]) {
    wood.userData.near({ x, z: 0 })
    if (x === 2000) assert.equal(leaves.count, 0)
    const visible = new Set()
    for (let i = 0; i < leaves.count; i++) {
      const m = leaves.instanceMatrix.array.slice(16 * i, 16 * i + 16)
      const k = trees.findIndex((t) => t.x === m[12])
      visible.add(k)
      assert.deepEqual(m, matrices.slice(16 * k, 16 * k + 16))
      assert.deepEqual(
        leaves.instanceColor.array.slice(3 * i, 3 * i + 3),
        colors.slice(3 * k, 3 * k + 3),
      )
    }
    assert.equal(visible.size, leaves.count)
    trees.forEach((p, k) => {
      if (Math.hypot(x - p.x, p.z) <= 108) assert.ok(visible.has(k))
    })
  }
})
