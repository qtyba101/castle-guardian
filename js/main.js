// حارس القلعة: منطق اللعبة، المراحل، المتجر، المركبات والتحكم
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildWorld,H,GY,waterDepth,riverAt,RW,WF,WEATHER_NAMES,collide,CX,CZ,STONE,GRAVE,R,PI,clamp,softT,stoneT} from './world.js';
import {buildNature} from './nature.js';
import {STAGES,ENDING,WHO,CHAPTERS} from './story.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {makeFX} from './fx.js';
import {build,animate} from './creatures.js';
import * as SND from './audio.js';

const $=i=>document.getElementById(i);
const mobile=matchMedia('(pointer:coarse)').matches;
const AN=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* ---------- save ---------- */
const KEY='castle-guardian-v2';
const DEF={gold:0,up:{},stage:0,potions:1,tut:false,sfx:true,mus:true,q:mobile?'med':'high'};
let S={...DEF};
function load(d){try{const o=d&&d.gold!==undefined?d:JSON.parse(localStorage.getItem(KEY)||'null');if(o)S={...DEF,...o,up:{...(o.up||{})}}}catch(e){}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const U=id=>S.up[id]||0;

/* ---------- renderer ---------- */
const ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(70,1,.03,2600);cam.rotation.order='YXZ';scene.add(cam);
const world=buildWorld(scene,ren,mobile);
const nature=buildNature(scene,mobile,'high');
const fx=makeFX(scene,mobile);
const composer=new EffectComposer(ren);composer.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.6,.4,3.2);composer.addPass(bloom);composer.addPass(new OutputPass());
// تدرّج لوني سينمائي + تظليل أطراف الشاشة
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uVig:{value:.32},uSat:{value:1.08},uWarm:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uVig,uSat,uWarm;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));
    c.rgb=mix(vec3(l),c.rgb,uSat);c.rgb*=vec3(1.+uWarm*.06,1.,1.-uWarm*.06);c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.18);vec2 d=vUv-.5;c.rgb*=1.-uVig*dot(d,d)*2.2;gl_FragColor=c;}`});
composer.addPass(grade);
function resize(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);composer.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?80:70;cam.updateProjectionMatrix();fx.setScale(h*ren.getPixelRatio())}
function applyQ(){const pr={ultra:Math.min(devicePixelRatio,2.5),high:Math.min(devicePixelRatio,2),med:Math.min(devicePixelRatio,1.3),low:.85}[S.q]||1;bloom.resolution.set(S.q==='ultra'?1024:512,S.q==='ultra'?1024:512);ren.shadowMap.type=S.q==='ultra'?THREE.VSMShadowMap:THREE.PCFSoftShadowMap;ren.setPixelRatio(pr);composer.setPixelRatio(pr);resize()}
addEventListener('resize',resize);

/* ---------- first-person arms ---------- */
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
const skin=std(0xd9a07a,{roughness:.55}),sleeve=std(0x34507e,{roughness:.8}),glove=std(0x4a3426),gold=std(0xd8a93a,{metalness:1,roughness:.3});
function arm(s){const g=new THREE.Group();
  const sl=new THREE.Mesh(new THREE.CylinderGeometry(.04,.055,.5,12).rotateX(PI/2),sleeve);sl.position.z=.27;
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.047,.047,.06,12).rotateX(PI/2),gold);cuff.position.z=.03;
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.05,16,12),skin);hand.scale.set(1,.85,1.2);hand.position.z=-.03;
  const th=new THREE.Mesh(new THREE.CapsuleGeometry(.014,.04,4,8).rotateX(PI/2),skin);th.position.set(-s*.045,.012,-.05);
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.012),new THREE.MeshBasicMaterial({color:new THREE.Color(2,4,8)}));gem.position.set(0,.045,.03);
  g.add(sl,cuff,hand,th,gem);cam.add(g);return g}
const AR=arm(1),AL=arm(-1);
const POSE={walk:[V(.24,-.25,-.5),V(-.24,-.25,-.5)],car:[V(.15,-.28,-.6),V(-.15,-.28,-.6)],bike:[V(.25,-.36,-.42),V(-.25,-.36,-.42)]};
const handOrb=new THREE.Sprite(new THREE.SpriteMaterial({map:softT,color:new THREE.Color(9,4,1),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
handOrb.position.set(0,-.17,-.58);handOrb.scale.setScalar(0);cam.add(handOrb);
const boltOrb=new THREE.Sprite(new THREE.SpriteMaterial({map:softT,color:new THREE.Color(3,6,12),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
boltOrb.scale.setScalar(0);AR.add(boltOrb);boltOrb.position.set(0,.05,-.05);
const shieldMat=new THREE.ShaderMaterial({uniforms:{t:{value:0},o:{value:0},hit:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:`varying vec3 vN;varying vec3 vP;varying vec2 vU;void main(){vU=uv;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vP=mv.xyz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float t,o,hit;varying vec3 vN;varying vec3 vP;varying vec2 vU;
    float hx(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
    void main(){float f=pow(1.-abs(dot(normalize(-vP),vN)),2.2);float l=1.-smoothstep(0.,.09,hx(vU*vec2(40.,18.)));
      float sc=.5+.5*sin(vU.y*50.-t*7.);vec3 c=vec3(.2,.6,1.8)*(f*1.4+l*(.12+.5*f)*(.5+.5*sc)+.02)+vec3(1.2,2.,4.)*hit*(l*.6+.25);gl_FragColor=vec4(c*o,1.);}`});
const shieldMesh=new THREE.Mesh(new THREE.SphereGeometry(1,40,20,0,PI*2,0,PI*.42),shieldMat);shieldMesh.rotation.x=-PI/2;shieldMesh.renderOrder=9;cam.add(shieldMesh);
const anim={punch:9,fire:9,bolt:9};

/* ---------- vehicles ---------- */
const paint=new THREE.MeshPhysicalMaterial({color:0x7a0c0c,metalness:.35,roughness:.38,clearcoat:.7,clearcoatRoughness:.15,envMapIntensity:.45});
const glass=new THREE.MeshPhysicalMaterial({color:0x0a1218,metalness:.9,roughness:.05,transparent:true,opacity:.55});
const tire=std(0x111111,{roughness:.9}),rim=std(0xcfd3d8,{metalness:1,roughness:.25}),chrome=rim;
function tube(g,a,b,r,mat){const len=a.distanceTo(b),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,8),mat);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());m.castShadow=true;g.add(m);return m}
function buildCar(){
  const g=new THREE.Group();g.rotation.order='YXZ';
  const sh=new THREE.Shape();sh.moveTo(-2.15,.32);sh.lineTo(-2.15,.72);sh.quadraticCurveTo(-2.1,.95,-1.6,1);sh.lineTo(1.7,1.04);sh.quadraticCurveTo(2.15,1.04,2.18,.85);sh.lineTo(2.18,.32);sh.lineTo(-2.15,.32);
  const bg=new THREE.ExtrudeGeometry(sh,{depth:1.7,bevelEnabled:true,bevelSize:.08,bevelThickness:.1,bevelSegments:3,curveSegments:12});bg.translate(0,0,-.85);bg.rotateY(-PI/2);
  const body=new THREE.Mesh(bg,paint);body.castShadow=true;g.add(body);
  const cs=new THREE.Shape();cs.moveTo(-.95,1);cs.lineTo(-.3,1.55);cs.lineTo(.95,1.58);cs.lineTo(1.55,1.02);cs.lineTo(-.95,1);
  const cg=new THREE.ExtrudeGeometry(cs,{depth:1.5,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2});cg.translate(0,0,-.75);cg.rotateY(-PI/2);
  g.add(new THREE.Mesh(cg,glass));
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.5,.06,1.2),paint);roof.position.set(0,1.6,-.3);g.add(roof);
  [-1,1].forEach(s=>{const hl=new THREE.Mesh(new THREE.BoxGeometry(.42,.14,.06),new THREE.MeshBasicMaterial({color:new THREE.Color(8,8,7)}));hl.position.set(s*.6,.78,-2.24);g.add(hl);
    const tl=new THREE.Mesh(new THREE.BoxGeometry(.4,.12,.06),new THREE.MeshBasicMaterial({color:new THREE.Color(5,.2,.1)}));tl.position.set(s*.6,.8,2.27);g.add(tl)});
  const grill=new THREE.Mesh(new THREE.BoxGeometry(.8,.18,.05),chrome);grill.position.set(0,.6,-2.25);g.add(grill);
  const wheels=[];[[-.9,-1.35],[.9,-1.35],[-.9,1.35],[.9,1.35]].forEach(([x,z])=>{const w=new THREE.Group();w.position.set(x,.38,z);g.add(w);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.28,24).rotateZ(PI/2),tire);t.castShadow=true;w.add(t);
    const r=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.3,12).rotateZ(PI/2),rim);w.add(r);wheels.push(w)});
  const dash=new THREE.Mesh(new THREE.BoxGeometry(1.6,.2,.4),std(0x1a1a1a));dash.position.set(0,1,-.62);g.add(dash);
  const sw=new THREE.Mesh(new THREE.TorusGeometry(.15,.018,8,24),std(0x1a1410));sw.position.set(-.4,1.03,-.32);sw.rotation.x=-.5;g.add(sw);
  tube(g,V(-.4,1.03,-.32),V(-.4,.9,-.55),.025,std(0x222222));
  const speedo=new THREE.Mesh(new THREE.CircleGeometry(.06,20),new THREE.MeshBasicMaterial({color:new THREE.Color(.4,1.5,2.5)}));speedo.position.set(-.4,1.11,-.43);speedo.rotation.x=-.3;g.add(speedo);
  return{g,wheels,seat:V(-.4,1.3,.32),max:26,acc:14,turn:1.6,rad:1.3,type:'car'};
}
function buildBike(){
  const g=new THREE.Group();g.rotation.order='YXZ';const fr=std(0x1d6f9e,{metalness:.5,roughness:.35});
  const wheels=[];[-.55,.55].forEach(z=>{const w=new THREE.Group();w.position.set(0,.34,z);g.add(w);
    w.add(new THREE.Mesh(new THREE.TorusGeometry(.33,.035,8,28).rotateY(PI/2),tire));
    for(let i=0;i<8;i++){const sp=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.64,4),rim);sp.rotation.x=i/8*PI;w.add(sp)}wheels.push(w)});
  const A=V(0,.34,.55),Bt=V(0,.45,0),C=V(0,.9,.2),Dh=V(0,.95,-.42),F=V(0,.34,-.55);
  tube(g,A,Bt,.025,fr);tube(g,Bt,C,.03,fr);tube(g,C,Dh,.03,fr);tube(g,Bt,Dh,.03,fr);tube(g,Dh,F,.022,chrome);tube(g,A,C,.02,fr);
  tube(g,V(-.28,1.05,-.42),V(.28,1.05,-.42),.018,std(0x222222));tube(g,Dh,V(0,1.05,-.42),.02,chrome);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(.12,.05,.24),std(0x1a1a1a));seat.position.set(0,.98,.22);g.add(seat);
  return{g,wheels,seat:V(0,1.62,.18),max:13,acc:9,turn:2.2,rad:.5,type:'bike'};
}

/* ---------- player ---------- */
const pl={p:V(0,0,24),yaw:0,pitch:0,lookYaw:0,hp:100,shield:0,bob:0,veh:null,spd:0,loanBike:false};
const maxHp=()=>100+25*U('heart');
const cd={punch:0,fire:0,shield:0,bolt:0};
const MOVES={
  punch:{n:'لكمة',ic:'✊',cd:.42,g:'Closed_Fist',hint:'اضمم يدك قبضة قدّام الكاميرا',k:'١'},
  fire:{n:'كرة نار',ic:'✋',cd:1,g:'Open_Palm',hint:'افتح كفك كاملاً باتجاه الكاميرا',k:'٢'},
  shield:{n:'درع',ic:'✌️',cd:3.5,g:'Victory',hint:'ارفع إصبعين مثل علامة النصر',k:'٣'},
  bolt:{n:'برق',ic:'☝️',cd:4.5,g:'Pointing_Up',hint:'ارفع إصبع السبابة لفوق',k:'٤'}
};
const KEYS=Object.keys(MOVES);
$('mv').innerHTML=KEYS.map(k=>`<button id="m_${k}" aria-label="${MOVES[k].n}"><b>${MOVES[k].ic}</b>${MOVES[k].n}</button>`).join('');
KEYS.forEach(k=>$('m_'+k).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();doMove(k)}));

/* ---------- monsters ---------- */
const TYPES={
  goblin:{n:'عفريت',hp:70,sp:3.6,dmg:8,reach:1.3,cd:1,gold:8,snd:'goblin',die:'goblinDie'},
  wolf:{n:'ذئب الظل',hp:95,sp:6.2,dmg:10,reach:1.8,cd:1.1,gold:12,snd:'wolf',die:'wolfDie'},
  ogre:{n:'غول الجبل',hp:300,sp:2.3,dmg:18,reach:2.7,cd:1.9,gold:28,snd:'ogre',die:'ogreDie'},
  skeleton:{n:'هيكل عظمي',hp:85,sp:3.1,dmg:10,reach:1.4,cd:1.2,gold:10,snd:'bones',die:'boneDie'},
  golem:{n:'عملاق الحمم',hp:1600,sp:2.1,dmg:26,reach:4,cd:2.2,gold:160,snd:'golem',die:'golem',boss:true},
  dragon:{n:'التنين القرمزي',hp:2600,sp:0,dmg:0,reach:0,cd:9,gold:700,snd:'roar',die:'roar',boss:true},
  dummy:{n:'فزّاعة',hp:1e9,sp:0,dmg:0,reach:0,cd:9,gold:0}
};
const mons=[];const live=()=>mons.filter(m=>!m.dead);
const barGeo=new THREE.PlaneGeometry(1.1,.11),fillGeo=new THREE.PlaneGeometry(1.1,.11).translate(.55,0,0);
const barBg=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.55,depthWrite:false}),barFill=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,.25,.1)});
let diffK=1;
function spawn(type,x,z){
  const md=build(type),T=TYPES[type];
  const m={...md,T,hp:Math.round(T.hp*(type==='dummy'||T.boss?1:diffK)),atk:T.cd*.8,atkA:-1,hitT:0,flashOn:false,dead:false,dt:0,t:R()*9,ph:0,kb:V(),rise:type==='skeleton'?0:1,snd:1+R()*4,ramT:0,leap:0,leapT:2+R()*2,rock:3,wob:0};
  m.max=m.hp;m.g.position.set(x,H(x,z),z);scene.add(m.g);
  if(!T.boss&&type!=='dummy'){const b=new THREE.Group(),bg=new THREE.Mesh(barGeo,barBg),f=new THREE.Mesh(fillGeo,barFill);f.position.set(-.55,0,.002);b.add(bg,f);b.position.y=m.h+.35;m.g.add(b);m.bar=b;m.fill=f}
  const p=V(x,H(x,z)+1,z);
  if(type==='skeleton'){fx.dust(p,12,1.6);fx.magic(p,[1,3,8],16,3)}else if(type!=='dummy'){fx.magic(p,[5,1.5,7],18,4);fx.smoke(p,6,[.1,.05,.12],1.5)}
  mons.push(m);return m;
}
function clearMons(){for(const m of mons)scene.remove(m.g);mons.length=0;dragon=null}
const _c=V();
function center(m,out=V()){if(m.type==='dragon')return m.body.getWorldPosition(out);const s=m.g.scale.x;return out.set(m.g.position.x,m.g.position.y+m.h*.55*s,m.g.position.z)}
function hitR(m){return m.r*m.g.scale.x}
function hit(m,d,o={}){
  if(m.dead||(m.rise<1))return;
  if(m.type==='dragon'&&dragon&&dragon.state==='ground')d*=1.3;
  d=Math.round(d);m.hp-=d;m.hitT=.13;const c=center(m);
  fx.impact(o.at||c,o.col||[9,6,3]);if(m.blood&&m.type!=='dragon')fx.blood(c,m.blood);
  dmgNum(o.at||c,d,o.big);
  if(o.kb&&!m.T.boss&&m.type!=='dummy'){m.kb.copy(m.g.position).sub(pl.p).setY(0).normalize().multiplyScalar(o.kb*7)}
  if(m.type==='dummy'){m.wob=.5;return}
  hitMarker();
  if(m.hp<=0)kill(m);
}
function kill(m){m.dead=true;m.dt=0;const c=center(m);playAt(m.T.die,m.g.position,1.2);
  const col=m.type==='skeleton'?[2,4,8]:m.type==='golem'||m.type==='dragon'?[9,3,.6]:[6,2.2,8];
  fx.embers(c,col,m.type==='dragon'?120:40,hitR(m));fx.smoke(c,8,[.08,.06,.1],1.5*m.g.scale.x);
  if(m.type!=='dummy')dropCoins(c,m.T.gold);kills++;
  if(m.type==='dragon')dragonDeath();
  if(m.type==='golem'){fx.explosion(c,1.6);SND.play('boom')}
}

/* ---------- coins ---------- */
const coins=[];
const coinGeo=new THREE.CylinderGeometry(.22,.22,.05,22).rotateX(PI/2);
const coinMat=new THREE.MeshStandardMaterial({color:0xffc83a,metalness:1,roughness:.2,emissive:0x8a5a00,emissiveIntensity:.8});
function dropCoins(pos,val){const n=Math.min(8,Math.max(1,Math.round(val/6))),each=Math.ceil(val/n);
  for(let i=0;i<n;i++){const m=new THREE.Mesh(coinGeo,coinMat);m.position.copy(pos);m.castShadow=true;scene.add(m);coins.push({m,v:V((R()-.5)*6,5+R()*4,(R()-.5)*6),val:each,t:0})}}
let stageGold=0;
function updCoins(dt){for(let i=coins.length-1;i>=0;i--){const c=coins[i];c.t+=dt;const p=c.m.position;c.m.rotation.y+=dt*6;
  const tgt=V(pl.p.x,pl.p.y+1,pl.p.z),d=p.distanceTo(tgt);
  if(c.t>.6&&d<(pl.veh?16:9)){c.v.lerp(tgt.sub(p).normalize().multiplyScalar(16),Math.min(1,dt*6))}else{c.v.y-=18*dt;c.v.x*=1-dt;c.v.z*=1-dt}
  p.addScaledVector(c.v,dt);const gy=H(p.x,p.z)+.25;if(p.y<gy){p.y=gy;c.v.y*=-.35;c.v.x*=.6;c.v.z*=.6}
  if(d<1.3||c.t>25){if(d<1.3){S.gold+=c.val;stageGold+=c.val;SND.play('coin');fx.magic(p,[8,6,1.5],6,2);goldUI(true)}scene.remove(c.m);coins.splice(i,1)}}}
function goldUI(bump){$('gold').textContent=AN(S.gold);document.querySelectorAll('.goldv').forEach(e=>e.textContent=AN(S.gold));if(bump){const b=$('goldb');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}}

/* ---------- damage numbers ---------- */
const nums=[];
function dmgNum(p,d,big){if(nums.length>24){nums[0].el.remove();nums.shift()}const el=document.createElement('div');el.className='dn'+(big?' big':'');el.textContent=AN(d);$('nums').appendChild(el);nums.push({el,p:p.clone().add(V((R()-.5)*.6,.3,(R()-.5)*.6)),t:0})}
function updNums(dt){const w=innerWidth,h=innerHeight;for(let i=nums.length-1;i>=0;i--){const n=nums[i];n.t+=dt;n.p.y+=dt*1.4;const v=n.p.clone().project(cam);
  if(n.t>.9||v.z>1){n.el.remove();nums.splice(i,1);continue}n.el.style.transform=`translate(${(v.x*.5+.5)*w}px,${(-v.y*.5+.5)*h}px) translate(-50%,-50%) scale(${1+Math.max(0,.25-n.t)*2})`;n.el.style.opacity=1-Math.max(0,n.t-.5)*2.5}}
let hmT=0;function hitMarker(){hmT=.15;$('cross').classList.add('hit')}

/* ---------- player attacks ---------- */
const shots=[],eShots=[];
const fwd=()=>cam.getWorldDirection(V());
function nearestInCone(o,f,cone,maxD,excl=[]){let t=null,best=9;for(const m of live()){if(excl.includes(m)||m.type==='dummy'&&mode!=='tut')continue;const d=center(m).sub(o),dist=d.length();if(dist>maxD*(m.type==='dragon'?1.6:1))continue;const a=d.normalize().angleTo(f),lim=m.type==='dragon'?Math.max(cone,1.2):cone;if(a<lim&&a<best){best=a;t=m}}return t}
function fireball(off=0){
  const o=cam.getWorldPosition(V()),f=fwd();if(off)f.applyAxisAngle(V(0,1,0),off);
  const start=o.clone().addScaledVector(f,.8).add(V(0,-.15,0));
  const tgt=nearestInCone(o,f,.45,80);const dir=tgt?center(tgt).sub(start).normalize():f;
  const g=new THREE.Group();g.position.copy(start);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.24,14,10),new THREE.MeshBasicMaterial({color:new THREE.Color(12,8,3.5)})));
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:softT,color:new THREE.Color(7,2.6,.6),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.scale.setScalar(2.4);g.add(sp);
  scene.add(g);const lt=fx.holdLight(g,0xff7a2a,14,14);
  shots.push({g,v:dir.multiplyScalar(32),life:3,tgt,lt,dmg:55*(1+.35*U('fire')),rad:3.6*(1+.35*U('blast'))});
}
function boltStrike(){
  let t=nearestInCone(cam.getWorldPosition(V()),fwd(),.9,55);
  if(!t){let bd=55;for(const m of live()){if(m.type==='dummy'&&mode!=='tut')continue;const d=m.g.position.distanceTo(pl.p);if(d<bd){bd=d;t=m}}}
  if(!t)return false;
  const c=center(t);fx.lightning(c.clone().add(V((R()-.5)*6,32,(R()-.5)*6)),c,.07);hit(t,100*(1+.25*U('bolt')),{col:[3,6,12],big:true});
  let last=t;const hitL=[t];
  for(let i=0;i<U('bolt');i++){let n=null,bd=14;for(const m of live()){if(hitL.includes(m))continue;const d=m.g.position.distanceTo(last.g.position);if(d<bd){bd=d;n=m}}
    if(!n)break;fx.lightning(center(last),center(n),.04);hit(n,65,{col:[3,6,12]});hitL.push(n);last=n}
  $('flash').style.opacity=.5;SND.play('thunder');fx.shake(.25);return true;
}
function doMove(k){
  if(mode!=='tut'&&mode!=='play')return;
  if(cd[k]>0)return;
  if(k==='punch'&&pl.veh)return;
  const mul=mode==='tut'?.35:1;cd[k]=MOVES[k].cd*mul;
  if(k==='punch'){anim.punch=0;SND.play('punch');const f=fwd().setY(0).normalize();let any=false;
    setTimeout(()=>{for(const m of live()){const d=m.g.position.clone().sub(pl.p).setY(0),dist=d.length();
      if(dist<3+hitR(m)&&d.normalize().angleTo(f)<1){hit(m,38*(1+.4*U('punch')),{kb:1+.5*U('punch')});any=true}}
      if(any){SND.play('impact');fx.shake(.2)}},110)}
  if(k==='fire'){anim.fire=0;SND.play('cast');setTimeout(()=>{fireball();if(U('fire')>=3){fireball(.14);fireball(-.14)}},150)}
  if(k==='shield'){pl.shield=2.6+U('shield');SND.play('shield')}
  if(k==='bolt'){anim.bolt=0;SND.play('charge');setTimeout(()=>{if(!boltStrike()){cd.bolt=.3;banner('ما في هدف قريب','',900)}},260)}
  if(mode==='tut'&&k===TUT[ti]){tn++;dots();if(tn>=2){ti++;tn=0;setTimeout(tutStep,500)}}
}
function shieldBlock(at){shieldMat.uniforms.hit.value=1;SND.play('block');fx.burstSpark(at||cam.getWorldPosition(V()).addScaledVector(fwd(),1.2),[2,5,10],16,6);return true}
function hurt(d,src){
  if(mode!=='play')return;
  if(pl.shield>0){shieldBlock();if(U('shield')>=3&&src&&!src.dead&&src.hp)hit(src,30,{col:[2,5,10]});return}
  pl.hp=Math.max(0,pl.hp-d);$('hurt').style.opacity=.95;SND.play('hurt');fx.shake(.35);
  if(pl.hp<=0)fail('سقطت في المعركة يا حارس.');
}
function usePotion(){if(mode!=='play'||S.potions<=0||pl.hp>=maxHp())return;S.potions--;pl.hp=Math.min(maxHp(),pl.hp+60);SND.play('heal');fx.magic(cam.getWorldPosition(V()).addScaledVector(fwd(),1).add(V(0,-.5,0)),[2,8,3],30,2);persist();potUI()}
function potUI(){$('pot').innerHTML=`<b>✚</b>${AN(S.potions)}`;$('pot').disabled=S.potions<=0}

/* ---------- riding ---------- */
function toggleRide(){
  if(mode!=='play'&&mode!=='tut')return;
  if(pl.veh){scene.remove(pl.veh.g);fx.dust(pl.p.clone().setY(pl.p.y+.5),8);SND.engine(false);pl.veh=null;pl.spd=0;rideUI();return}
  const type=U('car')?'car':(U('bike')||pl.loanBike)?'bike':null;
  if(!type){banner('ما عندك مركبة','اشترِ دراجة أو سيارة من دكّان الحدّاد',2200);return}
  pl.veh=type==='car'?buildCar():buildBike();scene.add(pl.veh.g);pl.veh.g.position.copy(pl.p);pl.veh.g.rotation.y=pl.yaw;pl.lookYaw=0;
  fx.magic(pl.p.clone().setY(pl.p.y+1),[4,6,9],24,3);SND.play('buy');rideUI();
}
function rideUI(){const has=U('car')||U('bike')||pl.loanBike;$('ride').classList.toggle('hide',!has);$('ride').textContent=pl.veh?'انزل':(U('car')?'اركب السيارة':'اركب الدراجة');$('m_punch').classList.toggle('off',!!pl.veh)}

/* ---------- camera & gestures ---------- */
const VER='0.10.14',VURL=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
let rec=null,lastDet=0,prevG='',stab=0,camOn=false;
const GN={Closed_Fist:'✊ لكمة',Open_Palm:'✋ كرة نار',Victory:'✌️ درع',Pointing_Up:'☝️ برق',ILoveYou:'🤟 اركب/انزل'};
// حركة اليد: 👍 مشي، 👎 رجوع، مكان اليد يمين/يسار = لف. بدون يد أو يد مرتخية = راحة
const hm={z:0,turn:0,t:0};let armed={},lastAtk='',ily=0,restT=0;
const G2M=Object.fromEntries(KEYS.map(k=>[MOVES[k].g,k]));
async function startCam(){
  const vid=$('vid');
  try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480},audio:false});vid.srcObject=st;await vid.play()}
  catch(e){$('mErr').textContent='ما قدرت أفتح الكاميرا. داخل صفحة Claude الكاميرا ممنوعة، فلازم تفتح اللعبة من رابط خارجي. تقدر تلعب بالأزرار.';return false}
  $('camb').classList.remove('hide');$('glh').classList.remove('hide');$('gl2').textContent='يتم تحميل نموذج اليد…';camOn=true;$('bCam').textContent='الكاميرا شغّالة';
  (async()=>{try{const v=await import(`${VURL}/vision_bundle.mjs`);const fs=await v.FilesetResolver.forVisionTasks(`${VURL}/wasm`);
    const opt=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minTrackingConfidence:.5});
    try{rec=await v.GestureRecognizer.createFromOptions(fs,opt('GPU'))}catch(e){rec=await v.GestureRecognizer.createFromOptions(fs,opt('CPU'))}
    $('gl2').textContent='جاهز، ورّني يدك'}catch(e){$('gl2').textContent='تعذّر تحميل نموذج اليد، استخدم الأزرار'}})();
  return true}
const HC=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function detect(now){const vid=$('vid');if(!rec||vid.readyState<2||now-lastDet<55)return;lastDet=now;
  let res;try{res=rec.recognizeForVideo(vid,now)}catch(e){return}
  const c=$('lm').getContext('2d');c.clearRect(0,0,320,240);const lm=res.landmarks?.[0];
  if(lm){c.strokeStyle='#ffc94a';c.lineWidth=3;c.beginPath();for(const[a,b]of HC){c.moveTo(lm[a].x*320,lm[a].y*240);c.lineTo(lm[b].x*320,lm[b].y*240)}c.stroke();c.fillStyle='#fff';for(const p of lm){c.beginPath();c.arc(p.x*320,p.y*240,3,0,7);c.fill()}}
  const hands=(res.gestures||[]).map((gs,k)=>({name:gs[0]&&gs[0].score>.6?gs[0].categoryName:'None',lm:res.landmarks[k]}));
  let mv=null,atk='None';
  for(const h of hands){if(h.name==='Thumb_Up'||h.name==='Thumb_Down'){if(!mv)mv=h}else if(h.name!=='None'&&atk==='None')atk=h.name}
  if(mv){const sx=.5-mv.lm[0].x,a=Math.abs(sx);hm.z=mv.name==='Thumb_Up'?1:-.7;hm.turn=a<.08?0:Math.sign(sx)*Math.min(1,(a-.08)/.22);hm.t=now;
    c.fillStyle='#4ade80';c.font='bold 22px sans-serif';c.fillText(hm.turn>0?'⟶':hm.turn<0?'⟵':'↑',150,30)}
  if(atk===prevG)stab++;else{stab=1;prevG=atk;if(atk!==lastAtk)armed={}}
  let label;
  if(mv)label=(mv.name==='Thumb_Up'?'🚶 مشي':'↩️ رجوع')+(hm.turn>.1?' · يمين':hm.turn<-.1?' · يسار':'');
  else label='💤 راحة';
  if(atk!=='None')label=(mv?label+' + ':'')+(GN[atk]||'');
  $('gl2').textContent=label;$('camb').classList.toggle('rest',!mv&&atk==='None');
  restT=!mv&&atk==='None'?restT+.055:0;
  if(atk==='ILoveYou'){ily++;if(ily===10)toggleRide()}else ily=0;
  if(stab>=3&&G2M[atk]){const k=G2M[atk];if(k==='punch'||!armed[k]){const ok=cd[k]<=0;doMove(k);if(ok)armed[k]=true;lastAtk=atk}}
}

/* ---------- input ---------- */
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);if(i>=0)doMove(KEYS[i]);
  if(e.code==='KeyF')toggleRide();if(e.code==='KeyH')usePotion();if(e.code==='Escape'||e.code==='KeyP')togglePause();
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(mode==='play')togglePause()});
const ptr={};let joyV={x:0,y:0},dragging=false;
const cv=$('gl');
cv.addEventListener('pointerdown',e=>{if(mode!=='play'&&mode!=='tut')return;SND.init();
  const joy=e.pointerType==='touch'&&e.clientX<innerWidth*.42&&!Object.values(ptr).some(p=>p.joy);
  ptr[e.pointerId]={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,joy,t:performance.now()};
  if(joy){const j=$('joy');j.style.display='block';j.style.left=e.clientX+'px';j.style.top=e.clientY+'px'}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{const p=ptr[e.pointerId];if(!p)return;
  if(p.joy){let dx=e.clientX-p.sx,dy=e.clientY-p.sy;const l=Math.hypot(dx,dy);if(l>50){dx*=50/l;dy*=50/l}joyV={x:dx/50,y:dy/50};$('knob').style.transform=`translate(${dx}px,${dy}px)`}
  else{const s=e.pointerType==='touch'?.006:.0035;if(pl.veh)pl.lookYaw-=(e.clientX-p.x)*s;else pl.yaw-=(e.clientX-p.x)*s;pl.pitch=clamp(pl.pitch-(e.clientY-p.y)*s,-1.2,1.2);dragging=true}
  p.x=e.clientX;p.y=e.clientY});
const up=e=>{const p=ptr[e.pointerId];if(!p)return;if(p.joy){joyV={x:0,y:0};$('joy').style.display='none';$('knob').style.transform=''}
  else if(e.pointerType==='mouse'&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<6&&performance.now()-p.t<300)doMove('punch');delete ptr[e.pointerId];dragging=Object.values(ptr).some(q=>!q.joy)};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

/* ---------- stages ---------- */
const EXP={n:'العالم المفتوح',type:'explore',atmo:'day',mus:0,start:[8,30,0]};
const cur=()=>si===99?EXP:STAGES[si];
const NST=STAGES.length;
let mode='menu',si=0,kills=0,wave=0,spawnQ=[],spawnT=0,banT=0,stageT=0,crystals=[],timeLeft=0,stoneHp=0,crystalN=0,dragon=null,stormT=5,nextWaveT=0;

function banner(t,s,ms=2200){$('bt').textContent=t;$('bs').textContent=s;$('ban').style.opacity=1;banT=ms/1000}
function showOnly(id){for(const o of['menu','story','shop','result','pause'])$(o).hidden=o!==id}
function setHud(on){$('hud').classList.toggle('hide',!on);AR.visible=AL.visible=on}
function resetPlayer(x,z,yaw=0){pl.p.set(x,GY(x,z),z);pl.yaw=yaw;pl.pitch=-.05;pl.lookYaw=0;pl.hp=maxHp();pl.shield=0;for(const k in cd)cd[k]=0;
  if(pl.veh){scene.remove(pl.veh.g);pl.veh=null;SND.engine(false)}pl.spd=0;
  for(const s of shots){scene.remove(s.g);fx.release(s.lt)}for(const s of eShots)scene.remove(s.g);shots.length=eShots.length=0;
  for(const c of coins)scene.remove(c.m);coins.length=0}
function clearStage(){clearMons();for(const c of crystals)scene.remove(c.g);crystals=[];$('bossw').classList.add('hide');$('comp').classList.add('hide');$('tut').classList.add('hide')}

function menu(){mode='menu';clearStage();setHud(false);showOnly('menu');world.setAtmo('day');SND.music(0);renderMenu()}
function renderMenu(){
  $('chips').innerHTML=CHAPTERS.map((c,ci)=>`<div class="chap">الفصل ${AN(ci+1)}: ${c}</div>`+STAGES.slice(ci*5,ci*5+5).map((s,k)=>{const i=ci*5+k;return`<button class="chip" data-i="${i}" ${i>S.stage?'disabled':''} title="${s.n}"><b>${i>S.stage?'🔒':AN(i+1)}</b>${i>S.stage?'':s.n}</button>`}).join('')).join('');
  $('bStart').textContent=S.stage>0&&S.stage<NST?`كمّل القصة: المرحلة ${AN(S.stage+1)}`:'ابدأ القصة';goldUI()}
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;SND.init();SND.play('click');story(+b.dataset.i)});
let dl=0;
function story(i){si=i;mode='story';clearStage();setHud(false);showOnly('story');const s=STAGES[i];world.setAtmo(s.atmo);SND.music(0);
  $('sCh').textContent=`الفصل ${AN(Math.floor(i/5)+1)}: ${CHAPTERS[Math.floor(i/5)]} · المرحلة ${AN(i+1)} من ${AN(NST)}`;$('sT').textContent=s.n;dl=0;showLine()}
function showLine(){const s=STAGES[si],L=s.d[dl],[name,ic]=WHO[L[0]];
  $('sWho').innerHTML=name?`<span class="av">${ic}</span>${name}`:`<span class="av">${ic}</span>`;$('sWho').className='who w_'+L[0];
  $('sP').textContent=L[1];$('sP').classList.toggle('narr',L[0]==='x');const last=dl>=s.d.length-1;
  $('sG').textContent=last?'المهمة: '+s.goal:'';$('sG').style.visibility=last?'visible':'hidden';$('sGo').textContent=last?'ابدأ المرحلة':'التالي ‹';$('sSkip').classList.toggle('hide',last)}
$('sSkip').onclick=()=>{SND.play('click');dl=STAGES[si].d.length-1;showLine()};
function startStage(i){
  si=i;const s=cur();clearStage();showOnly(null);setHud(true);mode='play';world.setAtmo(s.atmo);SND.music(s.mus);
  diffK=1+Math.min(i,29)*.055;kills=0;stageGold=0;wave=0;spawnQ=[];stageT=0;pl.loanBike=s.type==='collect';
  resetPlayer(s.start[0],s.start[1],s.start[2]);
  $('stg').textContent=s.n;banner(i===5?'استكشف بحرية':`المرحلة ${AN(i+1)}`,s.n,2600);
  if(s.type==='waves'||s.type==='defend'){queueWave();if(s.type==='defend'){stoneHp=s.stoneHp;$('bossw').classList.remove('hide');$('bossn').textContent='حجر النور'}}
  if(s.type==='survive'){timeLeft=s.time;spawnT=1.5}
  if(s.type==='collect'){timeLeft=s.time;crystalN=0;makeCrystals();$('comp').classList.remove('hide');setTimeout(()=>mode==='play'&&!pl.veh&&banner(U('car')?'اركب السيارة':'اركب الدراجة','اضغط زر «اركب» أو المفتاح F',2400),2800)}
  if(s.type==='boss'){startDragon(s)}
  if(s.type==='explore'){world.setTime(9);world.setWeather('clear',true);world.env.cycle=true;spawnT=8;$('wx').classList.remove('hide')}else $('wx').classList.add('hide');
  rideUI();potUI();
}
function queueWave(){const s=cur();spawnQ=[];for(const[t,n]of s.waves[wave])for(let k=0;k<n;k++)spawnQ.push(t);
  spawnQ.sort(()=>R()-.5);if(spawnQ.includes('golem')){spawnQ=spawnQ.filter(t=>t!=='golem');spawnQ.push('golem')}spawnT=1.2;
  if(wave>0)banner(`الموجة ${AN(wave+1)} من ${AN(s.waves.length)}`,'',2000)}
function freeSpot(cx,cz,rmin,rmax){for(let k=0;k<30;k++){const a=R()*PI*2,d=rmin+R()*(rmax-rmin),x=cx+Math.sin(a)*d,z=cz+Math.cos(a)*d;
  const p=V(x,0,z);if(Math.hypot(x,z)<175&&Math.hypot(x-CX,z-CZ)>34&&!collide(p.clone(),1))return[x,z]}return[cx+rmin,cz]}
function spawnFor(t){const s=cur();let x,z;
  if(t==='golem'&&s.type==='defend'){[x,z]=[GRAVE.x+8,GRAVE.z+8];banner('عملاق الحمم!','خرج من المقبرة',2200);SND.play('golem')}
  else if(s.type==='defend'&&R()<.65)[x,z]=freeSpot(GRAVE.x,GRAVE.z,3,13);
  else[x,z]=freeSpot(pl.p.x,pl.p.z,t==='wolf'?34:26,t==='wolf'?46:40);
  const m=spawn(t,x,z);if(t==='golem'){$('bossw').classList.remove('hide');$('bossn').textContent=m.T.n}if(t==='wolf'&&R()<.5)playAt('howl',m.g.position)}

/* crystals */
function makeCrystals(){const a0=si*1.7,CRY=[0,1,2,3,4].map(k=>{const a=a0+k/5*PI*2+(R()-.5)*.5,d=48+R()*62;return[Math.sin(a)*d,Math.cos(a)*d]});for(const[x0,z0]of CRY){const[x,z]=freeSpot(x0,z0,0,6),y=H(x,z),g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
  const c=new THREE.Mesh(new THREE.OctahedronGeometry(.8),new THREE.MeshStandardMaterial({color:0x6fe0ff,emissive:new THREE.Color(.6,2.8,4),roughness:.1,metalness:.2}));c.position.y=2;c.scale.y=1.6;g.add(c);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.5,.9,80,16,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(.8,2.4,3.5),transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=40;g.add(beam);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.7,.4,8),new THREE.MeshStandardMaterial({color:0x777777,map:stoneT}));base.position.y=.2;base.receiveShadow=true;g.add(base);
  crystals.push({g,c,x,z,got:false})}}
function updCrystals(dt){let near=null,nd=1e9;for(const k of crystals){if(k.got)continue;k.c.rotation.y+=dt*1.5;k.c.position.y=2+Math.sin(stageT*2+k.x)*.25;if(R()<.3)fx.magic(k.g.position.clone().setY(k.g.position.y+2),[1,4,6],1,1.5);
  const d=Math.hypot(pl.p.x-k.x,pl.p.z-k.z);if(d<nd){nd=d;near=k}
  if(d<(pl.veh?4.5:2.8)){k.got=true;crystalN++;scene.remove(k.g);SND.play('crystal');fx.magic(V(k.x,H(k.x,k.z)+2,k.z),[2,6,9],60,6);fx.flash(V(k.x,H(k.x,k.z)+2,k.z),0x6fe0ff,40,.6,30);
    S.gold+=20;stageGold+=20;goldUI(true);banner(`${cur().icon} ${cur().item} ${AN(crystalN)} من ${AN(5)}`,'+٢٠ ذهب',1600);if(crystalN>=5)win()}}
  return near}

/* ---------- dragon boss ---------- */
function startDragon(s){const m=spawn('dragon',CX,CZ);m.g.scale.setScalar(s.scale||.72);m.hp=m.max=Math.round(m.hp*(s.hpMul||1));if(s.hpMul<1)m.T={...m.T,n:'التنين الصغير'};m.g.rotation.order='YXZ';
  dragon={m,state:'intro',t:0,pos:V(CX,45,CZ-20),vel:V(),yaw:0,fly:1,flap:0,ang:0,cycle:0,phase:1,breath:0,roar:1,aim:V(0,0,1),ph:0,hitDone:false,spits:0,lt:null};
  m.g.position.copy(dragon.pos);$('bossw').classList.remove('hide');$('bossn').textContent=m.T.n;setTimeout(()=>SND.play('roar',0,1),600);$('comp').classList.remove('hide')}
const SEQ1=['dive','breathAir','land','dive','breathAir'],SEQ2=['spit','dive','breathAir','land','spit','breathAir'];
function dset(s){dragon.state=s;dragon.t=0;dragon.hitDone=false;dragon.spits=0}
function mouthPos(){return dragon.m.mouth.getWorldPosition(V())}
function dragonUpdate(dt){
  const d=dragon,m=d.m;if(!d||m.dead&&d.state!=='dying')return;
  d.t+=dt;const P=pl.p,gy=H(d.pos.x,d.pos.z);let goal=d.pos.clone(),spd=16,fly=1,face=null;
  if(d.phase===1&&m.hp<m.max*.5){d.phase=2;d.roar=1;SND.play('roar',0,1);banner('التنين غاضب!','نادى الموتى لمساعدته',2400);for(let i=0;i<4;i++){const[x,z]=freeSpot(P.x,P.z,12,20);spawn('skeleton',x,z)}}
  const next=()=>{d.cycle++;const q=d.phase>1?SEQ2:SEQ1;dset(q[d.cycle%q.length])};
  switch(d.state){
    case 'intro':goal.set(CX,34,CZ+70);spd=14;if(d.t>4.5)dset('circle');break;
    case 'circle':d.ang+=dt*(d.phase>1?.42:.32);goal.set(P.x+Math.sin(d.ang)*40,H(P.x,P.z)+22+Math.sin(d.t)*3,P.z+Math.cos(d.ang)*40);spd=d.phase>1?22:18;if(d.t>(d.phase>1?4.5:6))next();break;
    case 'dive':goal.copy(P).add(V(0,2.6,0));spd=d.phase>1?34:29;face=null;
      if(!d.hitDone&&d.pos.distanceTo(goal)<5.5){d.hitDone=true;hurt(22,m);fx.shake(.7);playAt('flap',d.pos,1.5);d.climb=d.pos.clone().add(d.vel.clone().setY(0).normalize().multiplyScalar(40)).setY(H(P.x,P.z)+26);dset('climb')}
      if(d.t>7)dset('circle');break;
    case 'climb':goal.copy(d.climb||V(P.x,40,P.z));spd=24;if(d.t>2.4)dset('circle');break;
    case 'breathAir':case 'spit':{const away=d.pos.clone().sub(P).setY(0).normalize();goal.copy(P).addScaledVector(away,d.state==='spit'?28:21).setY(H(P.x,P.z)+(d.state==='spit'?16:11));spd=16;face=P;
      if(d.t>2.2){
        if(d.state==='breathAir'){if(!d.breathing){d.breathing=true;d.bt=0;playAt('breath',d.pos,1.6);d.aim.copy(P).add(V(0,1,0)).sub(mouthPos()).normalize();d.lt=fx.holdLight(m.mouth,0xff6a1a,40,40)}
          d.bt+=dt;d.breath=1;const mp=mouthPos(),want=V().copy(P).add(V(0,1,0)).sub(mp).normalize();d.aim.lerp(want,Math.min(1,dt*1.3)).normalize();fx.breath(mp,d.aim);
          const tp=V().copy(P).add(V(0,1.2,0)).sub(mp),dist=tp.length();if(dist<34&&tp.normalize().angleTo(d.aim)<.2){if(pl.shield>0){if(R()<.15)shieldBlock()}else{pl.hp-=34*dt;$('hurt').style.opacity=.8;if(R()<.08)SND.play('hurt');if(pl.hp<=0)fail('احترقت بنار التنين.')}}
          if(d.bt>2.8){d.breathing=false;d.breath=0;fx.release(d.lt);next()}}
        else{d.st=(d.st||0)-dt;if(d.st<=0&&d.spits<3){d.st=.8;d.spits++;spitFire()}if(d.spits>=3&&d.st<=0)next()}}
      if(d.t>12){d.breathing=false;d.breath=0;fx.release(d.lt);next()}break}
    case 'land':{const away=d.pos.clone().sub(P).setY(0).normalize();goal.copy(P).addScaledVector(away,20);goal.y=H(goal.x,goal.z)+2;spd=15;
      if(d.pos.distanceTo(goal)<4||d.t>7){dset('ground');SND.play('stomp');fx.dust(V(d.pos.x,gy+.5,d.pos.z),24,4);fx.shake(.6);fx.ring(V(d.pos.x,gy+.3,d.pos.z),new THREE.Color(2,1.5,1),14,.6)}break}
    case 'ground':{fly=0;face=P;const dist=Math.hypot(P.x-d.pos.x,P.z-d.pos.z);d.walk=dist>10?1:0;
      if(dist>10)goal.copy(P).setY(gy);else goal.copy(d.pos);spd=5;
      d.at=(d.at??1.2)-dt;if(dist<11&&d.at<=0){d.at=1.8;d.roar=.6;playAt('roar',d.pos,.6);setTimeout(()=>{if(dragon&&dragon.state==='ground'&&Math.hypot(pl.p.x-dragon.pos.x,pl.p.z-dragon.pos.z)<12){hurt(20,m);fx.shake(.5)}},450)}
      if(d.t>9){d.climb=V(d.pos.x,gy+30,d.pos.z);dset('climb');playAt('flap',d.pos,1.4)}break}
    case 'dying':{fly=0;d.pos.y=Math.max(gy,d.pos.y-dt*12);m.g.rotation.z+=dt*.4;if(R()<.4)fx.explosion(center(m).add(V((R()-.5)*8,(R()-.5)*3,(R()-.5)*8)),.7);
      if(d.t>3.2){fx.explosion(center(m),2.2);SND.play('boom');scene.remove(m.g);dragon=null;win()}return}
  }
  // steering
  const want=goal.clone().sub(d.pos),dist=want.length();if(dist>.01)want.multiplyScalar(Math.min(spd,dist*2)/dist);
  d.vel.lerp(want,Math.min(1,dt*(fly?1.6:4)));d.pos.addScaledVector(d.vel,dt);
  if(fly&&d.state!=='land'){d.pos.y=Math.max(d.pos.y,gy+6)}
  if(!fly){d.pos.y=H(d.pos.x,d.pos.z);collide(d.pos,3)}
  d.fly+=((d.state==='land'&&d.t>.5&&dist<10?0:fly)-d.fly)*Math.min(1,dt*2);
  const look=face?V().subVectors(face,d.pos):d.vel.clone();if(look.lengthSq()>.01){const ty=Math.atan2(look.x,look.z);let dy=ty-d.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));d.yaw+=dy*Math.min(1,dt*2.5);d.bank=clamp(-dy*1.2,-.6,.6)*d.fly}
  m.g.position.copy(d.pos);m.g.rotation.set(-clamp(d.vel.y*.03,-.4,.4)*d.fly,d.yaw,(d.bank||0));
  const pf=d.flap;d.flap+=dt*(d.fly>.5?(spd>20?9:7):1.5);if(Math.floor(pf/(PI*2))!==Math.floor(d.flap/(PI*2))&&d.fly>.5)playAt('flap',d.pos,.8);
  d.ph+=dt*4*(d.walk||0);d.roar=Math.max(0,d.roar-dt);
  animate(m,d.ph,d.walk||0,0,d.t+stageT,{fly:d.fly,flap:d.flap,breath:d.breath,roar:d.roar});
}
function spitFire(){const mp=mouthPos(),to=pl.p.clone().add(V((R()-.5)*3,1,(R()-.5)*3)),T=1.3;
  const v=to.clone().sub(mp).divideScalar(T);v.y=(to.y-mp.y+.5*12*T*T)/T;playAt('cast',mp,1.2);
  const g=new THREE.Group();g.position.copy(mp);g.add(new THREE.Mesh(new THREE.SphereGeometry(.5,12,10),new THREE.MeshBasicMaterial({color:new THREE.Color(12,6,2)})));
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:softT,color:new THREE.Color(8,3,.6),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.scale.setScalar(4);g.add(sp);scene.add(g);
  eShots.push({g,v,life:4,grav:12,type:'fire',dmg:20,src:dragon.m})}
function dragonDeath(){if(!dragon)return;dragon.state='dying';dragon.t=0;fx.release(dragon.lt);SND.play('roar',0,1);banner('سقط التنين!','',2600)}

/* ---------- monster update ---------- */
function playAt(n,pos,vol=1){const d=pos.distanceTo(cam.position);if(d>70)return;const rel=pos.clone().applyMatrix4(cam.matrixWorldInverse);SND.play(n,clamp(rel.x/Math.max(4,d),-1,1)*.8,vol*Math.min(1,8/Math.max(8,d)*1.6))}
function updMons(dt){
  const s=cur();
  for(let i=mons.length-1;i>=0;i--){const m=mons[i];m.t+=dt;
    const fl=m.hitT>0;if(fl!==m.flashOn){m.flashOn=fl;m.mats.forEach((x,j)=>{x.emissive.setHex(fl?0xff3010:m.orig[j]);x.emissiveIntensity=fl?1.2:m.origI[j]})}m.hitT-=dt;
    if(m.type==='dragon')continue;
    if(m.dead){m.dt+=dt;m.g.rotation.x=-Math.min(m.dt*2.5,PI/2)*.9;m.g.position.y-=dt*.4;const k=Math.max(0,1-m.dt*.7);m.g.scale.setScalar((m.type==='golem'?1.2:1)*k);
      if(R()<.5)fx.embers(center(m),m.type==='skeleton'?[2,4,8]:[6,2.2,8],2,hitR(m));if(m.dt>1.4){scene.remove(m.g);mons.splice(i,1)}continue}
    const pos=m.g.position;
    if(m.type==='dummy'){m.wob=Math.max(0,m.wob-dt);m.g.rotation.z=Math.sin(m.t*25)*m.wob*.4;continue}
    if(mode!=='play'){animate(m,m.ph,0,0,m.t);continue}
    if(m.rise<1){m.rise=Math.min(1,m.rise+dt*.8);if(R()<.3)fx.dust(pos.clone().setY(pos.y+.2),1,1);pos.y=H(pos.x,pos.z);animate(m,0,0,0,m.t,{rise:m.rise});continue}
    // target
    let tgt=pl.p,toStone=false;
    if(s.type==='defend'&&Math.hypot(pl.p.x-pos.x,pl.p.z-pos.z)>8){tgt=V(STONE.x,0,STONE.z);toStone=true}
    const to=V(tgt.x-pos.x,0,tgt.z-pos.z),dist=to.length(),reach=m.T.reach*m.g.scale.x+(toStone?1.5:.4);
    const ty=Math.atan2(to.x,to.z);let dy=ty-m.g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));m.g.rotation.y+=dy*Math.min(1,dt*6);
    pos.addScaledVector(m.kb,dt);m.kb.multiplyScalar(Math.pow(.02,dt));
    let walk=0,sp=m.T.sp;
    if(m.type==='wolf'){m.leapT-=dt;if(dist<9&&dist>3&&m.leapT<=0){m.leap=.45;m.leapT=3.5+R()*2;playAt('wolf',pos,1)}if(m.leap>0){m.leap-=dt;sp*=2.8}}
    if(dist>reach&&m.atkA<0){pos.addScaledVector(to.normalize(),sp*dt);walk=1}
    for(const o of mons)if(o!==m&&!o.dead&&o.type!=='dragon'){const dx=pos.x-o.g.position.x,dz=pos.z-o.g.position.z,d=Math.hypot(dx,dz),mm=(hitR(m)+hitR(o))*.85;if(d<mm&&d>.01){pos.x+=dx/d*(mm-d)*.5;pos.z+=dz/d*(mm-d)*.5}}
    collide(pos,hitR(m)*.8);pos.y=GY(pos.x,pos.z)+(m.leap>0?Math.sin(m.leap/.45*PI)*1.1:0);
    m.ph+=dt*sp*(m.type==='wolf'?1.6:2.4);
    // attack
    if(m.atkA>=0){m.atkA+=dt/.6;if(m.atkA>=.5&&!m.dealt){m.dealt=true;
        if(toStone){if(Math.hypot(STONE.x-pos.x,STONE.z-pos.z)<reach+.8){stoneHp-=m.T.dmg;fx.burstSpark(V(STONE.x,H(STONE.x,STONE.z)+2.5,STONE.z),[1,4,7],10,5);if(stoneHp<=0)fail('تحطّم حجر النور!')}}
        else if(Math.hypot(pl.p.x-pos.x,pl.p.z-pos.z)<reach+1.3)hurt(m.T.dmg,m);
        if(m.type==='ogre'||m.type==='golem'){const fp=pos.clone().add(to.clone().normalize().multiplyScalar(reach*.8));fp.y=H(fp.x,fp.z)+.2;fx.dust(fp,10,1.6);fx.ring(fp,new THREE.Color(1.5,1.2,.9),5,.5);playAt('stomp',fp,1);if(pos.distanceTo(pl.p)<12)fx.shake(.25)}}
      if(m.atkA>=1)m.atkA=-1}
    else if(dist<=reach+.3){m.atk-=dt;if(m.atk<=0){m.atk=m.T.cd*(.85+R()*.3);m.atkA=0;m.dealt=false;if(R()<.5)playAt(m.T.snd,pos,.8)}}
    if(m.type==='golem'){m.rock-=dt;if(dist>11&&m.rock<=0){m.rock=4.5;m.atkA=0;m.dealt=true;setTimeout(()=>!m.dead&&throwRock(m),300)}}
    m.snd-=dt;if(m.snd<=0){m.snd=3+R()*5;playAt(m.T.snd,pos,.7)}
    animate(m,m.ph,walk,m.atkA<0?0:m.atkA,m.t,{talk:m.snd<.5?1:0});
    if(m.bar){m.bar.quaternion.copy(m.g.quaternion).invert().multiply(cam.quaternion);m.fill.scale.x=Math.max(.001,m.hp/m.max);m.bar.visible=m.hp<m.max}
    if(m.type==='golem'&&R()<.2)fx.embers(center(m),[8,3,.5],1,1.5);
  }
}
function throwRock(m){const from=m.g.position.clone().add(V(0,6.5,0)),to=pl.p.clone().add(V(0,1.2,0)),T=1.5;
  const v=to.clone().sub(from).divideScalar(T);v.y=(to.y-from.y+.5*15*T*T)/T;
  const g=new THREE.Group();g.position.copy(from);const r=new THREE.Mesh(new THREE.DodecahedronGeometry(.8,0),new THREE.MeshStandardMaterial({color:0x6d675d,map:stoneT,flatShading:true,emissive:0xff5a10,emissiveIntensity:.6}));r.castShadow=true;g.add(r);scene.add(g);
  eShots.push({g,v,life:4,grav:15,type:'rock',dmg:18,src:m})}

/* ---------- projectiles ---------- */
function updShots(dt){
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.life-=dt;
    if(s.tgt&&!s.tgt.dead){const want=center(s.tgt).sub(s.g.position).normalize().multiplyScalar(s.tgt.type==='dragon'?40:32);s.v.lerp(want,Math.min(1,dt*(s.tgt.type==='dragon'?7:4)))}
    s.g.position.addScaledVector(s.v,dt);fx.fireTrail(s.g.position);s.g.children[1].material.rotation+=dt*4;
    let boom=s.life<=0||s.g.position.y<H(s.g.position.x,s.g.position.z),direct=null;
    for(const m of live())if(center(m).distanceTo(s.g.position)<hitR(m)+.6){direct=m;boom=true;break}
    if(boom){const p=s.g.position;if(direct)hit(direct,s.dmg,{col:[10,5,1.5],big:true});
      for(const m of live())if(m!==direct&&center(m).distanceTo(p)<s.rad+hitR(m))hit(m,s.dmg*.4,{col:[10,5,1.5]});
      fx.explosion(p,1+U('blast')*.25);playAt('boom',p,1.2);scene.remove(s.g);fx.release(s.lt);shots.splice(i,1)}}
  for(let i=eShots.length-1;i>=0;i--){const s=eShots[i];s.life-=dt;s.v.y-=s.grav*dt;s.g.position.addScaledVector(s.v,dt);s.g.rotation.x+=dt*4;
    if(s.type==='fire')fx.fireTrail(s.g.position,1.6);else if(R()<.4)fx.embers(s.g.position,[8,3,.5],1,.3);
    const p=s.g.position,pp=V(pl.p.x,pl.p.y+1.2,pl.p.z),near=p.distanceTo(pp)<(s.type==='fire'?2.2:1.7),gnd=p.y<H(p.x,p.z);
    if(near||gnd||s.life<0){
      if(s.type==='fire'){fx.explosion(p,1);playAt('boom',p,1);if(p.distanceTo(pp)<3.6)hurt(s.dmg,s.src)}
      else{fx.dust(p,12,1.6);fx.burstSpark(p,[6,2,.5],14,6);playAt('stomp',p,1);if(near)hurt(s.dmg,s.src)}
      scene.remove(s.g);eShots.splice(i,1)}}
}

/* ---------- tutorial ---------- */
const TUT=['punch','fire','shield','bolt','rest','walk','turn'];let ti=0,tn=0,tutP=0,tutTurn=0,tutYaw=0;
const TUTX={rest:{ic:'💤',n:'وضع الراحة',d:'نزّل إيدك تحت الكاميرا أو خلّيها مرتخية. بهالوضع اللعبة ما بتاخد أي أمر.',k:'لا تكبس شي ثانيتين'},
  walk:{ic:'👍',n:'المشي',d:'ارفع إبهامك 👍 لتمشي لقدّام، و👎 لترجع لورا.',k:'W أو العصا'},
  turn:{ic:'↔️',n:'اللف',d:'وإبهامك مرفوع 👍، حرّك إيدك ليمين الشاشة أو يسارها لتلف. بالنص بتمشي دغري.',k:'اسحب بالماوس أو Q و E'}};
function tutPseudo(dt){const k=TUT[ti];if(!TUTX[k])return;
  if(k==='rest'){const idle=(!camOn||restT>0)&&!Object.values(keys).some(Boolean)&&!dragging&&!joyV.x&&!joyV.y;tutP=idle?tutP+dt:0;}
  if(k==='walk'&&(hm.z>0||keys.KeyW||keys.ArrowUp||joyV.y<-.3))tutP+=dt;
  if(k==='turn'){tutP=Math.abs(pl.yaw-tutYaw)+tutTurn*0}
  const need=k==='turn'?2.4:k==='walk'?2.5:2;const n=Math.min(2,Math.floor(tutP/need*2));if(n!==tn){tn=n;dots();SND.play('click')}
  if(tutP>=need){ti++;tn=0;tutP=0;SND.play('coin');setTimeout(tutStep,400)}}
function dots(){$('dots').innerHTML=[0,1].map(i=>`<span class="${i<tn?'on':''}"></span>`).join('')}
function training(){clearStage();showOnly(null);setHud(true);world.setAtmo('day');SND.music(0);resetPlayer(0,26,0);spawn('dummy',0,17);mode='tut';ti=0;tn=0;
  $('stg').textContent='ساحة التدريب';$('obj').textContent='اضرب الفزّاعة';$('tut').classList.remove('hide');$('tgo').classList.add('hide');tutStep();rideUI();potUI()}
function tutStep(){
  if(ti>=TUT.length){$('tic').textContent='🏰';$('tti').textContent='ممتاز! تعلمت كل الحركات';$('tde').textContent='الوحوش جاية من الغابة. احمِ القرية.';$('tal').textContent='';$('dots').innerHTML='';$('tgo').classList.remove('hide');mode='tutdone';S.tut=true;persist();SND.play('fanfare');return}
  if(TUTX[TUT[ti]]){const x=TUTX[TUT[ti]];tutP=0;tutYaw=pl.yaw;$('tic').textContent=x.ic;$('tti').textContent=`الدرس ${AN(ti+1)} من ${AN(TUT.length)}: ${x.n}`;$('tde').textContent=x.d;
    $('tal').textContent=camOn?'الكاميرا تشوف يدك في الزاوية فوق':'بدون كاميرا: '+x.k;dots();return}
  const m=MOVES[TUT[ti]];$('tic').textContent=m.ic;$('tti').textContent=`الدرس ${AN(ti+1)} من ${AN(TUT.length)}: ${m.n}`;
  $('tde').textContent=m.hint+'. سوّها مرتين.';
  $('tal').textContent=camOn?'الكاميرا تشوف يدك في الزاوية فوق':`بدون كاميرا: اضغط زر «${m.n}» أو المفتاح ${m.k}`;dots()}

/* ---------- win / fail / shop ---------- */
function win(){if(mode!=='play')return;mode='result';const bonus=50+si*12;S.gold+=bonus;stageGold+=bonus;S.stage=Math.max(S.stage,Math.min(NST-1,si+1));persist();
  SND.play('fanfare');SND.music(0);SND.engine(false);setHud(false);showOnly('result');
  const last=si===STAGES.length-1;
  $('rT').textContent=last?'انتصرت! المملكة حرّة':'انتهت المرحلة!';
  $('rP').textContent=last?ENDING:(cur().after||'')+`\n\nهزمت ${AN(kills)} وحش في «${cur().n}».`;
  $('rG').innerHTML=`<span class="coin"></span> +${AN(stageGold)} ذهب <small>(منها مكافأة ${AN(bonus)})</small>`;
  $('rA').textContent=last?'العب من جديد':'المرحلة التالية';$('rA').onclick=()=>{SND.play('click');story(last?0:si+1)};
  $('rB').textContent='دكّان الحدّاد';$('rB').onclick=()=>openShop(last?0:si+1);goldUI()}
function fail(why){if(mode!=='play')return;mode='result';SND.play('lose');SND.music(0);SND.engine(false);persist();setHud(false);showOnly('result');
  $('rT').textContent='خسرت المعركة';$('rP').textContent=why+' جرّب الدرع لما يقرّب منك الوحش، واشترِ تطويرات من الدكّان.';
  $('rG').innerHTML=`<span class="coin"></span> جمعت ${AN(stageGold)} ذهب`;$('rA').textContent='أعد المرحلة';$('rA').onclick=()=>{SND.play('click');startStage(si)};
  $('rB').textContent='دكّان الحدّاد';$('rB').onclick=()=>openShop(si===99?-1:si)}
const SHOP=[
  {id:'punch',n:'قبضة الحديد',ic:'✊',d:'لكمة أقوى بـ٤٠٪، وتطيّر الوحوش أبعد',max:3,p:[60,140,260]},
  {id:'fire',n:'لهيب التنين',ic:'🔥',d:'كرة نار أقوى، وبالمستوى الثالث ترمي ثلاث كرات',max:3,p:[80,180,340]},
  {id:'blast',n:'انفجار أوسع',ic:'💥',d:'دائرة انفجار كرة النار أكبر',max:2,p:[120,240]},
  {id:'shield',n:'درع البلّور',ic:'🛡️',d:'الدرع يدوم ثانية أطول، وبالمستوى الثالث يرجّع الضربة للوحش',max:3,p:[70,160,300]},
  {id:'bolt',n:'سلسلة البرق',ic:'⚡',d:'البرق يقفز لوحش إضافي مع كل مستوى',max:3,p:[100,200,360]},
  {id:'heart',n:'قلب الأسد',ic:'❤️',d:'+٢٥ صحة قصوى',max:3,p:[90,190,300]},
  {id:'boots',n:'حذاء الريح',ic:'👢',d:'تركض أسرع بـ١٥٪',max:2,p:[70,150]},
  {id:'potion',n:'جرعة شفاء',ic:'🧪',d:'ترجّع ٦٠ صحة. المفتاح H أو زر ✚',max:9,p:[40],con:true},
  {id:'bike',n:'دراجة',ic:'🚲',d:'أسرع من الركض بمرتين. المفتاح F',max:1,p:[150]},
  {id:'car',n:'سيارة الحدّاد',ic:'🚗',d:'سريعة جداً وتدعس الوحوش',max:1,p:[450]},
];
let shopNext=0;
function openShop(next){shopNext=next;mode='shop';setHud(false);showOnly('shop');renderShop()}
function renderShop(){goldUI();$('items').innerHTML=SHOP.map(it=>{const lv=it.con?S.potions:U(it.id),maxed=!it.con&&lv>=it.max,price=it.con?it.p[0]:it.p[Math.min(lv,it.p.length-1)];
  const pips=it.con?`<span class="own">عندك ${AN(lv)}</span>`:it.max>1?`<span class="pips">${Array.from({length:it.max},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</span>`:'';
  return`<div class="item"><div class="ii">${it.ic}</div><div class="it"><h4>${it.n}</h4><p>${it.d}</p>${pips}</div><button data-id="${it.id}" ${maxed||S.gold<price||(it.con&&lv>=it.max)?'disabled':''}>${maxed?'مكتمل':`<span class="coin"></span> ${AN(price)}`}</button></div>`}).join('')}
$('items').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const it=SHOP.find(x=>x.id===b.dataset.id);
  const lv=it.con?S.potions:U(it.id),price=it.con?it.p[0]:it.p[Math.min(lv,it.p.length-1)];if(S.gold<price)return;
  S.gold-=price;if(it.con)S.potions++;else S.up[it.id]=lv+1;persist();SND.play('buy');renderShop()});
$('shGo').onclick=()=>{SND.play('click');if(shopNext===-1)menu();else story(shopNext)};

/* ---------- pause ---------- */
function togglePause(){if(mode==='play'||mode==='tut'){mode==='play'?(mode='paused'):(mode='tpaused');showOnly('pause');SND.engine(false);setToggles()}else if(mode==='paused'||mode==='tpaused'){mode=mode==='paused'?'play':'tut';showOnly(null)}}
function setToggles(){$('tSfx').textContent='المؤثرات: '+(S.sfx?'شغّالة':'مطفأة');$('tMus').textContent='الموسيقى: '+(S.mus?'شغّالة':'مطفأة');$('tQ').textContent='الجودة: '+{ultra:'خيالية',high:'عالية',med:'متوسطة',low:'منخفضة'}[S.q]}
$('tSfx').onclick=()=>{S.sfx=!S.sfx;SND.setSfx(S.sfx);persist();setToggles()};
$('tMus').onclick=()=>{S.mus=!S.mus;SND.setMus(S.mus);persist();setToggles()};
$('tQ').onclick=()=>{S.q={ultra:'high',high:'med',med:'low',low:'ultra'}[S.q];applyQ();persist();setToggles()};
$('pRes').onclick=togglePause;$('pQuit').onclick=()=>{SND.play('click');menu()};
$('bPause').onclick=()=>{SND.play('click');togglePause()};
$('ride').addEventListener('pointerdown',e=>{e.preventDefault();toggleRide()});
$('pot').addEventListener('pointerdown',e=>{e.preventDefault();usePotion()});
$('bStart').onclick=()=>{SND.init();SND.play('click');if(!S.tut){training();return}story(Math.min(S.stage,NST-1))};
$('bExp').onclick=()=>{SND.init();SND.play('click');startStage(99)};
$('wx').innerHTML=Object.entries(WEATHER_NAMES).map(([k,n])=>`<button class="alt wb" data-w="${k}">${n}</button>`).join('')+`<button class="alt wb" data-t="1">⏩ قدّم الوقت ٣ ساعات</button>`;
$('wx').onclick=e=>{const b=e.target.closest('button');if(!b)return;SND.play('click');if(b.dataset.w)world.setWeather(b.dataset.w,false);if(b.dataset.t)world.setTime(world.env.time+3)};
$('bTrain').onclick=()=>{SND.init();SND.play('click');training()};
$('bShop').onclick=()=>{SND.init();SND.play('click');openShop(-1)};
$('bSet').onclick=()=>{SND.init();SND.play('click');mode='menuset';showOnly('pause');setToggles();$('pRes').textContent='رجوع';$('pQuit').classList.add('hide')};
$('pRes').addEventListener('click',()=>{if(mode==='menuset'){$('pRes').textContent='كمّل اللعب';$('pQuit').classList.remove('hide');menu()}});
$('bCam').onclick=async()=>{SND.init();if(camOn)return;$('mErr').textContent='';$('bCam').disabled=true;await startCam();$('bCam').disabled=false};
$('sGo').onclick=()=>{SND.init();SND.play('click');if(dl<STAGES[si].d.length-1){dl++;showLine()}else startStage(si)};
$('tgo').onclick=()=>{SND.play('click');story(Math.min(S.stage,NST-1))};

/* ---------- main loop ---------- */
const clock=new THREE.Clock();let T=0;
const fwdV=V(),rightV=V();
function update(dt){
  T+=dt;
  const playing=mode==='play'||mode==='tut'||mode==='tutdone';
  world.env.cycle=si===99&&mode==='play';
  if(!playing&&!mode.includes('paused')){
    const a=T*.035,r=mode==='story'?70:62;cam.position.set(Math.sin(a)*r,H(Math.sin(a)*r,10+Math.cos(a)*40)+18,10+Math.cos(a)*40);cam.lookAt(CX,10,CZ+20);
    if(mode==='story'&&STAGES[si]?.type==='boss'&&R()<.02)fx.embers(V(CX+(R()-.5)*40,20,CZ+(R()-.5)*30),[8,3,.6],4,3);
  }
  if(mode.includes('paused')){world.update(0,cam.position,null);return}
  if(playing){
    stageT+=dt;
    if(performance.now()-hm.t>350){hm.z=0;hm.turn=0}
    let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joyV.x,mz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joyV.y+hm.z*(1-Math.abs(hm.turn)*.5);
    if(pl.veh)mx+=hm.turn;else{pl.yaw-=hm.turn*2.3*dt;tutTurn+=Math.abs(hm.turn*2.3*dt)}
    if(keys.KeyQ)pl.yaw+=dt*2;if(keys.KeyE)pl.yaw-=dt*2;
    const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
    if(pl.veh){const v=pl.veh;
      pl.spd+=mz*v.acc*dt;pl.spd*=1-dt*(mz?.25:.9);pl.spd=clamp(pl.spd,-v.max*.35,v.max);
      pl.yaw-=mx*v.turn*dt*clamp(pl.spd/7,-1,1);
      pl.p.x+=-Math.sin(pl.yaw)*pl.spd*dt;pl.p.z+=-Math.cos(pl.yaw)*pl.spd*dt;
      if(collide(pl.p,v.rad)){if(Math.abs(pl.spd)>8){fx.shake(.3);SND.play('impact')}pl.spd*=.3}
      pl.p.y=GY(pl.p.x,pl.p.z);v.g.position.copy(pl.p);v.g.rotation.y=pl.yaw;
      const L=v.type==='car'?2.6:1.1,hf=H(pl.p.x-Math.sin(pl.yaw)*L/2,pl.p.z-Math.cos(pl.yaw)*L/2),hb=H(pl.p.x+Math.sin(pl.yaw)*L/2,pl.p.z+Math.cos(pl.yaw)*L/2);
      v.g.rotation.x=Math.atan2(hf-hb,L);v.g.rotation.z=v.type==='bike'?clamp(mx*pl.spd*.02,-.3,.3):0;
      v.wheels.forEach(w=>w.children[0].rotation.x-=pl.spd*dt/.36);
      if(!dragging)pl.lookYaw*=1-dt*2;
      const seat=v.seat.clone().applyEuler(v.g.rotation).add(pl.p);cam.position.copy(seat);cam.rotation.set(pl.pitch+v.g.rotation.x,pl.yaw+pl.lookYaw,v.g.rotation.z*.5);
      if(v.type==='car'){SND.engine(true,Math.abs(pl.spd)/v.max);
        if(Math.abs(pl.spd)>6)for(const m of live()){if(m.type==='dragon'||m.type==='dummy')continue;m.ramT-=dt;const fp=V(pl.p.x-Math.sin(pl.yaw)*1.6,0,pl.p.z-Math.cos(pl.yaw)*1.6);
          if(m.ramT<=0&&Math.hypot(m.g.position.x-fp.x,m.g.position.z-fp.z)<1.6+hitR(m)){m.ramT=.7;hit(m,Math.abs(pl.spd)*3,{kb:2.5});SND.play('impact');fx.shake(.3);pl.spd*=.8}}}
      if(Math.abs(pl.spd)>8&&R()<.4)fx.dust(V(pl.p.x+Math.sin(pl.yaw)*1.5,pl.p.y+.2,pl.p.z+Math.cos(pl.yaw)*1.5),1,.8);
    }else{
      const wd=waterDepth(pl.p.x,pl.p.z),sp=(keys.ShiftLeft||keys.ShiftRight?10:6.5)*(1+.15*U('boots'))*(wd>.3?Math.max(.45,1-wd*.4):1),sy=Math.sin(pl.yaw),cy=Math.cos(pl.yaw);
      pl.p.x+=(-sy*mz+cy*mx)*sp*dt;pl.p.z+=(-cy*mz-sy*mx)*sp*dt;collide(pl.p,.45);
      const moving=l>.1,ob=pl.bob;pl.bob+=moving?dt*sp*1.6:0;pl.p.y=GY(pl.p.x,pl.p.z);
      if(Math.floor(ob/PI)!==Math.floor(pl.bob/PI)){const sf=world.surfaceAt(pl.p.x,pl.p.z,pl.p.y);SND.footstep(sf,sp>8?1.3:1);if(sf==='water')fx.dust(V(pl.p.x,pl.p.y+.2,pl.p.z),3,.6)}
      cam.position.set(pl.p.x,pl.p.y+1.7+(moving?Math.sin(pl.bob)*.05:0),pl.p.z);cam.rotation.set(pl.pitch,pl.yaw,0);
    }
    for(const k in cd)cd[k]=Math.max(0,cd[k]-dt);pl.shield=Math.max(0,pl.shield-dt);
    if(mode==='play')stageLogic(dt);
    if(mode==='tut')tutPseudo(dt);
  }
  const shk=fx.update(dt);if(shk>0&&playing){cam.position.x+=(R()-.5)*shk*.25;cam.position.y+=(R()-.5)*shk*.25;cam.rotation.z+=(R()-.5)*shk*.03}
  cam.updateMatrixWorld();
  world.update(dt,cam.position,fx);
  nature.update(dt,cam,world.env,world);
  { const e=world.env,cp=cam.position,rd=riverAt(cp.x,cp.z).d;
    SND.ambient({wind:e.w.wind*(e.w.snow>.5?.8:1),leaves:e.snowAcc>.5?.2:1,rain:e.w.rain,river:mode==='menu'?.2:clamp(1-(rd-RW)/45,0,1),fall:clamp(1-(Math.hypot(cp.x-WF.x,cp.z-WF.z)-8)/70,0,1),day:e.day,night:e.night},dt);
    grade.uniforms.uWarm.value=e.day*(1-e.w.cloud)*(e.time>15.5?1:0);grade.uniforms.uSat.value=1.1-e.w.dark*.25;
    if(playing&&e.w.rain>.8&&e.dark>.5){stormT-=dt;if(stormT<=0){stormT=4+R()*9;const a=R()*PI*2,d=50+R()*90;const p=V(pl.p.x+Math.sin(a)*d,0,pl.p.z+Math.cos(a)*d);p.y=H(p.x,p.z);
      fx.lightning(p.clone().add(V(0,110,0)),p,.2);e.flash=1;$('flash').style.opacity=.3;setTimeout(()=>SND.play(d<80?'thunder':'farThunder'),250+d*6)}}
  }
  updMons(dt);if(dragon)dragonUpdate(dt);updShots(dt);updCoins(dt);updNums(dt);
  // arms
  for(const k in anim)anim[k]+=dt;
  const pose=POSE[pl.veh?pl.veh.type:'walk'],sw=Math.sin(T*2)*.006+(pl.veh?0:Math.sin(pl.bob)*.012);
  AR.position.copy(pose[0]);AL.position.copy(pose[1]);AR.rotation.set(0,.12,0);AL.rotation.set(0,-.12,0);AR.position.y+=sw;AL.position.y+=sw;
  if(pl.veh){AR.rotation.set(-.3,.3,-.4);AL.rotation.set(-.3,-.3,.4)}
  if(anim.punch<.3){const k=Math.sin(anim.punch/.3*PI);AR.position.z-=.38*k;AR.position.x-=.14*k;AR.position.y+=.1*k;AR.rotation.y=.12+.3*k}
  if(anim.fire<.45){const k=Math.sin(anim.fire/.45*PI);AR.position.x-=.2*k;AL.position.x+=.2*k;AR.position.z-=.2*k;AL.position.z-=.2*k;AR.position.y+=.1*k;AL.position.y+=.1*k;AR.rotation.x=AL.rotation.x=.5*k}
  handOrb.scale.setScalar(anim.fire<.45?Math.sin(anim.fire/.45*PI)*.4:0);
  if(anim.bolt<.55){const k=Math.sin(anim.bolt/.55*PI);AR.position.y+=.25*k;AR.position.z-=.1*k;AR.rotation.x=1.1*k;boltOrb.scale.setScalar(k*.25+(R()*.06*k))}else boltOrb.scale.setScalar(0);
  if(pl.shield>0){const k=Math.min(1,pl.shield*3,(2.6+U('shield')-pl.shield)*8);if(!pl.veh){AL.position.x+=.22*k;AL.position.y+=.12*k;AL.position.z-=.12*k;AL.rotation.x=.9*k}shieldMat.uniforms.o.value=k}else shieldMat.uniforms.o.value=0;
  shieldMat.uniforms.t.value=T;shieldMat.uniforms.hit.value=Math.max(0,shieldMat.uniforms.hit.value-dt*3);shieldMesh.visible=shieldMat.uniforms.o.value>0;
  $('shd').style.opacity=pl.shield>0?Math.min(1,pl.shield*3):0;
  hud(dt);
}
function stageLogic(dt){
  const s=cur();
  if(s.type==='waves'||s.type==='defend'){
    if(spawnQ.length){spawnT-=dt;if(spawnT<=0){spawnFor(spawnQ.shift());spawnT=s.type==='defend'?1.1:1.5}}
    else if(!live().length){if(nextWaveT<=0){if(wave+1<s.waves.length){nextWaveT=2.5}else{win();return}}else{nextWaveT-=dt;if(nextWaveT<=0){wave++;queueWave()}}}
    if(s.type==='defend'){world.runeMat.emissiveIntensity=.5+(stoneHp/s.stoneHp)*1.2+Math.sin(T*3)*.2;}
  }
  if(s.type==='survive'){timeLeft-=dt;if(timeLeft<=0){win();return}spawnT-=dt;if(spawnT<=0&&live().length<s.cap){spawnT=1.4+R()*1.2;spawnFor(s.spawn[(R()*s.spawn.length)|0])}}
  if(s.type==='explore'){const e=world.env;spawnT-=dt;const n=live().length,cap=e.night>.5?5:e.w.dark>.4?3:1;
    if(spawnT<=0){spawnT=6+R()*6;if(n<cap)spawnFor(e.night>.5?(R()<.5?'skeleton':'wolf'):(R()<.7?'goblin':'wolf'))}}
  if(s.type==='collect'){timeLeft-=dt;if(timeLeft<=0){fail('خلص الوقت قبل ما تجمع كل شي.');return}
    spawnT-=dt;if(spawnT<=0&&live().length<6){spawnT=4.5;spawnFor(R()<.5?'wolf':'goblin')}}
}
function hud(dt){
  $('hp').style.width=(pl.hp/maxHp()*100)+'%';
  for(const k of KEYS)$('m_'+k).style.setProperty('--cd',(cd[k]/MOVES[k].cd/(mode==='tut'?.35:1)).toFixed(3));
  const f=$('flash');f.style.opacity=Math.max(0,+f.style.opacity-dt*3);const hr=$('hurt');hr.style.opacity=Math.max(0,+hr.style.opacity-dt*1.5);
  if(banT>0){banT-=dt;if(banT<=0)$('ban').style.opacity=0}
  if(hmT>0){hmT-=dt;if(hmT<=0)$('cross').classList.remove('hit')}
  if(mode!=='play')return;
  const s=cur();let target=null;
  if(s.type==='waves'||s.type==='defend'){$('obj').textContent=`الموجة ${AN(wave+1)} من ${AN(s.waves.length)} · الوحوش: ${AN(live().length+spawnQ.length)}`}
  if(s.type==='defend'){const golem=mons.find(m=>m.type==='golem'&&!m.dead);if(golem){$('bossn').textContent=golem.T.n;$('bossb').style.width=golem.hp/golem.max*100+'%'}else{$('bossn').textContent='حجر النور';$('bossb').style.width=Math.max(0,stoneHp/s.stoneHp*100)+'%'}}
  if(s.type==='survive'){const t=Math.max(0,Math.ceil(timeLeft));$('obj').textContent=`⏳ اصمد ${AN(Math.floor(t/60))}:${AN(String(t%60).padStart(2,'0'))} · هزمت ${AN(kills)}`}
  if(s.type==='explore'){const e=world.env,h=Math.floor(e.time),mi=Math.floor((e.time-h)*60);$('obj').textContent=`🕐 ${AN(h)}:${AN(String(mi).padStart(2,'0'))} · ${WEATHER_NAMES[e.weather]} · وحوش: ${AN(live().length)}`}
  if(s.type==='collect'){const near=updCrystals(dt);const t=Math.max(0,Math.ceil(timeLeft));$('obj').textContent=`${s.icon} ${AN(crystalN)} من ${AN(5)} · الوقت ${AN(Math.floor(t/60))}:${AN(String(t%60).padStart(2,'0'))}`;if(near)target=V(near.x,0,near.z)}
  if(s.type==='boss'&&dragon){$('bossb').style.width=Math.max(0,dragon.m.hp/dragon.m.max*100)+'%';$('obj').textContent=dragon.phase>1?'التنين غاضب! انتبه للنار':cur().goal;target=dragon.pos}
  if(target){const a=Math.atan2(target.x-pl.p.x,target.z-pl.p.z),ca=cam.rotation.y+PI;let d=a-ca;$('arrow').style.transform=`rotate(${-d}rad)`;$('cdist').textContent=AN(Math.round(Math.hypot(target.x-pl.p.x,target.z-pl.p.z)))+' م'}
}
function frame(){const dt=Math.min(clock.getDelta(),.05);update(dt);if(camOn&&(mode==='play'||mode==='tut'))detect(performance.now());
  if(S.q==='low')ren.render(scene,cam);else composer.render();requestAnimationFrame(frame)}

/* ---------- boot ---------- */
function boot(d){load(d);SND.setSfx(S.sfx);SND.setMus(S.mus);applyQ();menu();requestAnimationFrame(frame);
  const fu=()=>{SND.init();SND.setSfx(S.sfx);SND.setMus(S.mus)};addEventListener('pointerdown',fu,{once:true});addEventListener('keydown',fu,{once:true})}
window.claude?.hot?.snapshot(()=>S);
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
