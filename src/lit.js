import * as THREE from 'three'
import { cityGlow, dome } from './atmosphere.js'
import { plate } from './plate.js'
import { pacer } from './pace.js'
import { adding, nudge, patches, pieces, sheet } from './still.js'

// The same city, lit like a place instead of drawn like one. A view is taken many times over.
// Each time the sun sits at another point of its own disc and the sky shines from two new
// directions, with real shadows from each (depth maps), and the results are averaged. What
// the eye could see all round is lit first, so walls and pavement can pass their light on and
// windows have something to reflect.
//
// Every step is one small job for the graphics card. budget.js runs them one at a time.
const cell = 1024 // one shadow map; eight to a sheet
const face = 512, // one of six pictures around the eye
  border = 2,
  inner = 1 - (2 * border) / face
const warm = 12 // times the surroundings are lit, before and again after light has bounced
export const exposures = 64
const lanterns = 6 // street lamps in one exposure; the nearest few dozen take turns
const most = 640000 // pixels lit in one step

// How far into the maps' finest squares: arm's length to the end of the street.
export function squares(height) {
  const near = Math.min(900, Math.max(13, 0.85 * height)),
    far = Math.min(9000, Math.max(840, 16 * height)),
    step = (far / near) ** (1 / 3)
  return { sun: [0, 1, 2, 3].map((k) => near * step ** k), sky: [near * step ** 1.1, far * 0.62] }
}

// Two directions out of a whole sky's worth, evenly spread however many have been used.
export function overhead(k) {
  const y = (0.5 + (k + 1) * 0.7548776662466927) % 1,
    turn = 2 * Math.PI * ((0.5 + (k + 1) * 0.5698402909980532) % 1),
    r = Math.sqrt(1 - y * y)
  return new THREE.Vector3(r * Math.cos(turn), y, r * Math.sin(turn))
}
// Somewhere on the face of the sun, drawn a little larger than life for the summer haze.
export function sunspot(sun, k, size = 0.0075) {
  const r = size * Math.sqrt((0.5 + (k + 1) * 0.7548776662466927) % 1),
    turn = 2 * Math.PI * ((0.5 + (k + 1) * 0.5698402909980532) % 1)
  const across = new THREE.Vector3(sun.z, 0, -sun.x).normalize(),
    up = new THREE.Vector3().crossVectors(across, sun).normalize()
  return sun.clone().addScaledVector(across, r * Math.cos(turn)).addScaledVector(up, r * Math.sin(turn)).normalize()
}

// The bright ring round the sun is a small target: the odd direction that hits it would print
// a hard shadow of its own. Hold the sky to a few times its average, and give what that leaves
// out to the sun, which then shines some of the time from a wider patch.
const brightness = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
export function steady({ direct, sky }, n = 512) {
  const bowl = Array.from({ length: n }, (_, i) => sky(overhead(i)))
  const top = (2.5 * bowl.reduce((sum, c) => sum + brightness(c), 0)) / n
  const held = (c) => c.map((x) => x * Math.min(1, top / brightness(c)))
  const spare = [0, 1, 2].map((k) => (2 * bowl.reduce((sum, c) => sum + c[k] - held(c)[k], 0)) / n)
  const sunlight = direct.map((x, k) => x + spare[k])
  return { held, sunlight, wide: brightness(spare) / brightness(sunlight) }
}

// Looking +x -x +z -z +y -y, three to a row. `where` below is the same thing backwards.
const looks = [
  [[1, 0, 0], [0, 1, 0]],
  [[-1, 0, 0], [0, 1, 0]],
  [[0, 0, 1], [0, 1, 0]],
  [[0, 0, -1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1]],
  [[0, -1, 0], [0, 0, -1]],
]

const lightning = `
uniform sampler2D painted,turned,owned,placed,maps,heaven,glow,around;
uniform mat4 tile[8];
uniform vec2 scale[8]; // metres to a texel, and slack in depth
uniform vec3 sunward,sunlight,skyward[2],skylight[2];
uniform vec2 corner,dice;
uniform float bounce,block;
uniform vec3 sunMid;
vec2 shake=vec2(0.);
#ifdef LAMPS
uniform vec3 lampAt[6],lampTint[6];
#endif
const float inner=${inner.toFixed(6)};
vec3 toLight(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 sky(vec3 d){
  float up=sqrt(asin(clamp(d.y,0.,1.))/1.570796);
  float turn=acos(clamp(dot(normalize(d.xz+1.e-6),normalize(sunMid.xz)),-1.,1.))/3.141593;
  vec2 size=vec2(textureSize(heaven,0));
  vec3 c=textureLod(heaven,(vec2(turn,up)*(size-1.)+.5)/size,0.).rgb;
  // Haze over whatever lies past the edge of the map.
  return d.y<0.?c*mix(1.,.62,smoothstep(0.,.12,-d.y)):c;
}
// Does this light get here? The finest map that covers the spot answers.
float arrives(vec3 q,vec3 n,vec3 toward,int first,int last){
  float side=clamp(dot(n,toward),0.,1.),lean=sqrt(1.-side*side);
  for(int i=first;i<=last;i++){
    float t=scale[i].x;
    if(t<0.)t*=-max(0.,(tile[i]*vec4(q,1.)).w); // a lamp's map spreads with distance
    vec4 h=tile[i]*vec4(q+n*t*(.4+1.3*lean)+toward*(.012+.35*t),1.);
    vec3 p=h.xyz/h.w;
    if(h.w>0. && max(abs(p.x),abs(p.y))<.99){
      vec2 spot=(vec2(float(i%4),float(i/4))+.5+.5*p.xy+shake)/vec2(4.,2.);
      return step(p.z-scale[i].y,textureLod(maps,spot,0.).r);
    }
  }
  return 1.;
}
// How much of what arrives the surface sends on. Leaves glow yellower from behind.
vec3 takes(vec3 n,vec3 toward,bool leaf){
  float c=dot(n,toward);
  if(!leaf)return vec3(max(c,0.));
  return vec3(.22+.62*max(c,0.))+vec3(.50,.58,.16)*max(-c,0.);
}
// Where a direction lands among the six pictures.
vec2 where(vec3 d){
  vec3 a=abs(d);vec2 p,box;
  if(a.x>=a.y && a.x>=a.z){p=vec2(d.x>0.?d.z:-d.z,d.y)/a.x;box=vec2(d.x>0.?0.:1.,0.);}
  else if(a.z>=a.y){p=vec2(d.z>0.?-d.x:d.x,d.y)/a.z;box=d.z>0.?vec2(2.,0.):vec2(0.,1.);}
  else{p=vec2(d.x,d.y>0.?d.z:-d.z)/a.y;box=vec2(d.y>0.?1.:2.,1.);}
  return (box+.5+.5*p*inner)/vec2(3.,2.);
}
bool behind(vec3 p,out vec2 spot,out float by){
  float far=length(p);
  spot=where(p/far);
  float wall=textureLod(around,spot,0.).w;
  by=far-wall;
  return wall>0. && by>.012*far+.02;
}
// Follow a ray until it goes behind something the eye saw: where, and 1 if it did.
vec3 follow(vec3 from,vec3 dir,float dither,bool fine){
  float t=.08+.3*dither,last=0.,by;
  vec2 spot,at_;
  for(int i=0;i<(fine?44:15);i++){
    if(behind(from+dir*t,spot,by) && by<max(.5,2.5*(t-last))){
      if(fine)for(int k=0;k<5;k++){
        float mid=.5*(last+t),b;
        if(behind(from+dir*mid,at_,b)){t=mid;spot=at_;}else last=mid;
      }
      return vec3(spot,1.);
    }
    last=t;
    t*=fine?1.17:1.55;
  }
  return vec3(where(dir),0.);
}
vec3 seenAt(vec2 spot,float blur){
  vec4 c=textureLod(glow,spot,blur);
  return c.rgb/max(c.a,.001);
}
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy-corner);
  vec4 place=texelFetch(placed,px,0);
  if(place.w<=0.){
    #ifdef AROUND
      gl_FragColor=vec4(0.);
    #else
      vec3 d=place.xyz;
      vec3 c=sky(d);
      // The sun itself, and the bright air close round it.
      float off=acos(clamp(dot(d,sunMid),-1.,1.));
      if(sunlight.g>0.)c+=sunlight*(22.*smoothstep(.0085,.0070,off)+.55*exp(-off*26.));
      gl_FragColor=vec4(min(c,vec3(40.)),1.);
    #endif
    return;
  }
  vec4 paint=texelFetch(painted,px,0),facing=texelFetch(turned,px,0);
  vec3 q=place.xyz,n=normalize(facing.xyz),look=q/place.w,albedo=toLight(paint.rgb);
  bool leaf=abs(facing.w-1.)<.5;
  if(leaf)albedo*=vec3(.56,.47,.58);
  // Lawns too are greener on a map than underfoot.
  else albedo*=mix(vec3(1.),vec3(.86,.60,.72),clamp(9.*(albedo.g-max(albedo.r,albedo.b)),0.,1.)*step(.6,n.y));
  // Neighbouring pixels look different ways on purpose, so what grain is left averages out by
  // eye. The pattern moves on every few exposures, or it would show through like canvas.
  vec2 spun=gl_FragCoord.xy+5.588238*block;
  vec2 chance=fract(vec2(dither(spun),dither(spun+vec2(47.,17.)*5.588238))+dice);
  shake=(chance-.5)*${(1.6 / cell).toFixed(6)}; // a shadow map has pixels: feel around inside them
  vec4 self=texelFetch(owned,px,0); // its own light, and whether its window lets the sun in
  #ifdef LAMPS
    float sun=0.;
  #else
    // On damp ground that last number is how rough it is instead.
    float sun=dot(n,sunward)>0. || leaf?(facing.w>3.5?1.:self.a)*arrives(q,n,sunward,0,3):0.;
  #endif
  vec3 light=sunlight*sun*takes(n,sunward,leaf);
  #ifdef LAMPS
    if(dot(n,skyward[0])>0. || leaf)light+=skylight[0]*arrives(q,n,skyward[0],6,7)*takes(n,skyward[0],leaf);
    for(int k=0;k<6;k++){
      vec3 to=lampAt[k]-q;
      float r2=dot(to,to);
      vec3 s=to/sqrt(r2);
      // Street lanterns throw light down and along the road, none of it up.
      vec3 e=lampTint[k]*smoothstep(-.02,.42,s.y)/(r2+.15);
      if(max(e.r,e.b)<.0004 || (dot(n,s)<=0. && !leaf))continue;
      light+=e*arrives(q,n,s,k,k)*takes(n,s,leaf);
    }
  #else
  for(int k=0;k<2;k++)
    if(dot(n,skyward[k])>0. || leaf)
      light+=skylight[k]*arrives(q,n,skyward[k],4+2*k,5+2*k)*takes(n,skyward[k],leaf);
  #endif
  vec3 start=q+n*(.02+.005*place.w);
  if(bounce>0.){
    vec3 side=normalize(abs(n.y)<.9?vec3(n.z,0.,-n.x):vec3(1.,0.,0.)),up=cross(n,side);
    vec3 sum=vec3(0.);
    for(int k=0;k<3;k++){
      vec2 u=fract(chance+float(k)*vec2(.3333,.618));
      float r=sqrt(u.x),a=6.283185*u.y;
      vec3 dir=side*(r*cos(a))+up*(r*sin(a))+n*sqrt(1.-u.x);
      vec3 hit=follow(start,dir,fract(chance.x*13.+float(k)*.37),false);
      // Rays that leave for the sky were counted above, with proper shadows.
      if(hit.z>0. || textureLod(around,hit.xy,0.).w>0.)sum+=seenAt(hit.xy,2.6);
    }
    light+=bounce*.41*sum; // and something for all the later bounces nobody followed
  }
  vec3 c=albedo*light;
  if(paint.a>.004){
    float kind=facing.w,least=kind>3.5?.02:kind>2.5?.04:kind>1.5?.02:.08;
    if(kind>3.5){
      // Damp grit is a crowd of tiny mirrors. Pick another every time.
      vec2 u=fract(chance+vec2(.37,.71));
      float a=6.283185*u.x,s=self.a*sqrt(-log(max(1.e-4,1.-u.y)));
      n=normalize(n+vec3(cos(a)*s,0.,sin(a)*s));
    }
    float graze=1.-clamp(-dot(look,n),0.,1.);
    float share=paint.a*(least+(1.-least)*pow(graze,5.));
    vec3 r=reflect(look,n);
    // So has the picture of the surroundings that windows reflect.
    r=normalize(r+(vec3(chance,fract(7.*chance.x+chance.y))-.5)*${(2 / face).toFixed(6)});
    vec3 shown=sky(r);
    if(bounce>0.){
      vec3 hit=follow(start,r,chance.x,true);
      if(hit.z>0. || (textureLod(around,hit.xy,0.).w>0. && r.y<.25))shown=seenAt(hit.xy,kind>2.5?1.6:0.);
    }
    float glare=acos(clamp(dot(r,sunward),-1.,1.))/.03;
    shown+=sunlight*sun*70.*exp(-glare*glare);
    c=mix(c,shown,share);
  }
  c+=self.rgb;
  if(!(c.r+c.g+c.b>=0.))c=vec3(0.);
  gl_FragColor=vec4(min(c,vec3(40.)),1.);
}
`

// How bright the scene is, the way a camera asks: mostly the middle, by stops not by light.
const metering = `
uniform sampler2D sum;
void main(){
  float total=0.,weight=0.;
  for(int i=0;i<24;i++)for(int j=0;j<16;j++){
    vec2 p=(vec2(float(i),float(j))+.5)/vec2(24.,16.);
    vec4 s=textureLod(sum,p,0.);
    float w=exp(-3.*dot(p-.5,p-.5));
    total+=w*log2(max(.002,dot(s.rgb/max(s.a,1.),vec3(.2126,.7152,.0722))));
    weight+=w;
  }
  gl_FragColor=vec4(total/weight,0.,0.,1.);
}`

const printing = `
uniform sampler2D sum,meter;
uniform vec3 balance;
uniform vec3 key; // stops for this light, how far to follow the meter, and how bright to aim
void main(){
  vec4 s=texture2D(sum,at);
  vec3 c=s.rgb/max(s.a,1.)*balance;
  float metered=log2(key.z)-texture2D(meter,vec2(.5)).r;
  vec2 o=at-.5;
  c*=exp2(mix(key.x,metered,key.y))*(1.-.35*dot(o,o));
  // Film: each colour on its own curve, so a deep sky stays blue and highlights roll off
  // (the usual fit to the Academy's curve, by Krzysztof Narkowicz).
  // Taken all the way, that turns a taxi lemon. Meet the paint's own hue part of the way.
  float l=max(1.e-4,dot(c,vec3(.2126,.7152,.0722)));
  vec3 hue=c/l;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  l=l*(2.51*l+.03)/(l*(2.43*l+.59)+.14);
  c=clamp(mix(c,min(hue*l,vec3(1.)),.42),0.,1.);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(c+(grain-.5)/255.,1.);
}`

const flat = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
const v = (value) => ({ value })

export function lit(renderer, scene) {
  const supported = () => renderer.capabilities.maxTextureSize >= 4 * cell && renderer.extensions.has('EXT_color_buffer_float')

  // ---- the same materials, saying other things
  const twins = new Map()
  function discard(keep) {
    for (const [source, variants] of twins) {
      if (keep?.has(source)) continue
      for (const material of variants.values()) material.dispose()
      twins.delete(source)
    }
  }
  const sign = {
    vertexShader: `varying vec2 st;varying vec3 view;
    void main(){st=uv;view=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*view,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float night,dusk;varying vec2 st;varying vec3 view;
    ${plate}
    void main(){
      #ifdef DEPTH
        gl_FragColor=vec4(1.);
      #endif
      #ifdef PLATE
        vec3 c=texture2D(map,st).rgb;
        plate(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),.25,normalize(cross(dFdx(view),dFdy(view))),3.,c*(.5*night+.12*dusk),view);
      #endif
    }`,
  }
  let shared = {}
  function twin(material, stage) {
    const source = material.isShaderMaterial ? material : material.map ? sign : null
    if (!source || material.transparent || !source.fragmentShader.includes(stage)) return null
    // A drawn wet street looks itself up in a mirror. Here it only has to be wet.
    const defines = Object.keys(material.defines ?? {}).map((k) => (k === 'WET' ? 'SOAKED' : k))
    const key = [stage, ...defines].join(' ')
    if (!twins.has(material)) twins.set(material, new Map())
    const known = twins.get(material)
    if (!known.has(key))
      known.set(
        key,
        new THREE.ShaderMaterial({
          vertexShader: source.vertexShader,
          fragmentShader: source.fragmentShader,
          uniforms: source === sign ? { map: v(material.map), night: shared.night, dusk: shared.dusk } : material.uniforms,
          defines: Object.fromEntries([...defines, stage].map((k) => [k, 1])),
          side: THREE.DoubleSide,
          colorWrite: stage === 'PLATE',
        }),
      )
    const copy = known.get(key)
    if (source === sign) copy.uniforms.map.value = material.map
    return copy
  }
  let cast = []
  function gather() {
    cast = []
    const keep = new Set()
    scene.traverseVisible((o) => {
      if (!o.isMesh) return
      const say = (stage) => {
        const all = [o.material].flat().map((m) => {
          keep.add(m)
          return twin(m, stage)
        })
        return all.some((m) => !m) ? null : Array.isArray(o.material) ? all : all[0]
      }
      cast.push({ o, own: o.material, PLATE: say('PLATE'), DEPTH: say('DEPTH') })
    })
    discard(keep)
  }
  // Draw with those, and put everything back before anyone else looks.
  function draw(stage, target, camera, clear) {
    for (const c of cast) {
      if (c[stage]) c.o.material = c[stage]
      else c.o.visible = false
    }
    const auto = renderer.autoClear,
      alpha = renderer.getClearAlpha()
    try {
      renderer.autoClear = false
      renderer.setRenderTarget(target)
      if (clear) {
        renderer.setClearAlpha(0)
        renderer.clear()
      }
      renderer.render(scene, camera)
    } finally {
      for (const { o, own } of cast) {
        o.material = own
        o.visible = true
      }
      renderer.autoClear = auto
      renderer.setClearAlpha(alpha)
      renderer.setRenderTarget(null)
    }
  }

  // ---- paper
  function plates(width, height) {
    const target = new THREE.WebGLRenderTarget(width, height, { ...flat, count: 4 })
    const [, turned, own, placed] = target.textures
    turned.type = own.type = THREE.HalfFloatType
    placed.type = THREE.FloatType
    return target
  }
  const light = (width, height, options = flat) =>
    new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false, ...options })
  let maps, round, rounds, plateFor, paper, meter, heaven, size, look

  // ---- shadow maps
  const lamp = new THREE.OrthographicCamera()
  lamp.matrixAutoUpdate = false
  const uniforms = {
    painted: v(null), turned: v(null), owned: v(null), placed: v(null),
    maps: v(null), heaven: v(null), glow: v(null), around: v(null),
    tile: v(Array.from({ length: 8 }, () => new THREE.Matrix4())),
    scale: v(Array.from({ length: 8 }, () => new THREE.Vector2())),
    sunward: v(new THREE.Vector3()), sunlight: v(new THREE.Vector3()),
    skyward: v([new THREE.Vector3(), new THREE.Vector3()]),
    skylight: v([new THREE.Vector3(), new THREE.Vector3()]),
    corner: v(new THREE.Vector2()), dice: v(new THREE.Vector2()), bounce: v(0), block: v(0),
    sunMid: v(new THREE.Vector3(0, 1, 0)),
    lampAt: v(Array.from({ length: lanterns }, () => new THREE.Vector3())),
    lampTint: v(Array.from({ length: lanterns }, () => new THREE.Vector3())),
  }
  const lighting = (...names) =>
    sheet(lightning, uniforms, { ...adding, defines: Object.fromEntries(names.map((name) => [name, 1])) })
  const byDay = { picture: lighting(), around: lighting('AROUND') },
    byNight = { picture: lighting('LAMPS'), around: lighting('LAMPS', 'AROUND') }
  const measure = sheet(metering, { sum: v(null) }),
    print = sheet(printing, {
      sum: v(null), meter: v(null), balance: v(new THREE.Vector3(1, 1, 1)), key: v(new THREE.Vector3()),
    })
  const [x, y, middle] = [0, 1, 2].map(() => new THREE.Vector3())
  function map(k, toward, reach, eye, ahead, roll) {
    const deep = Math.max(900, 1.6 * reach)
    x.set(Math.abs(toward.y) > 0.9 ? 1 : 0, Math.abs(toward.y) > 0.9 ? 0 : 1, 0).cross(toward).normalize()
    x.applyAxisAngle(toward, roll)
    y.crossVectors(toward, x)
    // Look where the eye looks, no further than the ground.
    middle.copy(ahead).multiplyScalar(Math.min(0.55 * reach, ahead.y < 0 ? eye.y / -ahead.y : Infinity))
    lamp.left = lamp.bottom = -reach
    lamp.right = lamp.top = reach
    lamp.near = 0
    lamp.far = 2 * deep
    lamp.updateProjectionMatrix()
    lamp.matrixWorldNeedsUpdate = true
    lamp.matrix.makeBasis(x, y, toward).setPosition(
      eye.x + middle.x + deep * toward.x, eye.y + middle.y + deep * toward.y, eye.z + middle.z + deep * toward.z,
    )
    const span = (2 * reach) / cell
    uniforms.scale.value[k].set(span, (0.4 * span + 0.01) / (2 * deep))
    uniforms.tile.value[k].set(
      x.x / reach, x.y / reach, x.z / reach, -middle.dot(x) / reach,
      y.x / reach, y.y / reach, y.z / reach, -middle.dot(y) / reach,
      -toward.x / (2 * deep), -toward.y / (2 * deep), -toward.z / (2 * deep), 0.5 + middle.dot(toward) / (2 * deep),
      0, 0, 0, 1,
    )
    press(k, lamp)
  }
  function press(k, from) {
    maps.viewport.set((k % 4) * cell, Math.floor(k / 4) * cell, cell, cell)
    maps.scissor.copy(maps.viewport)
    maps.scissorTest = true
    draw('DEPTH', maps, from, true)
  }
  // A street lamp looks straight down, wide enough for both sides of the road.
  const bulb = new THREE.PerspectiveCamera(150, 1, 0.3, 90),
    turnBack = new THREE.Matrix4(),
    halfDepth = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  function mapLamp(k, { x: px, y: py, z: pz }, eye, roll) {
    bulb.position.set(px, py, pz)
    bulb.up.set(Math.cos(roll), 0, Math.sin(roll))
    bulb.lookAt(px, py - 1, pz)
    bulb.updateMatrixWorld()
    turnBack.extractRotation(bulb.matrixWorld).transpose()
    uniforms.tile.value[k]
      .makeTranslation(eye.x - px, eye.y - py, eye.z - pz)
      .premultiply(turnBack)
      .premultiply(bulb.projectionMatrix)
      .premultiply(halfDepth)
    uniforms.scale.value[k].set((-2 * Math.tan((75 * Math.PI) / 180)) / cell, 6e-5)
    uniforms.lampAt.value[k].set(px - eye.x, py - eye.y, pz - eye.z)
    press(k, bulb)
  }

  function shade(tool, from, onto, corner, box) {
    const [painted, turned, owned, placed] = from.textures
    uniforms.painted.value = painted
    uniforms.turned.value = turned
    uniforms.owned.value = owned
    uniforms.placed.value = placed
    uniforms.corner.value.copy(corner)
    onto.viewport.set(0, 0, onto.width, onto.height)
    onto.scissor.copy(box)
    onto.scissorTest = true
    const auto = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.setRenderTarget(onto)
      tool.draw(renderer)
    } finally {
      renderer.autoClear = auto
      renderer.setRenderTarget(null)
    }
  }
  function wipe(target) {
    const alpha = renderer.getClearAlpha()
    target.scissorTest = false
    try {
      renderer.setRenderTarget(target)
      renderer.setClearAlpha(0)
      renderer.clear()
    } finally {
      renderer.setClearAlpha(alpha)
      renderer.setRenderTarget(null)
    }
  }

  // The sky depends on the light, not on where we stand. Keep just the last one.
  let sky
  function illuminate(sun, lamps, wet) {
    const key = lamps ? `night:${wet}` : sun.toArray().join(',')
    if (sky?.key === key) return sky
    const air = lamps ? cityGlow(wet) : dome(sun.clone())
    heaven?.dispose()
    heaven = new THREE.DataTexture(
      Uint16Array.from(air.data, THREE.DataUtils.toHalfFloat), air.width, air.height, THREE.RGBAFormat, THREE.HalfFloatType,
    )
    heaven.magFilter = heaven.minFilter = THREE.LinearFilter
    heaven.needsUpdate = true
    uniforms.heaven.value = heaven
    sky = { key, air, ...(lamps ? { sunlight: air.direct } : steady(air)) }
    return sky
  }

  // A change of view invalidates the print immediately, but we can reuse the targets.
  let active,
    ready = false
  function cancel() {
    active?.return()
    active = undefined
    cast.length = 0
    ready = false
  }
  function develop(options) {
    cancel()
    active = capture(options)
    return active
  }
  // camera: the view as it stands. sun: a unit vector toward it.
  // lamps: where the street lamps hang, after dark; then the sun is left out.
  function* capture({ camera: live, sun, lamps, daytime, size: next, count = exposures, report = () => {}, pace = pacer() }) {
    const camera = live.clone(false)
    const by = lamps ? byNight : byDay
    look = lamps
      ? { balance: [0.9, 1, 1.22], key: [0.9, 0.5, 0.085] }
      : // Film for daylight: white at noon stays white, so a low sun comes out as warm as it is.
        { balance: [0.9, 1, 1.17], key: [0.6, 0.75, 0.175] }
    const eye = camera.position.clone(),
      ahead = camera.getWorldDirection(new THREE.Vector3())
    shared = daytime
    daytime.toSun.value.copy(sun)
    if (!maps) {
      maps = new THREE.WebGLRenderTarget(4 * cell, 2 * cell, {
        ...flat,
        format: THREE.RedFormat,
        depthTexture: new THREE.DepthTexture(4 * cell, 2 * cell, THREE.UnsignedIntType),
      })
      round = plates(3 * face, 2 * face)
      rounds = [0, 1].map(() =>
        light(3 * face, 2 * face, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }))
      meter = light(1, 1)
    }
    uniforms.maps.value = maps.depthTexture
    const plan = pieces(next.width, next.height, most)
    if (size?.width !== next.width || size?.height !== next.height) {
      paper?.dispose()
      plateFor?.dispose()
      size = { ...next }
      paper = light(size.width, size.height)
      plateFor = plates(plan[0].width, plan[0].height)
    }
    const { air, held, sunlight, wide: glare } = illuminate(sun, lamps, daytime.wet.value > 0)
    uniforms.sunlight.value.fromArray(sunlight)
    uniforms.sunMid.value.copy(sun)
    gather()
    const reach = squares(eye.y)
    const area = size.width * size.height,
      total = 6 + 2 * warm * 12 + count * (6 + 2 * plan.length)
    // The lamps that matter: the nearest to a spot a little way down the street.
    const ahead12 = eye.clone().addScaledVector(ahead, 12)
    const near = (lamps ?? [])
      .map((l) => ({ ...l, d: Math.hypot(l.x - ahead12.x, l.z - ahead12.z) }))
      .filter(({ d }) => d < 95)
      .sort((a, b) => a.d - b.d)
      .slice(0, 4 * lanterns)
    let done = 0
    const step = (n = 1) => report(Math.min(0.999, (done += n) / total))

    // Light one exposure's worth of shadow maps: the sun four times over, then two bits of sky.
    function* aim(i) {
      const { sunward, skyward, skylight, dice } = uniforms
      const roll = i * 2.399963
      sunward.value.copy(sunspot(sun, i, ((i + 0.5) * 0.618034) % 1 < glare ? 0.09 : undefined))
      uniforms.block.value = Math.floor(i / 8)
      dice.value.set((i * 0.7548776662466927) % 1, (i * 0.5698402909980532) % 1)
      if (lamps) {
        // The bulb is not a point: move it about inside its lantern.
        for (let k = 0; k < lanterns; k++) {
          const one = near[(i * lanterns + k) % Math.max(1, near.length)],
            tint = uniforms.lampTint.value[k]
          if (!one || (k >= near.length && near.length)) tint.set(0, 0, 0)
          else {
            const share = Math.max(1, near.length / lanterns) * (one.globe ? 5 : 17)
            tint.set(1, 0.7, 0.4).multiplyScalar(share)
            const [a, b] = nudge(i + 1)
            mapLamp(k, { x: one.x + 0.5 * a, y: one.y, z: one.z + 0.5 * b }, eye, roll)
            yield ['map', 1]
          }
        }
        step(4)
        const from = overhead(i)
        skyward.value[0].copy(from)
        skylight.value[0].fromArray(air.sky(from)).multiplyScalar(2)
        for (let n = 0; n < 2; n++) {
          map(6 + n, from, reach.sky[n], eye, ahead, roll)
          yield ['map', 1]
        }
        step(2)
        return
      }
      for (let k = 0; k < 4; k++) {
        map(k, sunward.value, reach.sun[k], eye, ahead, roll)
        yield ['map', 1]
      }
      step(3)
      for (let k = 0; k < 2; k++) {
        skyward.value[k].copy(overhead(2 * i + k))
        skylight.value[k].fromArray(held(air.sky(skyward.value[k])))
        for (let n = 0; n < 2; n++) {
          map(4 + 2 * k + n, skyward.value[k], reach.sky[n], eye, ahead, roll)
          yield ['map', 1]
        }
      }
      step(3)
    }

    // What can be seen from here, all the way round.
    const wide = new THREE.PerspectiveCamera((2 * Math.atan(1 / inner) * 180) / Math.PI, 1, camera.near, camera.far)
    wide.position.copy(eye)
    for (const [k, [look, up]] of looks.entries()) {
      wide.up.fromArray(up)
      wide.lookAt(eye.x + look[0], eye.y + look[1], eye.z + look[2])
      round.viewport.set((k % 3) * face, Math.floor(k / 3) * face, face, face)
      round.scissor.copy(round.viewport)
      round.scissorTest = true
      draw('PLATE', round, wide, true)
      step()
      yield ['plate', face * face]
    }
    // Light it by sun and sky, then again with the light it throws on itself.
    const none = new THREE.Vector2(),
      box = new THREE.Vector4()
    uniforms.around.value = round.textures[3]
    for (const [k, target] of rounds.entries()) {
      wipe(target)
      uniforms.glow.value = k ? rounds[0].texture : null
      uniforms.bounce.value = k
      for (let i = 0; i < warm; i++) {
        yield* aim(i + k * warm)
        for (const { x, y, width, height } of patches(3 * face, 2 * face, round, () => pace.room('around', 2 * face * face))) {
          // Three rebuilds all mip levels on each draw. The next bounce is their first reader.
          target.texture.generateMipmaps = i === warm - 1 && y === 0 && x + width === target.width
          shade(by.around, round, target, none, box.set(x, y, width, height))
          step((6 * width * height) / (6 * face * face))
          yield ['around', width * height]
        }
      }
    }

    // Now the picture.
    uniforms.glow.value = rounds[1].texture
    uniforms.bounce.value = 1
    wipe(paper)
    const corner = new THREE.Vector2()
    for (let i = 0; i < count; i++) {
      ready = false
      yield* aim(i)
      const [dx, dy] = nudge(i)
      for (const piece of patches(size.width, size.height, plateFor, () => Math.min(pace.room('plate', most), 8 * pace.room('shade', most)))) {
        const share = (plan.length * piece.width * piece.height) / area
        camera.setViewOffset(size.width, size.height, piece.x + dx, piece.y + dy, piece.width, piece.height)
        plateFor.viewport.set(0, 0, piece.width, piece.height)
        plateFor.scissor.copy(plateFor.viewport)
        plateFor.scissorTest = true
        draw('PLATE', plateFor, camera, true)
        step(share)
        yield ['plate', piece.width * piece.height]
        corner.set(piece.x, size.height - piece.y - piece.height)
        for (const { x, y, width, height } of patches(piece.width, piece.height, piece, () => pace.room('shade', most))) {
          shade(by.picture, plateFor, paper, corner, box.set(corner.x + x, corner.y + y, width, height))
          step((share * width * height) / (piece.width * piece.height))
          yield ['shade', width * height]
        }
      }
      // Two directions are not a sky. Wait until there are enough to look like one.
      if (i + 1 === count || (i >= 7 && (i + 1) % 8 === 0)) {
        ready = true
        show()
        yield ['show', 1]
      }
    }
    cast = []
    report(1)
  }
  function show() {
    if (!ready) return false
    measure.material.uniforms.sum.value = paper.texture
    try {
      renderer.setRenderTarget(meter)
      measure.draw(renderer)
    } finally {
      renderer.setRenderTarget(null)
    }
    const { domElement } = renderer
    if (domElement.width !== size.width || domElement.height !== size.height) renderer.setSize(size.width, size.height, false)
    const u = print.material.uniforms
    u.sum.value = paper.texture
    u.meter.value = meter.texture
    u.balance.value.fromArray(look.balance)
    u.key.value.fromArray(look.key)
    print.draw(renderer)
    return true
  }
  function release() {
    cancel()
    discard()
    for (const tool of [measure, print, byDay.picture, byDay.around, byNight.picture, byNight.around]) tool.dispose()
    for (const key of ['painted', 'turned', 'owned', 'placed', 'maps', 'heaven', 'glow', 'around'])
      uniforms[key].value = null
    measure.material.uniforms.sum.value = print.material.uniforms.sum.value = print.material.uniforms.meter.value = null
    for (const t of [maps, round, ...(rounds ?? []), plateFor, paper, meter, heaven]) t?.dispose()
    maps = round = rounds = plateFor = paper = meter = heaven = sky = size = undefined
  }
  return { supported, develop, show, cancel, release }
}
