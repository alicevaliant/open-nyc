import * as THREE from 'three'

// Walking-scale material. Coverage comes from the local vector map, not
// the orthophoto: leaf-on imagery frequently hides the entire path.
export const parkFinish = `
          #ifdef PARK_RELIEF
          if(hasTrails && d<95. && land.a>.57){
            float cover=textureGrad(trailMap,info.xy,parkDx,parkDy).r;
            vec2 footprint=abs(dx.xz)+abs(dy.xz);
            float px=max(footprint.x,footprint.y);
            float close=1.-smoothstep(45.,95.,d);
            float mottling=noise(world.xz*.85)-.5;
            float chips=0., blades=0.;
            if(px<.15){
              blades=(noise(world.xz*vec2(8.,12.))-.5)*(1.-smoothstep(.04,.15,px));
              if(px<.05)chips=(noise(world.xz*34.)-.5)*(1.-smoothstep(.012,.05,px));
            }
            float blur=.025+min(.25,px*.45);
            float edge=cover+.042*blades+.021*mottling;
            float paving=smoothstep(.47-blur,.47+blur,edge);
            float verge=smoothstep(.21-blur,.44+blur,edge);
            // Extend the grass up to the new edge rather than leaving a
            // fringe of the coarse tan line. Retain exposed soil and drives.
            float oldPath=smoothstep(.77,.98,land.a);
            vec3 grass=mix(col,vec3(.48,.56,.30)*(1.+grain),oldPath);
            grass*=1.+.24*mottling+.42*blades+.28*chips;
            vec3 soil=vec3(.38,.31,.22)*(1.+.3*mottling+.45*chips);
            vec3 path=vec3(.405,.405,.39)*(1.+.125*mottling+.24*chips+.08*blades+grain);
            path+=vec3(.095,.073,.044)*(1.-smoothstep(.50,.78,edge));
            col=mix(col,mix(mix(grass,soil,verge),path,paving),close);
          }
          #endif
`

// Reduce the mask in place on devices with a 2048 texture limit.
export function trailTexture(data, limit) {
  const width = 864,
    height = 4096
  if (data.length !== width * height) throw Error('Invalid trail mask')
  const step = limit < height ? 2 : 1
  if (step === 2) {
    for (let i = 0; i < data.length / 2; i++) {
      const j = i + Math.floor(i / width) * width
      data[i] = (data[j] + data[j + width]) >> 1
    }
  }
  const map = new THREE.DataTexture(
    data.subarray(0, data.length / step),
    width,
    height / step,
    THREE.RedFormat,
  )
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}
