// العالم: التضاريس، القلعة، القرية، الطبيعة، الطقس والإضاءة
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {U,weatherize} from './shaders.js';

export const R=Math.random,PI=Math.PI,clamp=THREE.MathUtils.clamp;
export function ss(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export function fbm(x,y){let s=0,a=.5,f=1;for(let i=0;i<5;i++){s+=a*vn(x*f,y*f);f*=2;a*=.5}return s}

export const CX=0,CZ=-115;
export const STONE={x:0,z:6};
export const GRAVE={x:-62,z:-62};
export function onPath(x,z){return z<5&&z>CZ+20?Math.abs(x+Math.sin(z*.05)*3):99}
// ---------- river ----------
export const WF={x:126,z:-104};          // waterfall / spring
export const RW=4.2;                     // river half width
const RPTS=[[118,-92],[104,-62],[82,-26],[66,14],[72,60],[62,108],[46,158],[30,215]];
const curve=new THREE.CatmullRomCurve3(RPTS.map(([x,z])=>new THREE.Vector3(x,0,z)));
export const RS=curve.getSpacedPoints(240);
function baseH(x,z){
  const r=Math.hypot(x,z),rc=Math.hypot(x-CX,z-CZ),rg=Math.hypot(x-GRAVE.x,z-GRAVE.z);
  const f=ss(32,80,r)*ss(42,80,rc)*ss(5,16,onPath(x,z))*ss(14,30,rg);
  const cliff=(1-ss(4,20,Math.hypot(x-WF.x-4,z-WF.z+6)))*12;
  return (fbm(x*.011+7,z*.011+3)*24-9)*f+ss(170,280,r)*fbm(x*.006,z*.006)*90+fbm(x*.09,z*.09)*.5+cliff;
}
export const RL=RS.map(p=>baseH(p.x,p.z)-1.1);
RL[0]=baseH(RS[0].x,RS[0].z)-1.6;
for(let i=1;i<RL.length;i++)RL[i]=Math.min(RL[i],RL[i-1]-.01);
for(let k=0;k<4;k++)for(let i=1;i<RL.length-1;i++)RL[i]=Math.min(RL[i-1],(RL[i-1]+RL[i]+RL[i+1])/3);
const GN=380,GS=2,G0=-380,gD=new Float32Array(GN*GN).fill(999),gL=new Float32Array(GN*GN),gI=new Uint16Array(GN*GN);
for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=G0+i*GS,z=G0+j*GS;if(x<0||x>160||z<-140||z>240)continue;
  let bd=1e9,bi=0;for(let k=0;k<RS.length;k++){const dx=RS[k].x-x,dz=RS[k].z-z,d=dx*dx+dz*dz;if(d<bd){bd=d;bi=k}}
  const o=j*GN+i;gD[o]=Math.sqrt(bd);gL[o]=RL[bi];gI[o]=bi}
export function riverAt(x,z){const fx=(x-G0)/GS,fz=(z-G0)/GS,i=Math.floor(fx),j=Math.floor(fz);
  if(i<0||j<0||i>=GN-1||j>=GN-1)return{d:999,l:0,i:0};const u=fx-i,v=fz-j,o=j*GN+i;
  const d=(gD[o]*(1-u)+gD[o+1]*u)*(1-v)+(gD[o+GN]*(1-u)+gD[o+GN+1]*u)*v;
  const l=(gL[o]*(1-u)+gL[o+1]*u)*(1-v)+(gL[o+GN]*(1-u)+gL[o+GN+1]*u)*v;return{d,l,i:gI[o]}}
const pond=d=>1-ss(7,11,d);
export function H(x,z){
  let h=baseH(x,z);const r=riverAt(x,z);
  const dp=Math.hypot(x-RS[0].x,z-RS[0].z);
  if(r.d<RW+9||dp<12){const bed=r.l-1.2*Math.max(0,1-(r.d/RW)**2)-.15,bank=r.l+Math.max(0,r.d-RW)*.45;
    const t=r.d<RW?bed:Math.min(bank,h);h=h+(Math.min(h,t)-h)*(1-ss(RW,RW+9,r.d));
    if(dp<12){const pb=RL[0]-1.4*pond(dp);h=h+(Math.min(h,pb)-h)*pond(dp)}}
  return h;
}
export function waterDepth(x,z){const r=riverAt(x,z);if(r.d>RW+4&&Math.hypot(x-RS[0].x,z-RS[0].z)>11)return 0;return Math.max(0,r.l-H(x,z))}
// bridge
const BI=RS.reduce((b,p,i)=>Math.hypot(p.x-62,p.z-10)<Math.hypot(RS[b].x-62,RS[b].z-10)?i:b,0);
const bt=RS[Math.min(BI+1,RS.length-1)].clone().sub(RS[Math.max(BI-1,0)]).normalize();
export const BRIDGE={x:RS[BI].x,z:RS[BI].z,ux:-bt.z,uz:bt.x,len:2*(RW+5),w:2.6,y:0};
BRIDGE.y=Math.max(baseH(BRIDGE.x+BRIDGE.ux*BRIDGE.len/2,BRIDGE.z+BRIDGE.uz*BRIDGE.len/2),baseH(BRIDGE.x-BRIDGE.ux*BRIDGE.len/2,BRIDGE.z-BRIDGE.uz*BRIDGE.len/2),RL[BI]+1.4)+.15;
export function bridgeY(x,z){const dx=x-BRIDGE.x,dz=z-BRIDGE.z,u=dx*BRIDGE.ux+dz*BRIDGE.uz,v=-dx*BRIDGE.uz+dz*BRIDGE.ux;
  if(Math.abs(u)>BRIDGE.len/2||Math.abs(v)>BRIDGE.w/2)return -1e9;return BRIDGE.y+.6*(1-(2*u/BRIDGE.len)**2)}
export function GY(x,z){return Math.max(H(x,z),bridgeY(x,z))}
export function bridgePath(x,z){const ex=BRIDGE.x-BRIDGE.ux*BRIDGE.len/2,ez=BRIDGE.z-BRIDGE.uz*BRIDGE.len/2,ax=8,az=-2;
  const dx=ex-ax,dz=ez-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-ax-dx*t,z-az-dz*t)}
export const circles=[],boxes=[];
export function collide(p,rad){
  let hitAny=false;
  for(const c of circles){const dx=p.x-c.x,dz=p.z-c.z;if(Math.abs(dx)>c.r+rad||Math.abs(dz)>c.r+rad)continue;const d=Math.hypot(dx,dz),m=c.r+rad;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m;hitAny=true}}
  for(const b of boxes){const qx=clamp(p.x,b.x0,b.x1),qz=clamp(p.z,b.z0,b.z1),dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);
    if(d<rad){hitAny=true;if(d>1e-4){p.x=qx+dx/d*rad;p.z=qz+dz/d*rad}else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],m=Math.min(...o);if(m===o[0])p.x=b.x0-rad;else if(m===o[1])p.x=b.x1+rad;else if(m===o[2])p.z=b.z0-rad;else p.z=b.z1+rad}}}
  const r=Math.hypot(p.x,p.z);if(r>190){p.x*=190/r;p.z*=190/r;hitAny=true}
  return hitAny;
}

/* ---------- textures ---------- */
export function tex(size,draw,rep=1,srgb=true){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.repeat.set(rep,rep);return t}
const speck=(base,n,len)=>(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);for(let i=0;i<n;i++){const l=150+R()*105|0;g.strokeStyle=`rgb(${l},${l},${l})`;g.lineWidth=1+R();const x=R()*s,y=R()*s;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*len,y-R()*len);g.stroke()}};
export const grassT=tex(512,speck('#dcdcdc',9000,9),160);
export const plasterT=tex(256,speck('#e8e8e8',1500,3),1);
export const stoneT=tex(512,(g,s)=>{g.fillStyle='#5f5a52';g.fillRect(0,0,s,s);const rh=s/16;
  for(let r=0;r<16;r++){let x=-(r%2)*30;while(x<s){const w=50+R()*50,l=150+R()*70|0;g.fillStyle=`rgb(${l},${l-6},${l-16})`;g.fillRect(x+2,r*rh+2,w-4,rh-4);
    for(let k=0;k<30;k++){const m=l-30+R()*50|0;g.fillStyle=`rgba(${m},${m},${m},.35)`;g.fillRect(x+2+R()*(w-6),r*rh+2+R()*(rh-6),2,2)}x+=w}}});
export const roofT=tex(256,(g,s)=>{g.fillStyle='#ddd';g.fillRect(0,0,s,s);for(let r=0;r<16;r++)for(let c=0;c<16;c++){const l=170+R()*80|0;g.fillStyle=`rgb(${l},${l},${l})`;g.fillRect(c*16+(r%2)*8,r*16,14,13)}});
export const woodT=tex(256,(g,s)=>{g.fillStyle='#bbb';g.fillRect(0,0,s,s);for(let i=0;i<120;i++){const l=120+R()*120|0;g.strokeStyle=`rgb(${l},${l},${l})`;g.beginPath();const y=R()*s;g.moveTo(0,y);g.bezierCurveTo(s/3,y+R()*8,2*s/3,y-R()*8,s,y);g.stroke()}});
export const softT=tex(128,(g,s)=>{const gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,s,s)},1,false);

function sUV(g,f){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){const [a,b]=f(i,uv.getX(i),uv.getY(i));uv.setXY(i,a,b)}return g}
export function boxG(w,h,d,t=4){const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];return sUV(new THREE.BoxGeometry(w,h,d),(i,u,v)=>{const q=dims[i>>2];return[u*q[0]/t,v*q[1]/t]})}
export function cylG(rt,rb,h,s=20,t=4){const sx=2*PI*Math.max(rt,rb)/t,sy=h/t;return sUV(new THREE.CylinderGeometry(rt,rb,h,s),(i,u,v)=>[u*sx,v*sy])}
export const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.9,...o});
export const stone=std(0xb8b0a2,{map:stoneT}),stoneD=std(0x8f877b,{map:stoneT});
export const roofM=std(0x9c3b2a,{map:roofT}),wood=std(0x6b4a2f,{map:woodT}),dark=std(0x1c1612);
export function M(geo,mat,x,y,z,p){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const D=new THREE.Object3D();
function inst(scene,geo,mat,list,shadow=true){const im=new THREE.InstancedMesh(geo,mat,list.length);
  list.forEach((o,i)=>{D.position.set(o.x,o.y,o.z);D.rotation.set(o.rx||0,o.ry||0,o.rz||0);D.scale.set(o.sx||o.s||1,o.sy||o.s||1,o.sz||o.s||1);D.updateMatrix();im.setMatrixAt(i,D.matrix);if(o.c)im.setColorAt(i,o.c)});
  im.castShadow=shadow;im.receiveShadow=true;scene.add(im);return im}


/* ---------- ground textures ---------- */
const hsl=(h,s,l)=>`hsl(${h},${s}%,${l}%)`;
const gTex=tex(512,(g,s)=>{g.fillStyle='#4a7229';g.fillRect(0,0,s,s);
  for(let i=0;i<900;i++){g.fillStyle=hsl(70+R()*40,35+R()*20,18+R()*14);g.globalAlpha=.25;g.beginPath();g.arc(R()*s,R()*s,4+R()*14,0,7);g.fill()}g.globalAlpha=1;
  for(let i=0;i<16000;i++){const x=R()*s,y=R()*s,l=4+R()*9;g.strokeStyle=hsl(65+R()*45,35+R()*30,20+R()*30);g.lineWidth=.6+R()*1.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(R()-.5)*4,y-l/2,x+(R()-.5)*5,y-l);g.stroke()}
  for(let i=0;i<60;i++){g.fillStyle=['#f4f1d8','#e8d64a','#b88ad8'][i%3];g.beginPath();g.arc(R()*s,R()*s,1.3,0,7);g.fill()}});
const dTex=tex(512,(g,s)=>{g.fillStyle='#6a5236';g.fillRect(0,0,s,s);
  for(let i=0;i<1400;i++){g.fillStyle=hsl(25+R()*15,20+R()*20,18+R()*22);g.globalAlpha=.35;g.beginPath();g.arc(R()*s,R()*s,2+R()*10,0,7);g.fill()}g.globalAlpha=1;
  for(let i=0;i<700;i++){const x=R()*s,y=R()*s,r=1.5+R()*4,l=35+R()*35;g.fillStyle=hsl(30,8+R()*10,l*.7);g.beginPath();g.ellipse(x,y,r,r*.75,R()*3,0,7);g.fill();g.fillStyle=hsl(30,8,l);g.beginPath();g.ellipse(x-r*.25,y-r*.25,r*.5,r*.35,0,0,7);g.fill()}});
const rTex=tex(512,(g,s)=>{g.fillStyle='#77746d';g.fillRect(0,0,s,s);
  for(let i=0;i<900;i++){const l=30+R()*35;g.fillStyle=hsl(40,5,l);g.globalAlpha=.3;g.beginPath();g.arc(R()*s,R()*s,3+R()*18,0,7);g.fill()}g.globalAlpha=1;
  g.strokeStyle='#3a3834';for(let i=0;i<70;i++){let x=R()*s,y=R()*s;g.lineWidth=.5+R()*1.5;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){x+=(R()-.5)*40;y+=(R()-.5)*40;g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<220;i++){g.fillStyle=hsl(75+R()*20,30,30+R()*15);g.globalAlpha=.5;g.beginPath();g.arc(R()*s,R()*s,1+R()*4,0,7);g.fill()}g.globalAlpha=1});
export const barkT=tex(256,(g,s)=>{g.fillStyle='#5a4130';g.fillRect(0,0,s,s);for(let i=0;i<260;i++){const l=12+R()*22;g.strokeStyle=hsl(25,25,l);g.lineWidth=1+R()*3;const x=R()*s;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+(R()-.5)*16,s/3,x+(R()-.5)*16,2*s/3,x+(R()-.5)*10,s);g.stroke()}});
export const plankT=tex(256,(g,s)=>{for(let i=0;i<8;i++){const l=28+R()*14;g.fillStyle=hsl(28,35,l);g.fillRect(0,i*32,s,32);g.fillStyle='#2a1c12';g.fillRect(0,i*32,s,2);
  for(let k=0;k<40;k++){g.strokeStyle=hsl(28,30,l-8);g.beginPath();const y=i*32+3+R()*27;g.moveTo(0,y);g.lineTo(s,y+(R()-.5)*3);g.stroke()}}});

const WEATHERS={clear:{cloud:.28,rain:0,snow:0,fog:0,wind:.35,dark:0},cloudy:{cloud:.7,rain:0,snow:0,fog:.1,wind:.6,dark:.25},
  rain:{cloud:.92,rain:.6,snow:0,fog:.25,wind:.8,dark:.45},storm:{cloud:1,rain:1,snow:0,fog:.3,wind:1.5,dark:.72},
  snow:{cloud:.85,rain:0,snow:1,fog:.35,wind:.5,dark:.3},fog:{cloud:.55,rain:0,snow:0,fog:1,wind:.15,dark:.15}};
export const WEATHER_NAMES={clear:'صافي',cloudy:'غائم',rain:'مطر',storm:'عاصفة',snow:'ثلج',fog:'ضباب'};
const PRESET={day:[10,'clear'],night:[0.5,'clear'],golden:[17,'clear'],storm:[15,'storm'],sunset:[17.8,'clear'],dawn:[6.6,'clear'],cloudy:[11,'cloudy'],fog:[8,'fog'],rain:[14,'rain'],nightstorm:[23,'storm'],snow:[12,'snow'],snownight:[21.5,'snow'],blizzard:[15,'snow'],fognight:[22,'fog'],dusk:[18.4,'cloudy']};

export function buildWorld(scene,ren,mobile){
  scene.fog=new THREE.Fog(0xc9d9e6,70,330);
  const sky=new Sky();sky.scale.setScalar(1200);scene.add(sky);
  const hemi=new THREE.HemisphereLight(0xcfe3ff,0x56662f,.55);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff0d2,3.4);
  sun.castShadow=true;const SM=mobile?1024:2048;sun.shadow.mapSize.set(SM,SM);
  Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:300});
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
  const sunDir=new THREE.Vector3(),lightDir=new THREE.Vector3(),pm=new THREE.PMREMGenerator(ren);let envRT=null;

  const sg=new THREE.BufferGeometry(),sp=[];for(let i=0;i<2200;i++){const v=new THREE.Vector3().randomDirection();v.y=Math.abs(v.y)+.03;v.normalize().multiplyScalar(900);sp.push(v.x,v.y,v.z)}
  sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.9,depthWrite:false}));scene.add(stars);
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:softT,color:new THREE.Color(3,3.2,3.6),fog:false,depthWrite:false,transparent:true}));moon.scale.setScalar(70);scene.add(moon);
  // fireflies
  const fg=new THREE.BufferGeometry(),fp=new Float32Array(220*3),fseed=[];
  for(let i=0;i<220;i++){const r=10+R()*70,a=R()*PI*2;fseed.push({x:Math.sin(a)*r,z:Math.cos(a)*r,p:R()*9})}
  fg.setAttribute('position',new THREE.BufferAttribute(fp,3));
  const flies=new THREE.Points(fg,new THREE.PointsMaterial({map:softT,color:new THREE.Color(4,5,1.2),size:.5,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));flies.frustumCulled=false;scene.add(flies);
  // rain
  const RN=mobile?1400:3200,rg=new THREE.BufferGeometry(),rp=new Float32Array(RN*6);
  for(let i=0;i<RN;i++){const x=(R()-.5)*70,y=R()*35,z=(R()-.5)*70;rp.set([x,y,z,x+.05,y-.8,z],i*6)}
  rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
  const rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xb4c2d2,transparent:true,opacity:.42}));rain.frustumCulled=false;scene.add(rain);
  // snow
  const SN=mobile?1500:3500,sng=new THREE.BufferGeometry(),snp=new Float32Array(SN*3),snS=new Float32Array(SN);
  for(let i=0;i<SN;i++){snp.set([(R()-.5)*70,R()*30,(R()-.5)*70],i*3);snS[i]=R()*9}
  sng.setAttribute('position',new THREE.BufferAttribute(snp,3));
  const snowP=new THREE.Points(sng,new THREE.PointsMaterial({map:softT,color:0xffffff,size:.16,transparent:true,opacity:.95,depthWrite:false}));snowP.frustumCulled=false;scene.add(snowP);
  // mist
  const MN=46,mg=new THREE.BufferGeometry(),mp=new Float32Array(MN*3);mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
  const mist=new THREE.Points(mg,new THREE.PointsMaterial({map:softT,color:0xffffff,size:46,transparent:true,opacity:0,depthWrite:false}));mist.frustumCulled=false;scene.add(mist);let mistInit=false;
  // clouds
  const cloudMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,
    uniforms:{uTime:{value:0},uCover:{value:.3},uDark:{value:0},uFlash:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color(1,1,1)},uSky:{value:new THREE.Color(.6,.7,.8)},uWind:{value:new THREE.Vector2(1,.3)}},
    vertexShader:`varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uTime,uCover,uDark,uFlash;uniform vec3 uSun,uSunCol,uSky;uniform vec2 uWind;varying vec3 vWP;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){vec2 p=vWP.xz*.0022+uWind*uTime*.006;float c=fbm(p)*.7+fbm(p*2.9+3.1)*.3;
        float d=smoothstep(1.-uCover-.05,1.-uCover+.3,c);
        float lit=clamp(1.-(fbm(p+uSun.xz*.06)-c)*3.,0.,1.);
        float edge=1.-smoothstep(500.,1500.,length(vWP.xz-cameraPosition.xz));
        vec3 bright=uSunCol*(.55+.7*lit)+uSky*.45;vec3 shade=mix(uSky*.7+uSunCol*.15,vec3(.16,.17,.2),uDark);
        vec3 col=mix(bright,shade,clamp(d*.55+uDark*.7,0.,1.))+uFlash*vec3(2.,2.2,2.6)*d;
        gl_FragColor=vec4(col,d*edge*(.85+.15*uDark));}`});
  const clouds=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000).rotateX(-PI/2),cloudMat);clouds.renderOrder=-1;clouds.frustumCulled=false;scene.add(clouds);

  /* ---------- environment state ---------- */
  const env={time:10,cycle:false,speed:24/600,weather:'clear',w:{...WEATHERS.clear},wet:0,snowAcc:0,flash:0,day:1,dark:0,lastEl:-99,lastDark:-9,pmT:0,night:0};
  const winMat=std(0x2d3a44,{emissive:0xffa64a,emissiveIntensity:1.2});
  const C=(h)=>new THREE.Color(h),tc=new THREE.Color(),tc2=new THREE.Color();
  function setWeather(n,instant){env.weather=n;if(instant){env.w={...WEATHERS[n]};env.wet=n==='storm'||n==='rain'?1:0;env.snowAcc=n==='snow'?1:0}}
  function setTime(h){env.time=((h%24)+24)%24}
  function setAtmo(name){const[t,w]=PRESET[name];env.cycle=false;setTime(t);setWeather(w,true);env.lastEl=-99;applyEnv(0,true)}
  function refreshEnv(){const s2=new THREE.Scene();const sk=sky.clone();sk.material=sky.material;s2.add(sk);if(env.day<.3)s2.background=new THREE.Color(.02,.03,.06);
    if(envRT)envRT.dispose();envRT=pm.fromScene(s2,.04);scene.environment=envRT.texture}
  function applyEnv(dt,force){
    const T=WEATHERS[env.weather],k=force?1:Math.min(1,dt*.12);for(const q in env.w)env.w[q]+=(T[q]-env.w[q])*k;const w=env.w;
    if(env.cycle)env.time=(env.time+dt*env.speed)%24;
    const t=env.time,el=62*Math.sin((t-6)/12*PI),az=90+((t-6)/12)*180;
    sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-el),THREE.MathUtils.degToRad(az));
    const day=ss(-6,8,el),dark=w.dark;env.day=day;env.dark=dark;env.night=1-day;env.el=el;
    const u=sky.material.uniforms;u.sunPosition.value.copy(sunDir);u.turbidity.value=6+12*dark;
    u.rayleigh.value=(1.6+1.6*(1-ss(4,25,el))*ss(-4,2,el))*(1-.7*dark);u.mieCoefficient.value=.005+.018*dark;u.mieDirectionalG.value=.82;
    if(el>-1){lightDir.copy(sunDir);lightDir.y=Math.max(lightDir.y,.08);lightDir.normalize();
      sun.color.copy(C(0xff7a3a)).lerp(C(0xfff2dc),ss(0,30,el));sun.intensity=3.4*ss(-1,10,el)*(1-dark*.8)}
    else{lightDir.copy(sunDir).negate();lightDir.y=Math.max(lightDir.y,.35);lightDir.normalize();sun.color.setHex(0x8fb0ff);sun.intensity=1.05*(1-dark*.7)*ss(-1,-8,el)}
    const gold=(1-ss(3,22,el))*ss(-5,1,el);
    tc.copy(C(0x2a3a60)).lerp(C(0xcfe3ff),day).lerp(C(0xffb38a),gold*.7).lerp(C(0x7d8794),dark*.7);hemi.color.copy(tc);
    hemi.groundColor.copy(C(0x0d140c)).lerp(C(0x56662f),day);hemi.intensity=(.22+.36*day)*(1-dark*.2);
    tc.copy(C(0x0b1322)).lerp(C(0xc9d9e6),day).lerp(C(0xd89878),gold*.8).lerp(C(0x58616c),dark*day*.85).lerp(C(0xd8dee6),w.snow*day*.5);scene.fog.color.copy(tc);
    const fn=30+40*day,ff=180+150*day;scene.fog.near=fn*(1-w.fog*.9)*(1-w.rain*.3);scene.fog.far=ff*(1-w.fog*.72)*(1-w.rain*.25)*(1-w.snow*.3);
    ren.toneMappingExposure=(.95-.33*day)*(1+.3*dark*day);
    stars.material.opacity=(1-day)*(1-w.cloud*.85);stars.visible=stars.material.opacity>.02;moon.visible=day<.6;moon.material.opacity=(1-day)*(1-w.cloud*.6);
    cloudMat.uniforms.uCover.value=w.cloud*.72+.05;cloudMat.uniforms.uDark.value=dark;cloudMat.uniforms.uSun.value.copy(sunDir);
    cloudMat.uniforms.uSunCol.value.copy(tc2.copy(C(0xffffff)).lerp(C(0xffa070),gold).multiplyScalar(Math.max(.08,day*1.3)));
    cloudMat.uniforms.uSky.value.copy(C(0x1a2236)).lerp(C(0x9fb8d8),day).lerp(C(0xc88870),gold*.6);
    U.windStr.value=w.wind*(.75+.25*Math.sin(U.time.value*.13));const wa=.35+Math.sin(U.time.value*.017)*.9;U.windDir.value.set(Math.cos(wa),Math.sin(wa));
    if(w.rain>.1)env.wet=Math.min(1,env.wet+dt*.06*w.rain);else env.wet=Math.max(0,env.wet-dt*.012);
    if(w.snow>.1)env.snowAcc=Math.min(1,env.snowAcc+dt*.025*w.snow);else env.snowAcc=Math.max(0,env.snowAcc-dt*.01);
    U.wet.value=env.wet;U.snow.value=env.snowAcc;
    winMat.emissiveIntensity=.5+3*(1-day)+dark;
    rain.visible=w.rain>.03;rain.geometry.setDrawRange(0,Math.floor(RN*2*Math.min(1,w.rain)));
    snowP.visible=w.snow>.03;snowP.geometry.setDrawRange(0,Math.floor(SN*Math.min(1,w.snow)));
    flies.visible=day<.3&&w.rain<.2&&w.snow<.2;
    const morning=t>4.5&&t<9?Math.sin((t-4.5)/4.5*PI):0;mist.material.opacity=Math.min(.32,w.fog*.22+morning*.16*(1-dark));mist.visible=mist.material.opacity>.01;mist.material.color.copy(scene.fog.color).lerp(C(0xffffff),.3);
    torches.forEach(x=>x.userData.on=day<.65||dark>.5);
    env.pmT-=dt;if(force||(env.pmT<=0&&(Math.abs(el-env.lastEl)>2.5||Math.abs(dark-env.lastDark)>.08))){env.pmT=.6;env.lastEl=el;env.lastDark=dark;refreshEnv()}
  }

  /* ---------- ground ---------- */
  {
    const g=new THREE.PlaneGeometry(760,760,260,260);g.rotateX(-PI/2);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i)));
    g.computeVertexNormals();const nrm=g.attributes.normal;
    const col=[],mix=[];
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),ny=nrm.getY(i),rv=riverAt(x,z);
      let dirt=Math.max(1-ss(1.5,4,onPath(x,z)),1-ss(1.2,3,bridgePath(x,z)),Math.hypot(x-CX,z-CZ)<30?.75:0,(1-ss(14,26,Math.hypot(x-GRAVE.x,z-GRAVE.z)))*.7,(1-ss(3,7,Math.hypot(x-STONE.x,z-STONE.z)))*.8);
      let rock=Math.max(ss(16,32,y),ss(.86,.66,ny));
      if(rv.d<RW+3)dirt=Math.max(dirt,.85*(1-ss(RW+1,RW+3,rv.d)));if(rv.d<RW-.5)rock=Math.max(rock,.5);
      if(Math.hypot(x-WF.x,z-WF.z)<22)rock=Math.max(rock,ss(.95,.8,ny));
      const snow=ss(52,72,y);rock=Math.min(rock,1-snow);dirt=Math.min(dirt,1-snow-rock);const grass=Math.max(0,1-dirt-rock-snow);
      mix.push(grass,Math.max(0,dirt),rock,snow);
      const nv=fbm(x*.02,z*.02),dry=ss(.55,.8,fbm(x*.01+40,z*.01));col.push(.85+nv*.3+dry*.15,.88+nv*.25+dry*.05,.85+nv*.2-dry*.25)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('aMix',new THREE.Float32BufferAttribute(mix,4));
    const gm=std(0xffffff,{vertexColors:true,bumpMap:grassT,bumpScale:.8,roughness:.95});
    gm.onBeforeCompile=sh=>{sh.uniforms.tG={value:gTex};sh.uniforms.tD={value:dTex};sh.uniforms.tR={value:rTex};
      sh.vertexShader='attribute vec4 aMix;varying vec4 vMix;varying vec3 vWP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMix=aMix;vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader='uniform sampler2D tG,tD,tR;varying vec4 vMix;varying vec3 vWP;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
        vec2 wuv=vWP.xz;vec3 cg=mix(texture2D(tG,wuv*.31).rgb,texture2D(tG,wuv*.067).rgb,.45);
        vec3 cd=mix(texture2D(tD,wuv*.23).rgb,texture2D(tD,wuv*.05).rgb,.35);vec3 cr=texture2D(tR,wuv*.11).rgb;
        diffuseColor.rgb*=cg*vMix.x+cd*vMix.y+cr*vMix.z+vec3(.92,.94,.97)*vMix.w;`)};
    gm.customProgramCacheKey=()=>'ground';weatherize(gm);
    const mesh=M(g,gm,0,0,0,scene);mesh.castShadow=false;
  }

  /* ---------- castle ---------- */
  const flags=[];

  {
    const b=H(CX,CZ)-1,S=26,WH=12,T=2.8,mer=[];
    const wall=(x,z,w,d)=>{M(boxG(w,WH,d),stone,x,b+WH/2,z,scene);boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
      const L=Math.max(w,d),n=Math.floor(L/2.2);for(let i=0;i<n;i++){const o=-L/2+1.1+i*2.2;mer.push(w>d?{x:x+o,y:b+WH+.6,z,sx:1.1,sy:1.2,sz:d}:{x,y:b+WH+.6,z:z+o,sx:w,sy:1.2,sz:1.1})}};
    const tower=(x,z,r,h)=>{M(cylG(r,r*1.1,h),stone,x,b+h/2,z,scene);M(new THREE.ConeGeometry(r*1.3,r*1.9,20),roofM,x,b+h+r*.95,z,scene);circles.push({x,z,r:r+.3});
      for(let i=0;i<12;i++){const a=i/12*PI*2;mer.push({x:x+Math.cos(a)*r*1.05,y:b+h-.2,z:z+Math.sin(a)*r*1.05,sx:1,sy:1.2,sz:1,ry:-a})}
      M(new THREE.CylinderGeometry(.07,.07,4),wood,x,b+h+r*1.9+1.4,z,scene);
      const fg=new THREE.PlaneGeometry(2.2,1.2,10,1);fg.translate(1.1,0,0);const f=M(fg,std(0xc9231b,{side:THREE.DoubleSide,roughness:.7}),x,b+h+r*1.9+2.7,z,scene);flags.push(f)};
    wall(CX,CZ-S,2*S+T,T);wall(CX-S,CZ,T,2*S);wall(CX+S,CZ,T,2*S);
    const L=S-5;wall(CX-(5+L/2),CZ+S,L,T);wall(CX+(5+L/2),CZ+S,L,T);
    M(boxG(10,3.5,T+.6),stone,CX,b+WH-1.75,CZ+S,scene);
    for(let i=0;i<6;i++)M(new THREE.BoxGeometry(.18,3,.18),dark,CX-3.75+i*1.5,b+WH-4.5,CZ+S,scene);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([i,j])=>tower(CX+i*S,CZ+j*S,4.6,17));
    tower(CX-7.4,CZ+S+.5,3.1,15);tower(CX+7.4,CZ+S+.5,3.1,15);
    M(boxG(20,18,16),stoneD,CX,b+9,CZ-8,scene);boxes.push({x0:CX-10,x1:CX+10,z0:CZ-16,z1:CZ});
    for(let i=0;i<9;i++)mer.push({x:CX-9+i*2.25,y:b+18.6,z:CZ,sx:1.1,sy:1.2,sz:1.1});
    tower(CX+6,CZ-12,3.8,30);
    for(const x of[-6,0,6])for(const y of[7,12])M(new THREE.BoxGeometry(1.1,2.2,.3),std(0x1a1410,{emissive:0xff9a40,emissiveIntensity:.4}),CX+x,b+y,CZ+.05,scene);
    [-3.5,3.5].forEach(x=>{M(new THREE.PlaneGeometry(2.4,7),std(0xa31c16,{side:THREE.DoubleSide}),CX+x,b+12,CZ+.2,scene);M(new THREE.PlaneGeometry(.5,7),std(0xe3b23c),CX+x,b+12,CZ+.25,scene)});
    inst(scene,new THREE.BoxGeometry(1,1,1),stone,mer);
  }

  /* ---------- village: stone & timber cottages ---------- */
  const torches=[],chimneys=[];
  const torch=(x,z)=>{const y=H(x,z);M(new THREE.CylinderGeometry(.06,.08,2.2,6),wood,x,y+1.1,z,scene);M(new THREE.CylinderGeometry(.14,.08,.25,8),dark,x,y+2.25,z,scene);
    const f=new THREE.Sprite(new THREE.SpriteMaterial({map:softT,color:new THREE.Color(6,2.6,.6),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));f.position.set(x,y+2.55,z);f.scale.setScalar(.8);scene.add(f);
    f.userData={base:new THREE.Vector3(x,y+2.5,z),on:false};torches.push(f);circles.push({x,z,r:.2})};
  {
    const plank=std(0x8a6444,{map:plankT,roughness:.85}),stoneW=std(0xb8b0a2,{map:stoneT,roughness:.95}),roofs=[0x6e4a36,0x5d3b2c,0x7a3a28,0x4a4440];
    const rmats=roofs.map(c=>std(c,{map:roofT,roughness:.8}));
    for(let i=0;i<13;i++){
      const a=i/13*PI*2+.2;if(Math.abs(a-PI)<.5)continue;
      const r=48+R()*20,x=Math.sin(a)*r,z=Math.cos(a)*r;if(riverAt(x,z).d<RW+10||bridgePath(x,z)<6)continue;
      const base=H(x,z),w=5.5+R()*3,d=5+R()*2.5,h1=2.4,h2=2.4+R()*.8,g=new THREE.Group();g.position.set(x,base,z);g.rotation.y=Math.atan2(-x,-z);scene.add(g);
      M(boxG(w,h1+3,d,3),stoneW,0,(h1+3)/2-3,0,g);
      M(boxG(w+.3,h2,d+.3,2.5),plank,0,h1+h2/2,0,g);
      for(const s of[-1,1]){M(new THREE.BoxGeometry(.22,h1+h2,.22),wood,s*(w/2+.17),(h1+h2)/2,d/2+.17,g);M(new THREE.BoxGeometry(.22,h1+h2,.22),wood,s*(w/2+.17),(h1+h2)/2,-d/2-.17,g)}
      M(new THREE.BoxGeometry(w+.5,.22,d+.5),wood,0,h1,0,g);
      const rh=2.2+R()*.8,ro=M(new THREE.ConeGeometry(1,1,4).rotateY(PI/4),rmats[i%4],0,0,0,g);ro.scale.set(w*1.25/1.414,rh,d*1.3/1.414);ro.position.y=h1+h2+rh/2;
      // porch
      const pd=1.8;M(new THREE.BoxGeometry(w*.8,.15,pd),plank,0,.35,d/2+pd/2,g);
      for(const s of[-1,1])M(new THREE.BoxGeometry(.16,2.4,.16),wood,s*w*.37,1.5,d/2+pd-.15,g);
      M(new THREE.BoxGeometry(w*.85,.12,pd+.4),rmats[i%4],0,2.75,d/2+pd/2,g).rotation.x=.18;
      M(new THREE.BoxGeometry(w*.8,.08,.08),wood,0,1.1,d/2+pd-.15,g);
      M(boxG(1.1,2,.18),plank,0,1.4,d/2+.06,g);
      for(const s of[-1,1]){M(new THREE.BoxGeometry(.85,.85,.12),winMat,s*w/3.2,1.5,d/2+.04,g);M(new THREE.BoxGeometry(.85,.85,.12),winMat,s*w/3.2,h1+1.2,d/2+.2,g);
        M(new THREE.BoxGeometry(.95,.08,.2),wood,s*w/3.2,1.05,d/2+.1,g)}
      M(new THREE.BoxGeometry(.85,.85,.12),winMat,w/2+.2,h1+1.2,0,g).rotation.y=PI/2;
      const ch=M(boxG(.8,3.2,.8,2),stoneW,w/4,h1+h2+1.2,-d/5,g);
      g.updateMatrixWorld(true);chimneys.push(ch.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1.7,0)));
      circles.push({x,z,r:Math.max(w,d)*.62});
      const dir=new THREE.Vector3(-x,0,-z).normalize();torch(x+dir.x*(d/2+3)+dir.z*2.5,z+dir.z*(d/2+3)-dir.x*2.5);
    }
    const wb=H(14,-6);M(cylG(1.3,1.4,1,16),stone,14,wb+.4,-6,scene);M(new THREE.CylinderGeometry(1.05,1.05,.2,16),std(0x2a4a5a,{roughness:.1,metalness:.2}),14,wb+.85,-6,scene);
    [-1,1].forEach(s=>M(new THREE.BoxGeometry(.15,2.4,.15),wood,14+s*1.1,wb+1.6,-6,scene));M(new THREE.ConeGeometry(1.8,1,4).rotateY(PI/4),roofM,14,wb+3.2,-6,scene);
    circles.push({x:14,z:-6,r:1.6});
    torch(-5,-2);torch(5,-2);torch(-6,14);torch(6,14);
    // fences along the castle road
    const posts=[],rails=[];
    for(const side of[-1,1])for(let zz=-10;zz>-46;zz-=2.6){const cx=-Math.sin(zz*.05)*3+side*4.2,x=cx,y=H(x,zz);posts.push({x,y:y+.55,z:zz,sx:.14,sy:1.1,sz:.14});
      const z2=zz-2.6,x2=-Math.sin(z2*.05)*3+side*4.2;if(z2>-46)for(const hy of[.45,.85]){const y2=H(x2,z2);rails.push({x:(x+x2)/2,y:(y+y2)/2+hy,z:(zz+z2)/2,sx:.07,sy:.09,sz:Math.hypot(x2-x,z2-zz),ry:Math.atan2(x2-x,z2-zz),rx:-Math.atan2(y2-y,2.6)})}}
    inst(scene,new THREE.BoxGeometry(1,1,1),wood,posts);inst(scene,new THREE.BoxGeometry(1,1,1),wood,rails);
  }

  /* ---------- wooden bridge ---------- */
  {
    const B=BRIDGE,g=new THREE.Group();g.position.set(B.x,B.y,B.z);g.rotation.y=Math.atan2(-B.uz,B.ux);scene.add(g);
    const plank=std(0x7a5638,{map:plankT,roughness:.8}),n=18,L=B.len;
    const arch=u=>.6*(1-(2*u/L)**2);
    for(let i=0;i<n;i++){const u=-L/2+(i+.5)*L/n;const p=M(new THREE.BoxGeometry(L/n*.92,.12,B.w),plank,u,arch(u)-.06,0,g);p.rotation.z=-Math.atan(-.6*8*u/(L*L))*1;p.rotation.y=(R()-.5)*.03}
    for(const s of[-1,1]){for(let i=0;i<=6;i++){const u=-L/2+i*L/6;M(new THREE.BoxGeometry(.14,1.1,.14),wood,u,arch(u)+.45,s*(B.w/2-.05),g)}
      for(let i=0;i<6;i++){const u1=-L/2+i*L/6,u2=u1+L/6,y1=arch(u1)+.95,y2=arch(u2)+.95;const r=M(new THREE.BoxGeometry(Math.hypot(L/6,y2-y1),.1,.1),wood,(u1+u2)/2,(y1+y2)/2,s*(B.w/2-.05),g);r.rotation.z=Math.atan2(y2-y1,L/6)}
      M(new THREE.BoxGeometry(L,.25,.18),wood,0,-.1,s*(B.w/2),g)}
    for(const e of[-1,1])M(new THREE.CylinderGeometry(.25,.3,3,8),wood,e*(RW+.6),-1.4,0,g);
  }
  /* ---------- sacred stone (حجر النور) ---------- */
  const runeMat=new THREE.MeshStandardMaterial({color:0x103040,emissive:new THREE.Color(.3,1.6,2.4),emissiveIntensity:1,roughness:.4});
  {
    const y=H(STONE.x,STONE.z);
    M(cylG(2.6,3,.6,10),stone,STONE.x,y+.2,STONE.z,scene);
    const p=M(new THREE.CylinderGeometry(.7,1.05,5,6),std(0x6f7a80,{map:stoneT,flatShading:true,roughness:.6}),STONE.x,y+3,STONE.z,scene);
    for(let i=0;i<6;i++){const a=i/6*PI*2+PI/6;const r=M(new THREE.BoxGeometry(.12,3.4,.05),runeMat,Math.sin(a)*.88,0,Math.cos(a)*.88,p);r.rotation.y=a;r.rotation.x=-.07}
    M(new THREE.OctahedronGeometry(.6),runeMat,STONE.x,y+6.2,STONE.z,scene).name='stoneGem';
    circles.push({x:STONE.x,z:STONE.z,r:1.4});
  }

  /* ---------- graveyard ---------- */
  {
    const gy=H(GRAVE.x,GRAVE.z),tm=std(0x8a8a86,{map:stoneT,roughness:.95});
    for(let i=0;i<22;i++){const a=R()*PI*2,r=4+R()*12,x=GRAVE.x+Math.sin(a)*r,z=GRAVE.z+Math.cos(a)*r,y=H(x,z);
      const t=M(R()<.6?boxG(.9,1.4,.25,1):boxG(.25,1.6,.25,1),tm,x,y+.55,z,scene);t.rotation.set((R()-.5)*.3,R()*.6-.3,(R()-.5)*.3);
      if(t.geometry.parameters.width<.3)M(new THREE.BoxGeometry(.9,.22,.22),tm,0,.4,0,t)}
    for(let i=0;i<5;i++){const a=R()*PI*2,x=GRAVE.x+Math.sin(a)*14,z=GRAVE.z+Math.cos(a)*14,y=H(x,z),g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
      const tr=M(new THREE.CylinderGeometry(.15,.35,5,6),std(0x2e2620),0,2.5,0,g);
      for(let k=0;k<4;k++){const br=M(new THREE.CylinderGeometry(.04,.1,2,5),std(0x2e2620),0,1+k*.5,0,tr);br.rotation.set(R()*1.2-.6,R()*6,.8+R()*.5);br.position.y=.5+k*.4}}
    // iron fence
    const fm=std(0x1d1d1f,{metalness:.8,roughness:.5}),fl=[];
    for(let i=0;i<60;i++){const a=i/60*PI*2;if(Math.abs(a-.8)<.25)continue;const x=GRAVE.x+Math.sin(a)*18,z=GRAVE.z+Math.cos(a)*18;fl.push({x,y:H(x,z)+.8,z,sx:.08,sy:1.6,sz:.08})}
    inst(scene,new THREE.BoxGeometry(1,1,1),fm,fl);
  }


  let tt=0;
  function update(dt,camPos,fx){
    tt+=dt;U.time.value=tt;applyEnv(dt,false);
    sun.position.copy(camPos).addScaledVector(lightDir,140);sun.target.position.copy(camPos);
    sky.position.copy(camPos);stars.position.copy(camPos);moon.position.copy(lightDir).multiplyScalar(800).add(camPos);
    clouds.position.set(camPos.x,camPos.y+260,camPos.z);cloudMat.uniforms.uTime.value=tt;cloudMat.uniforms.uWind.value.copy(U.windDir.value);
    env.flash=Math.max(0,env.flash-dt*4);cloudMat.uniforms.uFlash.value=env.flash;
    for(const f of flags)f.rotation.y=Math.sin(tt*2*(.5+U.windStr.value)+f.position.x)*.4;
    for(const t of torches){t.visible=t.userData.on;if(!t.userData.on)continue;t.scale.setScalar(.7+Math.sin(tt*17+t.position.x)*.08+R()*.08);
      if(fx&&R()<.5&&t.position.distanceToSquared(camPos)<3600)fx.flame(t.userData.base)}
    if(fx&&R()<.25)for(const c of chimneys)if(c.distanceToSquared(camPos)<14400&&R()<.3)fx.smoke(c,1,[.42,.42,.44],1.1);
    const wx=U.windDir.value.x*U.windStr.value,wz=U.windDir.value.y*U.windStr.value;
    if(rain.visible){const a=rain.geometry.attributes.position.array;for(let i=0;i<a.length;i+=6){a[i+1]-=dt*28;a[i+4]-=dt*28;a[i]+=wx*dt*4;a[i+3]=a[i]+wx*.25+.03;if(a[i+4]<-2){const x=(R()-.5)*70,z=(R()-.5)*70,y=33;a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=x+.05;a[i+4]=y-.8;a[i+5]=z}}
      rain.geometry.attributes.position.needsUpdate=true;rain.position.set(camPos.x,camPos.y-8,camPos.z)}
    if(snowP.visible){for(let i=0;i<SN;i++){const o=i*3;snp[o+1]-=dt*(1+snS[i]*.08);snp[o]+=(wx*1.5+Math.sin(tt+snS[i])*.4)*dt;snp[o+2]+=(wz*1.5+Math.cos(tt*.8+snS[i])*.4)*dt;
        if(snp[o+1]<-4){snp[o+1]=26;snp[o]=(R()-.5)*70;snp[o+2]=(R()-.5)*70}if(Math.abs(snp[o])>36)snp[o]*=-.98;if(Math.abs(snp[o+2])>36)snp[o+2]*=-.98}
      sng.attributes.position.needsUpdate=true;snowP.position.set(camPos.x,camPos.y-6,camPos.z)}
    if(mist.visible){for(let i=0;i<MN;i++){const o=i*3;if(!mistInit||Math.hypot(mp[o]-camPos.x,mp[o+2]-camPos.z)>90){const a=R()*PI*2,d=10+R()*80;mp[o]=camPos.x+Math.sin(a)*d;mp[o+2]=camPos.z+Math.cos(a)*d;mp[o+1]=H(mp[o],mp[o+2])+1.5+R()*3}
        mp[o]+=wx*dt*.8;mp[o+2]+=wz*dt*.8}mistInit=true;mg.attributes.position.needsUpdate=true}
    if(flies.visible){for(let i=0;i<fseed.length;i++){const s=fseed[i];fp[i*3]=s.x+Math.sin(tt*.3+s.p)*3;fp[i*3+1]=H(s.x,s.z)+1+Math.sin(tt*.7+s.p*2)*.8;fp[i*3+2]=s.z+Math.cos(tt*.25+s.p)*3}
      fg.attributes.position.needsUpdate=true;flies.material.opacity=.6+Math.sin(tt*3)*.3}
  }
  function surfaceAt(x,z,y){
    if(bridgeY(x,z)>-1e8&&y>H(x,z)+.3)return'wood';
    if(waterDepth(x,z)>.12)return'water';
    if(env.snowAcc>.4)return'snow';
    if(onPath(x,z)<3||bridgePath(x,z)<2.5||riverAt(x,z).d<RW+2.5)return env.wet>.4?'mud':'gravel';
    if(Math.hypot(x-CX,z-CZ)<28||Math.hypot(x-STONE.x,z-STONE.z)<3)return'stone';
    return env.wet>.6?'mud':'grass';
  }
  scene.traverse(o=>{if(o.isMesh&&o.material)weatherize(o.material)});
  return{sky,sun,hemi,setAtmo,setTime,setWeather,update,runeMat,env,surfaceAt,winMat};
}
