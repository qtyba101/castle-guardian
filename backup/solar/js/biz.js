/* Dashboard, clients, technicians schedule, stock, money, parts DB, maintenance & warranties, WhatsApp, settings */
'use strict';
/* ---------- seed parts (fixed ids so two devices never duplicate) ---------- */
const SEED=[
  {id:'s-pan-450',cat:'panel',name:'لوح 450W مونو PERC',wp:450,voc:49.6,vmp:41.5,isc:11.6,imp:10.85,tVoc:-0.27,tPmax:-0.35,len:2.094,wid:1.038,cost:42,price:50,warrantyY:12,tier:'eco'},
  {id:'s-pan-585',cat:'panel',name:'لوح 585W N-Type',wp:585,voc:51.6,vmp:43.3,isc:14.3,imp:13.5,tVoc:-0.25,tPmax:-0.30,len:2.278,wid:1.134,cost:58,price:68,warrantyY:15,tier:'mid'},
  {id:'s-pan-620',cat:'panel',name:'لوح 620W N-Type بايفيشال',wp:620,voc:55.6,vmp:46.2,isc:14.1,imp:13.42,tVoc:-0.25,tPmax:-0.29,len:2.382,wid:1.134,cost:72,price:84,warrantyY:15,tier:'pro'},
  {id:'s-inv-1.5',cat:'inverter',name:'إنفرتر هايبرد 1.5kW 12V',kw:1500,surge:3000,vbat:12,mpptMin:30,mpptMax:400,vdcMax:450,iMax:15,nMppt:1,pvMax:2000,hybrid:true,cost:130,price:155,warrantyY:1,tier:'eco'},
  {id:'s-inv-3.5',cat:'inverter',name:'إنفرتر هايبرد 3.5kW 24V',kw:3500,surge:7000,vbat:24,mpptMin:120,mpptMax:450,vdcMax:500,iMax:22,nMppt:1,pvMax:4000,hybrid:true,cost:240,price:285,warrantyY:2,tier:'eco'},
  {id:'s-inv-6.2',cat:'inverter',name:'إنفرتر هايبرد 6.2kW 48V',kw:6200,surge:12400,vbat:48,mpptMin:120,mpptMax:450,vdcMax:500,iMax:27,nMppt:1,pvMax:6500,hybrid:true,cost:370,price:430,warrantyY:2,tier:'mid'},
  {id:'s-inv-8',cat:'inverter',name:'إنفرتر هايبرد 8kW 48V (2 MPPT)',kw:8000,surge:16000,vbat:48,mpptMin:150,mpptMax:425,vdcMax:500,iMax:22,nMppt:2,pvMax:10000,hybrid:true,cost:820,price:950,warrantyY:5,tier:'pro'},
  {id:'s-inv-11',cat:'inverter',name:'إنفرتر هايبرد 11kW 48V (2 MPPT)',kw:11000,surge:22000,vbat:48,mpptMin:90,mpptMax:450,vdcMax:500,iMax:27,nMppt:2,pvMax:12000,hybrid:true,cost:1000,price:1150,warrantyY:5,tier:'pro'},
  {id:'s-bat-gel200',cat:'battery',name:'بطارية جل 12V 200Ah',type:'gel',v:12,vn:12,ah:200,maxA:60,cost:180,price:210,warrantyY:1,tier:'eco'},
  {id:'s-bat-tub200',cat:'battery',name:'بطارية أنبوبية 12V 200Ah',type:'tubular',v:12,vn:12,ah:200,maxA:50,cost:200,price:235,warrantyY:2,tier:'eco'},
  {id:'s-bat-li24',cat:'battery',name:'ليثيوم 24V 100Ah (2.56kWh)',type:'lifepo4',v:24,vn:25.6,ah:100,maxA:100,cost:360,price:420,warrantyY:5,tier:'mid'},
  {id:'s-bat-li48',cat:'battery',name:'ليثيوم 48V 100Ah (5.12kWh)',type:'lifepo4',v:48,vn:51.2,ah:100,maxA:100,cost:640,price:750,warrantyY:5,tier:'mid'},
  {id:'s-bat-li48-2',cat:'battery',name:'ليثيوم 48V 200Ah (10.24kWh)',type:'lifepo4',v:48,vn:51.2,ah:200,maxA:200,cost:1150,price:1350,warrantyY:6,tier:'pro'}];
const SEED2=[
  {id:'s-pan-aiko775',cat:'panel',name:'AIKO Stellar 2N+78 A775-GRH78Dw 775W (ABC)',wp:775,voc:58.82,vmp:48.87,isc:16.71,imp:15.86,tVoc:-0.22,tPmax:-0.26,len:2.465,wid:1.303,cost:92,price:108,warrantyY:15,tier:'pro'},
  {id:'s-pan-aiko770',cat:'panel',name:'AIKO Stellar 2N+78 A770-GRH78Dw 770W (ABC)',wp:770,voc:58.72,vmp:48.77,isc:16.64,imp:15.79,tVoc:-0.22,tPmax:-0.26,len:2.465,wid:1.303,cost:91,price:106,warrantyY:15,tier:'pro'},
  {id:'s-pan-longi760',cat:'panel',name:'LONGi Hi-MO 9 LR9-66HYD-760M 760W',wp:760,voc:49.2,vmp:42.79,isc:18.9,imp:17.76,tVoc:-0.20,tPmax:-0.26,len:2.384,wid:1.303,cost:88,price:103,warrantyY:15,tier:'pro',note:'Isc تقديري، تأكد من الداتاشيت'},
  {id:'s-pan-jinko735',cat:'panel',name:'Jinko Tiger Neo JKM735N-66HL5-BDV 735W',wp:735,voc:49.52,vmp:41.23,isc:18.88,imp:17.83,tVoc:-0.25,tPmax:-0.29,len:2.384,wid:1.303,cost:84,price:98,warrantyY:12,tier:'pro'},
  {id:'s-inv-deye16',cat:'inverter',name:'Deye SUN-16K-SG01LP1 16kW 48V (أحادي، 3 MPPT)',kw:16000,surge:24000,vbat:48,mpptMin:150,mpptMax:425,vdcMax:500,iMax:26,nMppt:3,pvMax:20800,hybrid:true,cost:1900,price:2200,warrantyY:5,tier:'pro'},
  {id:'s-inv-deye12-3p',cat:'inverter',name:'Deye SUN-12K-SG04LP3 12kW 48V (3 فاز)',kw:12000,surge:18000,vbat:48,mpptMin:200,mpptMax:650,vdcMax:800,iMax:26,nMppt:2,pvMax:15600,hybrid:true,cost:2000,price:2300,warrantyY:5,tier:'pro'},
  {id:'s-inv-deye50hv',cat:'inverter',name:'Deye SUN-50K-SG01HP3-BM4 50kW HV (3 فاز، 4 MPPT)',kw:50000,surge:55000,vbat:480,hv:true,mpptMin:150,mpptMax:850,vdcMax:1000,iMax:36,nMppt:4,pvMax:65000,hybrid:true,cost:5500,price:6300,warrantyY:5,tier:'pro'},
  {id:'s-bat-314',cat:'battery',name:'ليثيوم 51.2V 314Ah (16kWh) رف',type:'lifepo4',v:48,vn:51.2,ah:314,maxA:200,cost:1700,price:2000,warrantyY:6,tier:'pro'},
  {id:'s-bat-bosg',cat:'battery',name:'Deye BOS-G Pro موديول HV 51.2V 100Ah (5.12kWh)',type:'lifepo4',v:48,vn:51.2,ah:100,maxA:100,hv:true,cost:900,price:1050,warrantyY:10,tier:'pro'}];
function seedParts(){if(!D.meta.seeded){for(const s of SEED)if(!D.parts[s.id])put('parts',s.id,{...s,seed:true});put('meta','seeded',{id:'seeded',v:1})}
  if(!D.meta.seeded2){for(const s of SEED2)if(!D.parts[s.id])put('parts',s.id,{...s,seed:true});put('meta','seeded2',{id:'seeded2',v:1})}}

/* ---------- shared helpers ---------- */
const techName=id=>(P().techs||[]).find(t=>t.id===id)?.n||'—';
const TCOL=['#2f6fde','#c2410c','#0f766e','#7c3aed','#b45309','#be185d'];
const techCol=id=>TCOL[Math.max(0,(P().techs||[]).findIndex(t=>t.id===id))%TCOL.length];
function fillMsg(t,pr,extra={}){const c=D.clients[pr?.clientId]||extra.client||{};let r=null;try{r=pr?design(pr.design):null}catch(e){}
  const v={اسم:c.name||'',قدرة:r?`${fu(r.pvReal/1000,2,'kWp')}`.replace(/[\u2066\u2069]/g,''):'',بطارية:r?.bat?`بطاريات ${fu(r.bankWh/1000,1,'kWh')}`.replace(/[\u2066\u2069]/g,''):'',
    مهندس:P().eng,تاريخ:fmtD(pr?.installDate||today()),مبلغ:pr?.price?usd(pr.price).replace(/[\u2066\u2069]/g,''):'',باقي:'',صيانة:'',موعد:'',...extra};
  return String(t).replace(/\{([^}]+)\}/g,(m,k)=>v[k]??m)}
function shareText(text,phone){const tel=telOf(phone).replace('+','');
  modal('الرسالة',`<textarea id="shT" style="min-height:180px">${esc(text)}</textarea>${phone?'':'<p class="small mute">ما في رقم للزبون، فيك تنسخ الرسالة.</p>'}`,
    [['افتح واتساب',()=>{const u=`https://wa.me/${tel}?text=${encodeURIComponent($('#shT').value)}`;window.open(u,'_blank','noopener');return true},'acc'],['انسخ',()=>{navigator.clipboard?.writeText($('#shT').value).then(()=>toast('انسخت'));return true},'ghost'],['سكّر',true,'ghost']])}
const EXPCAT=['مواد وقطع','رواتب وأجور','نقل ومواصلات','إيجار','أدوات ومعدات','اتصالات','أخرى'];
async function moneyForm(type,pre={}){const prj=Object.values(D.projects).sort((a,b)=>b.no-a.no);
  const ok=await modal(type==='in'?'دفعة / مدخول':'مصروف',`<div class="grid" style="gap:10px"><div class="fgrid">${fld('المبلغ $',ninp('mA',pre.amount||''))}${fld('التاريخ',`<input type="date" id="mD" value="${pre.date||today()}">`)}</div>
    ${type==='out'?fld('النوع',`<select id="mC">${opts(EXPCAT,pre.cat)}</select>`):''}
    ${fld('المشروع',`<select id="mP"><option value="">— عام —</option>${opts(prj.map(p=>[p.id,`#${p.no} ${p.title}`]),pre.projectId)}</select>`)}${fld('ملاحظة',`<input id="mN" value="${esc(pre.note||'')}">`)}
    ${P().rate?.syp?`<p class="small mute" id="mS"></p>`:''}</div>`,[['حفظ',()=>{const a=num($('#mA').value);if(!a){toast('اكتب المبلغ');return false}return true},'acc'],['إلغاء',false,'ghost']]);
  if(!ok)return null;const id=pre.id||uid();const m={id,type,amount:num($('#mA').value),date:$('#mD').value||today(),cat:type==='out'?$('#mC').value:'دفعة',projectId:$('#mP').value,note:$('#mN').value.trim()};put('money',id,m);return m}
async function jobForm(pre={}){const prj=Object.values(D.projects).filter(p=>p.status!=='lost').sort((a,b)=>b.no-a.no),techs=P().techs||[];
  const ok=await modal(pre.id?'تعديل موعد':'موعد جديد',`<div class="grid" style="gap:10px"><div class="fgrid">${fld('التاريخ',`<input type="date" id="jD" value="${pre.date||today()}">`)}${fld('الساعة',`<input type="time" id="jT" value="${pre.time||'09:00'}">`)}</div>
    <div class="fgrid">${fld('الفني',`<select id="jTe">${opts(techs.map(t=>[t.id,t.n]),pre.techId)}</select>`)}${fld('النوع',`<select id="jK">${opts(['كشف','تركيب','صيانة','تنظيف ألواح','إصلاح عطل','تسليم'],pre.kind)}</select>`)}</div>
    ${fld('المشروع',`<select id="jP"><option value="">—</option>${opts(prj.map(p=>[p.id,`#${p.no} ${p.title} — ${cname(p.clientId)}`]),pre.projectId)}</select>`)}${fld('ملاحظة',`<input id="jN" value="${esc(pre.note||'')}">`)}</div>`,
    [['حفظ',true,'acc'],...(pre.id?[['حذف','del','ghost']]:[]),['إلغاء',false,'ghost']]);
  if(ok==='del'){put('jobs',pre.id,null);return true}if(!ok)return null;
  const id=pre.id||uid();put('jobs',id,{id,date:$('#jD').value||today(),time:$('#jT').value,techId:$('#jTe').value,kind:$('#jK').value,projectId:$('#jP').value,note:$('#jN').value.trim(),done:!!pre.done});return true}
function maintDue(){const plan=P().maintPlan||[],out=[];
  for(const pr of Object.values(D.projects)){if(pr.status!=='done'||!pr.installDate)continue;
    for(const m of plan){const last=pr.maint?.[m.k]||pr.installDate,due=addDays(last,num(m.days)||90);out.push({pr,k:m.k,n:m.n,last,due,days:daysTo(due)})}}
  return out.sort((a,b)=>a.days-b.days)}
function warranties(){const out=[];for(const pr of Object.values(D.projects))for(const s of pr.serials||[]){if(!s.wy)continue;const end=addDays(pr.installDate||pr.created,Math.round(num(s.wy)*365));out.push({pr,s,end,days:daysTo(end)})}return out.sort((a,b)=>a.days-b.days)}
const monthKey=s=>String(s).slice(0,7);

/* ---------- dashboard ---------- */
R.dash=()=>{const el=$('#v-dash'),p=P(),act=Object.values(D.projects).filter(x=>!['done','lost'].includes(x.status)),mk=monthKey(today());
  const mon=Object.values(D.money).filter(m=>monthKey(m.date)===mk),inc=mon.filter(m=>m.type==='in').reduce((a,m)=>a+num(m.amount),0),exp=mon.filter(m=>m.type==='out').reduce((a,m)=>a+num(m.amount),0);
  const debts=Object.values(D.projects).filter(x=>num(x.price)>projPaid(x)&&x.status!=='lost').map(x=>({x,rest:num(x.price)-projPaid(x)})),debt=debts.reduce((a,d)=>a+d.rest,0);
  const jobs=Object.values(D.jobs).filter(j=>!j.done&&j.date>=today()&&j.date<=addDays(today(),2)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const md=maintDue().filter(m=>m.days<=14),wr=warranties().filter(w=>w.days>=0&&w.days<=60),low=Object.values(D.stock).filter(s=>s.min&&num(s.qty)<=num(s.min));
  const first=!Object.keys(D.projects).length;
  el.innerHTML=`<div class="head"><div><h1>أهلاً ${esc(p.eng)}</h1><p>${fmtD(today())} · ${DAYS[new Date().getDay()]}</p></div><div class="row"><button class="acc" id="dNew">+ دراسة جديدة</button><button class="ghost" onclick="go('ai')">🤖 اسأل المساعد</button></div></div>
  ${first?`<div class="empty"><h3>بلّش من هون</h3><p>١. ضيف أسعار قطعك بـ«قاعدة القطع» (في أمثلة جاهزة، عدّل أسعارها). ٢. اعمل «دراسة جديدة» واحسب أحمال الزبون. ٣. التطبيق بيصمّم المنظومة وبيطلّع عرض السعر PDF.</p><div class="row"><button class="acc" onclick="go('parts')">قاعدة القطع</button><button class="ghost" style="color:#fff" onclick="go('prefs')">معلوماتك واللوغو</button></div></div>`:''}
  <div class="tiles">${[['مشاريع شغّالة',act.length,'#projects'],['مواعيد اليوم',Object.values(D.jobs).filter(j=>j.date===today()&&!j.done).length,'#schedule'],['صيانات قريبة',md.length,'#maint'],['ديون عالزبائن',usd(debt),'#money'],['مدخول هالشهر',usd(inc),'#money'],['مصاريف هالشهر',usd(exp),'#money']].map(([a,b,h])=>`<a class="tile" href="${h}"><span>${a}</span><b>${b}</b></a>`).join('')}</div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>المواعيد القريبة</h3>${jobs.length?`<ul class="list">${jobs.map(j=>`<li><span class="tdot" style="background:${techCol(j.techId)}"></span><b>${j.date===today()?'اليوم':j.date===addDays(today(),1)?'بكرا':fmtD(j.date)} ${esc(j.time||'')}</b> ${esc(j.kind)} · ${esc(techName(j.techId))} ${j.projectId?`· <a href="#project/${j.projectId}">${esc(cname(D.projects[j.projectId]?.clientId))}</a>`:''}</li>`).join('')}</ul>`:'<p class="mute">ما في مواعيد لليومين الجايين.</p>'}</div>
    <div class="card"><h3>صيانات مستحقة</h3>${md.length?`<ul class="list">${md.slice(0,8).map(m=>`<li><b>${esc(cname(m.pr.clientId))}</b> ${esc(m.n)} <span class="chip ${m.days<0?'neg':''}">${m.days<0?`متأخرة ${-m.days} يوم`:m.days===0?'اليوم':`بعد ${m.days} يوم`}</span></li>`).join('')}</ul>`:'<p class="mute">ما في شي مستحق قريباً.</p>'}</div>
    <div class="card"><h3>ديون عالزبائن</h3>${debts.length?`<ul class="list">${debts.sort((a,b)=>b.rest-a.rest).slice(0,8).map(d=>`<li><a href="#project/${d.x.id}/track">${esc(cname(d.x.clientId))} · #${d.x.no}</a> <b class="neg" style="margin-inline-start:auto">${usd(d.rest)}</b></li>`).join('')}</ul>`:'<p class="mute">ما في ديون.</p>'}</div>
    <div class="card"><h3>سعر الدولار</h3>${p.rate?.syp?`<p class="big">${sypN(p.rate.syp)} <small>ل.س</small></p><p class="small mute">${fmtD(p.rate.date)} ${esc(p.rate.src||'')}</p>`:'<p class="mute">لسّا ما في سعر.</p>'}
      <div class="row"><button class="sm ghost" id="dRate">حدّث من النت</button><a class="small" href="#prefs">اكتبه بإيدك</a></div>
      <div class="conv row"><label>دولار<input id="cU" inputmode="decimal"></label><span>=</span><label>ليرة<input id="cS" inputmode="decimal"></label></div></div>
    ${wr.length?`<div class="card"><h3>كفالات بتخلص قريباً</h3><ul class="list">${wr.map(w=>`<li>${esc(cname(w.pr.clientId))} · ${esc(w.s.name)} <span class="chip">${fmtD(w.end)}</span></li>`).join('')}</ul></div>`:''}
    ${low.length?`<div class="card"><h3>مخزون قليل</h3><ul class="list">${low.map(s=>`<li>${esc(s.name)} <b class="warn" style="margin-inline-start:auto">${s.qty}</b></li>`).join('')}</ul></div>`:''}</div>`;
  $('#dNew').onclick=async()=>{const cid=await pickClient();if(cid===false)return;go('project/'+newProject(cid))};
  $('#dRate').onclick=()=>fetchRate();const r=p.rate?.syp;
  $('#cU').oninput=e=>{if(r)$('#cS').value=num(e.target.value)?sypN(num(e.target.value)*r):''};$('#cS').oninput=e=>{if(r)$('#cU').value=num(e.target.value)?r2(num(e.target.value)/r):''}};

/* ---------- clients ---------- */
R.clients=()=>{const el=$('#v-clients'),q=(R.clients.q||'').trim();const L=Object.values(D.clients).filter(c=>!q||`${c.name} ${c.phone} ${c.city} ${c.address}`.includes(q)).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  el.innerHTML=`<div class="head"><div><h1>الزبائن</h1><p>كل زبون مع منظوماته وتاريخ التركيب والكفالات.</p></div><button class="acc" id="cAdd">+ زبون</button></div>
  <input id="cq" placeholder="دوّر بالاسم أو الرقم أو المنطقة" value="${esc(q)}" style="max-width:360px;margin-bottom:12px">
  ${L.length?`<div class="ccards">${L.map(c=>{const ps=Object.values(D.projects).filter(p=>p.clientId===c.id);return `<div class="card cc"><div class="row sb"><h3>${esc(c.name)}</h3><button class="sm ghost" data-ed="${c.id}">تعديل</button></div>
    <p class="small mute">${esc([c.city,c.address].filter(Boolean).join('، '))}</p><div class="row">${c.phone?`<a class="chip" href="tel:${esc(telOf(c.phone))}" dir="ltr">📞 ${esc(c.phone)}</a><button class="sm ghost" data-wa="${c.id}">واتساب</button>`:''}</div>
    ${ps.length?`<ul class="list small">${ps.map(p=>`<li><a href="#project/${p.id}">#${p.no} ${esc(p.title)}</a> ${stBadge(p.status)}${p.installDate?`<span class="mute">ركّبت ${fmtD(p.installDate)}</span>`:''}</li>`).join('')}</ul>`:''}
    <button class="sm ghost" data-np="${c.id}">+ دراسة لهالزبون</button></div>`}).join('')}</div>`:`<div class="empty"><h3>ما في زبائن${q?' بهالبحث':''}</h3></div>`}`;
  $('#cAdd').onclick=()=>clientForm();$$('[data-ed]').forEach(b=>b.onclick=()=>clientForm(D.clients[b.dataset.ed]));
  $$('[data-np]').forEach(b=>b.onclick=()=>go('project/'+newProject(b.dataset.np)));
  $$('[data-wa]').forEach(b=>b.onclick=()=>{const c=D.clients[b.dataset.wa];shareText(`مرحباً ${c.name}،\n`,c.phone)});
  $('#cq').oninput=e=>{R.clients.q=e.target.value;clearTimeout(R.clients.t);R.clients.t=setTimeout(()=>{R.clients();const i=$('#cq');i.focus();i.setSelectionRange(i.value.length,i.value.length)},350)}};
async function clientForm(c={}){const ok=await modal(c.id?'تعديل زبون':'زبون جديد',`<div class="grid" style="gap:10px"><div class="fgrid">${fld('الاسم',`<input id="kN" value="${esc(c.name||'')}">`)}${fld('الموبايل',`<input id="kT" inputmode="tel" value="${esc(c.phone||'')}">`)}
  ${fld('المحافظة',`<select id="kC">${opts(Object.keys(CITIES),c.city||P().city)}</select>`)}${fld('العنوان',`<input id="kA" value="${esc(c.address||'')}">`)}</div>${fld('ملاحظات',`<textarea id="kO">${esc(c.notes||'')}</textarea>`)}</div>`,
  [['حفظ',()=>$('#kN').value.trim()?true:(toast('اكتب الاسم'),false),'acc'],...(c.id?[['حذف','del','ghost']]:[]),['إلغاء',false,'ghost']]);
  if(ok==='del'){if(await confirmBox('حذف زبون',`تحذف ${c.name}؟ مشاريعه بتضل.`))put('clients',c.id,null);render();return}
  if(!ok)return;const id=c.id||uid();put('clients',id,{...c,id,name:$('#kN').value.trim(),phone:$('#kT').value.trim(),city:$('#kC').value,address:$('#kA').value.trim(),notes:$('#kO').value,created:c.created||today()});render()}

/* ---------- technicians schedule ---------- */
R.schedule=()=>{const el=$('#v-schedule');let w0=R.schedule.w0;if(!w0){const d=new Date();d.setDate(d.getDate()-((d.getDay()+1)%7));w0=R.schedule.w0=ymd(d)}
  const days=Array.from({length:7},(_,i)=>addDays(w0,i)),tf=R.schedule.tf||'';const J=Object.values(D.jobs).filter(j=>!tf||j.techId===tf);const techs=P().techs||[];
  el.innerHTML=`<div class="head"><div><h1>جدول الفنيين</h1><p>مين رايح لعند مين، وأي يوم.</p></div><button class="acc" id="jAdd">+ موعد</button></div>
  <div class="row sb" style="margin-bottom:10px"><div class="row"><button class="sm ghost" id="wP">→ الأسبوع اللي قبل</button><b>${fmtD(days[0])} – ${fmtD(days[6])}</b><button class="sm ghost" id="wN">الأسبوع الجاي ←</button><button class="sm ghost" id="wT">هالأسبوع</button></div>
  <div class="row">${techs.map(t=>`<span class="chip"><span class="tdot" style="background:${techCol(t.id)}"></span>${esc(t.n)}</span>`).join('')}<select id="tf" class="wb"><option value="">كل الفنيين</option>${opts(techs.map(t=>[t.id,t.n]),tf)}</select><a class="small" href="#prefs">الفنيين</a></div></div>
  <div class="week">${days.map(d=>{const js=J.filter(j=>j.date===d).sort((a,b)=>(a.time||'').localeCompare(b.time||''));return `<div class="day ${d===today()?'today':''}"><div class="dh">${DAYS[pd(d).getDay()]}<br><small>${pd(d).getDate()} ${MONS[pd(d).getMonth()]}</small></div>
    ${js.map(j=>{const pr=D.projects[j.projectId];return `<button class="job ${j.done?'done':''}" data-j="${j.id}" style="border-inline-start-color:${techCol(j.techId)}"><b>${esc(j.time||'')} ${esc(j.kind)}</b><span>${esc(techName(j.techId))}</span>${pr?`<span>${esc(cname(pr.clientId))}</span>`:''}${j.note?`<small>${esc(j.note)}</small>`:''}</button>`}).join('')}
    <button class="sm ghost addj" data-d="${d}" aria-label="موعد بهاليوم">+</button></div>`}).join('')}</div>`;
  $('#jAdd').onclick=async()=>{if(await jobForm())R.schedule()};$$('[data-d]').forEach(b=>b.onclick=async()=>{if(await jobForm({date:b.dataset.d}))R.schedule()});
  $$('[data-j]').forEach(b=>b.onclick=async()=>{const j=D.jobs[b.dataset.j];const a=await modal(`${j.kind} — ${fmtD(j.date)}`,`<p>${esc(techName(j.techId))}${j.projectId?` · <a href="#project/${j.projectId}">المشروع</a>`:''}</p><p>${esc(j.note||'')}</p>`,[[j.done?'رجّعها مو منتهية':'✓ خلصت',j.done?'undo':'done','acc'],['تعديل','edit','ghost'],['واتساب للزبون','wa','ghost'],['سكّر',false,'ghost']]);
    if(a==='done'||a==='undo'){j.done=a==='done';put('jobs',j.id,j);if(a==='done'&&/صيانة|تنظيف/.test(j.kind)&&j.projectId){const pr=D.projects[j.projectId];pr.maint=pr.maint||{};for(const m of P().maintPlan)if(j.kind==='تنظيف ألواح'?m.k==='clean':true)pr.maint[m.k]=j.date;saveProj(pr)}R.schedule()}
    if(a==='edit'){if(await jobForm(j))R.schedule()}
    if(a==='wa'){const pr=D.projects[j.projectId];shareText(fillMsg(P().msgs.find(m=>m.id==='visit')?.t||'',pr,{موعد:`${DAYS[pd(j.date).getDay()]} ${fmtD(j.date)} الساعة ${j.time||''}`}),D.clients[pr?.clientId]?.phone)}});
  $('#wP').onclick=()=>{R.schedule.w0=addDays(w0,-7);R.schedule()};$('#wN').onclick=()=>{R.schedule.w0=addDays(w0,7);R.schedule()};$('#wT').onclick=()=>{R.schedule.w0=null;R.schedule()};
  $('#tf').onchange=e=>{R.schedule.tf=e.target.value;R.schedule()}};

/* ---------- stock ---------- */
R.stock=()=>{const el=$('#v-stock'),L=Object.values(D.stock).sort((a,b)=>(a.cat||'').localeCompare(b.cat||'')||a.name.localeCompare(b.name,'ar'));
  const val=L.reduce((a,s)=>a+num(s.qty)*num(s.cost),0);
  el.innerHTML=`<div class="head"><div><h1>المخزون والسيريالات</h1><p>الكميات وأماكنها والأرقام التسلسلية للكفالة. لما تركّب قطعة بمشروع (تبويب التسليم) بتنقص لحالها.</p></div><button class="acc" id="sAdd">+ صنف</button></div>
  <div class="tiles"><div class="tile"><span>عدد الأصناف</span><b>${L.length}</b></div><div class="tile"><span>قيمة المخزون (تكلفة)</span><b>${usd(val)}</b></div><div class="tile ${L.some(s=>s.min&&num(s.qty)<=num(s.min))?'neg':''}"><span>أصناف قليلة</span><b>${L.filter(s=>s.min&&num(s.qty)<=num(s.min)).length}</b></div></div>
  ${L.length?`<div class="tbl" style="margin-top:14px"><table><thead><tr><th>الصنف</th><th>النوع</th><th>الكمية</th><th>الحد الأدنى</th><th>التكلفة</th><th>المكان</th><th>سيريالات</th><th></th></tr></thead><tbody>
  ${L.map(s=>`<tr><td><b>${esc(s.name)}</b></td><td>${CATN[s.cat]||'—'}</td><td class="${s.min&&num(s.qty)<=num(s.min)?'neg':''}"><div class="row nw"><button class="sm ghost" data-m="${s.id}" aria-label="ناقص">−</button><b>${s.qty}</b><button class="sm ghost" data-p="${s.id}" aria-label="زايد">+</button></div></td>
    <td>${s.min||'—'}</td><td>${usd(s.cost)}</td><td>${esc(s.loc||'')}</td><td>${(s.serials||[]).length}</td><td><button class="sm ghost" data-e="${s.id}">تعديل</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty" style="margin-top:14px"><h3>المخزون فاضي</h3><p>ضيف ألواحك وإنفرتراتك وبطارياتك مع سيريالاتها.</p></div>'}`;
  $('#sAdd').onclick=()=>stockForm();$$('[data-e]').forEach(b=>b.onclick=()=>stockForm(D.stock[b.dataset.e]));
  $$('[data-m],[data-p]').forEach(b=>b.onclick=()=>{const s=D.stock[b.dataset.m||b.dataset.p];s.qty=Math.max(0,num(s.qty)+(b.dataset.m?-1:1));put('stock',s.id,s);R.stock()})};
async function stockForm(s={}){const ps=Object.values(D.parts);
  const ok=await modal(s.id?'تعديل صنف':'صنف جديد',`<div class="grid" style="gap:10px">${fld('من قاعدة القطع',`<select id="kP"><option value="">— صنف تاني —</option>${opts(ps.map(p=>[p.id,p.name]),s.partId)}</select>`)}
    <div class="fgrid">${fld('الاسم',`<input id="kN" value="${esc(s.name||'')}">`)}${fld('النوع',`<select id="kC">${opts(Object.entries(CATN),s.cat||'other')}</select>`)}${fld('الكمية',ninp('kQ',s.qty??0))}${fld('الحد الأدنى للتنبيه',ninp('kM',s.min??''))}${fld('تكلفة الوحدة $',ninp('kCo',s.cost??''))}${fld('المكان',`<input id="kL" value="${esc(s.loc||'')}" placeholder="المستودع، المحل…">`)}</div>
    ${fld('السيريالات (واحد بكل سطر)',`<textarea id="kS" dir="ltr">${esc((s.serials||[]).join('\n'))}</textarea>`,'الكمية بتصير عالأقل قد عدد السيريالات.')}</div>`,
    [['حفظ',()=>$('#kN').value.trim()?true:(toast('اكتب الاسم'),false),'acc'],...(s.id?[['حذف','del','ghost']]:[]),['إلغاء',false,'ghost']]);
  if(ok==='del'){put('stock',s.id,null);R.stock();return}if(!ok)return;
  const sn=[...new Set($('#kS').value.split(/\n/).map(x=>x.trim()).filter(Boolean))],id=s.id||uid();
  put('stock',id,{...s,id,partId:$('#kP').value,name:$('#kN').value.trim(),cat:$('#kC').value,qty:Math.max(num($('#kQ').value),sn.length),min:num($('#kM').value),cost:num($('#kCo').value),loc:$('#kL').value.trim(),serials:sn});R.stock()}
document.addEventListener('change',e=>{if(e.target.id==='kP'&&$('#kN')){const p=D.parts[e.target.value];if(p){$('#kN').value=p.name;$('#kC').value=p.cat==='other'?'other':p.cat;if($('#kCo'))$('#kCo').value=p.cost||''}}});

/* ---------- money ---------- */
R.money=()=>{const el=$('#v-money'),mk=R.money.m||=monthKey(today());const all=Object.values(D.money);
  const M=all.filter(m=>monthKey(m.date)===mk).sort((a,b)=>b.date.localeCompare(a.date));const inc=M.filter(m=>m.type==='in').reduce((a,m)=>a+num(m.amount),0),exp=M.filter(m=>m.type==='out').reduce((a,m)=>a+num(m.amount),0);
  const months=Array.from({length:12},(_,i)=>{const d=pd(mk+'-01');d.setMonth(d.getMonth()-i);return ymd(d).slice(0,7)});
  const debts=Object.values(D.projects).filter(x=>num(x.price)>projPaid(x)&&x.status!=='lost');
  const prj=Object.values(D.projects).filter(x=>num(x.price)).map(x=>{const r=design(x.design),cost=bomTotals(x.bom||bom(x.design,r),0).cost;return {x,cost,spent:projSpent(x),paid:projPaid(x),profit:num(x.price)-cost-projSpent(x)}});
  el.innerHTML=`<div class="head"><div><h1>المصاريف والأرباح</h1><p>كل المبالغ بالدولار. الدفعات المسجّلة بالمشاريع بتظهر هون كمان.</p></div><div class="row"><button class="acc" id="mIn">+ مدخول</button><button class="ghost" id="mOut">+ مصروف</button></div></div>
  <div class="row" style="margin-bottom:12px"><select id="mM" class="wb">${opts(months.map(m=>[m,`${MON[+m.slice(5)-1]} ${m.slice(0,4)}`]),mk)}</select></div>
  <div class="tiles"><div class="tile"><span>المدخول</span><b class="pos">${usd(inc)}</b></div><div class="tile"><span>المصاريف</span><b class="neg">${usd(exp)}</b></div><div class="tile"><span>الصافي</span><b>${both(inc-exp)}</b></div><div class="tile"><span>ديون عالزبائن</span><b class="warn">${usd(debts.reduce((a,x)=>a+num(x.price)-projPaid(x),0))}</b></div></div>
  <div class="grid g2" style="margin-top:14px"><div class="card"><h3>حركات الشهر</h3>${M.length?`<ul class="list">${M.map(m=>`<li><span class="chip ${m.type==='in'?'pos':'neg'}">${m.type==='in'?'+':'−'} ${usd(m.amount)}</span> ${fmtD(m.date)} · ${esc(m.cat||'')} ${m.projectId&&D.projects[m.projectId]?`· <a href="#project/${m.projectId}/track">#${D.projects[m.projectId].no}</a>`:''} <span class="mute small">${esc(m.note||'')}</span><button class="sm ghost" data-me="${m.id}" style="margin-inline-start:auto">✎</button></li>`).join('')}</ul>`:'<p class="mute">ما في حركات بهالشهر.</p>'}</div>
  <div class="card"><h3>آخر ١٢ شهر</h3><div class="tbl"><table class="rep"><thead><tr><th>الشهر</th><th>مدخول</th><th>مصاريف</th><th>صافي</th></tr></thead><tbody>${months.map(m=>{const x=all.filter(z=>monthKey(z.date)===m),i=x.filter(z=>z.type==='in').reduce((a,z)=>a+num(z.amount),0),o=x.filter(z=>z.type==='out').reduce((a,z)=>a+num(z.amount),0);return `<tr><td>${MON[+m.slice(5)-1]} ${m.slice(0,4)}</td><td>${usd(i)}</td><td>${usd(o)}</td><td class="${i-o<0?'neg':''}"><b>${usd(i-o)}</b></td></tr>`}).join('')}</tbody></table></div></div>
  <div class="card" style="grid-column:1/-1"><h3>ربح كل مشروع</h3>${prj.length?`<div class="tbl"><table><thead><tr><th>المشروع</th><th>السعر</th><th>تكلفة المواد</th><th>مصاريف إضافية</th><th>الربح</th><th>المدفوع</th><th>الباقي</th></tr></thead><tbody>${prj.map(p=>`<tr><td><a href="#project/${p.x.id}/track">#${p.x.no} ${esc(cname(p.x.clientId))}</a></td><td>${usd(p.x.price)}</td><td>${usd(p.cost)}</td><td>${usd(p.spent)}</td><td class="${p.profit<0?'neg':'pos'}"><b>${usd(p.profit)}</b></td><td>${usd(p.paid)}</td><td class="${num(p.x.price)>p.paid?'warn':''}">${usd(Math.max(0,num(p.x.price)-p.paid))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">المشاريع اللي إلها سعر اتفاق بتبيّن هون.</p>'}</div></div>`;
  $('#mM').onchange=e=>{R.money.m=e.target.value;R.money()};$('#mIn').onclick=async()=>{if(await moneyForm('in'))R.money()};$('#mOut').onclick=async()=>{if(await moneyForm('out'))R.money()};
  $$('[data-me]').forEach(b=>b.onclick=async()=>{const m=D.money[b.dataset.me];const a=await modal('الحركة',`<p>${usd(m.amount)} · ${fmtD(m.date)} · ${esc(m.note||'')}</p>`,[['تعديل','e','acc'],['حذف','d','ghost'],['سكّر',false,'ghost']]);if(a==='e'&&await moneyForm(m.type,m))R.money();if(a==='d'){put('money',m.id,null);R.money()}})};

/* ---------- parts DB ---------- */
const PF={panel:[['wp','القدرة W'],['voc','Voc V'],['vmp','Vmp V'],['isc','Isc A'],['imp','Imp A'],['tVoc','معامل Voc %/°C'],['tPmax','معامل Pmax %/°C'],['len','الطول م'],['wid','العرض م']],
  inverter:[['kw','القدرة W'],['surge','تحمّل لحظي W'],['vbat','فولت البطارية'],['mpptMin','MPPT أدنى V'],['mpptMax','MPPT أعلى V'],['vdcMax','أقصى DC V'],['iMax','أقصى تيار لكل MPPT A'],['nMppt','عدد MPPT'],['pvMax','أقصى ألواح W']],
  battery:[['v','الفولت الاسمي (12/24/48)'],['vn','الفولت الفعلي'],['ah','السعة Ah'],['maxA','أقصى تيار تفريغ A']],other:[]};
const PCAT={panel:'ألواح',inverter:'إنفرترات',battery:'بطاريات',other:'أخرى'};
R.parts=()=>{const el=$('#v-parts'),c=R.parts.c||='panel',L=partsOf(c).sort((a,b)=>num(a.price)-num(b.price));
  el.innerHTML=`<div class="head"><div><h1>قاعدة القطع</h1><p>مواصفات وأسعار القطع اللي بتشتغل فيها. التصميم وعرض السعر بيختاروا منها. القطع الموجودة <b>أمثلة</b>، عدّل أسعارها وموديلاتها.</p></div><div class="row"><button class="acc" id="paAdd">+ قطعة</button><button class="ghost" id="paAi" hidden>📷 اقرأ من صورة الداتاشيت</button></div></div>
  <div class="tabs">${Object.entries(PCAT).map(([k,n])=>`<button class="tab ${k===c?'on':''}" data-c="${k}">${n} <small>${partsOf(k).length}</small></button>`).join('')}</div>
  ${L.length?`<div class="tbl" style="margin-top:12px"><table><thead><tr><th>القطعة</th><th>المستوى</th>${PF[c].slice(0,5).map(f=>`<th>${f[1]}</th>`).join('')}${c==='battery'?'<th>النوع</th><th>kWh</th>':''}<th>التكلفة</th><th>المبيع</th><th>الكفالة</th><th></th></tr></thead><tbody>
  ${L.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${TIERN[p.tier]||'—'}</td>${PF[c].slice(0,5).map(f=>`<td>${esc(p[f[0]]??'')}</td>`).join('')}${c==='battery'?`<td>${BATT[p.type]?.n||''}</td><td>${fx(battKWh(p),2)}</td>`:''}<td>${usd(p.cost)}</td><td><b>${usd(p.price)}</b></td><td>${p.warrantyY?p.warrantyY+' سنة':''}</td><td><button class="sm ghost" data-e="${p.id}">تعديل</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute" style="margin-top:12px">ما في قطع بهالنوع.</p>'}`;
  $$('[data-c]').forEach(b=>b.onclick=()=>{R.parts.c=b.dataset.c;R.parts()});$('#paAdd').onclick=()=>partForm({cat:c});$$('[data-e]').forEach(b=>b.onclick=()=>partForm(D.parts[b.dataset.e]));
  $('#paAi').onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;toast('Claude عم يقرأ الداتاشيت…');
    try{const img=await fileToB64(new File([await shrinkImg(f,2000)],'d.jpg',{type:'image/jpeg'}));
      const r=await ask(`هذه صورة ورقة مواصفات (datasheet) لقطعة طاقة شمسية. استخرج القيم بدقة كما هي مكتوبة، ولا تخترع قيمة غير موجودة (اتركها null).
حدد cat: "panel" أو "inverter" أو "battery".
للوح: wp, voc, vmp, isc, imp, tVoc (معامل حرارة Voc بالـ%/°C سالب), tPmax, len (م), wid (م). إذا في عدة قدرات بالجدول اختر الأعلى واذكر القدرات بـnote.
للإنفرتر: kw (واط), surge (واط), vbat, mpptMin, mpptMax, vdcMax, iMax (لكل MPPT), nMppt, pvMax (واط).
للبطارية: type ("lifepo4"|"gel"|"agm"|"tubular"), v (12/24/48), vn (الفولت الاسمي الفعلي), ah, maxA.
أرجع JSON فقط: {"cat":"","name":"اسم الموديل والماركة", ...القيم, "warrantyY":سنين أو null, "note":""}`,{json:true,images:[img]});
      if(!r?.cat||!PF[r.cat])throw new Error('ما قدرت أعرف نوع القطعة');const p={cat:r.cat,name:String(r.name||'').slice(0,80)};
      for(const[k]of PF[r.cat])if(r[k]!=null&&r[k]!=='')p[k]=num(r[k]);if(r.type&&BATT[r.type])p.type=r.type;if(r.warrantyY)p.warrantyY=num(r.warrantyY);
      partForm(p,r.note?`Claude: ${r.note}`:'راجع القيم قبل الحفظ، Claude ممكن يغلط.')}catch(e){toast(e.message)}};i.click()}};
async function partForm(p={},hint=''){const c=p.cat||'panel';
  const ok=await modal(p.id?'تعديل قطعة':'قطعة جديدة',`${hint?`<p class="small warn">${esc(hint)}</p>`:''}<div class="grid" style="gap:10px"><div class="fgrid">${fld('النوع',`<select id="qC" ${p.id?'disabled':''}>${opts(Object.entries(PCAT),c)}</select>`)}${fld('الاسم/الموديل',`<input id="qN" value="${esc(p.name||'')}">`)}
    ${fld('المستوى',`<select id="qT">${opts([['eco','اقتصادي'],['mid','متوسط'],['pro','ممتاز']],p.tier||'mid')}</select>`)}${c==='battery'?fld('الكيمياء',`<select id="qBt">${opts(Object.entries(BATT).map(([k,v])=>[k,v.n]),p.type)}</select>`):''}
    ${PF[c].map(([k,n])=>fld(n,ninp('q_'+k,p[k]))).join('')}${c==='inverter'?fld('هايبرد (دخل كهربا)',`<select id="qH">${opts([['1','إيه'],['0','لا']],p.hybrid===false?'0':'1')}</select>`):''}${c!=='panel'?fld('جهد البطاريات',`<select id="qHv">${opts([['0','منخفض (12/24/48V)'],['1','عالي HV (ستاك)']],p.hv?'1':'0')}</select>`):''}
    ${fld('التكلفة $',ninp('qCo',p.cost))}${fld('سعر المبيع $',ninp('qPr',p.price))}${fld('الكفالة (سنين)',ninp('qW',p.warrantyY))}</div></div>`,
    [['حفظ',()=>$('#qN').value.trim()?true:(toast('اكتب الاسم'),false),'acc'],...(p.id?[['حذف','del','ghost']]:[]),['إلغاء',false,'ghost']],true);
  if(ok==='del'){put('parts',p.id,null);R.parts();return}if(!ok)return;
  const id=p.id||uid(),o={...p,id,cat:c,name:$('#qN').value.trim(),tier:$('#qT').value,cost:num($('#qCo').value),price:num($('#qPr').value),warrantyY:num($('#qW').value)};
  for(const[k]of PF[c])o[k]=num($('#q_'+k).value);if(c==='battery')o.type=$('#qBt').value;if(c==='inverter')o.hybrid=$('#qH').value==='1';if(c!=='panel')o.hv=$('#qHv').value==='1';
  put('parts',id,o);R.parts.c=c;R.parts()}
document.addEventListener('change',async e=>{if(e.target.id==='qC'&&!$('#qC').disabled){const c=e.target.value;$('#modal').hidden=true;await new Promise(r=>setTimeout(r,10));partForm({cat:c,name:$('#qN')?.value})}});

/* ---------- maintenance & warranties ---------- */
R.maint=()=>{const el=$('#v-maint'),md=maintDue(),wr=warranties();
  el.innerHTML=`<div class="head"><div><h1>الصيانة والكفالات</h1><p>المواعيد محسوبة من تاريخ التركيب وآخر صيانة. المشاريع اللي حالتها «تسليم» بس. فترات الصيانة بتتعدّل من الإعدادات.</p></div></div>
  <div class="grid g2"><div class="card"><h3>الصيانات</h3>${md.length?`<div class="tbl"><table><thead><tr><th>الزبون</th><th>الصيانة</th><th>آخر مرة</th><th>المستحقة</th><th></th></tr></thead><tbody>${md.map(m=>`<tr><td><a href="#project/${m.pr.id}">${esc(cname(m.pr.clientId))}</a></td><td>${esc(m.n)}</td><td>${fmtD(m.last)}</td>
    <td><span class="chip ${m.days<0?'neg':m.days<=7?'warn':''}">${m.days<0?`متأخرة ${-m.days} يوم`:m.days===0?'اليوم':`بعد ${m.days} يوم`}</span></td><td class="acts"><button class="sm ghost" data-done="${m.pr.id}|${m.k}">✓ انعملت</button><button class="sm ghost" data-wa="${m.pr.id}|${m.n}">ذكّر</button><button class="sm ghost" data-job="${m.pr.id}|${m.n}">موعد</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">لما تسلّم مشروع (حالة «تسليم» مع تاريخ تركيب) بتبيّن صياناته هون.</p>'}</div>
  <div class="card"><h3>الكفالات</h3>${wr.length?`<div class="tbl"><table><thead><tr><th>الزبون</th><th>القطعة</th><th>السيريال</th><th>بتخلص</th></tr></thead><tbody>${wr.map(w=>`<tr><td><a href="#project/${w.pr.id}/handover">${esc(cname(w.pr.clientId))}</a></td><td>${esc(w.s.name)}</td><td dir="ltr">${esc(w.s.sn)}</td><td><span class="chip ${w.days<0?'neg':w.days<=60?'warn':''}">${fmtD(w.end)}</span></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">الكفالات بتنحسب من القطع اللي بتسجّلها بتبويب «التسليم» بكل مشروع.</p>'}</div></div>`;
  $$('[data-done]').forEach(b=>b.onclick=()=>{const[id,k]=b.dataset.done.split('|'),pr=D.projects[id];pr.maint=pr.maint||{};pr.maint[k]=today();saveProj(pr);toast('تسجّلت الصيانة');R.maint()});
  $$('[data-wa]').forEach(b=>b.onclick=()=>{const[id,n]=b.dataset.wa.split('|'),pr=D.projects[id];shareText(fillMsg(P().msgs.find(m=>m.id==='maint')?.t||'',pr,{صيانة:n}),D.clients[pr.clientId]?.phone)});
  $$('[data-job]').forEach(b=>b.onclick=async()=>{const[id,n]=b.dataset.job.split('|');if(await jobForm({projectId:id,kind:/تنظيف/.test(n)?'تنظيف ألواح':'صيانة',date:addDays(today(),1)}))toast('انضاف للجدول')})};

/* ---------- WhatsApp templates ---------- */
R.msgs=()=>{const el=$('#v-msgs'),p=P(),M=p.msgs;const cl=Object.values(D.clients).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  el.innerHTML=`<div class="head"><div><h1>رسائل واتساب</h1><p>رسائل جاهزة بتتعبّى لحالها بمعلومات الزبون والمشروع. الكلمات بين {} بتتبدّل: {اسم} {قدرة} {بطارية} {مبلغ} {باقي} {تاريخ} {صيانة} {موعد} {مهندس}.</p></div></div>
  <div class="grid g2"><div class="card"><h3>ابعت رسالة</h3><div class="grid" style="gap:10px">${fld('الزبون',`<select id="wC">${opts(cl.map(c=>[c.id,c.name]))}</select>`)}${fld('الرسالة',`<select id="wM">${opts(M.map(m=>[m.id,m.n]))}</select>`)}<button class="acc" id="wGo" ${cl.length?'':'disabled'}>جهّز الرسالة</button></div></div>
  <div class="card"><h3>عدّل الرسائل</h3>${M.map((m,i)=>`<details><summary>${esc(m.n)}</summary><input data-mn="${i}" value="${esc(m.n)}" style="margin:6px 0"><textarea data-mt="${i}">${esc(m.t)}</textarea></details>`).join('')}<button class="sm ghost" id="wAdd" style="margin-top:8px">+ رسالة جديدة</button></div></div>`;
  $('#wGo').onclick=()=>{const c=D.clients[$('#wC').value],m=M.find(x=>x.id===$('#wM').value);const pr=Object.values(D.projects).filter(x=>x.clientId===c.id).sort((a,b)=>b.no-a.no)[0];
    shareText(fillMsg(m.t,pr,{client:c,اسم:c.name,باقي:pr?usd(Math.max(0,num(pr.price)-projPaid(pr))).replace(/[\u2066\u2069]/g,''):''}),c.phone)};
  const upd=()=>setP({msgs:M});$$('[data-mn]').forEach(i=>i.onchange=()=>{M[+i.dataset.mn].n=i.value;upd()});$$('[data-mt]').forEach(i=>i.onchange=()=>{M[+i.dataset.mt].t=i.value;upd()});
  $('#wAdd').onclick=()=>{M.push({id:uid(),n:'رسالة جديدة',t:'مرحباً {اسم}،\n'});upd();R.msgs()}};

/* ---------- settings ---------- */
R.prefs=()=>{const el=$('#v-prefs'),p=P();
  el.innerHTML=`<div class="head"><div><h1>الإعدادات</h1></div></div><div class="grid g2">
  <div class="card"><h3>معلوماتك (بتطلع بعروض الأسعار)</h3><div class="grid" style="gap:10px">${fld('الاسم',`<input id="pE" value="${esc(p.eng)}">`)}${fld('اسم الشركة/الوصف',`<input id="pCo" value="${esc(p.company)}">`)}${fld('الموبايل',`<input id="pPh" value="${esc(p.phone)}" inputmode="tel">`)}${fld('العنوان',`<input id="pAd" value="${esc(p.address)}">`)}
    ${fld('المحافظة الافتراضية',`<select id="pCi">${opts(Object.keys(CITIES),p.city)}</select>`)}<div class="row">${p.logo?imgTag(p.logo,'logoPrev'):''}<label class="filebtn sm">${p.logo?'غيّر اللوغو':'ارفع لوغو'}<input type="file" accept="image/*" id="pLo" hidden></label>${p.logo?'<button class="sm ghost" id="pLoX">شيل اللوغو</button>':''}</div>
    ${fld('المظهر',`<select id="pTh">${opts([['auto','حسب الجهاز'],['light','فاتح'],['dark','غامق']],p.theme)}</select>`)}</div></div>
  <div class="card"><h3>الأسعار والحسابات</h3><div class="grid" style="gap:10px"><div class="fgrid">${fld('سعر الدولار بالليرة',ninp('pR',p.rate?.syp||''))}${fld('نسبة ربحك ٪',ninp('pM',p.margin))}${fld('أجور التركيب لكل kW $',ninp('pLk',p.labourKw))}${fld('أقل أجور تركيب $',ninp('pLm',p.labourMin))}${fld('النقل $',ninp('pTr',p.transport))}${fld('كفاءة النظام (PR)',ninp('pPr',p.pr),'0.75 عادي. أقل إذا في غبار كتير.')}</div>
    <label class="ck" hidden><input type="checkbox" id="pRa" ${p.rateAuto?'checked':''}> حدّث سعر الدولار من النت كل يوم (Claude)</label><button class="sm ghost" id="pRn" hidden>حدّث هلق</button>${p.rate?.date?`<p class="small mute">آخر سعر: ${fmtD(p.rate.date)} ${esc(p.rate.src||'')} ${p.rate.cur==='old'?'(ليرة قديمة)':''}</p>`:''}</div></div>
  <div class="card"><h3>أسعار المواد (للقائمة وعرض السعر)</h3><div class="tbl"><table><tbody>${MISC_DEF.map(m=>`<tr><td>${esc(m[1])}</td><td style="width:110px">${ninp('ms_'+m[0],p.misc?.[m[0]]??m[3])}</td><td class="mute small">$/${esc(m[2])}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3>نصوص عرض السعر</h3><div class="grid" style="gap:10px">${fld('شروط الدفع',`<textarea id="pPt">${esc(p.payTerms)}</textarea>`)}${fld('الكفالة',`<textarea id="pWa">${esc(p.warranty)}</textarea>`)}${fld('صلاحية العرض (أيام)',ninp('pVa',p.validity))}</div></div>
  <div class="card"><h3>الفنيين</h3><ul class="list">${(p.techs||[]).map((t,i)=>`<li><span class="tdot" style="background:${TCOL[i%TCOL.length]}"></span><input data-tn="${i}" value="${esc(t.n)}" style="flex:1"><button class="sm ghost" data-tx="${i}">✕</button></li>`).join('')}</ul><button class="sm ghost" id="pTa">+ فني</button></div>
  <div class="card"><h3>فترات الصيانة (أيام)</h3>${p.maintPlan.map((m,i)=>`<div class="row" style="margin-bottom:6px"><input data-mpn="${i}" value="${esc(m.n)}" style="flex:1"><input data-mpd="${i}" value="${m.days}" inputmode="numeric" style="width:90px"></div>`).join('')}</div>
  <div class="card"><h3>قائمة فحص التسليم</h3><textarea id="pCh" style="min-height:220px">${esc(p.checks.join('\n'))}</textarea><p class="small mute">كل سطر = بند.</p></div>
  <div class="card"><h3>نسخة احتياطية والتطبيق</h3><p class="small mute">بياناتك محفوظة على هذا الجهاز وبهالمتصفح. نزّل نسخة احتياطية كل فترة.</p><div class="row"><button class="sm ghost" id="pBk">نزّل نسخة احتياطية</button><label class="filebtn sm">رجّع من نسخة<input type="file" accept=".json" id="pRs" hidden></label><button class="sm ghost" id="pIn">ثبّت التطبيق عالكمبيوتر</button></div></div></div>`;
  fillImgs(el);
  const s=(id,k,f=v=>v)=>{const e=$('#'+id);if(e)e.onchange=()=>{setP({[k]:f(e.value)});if(k==='theme')applyTheme();toast('انحفظ')}};
  s('pE','eng');s('pCo','company');s('pPh','phone');s('pAd','address');s('pCi','city');s('pTh','theme');s('pM','margin',num);s('pLk','labourKw',num);s('pLm','labourMin',num);s('pTr','transport',num);s('pPr','pr',v=>clamp(num(v),0.4,0.95));
  s('pPt','payTerms');s('pWa','warranty');s('pVa','validity',num);s('pCh','checks',v=>v.split('\n').map(x=>x.trim()).filter(Boolean));
  $('#pR').onchange=e=>{setP({rate:{...P().rate,syp:num(e.target.value),date:today(),src:'يدوي'},rateAuto:false});toast('انحفظ السعر');R.prefs()};
  $('#pRa').onchange=e=>{setP({rateAuto:e.target.checked});if(e.target.checked)fetchRate()};$('#pRn').onclick=()=>fetchRate();
  MISC_DEF.forEach(m=>$('#ms_'+m[0]).onchange=e=>{setP({misc:{...P().misc,[m[0]]:num(e.target.value)}});toast('انحفظ')});
  $('#pLo').onchange=async e=>{const f=e.target.files[0];if(!f)return;setP({logo:await storeBlob(await shrinkImg(f,800))});R.prefs()};$('#pLoX')?.addEventListener('click',()=>{setP({logo:null});R.prefs()});
  const T=p.techs||[];$$('[data-tn]').forEach(i=>i.onchange=()=>{T[+i.dataset.tn].n=i.value;setP({techs:T})});$$('[data-tx]').forEach(b=>b.onclick=()=>{T.splice(+b.dataset.tx,1);setP({techs:T});R.prefs()});
  $('#pTa').onclick=()=>{T.push({id:uid(),n:'فني '+(T.length+1)});setP({techs:T});R.prefs()};
  const MP=p.maintPlan;$$('[data-mpn]').forEach(i=>i.onchange=()=>{MP[+i.dataset.mpn].n=i.value;setP({maintPlan:MP})});$$('[data-mpd]').forEach(i=>i.onchange=()=>{MP[+i.dataset.mpd].days=Math.max(1,num(i.value));setP({maintPlan:MP})});
  $('#pBk').onclick=()=>saveFile(`solar-backup-${today()}.json`,new Blob([JSON.stringify(D)],{type:'application/json'}));
  $('#pRs').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(!o||typeof o!=='object'||!o.projects)throw 0;if(!await confirmBox('رجّع النسخة','رح تنضاف بيانات النسخة لبياناتك الحالية. متابعة؟'))return;
    for(const k of Object.keys(D))for(const[id,v]of Object.entries(o[k]||{}))if(v&&typeof v==='object')put(k,id,v);toast('رجعت البيانات');render()}catch(er){toast('الملف مو نسخة صحيحة')}};
  $('#pIn').onclick=async()=>{try{throw 0;await d.install();toast('تمام')}catch(er){modal('تثبيت عالكمبيوتر','<p>من المتصفح (Chrome أو Edge) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»، أو اعمل اختصار عسطح المكتب.</p>')}}};
