import * as THREE from 'three'

// Walking-scale material. Coverage comes from the local vector map, not
// the orthophoto: leaf-on imagery frequently hides the entire path.
export const parkFinish = `
          #ifdef PARK_RELIEF
          bool nearTrail=hasTrails && d<175. && land.a>.57;
          float cover=nearTrail?textureGrad(trailMap,info.xy,parkDx,parkDy).r:0.;
          // Away from the trail edge, lawns already have their own finish.
          if(nearTrail && (cover>0. || lawn<1.)){
            float close=1.-smoothstep(90.,175.,d);
            float mottling=(noise(world.xz*.85)-.5)*(1.-smoothstep(.3,1.,px));
            float blades=0., chips=0.;
            if(px<.15){
              blades=(noise(world.xz*vec2(8.,12.))-.5)*(1.-smoothstep(.04,.15,px));
              if(px<.05)chips=(noise(world.xz*34.)-.5)*(1.-smoothstep(.012,.05,px));
            }
            // The mask is filtered coverage, not colour. Reconstruct a narrow
            // edge and let small chips interrupt it without shifting the path.
            float blur=.012+min(.25,px*.39);
            float edge=cover+.042*blades+.021*mottling+.018*chips;
            float paving=smoothstep(.47-blur,.47+blur,edge);
            float verge=smoothstep(.27-blur,.42+blur,edge);
            // Extend the grass up to the new edge rather than leaving a
            // fringe of the coarse tan line. Retain exposed soil and drives.
            float oldPath=smoothstep(.77,.98,land.a);
            vec3 grass=col*(1.+(1.-lawn)*(.24*mottling+.42*blades+.28*chips));
            if(oldPath>0. && verge<1.){
              vec3 bank=lawnFinish(vec3(.48,.56,.30),swath,patchy,px);
              grass=mix(grass,bank,oldPath);
            }
            vec3 finish=grass;
            if(verge>0.){
              // Weathering varies over metres. Resolve the pale aggregate and
              // dark pits separately only while the camera can see them.
              float wear=mottling+.22*blades;
              float grit=.41*chips+.11*blades;
              float seal=0.;
              if(px<.16){
                float age=noise(world.xz*.31)-.5;
                float seam=abs(wear+.029*chips);
                seal=smoothstep(.09,.32,age)*(1.-smoothstep(.003,.013+px,seam));
                seal*=.014/(.014+px)*(1.-smoothstep(.06,.16,px));
                wear+=.65*age*(1.-smoothstep(.09,.16,px));
                if(px<.018){
                  float pebble=noise(world.xz*96.)-.5;
                  // A pale fleck can be narrower than the stone. Widen its
                  // threshold towards the bright side to avoid a milky verge.
                  float spread=max(0.,px-.003);
                  float fleck=smoothstep(.21-17.*spread,.36+22.*spread,pebble);
                  grit+=(.4*pebble+.24*fleck)*(1.-smoothstep(.004,.018,px));
                }
              }
              vec3 asphalt=vec3(.465,.457,.437)*(1.+grain+.23*wear+grit-.52*seal);
              float dust=1.-smoothstep(.47,.68,edge+.12*blades+.09*chips);
              asphalt+=vec3(.12,.083,.041)*dust;
              vec3 soil=vec3(.425,.348,.244)*(1.+.35*wear+.37*blades+1.45*grit);
              finish=mix(mix(grass,soil,verge),asphalt,paving);
            }
            col=mix(col,finish,close);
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
  // Oblique views can cover several mask texels in a pixel. Average
  // coverage before the edge threshold rather than sampling isolated rows.
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}
