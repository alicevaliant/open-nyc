import { Raycaster } from 'three'

const REACH = 130

function visibleTile(object) {
  // Tile batches with an empty registry can still occlude (e.g. ground).
  // Skip untagged objects and leave a tile's child fixtures out of the cast.
  if (!object.isMesh || !object.geometry.userData.buildings) return false
  for (let o = object; o; o = o.parent) if (!o.visible) return false
  return true
}

// The walking view supplies the camera and nearby tile/survey meshes with
// current world matrices. Cast against the live indices and draw groups so
// culled cells and base buildings already replaced by a survey don't hit.
export function pickBuilding(camera, ndc, objects) {
  const ray = new Raycaster()
  ray.setFromCamera(ndc, camera)
  ray.layers.mask = camera.layers.mask
  // Camera clipping distances are measured along the view axis, not the ray.
  const forward = -ray.ray.direction.clone().transformDirection(camera.matrixWorldInverse).z
  ray.near = camera.near / forward
  ray.far = Math.min(REACH, camera.far / forward)
  if (ray.near > ray.far) return null

  for (const hit of ray.intersectObjects(objects.filter(visibleTile), false)) {
    const { geometry, material } = hit.object
    if (!(Array.isArray(material) ? material[hit.face.materialIndex] : material).visible) continue

    const offset = hit.faceIndex * 3
    const { buildings } = geometry.userData
    // After district partitioning, registry ranges need not be in index order.
    for (let i = 0; i < buildings.length; i += 5) {
      if (offset >= buildings[i + 2] && offset < buildings[i + 3]) {
        const result = { bin: buildings[i + 4], x: hit.point.x, z: hit.point.z }
        const record = geometry.userData.record
        if (record?.bin === result.bin) result.record = record
        return result
      }
    }
    // An unregistered surface (ground, etc.) still occludes the buildings.
    return null
  }
  return null
}
