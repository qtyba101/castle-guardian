// الطبيعة: عشب وأشجار تتحرك مع الريح، صخور، نهر وشلال، أوراق متساقطة وطيور
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H,R,PI,clamp,ss,fbm,tex,CX,CZ,GRAVE,STONE,onPath,bridgePath,circles,riverAt,RS,RL,RW,WF,waterDepth,stoneT,barkT} from './world.js';
import {U,windify,weatherize} from './shaders.js';

const D=new THREE.Object3D();
function inst(scene,geo,mat,list,{shadow=true,recv=true}={}){const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));
  list.forEach((o,i)=>{D.position.set(o.x,o.y,o.z);D.rotation.set(o.rx||0,o.ry||0,o.rz||0);D.scale.set(o.sx||o.s||1,o.sy||o.s||1,o.sz||o.s||1);D.updateMatrix();im.setMatrixAt(i,D.matrix);if(o.c)im.setColorAt(i,o.c)});
  im.count=list.length;im.castShadow=shadow;im.receiveShadow=recv;scene.add(im);return im}

export function buildNature(scene,mobile,quality){
  const Q=mobile?.4:1;
  const ok=(x,z,m=6)=>Math.hypot(x-CX,z-CZ)>40&&onPath(x,z)>m&&bridgePath(x,z)>m&&riverAt(x,z).d>RW+3&&Math.hypot(x-GRAVE.x,z-GRAVE.z)>20&&Math.hypot(x-WF.x,z-WF.z)>16&&!circles.some(c=>Math.abs(x-c.x)<c.r+3&&Math.abs(z-c.z)<c.r+3&&Math.hypot(x-c.x,z-c.z)<c.r+3);

  /* ---------- textures ---------- */
  const leafT=tex(256,(g,s)=>{g.clearRect(0,0,s,s);for(let i=0;i<150;i++){const x=20+R()*(s-40),y=20+R()*(s-40),r=9+R()*12,a=R()*PI*2,l=55+R()*30;
      g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`hsl(${80+R()*30},${30+R()*25}%,${l}%)`;g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.55,r,0);g.quadraticCurveTo(0,r*.55,-r,0);g.fill();
      g.strokeStyle=`hsl(90,30%,${l-18}%)`;g.lineWidth=1;g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.stroke();g.restore()}});
  leafT.repeat.set(1,1);
  const needleT=tex(256,(g,s)=>{g.fillStyle='#1d3a1f';g.fillRect(0,0,s,s);for(let i=0;i<5000;i++){const x=R()*s,y=R()*s,l=34+R()*30;g.strokeStyle=`hsl(${110+R()*30},${30+R()*20}%,${10+R()*22}%)`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*6,y+l*.2);g.stroke()}},1);
  needleT.repeat.set(3,2);
  const birchT=tex(256,(g,s)=>{g.fillStyle='#e8e4d8';g.fillRect(0,0,s,s);for(let i=0;i<70;i++){g.fillStyle=`rgba(30,28,25,${.4+R()*.5})`;g.fillRect(R()*s,R()*s,6+R()*26,1.5+R()*4)}});
  const flowerT=tex(128,(g,s)=>{g.clearRect(0,0,s,s);const cs=[['#ffffff','#f2c23a'],['#f2d43a','#b06a10'],['#b98ae8','#f3e28a'],['#ff8a7a','#ffe08a']];
    cs.forEach(([p,c],k)=>{const cx=(k%2)*64+32,cy=Math.floor(k/2)*64+32;g.fillStyle=p;for(let i=0;i<8;i++){g.save();g.translate(cx,cy);g.rotate(i/8*PI*2);g.beginPath();g.ellipse(0,-12,5,12,0,0,7);g.fill();g.restore()}g.fillStyle=c;g.beginPath();g.arc(cx,cy,6,0,7);g.fill()})},1,true);
  const rockT=tex(256,(g,s)=>{const d=g.createImageData(s,s);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const n=fbm(x*.04,y*.04)*.65+fbm(x*.18+5,y*.18)*.35,cr=Math.abs(fbm(x*.06+9,y*.024)-.5)<.012?.55:1;
    const l=(70+n*120)*cr,o=(y*s+x)*4;d.data[o]=l*1.02;d.data[o+1]=l;d.data[o+2]=l*.94;d.data[o+3]=255}g.putImageData(d,0,0)},2);

  /* ---------- grass (chunked, wind) ---------- */
  const blade=(()=>{const parts=[];for(let k=0;k<3;k++){const g=new THREE.PlaneGeometry(.1,.5,1,4);g.translate(0,.31,0);const p=g.attributes.position;
      for(let i=0;i<p.count;i++){const y=p.getY(i),t=y/.5;p.setX(i,p.getX(i)*(1-t*.85));p.setZ(i,t*t*.12)}
      g.rotateY(k/3*PI*2+R()*.5);g.translate((R()-.5)*.12,0,(R()-.5)*.12);const c=[];for(let i=0;i<p.count;i++){const t=p.getY(i)/.5;c.push(.42+t*.4,.58+t*.5,.3+t*.18)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const nn=g.attributes.normal;for(let i=0;i<nn.count;i++)nn.setXYZ(i,0,1,0);parts.push(g)}
    return mergeGeometries(parts)})();
  const grassMat=weatherize(windify(new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide}),{mode:0,amp:1.1,flex:1.4}));
  const flowerGeo=(()=>{const a=new THREE.PlaneGeometry(.22,.22);a.translate(0,.42,0);const b=a.clone().rotateY(PI/2);const st=new THREE.PlaneGeometry(.02,.4);st.translate(0,.2,0);
    const m=mergeGeometries([a,b]);const nn=m.attributes.normal;for(let i=0;i<nn.count;i++)nn.setXYZ(i,0,1,0);return m})();
  const flowerMats=[0,1,2,3].map(k=>{const t=flowerT.clone();t.repeat.set(.5,.5);t.offset.set((k%2)*.5,(1-Math.floor(k/2))*.5-.0);t.needsUpdate=true;
    return weatherize(windify(new THREE.MeshLambertMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide}),{mode:0,amp:.8,flex:1.6}))});
  // نخلي العشب مضاء من الوجهين متل الأرض
  [grassMat,...flowerMats].forEach(m=>{const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')}});
  const CH=24,CR=6,chunks=[];const c=new THREE.Color();
  for(let cz=-CR;cz<CR;cz++)for(let cx=-CR;cx<CR;cx++){
    const x0=cx*CH,z0=cz*CH,list=[],fl=[[],[],[],[]];const n=Math.round(560*Q*(quality==='low'?.5:1));
    for(let i=0;i<n;i++){const x=x0+R()*CH,z=z0+R()*CH;if(Math.hypot(x,z)>150)continue;
      if(onPath(x,z)<2.6||bridgePath(x,z)<2||Math.hypot(x-CX,z-CZ)<34||Math.hypot(x-STONE.x,z-STONE.z)<4||waterDepth(x,z)>0||riverAt(x,z).d<RW+1)continue;
      const y=H(x,z);if(y>18)continue;const dense=fbm(x*.05,z*.05);if(dense<.35&&R()<.6)continue;
      const dry=ss(.55,.8,fbm(x*.01+40,z*.01));c.setRGB(.55+dry*.4+R()*.15,.75+R()*.2,.4+R()*.1);
      list.push({x,y:y-.02,z,s:.9+R()*.7,sy:.55+R()*.6+dense*.45,ry:R()*6,c:c.clone()});
      if(R()<.07)fl[i%4].push({x:x+.2,y,z,s:.8+R()*.5,ry:R()*6})}
    if(!list.length)continue;
    const g=new THREE.Group();g.add(inst(scene,blade,grassMat,list,{shadow:false}));fl.forEach((f,k)=>{if(f.length)g.add(inst(scene,flowerGeo,flowerMats[k],f,{shadow:false}))});
    g.children.forEach(m=>{m.frustumCulled=true;m.computeBoundingSphere?.()});scene.add(g);chunks.push({g,x:x0+CH/2,z:z0+CH/2});
  }

  /* ---------- trees ---------- */
  const card=(()=>{const a=new THREE.PlaneGeometry(2.4,2.4),b=a.clone().rotateY(PI/2),c2=a.clone().rotateX(PI/2);return mergeGeometries([a,b,c2])})();
  const leafMat=weatherize(windify(new THREE.MeshStandardMaterial({map:leafT,alphaTest:.45,side:THREE.DoubleSide,roughness:.75}),{mode:1,amp:.28}));
  const barkM=weatherize(new THREE.MeshStandardMaterial({map:barkT,roughness:.95})),birchM=weatherize(new THREE.MeshStandardMaterial({map:birchT,roughness:.85}));
  const pineM=weatherize(windify(new THREE.MeshStandardMaterial({map:needleT,roughness:.9}),{mode:1,amp:.12}));
  const trunks=[],btrunks=[],branches=[],leaves=[],pines=[],ptr=[];
  const species=[{c:0x4f7d2e,w:.45},{c:0x6f9a3a,w:.2,birch:true},{c:0x8aa83c,w:.12},{c:0xc8742a,w:.08},{c:0xd6a63a,w:.06},{c:0x3f6a28,w:.09}];
  const pick=()=>{let r=R(),acc=0;for(const s of species){acc+=s.w;if(r<acc)return s}return species[0]};
  const NT=Math.round((mobile?190:420)*(quality==='low'?.6:1));
  for(let i=0;i<NT*1.6&&trunks.length+btrunks.length+ptr.length<NT;i++){
    const near=i<40,r=near?24+R()*16:70+R()*190,a=R()*PI*2;let x=Math.sin(a)*r,z=Math.cos(a)*r;
    // forest clumps
    if(!near&&fbm(x*.012+9,z*.012)<.42&&R()<.65)continue;
    if(!ok(x,z)||(near&&Math.abs(Math.atan2(x,z))<.5))continue;
    const y=H(x,z);if(y>34)continue;const s=.75+R()*.6;circles.push({x,z,r:.5*s});
    if(R()<.38){// pine
      const h=7*s;ptr.push({x,y:y+h*.25,z,sx:s*.9,sy:h*.5,sz:s*.9});
      for(let k=0;k<5;k++){const kk=k/5;pines.push({x,y:y+h*(.28+kk*.62),z,sx:s*(2.6-kk*1.9),sy:s*(2.4-kk*.9),sz:s*(2.6-kk*1.9),ry:R()*6})}
      continue}
    const sp=pick(),th=(3.6+R()*2.6)*s,tr={x,y:y+th/2,z,sx:s,sy:th,sz:s,ry:R()*6};(sp.birch?btrunks:trunks).push(tr);
    const cy=y+th+1.2*s,rx=(2.6+R()*1.2)*s,ry=(2.1+R()*.8)*s;
    for(let b=0;b<4;b++){const ba=R()*PI*2,bl=rx*.7;branches.push({x:x+Math.cos(ba)*bl*.35,y:y+th*.85+R()*.8,z:z+Math.sin(ba)*bl*.35,sx:.5*s,sy:bl,sz:.5*s,rz:Math.cos(ba)*.9,rx:-Math.sin(ba)*.9})}
    const nl=Math.round((mobile?14:26)*(.8+s*.3));const base=new THREE.Color(sp.c);
    for(let k=0;k<nl;k++){const u=R()*PI*2,v=Math.acos(2*R()-1),rr=.55+R()*.45;
      c.copy(base).offsetHSL((R()-.5)*.03,(R()-.5)*.1,(R()-.5)*.08);
      leaves.push({x:x+Math.sin(v)*Math.cos(u)*rx*rr,y:cy+Math.cos(v)*ry*rr,z:z+Math.sin(v)*Math.sin(u)*rx*rr,s:(.9+R()*.6)*s,rx:R()*6,ry:R()*6,rz:R()*6,c:c.clone()})}
  }
  // bushes
  for(let i=0;i<(mobile?140:320);i++){const r=26+R()*150,a=R()*PI*2,x=Math.sin(a)*r,z=Math.cos(a)*r;if(!ok(x,z,4))continue;const y=H(x,z),s=.4+R()*.4;
    const base=new THREE.Color(R()<.8?0x4a7a2c:0x7a8c34);for(let k=0;k<5;k++){c.copy(base).offsetHSL(0,0,(R()-.5)*.1);leaves.push({x:x+(R()-.5)*1.2,y:y+.6+R()*.5,z:z+(R()-.5)*1.2,s,rx:R()*6,ry:R()*6,c:c.clone()})}}
  const trunkG=new THREE.CylinderGeometry(.2,.34,1,9);
  inst(scene,trunkG,barkM,trunks);inst(scene,trunkG,birchM,btrunks);
  const brG=new THREE.CylinderGeometry(.06,.12,1,6);brG.translate(0,.5,0);inst(scene,brG,barkM,branches);
  inst(scene,card,leafMat,leaves);
  inst(scene,new THREE.CylinderGeometry(.14,.3,1,7),barkM,ptr);
  const pineG=new THREE.ConeGeometry(1,1,12,1,true);inst(scene,pineG,pineM,pines);

  /* ---------- rocks ---------- */
  const rockGeo=k=>{const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position,v=new THREE.Vector3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+(fbm(v.x*1.6+k*7,v.y*1.6+v.z*1.3)-.5)*.75+(fbm(v.x*5+k,v.z*5)-.5)*.15;v.multiplyScalar(n);v.y*=.7;p.setXYZ(i,v.x,v.y,v.z)}
    g.computeVertexNormals();return g};
  const rockM=weatherize(new THREE.MeshStandardMaterial({map:rockT,color:0x9a958c,roughness:.92}));
  const mossM=weatherize(new THREE.MeshStandardMaterial({map:rockT,color:0x7d8a64,roughness:.95}));
  const rl=[[],[],[]],rm=[];
  for(let i=0;i<(mobile?90:170);i++){const r=26+R()*190,a=R()*PI*2,x=Math.sin(a)*r,z=Math.cos(a)*r;if(!ok(x,z,5))continue;const s=.4+R()**2*2.6;
    (R()<.3?rm:rl[i%3]).push({x,y:H(x,z)+s*.15,z,s,ry:R()*6,rx:(R()-.5)*.4});if(s>1)circles.push({x,z,r:s*.9})}
  // river stones
  for(let k=0;k<RS.length;k+=2){const p=RS[k];for(let j=0;j<2;j++){const side=R()<.5?-1:1,t=RS[Math.min(k+1,RS.length-1)].clone().sub(p).normalize();
    const d=RW+(R()-.3)*2.5,x=p.x-t.z*d*side,z=p.z+t.x*d*side,s=.25+R()*.6;rl[(k+j)%3].push({x,y:H(x,z)+s*.1,z,s,ry:R()*6})}}
  // waterfall cliff
  const cliff=[];const wy=H(WF.x,WF.z);
  for(let i=0;i<26;i++){const a=-1.9+R()*2.6+PI*.35,d=3+R()*9;const x=WF.x+Math.cos(a)*d+4,z=WF.z+Math.sin(a)*d-6;cliff.push({x,y:H(x,z)+R()*3,z,s:3+R()*4,sy:2+R()*3.5,ry:R()*6})}
  const geos=[rockGeo(1),rockGeo(2),rockGeo(3)];rl.forEach((l,k)=>inst(scene,geos[k],rockM,l));inst(scene,geos[0],mossM,rm);inst(scene,geos[1],rockM,cliff);

  /* ---------- water ---------- */
  const waterU={uTime:U.time,uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color(1,1,1)},uSky:{value:new THREE.Color(.5,.65,.8)},uDeep:{value:new THREE.Color(.03,.12,.14)},
    uFog:{value:new THREE.Color()},uFogN:{value:50},uFogF:{value:300},uRain:{value:0}};
  const waterVS=`varying vec3 vWP;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const waterFS=fall=>`uniform float uTime,uFogN,uFogF,uRain;uniform vec3 uSun,uSunCol,uSky,uDeep,uFog;varying vec3 vWP;varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float wav(vec2 p){return n(p)*.5+n(p*2.3+1.7)*.3+n(p*5.1-uTime*.7)*.2;}
    void main(){
      ${fall?'vec2 fp=vec2(vUv.x*6.,vUv.y*3.+uTime*2.6);':'vec2 fp=vec2(vUv.x*3.,vUv.y*1.6-uTime*.9);'}
      vec2 q=fp+vWP.xz*.15;float e=.06;float a=wav(q),bx=wav(q+vec2(e,0)),bz=wav(q+vec2(0,e));
      float rn=uRain*n(vWP.xz*6.+uTime*8.)*.6;
      vec3 N=normalize(vec3((a-bx)*${fall?'1.2':'2.2'}+rn*.3,1.,(a-bz)*${fall?'1.2':'2.2'}+rn*.3));
      ${fall?'N=normalize(vec3(N.x,.35,1.)+vec3(0.,0.,0.));':''}
      vec3 V=normalize(cameraPosition-vWP);float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);
      vec3 Rf=reflect(-V,N);vec3 skyc=mix(uSky*.6,uSky*.35,clamp(Rf.y,0.,1.));fr*=.75;
      float sp=pow(max(dot(Rf,normalize(uSun)),0.),180.)*3.5;
      float edge=abs(vUv.x-.5)*2.;
      vec3 shallow=mix(uDeep*2.4,vec3(.25,.3,.22),.35);
      vec3 base=mix(uDeep,shallow,smoothstep(.45,1.,edge));
      vec3 col=mix(base,skyc,fr*.6)+uSunCol*sp;
      float foam=smoothstep(.62,.9,wav(fp*1.6+3.))*${fall?'1.2':'smoothstep(.8,1.,edge)*.7+.05'};
      col=mix(col,vec3(.85,.9,.92)*(.3+.7*length(uSunCol)/1.7),clamp(foam,0.,1.));
      float fogF=smoothstep(uFogN,uFogF,length(cameraPosition-vWP));col=mix(col,uFog,fogF);
      gl_FragColor=vec4(col,${fall?'.9':'mix(.78,.97,fr)*smoothstep(1.,.86,edge)'});}`;
  const waterMat=new THREE.ShaderMaterial({uniforms:waterU,vertexShader:waterVS,fragmentShader:waterFS(false),transparent:true,depthWrite:false});
  const fallMat=new THREE.ShaderMaterial({uniforms:waterU,vertexShader:waterVS,fragmentShader:waterFS(true),transparent:true,depthWrite:false,side:THREE.DoubleSide});
  {const pos=[],uv=[],idx=[];let L=0;const W=RW+3;
    for(let i=0;i<RS.length;i++){const p=RS[i],q=RS[Math.min(i+1,RS.length-1)],o=RS[Math.max(i-1,0)],t=q.clone().sub(o).normalize();if(i)L+=p.distanceTo(RS[i-1]);
      pos.push(p.x+t.z*W,RL[i]+.02,p.z-t.x*W,p.x-t.z*W,RL[i]+.02,p.z+t.x*W);uv.push(0,L/12,1,L/12);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new THREE.Mesh(g,waterMat);m.renderOrder=2;scene.add(m);
    const pg=new THREE.CircleGeometry(11,40);pg.rotateX(-PI/2);const pu=pg.attributes.uv,pp=pg.attributes.position;for(let i=0;i<pu.count;i++){const r=Math.hypot(pp.getX(i),pp.getZ(i))/11;pu.setXY(i,.5+.5*r,Math.atan2(pp.getZ(i),pp.getX(i))*2)}
    const pm=new THREE.Mesh(pg,waterMat);pm.position.set(RS[0].x,RL[0]+.03,RS[0].z);pm.renderOrder=2;scene.add(pm);}
  // waterfall
  const top=H(WF.x,WF.z)+1.5,bot=RL[0];
  {const g=new THREE.PlaneGeometry(5,top-bot,1,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getY(i)+(top-bot)/2)/(top-bot);p.setZ(i,(1-t)**2*2.2)}
    const m=new THREE.Mesh(g,fallMat);m.position.set(WF.x,(top+bot)/2,WF.z);m.lookAt(RS[0].x,(top+bot)/2,RS[0].z);m.renderOrder=3;scene.add(m)}
  const fallBase=new THREE.Vector3().copy(RS[0]).lerp(new THREE.Vector3(WF.x,0,WF.z),.55);fallBase.y=bot+.3;

  /* ---------- falling leaves ---------- */
  const NL=mobile?60:140,lg=new THREE.PlaneGeometry(.14,.1);
  const flm=weatherize(new THREE.MeshStandardMaterial({map:leafT,alphaTest:.3,side:THREE.DoubleSide,roughness:.8}));
  const lf=new THREE.InstancedMesh(lg,flm,NL);lf.frustumCulled=false;scene.add(lf);
  const LS=[];for(let i=0;i<NL;i++){LS.push({p:new THREE.Vector3(0,-999,0),v:new THREE.Vector3(),r:new THREE.Euler(),s:R()*9,rest:R()*4});lf.setColorAt(i,new THREE.Color().setHSL(.06+R()*.2,.6,.45))}
  /* ---------- birds ---------- */
  const birdM=new THREE.MeshStandardMaterial({color:0x2a2622,side:THREE.DoubleSide,roughness:.8});
  const wingG=new THREE.BufferGeometry();wingG.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,0,0,.12,.55,0,0],3));wingG.computeVertexNormals();
  const flocks=[];for(let f=0;f<3;f++){const birds=[];for(let b=0;b<7;b++){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.25,3,6).rotateX(PI/2),birdM);g.add(body);
      const wl=new THREE.Mesh(wingG,birdM),wr=new THREE.Mesh(wingG,birdM);wr.scale.x=-1;g.add(wl,wr);g.scale.setScalar(1.6);scene.add(g);birds.push({g,wl,wr,o:new THREE.Vector3((R()-.5)*14,(R()-.5)*5,(R()-.5)*14),ph:R()*9})}
    flocks.push({birds,c:new THREE.Vector3((R()-.5)*200,45+R()*30,(R()-.5)*200),a:R()*6,r:50+R()*60,sp:.08+R()*.06})}

  let t=0;const M4=new THREE.Matrix4(),Qt=new THREE.Quaternion(),S1=new THREE.Vector3(1,1,1);
  function update(dt,cam,env,world){
    t+=dt;const cp=cam.position;
    for(const ch of chunks){const d=Math.hypot(ch.x-cp.x,ch.z-cp.z);ch.g.visible=d<(mobile?62:92)}
    // water lighting
    const sd=world.sun.position.clone().sub(cp).normalize();waterU.uSun.value.copy(sd);waterU.uSunCol.value.copy(world.sun.color).multiplyScalar(world.sun.intensity/3.4);
    waterU.uSky.value.copy(world.hemi.color).multiplyScalar(.55+.45*env.day);waterU.uFog.value.copy(scene.fog.color);waterU.uFogN.value=scene.fog.near;waterU.uFogF.value=scene.fog.far;waterU.uRain.value=env.w.rain;
    waterU.uDeep.value.setRGB(.02,.11,.12).multiplyScalar(.3+.7*env.day);
    // falling leaves
    const wd=U.windDir.value,ws=U.windStr.value;
    for(let i=0;i<NL;i++){const L=LS[i];
      if(L.p.y<-900||L.p.distanceTo(cp)>40){const a=R()*PI*2,d=4+R()*30;L.p.set(cp.x+Math.sin(a)*d,0,cp.z+Math.cos(a)*d);L.p.y=H(L.p.x,L.p.z)+5+R()*9;L.v.set(0,-.6-R()*.4,0);L.rest=0}
      const gy=H(L.p.x,L.p.z)+.03;
      if(L.p.y<=gy){L.p.y=gy;L.rest+=dt;if(L.rest>4)L.p.y=-999}
      else{L.s+=dt;L.p.x+=(wd.x*ws*2.2+Math.sin(L.s*2.3)*.7)*dt;L.p.z+=(wd.y*ws*2.2+Math.cos(L.s*1.9)*.7)*dt;L.p.y+=(-.7+Math.sin(L.s*3.1)*.35)*dt;L.r.set(L.s*2.1,L.s*1.3,L.s*2.7)}
      Qt.setFromEuler(L.r);M4.compose(L.p,Qt,S1);lf.setMatrixAt(i,M4)}
    lf.instanceMatrix.needsUpdate=true;lf.visible=env.w.snow<.5;
    // birds
    const showB=env.day>.5&&env.w.rain<.3;
    for(const f of flocks){f.a+=dt*f.sp;const cx=f.c.x+Math.sin(f.a)*f.r,cz=f.c.z+Math.cos(f.a)*f.r,cy=f.c.y+Math.sin(f.a*3)*4;const yaw=f.a+PI/2;
      for(const b of f.birds){b.g.visible=showB;if(!showB)continue;b.ph+=dt*(8+Math.sin(t+b.ph)*2);b.g.position.set(cx+b.o.x+Math.sin(t*.5+b.ph*.1)*2,cy+b.o.y,cz+b.o.z);b.g.rotation.set(0,yaw,Math.sin(t+b.ph)*.2);
        const fl=Math.sin(b.ph)*.7;b.wl.rotation.z=fl;b.wr.rotation.z=-fl}}
  }
  function birdNear(cp){let best=1e9;for(const f of flocks){const cx=f.c.x+Math.sin(f.a)*f.r,cz=f.c.z+Math.cos(f.a)*f.r;best=Math.min(best,Math.hypot(cx-cp.x,cz-cp.z))}return best}
  return{update,fallBase,birdNear};
}
