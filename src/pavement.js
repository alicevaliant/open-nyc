// Illustrated pass only. Use derivatives captured before material branching in
// paint.js. Only generic grain (-1) reads detail.y as directional light.
export const pavement = `
      if(info.z<-.5){
        if(info.z< -1.5)light=1.;
        if(d<64.){
          vec2 span=abs(dx.xz)+abs(dy.xz);
          float pixel=max(span.x,span.y);
          float fade=1.-smoothstep(26.,64.,d);
          float wear=(noise(world.xz*.83)-.5)*(1.-smoothstep(.28,.9,pixel));
          float grit=0.;
          if(pixel<.037){
            grit=(noise(world.xz*29.)-.5)*(1.-smoothstep(.01,.037,pixel));
          }
          float value=.135*wear+.19*grit;
          vec2 aa=.6*(abs(parkDx)+abs(parkDy));
          if(info.z< -5.5){
            // Chips expose darker aggregate without erasing the painted line.
            float chips=smoothstep(.24,.43,grit+.48*wear);
            value=.13*wear+.08*grit-.46*chips-.045;
          }else if(info.z< -4.5){
            // Asphalt quads overlap in junctions. Anchor the same repair in
            // world space on both roads so it cannot switch with draw order.
            value=.24*wear+.32*grit;
            vec2 cell=mat2(.8,-.6,.6,.8)*world.xz/6.8;
            float seed=hash(floor(cell));
            if(seed<.65 && pixel<.34){
              // One wandering tar seam or a resealed utility cut per cell.
              vec2 cut=(fract(cell)-.5)*6.8+(fract(seed*vec2(23.,41.))-.5)*2.2;
              if(fract(seed*7.)>.5)cut=cut.yx;
              float repair=step(.39,seed);
              cut.y+=mix((fract(seed*13.)-.5)*.62*cut.x+.46*wear,.035*wear,repair);
              vec2 size=vec2(.86+.96*fract(seed*53.),(.28+.48*fract(seed*67.))*repair);
              vec2 edge=abs(cut)-size;
              float dist=max(edge.x,edge.y)+.025*grit;
              float w=.009+.65*pixel;
              float tar=(1.-smoothstep(.014,.032+w,abs(dist)))*.032/(.032+w);
              float fill=repair*(1.-smoothstep(-w,w,dist));
              value-=(.41*tar+.19*fill)*(1.-smoothstep(.09,.34,pixel));
            }
          }else if(info.z< -3.5){
            // Gutter in shadow, with occasional slotted iron drains.
            float t=abs(info.y);
            value+=.32*smoothstep(0.,.24,t)-.23;
            float run=info.x/27.;
            float offset=hash(vec2(floor(run),sign(info.y)));
            float u=abs(fract(run)-(.2+.6*offset))*27.;
            float grate=(1.-smoothstep(.39,.41+aa.x,u))*(1.-smoothstep(.1,.12+aa.y,abs(t-.145)));
            float bar=smoothstep(.18,.34,abs(fract(u/.08)-.5));
            value+=grate*(.76*bar-.48)*(1.-smoothstep(.01,.04,aa.x));
          }else if(info.z< -1.5){
            // Sidewalk slabs, curb cap and vertical face share transverse joints.
            bool curb=info.z< -2.5;
            vec2 slab=info.xy/1.65;
            vec2 dist=abs(fract(slab+.5)-.5)*1.65;
            if(curb)dist.y=1.;
            vec2 groove=(1.-smoothstep(vec2(.004),vec2(.019)+aa,dist))*.022/(.022+aa);
            vec2 bevel=(1.-smoothstep(vec2(.018),vec2(.048)+aa,dist))*.045/(.045+aa);
            float stone=hash(floor(slab))-.5;
            value+=.11*stone*(1.-smoothstep(.15,.6,pixel));
            value+=.075*max(bevel.x,bevel.y)-.43*max(groove.x,groove.y);
            if(curb)value-=.24*(1.-smoothstep(-.86,-.69,world.y));
          }
          col*=1.+fade*(value+vec3(.045,.01,-.045)*wear);
        }
      }
`
