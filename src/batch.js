// detail = fitted bays or distance along facade, directional light, surface kind.
// -10 paving stones, -9 earth, -8 paved path,
// -7 timber, -6 paint, -5 asphalt, -4 gutter, -3 curb, -2 paving, -1 grain, 0 details, 1 masonry, 2 glass, 3 water, 4 streets, 5 roofs, 6 terrain, 7 survey, 8 park, 9 luminous lettering.
export class Batch {
  buildings = []
  // Hand-planted park trees use the same instanced models as the city inventory.
  tree(x, y, z, height, spread = 1) {
    this.trees ??= []
    this.trees.push({ x, y, z, height, spread })
  }
  pos = []
  detail = []
  colors = []
  indices = []
  vertex(x, y, z, color, light = 1, kind = 0, u = 0) {
    this.pos.push(x, y, z)
    this.detail.push(u, light, kind)
    this.colors.push(color >> 16, (color >> 8) & 255, color & 255)
    return this.pos.length / 3 - 1
  }
  quad(a, b, c, d) {
    this.indices.push(a, b, c, c, d, a)
  }
  flat(points, y, color, kind = 0) {
    this.quad(...points.map(([x, z]) => this.vertex(x, y, z, color, 1, kind)))
  }
  append({ position, detail, tint, index }) {
    const start = this.pos.length / 3
    for (const v of position) this.pos.push(v)
    for (const v of detail) this.detail.push(v)
    for (const v of tint) this.colors.push(v)
    for (const v of index) this.indices.push(start + v)
  }
  // Only for suspended work with clear pavement underneath. Vertex ranges
  // survive worker partitioning, which moves the triangles but not vertices.
  overhang(draw) {
    const start = this.pos.length / 3
    draw()
    this.overhangs ??= []
    this.overhangs.push([start, this.pos.length / 3])
  }
  pack() {
    return {
      position: new Float32Array(this.pos),
      detail: new Float32Array(this.detail),
      tint: new Uint8Array(this.colors),
      index: new Uint32Array(this.indices),
      buildings: new Float32Array(this.buildings),
      ...(this.overhangs && { overhangs: this.overhangs }),
      ...(this.studies && { studies: this.studies }),
      ...(this.walkIndex && { walkIndex: new Uint32Array(this.walkIndex) }),
      ...(this.trees && { trees: this.trees }),
    }
  }
}
