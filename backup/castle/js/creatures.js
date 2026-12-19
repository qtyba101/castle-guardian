// الوحوش: نماذج مبنية بالكود مع حركات مشي وهجوم
import * as THREE from 'three';
import {tex,R,PI,stoneT} from './world.js';

const bumpT=tex(256,(g,s)=>{const d=g.createImageData(s,s);for(let i=0;i<s*s;i++){const v=110+R()*100;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);
  for(let i=0;i<300;i++){g.fillStyle=`rgba(${R()<.5?0:255},${R()<.5?0:255},${R()<.5?0:255},.08)`;g.beginPath();g.arc(R()*s,R()*s,2+R()*8,0,7);g.fill()}},3,false);
const furT=tex(256,(g,s)=>{g.fillStyle='#808080';g.fillRect(0,0,s,s);for(let i=0;i<5000;i++){const l=60+R()*160|0;g.strokeStyle=`rgb(${l},${l},${l})`;g.beginPath();const x=R()*s,y=R()*s;g.moveTo(x,y);g.lineTo(x+(R()-.5)*3,y+4+R()*8);g.stroke()}},4,false);
const scaleT=tex(512,(g,s)=>{g.fillStyle='#777';g.fillRect(0,0,s,s);const r=18;for(let y=0;y<s+r;y+=r*.8)for(let x=0;x<s+r;x+=r*1.6){const ox=(Math.round(y/(r*.8))%2)*r*.8;
  const gr=g.createRadialGradient(x+ox,y-r*.3,1,x+ox,y,r);gr.addColorStop(0,'#fff');gr.addColorStop(.75,'#999');gr.addColorStop(1,'#222');g.fillStyle=gr;g.beginPath();g.arc(x+ox,y,r,0,PI);g.fill()}},6,false);
const lavaT=tex(256,(g,s)=>{g.fillStyle='#000';g.fillRect(0,0,s,s);g.strokeStyle='#ff8a2a';g.lineCap='round';
  for(let i=0;i<26;i++){let x=R()*s,y=R()*s;g.lineWidth=1+R()*3;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(R()-.5)*50;y+=(R()-.5)*50;g.lineTo(x,y)}g.stroke()}},2);

function M(geo,mat,x,y,z,p){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;p.add(m);return m}
const G=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
const eyeMat=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c[0],c[1],c[2])});
// limb: upper pivots at top; lower hangs from its end. Both point down (-y).
function limb(p,x,y,z,l1,l2,r1,r2,mat,mat2=mat){const up=G(p,x,y,z);M(new THREE.CapsuleGeometry(r1,l1-r1*2,4,10),mat,0,-l1/2,0,up);
  const lo=G(up,0,-l1,0);M(new THREE.CapsuleGeometry(r2,l2-r2*2,4,10),mat2,0,-l2/2,0,lo);const end=G(lo,0,-l2,0);return{up,lo,end}}

export function build(type){
  const g=new THREE.Group(),mats=[];const ret={g,mats,type};
  const sk=(c,o={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.75,bumpMap:bumpT,bumpScale:1.2,...o});mats.push(m);return m};
  const metal=new THREE.MeshStandardMaterial({color:0xb9bec4,metalness:1,roughness:.28});

  if(type==='goblin'){
    const skin=sk(0x6f8a3c,{roughness:.6}),dk=sk(0x3b2a1c),cloth=sk(0x5a3b22,{bumpMap:furT,bumpScale:2});
    const hip=G(g,0,.82,0);ret.hip=hip;
    M(new THREE.CylinderGeometry(.24,.2,.22,10),cloth,0,0,0,hip);
    const torso=G(hip,0,.05,0);torso.rotation.x=.45;ret.torso=torso;
    M(new THREE.CapsuleGeometry(.2,.32,6,12),skin,0,.28,0,torso).scale.set(1.1,1,.85);
    M(new THREE.SphereGeometry(.19,12,10),skin,0,.18,.08,torso).scale.set(1,.8,.9);
    for(let i=0;i<3;i++)M(new THREE.TorusGeometry(.13,.012,6,12,PI),dk,0,.3+i*.06,.16,torso).rotation.x=PI/2+.2;
    const head=G(torso,0,.6,.08);ret.head=head;
    M(new THREE.SphereGeometry(.2,16,12),skin,0,.05,0,head).scale.set(1,1.05,1.1);
    M(new THREE.SphereGeometry(.14,12,10),skin,0,-.05,.11,head).scale.set(1.1,.7,1);
    M(new THREE.ConeGeometry(.045,.2,8),skin,0,.0,.28,head).rotation.x=PI/2+.4;
    [-1,1].forEach(s=>{const e=M(new THREE.ConeGeometry(.07,.42,8),skin,s*.24,.1,-.05,head);e.rotation.set(-.3,0,-s*1.25);e.scale.z=.4;
      M(new THREE.SphereGeometry(.038,10,8),eyeMat([6,5,.6]),s*.08,.09,.17,head);
      M(new THREE.SphereGeometry(.05,10,8),dk,s*.08,.14,.16,head).scale.set(1.3,.4,1);
      M(new THREE.ConeGeometry(.012,.05,5),new THREE.MeshStandardMaterial({color:0xefe6c8}),s*.04,-.1,.21,head).rotation.x=PI})
    ret.armL=limb(torso,-.28,.42,0,.3,.3,.055,.045,skin);ret.armR=limb(torso,.28,.42,0,.3,.3,.055,.045,skin);
    [ret.armL,ret.armR].forEach(a=>M(new THREE.SphereGeometry(.06,8,6),skin,0,0,0,a.end));
    const dag=G(ret.armR.end,0,-.02,.05);M(new THREE.BoxGeometry(.03,.04,.12),dk,0,0,0,dag);const bl=M(new THREE.ConeGeometry(.04,.42,4),metal,0,0,.28,dag);bl.rotation.x=PI/2;bl.scale.x=.35;
    ret.legL=limb(hip,-.13,-.05,0,.42,.4,.075,.06,skin);ret.legR=limb(hip,.13,-.05,0,.42,.4,.075,.06,skin);
    [ret.legL,ret.legR].forEach(l=>M(new THREE.BoxGeometry(.11,.06,.22),dk,0,.02,.05,l.end));
    ret.h=1.6;ret.r=.5;ret.blood=[.25,.4,.08];
  }

  else if(type==='wolf'){
    const fur=sk(0x2b2b33,{bumpMap:furT,bumpScale:3,roughness:.95}),fur2=sk(0x4a4752,{bumpMap:furT,bumpScale:3,roughness:.95}),dk=sk(0x111114);
    const body=G(g,0,1.05,0);ret.body=body;
    M(new THREE.CapsuleGeometry(.36,.95,6,14),fur,0,0,0,body).rotation.x=PI/2;
    M(new THREE.SphereGeometry(.46,14,12),fur2,0,.05,.5,body).scale.set(1,1.05,1.1);
    for(let i=0;i<7;i++){const s=M(new THREE.ConeGeometry(.08,.32,6),dk,0,.38-i*.02,.6-i*.2,body);s.rotation.x=-.6}
    const neck=G(body,0,.2,.8);neck.rotation.x=-.25;ret.neck=neck;
    M(new THREE.CapsuleGeometry(.24,.3,6,12),fur2,0,.12,.15,neck).rotation.x=PI/2.6;
    const head=G(neck,0,.3,.42);ret.head=head;
    M(new THREE.SphereGeometry(.27,14,12),fur,0,0,0,head).scale.set(1,.9,1.05);
    M(new THREE.CylinderGeometry(.09,.16,.42,10),fur,0,-.05,.3,head).rotation.x=PI/2;
    M(new THREE.SphereGeometry(.06,8,6),dk,0,-.01,.52,head);
    const jaw=G(head,0,-.12,.1);ret.jaw=jaw;M(new THREE.CylinderGeometry(.06,.12,.36,10),fur2,0,0,.18,jaw).rotation.x=PI/2;
    const fang=new THREE.MeshStandardMaterial({color:0xf2ead6,roughness:.3});
    [-1,1].forEach(s=>{M(new THREE.ConeGeometry(.07,.25,6),fur,s*.15,.24,-.04,head).rotation.z=-s*.25;
      M(new THREE.SphereGeometry(.04,10,8),eyeMat([9,1.2,.6]),s*.11,.06,.2,head);
      M(new THREE.ConeGeometry(.018,.09,5),fang,s*.05,-.12,.44,head).rotation.x=PI});
    ret.legs=[];[[-.22,.55],[.22,.55],[-.22,-.5],[.22,-.5]].forEach(([x,z],i)=>{const l=limb(body,x,-.1,z,.5,.5,.09,.06,i<2?fur2:fur);M(new THREE.SphereGeometry(.08,8,6),dk,0,0,.04,l.end).scale.set(1,.6,1.4);ret.legs.push(l)});
    const tail=G(body,0,.15,-.82);ret.tail=tail;let tp=tail;for(let i=0;i<4;i++){const r=.11-i*.02;M(new THREE.CapsuleGeometry(r,.18,4,8),fur,0,0,-.12,tp).rotation.x=PI/2;tp=G(tp,0,-.02,-.22);tp.rotation.x=.25}
    ret.h=1.5;ret.r=.8;ret.blood=[.35,.05,.05];
  }

  else if(type==='ogre'){
    const skin=sk(0x7d8a4f,{roughness:.55}),bel=sk(0x9aa266,{roughness:.6}),leather=sk(0x4a3020,{roughness:.8}),dk=sk(0x2a1d14);
    const hip=G(g,0,1.4,0);ret.hip=hip;
    M(new THREE.CylinderGeometry(.75,.7,.5,14),leather,0,0,0,hip);
    const torso=G(hip,0,.2,0);torso.rotation.x=.25;ret.torso=torso;
    M(new THREE.SphereGeometry(.95,18,14),skin,0,.75,0,torso).scale.set(1.15,1,.9);
    M(new THREE.SphereGeometry(.75,16,12),bel,0,.45,.3,torso).scale.set(1,.95,.75);
    M(new THREE.TorusGeometry(.85,.07,6,20),leather,0,.9,0,torso).rotation.set(PI/2,0,.6);
    [-1,1].forEach(s=>M(new THREE.SphereGeometry(.45,12,10),skin,s*.85,1.35,0,torso));
    const head=G(torso,0,1.75,.25);ret.head=head;
    M(new THREE.SphereGeometry(.42,16,12),skin,0,0,0,head).scale.set(1.1,.95,1);
    M(new THREE.SphereGeometry(.3,12,10),skin,0,-.15,.22,head).scale.set(1.3,.7,1);
    M(new THREE.SphereGeometry(.12,10,8),skin,0,0,.38,head);
    M(new THREE.BoxGeometry(.6,.09,.2),dk,0,.17,.3,head);
    const tusk=new THREE.MeshStandardMaterial({color:0xefe4c2,roughness:.4});
    [-1,1].forEach(s=>{M(new THREE.ConeGeometry(.05,.24,8),tusk,s*.2,-.12,.42,head).rotation.x=-.3;M(new THREE.SphereGeometry(.05,10,8),eyeMat([9,1.5,.4]),s*.14,.08,.36,head);
      M(new THREE.ConeGeometry(.08,.2,8),skin,s*.42,.05,0,head).rotation.z=-s*1.3});
    M(new THREE.ConeGeometry(.08,.35,8),new THREE.MeshStandardMaterial({color:0x3a2a20}),.1,.4,.05,head).rotation.z=-.3;
    ret.armL=limb(torso,-1.15,1.35,0,.85,.8,.24,.2,skin);ret.armR=limb(torso,1.15,1.35,0,.85,.8,.24,.2,skin);
    [ret.armL,ret.armR].forEach(a=>{M(new THREE.SphereGeometry(.24,10,8),skin,0,-.05,0,a.end);M(new THREE.CylinderGeometry(.23,.23,.18,10),leather,0,.55,0,a.lo)});
    const club=G(ret.armR.end,0,-.05,.1);club.rotation.x=1.2;M(new THREE.CylinderGeometry(.24,.08,1.9,10),new THREE.MeshStandardMaterial({color:0x5b3b22,roughness:.9}),0,.8,0,club);
    for(let i=0;i<7;i++){const sp=M(new THREE.ConeGeometry(.05,.18,5),metal,0,1.1+R()*.6,0,club);const a=R()*PI*2;sp.position.x=Math.cos(a)*.2;sp.position.z=Math.sin(a)*.2;sp.rotation.set(Math.sin(a)*PI/2,0,-Math.cos(a)*PI/2)}
    ret.legL=limb(hip,-.42,-.1,0,.7,.65,.26,.22,skin);ret.legR=limb(hip,.42,-.1,0,.7,.65,.26,.22,skin);
    [ret.legL,ret.legR].forEach(l=>M(new THREE.BoxGeometry(.38,.18,.55),dk,0,.06,.1,l.end));
    ret.h=3.4;ret.r=1.1;ret.blood=[.3,.35,.08];
  }

  else if(type==='skeleton'){
    const bone=sk(0xe6dcc0,{roughness:.55,bumpScale:.6}),rust=sk(0x6b4a33,{metalness:.6,roughness:.6}),dk=new THREE.MeshStandardMaterial({color:0x050505});
    const hip=G(g,0,.95,0);ret.hip=hip;
    M(new THREE.TorusGeometry(.14,.04,6,12),bone,0,0,0,hip).rotation.x=PI/2;
    const torso=G(hip,0,.05,0);torso.rotation.x=.12;ret.torso=torso;
    for(let i=0;i<6;i++)M(new THREE.CylinderGeometry(.035,.035,.08,6),bone,0,.05+i*.09,-.05,torso);
    for(let i=0;i<5;i++){const r=M(new THREE.TorusGeometry(.17-Math.abs(i-2)*.015,.018,6,16,PI*1.6),bone,0,.22+i*.075,.02,torso);r.rotation.set(PI/2,0,-PI*.3)}
    M(new THREE.BoxGeometry(.07,.32,.03),bone,0,.35,.18,torso);
    M(new THREE.CylinderGeometry(.03,.03,.5,6),bone,0,.6,0,torso).rotation.z=PI/2;
    const head=G(torso,0,.78,0);ret.head=head;
    M(new THREE.SphereGeometry(.15,14,12),bone,0,.06,0,head).scale.set(1,1.1,1.1);
    const jaw=G(head,0,-.04,.04);ret.jaw=jaw;M(new THREE.BoxGeometry(.16,.05,.13),bone,0,-.03,.04,jaw);
    [-1,1].forEach(s=>{M(new THREE.SphereGeometry(.045,10,8),dk,s*.055,.07,.13,head);M(new THREE.SphereGeometry(.022,8,6),eyeMat([1.2,4,9]),s*.055,.07,.155,head)});
    M(new THREE.SphereGeometry(.17,12,8,0,PI*2,0,PI/2),rust,0,.1,0,head).scale.set(1.05,1,1.1);
    ret.armL=limb(torso,-.27,.58,0,.3,.28,.025,.022,bone);ret.armR=limb(torso,.27,.58,0,.3,.28,.025,.022,bone);
    const sw=G(ret.armR.end,0,0,.04);M(new THREE.BoxGeometry(.04,.04,.18),rust,0,0,0,sw);M(new THREE.BoxGeometry(.2,.03,.04),rust,0,0,.1,sw);M(new THREE.BoxGeometry(.05,.012,.8),metal,0,0,.5,sw);
    const sh=G(ret.armL.end,-.05,0,.05);const shield=M(new THREE.CylinderGeometry(.28,.28,.04,16),rust,0,0,.05,sh);shield.rotation.z=PI/2;M(new THREE.SphereGeometry(.06,8,6),metal,-.03,0,.05,sh);
    ret.legL=limb(hip,-.1,-.03,0,.45,.43,.03,.026,bone);ret.legR=limb(hip,.1,-.03,0,.45,.43,.03,.026,bone);
    [ret.legL,ret.legR].forEach(l=>M(new THREE.BoxGeometry(.08,.04,.18),bone,0,.02,.05,l.end));
    ret.h=1.85;ret.r=.45;ret.blood=[.85,.8,.7];
  }

  else if(type==='golem'){
    const st=sk(0x8a847a,{map:stoneT,bumpMap:stoneT,bumpScale:2,emissive:0xffffff,emissiveMap:lavaT,emissiveIntensity:2.2,flatShading:true}),ds=sk(0x5f5a52,{map:stoneT,emissive:0xffffff,emissiveMap:lavaT,emissiveIntensity:1.6,flatShading:true});
    const hip=G(g,0,2.2,0);ret.hip=hip;M(new THREE.DodecahedronGeometry(1,0),ds,0,0,0,hip).scale.set(1.3,.7,1);
    const torso=G(hip,0,.4,0);ret.torso=torso;M(new THREE.DodecahedronGeometry(1.4,0),st,0,1.1,0,torso).scale.set(1.25,1,.9);
    M(new THREE.IcosahedronGeometry(.42,0),eyeMat([10,3.5,.6]),0,1.1,1.05,torso);
    const head=G(torso,0,2.5,.25);ret.head=head;M(new THREE.DodecahedronGeometry(.7,0),st,0,0,0,head);
    [-1,1].forEach(s=>M(new THREE.BoxGeometry(.22,.1,.1),eyeMat([12,4,.6]),s*.28,.05,.6,head));
    ret.armL=limb(torso,-2,1.7,0,1.3,1.3,.45,.4,ds,st);ret.armR=limb(torso,2,1.7,0,1.3,1.3,.45,.4,ds,st);
    [ret.armL,ret.armR].forEach(a=>M(new THREE.DodecahedronGeometry(.7,0),ds,0,-.1,0,a.end));
    ret.legL=limb(hip,-.8,-.2,0,1,1,.45,.42,ds);ret.legR=limb(hip,.8,-.2,0,1,1,.45,.42,ds);
    g.scale.setScalar(1.2);ret.h=7.4;ret.r=2.2;ret.blood=[.4,.38,.35];
  }

  else if(type==='dragon'){
    const red=sk(0x8e1a12,{bumpMap:scaleT,bumpScale:4,roughness:.45,metalness:.15}),belly=sk(0xc78a4a,{bumpMap:bumpT,roughness:.6}),dk=sk(0x2a0a08,{roughness:.5}),
      horn=new THREE.MeshStandardMaterial({color:0x2c2622,roughness:.35}),mem=sk(0x6a120c,{side:THREE.DoubleSide,roughness:.8,bumpMap:bumpT,bumpScale:1,transparent:true,opacity:.96,emissive:0x2a0300});
    const body=G(g,0,0,0);ret.body=body;
    M(new THREE.SphereGeometry(2.1,22,16),red,0,0,1.6,body).scale.set(1,.95,1.35);
    M(new THREE.SphereGeometry(1.8,20,14),red,0,-.1,-1,body).scale.set(1,.95,1.3);
    M(new THREE.SphereGeometry(1.5,18,14),red,0,-.1,-3.2,body).scale.set(1,.9,1.2);
    M(new THREE.SphereGeometry(1.9,18,14),belly,0,-.75,.5,body).scale.set(.85,.6,1.9);
    for(let i=0;i<9;i++){const s=M(new THREE.ConeGeometry(.28,1.1-i*.05,6),horn,0,1.9-Math.abs(i-2)*.12,2.6-i*.85,body);s.rotation.x=-.5}
    // neck chain
    ret.neck=[];let np=G(body,0,.8,3.6);np.rotation.x=-.75;
    for(let i=0;i<7;i++){const r=1-i*.07;M(new THREE.SphereGeometry(r,14,12),red,0,0,0,np).scale.set(1,1,1.25);M(new THREE.SphereGeometry(r*.8,12,10),belly,0,-r*.35,0,np).scale.set(.9,.7,1.2);
      M(new THREE.ConeGeometry(.16,.6,5),horn,0,r*.95,0,np).rotation.x=-.4;ret.neck.push(np);const nx=G(np,0,0,r*1.15);nx.rotation.x=.12;np=nx}
    const head=G(np,0,0,.6);head.rotation.x=.55;ret.head=head;
    M(new THREE.SphereGeometry(.85,16,12),red,0,.15,0,head).scale.set(1,.85,1.2);
    const up=M(new THREE.CylinderGeometry(.42,.7,1.9,12),red,0,.15,1.2,head);up.rotation.x=PI/2;up.scale.set(1,1,.62);
    const jaw=G(head,0,-.2,.3);ret.jaw=jaw;const lj=M(new THREE.CylinderGeometry(.32,.55,1.8,12),belly,0,-.1,.95,jaw);lj.rotation.x=PI/2;lj.scale.set(1,1,.4);
    const tooth=new THREE.MeshStandardMaterial({color:0xf3ecd8,roughness:.3});
    for(let i=0;i<6;i++)[-1,1].forEach(s=>{M(new THREE.ConeGeometry(.05,.22,5),tooth,s*(.36-i*.035),-.15,.5+i*.28,head).rotation.x=PI;M(new THREE.ConeGeometry(.045,.18,5),tooth,s*(.3-i*.03),.05,.45+i*.27,jaw)});
    [-1,1].forEach(s=>{
      M(new THREE.SphereGeometry(.13,12,10),eyeMat([12,6,.8]),s*.45,.45,.55,head).scale.set(1,.6,1);
      M(new THREE.BoxGeometry(.3,.08,.5),dk,s*.45,.58,.5,head).rotation.z=s*.3;
      let hp=G(head,s*.45,.6,-.3);hp.rotation.set(-.9,0,s*.35);for(let k=0;k<4;k++){M(new THREE.ConeGeometry(.18-k*.035,.7,8),horn,0,.3,0,hp);const nh=G(hp,0,.6,0);nh.rotation.x=.35;hp=nh}
      M(new THREE.SphereGeometry(.05,8,6),eyeMat([6,2,.4]),s*.15,.3,2.1,head)});
    ret.mouth=G(head,0,0,2.3);
    // tail
    ret.tail=[];let tp=G(body,0,-.1,-4.3);for(let i=0;i<11;i++){const r=1.2-i*.1;M(new THREE.SphereGeometry(Math.max(.15,r),12,10),red,0,0,0,tp).scale.set(1,.9,1.4);
      if(i%2===0)M(new THREE.ConeGeometry(.15,.6,5),horn,0,r*.9,0,tp).rotation.x=-.6;ret.tail.push(tp);const nt=G(tp,0,0,-Math.max(.3,r*1.3));tp=nt}
    const spade=M(new THREE.ConeGeometry(.6,1.3,4),horn,0,0,-.5,tp);spade.rotation.x=-PI/2;spade.scale.set(1,1,.2);
    // legs
    ret.legs=[];[[-1.5,1.8],[1.5,1.8],[-1.4,-2.8],[1.4,-2.8]].forEach(([x,z])=>{const l=limb(body,x,-.6,z,1.6,1.5,.45,.32,red);
      for(let k=-1;k<=1;k++){const c=M(new THREE.ConeGeometry(.08,.4,6),horn,k*.18,-.05,.25,l.end);c.rotation.x=PI/2+.4}ret.legs.push(l)});
    // wings
    const P=(x,y,z)=>new THREE.Vector3(x,y,z);
    const pts={S:P(0,0,0),E:P(4,.8,1.2),W:P(8,1.2,-.3),F1:P(15,1.6,-1.2),F2:P(13.5,.4,-5),F3:P(10.5,-.2,-8),F4:P(6.5,-.3,-8.8),B:P(.2,-.3,-6.2)};
    const bone=(p,a,b,r)=>{const len=a.distanceTo(b),m=M(new THREE.CylinderGeometry(r*.7,r,len,8),dk,0,0,0,p);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())};
    ret.wings=[];
    [-1,1].forEach(s=>{const w=G(body,s*1.5,1.1,2);if(s<0)w.scale.x=-1;
      const {S,E,W,F1,F2,F3,F4,B}=pts;bone(w,S,E,.28);bone(w,E,W,.22);[F1,F2,F3,F4].forEach(f=>bone(w,W,f,.12));
      M(new THREE.ConeGeometry(.15,.6,5),horn,W.x,W.y+.3,W.z,w);
      const tri=[[S,E,W],[S,W,B],[W,F1,F2],[W,F2,F3],[W,F3,F4],[W,F4,B]],pos=[];
      // scalloped membrane: add a sag point between each finger pair
      for(const [a,b,c] of tri){if(a===W&&b!==S){const mid=b.clone().lerp(c,.5).lerp(W,.18);pos.push(...a.toArray(),...b.toArray(),...mid.toArray(),...a.toArray(),...mid.toArray(),...c.toArray())}else pos.push(...a.toArray(),...b.toArray(),...c.toArray())}
      const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));mg.computeVertexNormals();
      const uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]/8,pos[i+2]/8);mg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      M(mg,mem,0,0,0,w);ret.wings.push(w)});
    ret.h=5;ret.r=3.2;ret.blood=[1,.4,.1];
  }

  else if(type==='dummy'){
    const st=sk(0xd6b85a,{bumpMap:furT,bumpScale:3}),bg=sk(0xc9b28a,{bumpMap:furT}),wd=sk(0x6b4a2f);
    M(new THREE.CylinderGeometry(.08,.08,2.4,6),wd,0,1.2,0,g);M(new THREE.BoxGeometry(1.8,.12,.12),wd,0,1.6,0,g);
    M(new THREE.CylinderGeometry(.35,.45,1,10),st,0,1.4,0,g);M(new THREE.SphereGeometry(.32,12,10),bg,0,2.15,0,g);
    [-1,1].forEach(s=>M(new THREE.SphereGeometry(.05,6,4),new THREE.MeshStandardMaterial({color:0x222222}),s*.12,2.2,.29,g));
    M(new THREE.ConeGeometry(.5,.4,12),st,0,2.5,0,g);ret.h=2.2;ret.r=.5;ret.blood=[.8,.7,.3];
  }

  ret.orig=mats.map(m=>m.emissive.getHex());ret.origI=mats.map(m=>m.emissiveIntensity);
  return ret;
}

// procedural animation. ph = walk phase, w = walk amount 0..1, atk = attack 0..1 (swing), t = time
export function animate(m,ph,w,atk,t,extra={}){
  const s=Math.sin(ph),c=Math.cos(ph);
  const sw=Math.sin(atk*PI);
  if(m.type==='goblin'||m.type==='skeleton'||m.type==='ogre'||m.type==='golem'){
    const amp=m.type==='golem'?.45:m.type==='ogre'?.55:.75;
    m.legL.up.rotation.x=s*amp*w-.15;m.legL.lo.rotation.x=Math.max(0,-c)*amp*w+.25;
    m.legR.up.rotation.x=-s*amp*w-.15;m.legR.lo.rotation.x=Math.max(0,c)*amp*w+.25;
    m.hip.position.y=(m.hip.userData.y??=m.hip.position.y)+Math.abs(c)*.06*w*(m.type==='golem'?3:1)-(m.type==='goblin'?.05:0);
    m.armL.up.rotation.set(-s*.5*w-.2,0,-.25);m.armL.lo.rotation.x=-.5;
    m.armR.up.rotation.set(s*.5*w-.2-sw*2.2+(atk>.5?sw*.0:0),0,.25);m.armR.lo.rotation.x=-.4-sw*.6;
    if(m.type==='golem'){m.armL.up.rotation.x-=sw*2;m.armL.lo.rotation.x-=sw*.4}
    m.torso.rotation.y=Math.sin(ph*.5)*.08*w+sw*.35;
    m.head.rotation.x=Math.sin(t*1.7)*.06;m.head.rotation.y=Math.sin(t*.9)*.2;
    if(m.jaw)m.jaw.rotation.x=.1+Math.max(0,Math.sin(t*7))*.25*(extra.talk||0)+sw*.4;
    if(extra.rise!==undefined)m.g.position.y-=(1-extra.rise)*m.h;
  }else if(m.type==='wolf'){
    const g2=ph*1.15;m.legs.forEach((l,i)=>{const p=g2+(i<2?0:PI)+(i%2)*.4;l.up.rotation.x=Math.sin(p)*.75*w;l.lo.rotation.x=Math.max(0,-Math.cos(p))*.9*w+.1});
    m.body.position.y=1.05+Math.abs(Math.sin(g2))*.12*w;m.body.rotation.x=Math.sin(g2)*.06*w-sw*.25;
    m.neck.rotation.x=-.25+Math.sin(t*2)*.05-sw*.3;m.jaw.rotation.x=.08+sw*.7+(extra.talk||0)*Math.max(0,Math.sin(t*12))*.3;
    m.tail.rotation.x=.3+Math.sin(t*3)*.1;m.tail.rotation.y=Math.sin(t*4+ph)*.35;
  }else if(m.type==='dragon'){
    const fly=extra.fly??1,flap=extra.flap??0;
    m.wings.forEach((wg,i)=>{wg.rotation.z=(i?-1:1)*(Math.sin(flap)*.85*fly+(1-fly)*-.9);wg.rotation.y=(i?-1:1)*(-.15+(1-fly)*.6);wg.rotation.x=(1-fly)*.3});
    m.neck.forEach((n,i)=>{n.rotation.y=Math.sin(t*1.3-i*.4)*.05*(1+fly);n.rotation.x=(i?.12:-.75)+Math.sin(t*1.1-i*.3)*.02-(extra.breath||0)*.04});
    m.tail.forEach((n,i)=>{n.rotation.y=Math.sin(t*1.8-i*.5)*.12;n.rotation.x=-.05+Math.sin(t*1.2-i*.4)*.04*(1-fly)+fly*.02});
    m.jaw.rotation.x=.05+(extra.breath||0)*.65+(extra.roar||0)*.75;
    m.legs.forEach((l,i)=>{const p=ph+(i===0||i===3?0:PI);l.up.rotation.x=fly*(i<2?-.9:1)+(1-fly)*Math.sin(p)*.5*w;l.lo.rotation.x=fly*(i<2?1.4:.8)+(1-fly)*(Math.max(0,-Math.cos(p))*.6*w+.2)});
    m.body.position.y=(1-fly)*3.4+Math.sin(flap)*-.35*fly;
  }
}
