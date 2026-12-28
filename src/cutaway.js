import * as T from 'three'
import { along, heading, entrancePose, flare, trainOffset } from './rail.js'
import { citySurface } from './surfaces.js'
import { entrance } from './entrance.js'

// These colors distinguish corridors, not MTA route symbols.
const palette = [
  ['123', 0xff575c],
  ['456', 0x39dfa7],
  ['7', 0xd09aff],
  ['ACE', 0x58b4ff],
  ['BDFM', 0xff9046],
  ['G', 0xabee6a],
  ['NQRW', 0xffdf55],
  ['JZ', 0xd8a16b],
]
function stripe(route) {
  return palette.find(([lines]) => lines.includes(route[0]))?.[1] ?? 0xacc4db
}

// A single instanced draw per layer. Draw the section after the opaque city,
// retaining its color but starting fresh depth for the rails and rolling stock.
export function boxes(group, limit, order = 0) {
  const material = new T.ShaderMaterial({
    vertexShader: `varying vec3 shade;
      varying vec2 paving;
      varying float floorType;
      void main(){
        float light=normal.y>.5?1.:.73+normal.x*.14+normal.z*.08;
        shade=instanceColor*light;
        vec2 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
        paving=position.xz*span;
        floorType=normal.y>.5&&abs(span.y-146.)<.01?(span.x<1.?2.:1.):0.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 shade;
      varying vec2 paving;
      varying float floorType;
      void main(){
        vec3 c=shade;
        vec2 px=fwidth(paving);
        if(floorType>.5){
          float pools=.82-.15*cos(paving.y*.7854);
          if(floorType>1.5){
            vec2 cell=fract(paving/.06)-.5;
            c*=1.-.28*(1.-smoothstep(.12,.23,length(cell)))*(1.-smoothstep(.01,.036,px.y));
          }else{
            vec2 joint=smoothstep(vec2(.475),vec2(.5),abs(fract(paving/.64)-.5));
            c*=1.-.28*max(joint.x,joint.y)*(1.-smoothstep(.02,.17,max(px.x,px.y)));
            c*=.66+.34*smoothstep(.1,1.6,abs(paving.x));
          }
          c*=pools;
        }
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, limit)
  mesh.count = 0
  mesh.frustumCulled = false
  if (!order) mesh.layers.set(2)
  mesh.renderOrder = order
  mesh.setColorAt(0, new T.Color())
  if (order === 1)
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (!camera.layers.isEnabled(0)) return
      // The background sky leaves depth writes disabled.
      renderer.state.buffers.depth.setMask(true)
      renderer.clearDepth()
    }
  group.add(mesh)
  const matrix = new T.Matrix4(),
    color = new T.Color()
  function frame({ x, y, z, dx, dz }) {
    return (u, v, h, width, length, height, rgb) => {
      if (mesh.count >= limit) {
        if (!order) throw new RangeError('Platform instance budget exceeded')
        return
      }
      matrix.set(
        dz * width,
        0,
        dx * length,
        x + dz * u + dx * v,
        0,
        height,
        0,
        y + h,
        -dx * width,
        0,
        dz * length,
        z - dx * u + dz * v,
        0,
        0,
        0,
        1,
      )
      mesh.setMatrixAt(mesh.count, matrix)
      mesh.setColorAt(mesh.count++, color.setHex(rgb, T.LinearSRGBColorSpace))
    }
  }
  return {
    frame,
    reset() {
      mesh.count = 0
    },
    commit() {
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges()
        if (mesh.count) {
          attr.addUpdateRange(0, mesh.count * attr.itemSize)
          attr.needsUpdate = true
        }
      }
    },
  }
}

function island(batch, s, offset) {
  const angle = heading(s),
    dx = Math.sin(angle),
    dz = Math.cos(angle)
  const box = batch.frame({ ...s, x: s.x + offset * dz, z: s.z - offset * dx, dx, dz })
  platform(box, offset, stripe(s.path.route))
}

export function platform(box, offset, accent, detailed = false) {
  box(0, 0, 0.85, 5.6, 146, 1.3, 0x91a7b6)
  for (const side of [-1, 1]) box(2.61 * side, 0, 1.55, 0.36, 146, 0.1, 0xffdb62)
  for (let v = -68; v <= 68; v += 8) {
    // Leave both stair flights and the headroom above them clear.
    if (Math.abs(v) === 44 || Math.abs(v) === 52) continue
    box(0, v, 3.1, 0.34, 0.36, 3.2, 0x2b5864)
    box(0, v, 4.7, 4.7, 0.26, 0.24, 0x324f63)
    box(0, v, 4.85, 3.9, 0.16, 0.1, 0xfff1cf)
    box(0, v, 2.9, 0.4, 0.4, 0.78, accent)
    if (detailed) {
      for (const side of [-1, 1]) {
        box(0, v + side * 0.18, 3.1, 0.43, 0.05, 3.2, 0x204452)
        box(side * 0.45, v, 4.47, 0.65, 0.26, 0.25, 0x274655)
      }
      box(0, v, 1.69, 0.55, 0.55, 0.38, 0x182931)
      box(0, v, 4.31, 0.54, 0.53, 0.15, 0x54717c)
    }
    if (Math.abs(v) <= 36 && detailed) {
      for (const side of [-1, 1]) {
        box(0, v + 2 + side, 1.76, 0.85, 0.09, 0.5, 0x182c35)
        for (let i = 0; i < 4; i++)
          box(side * (0.1 + i * 0.123), v + 2, 1.98, 0.112, 2.58, 0.085, 0xc58a54)
      }
      for (let i = 0; i < 4; i++) box(0, v + 2, 2.09 + i * 0.124, 0.09, 2.58, 0.108, 0xa8663c)
      for (const d of [-1.19, 0, 1.19]) box(0, v + 2 + d, 2.06, 0.98, 0.06, 0.085, 0x293741)
    } else if (Math.abs(v) <= 36) {
      box(0, v + 2, 1.77, 0.58, 0.98, 0.44, 0x344753)
      box(0, v + 2, 2, 1.03, 2.58, 0.13, 0xc59969)
      box(0, v + 2, 2.22, 0.09, 2.58, 0.57, 0x935b39)
    }
  }
  for (const side of [-1, 1]) {
    const steps = offset ? 36 : 22
    for (let i = 0; i < steps; i++) {
      const height = (i + 1) * 0.18
      box(0, side * (42 + i * 0.36), 1.5 + height / 2, 2.55, 0.36, height, 0xc6d3d6)
    }
    for (const edge of [-1, 1]) {
      for (let i = 0; i < steps; i += 3)
        box(edge * 1.3, side * (42 + i * 0.36), 2.72 + i * 0.18, 0.08, 1.12, 0.14, 0x91acbc)
      for (let i = 0; i < steps; i += 9)
        box(edge * 1.3, side * (42 + i * 0.36), 2.12 + i * 0.18, 0.08, 0.08, 1.22, 0x738996)
    }
    box(0, side * 41.6, 4.5, 3, 0.15, 0.84, 0x10293d)
    box(0, side * 41.6, 4.95, 3, 0.16, 0.1, accent)
  }
}

// Open-sided transfer gallery; spans and depths are a diagram, not a floor plan.
function gallery(batch, graph) {
  const stops = ['R20', '635'].map((id) => graph.stops.get(id))
  const landings = stops.map((s) => {
    const theta = heading(s),
      dx = Math.sin(theta),
      dz = Math.cos(theta)
    const box = batch.frame({ ...s, dx, dz })
    for (const side of [-1, 1]) {
      const v = side * 57
      box(0, v, 8, 16, 5, 0.38, 0xb0bbc0)
      for (let i = -4; i <= 4; i++) {
        box(i, v, 8.72, 0.27, 1.27, 1.06, 0x516977)
        box(i, v, 9.28, 0.24, 0.43, 0.09, 0xa5efc6)
      }
      for (const u of [-7, 7]) box(u, v, 4.8, 0.38, 0.38, 6.3, 0x294554)
    }
    const v = s.id === 'R20' ? Math.sign(dz) * 57 : -Math.sign(dz) * 57
    return { x: s.x + dx * v, z: s.z + dz * v }
  })
  const [a, b] = landings,
    l = Math.hypot(b.x - a.x, b.z - a.z)
  const box = batch.frame({ x: a.x, y: -8, z: a.z, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l })
  box(0, l / 2, 0, 5.9, l, 0.32, 0xb7c8d2)
  for (const side of [-1, 1]) {
    box(side * 2.85, l / 2, 0.75, 0.13, l, 1.25, 0x407482)
    box(side * 2.85, l / 2, 1.42, 0.15, l, 0.1, 0x95f5e0)
  }
  for (let v = 6; v < l - 4; v += 6) {
    for (const side of [-1, 1]) box(side * 2.78, v, 1.8, 0.22, 0.22, 3.6, 0x255268)
    box(0, v, 3.56, 5.8, 0.24, 0.2, 0xfff0c8)
  }
}

function track(batch, path, a, b, color, close) {
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  const junction = flare(path, a.s) || flare(path, b.s)
  const n = Math.max(1, Math.ceil(Math.abs(a.y - b.y) / 0.38), junction ? Math.ceil(d / 6) : 1)
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n
    const box = batch.frame({
      x: a.x + (b.x - a.x) * f,
      z: a.z + (b.z - a.z) * f,
      y: a.y + (b.y - a.y) * f,
      dx: (b.x - a.x) / d,
      dz: (b.z - a.z) / d,
    })
    const l = d / n
    const spread = flare(path, a.s + d * f)
    const outer = 4.45 + 6.3 * spread
    box(0, 0, -0.5, outer * 2 + 4.5, l + 0.65, 1, 0x172838)
    for (const side of [-1, 1]) {
      box((outer + 1.9) * side, 0, 0.12, 0.55, l + 0.35, 0.32, color)
      if (close)
        for (const lane of spread ? [outer, 4.45 - 2.6 * spread] : [outer]) {
          for (let v = -l / 2; v < l / 2; v += 1.65) box(lane * side, v, 0.07, 2.45, 0.3, 0.14, 0x5e6571)
          for (const r of [-0.73, 0.73]) box(lane * side + r, 0, 0.21, 0.14, l + 0.3, 0.17, 0xdce3e9)
        }
    }
    if (!close) box(0, 0, 0.1, 4, l + 0.4, 0.28, color)
  }
}

function infrastructure(batch, graph, p) {
  batch.reset()
  const dist = (a) => Math.hypot(a.x - p.x, a.z - p.z)
  const nearby = [...graph.stops.values()].filter((s) => s.path && dist(s) < 550)
  if (nearby.some((s) => s.islands === 2)) gallery(batch, graph)
  for (const s of nearby)
    for (const offset of s.islands === 2 ? [-6.3, 6.3] : [0]) island(batch, s, offset)
  const seen = new Set()
  const paths = []
  for (const path of graph.paths.values()) {
    const d = Math.min(dist(path.from), dist(path.to))
    if (d > 2700 + path.length) continue
    const key = [path.from.id, path.to.id].sort().join(':')
    if (seen.has(key)) continue
    seen.add(key)
    paths.push({ path, d })
  }
  for (const { path } of paths.sort((a, b) => a.d - b.d)) {
    const points = path.points
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        range = Math.min(dist(a), dist(b))
      if (range < 2300 || range < b.s - a.s + 2300)
        track(batch, path, a, b, stripe(path.route), range < 530)
    }
  }
  batch.commit()
}

export function carriage(box, route, near, first, last, detailed = false) {
  box(0, 0, 2.12, 2.9, 15.35, 3.16, 0xdde7ee)
  box(0, 0, 0.62, 2.42, 14.9, 0.7, 0x27323c)
  box(0, 0, 3.74, 2.48, 15.1, 0.26, 0xafc3cf)
  box(0, 0, 2.58, 2.96, 15.15, 1.03, 0x172934)
  box(0, 0, 1.84, 2.97, 15.2, 0.24, stripe(route))
  if (near) {
    for (const v of [-5, 0, 5]) {
      box(0, v, 2.14, 3, 1.38, 2.85, 0x91a8b5)
      for (const side of [-1, 1]) box(0, v + side * 0.33, 2.6, 3.04, 0.47, 0.88, 0x172836)
      if (detailed) {
        box(0, v, 2.16, 3.02, 0.035, 2.76, 0x233749)
        for (const side of [-1, 1]) {
          box(0, v + side * 0.69, 2.17, 3.01, 0.038, 2.72, 0x364a55)
          box(0, v + side * 1.62, 2.87, 3, 1.28, 0.09, 0xfff9da)
          box(0, v + side * 1.98, 2.29, 3, 0.48, 0.25, 0xb28158)
        }
      }
      box(0, v, 3.99, 1.6, 2.6, 0.24, 0x768a9d)
      for (const side of [-1, 1]) box(0, v + side * 1.63, 2.56, 2.99, 1.3, 0.81, 0xffeab0)
    }
  }
  if (detailed) {
    for (let i = 0; i < 4; i++) box(0, 0, 1.21 + i * 0.14, 2.95, 15.2, 0.05, 0x8ea4b0)
    box(0, 0, 3.48, 2.94, 15.2, 0.07, 0xf6fafb)
  }
  if (first || last) {
    const v = first ? 7.71 : -7.71
    box(0, v, 2.36, 2.7, 0.15, 2.4, 0x142336)
    box(0, v, 3.25, 1.14, 0.2, 0.28, 0xffba53)
    for (const u of [-0.87, 0.87]) box(u, v, 1.55, 0.42, 0.24, 0.3, first ? 0xfffadd : 0xff4242)
  }
}

export function trainPose(graph, t) {
  const path = graph.paths.get(t.segment),
    s = graph.stops.get(t.stop)
  if (path) return along(path, t.fraction * path.length)
  if (!s?.path) return null
  const direction = s.headings.get(t.route + t.direction) ?? heading(s)
  const angle = heading(s) + (Math.cos(direction - heading(s)) < 0 ? Math.PI : 0)
  return { ...s, dx: Math.sin(angle), dz: Math.cos(angle) }
}
function rollingStock(batch, graph, trains, p) {
  batch.reset()
  for (const t of trains) {
    const pose = trainPose(graph, t)
    if (!pose || Math.hypot(pose.x - p.x, pose.z - p.z) > 2300) continue
    const path = graph.paths.get(t.segment)
    for (let i = 0; i < 8; i++) {
      const v = (3.5 - i) * 15.95
      const a = path
        ? along(path, path.length * t.fraction + v)
        : { ...pose, x: pose.x + v * pose.dx, z: pose.z + v * pose.dz }
      const offset = trainOffset(
        t.route,
        path ? flare(path, path.length * t.fraction + v) : pose.islands - 1,
      )
      a.x -= a.dz * offset
      a.z += a.dx * offset
      carriage(batch.frame(a), t.route, Math.hypot(a.x - p.x, a.z - p.z) < 550, i === 0, i === 7)
    }
  }
  batch.commit()
}

export function subwayModel(view, graph) {
  const group = new T.Group()
  group.renderOrder = 20
  group.visible = false
  view.scene.add(group)
  const stairs = new T.InstancedMesh(entrance(), view.cityMaterial, 24)
  stairs.frustumCulled = false
  stairs.count = 0
  view.scene.add(stairs)
  const entrances = [],
    surface = citySurface(view)
  function pick(ndc) {
    const ray = new T.Raycaster()
    ray.setFromCamera(ndc, view.camera)
    ray.far = 28
    const station = view.pickStation(ray)
    if (station || !stairs.visible) return station
    ray.far = 14
    const hit = ray.intersectObject(stairs, false)[0]
    return hit && entrances[hit.instanceId]
  }
  let rails, cars, anchor, last
  const matrix = new T.Matrix4()
  function update(p, roads, enabled, trains) {
    stairs.count = 0
    if (!enabled && p.y < 65)
      for (const s of graph.stops.values())
        for (const e of s.entries) {
          if (
            stairs.count >= 24 ||
            s.id === 'J31' ||
            !e.type.startsWith('Stair') ||
            Math.hypot(e.x - p.x, e.z - p.z) > 170 ||
            view.modeledStair(e)
          )
            continue
          const y = surface(e.x, e.z)
          if (y === null || y > 0) continue
          entrances[stairs.count] = s.id
          stairs.setMatrixAt(
            stairs.count++,
            matrix.makeRotationY(entrancePose(e, roads)).setPosition(e.x, y + 0.016, e.z),
          )
        }
    stairs.boundingSphere = null
    stairs.visible = stairs.count > 0
    if (stairs.visible) stairs.instanceMatrix.needsUpdate = true
    group.visible = enabled
    if (!enabled) return
    rails ??= boxes(group, 16000, 1)
    cars ??= boxes(group, 6500, 2)
    const moved = !anchor || Math.hypot(anchor.x - p.x, anchor.z - p.z) > 80
    if (moved) {
      infrastructure(rails, graph, p)
      anchor = { ...p }
    }
    if (moved || last !== trains) {
      rollingStock(cars, graph, trains, p)
      last = trains
    }
  }
  return { update, pick }
}
