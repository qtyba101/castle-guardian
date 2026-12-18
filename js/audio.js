// الصوت: مؤثرات مركّبة مع صدى، أصوات الوحوش، وموسيقى ملحمية
let ac=null,master,sfxBus,musBus,rev,noiseBuf;
let sfxOn=true,musOn=true,intensity=0,musTimer=null,musT=0,step=0;
const R=Math.random;

export function init(){
  if(ac){if(ac.state==='suspended')ac.resume();return}
  try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;comp.attack.value=.005;comp.release.value=.2;
  master=ac.createGain();master.gain.value=.85;master.connect(comp);comp.connect(ac.destination);
  sfxBus=ac.createGain();sfxBus.connect(master);
  musBus=ac.createGain();musBus.gain.value=.32;musBus.connect(master);
  rev=ac.createConvolver();rev.buffer=impulse(2.8,2.6);const rg=ac.createGain();rg.gain.value=.4;rev.connect(rg);rg.connect(master);
  const n=ac.sampleRate*2;noiseBuf=ac.createBuffer(1,n,ac.sampleRate);const a=noiseBuf.getChannelData(0);
  let b=0;for(let i=0;i<n;i++){const w=R()*2-1;b=.97*b+.03*w;a[i]=w*.6+b*3}
  apply();
}
function impulse(d,decay){const n=ac.sampleRate*d,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const a=b.getChannelData(c);for(let i=0;i<n;i++)a[i]=(R()*2-1)*Math.pow(1-i/n,decay)}return b}
function apply(){if(!ac)return;sfxBus.gain.value=sfxOn?1:0;if(musOn&&!musTimer){musT=ac.currentTime+.1;musTimer=setInterval(sched,60)}if(!musOn&&musTimer){clearInterval(musTimer);musTimer=null}}
export function setSfx(v){sfxOn=v;apply()}
export function setMus(v){musOn=v;apply()}
export function music(i){intensity=i}

function env(p,t,a,dur,v){p.cancelScheduledValues(t);p.setValueAtTime(.0001,t);p.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);p.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01))}
function out(vol=1,wet=.3,pan=0,bus=sfxBus){const g=ac.createGain();g.gain.value=vol;let node=g;
  if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);node=p}
  node.connect(bus);if(wet){const s=ac.createGain();s.gain.value=wet;node.connect(s);s.connect(rev)}return g}
function noise(dst,t,dur,{type='lowpass',f=1000,f2,q=1,a=.005,v=1}={}){const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;
  const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;
  const g=ac.createGain();env(g.gain,t,a,dur,v);s.connect(fl);fl.connect(g);g.connect(dst);s.start(t,R()*1.5);s.stop(t+dur+.05);return g}
function tone(dst,t,dur,{type='sine',f=440,f2,a=.005,v=.5,det=0,glideT}={}){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+(glideT||dur));o.detune.value=det;const g=ac.createGain();env(g.gain,t,a,dur,v);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur+.05);return o}
function voice(dst,t,dur,{f=200,f2,type='sawtooth',forms=[700,1200],q=6,v=.5,a=.04,vib=0,vibF=6}={}){
  const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  if(vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=vibF;lg.gain.value=vib;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+dur+.05)}
  const g=ac.createGain();env(g.gain,t,a,dur,v);
  forms.forEach((ff,i)=>{const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=ff;b.Q.value=q;const bg=ac.createGain();bg.gain.value=i?.6:1;o.connect(b);b.connect(bg);bg.connect(g)});
  g.connect(dst);o.start(t);o.stop(t+dur+.05)}

const SFX={
  click(){const t=ac.currentTime,o=out(.25,.1);tone(o,t,.08,{f:880,f2:660,v:.4})},
  whoosh(){const t=ac.currentTime,o=out(.6,.1);noise(o,t,.22,{type:'bandpass',f:500,f2:2200,q:1.2,a:.06,v:.8})},
  punch(){const t=ac.currentTime,o=out(.9,.12);noise(o,t,.2,{type:'bandpass',f:400,f2:2400,q:1,a:.05,v:.7});tone(o,t+.09,.25,{f:150,f2:45,v:1})},
  impact(){const t=ac.currentTime,o=out(.9,.18);tone(o,t,.28,{f:120,f2:38,v:1});noise(o,t,.14,{type:'lowpass',f:2600,f2:250,v:.9});noise(o,t,.05,{type:'highpass',f:3000,v:.3})},
  cast(){const t=ac.currentTime,o=out(.8,.35);noise(o,t,.55,{type:'bandpass',f:220,f2:1600,q:1.4,a:.12,v:.9});tone(o,t,.5,{type:'triangle',f:80,f2:220,a:.1,v:.35});
    for(let i=0;i<6;i++)noise(o,t+.05+R()*.4,.025,{type:'highpass',f:2500,v:.25})},
  boom(){const t=ac.currentTime,o=out(1,.5);tone(o,t,1,{f:95,f2:26,v:1});noise(o,t,1.4,{type:'lowpass',f:3200,f2:90,v:1,a:.004});
    for(let i=0;i<14;i++)noise(o,t+.05+R()*1,.03,{type:'highpass',f:2200+R()*2000,v:.2+R()*.2})},
  charge(){const t=ac.currentTime,o=out(.5,.4);noise(o,t,.35,{type:'bandpass',f:900,f2:5000,q:3,a:.25,v:.6});tone(o,t,.35,{type:'sawtooth',f:120,f2:900,a:.2,v:.08})},
  thunder(){const t=ac.currentTime,o=out(1,.7);noise(o,t,.12,{type:'highpass',f:1800,v:1,a:.001});noise(o,t+.03,.45,{type:'bandpass',f:1400,f2:250,q:.8,v:.8});
    noise(o,t+.12,3,{type:'lowpass',f:420,f2:50,v:1,a:.08});noise(o,t+.5,2.2,{type:'lowpass',f:200,f2:40,v:.7,a:.3});tone(o,t,.7,{f:65,f2:28,v:.8})},
  farThunder(){const t=ac.currentTime,o=out(.7,.8);noise(o,t,3.5,{type:'lowpass',f:260,f2:40,v:.8,a:.4})},
  shield(){const t=ac.currentTime,o=out(.45,.7);[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>{tone(o,t+i*.035,1.3,{f,a:.04,v:.16,det:(R()-.5)*14});tone(o,t+i*.035,1.3,{f:f*1.005,a:.04,v:.08})});
    noise(o,t,.6,{type:'bandpass',f:3000,f2:8000,q:2,a:.1,v:.2})},
  block(){const t=ac.currentTime,o=out(.65,.6);[1180,1730,2410,3310,4100].forEach(f=>tone(o,t,.7,{f,v:.13,a:.002}));noise(o,t,.07,{type:'highpass',f:4000,v:.4});tone(o,t,.2,{f:200,f2:90,v:.5})},
  coin(){const t=ac.currentTime,o=out(.32,.35);tone(o,t,.12,{f:1567,v:.35});tone(o,t+.06,.45,{f:2093,v:.35});tone(o,t+.06,.45,{f:3136,v:.08})},
  hurt(){const t=ac.currentTime,o=out(.85,.08);tone(o,t,.32,{f:110,f2:48,v:1});noise(o,t,.22,{type:'lowpass',f:700,v:.7});voice(o,t,.25,{f:180,f2:120,forms:[600,1000],v:.35})},
  heal(){const t=ac.currentTime,o=out(.4,.6);[392,523,659,784].forEach((f,i)=>tone(o,t+i*.08,.8,{f,a:.02,v:.2}))},
  buy(){const t=ac.currentTime,o=out(.45,.4);[784,988,1175].forEach((f,i)=>tone(o,t+i*.07,.5,{type:'triangle',f,v:.3}));for(let i=0;i<4;i++)tone(o,t+.2+i*.04,.2,{f:2000+R()*1500,v:.08})},
  crystal(){const t=ac.currentTime,o=out(.5,.8);[659,880,1108,1318,1760].forEach((f,i)=>tone(o,t+i*.06,1.4,{f,a:.01,v:.18}))},
  fanfare(){const t=ac.currentTime,o=out(.55,.5);[[523,0],[659,.15],[784,.3],[1046,.5]].forEach(([f,d])=>{tone(o,t+d,.9,{type:'sawtooth',f,a:.02,v:.12});tone(o,t+d,.9,{type:'triangle',f:f/2,a:.02,v:.2})});noise(o,t+.5,1.2,{type:'highpass',f:6000,v:.15,a:.01})},
  lose(){const t=ac.currentTime,o=out(.5,.6);[[392,0],[349,.3],[311,.6],[262,.9]].forEach(([f,d])=>tone(o,t+d,.9,{type:'triangle',f,a:.03,v:.3}))},
  engine(){},
  bell(){const t=ac.currentTime,o=out(.3,.4);tone(o,t,.3,{f:1400,v:.3});tone(o,t+.12,.4,{f:1400,v:.3})},
  // monsters
  goblin(p=0,v=1){const t=ac.currentTime,o=out(.45*v,.25,p);const f=260+R()*80;for(let i=0;i<3;i++)voice(o,t+i*.11,.12,{f:f*(1+i*.12),f2:f*(.8+i*.1),forms:[900,1500],q:5,v:.7})},
  goblinDie(p=0,v=1){const t=ac.currentTime,o=out(.5*v,.3,p);voice(o,t,.6,{f:420,f2:150,forms:[800,1300],q:5,v:.8,vib:30,vibF:14})},
  wolf(p=0,v=1){const t=ac.currentTime,o=out(.6*v,.25,p);noise(o,t,.7,{type:'lowpass',f:260,q:4,a:.08,v:1});voice(o,t,.7,{f:75,f2:65,forms:[300,700],q:4,v:.7,vib:8,vibF:25})},
  howl(p=0,v=1){const t=ac.currentTime,o=out(.4*v,.9,p);voice(o,t,2.2,{f:330,f2:470,type:'triangle',forms:[600,1100],q:3,v:.9,a:.3,vib:9,vibF:5})},
  wolfDie(p=0,v=1){const t=ac.currentTime,o=out(.5*v,.3,p);voice(o,t,.5,{f:700,f2:300,type:'triangle',forms:[900,1500],q:4,v:.8})},
  ogre(p=0,v=1){const t=ac.currentTime,o=out(.75*v,.35,p);voice(o,t,1,{f:82,f2:62,forms:[380,850],q:4,v:1,a:.08,vib:6,vibF:18});noise(o,t,.9,{type:'lowpass',f:500,v:.5,a:.1})},
  ogreDie(p=0,v=1){const t=ac.currentTime,o=out(.8*v,.4,p);voice(o,t,1.3,{f:110,f2:45,forms:[420,800],q:4,v:1,a:.05})},
  bones(p=0,v=1){const t=ac.currentTime,o=out(.5*v,.25,p);for(let i=0;i<9;i++)noise(o,t+i*.05+R()*.03,.03,{type:'bandpass',f:2200+R()*1500,q:4,v:.7})},
  boneDie(p=0,v=1){const t=ac.currentTime,o=out(.6*v,.35,p);for(let i=0;i<18;i++)noise(o,t+R()*.6,.04,{type:'bandpass',f:1500+R()*2500,q:3,v:.6})},
  golem(p=0,v=1){const t=ac.currentTime,o=out(.9*v,.5,p);noise(o,t,1.4,{type:'lowpass',f:160,a:.2,v:1});tone(o,t,1.2,{f:45,f2:35,v:.8,a:.2})},
  stomp(p=0,v=1){const t=ac.currentTime,o=out(.9*v,.3,p);tone(o,t,.45,{f:70,f2:28,v:1});noise(o,t,.3,{type:'lowpass',f:500,f2:80,v:.6})},
  roar(p=0,v=1){const t=ac.currentTime,o=out(1*v,.8,p);voice(o,t,2.4,{f:62,f2:44,forms:[450,1050,2200],q:3,v:1,a:.25,vib:7,vibF:22});voice(o,t,2.4,{f:93,f2:60,type:'square',forms:[700,1600],q:3,v:.45,a:.3});
    noise(o,t,2.3,{type:'bandpass',f:900,f2:400,q:.8,v:.7,a:.3});tone(o,t,2,{f:38,f2:30,v:.7,a:.3})},
  breath(p=0,v=1){const t=ac.currentTime,o=out(.9*v,.5,p);noise(o,t,2.6,{type:'bandpass',f:500,f2:1400,q:.6,a:.25,v:1});noise(o,t,2.6,{type:'lowpass',f:200,v:.8,a:.2});for(let i=0;i<20;i++)noise(o,t+R()*2.4,.03,{type:'highpass',f:2500,v:.3})},
  flap(p=0,v=1){const t=ac.currentTime,o=out(.7*v,.3,p);noise(o,t,.35,{type:'lowpass',f:380,f2:120,a:.08,v:1})},
};
export function play(n,pan=0,vol=1){if(!ac||!sfxOn)return;try{SFX[n]&&SFX[n](pan,vol)}catch(e){}}

/* ---------- music ---------- */
const mf=m=>440*Math.pow(2,(m-69)/12);
const CH=[[50,53,57],[46,50,53],[53,57,60],[48,52,55]]; // Dm Bb F C
function pad(ch,t,d,v){const o=out(1,.5,0,musBus);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=900+intensity*400;f.connect(o);
  const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.9);g.gain.setValueAtTime(v,t+d-.6);g.gain.exponentialRampToValueAtTime(.0001,t+d+.4);g.connect(f);
  ch.forEach(m=>[-7,7].forEach(dt=>{const x=ac.createOscillator();x.type='sawtooth';x.frequency.value=mf(m);x.detune.value=dt;x.connect(g);x.start(t);x.stop(t+d+.5)}))}
function kick(t){const o=out(.9,0,0,musBus);tone(o,t,.35,{f:120,f2:40,v:1,glideT:.12})}
function snare(t){const o=out(.5,.4,0,musBus);noise(o,t,.18,{type:'bandpass',f:1800,q:.7,v:.8});tone(o,t,.1,{f:220,f2:160,v:.4})}
function tom(t,f){const o=out(.6,.3,0,musBus);tone(o,t,.4,{f,f2:f*.6,v:.9})}
function pluck(t,f){const o=out(.25,.45,0,musBus);tone(o,t,.35,{type:'triangle',f,v:.6})}
function bass(t,f,d){const o=out(.5,0,0,musBus);const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=300;fl.connect(o);tone(fl,t,d,{type:'sawtooth',f,v:.6,a:.02})}
function sched(){
  if(!ac)return;const bpm=intensity>=2?118:100,spb=60/bpm/4;
  if(musT<ac.currentTime)musT=ac.currentTime+.05;
  while(musT<ac.currentTime+.25){
    const s=step%16,bar=Math.floor(step/16)%4,ch=CH[bar],t=musT;
    if(s===0)pad(ch,t,16*spb,intensity?.05:.07);
    if(intensity>=1){
      if(s===0||s===8||(intensity>=2&&(s===6||s===14)))kick(t);
      if(s===4||s===12)snare(t);
      if(s%4===0)bass(t,mf(ch[0]-24),spb*3);
      if(bar===3&&s>=12)tom(t,[180,150,120,100][s-12]);
    }
    if(intensity>=2&&s%2===0)pluck(t,mf(ch[(s/2)%3]+12));
    if(intensity===0&&s%4===0&&R()<.4)pluck(t,mf(ch[(s/4)%3]+24));
    musT+=spb;step++;
  }
}

/* ---------- car engine ---------- */
let eng=null;
export function engine(on,k=0){
  if(!ac||!sfxOn){if(eng&&!on){}return}
  if(on&&!eng){const o1=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();
    o1.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=400;g.gain.value=0;o1.connect(f);o2.connect(f);f.connect(g);g.connect(sfxBus);o1.start();o2.start();eng={o1,o2,f,g}}
  if(!eng)return;const t=ac.currentTime;
  if(!on){eng.g.gain.setTargetAtTime(0,t,.1);const e=eng;eng=null;setTimeout(()=>{try{e.o1.stop();e.o2.stop()}catch(_){}},700);return}
  const fr=38+k*85;eng.o1.frequency.setTargetAtTime(fr,t,.08);eng.o2.frequency.setTargetAtTime(fr*.5,t,.08);eng.f.frequency.setTargetAtTime(280+k*900,t,.1);eng.g.gain.setTargetAtTime(.05+k*.05,t,.1);
}

/* ---------- ambience: wind, leaves, rain, river, birds, crickets ---------- */
let amb=null,birdT=2,crT=0;
function loopNoise(type,f,q,bus){const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  const g=ac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(bus);s.start(0,R()*1.5);return{fl,g}}
// st: {wind 0..2, leaves 0..1, rain 0..1, river 0..1 (proximity), fall 0..1, day 0..1, night 0..1, indoor}
export function ambient(st,dt){
  if(!ac)return;
  if(!amb){const bus=ac.createGain();bus.gain.value=1;bus.connect(sfxBus);
    amb={bus,wind:loopNoise('lowpass',380,.7,bus),gust:loopNoise('bandpass',900,1.4,bus),leaves:loopNoise('highpass',3200,.5,bus),
      rain:loopNoise('bandpass',2600,.4,bus),rainLo:loopNoise('lowpass',500,.5,bus),river:loopNoise('bandpass',1100,.6,bus),fall:loopNoise('lowpass',900,.4,bus)}}
  const t=ac.currentTime,k=.6,set=(n,v)=>amb[n].g.gain.setTargetAtTime(sfxOn?v:0,t,k);
  const w=st.wind;set('wind',.05+w*.1);set('gust',w*w*.04*(.5+.5*Math.sin(t*.4)));amb.gust.fl.frequency.setTargetAtTime(600+400*Math.sin(t*.23)+w*300,t,.5);
  set('leaves',st.leaves*w*.035*(.6+.4*Math.sin(t*.7+1)));set('rain',st.rain*.11);set('rainLo',st.rain*.08);
  set('river',st.river*.09);amb.river.fl.frequency.setTargetAtTime(900+Math.sin(t*1.3)*120,t,.3);set('fall',st.fall*.22);
  if(!sfxOn)return;
  birdT-=dt;if(birdT<=0){birdT=1.2+R()*4;if(st.day>.5&&st.rain<.3){const n=1+(R()*4|0),f0=2200+R()*2200,pan=(R()-.5)*1.6,far=R(),o=out(.07*(1-far*.7),.25+far*.5,pan);
      for(let i=0;i<n;i++){const tt=t+i*(.09+R()*.06);tone(o,tt,.08+R()*.06,{f:f0*(1+R()*.2),f2:f0*(R()<.5?1.4:.75),v:.6,a:.01})}}}
  if(st.night>.5&&st.rain<.3){crT-=dt;if(crT<=0){crT=.5+R()*.9;const o=out(.03,.3,(R()-.5)*1.4),f=4200+R()*600;for(let i=0;i<3;i++)tone(o,t+i*.05,.035,{type:'triangle',f,v:.5,a:.004})}}
}
const STEP={grass:{f:1400,q:.6,v:.25,d:.12},gravel:{f:3000,q:.8,v:.35,d:.09},mud:{f:420,q:1.2,v:.5,d:.16},water:{f:900,q:.7,v:.4,d:.22},stone:{f:2200,q:2.5,v:.25,d:.05},wood:{f:600,q:3,v:.5,d:.07},snow:{f:1800,q:.5,v:.3,d:.16}};
export function footstep(surf,vol=1){if(!ac||!sfxOn)return;const s=STEP[surf]||STEP.grass,t=ac.currentTime,o=out(vol*.5,.08,(R()-.5)*.2);
  noise(o,t,s.d*(.8+R()*.4),{type:'bandpass',f:s.f*(.85+R()*.3),q:s.q,v:s.v,a:.004});
  if(surf==='wood')tone(o,t,.08,{type:'triangle',f:140+R()*30,v:.35});
  if(surf==='water'||surf==='mud')noise(o,t+.04,.15,{type:'bandpass',f:s.f*1.8,f2:s.f*.6,q:2,v:s.v*.6,a:.01});
  if(surf==='gravel')for(let i=0;i<3;i++)noise(o,t+.01+R()*.06,.03,{type:'highpass',f:4000,v:.15,a:.002})}
