// Illustrated pass only. Use derivatives captured before material branching in
// paint.js. Only generic grain (-1) reads detail.y as directional light.
export const pavement = `
      if(info.z<-.5){
        bool street=info.z< -1.5;
        if(street)light=1.;
        // Patched asphalt, including in the unstriped corners of parking lots.
        bool lot=!street && abs(world.y+.807)<.001;
        if(d<(lot?245.:street?96.:64.)){
          vec2 span=abs(dx.xz)+abs(dy.xz);
          float pixel=max(span.x,span.y);
          float fade=1.-(lot?smoothstep(155.,245.,d):street?smoothstep(44.,96.,d):smoothstep(26.,64.,d));
          float wear=(noise(world.xz*(lot?.23:street?.61:.83))-.5)*(1.-smoothstep(.28,.9,pixel));
          float grit=0.;
          if(pixel<.037){
            grit=(noise(world.xz*29.)-.5)*(1.-smoothstep(.01,.037,pixel));
          }
          float value=(lot?.43:.135)*wear+.19*grit;
          vec2 aa=.6*(abs(parkDx)+abs(parkDy));
          if(info.z< -5.5){
            // A pair of rubbed paths in each lane. Skip parking strips and
            // divider lines; feather the wear as the crossing recedes.
            float path=abs(abs(fract(info.y)-.5)-.24);
            float scuff=(1.-smoothstep(.025,.13+aa.y,path))*(1.-smoothstep(.025,.11,aa.y));
            scuff*=step(0.,info.y)*step(info.y,info.x);
            float chips=smoothstep(.23,.43,grit+.52*wear+.16*scuff);
            value=.19*wear+.12*grit-.47*chips-.19*scuff-.055;
          }else if(info.z< -4.5){
            // Asphalt quads overlap in junctions. Anchor the same repair in
            // world space on both roads so it cannot switch with draw order.
            value=.37*wear+.43*grit;
            vec2 cell=mat2(.8,-.6,.6,.8)*world.xz/6.8;
            float seed=hash(floor(cell));
            vec2 cut=(fract(cell)-.5)*6.8+(fract(seed*vec2(23.,41.))-.5)*2.2;
            if(seed>.9 && pixel<.24){
              // Cast iron lid, inset rim and raised tread. Use the same repair
              // cell as the tar cuts, so the two never cross one another.
              float r=length(cut);
              float w=.007+.6*pixel;
              float lid=1.-smoothstep(.36-w,.36+w,r);
              float rim=1.-smoothstep(.012,.028+w,abs(r-.30));
              vec2 stud=abs(fract(cut*16.)-.5);
              float tread=1.-smoothstep(.16,.38,max(stud.x,stud.y));
              value+=lid*(-.45+.38*rim+.27*tread*(1.-smoothstep(.01,.032,pixel)))
                    *(1.-smoothstep(.08,.24,pixel));
            }else if(seed<.65 && pixel<.34){
              // One wandering tar seam or a resealed utility cut per cell.
              if(fract(seed*7.)>.5)cut=cut.yx;
              float repair=step(.39,seed);
              cut.y+=mix((fract(seed*13.)-.5)*.62*cut.x+.46*wear,.035*wear,repair);
              vec2 size=vec2(.86+.96*fract(seed*53.),(.28+.48*fract(seed*67.))*repair);
              vec2 edge=abs(cut)-size;
              float dist=max(edge.x,edge.y)+.025*grit;
              float w=.009+.65*pixel;
              float tar=(1.-smoothstep(.014,.032+w,abs(dist)))*.032/(.032+w);
              float fill=repair*(1.-smoothstep(-w,w,dist));
              value-=(.45*tar+.25*fill)*(1.-smoothstep(.09,.34,pixel));
            }
          }else if(info.z< -3.5){
            // Gutter in shadow, with occasional slotted iron drains.
            float t=abs(info.y);
            value+=.55*smoothstep(0.,.29,t)-.29+.24*wear;
            float run=info.x/27.;
            float offset=hash(vec2(floor(run),sign(info.y)));
            float u=abs(fract(run)-(.2+.6*offset))*27.;
            float grate=(1.-smoothstep(.39,.41+aa.x,u))*(1.-smoothstep(.1,.12+aa.y,abs(t-.145)));
            float bar=smoothstep(.18,.34,abs(fract(u/.08)-.5));
            value+=grate*(.76*bar-.48)*(1.-smoothstep(.01,.04,aa.x));
          }else if(street){
            // Sidewalk slabs, curb cap and vertical face share transverse joints.
            bool curb=info.z< -2.5;
            vec2 slab=info.xy/1.65;
            if(curb)slab.y=0.;
            vec2 dist=abs(fract(slab+.5)-.5)*1.65;
            if(curb)dist.y=1.;
            // Park masonry and plaza granite also use -2. Match the grade
            // and packed tint of road-layout's concrete tops (0xc8c3b9).
            bool concrete=!curb && abs(world.y+.68)<.001
                       && all(lessThan(abs(col*255.-vec3(200.,195.,185.)),vec3(.5)));
            vec2 width=concrete?abs(parkDx)+abs(parkDy):aa;
            vec2 groove=1.-smoothstep(vec2(.004),vec2(.019)+width,dist);
            vec2 bevel=1.-smoothstep(vec2(.018),vec2(.048)+width,dist);
            float stone=hash(floor(slab))-.5;
            float nearby=1.-smoothstep(.15,.6,pixel);
            if(concrete){
              // Lose the discontinuous panel tint at the joint. The rounded
              // shoulders catch sky; the recess stays dark. Each profile's
              // integrated width is the sum of its two smoothstep radii.
              float panel=1.-max(bevel.x,bevel.y);
              groove=groove*.023/(.023+width);
              bevel=bevel*.066/(.066+width);
              value=.11*wear+.10*grit+.14*stone*nearby*panel;
              value+=.07*max(bevel.x,bevel.y)-.56*max(groove.x,groove.y);
            }else{
              groove=groove*.022/(.022+aa);
              bevel=bevel*.045/(.045+aa);
              value+=.18*stone*nearby;
              value+=.09*max(bevel.x,bevel.y)-.52*max(groove.x,groove.y);
            }
            if(curb){
              // A smoothstep ramp averages half height. Normalize its area
              // so a foreshortened highlight cannot wash over the whole cap.
              float lip=(1.-smoothstep(.02,.08+aa.y,abs(info.y)))*.10/(.10+aa.y);
              // The vertical face has info.y=0 all the way down. Lose skylight
              // toward its stained toe, and leave headroom on the paler cap.
              float dry=smoothstep(-.86,-.68,world.y);
              lip*=min(1.,2.8*(1.-col.r))*(.45+.55*dry);
              value+=.12*lip-.43*(1.-dry)+.19*grit;
              ledge=lip*fade;
            }
          }
          col*=1.+fade*(value+vec3(.045,.01,-.045)*wear);
        }
      }
`
