// تعديلات الشيدر المشتركة: الرياح للنباتات، والبلل والثلج لكل الأسطح
import * as THREE from 'three';

export const U={
  time:{value:0},
  windDir:{value:new THREE.Vector2(1,.35).normalize()},
  windStr:{value:.5},
  snow:{value:0},
  wet:{value:0}
};

const WIND_FN=`
uniform float uTime;uniform vec2 uWindDir;uniform float uWindStr;
vec3 windOffset(vec3 wp,float h,float mode){
  float ph=wp.x*.13+wp.z*.11;
  float gust=sin(uTime*.6+ph*.25)*.5+.5;gust*=gust;
  float s=(sin(uTime*1.9+ph)*.5+sin(uTime*3.4+ph*1.9)*.18+gust*1.1)*uWindStr;
  vec3 o=vec3(uWindDir.x,0.,uWindDir.y)*s*h;
  if(mode>.5){float fl=sin(uTime*8.+ph*13.+wp.y*3.)*.05*uWindStr*(.4+gust);o+=vec3(fl,fl*.7,-fl);}
  return o;
}
`;

// mode 0: grass (bends by local height), mode 1: leaves/foliage (sway + flutter)
export function windify(mat,{mode=0,amp=1,flex=1}={}){
  const prev=mat.onBeforeCompile;
  mat.onBeforeCompile=(sh,r)=>{
    if(prev)prev.call(mat,sh,r);
    sh.uniforms.uTime=U.time;sh.uniforms.uWindDir=U.windDir;sh.uniforms.uWindStr=U.windStr;
    const h=mode?`${amp.toFixed(3)}`:`(max(transformed.y,0.)*${flex.toFixed(3)})*(max(transformed.y,0.)*${flex.toFixed(3)})*${amp.toFixed(3)}`;
    sh.vertexShader=WIND_FN+sh.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
      #endif
      vec4 wpw=modelMatrix*mvPosition;
      wpw.xyz+=windOffset(wpw.xyz,${h},${mode.toFixed(1)});
      mvPosition=viewMatrix*wpw;
      gl_Position=projectionMatrix*mvPosition;`);
  };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):()=>'';
  mat.customProgramCacheKey=()=>pk()+`|w${mode}${amp}${flex}`;
  return mat;
}

export function weatherize(mat){
  if(!mat||mat.userData.wz||!(mat.isMeshStandardMaterial||mat.isMeshLambertMaterial))return mat;
  mat.userData.wz=true;
  const prev=mat.onBeforeCompile;
  mat.onBeforeCompile=(sh,r)=>{
    if(prev)prev.call(mat,sh,r);
    sh.uniforms.uSnow=U.snow;sh.uniforms.uWet=U.wet;
    sh.fragmentShader='uniform float uSnow;uniform float uWet;\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 wN=inverseTransformDirection(normal,viewMatrix);float sn=smoothstep(.45,.85,wN.y)*uSnow;
       diffuseColor.rgb=mix(diffuseColor.rgb*(1.-uWet*.42),vec3(.9,.93,.97),sn);
       #ifdef STANDARD
         roughnessFactor=mix(mix(roughnessFactor,.1,uWet*.85*smoothstep(.2,.9,wN.y)),.6,sn);
       #endif
      }`);
  };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):()=>'';
  mat.customProgramCacheKey=()=>pk()+'|wz';
  mat.needsUpdate=true;
  return mat;
}
