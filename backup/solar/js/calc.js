/* Solar engineering engine: sun, loads, sizing, strings, cables & protection, roof layout, BOM, savings, single-line diagram */
'use strict';
// Monthly average daily global horizontal irradiation (kWh/m²/day), approximate climatology profiles for Syria.
const GHI={
  south:[3.2,4.1,5.3,6.5,7.5,8.2,8.1,7.5,6.4,4.9,3.7,3.0],   // Daraa, Suwayda, Quneitra
  inland:[3.0,3.9,5.1,6.3,7.3,8.1,8.0,7.3,6.2,4.7,3.5,2.8],  // Damascus, Homs, Hama
  north:[2.6,3.5,4.8,6.0,7.2,8.2,8.1,7.4,6.1,4.4,3.1,2.4],   // Aleppo, Idlib
  coast:[2.5,3.3,4.6,5.9,7.0,7.8,7.7,7.0,5.8,4.2,2.9,2.3],   // Latakia, Tartus
  east:[2.9,3.8,5.0,6.2,7.4,8.4,8.3,7.6,6.4,4.7,3.4,2.7]};   // Deir ez-Zor, Raqqa, Hasakah
// name: [latitude, GHI profile, winter min °C, summer max °C]
const CITIES={'دمشق':[33.5,'inland',-4,40],'ريف دمشق':[33.6,'inland',-5,40],'حلب':[36.2,'north',-6,42],'حمص':[34.7,'inland',-4,39],'حماة':[35.1,'inland',-4,41],
  'اللاذقية':[35.5,'coast',3,34],'طرطوس':[34.9,'coast',4,34],'إدلب':[35.9,'north',-5,41],'درعا':[32.6,'south',-2,39],'السويداء':[32.7,'south',-5,35],
  'القنيطرة':[33.1,'south',-5,33],'دير الزور':[35.3,'east',-4,46],'الرقة':[35.95,'east',-5,45],'الحسكة':[36.5,'east',-7,45]};
const MID=[17,47,75,105,135,162,198,228,258,288,318,344];
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
// Liu–Jordan isotropic model with Erbs monthly diffuse fraction; south-facing plane, simple azimuth penalty.
function poaMonth(lat,m,H,beta,az=0){
  const n=MID[m],dl=rad(23.45*Math.sin(rad(360*(284+n)/365))),ph=rad(lat),b=rad(beta);
  const ws=Math.acos(clamp(-Math.tan(ph)*Math.tan(dl),-1,1));
  const H0=24*3600*1367/Math.PI*(1+0.033*Math.cos(rad(360*n/365)))*(Math.cos(ph)*Math.cos(dl)*Math.sin(ws)+ws*Math.sin(ph)*Math.sin(dl))/3.6e6;
  const KT=clamp(H/H0,0.2,0.8);
  const fd=deg(ws)<=81.4?1.391-3.560*KT+4.189*KT*KT-2.137*KT**3:1.311-3.022*KT+3.427*KT*KT-1.821*KT**3;
  const ws2=Math.min(ws,Math.acos(clamp(-Math.tan(ph-b)*Math.tan(dl),-1,1)));
  const Rb=(Math.cos(ph-b)*Math.cos(dl)*Math.sin(ws2)+ws2*Math.sin(ph-b)*Math.sin(dl))/(Math.cos(ph)*Math.cos(dl)*Math.sin(ws)+ws*Math.sin(ph)*Math.sin(dl));
  const HT=H*(1-fd)*Rb+H*fd*(1+Math.cos(b))/2+H*0.2*(1-Math.cos(b))/2;
  const pen=1-0.2*(1-Math.cos(rad(az)))*Math.sin(b)/Math.sin(rad(30));
  return HT*pen;}
function cityOf(c){return CITIES[c]||CITIES['دمشق']}
function poaYear(city,beta,az=0){const[lat,pr]=cityOf(city);return GHI[pr].map((H,m)=>poaMonth(lat,m,H,beta,az))}
function optTilt(city,mode='year'){let best=0,bv=-1;for(let b=0;b<=65;b++){const p=poaYear(city,b);const v=mode==='winter'?(p[11]+p[0]+p[1]):p.reduce((a,c)=>a+c,0);if(v>bv){bv=v;best=b}}return best}
const DIM=[31,28,31,30,31,30,31,31,30,31,30,31];

/* ---------- load catalog (W, surge multiplier, default day h, night h) ---------- */
const LOADCAT=[
  ['براد',150,4,5,5,'الساعات فعلية: الكمبروسر بيشتغل تقريباً نص الوقت'],['فريزر',180,4,6,6,''],['غسالة أوتوماتيك',500,2,1,0,''],
  ['مكيف 1 طن انفرتر',900,1.5,6,3,''],['مكيف 1.5 طن انفرتر',1300,1.5,6,3,''],['مكيف 2 طن عادي',2000,3,5,2,''],
  ['مضخة مي 1 حصان',750,3,1,0,'المضخة بتسحب ٣ أضعاف لحظة التشغيل'],['مضخة مي نص حصان',375,3,1,0,''],
  ['تلفزيون',100,1,3,4,''],['راوتر وانترنت',15,1,12,12,''],['إنارة LED (لمبة)',10,1,1,5,''],['مروحة',60,1,6,4,''],
  ['لابتوب',65,1,4,2,''],['كمبيوتر مكتبي',300,1,4,2,''],['شواحن موبايلات',10,1,2,2,''],
  ['مكواة',1200,1,0.5,0,''],['ميكرويف',1100,1,0.3,0,''],['غلاية كهربا',2000,1,0.3,0,''],['سخان مي كهربا',2000,1,1.5,0,''],
  ['مكنسة كهربا',1200,1.5,0.3,0,''],['مجفف شعر',1500,1,0.2,0,''],['كاميرات مراقبة',40,1,12,12,'']];

function loadStats(d){
  const L=d.loads||[];let day=0,night=0,conn=0,surgeX=0;
  for(const l of L){const w=num(l.w)*Math.max(1,num(l.q)||1);day+=w*num(l.hd);night+=w*num(l.hn);conn+=w;surgeX=Math.max(surgeX,num(l.w)*(Math.max(1,num(l.s))-1))}
  const div=num(d.div)||0.7,peak=conn*div;return {day,night,total:day+night,conn,peak,surge:peak+surgeX}}

/* ---------- battery & part helpers ---------- */
const BATT={lifepo4:{n:'ليثيوم LiFePO4',dod:0.9,eff:0.95},gel:{n:'جل',dod:0.5,eff:0.85},agm:{n:'AGM',dod:0.5,eff:0.85},tubular:{n:'أنبوبية (تيوبلر)',dod:0.6,eff:0.85}};
const partsOf=cat=>Object.values(D.parts).filter(p=>p.cat===cat);
const part=id=>D.parts[id];
const battVn=b=>num(b.vn)||num(b.v)*(b.type==='lifepo4'?1.0667:1);
const battKWh=b=>battVn(b)*num(b.ah)/1000;
const STD_I=[6,10,13,16,20,25,32,40,50,63,80,100,125,160,200,250,315,400,500,630];
const stdUp=(v,list=STD_I)=>list.find(x=>x>=v)||list[list.length-1];

/* ---------- the sizing engine ---------- */
const invFits=(i,need,surge,pvW,bat)=>num(i.kw)>=need&&(num(i.surge)||2*num(i.kw))>=surge&&(!num(i.pvMax)||num(i.pvMax)>=pvW*0.95)&&(!bat||(num(i.vbat)%num(bat.v)===0&&!!bat.hv===!!i.hv));
function defDesign(city){return {city:city||P().city,loads:[],div:0.7,gridNightH:0,aut:0,battType:'lifepo4',basis:'winter',tilt:null,az:0,reserve:10,
  panelId:'',invId:'',battId:'',strCfg:'',runs:{pv:15,batt:2,ac:10,grid:10},roof:{w:12,d:10,set:0.5,orient:'p',gapX:0.02}}}
function design(d){
  const p=P(),ls=loadStats(d),bt=BATT[d.battType]||BATT.lifepo4,ETA=0.93,pr=num(p.pr)||0.75,warn=[];
  const tilt=d.tilt==null||d.tilt===''?optTilt(d.city,d.basis==='winter'?'winter':'year'):num(d.tilt);
  const poa=poaYear(d.city,tilt,num(d.az));
  const psh=d.basis==='winter'?Math.min(...poa):d.basis==='spring'?(poa[2]+poa[9])/2:poa.reduce((a,c)=>a+c,0)/12;
  const nightUse=ls.night*Math.max(0,1-num(d.gridNightH)/12);
  const autD=Math.max(0,num(d.aut));
  const need=nightUse+autD*(ls.day+nightUse);                 // Wh the battery must deliver
  const capWh=need/(bt.dod*ETA);                              // nominal battery capacity
  const pvW=(ls.day/ETA+nightUse/(bt.eff*ETA))*(1+num(d.reserve)/100)/(psh*pr);
  // inverter
  const needInv=Math.max(ls.peak*1.25,ls.surge/2);
  let inv=part(d.invId);
  const bsel=part(d.battId);
  if(!inv){const c=partsOf('inverter').filter(i=>invFits(i,needInv,ls.surge,pvW,bsel)).sort((a,b)=>num(a.kw)-num(b.kw)||num(a.price)-num(b.price));inv=c[0]||null}
  const vsys=inv?num(inv.vbat):(needInv<=1500?12:needInv<=3500?24:48);
  if(inv&&num(inv.kw)<ls.peak)warn.push(`الإنفرتر (${fx(inv.kw)} واط) أصغر من الحمل الأعظمي (${fx(ls.peak)} واط).`);
  if(inv&&(num(inv.surge)||2*num(inv.kw))<ls.surge)warn.push(`تيار الإقلاع (${fx(ls.surge)} واط) أكبر من تحمّل الإنفرتر اللحظي. شغّل المضخة لحالها أو كبّر الإنفرتر.`);
  if(!inv)warn.push(`ما في إنفرتر مناسب بقاعدة القطع. المطلوب تقريباً ${fx(Math.ceil(needInv/500)*500)} واط، وتحمّل لحظي ${fx(ls.surge)} واط، ودخل ألواح ${fx(Math.ceil(pvW/1000))} kW. إذا المحطة كبيرة، ركّب أكتر من إنفرتر على التوازي.`);
  // battery
  let bat=part(d.battId),bs=0,bp=0;
  const fitB=b=>{const v=num(b.v);if(!v||vsys%v||(inv&&!!b.hv!==!!inv.hv))return null;const s=vsys/v,vn=battVn(b)*s,p=Math.max(1,Math.ceil(capWh/(vn*num(b.ah))));return {s,p,cost:s*p*num(b.price)}};
  if(!bat&&capWh>0){const c=partsOf('battery').filter(b=>b.type===d.battType).map(b=>({b,f:fitB(b)})).filter(x=>x.f).sort((a,b)=>a.f.cost-b.f.cost);if(c[0])bat=c[0].b}
  if(bat){const f=fitB(bat);if(f){bs=f.s;bp=f.p}else warn.push(inv&&!!bat.hv!==!!inv.hv?`البطارية المختارة ${bat.hv?'عالية الجهد (HV)':'منخفضة الجهد'} والإنفرتر ${inv.hv?'عالي الجهد (HV)':'منخفض الجهد (48V)'}. لازم يكونوا من نفس النوع.`:`فولتية البطارية المختارة (${bat.v}V) ما بتركب على نظام ${vsys}V.`)}
  else if(capWh>0)warn.push('ما في بطارية مناسبة بقاعدة القطع من هالنوع.');
  const vn=bat?battVn(bat)*bs:vsys,bankWh=bat?vn*num(bat.ah)*bp:0;
  if(bat&&inv){const idis=Math.max(ls.peak,1)*1.1/(vn*0.92),cap=(num(bat.maxA)||num(bat.ah)*(bat.type==='lifepo4'?1:0.3))*bp;
    if(idis>cap)warn.push(`تيار التفريغ عند الحمل الأعظمي (${fu(idis,'A')}) أكبر من تحمّل البطاريات (${fu(cap,'A')}). زيد بطارية بالتوازي أو خفّف الحمل.`)}
  // panels
  const pan=part(d.panelId)||partsOf('panel').sort((a,b)=>num(a.price)/num(a.wp)-num(b.price)/num(b.wp))[0]||null;
  let np=pan?Math.max(1,Math.ceil(pvW/num(pan.wp))):0;
  const st=pan&&inv?strings(pan,inv,d.city,np):null;
  const cfg=st?.opts.find(o=>o.key===d.strCfg)||st?.opts[0]||null;
  if(cfg)np=cfg.total;
  const pvReal=pan?np*num(pan.wp):pvW;
  if(inv&&num(inv.pvMax)&&pvReal>num(inv.pvMax)*1.05)warn.push(`قدرة الألواح (${fx(pvReal)} واط) أكبر من أقصى دخل للإنفرتر (${fx(inv.pvMax)} واط). كبّر الإنفرتر أو ضيف إنفرتر تاني.`);
  if(bat&&bat.type!=='lifepo4'&&bankWh){const cA=pvReal*0.8/vn,ah=num(bat.ah)*bp;if(cA>0.25*ah)warn.push(`تيار الشحن من الألواح (~${fu(cA,'A')}) عالي على بطاريات ${BATT[bat.type].n} (${fx(ah)}Ah). حدّد تيار الشحن بالإنفرتر لـ ${fu(0.15*ah,'A')} تقريباً.`)}
  const prodM=poa.map((h,m)=>pvReal/1000*h*pr*DIM[m]);
  const dailyNeed=ls.day/ETA+nightUse/(bt.eff*ETA);
  const cover=poa.map(h=>pvReal/1000*h*pr*1000/Math.max(1,dailyNeed));
  return {ls,bt,tilt,poa,psh,pr,nightUse,need,capWh,pvW,needInv,inv,vsys,bat,bs,bp,vn,bankWh,pan,np,pvReal,st,cfg,prodM,cover,dailyNeed,warn}}

/* ---------- strings ---------- */
function strings(pan,inv,city,want){
  const[, ,tmin]=cityOf(city),tcell=70;
  const vocMax=num(pan.voc)*(1+num(pan.tVoc||-0.27)/100*(tmin-25));
  const tV=num(pan.tVmp)||num(pan.tPmax||-0.35)+0.03;
  const vmpHot=num(pan.vmp)*(1+tV/100*(tcell-25)),vmpCold=num(pan.vmp)*(1+tV/100*(tmin-25));
  const vdc=num(inv.vdcMax)||500,mMin=num(inv.mpptMin)||120,mMax=num(inv.mpptMax)||450,iMax=num(inv.iMax)||22,nM=Math.max(1,num(inv.nMppt)||1);
  const sMax=Math.min(Math.floor(vdc/vocMax),Math.floor(mMax/vmpCold)+1),sMin=Math.ceil(mMin/vmpHot);
  const pMax=Math.max(1,Math.floor(iMax/(num(pan.isc)*1.0)));
  const opts=[];
  for(let s=Math.max(1,sMin);s<=sMax;s++)for(let m=1;m<=nM;m++)for(let p=1;p<=pMax;p++){
    const total=s*p*m;if(total<want*0.9||total>want*1.35+s)continue;
    opts.push({key:`${s}x${p}x${m}`,s,p,m,total,voc:vocMax*s,vmpH:vmpHot*s,vmpC:vmpCold*s,isc:num(pan.isc)*p,score:Math.abs(total-want)+(total<want?2:0)+(m>1?0.3:0)})}
  opts.sort((a,b)=>a.score-b.score);
  return {vocMax,vmpHot,vmpCold,sMin,sMax,pMax,tmin,opts:opts.slice(0,6),vdc,mMin,mMax,iMax,nM}}

/* ---------- cables & protection ---------- */
const AMP={solar:{4:55,6:70,10:98,16:132,25:176,35:218,50:270},batt:{16:110,25:145,35:180,50:225,70:285,95:345,120:400,150:460},ac:{1.5:16,2.5:22,4:30,6:38,10:52,16:69,25:90,35:111,50:133}};
function pickCable(kind,I,L,V,maxVd){
  const T=AMP[kind];for(const a of Object.keys(T).map(Number).sort((x,y)=>x-y)){const vd=2*L*I*0.0175/a/V*100;if(T[a]>=I*1.25&&vd<=maxVd)return {a,vd,amp:T[a]}}
  const a=Math.max(...Object.keys(T).map(Number));return {a,vd:2*L*I*0.0175/a/V*100,amp:T[a],over:true}}
function cables(r,d){
  const out=[],runs=d.runs||{};
  if(r.cfg&&r.pan){const I=num(r.pan.imp)*r.cfg.p,c=pickCable('solar',num(r.pan.isc)*r.cfg.p,num(runs.pv)||15,r.cfg.vmpH,2);
    out.push({k:'pv',n:'الألواح ← الإنفرتر (DC)',I:num(r.pan.isc)*r.cfg.p*1.25,L:num(runs.pv)||15,V:r.cfg.vmpH,...c,count:r.cfg.m,note:`لكل MPPT خط موجب وسالب. التيار التشغيلي ${fu(I,1,'A')}.`})}
  if(r.inv&&r.bat){const I=num(r.inv.kw)/(r.vn*0.92),c=pickCable('batt',I,num(runs.batt)||2,r.vn,1);
    out.push({k:'batt',n:'البطاريات ← الإنفرتر',I:I*1.25,L:num(runs.batt)||2,V:r.vn,...c,count:1,note:`تيار الحمل الكامل ${fu(I,'A')} على ${fu(r.vn,1,'V')}.`})}
  if(r.inv){const I=num(r.inv.kw)/230,c=pickCable('ac',I,num(runs.ac)||10,230,3);
    out.push({k:'ac',n:'الإنفرتر ← لوحة البيت (AC)',I:I*1.25,L:num(runs.ac)||10,V:230,...c,count:1,note:'تلات أشرطة: فاز، نول، أرضي.'});
    if(r.inv.hybrid!==false){const c2=pickCable('ac',I,num(runs.grid)||10,230,3);out.push({k:'grid',n:'الكهربا العامة/المولدة ← دخل الإنفرتر',I:I*1.25,L:num(runs.grid)||10,V:230,...c2,count:1,note:''})}}
  return out}
function protections(r){
  const L=[];const dcV=v=>[500,600,800,1000,1500].find(x=>x>=v)||1500;
  if(r.cfg&&r.pan){const isc=num(r.pan.isc);
    if(r.cfg.p>=3)L.push({k:'sfuse',n:'فيوز لكل سترينغ (gPV)',v:`${stdUp(isc*1.56,[10,12,15,16,20,25,32])}A / ${dcV(r.cfg.voc)}V DC`,q:r.cfg.p*r.cfg.m*2,why:'بيلزم إذا ٣ سترينغات أو أكتر عالتوازي.'});
    L.push({k:'dcbrk',n:'قاطع DC للألواح (2P)',v:`${stdUp(isc*r.cfg.p*1.25)}A / ${dcV(r.cfg.voc*1.05)}V DC`,q:r.cfg.m,why:`أقصى Voc بالبرد ${fu(r.cfg.voc,'V')}.`});
    L.push({k:'dcspd',n:'حماية صواعق DC Type 2',v:`Ucpv ≥ ${dcV(r.cfg.voc*1.2)}V`,q:r.cfg.m,why:'بين الألواح والإنفرتر، موصولة عالأرضي.'})}
  if(r.inv&&r.bat){const I=num(r.inv.kw)/(r.vn*0.92);L.push({k:'battbrk',n:'قاطع/فيوز البطارية DC',v:`${stdUp(I*1.25)}A / ≥${r.vsys<=24?60:125}V DC`,q:1,why:'أقرب ما يمكن للبطارية، على الخط الموجب.'})}
  if(r.inv){const I=num(r.inv.kw)/230;L.push({k:'acbrk',n:'قاطع AC خرج الإنفرتر (2P، C)',v:`${stdUp(I*1.25)}A`,q:1,why:''});
    if(r.inv.hybrid!==false)L.push({k:'acbrk',n:'قاطع AC دخل الكهربا العامة (2P)',v:`${stdUp(I*1.25)}A`,q:1,why:''});
    L.push({k:'acspd',n:'حماية صواعق AC Type 2',v:'Uc 275V',q:1,why:''});
    L.push({k:'rcd',n:'قاطع تسرّب (RCD) للبيت',v:`30mA / ${stdUp(I*1.25,[25,40,63])}A`,q:1,why:'حماية الأشخاص.'})}
  L.push({k:'earth',n:'التأريض',v:'قضيب نحاس 1.5م + كابل 16مم² رئيسي و6مم² للهياكل',q:1,why:'المقاومة المطلوبة ≤ 10 أوم. كل هياكل الألواح والإنفرتر والـSPD عالأرضي.'});
  return L}

/* ---------- roof layout ---------- */
function roofLayout(d,r){
  const rf=d.roof||{},pan=r.pan;if(!pan)return null;
  const[lat]=cityOf(d.city),b=rad(r.tilt);
  const Lp=rf.orient==='l'?num(pan.wid)||1.13:num(pan.len)||2.28,Wp=rf.orient==='l'?num(pan.len)||2.28:num(pan.wid)||1.13;
  // sun at 21 Dec, 10:00 solar time → no row-to-row shade from 10:00 to 14:00
  const dl=rad(-23.45),w=rad(-30),ph=rad(lat);
  const alt=Math.asin(Math.sin(ph)*Math.sin(dl)+Math.cos(ph)*Math.cos(dl)*Math.cos(w));
  const azS=Math.asin(clamp(Math.cos(dl)*Math.sin(w)/Math.cos(alt),-1,1));
  const h=Lp*Math.sin(b),depth=Lp*Math.cos(b),gap=h*Math.cos(azS)/Math.tan(alt),pitch=depth+gap;
  const W=num(rf.w)||10,Dd=num(rf.d)||10,s=num(rf.set)||0.5,gx=num(rf.gapX)||0.02;
  const per=Math.max(0,Math.floor((W-2*s+gx)/(Wp+gx))),rows=Dd-2*s>=depth?Math.floor((Dd-2*s-depth)/pitch)+1:0;
  return {Lp,Wp,depth,gap,pitch,per,rows,fit:per*rows,alt:deg(alt),W,D:Dd,s,gx}}
function roofSVG(lay,need){
  if(!lay)return '';const k=Math.min(560/lay.W,420/lay.D),W=lay.W*k,H=lay.D*k,pad=30;let cells='',c=0;
  for(let i=0;i<lay.rows;i++){const y=lay.s+i*lay.pitch;for(let j=0;j<lay.per;j++){const x=lay.s+j*(lay.Wp+lay.gx);c++;const used=c<=need;
    cells+=`<rect x="${pad+x*k}" y="${pad+H-(y+lay.depth)*k}" width="${lay.Wp*k}" height="${lay.depth*k}" rx="1.5" class="${used?'pv':'pv off'}"/>`}
    if(i<lay.rows-1)cells+=`<rect x="${pad+lay.s*k}" y="${pad+H-(y+lay.depth+lay.gap)*k}" width="${(lay.W-2*lay.s)*k}" height="${lay.gap*k}" class="shd"/>`}
  return `<svg viewBox="0 0 ${W+pad*2} ${H+pad*2+20}" class="roof" role="img" aria-label="توزيع الألواح على السطح">
  <rect x="${pad}" y="${pad}" width="${W}" height="${H}" class="rf"/><rect x="${pad+lay.s*k}" y="${pad+lay.s*k}" width="${(lay.W-2*lay.s)*k}" height="${(lay.D-2*lay.s)*k}" class="set"/>${cells}
  <text x="${pad+W/2}" y="${pad-10}" text-anchor="middle" class="lb">↑ شمال · عرض السطح ${fx(lay.W,1)} م</text>
  <text x="${pad+W/2}" y="${pad+H+22}" text-anchor="middle" class="lb">↓ جنوب (اتجاه الألواح)</text></svg>`}

/* ---------- bill of materials ---------- */
function bom(d,r){
  const p=P(),M=p.misc||{},L=[];const add=(cat,name,q,unit,price,cost,note,ref)=>{if(q>0)L.push({cat,name,q:r1(q),unit,price:r2(price),cost:r2(cost??price*0.85),note:note||'',ref:ref||''})};
  if(r.pan)add('panel',r.pan.name,r.np,'لوح',num(r.pan.price),num(r.pan.cost),`${fu(r.pan.wp,'W')}`,r.pan.id);
  if(r.inv)add('inverter',r.inv.name,1,'قطعة',num(r.inv.price),num(r.inv.cost),'',r.inv.id);
  if(r.bat)add('battery',r.bat.name,r.bs*r.bp,'قطعة',num(r.bat.price),num(r.bat.cost),`${r.bs} توالي × ${r.bp} توازي`,r.bat.id);
  const cab=cables(r,d),pr=protections(r),mi=k=>num(M[k]);
  add('mount','قواعد وستراكتشر الألواح',r.np,'لوح',mi('mount'));
  const pv=cab.find(c=>c.k==='pv');if(pv)add('cable',`كابل سولار ${pv.a}مم² (أحمر + أسود)`,Math.ceil(2*pv.L*pv.count+r.np*1.2),'م',mi('pvcable')*(pv.a>=10?2:pv.a>=6?1.4:1));
  if(r.cfg)add('acc','كونيكتر MC4 (زوج)',r.cfg.p*r.cfg.m*2+2,'زوج',mi('mc4'));
  const bc=cab.find(c=>c.k==='batt');if(bc){add('cable',`كابل بطارية ${bc.a}مم² (أحمر + أسود)`,Math.ceil(2*bc.L+Math.max(0,r.bs*r.bp-1)*1.2),'م',mi('battcable')*bc.a/25);add('acc','كبّاسات/لَغ نحاس',4+(r.bs*r.bp)*2,'قطعة',mi('lug'))}
  const ac=cab.find(c=>c.k==='ac');if(ac)add('cable',`كابل AC ${ac.a}مم² (3 أشرطة)`,Math.ceil(ac.L+(cab.find(c=>c.k==='grid')?.L||0)),'م',ac.a*0.25+0.4);
  for(const x of pr){const k=x.k==='rcd'?'acbrk':x.k;add('prot',`${x.n} (${x.v})`,x.q,x.k==='earth'?'طقم':'قطعة',x.k==='rcd'?mi('acbrk')*3:mi(k))}
  if(r.inv?.hybrid===false)add('prot','مفتاح تحويل ATS',1,'قطعة',mi('ats'));
  add('acc','علبة حمايات',1,'قطعة',mi('box'));add('acc','بوري/قسطل وملحقات',1,'مقطوعة',mi('conduit'));add('acc','براغي وربطات',1,'مقطوعة',mi('acc'));
  const kw=r.pvReal/1000;add('labour','أجور التركيب',1,'مقطوعة',Math.max(num(p.labourMin),kw*num(p.labourKw)),0);
  if(num(p.transport))add('labour','نقل',1,'مقطوعة',num(p.transport),0);
  return L}
const bomTotals=(L,margin)=>{const sub=L.reduce((a,l)=>a+l.q*l.price,0),cost=L.reduce((a,l)=>a+l.q*l.cost,0);const m=num(margin);return {sub,cost,total:sub*(1+m/100),margin:m}};
const CATN={panel:'ألواح',inverter:'إنفرتر',battery:'بطاريات',mount:'قواعد',cable:'كابلات',prot:'حمايات',acc:'ملحقات',labour:'أجور',other:'أخرى'};

/* ---------- three tiers ---------- */
function tierDesign(d,tier){
  const pickBy=(cat,f)=>{const L=partsOf(cat);const t=L.filter(x=>x.tier===tier);return (t.length?t:L).sort(f)};
  const dd=JSON.parse(JSON.stringify(d));
  const btype=tier==='eco'?(partsOf('battery').some(b=>b.type!=='lifepo4')?partsOf('battery').filter(b=>b.type!=='lifepo4').sort((a,b)=>num(a.price)/battKWh(a)-num(b.price)/battKWh(b))[0].type:'lifepo4'):'lifepo4';
  dd.battType=btype;dd.battId='';dd.invId='';dd.strCfg='';
  const pans=pickBy('panel',(a,b)=>tier==='pro'?num(b.wp)-num(a.wp):num(a.price)/num(a.wp)-num(b.price)/num(b.wp));dd.panelId=pans[0]?.id||'';
  if(tier==='pro'){const bs=partsOf('battery').filter(b=>b.type==='lifepo4'&&b.tier==='pro'&&!b.hv&&num(b.ah)<=200);if(bs[0])dd.battId=bs[0].id;dd.aut=Math.max(num(d.aut),0)}
  let r=design(dd);
  if(tier!=='eco'){let ok=partsOf('inverter').filter(i=>invFits(i,r.needInv,r.ls.surge,r.pvW,part(dd.battId)));if(!ok.length&&dd.battId){dd.battId='';ok=partsOf('inverter').filter(i=>invFits(i,r.needInv,r.ls.surge,r.pvW,null))}const t=ok.filter(i=>i.tier===tier&&num(i.kw)<=r.needInv*2.2);const pick=(t.length?t:ok).sort((a,b)=>num(a.kw)-num(b.kw)||(tier==='pro'?num(b.price)-num(a.price):num(a.price)-num(b.price)))[0];if(pick){dd.invId=pick.id;r=design(dd)}
    if(tier==='pro'&&r.inv&&!(r.bat&&r.bs)){const c=partsOf('battery').filter(b=>b.type==='lifepo4'&&!!b.hv===!!r.inv.hv&&num(r.inv.vbat)%num(b.v)===0).sort((a,b)=>(b.tier==='pro')-(a.tier==='pro')||num(a.price)/battKWh(a)-num(b.price)/battKWh(b));if(c[0]){dd.battId=c[0].id;r=design(dd)}}}
  return {d:dd,r}}
const TIERN={eco:'اقتصادي',mid:'متوسط',pro:'ممتاز'};

/* ---------- savings / payback ---------- */
function savings(s,costUsd,r){
  const rate=P().rate?.syp||0,toUsd=(v,c)=>c==='syp'?(rate?num(v)/rate:0):num(v);let monthly=0;
  if(s.mode==='amps')monthly=num(s.amps)*toUsd(s.ampPrice,s.cur)*4.33;
  else if(s.mode==='gen')monthly=num(s.liters)*30*toUsd(s.fuel,s.cur)+toUsd(s.genMaint,s.cur);
  else monthly=toUsd(s.bill,s.cur);
  const save=monthly*clamp(num(s.cover||100),0,100)/100,months=save>0?costUsd/save:Infinity;
  const battRep=r?.bat&&r.bat.type!=='lifepo4'?r.bs*r.bp*num(r.bat.price):0;
  return {monthly,save,months,y5:save*60-costUsd-(battRep?battRep:0),y10:save*120-costUsd-(battRep?battRep*3:0),battRep}}

/* ---------- single-line diagram ---------- */
function slSVG(r,cab,pro){
  const f=k=>cab.find(c=>c.k===k),g=k=>pro.find(p=>p.k===k);const pv=f('pv'),bc=f('batt'),ac=f('ac'),gr=f('grid');
  const box=(x,y,w,h,t,s,cls='')=>`<g class="bx ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/><text x="${x+w/2}" y="${y+h/2-(s?6:-5)}" text-anchor="middle" class="t">${esc(t)}</text>${s?`<text x="${x+w/2}" y="${y+h/2+16}" text-anchor="middle" class="s">${esc(s)}</text>`:''}</g>`;
  const wire=(x1,y1,x2,y2,lab,cls='')=>`<path d="M${x1} ${y1} L${x2} ${y2}" class="w ${cls}"/>${lab?`<text x="${(x1+x2)/2}" y="${(y1+y2)/2-8}" text-anchor="middle" class="wl">${esc(lab)}</text>`:''}`;
  const gnd=(x,y)=>`<g class="gd"><path d="M${x} ${y} v12 M${x-9} ${y+12} h18 M${x-6} ${y+16} h12 M${x-3} ${y+20} h6" class="w e"/></g>`;
  const arr=r.cfg?`${r.cfg.m>1?r.cfg.m+' × ':''}${r.cfg.p} سترينغ × ${r.cfg.s} لوح`:`${r.np} لوح`;
  return `<svg viewBox="0 0 1000 460" class="sld" role="img" aria-label="المخطط الكهربائي الأحادي للمنظومة">
  ${box(20,30,230,90,`ألواح ${fu(r.pvReal/1000,2,'kWp')}`,arr,'pvb')}
  ${wire(250,75,330,75,pv?`${pv.a}مم² DC`:'')}
  ${box(330,30,190,90,'علبة حمايات DC',[g('dcbrk')?.v,g('sfuse')?'+ فيوزات':''].filter(Boolean).join(' '))}
  ${wire(520,75,600,75,'')}
  ${box(600,20,200,140,r.inv?`إنفرتر ${fu(num(r.inv.kw)/1000,1,'kW')}`:'إنفرتر',r.inv?`${r.vsys}V · ${esc(r.inv.name).slice(0,24)}`:'')}
  ${wire(700,160,700,250,bc?`${bc.a}مم²`:'')}
  ${box(330,190,190,70,'قاطع البطارية',g('battbrk')?.v||'')}
  ${wire(520,225,700,225,'')}
  ${wire(330,225,250,225,'')}
  ${box(20,180,230,90,r.bat?`بطاريات ${fu(r.bankWh/1000,1,'kWh')}`:'بطاريات',r.bat?`${r.bs} توالي × ${r.bp} توازي · ${fu(r.vn,1,'V')}`:'','bt')}
  ${wire(800,90,880,90,ac?`${ac.a}مم² AC`:'')}
  ${box(860,40,125,100,'لوحة البيت',`${g('acbrk')?.v||''} + RCD`)}
  ${gr?box(600,300,200,70,'الكهربا العامة / مولدة',`${gr.a}مم² · ${pro.filter(p=>p.k==='acbrk')[1]?.v||''}`)+`<path d="M800 335 H840 V130 H800" class="w"/>`:''}
  ${box(330,300,190,56,'حماية صواعق',`DC ${g('dcspd')?.v||''} · AC 275V`)}
  ${[[238,120],[508,120],[788,160],[508,356],[973,140]].map(([x,y])=>gnd(x,y)).join('')}
  <text x="500" y="440" text-anchor="middle" class="s">⏚ = موصول عالتأريض: هياكل الألواح، علبة الحمايات، الإنفرتر، حمايات الصواعق ولوحة البيت (المقاومة ≤ 10 أوم)</text>
  </svg>`}
