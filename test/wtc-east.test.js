import assert from 'node:assert/strict'
import test from 'node:test'
import { threeWTC, fourWTC } from '../src/wtc-east.js'
import { indexSurface } from '../src/surfaces.js'

const three = threeWTC()
const four = fourWTC()
const threeSurface = indexSurface(three.position, three.index)
const fourSurface = indexSurface(four.position, four.index)

function checkBatch(batch, name) {
  const { position, index, detail, tint } = batch
  assert.equal(index.length % 3, 0, `${name}: index multiple of 3`)
  assert.equal(position.length, detail.length, `${name}: position/detail aligned`)
  assert.equal(position.length, tint.length, `${name}: position/tint aligned`)
  assert.ok(position.every(Number.isFinite), `${name}: finite positions`)
  assert.ok(detail.every(Number.isFinite), `${name}: finite detail`)
  assert.ok(
    index.every((i) => i * 3 < position.length),
    `${name}: index in bounds`,
  )
  // Only glass (2), masonry (1), roof (5) and default (0) kinds.
  for (let i = 2; i < detail.length; i += 3)
    assert.ok([0, 1, 2, 5].includes(detail[i]), `${name}: kind ${detail[i]}`)
}

test('3 WTC is a single finite batch under the triangle budget', () => {
  checkBatch(three, '3 WTC')
  assert.ok(three.index.length / 3 < 14000, '3 WTC under 14k triangles')
})

test('4 WTC is a single finite batch under the triangle budget', () => {
  checkBatch(four, '4 WTC')
  assert.ok(four.index.length / 3 < 14000, '4 WTC under 14k triangles')
})

test('3 WTC tower reaches its measured 329 m and the podium fills the site', () => {
  // Tower interior (feature 9601465112 centroid).
  assert.ok(threeSurface(-636, 332) > 320, `tower height ${threeSurface(-636, 332)}`)
  assert.ok(threeSurface(-636, 332) < 335, 'tower not above crown')
  // Podium (feature 1668393812) west and north of the tower.
  assert.ok(Math.abs(threeSurface(-690, 320) - 11.3) < 1, 'podium west ~12 m')
  assert.ok(Math.abs(threeSurface(-660, 300) - 11.3) < 1, 'podium north ~12 m')
  // Outside the site footprint is empty.
  assert.equal(threeSurface(-590, 330), -Infinity, 'east of site empty')
  assert.equal(threeSurface(-710, 330), -Infinity, 'west of site empty')
})

test('4 WTC tower reaches its measured 298 m and podium + triangle fill the site', () => {
  assert.ok(fourSurface(-688, 405) > 290, `tower height ${fourSurface(-688, 405)}`)
  assert.ok(fourSurface(-688, 405) < 300, 'tower not above crown')
  // Podium (feature 2742858312) east of the tower.
  assert.ok(Math.abs(fourSurface(-650, 400) - 11.3) < 1, 'podium east ~12 m')
  // Triangle (feature 2742858290 ring 1) north-west of the tower.
  assert.ok(Math.abs(fourSurface(-710, 380) - 11.3) < 1, 'triangle ~12 m')
  assert.equal(fourSurface(-620, 400), -Infinity, 'east of site empty')
  assert.equal(fourSurface(-730, 410), -Infinity, 'west of site empty')
})

test('no coincident coplanar faces (z-fighting)', () => {
  function triNormal(a, b, c) {
    const ax = three.position[a * 3],
      ay = three.position[a * 3 + 1],
      az = three.position[a * 3 + 2]
    const bx = three.position[b * 3],
      by = three.position[b * 3 + 1],
      bz = three.position[b * 3 + 2]
    const cx = three.position[c * 3],
      cy = three.position[c * 3 + 1],
      cz = three.position[c * 3 + 2]
    const ux = bx - ax,
      uy = by - ay,
      uz = bz - az
    const vx = cx - ax,
      vy = cy - ay,
      vz = cz - az
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
  }
  for (const [batch, name] of [
    [three, '3 WTC'],
    [four, '4 WTC'],
  ]) {
    const { position, index } = batch
    const planes = new Map()
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2]
      const nm = triNormal(a, b, c)
      const len = Math.hypot(...nm)
      if (len < 1e-6) continue
      const nx = nm[0] / len,
        ny = nm[1] / len,
        nz = nm[2] / len
      const nkey = `${Math.round(nx * 1000)},${Math.round(ny * 1000)},${Math.round(nz * 1000)}`
      const ax = position[a * 3],
        ay = position[a * 3 + 1],
        az = position[a * 3 + 2]
      const d = Math.round((nx * ax + ny * ay + nz * az) * 1000)
      const key = `${nkey}|${d}`
      if (!planes.has(key)) planes.set(key, [])
      planes.get(key).push(i / 3)
    }
    for (const tris of planes.values()) {
      if (tris.length < 2) continue
      for (let i = 0; i < tris.length; i++)
        for (let j = i + 1; j < tris.length; j++) {
          const t1 = tris[i],
            t2 = tris[j]
          const v1 = new Set([index[t1 * 3], index[t1 * 3 + 1], index[t1 * 3 + 2]])
          const v2 = [index[t2 * 3], index[t2 * 3 + 1], index[t2 * 3 + 2]]
          if (v2.some((v) => v1.has(v))) continue
          const a1 = index[t1 * 3],
            b1 = index[t1 * 3 + 1],
            c1 = index[t1 * 3 + 2]
          const a2 = index[t2 * 3],
            b2 = index[t2 * 3 + 1],
            c2 = index[t2 * 3 + 2]
          const cx1 = (position[a1 * 3] + position[b1 * 3] + position[c1 * 3]) / 3
          const cy1 = (position[a1 * 3 + 1] + position[b1 * 3 + 1] + position[c1 * 3 + 1]) / 3
          const cz1 = (position[a1 * 3 + 2] + position[b1 * 3 + 2] + position[c1 * 3 + 2]) / 3
          const cx2 = (position[a2 * 3] + position[b2 * 3] + position[c2 * 3]) / 3
          const cy2 = (position[a2 * 3 + 1] + position[b2 * 3 + 1] + position[c2 * 3 + 1]) / 3
          const cz2 = (position[a2 * 3 + 2] + position[b2 * 3 + 2] + position[c2 * 3 + 2]) / 3
          assert.ok(
            Math.hypot(cx1 - cx2, cy1 - cy2, cz1 - cz2) >= 0.1,
            `${name}: z-fighting between triangles ${t1} and ${t2}`,
          )
        }
    }
  }
})

test('triangle counts are reported', () => {
  console.log('3 WTC triangles:', three.index.length / 3)
  console.log('4 WTC triangles:', four.index.length / 3)
})
