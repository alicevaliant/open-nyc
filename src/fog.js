// The sky is drawn last at far depth. Only gaps in the rendered city see
// this low cloud deck, independent of tile source, distance or camera height.
export const skyColor = `
vec3 bank(vec2 p,float n){
 float wisps=n*.64+.36*noise(p*.009);
 return palette(vec3(.57,.64,.73),vec3(.56,.38,.41),vec3(.055,.078,.14))
   +palette(vec3(.4,.39,.34),vec3(.44,.36,.25),vec3(.102,.13,.18))*wisps;
}
vec3 skyColor(vec3 dir){
 vec3 tint=horizon();
 if(dir.y<0.){
   float reach=clamp((cameraPosition.y+2.)/max(.001,-dir.y),0.,9800.);
   if(reach>=9800.)return tint;
   vec2 p=cameraPosition.xz+dir.xz*reach;
   return mix(bank(p,noise(p*.0028)),tint,smoothstep(4700.,9800.,reach));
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
`
