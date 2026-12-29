import * as THREE from 'three'

// Only the two open shop bays use this pass. Reflect an illustrative row
// in the panes, not an opaque backdrop; the actual rooms show through.
export function shopGlass({ night, dusk }) {
  return new THREE.ShaderMaterial({
    uniforms: { night, dusk },
    transparent: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position-cameraPosition;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
      }`,
    fragmentShader: `
      uniform float night,dusk;
      varying vec3 ray;
      void main(){
        vec3 n=normalize(cross(dFdx(ray),dFdy(ray)));
        vec3 v=normalize(ray);
        float facing=abs(dot(n,v));
        vec3 reflected=reflect(v,n);
        vec3 other=ray+reflected*(11./max(.32,facing));
        vec2 grid=vec2(dot(other.xz,vec2(n.z,-n.x)),other.y)/vec2(2.45,3.3);
        vec2 p=abs(fract(grid)-.5);
        float window=1.-smoothstep(.21,.24,max(p.x,p.y*.8));
        vec3 col=mix(vec3(.53,.54,.63),vec3(.18,.37,.49),window);
        col=mix(col,vec3(.77,.92,1.),smoothstep(5.,8.,other.y));
        col=mix(col,vec3(.88,.56,.5),dusk*.48);
        col=mix(col,vec3(.09,.12,.26)+window*vec3(.38,.22,.12),night);
        gl_FragColor=vec4(col,.17+.52*pow(1.-facing,2.));
      }`,
  })
}
