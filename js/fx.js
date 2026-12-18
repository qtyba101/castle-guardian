// المؤثرات: جزيئات النار والدخان والشرر، الانفجارات، البرق، الأضواء الوامضة
import * as THREE from 'three';
import {softT,R,PI} from './world.js';

export function makeFX(scene,mobile){
  const VS=`attribute float size;attribute vec4 color;varying vec4 vC;uniform float scale;
    void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}`;
  const FS=`uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC.rgb,vC.a*t.a);}`;
  function sys(max,blending){
    const g=new THREE.BufferGeometry(),pos=new Float32Array(max*3),col=new Float32Array(max*4),size=new Float32Array(max);
    g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color',new THREE.BufferAttribute(col,4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size',new THREE.BufferAttribute(size,1).setUsage(THREE.DynamicDrawUsage));
    const mat=new THREE.ShaderMaterial({uniforms:{map:{value:softT},scale:{value:500}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending});
    const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
    return{max,g,pos,col,size,mat,list:[]};
  }
  const A=sys(mobile?1600:3000,THREE.AdditiveBlending),S=sys(mobile?500:900,THREE.NormalBlending);
  const tmp=new THREE.Vector3();
  function emit(s,o){if(s.list.length>=s.max)s.list.shift();
    s.list.push({p:o.p.clone(),v:o.v||new THREE.Vector3(),life:o.life,max:o.life,s0:o.s0,s1:o.s1??o.s0,c0:o.c0,c1:o.c1||o.c0,a0:o.a0??1,a1:o.a1??0,drag:o.drag||0,grav:o.grav||0})}
  const rv=(m=1)=>new THREE.Vector3(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(m*(.3+R()*.7));
  function upd(s,dt){const L=s.list;let n=0;
    for(let i=L.length-1;i>=0;i--){const q=L[i];q.life-=dt;if(q.life<=0){L.splice(i,1);continue}
      q.v.y-=q.grav*dt;if(q.drag)q.v.multiplyScalar(Math.max(0,1-q.drag*dt));q.p.addScaledVector(q.v,dt)}
    for(const q of L){const t=1-q.life/q.max;s.pos[n*3]=q.p.x;s.pos[n*3+1]=q.p.y;s.pos[n*3+2]=q.p.z;
      s.col[n*4]=q.c0[0]+(q.c1[0]-q.c0[0])*t;s.col[n*4+1]=q.c0[1]+(q.c1[1]-q.c0[1])*t;s.col[n*4+2]=q.c0[2]+(q.c1[2]-q.c0[2])*t;s.col[n*4+3]=q.a0+(q.a1-q.a0)*t;
      s.size[n]=q.s0+(q.s1-q.s0)*t;n++}
    s.g.setDrawRange(0,n);for(const k of['position','color','size'])s.g.attributes[k].needsUpdate=true}

  // pooled flash lights (fixed count, so shaders never recompile)
  const lights=[];for(let i=0;i<4;i++){const l=new THREE.PointLight(0xff8833,0,30,1.6);scene.add(l);lights.push({l,t:0,max:1,i0:0})}
  let li=0;
  function flash(pos,color,int,dur,dist=30){const o=lights[li++%lights.length];o.l.color.setHex(color);o.l.position.copy(pos);o.l.distance=dist;o.i0=int;o.t=dur;o.max=dur;o.l.intensity=int}
  const follow=[]; // lights that follow a moving object
  function holdLight(obj,color,int,dist){const o=lights[li++%lights.length];o.l.color.setHex(color);o.l.distance=dist;o.i0=int;o.t=99;o.max=99;o.follow=obj;return o}

  // rings / shockwaves
  const rings=[];
  const ringGeo=new THREE.RingGeometry(.85,1,48);ringGeo.rotateX(-PI/2);
  function ring(pos,color,r1,dur){const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    m.position.copy(pos);scene.add(m);rings.push({m,t:0,dur,r1})}

  // lightning bolts
  const bolts=[];
  const boltMat=new THREE.MeshBasicMaterial({color:new THREE.Color(6,8,14),toneMapped:true});
  const glowMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.8,1.4,3),transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false});
  function seg(grp,a,b,r,mat){const len=a.distanceTo(b);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,4,1,true),mat);m.position.copy(a).lerp(b,.5);m.lookAt(b);m.rotateX(PI/2);grp.add(m)}
  function branch(grp,a,b,r,depth){const n=10,pts=[a.clone()],dir=b.clone().sub(a),len=dir.length();
    const side=new THREE.Vector3(1,0,0).cross(dir).normalize(),side2=dir.clone().cross(side).normalize();
    for(let i=1;i<n;i++){const p=a.clone().lerp(b,i/n).addScaledVector(side,(R()-.5)*len*.12).addScaledVector(side2,(R()-.5)*len*.12);pts.push(p)}pts.push(b.clone());
    for(let i=0;i<n;i++){seg(grp,pts[i],pts[i+1],r,boltMat);seg(grp,pts[i],pts[i+1],r*5,glowMat);
      if(depth>0&&R()<.3){const q=pts[i].clone().add(rv(len*.3)).add(new THREE.Vector3(0,-len*.1,0));branch(grp,pts[i],q,r*.5,depth-1)}}}
  function lightning(from,to,thick=.06){const g=new THREE.Group();branch(g,from,to,thick,2);scene.add(g);bolts.push({g,t:.42});
    flash(to,0x9fd0ff,60,.35,60);burstSpark(to,[3,5,9],40,12);smoke(to,6,[.6,.62,.7]);ring(to.clone().setY(to.y-.5),new THREE.Color(.5,1,2.2),5,.4)}

  // presets
  const FIRE0=[9,5.5,2],FIRE1=[3,.6,.05];
  function flame(p){emit(A,{p:tmp.copy(p).add(rv(.12)),v:new THREE.Vector3((R()-.5)*.3,1.6+R(),(R()-.5)*.3),life:.35+R()*.25,s0:.55,s1:.1,c0:FIRE0,c1:FIRE1,a0:.9,a1:0})}
  function fireTrail(p,scale=1){for(let i=0;i<2;i++)emit(A,{p:tmp.copy(p).add(rv(.15*scale)),v:rv(1.2),life:.3+R()*.3,s0:1.1*scale,s1:.15,c0:[10,6,2.5],c1:[3,.5,.05],a0:1,a1:0,drag:2});
    if(R()<.35)emit(S,{p:p,v:new THREE.Vector3(0,.8,0).add(rv(.4)),life:.8+R()*.5,s0:.5*scale,s1:1.6*scale,c0:[.15,.12,.1],c1:[.3,.3,.3],a0:.45,a1:0})}
  function burstSpark(p,c,n,sp){for(let i=0;i<n;i++)emit(A,{p,v:rv(sp).add(new THREE.Vector3(0,sp*.25,0)),life:.4+R()*.6,s0:.18+R()*.15,s1:.02,c0:c,c1:[c[0]*.4,c[1]*.3,c[2]*.2],a0:1,a1:0,grav:12,drag:1})}
  function smoke(p,n,c=[.18,.16,.15],size=2){for(let i=0;i<n;i++)emit(S,{p:tmp.copy(p).add(rv(.6)),v:rv(1.8).add(new THREE.Vector3(0,1.2,0)),life:1.2+R()*1.2,s0:size*.6,s1:size*2,c0:c,c1:c.map(x=>x*1.6),a0:.6,a1:0,drag:1})}
  function explosion(p,scale=1){
    for(let i=0;i<(mobile?28:46)*scale;i++)emit(A,{p:tmp.copy(p).add(rv(.4*scale)),v:rv(9*scale),life:.35+R()*.45,s0:(1.1+R()*1.1)*scale,s1:.3,c0:i<6?[10,7,3]:FIRE0,c1:FIRE1,a0:1,a1:0,drag:4});
    burstSpark(p,[10,6,2],(mobile?20:36)*scale,14*scale);smoke(p,(mobile?8:14)*scale,[.12,.1,.09],2.2*scale);
    ring(p.clone().setY(p.y-.3),new THREE.Color(2.5,1.1,.3),5*scale,.45);flash(p,0xff7a2a,80*scale,.45,35*scale);shake(.35*scale)}
  function impact(p,c=[8,6,3]){for(let i=0;i<14;i++)emit(A,{p,v:rv(5),life:.18+R()*.15,s0:.7,s1:.05,c0:c,c1:[c[0]*.3,c[1]*.2,c[2]*.1],a0:1,a1:0,drag:5});burstSpark(p,c,10,7)}
  function blood(p,c){for(let i=0;i<10;i++)emit(S,{p,v:rv(4).add(new THREE.Vector3(0,2,0)),life:.5+R()*.4,s0:.25,s1:.08,c0:c,c1:c,a0:.95,a1:0,grav:12})}
  function embers(p,c=[6,2.5,.8],n=26,spread=1){for(let i=0;i<n;i++)emit(A,{p:tmp.copy(p).add(rv(spread)),v:new THREE.Vector3((R()-.5)*1.5,1.5+R()*2.5,(R()-.5)*1.5),life:1+R()*1.4,s0:.22,s1:.02,c0:c,c1:[c[0]*.3,c[1]*.2,c[2]*.2],a0:1,a1:0,drag:.5})}
  function magic(p,c,n=20,sp=4){for(let i=0;i<n;i++)emit(A,{p,v:rv(sp),life:.5+R()*.5,s0:.5,s1:.05,c0:c,c1:c.map(x=>x*.3),a0:1,a1:0,drag:2})}
  function dust(p,n=10,size=1.4){smoke(p,n,[.42,.36,.28],size)}
  function breath(p,dir,len=1){for(let i=0;i<(mobile?4:7);i++){const v=dir.clone().multiplyScalar(18+R()*10).add(rv(4));
    emit(A,{p:tmp.copy(p).add(rv(.3)),v,life:(.7+R()*.4)*len,s0:.8,s1:4.5,c0:[12,7,2.5],c1:[2.5,.35,.05],a0:1,a1:0,drag:1.2})}
    if(R()<.5)emit(S,{p,v:dir.clone().multiplyScalar(14).add(new THREE.Vector3(0,3,0)),life:1.4,s0:1.5,s1:5,c0:[.1,.08,.07],c1:[.25,.25,.25],a0:.4,a1:0,drag:1})}

  let shk=0;function shake(a){shk=Math.min(1.2,shk+a)}
  function update(dt){
    upd(A,dt);upd(S,dt);
    for(const o of lights){if(o.follow){o.l.position.copy(o.follow.getWorldPosition?o.follow.getWorldPosition(tmp):o.follow);o.l.intensity=o.i0*(.85+R()*.3);if(o.t<=0){o.follow=null}continue}
      if(o.t>0){o.t-=dt;o.l.intensity=o.i0*Math.max(0,o.t/o.max)}else o.l.intensity=0}
    for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;const k=r.t/r.dur;r.m.scale.setScalar(.5+k*r.r1);r.m.material.opacity=1-k;if(k>=1){scene.remove(r.m);r.m.material.dispose();rings.splice(i,1)}}
    for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.t-=dt;b.g.visible=b.t>.3||Math.sin(b.t*90)>-.2;if(b.t<=0){scene.remove(b.g);b.g.traverse(o=>o.geometry&&o.geometry.dispose());bolts.splice(i,1)}}
    const s=shk;shk=Math.max(0,shk-dt*2.5);return s;
  }
  function release(o){if(o){o.follow=null;o.t=0}}
  function setScale(h){A.mat.uniforms.scale.value=S.mat.uniforms.scale.value=h*.55}
  return{update,flame,fireTrail,explosion,impact,blood,embers,magic,dust,smoke,lightning,burstSpark,ring,flash,holdLight,release,breath,shake,setScale};
}
