import * as THREE from 'three'
import { ORIGIN, TILE } from './geo.js'
import { bundled } from './data.js'

// 1 texel per city tile. Linear filtering softens the edge between levels of
// detail. Only loaded, visible tiles contribute, including in local mode.
const size = 64
export function coverageMask() {
  const bytes = new Uint8Array(size * size)
  const map = new THREE.DataTexture(bytes, size, size, THREE.RedFormat)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  let previous = ''
  function update(tiles) {
    const signature = tiles.map((t) => t.key).join('/')
    if (previous === signature) return
    previous = signature
    bytes.fill(0)
    for (const { x, y } of tiles) {
      const i = x - ORIGIN[0] + size / 2,
        j = y - ORIGIN[1] + size / 2
      if (i >= 0 && j >= 0 && i < size && j < size) bytes[j * size + i] = bundled(14, x, y) ? 255 : 108
    }
    map.needsUpdate = true
  }
  return { map, update }
}

// Treat an absent block like a bank of low clouds, not an empty blue hole.
// Remote-only areas clear near the camera so an address can still be inspected.
export const mist = `
uniform sampler2D coverageMap;
vec3 bank(vec2 p,float n){
 float wisps=n*.64+.36*noise(p*.009);
 return palette(vec3(.135,.16,.25),vec3(.23,.15,.28),vec3(.036,.046,.098))
   +palette(vec3(.33,.36,.39),vec3(.48,.32,.32),vec3(.10,.12,.19))*wisps;
}
const float fullFogDistance=3330.;
// One ray model for both the background and fully fogged geometry.
vec3 skyColor(vec3 dir){
 vec3 tint=horizon();
 if(dir.y<0.){
   float reach=clamp((cameraPosition.y+2.)/max(.001,-dir.y),0.,4120.);
   if(reach>=4120.)return tint;
   vec2 p=cameraPosition.xz+dir.xz*reach;
   return mix(bank(p,noise(p*.0028)),tint,smoothstep(3250.,4120.,reach));
 }
 vec3 zenith=palette(vec3(.23,.52,.8),vec3(.22,.27,.49),vec3(.018,.04,.105));
 vec3 col=mix(tint,zenith,1.-exp(-3.35*dir.y));
 if(night<1. && dir.y>0.){
   vec2 uv=dir.xz/(dir.y+.024);
   float cloud=noise(uv*.85)*.73+noise(uv*2.9)*.27;
   vec3 cloudTint=mix(vec3(1.,.99,.97),vec3(1.,.76,.64),dusk);
   col=mix(col,cloudTint,smoothstep(.53,.79,cloud)*smoothstep(0.,.06,dir.y)*.42*(1.-night));
 }
 return col;
}
vec3 mist(vec3 col,float d){
 if(d>=fullFogDistance)return skyColor(normalize(world-cameraPosition));
 float haze=smoothstep(300.,3300.,d);
 col=mix(col,horizon(),haze*.45);
 if(d<=620.)return col;
 vec2 p=world.xz;
 float density=smoothstep(1720.,fullFogDistance,d);
 float edge=smoothstep(620.,1850.,length(p-cameraPosition.xz));
 if(edge>density){
   float coverage=textureLod(coverageMap,p/${(TILE * size).toFixed(2)}+.5,0.).r;
   density=max(density,edge*(1.-smoothstep(.48,.87,coverage)));
 }
 if(density<=0.)return col;
 float n=0.,fog=1.;
 if(density<1.){
   n=noise(p*.0028+world.y*.0014);
   fog=smoothstep(.0,1.,density+(n-.5)*density*(1.-density)*1.85);
 }
 if(fog>=1.)return skyColor(normalize(world-cameraPosition));
 vec3 cloud=bank(p,n);
 if(fog>.6)cloud=mix(cloud,skyColor(normalize(world-cameraPosition)),smoothstep(.6,1.,fog));
 return mix(col,cloud,fog);
}`
