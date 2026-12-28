// Metre-scale patterns, shared across feature and tile edges. No image UVs:
// the moving camera should see our own tree shadows, not the winter flight's.
// dx and dy are captured before the material branches in paint.js.
export const pathFinish = `
      if(info.z < -7.5){
        if(d<260.){
          vec2 span=abs(dx.xz)+abs(dy.xz);
          float px=max(span.x,span.y);
          bool flagstone=info.z< -9.5;
          bool earth=!flagstone && info.z< -8.5;
          float wear=noise(world.xz*.42)-.5;
          float chips=0.;
          if(px<.15){
            vec2 local=mat2(.8,-.6,.6,.8)*world.xz;
            float fine=noise(local*6.7)-.5;
            chips=.21*fine*(1.-smoothstep(.04,.15,px));
            if(px<.04){
              float grit=noise(local*(earth?27.:43.))-.5;
              chips+=(.34*grit+.33*smoothstep(.29,.46,grit))*(1.-smoothstep(.008,.04,px));
            }
          }
          vec3 finish=vec3(earth?.36:.22,earth?.29:.185,.155)*wear;
          finish+=chips*(earth?1.32:flagstone?.55:.91);
          if(flagstone && px<.49){
            // Stagger the ends but keep each bed joint continuous. The
            // grid follows the Manhattan avenues, independent of triangulation.
            vec2 p=mat2(.875,-.485,.485,.875)*world.xz;
            vec2 size=vec2(.98,.49);
            vec2 cell=p/size;
            cell.x+=.5*mod(floor(cell.y),2.);
            vec2 edge=(.5-abs(fract(cell)-.5))*size;
            float r=min(edge.x,edge.y), aa=.6*px;
            float groove=(1.-smoothstep(.003,.011+aa,r))*.013/(.013+aa);
            float lip=(1.-smoothstep(.009,.022+aa,r))*.024/(.024+aa);
            float stone=hash(floor(cell))-.5;
            finish+=(stone*vec3(.15,.16,.19)+.13*lip-.65*groove)*(1.-smoothstep(.09,.49,px));
          }
          col*=1.+finish*(1.-smoothstep(160.,260.,d));
        }
      }`
