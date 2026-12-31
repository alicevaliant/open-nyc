import { Raycaster } from 'three'

export const streetReach = 130

function visibleTile(object) {
  // Tile batches with an empty registry can still occlude (e.g. ground).
  // Skip untagged objects and leave a tile's child fixtures out of the cast.
  if (!object.isMesh || !object.geometry.userData.buildings) return false
  for (let o = object; o; o = o.parent) if (!o.visible) return false
  return true
}

// The viewport supplies the camera and nearby tile/survey meshes with
// current world matrices. Cast against the live indices and draw groups so
// culled cells and base buildings already replaced by a survey don't hit.
export function pickBuilding(camera, ndc, objects, reach = streetReach) {
  const ray = new Raycaster()
  ray.setFromCamera(ndc, camera)
  ray.layers.mask = camera.layers.mask
  // Camera clipping distances are measured along the view axis, not the ray.
  const forward = -ray.ray.direction.clone().transformDirection(camera.matrixWorldInverse).z
  ray.near = camera.near / forward
  ray.far = Math.min(reach, camera.far / forward)
  if (ray.near > ray.far) return null

  const hits = []
  for (const object of objects) {
    if (!visibleTile(object) || !object.layers.test(ray.layers)) continue
    const { geometry, userData } = object
    if (!userData.pickGroups) {
      object.raycast(ray, hits)
      continue
    }
    // Tile positions are already in world space. Raycasting is synchronous;
    // restore the exact render groups even if a custom material throws.
    const visible = geometry.groups
    try {
      geometry.groups = userData.pickGroups(ray.ray)
      if (geometry.groups.length) object.raycast(ray, hits)
    } finally {
      geometry.groups = visible
    }
  }
  for (const hit of hits.sort((a, b) => a.distance - b.distance)) {
    const { geometry, material } = hit.object
    if (!(Array.isArray(material) ? material[hit.face.materialIndex] : material).visible) continue

    const offset = hit.faceIndex * 3
    const { buildings } = geometry.userData
    // After district partitioning, registry ranges need not be in index order.
    for (let i = 0; i < buildings.length; i += 5) {
      if (offset >= buildings[i + 2] && offset < buildings[i + 3]) {
        const result = { bin: buildings[i + 4], x: hit.point.x, z: hit.point.z }
        // An unassigned part is selectable for the lifetime of this mesh,
        // but its zero identifier cannot join any municipal data.
        const record = geometry.userData.record
        if (record?.bin === result.bin) result.record = record
        if (!result.bin || result.record) result.part = { geometry: geometry.id, slot: i }
        return result
      }
    }
    // An unregistered surface (ground, etc.) still occludes the buildings.
    return null
  }
  return null
}
