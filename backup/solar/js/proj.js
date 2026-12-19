/* Projects list + the project workspace (study → quote → install → handover) */
'use strict';
const PST={survey:'كشف',quote:'عرض سعر',approved:'موافقة',install:'تركيب',done:'تسليم',lost:'ما مشي'};
const PST_ORDER=['survey','quote','approved','install','done','lost'];
const stBadge=s=>`<span class="st st-${s}">${PST[s]||s}</span>`;
const cname=id=>D.clients[id]?.name||'— بدون زبون —';
const projPaid=pr=>Object.values(D.money).filter(m=>m.projectId===pr.id&&m.type==='in').reduce((a,m)=>a+num(m.amount),0);
const projSpent=pr=>Object.values(D.money).filter(m=>m.projectId===pr.id&&m.type==='out').reduce((a,m)=>a+num(m.amount),0);
function projPrice(pr){return num(pr.price)}
function newProject(clientId){const p=P(),id=uid(),no=(D.meta.settings?.nextNo)||1001;setP({nextNo:no+1});
  const c=D.clients[clientId];const pr={id,no,title:c?`منظومة ${c.name}`:'دراسة جديدة',clientId:clientId||'',status:'survey',created:today(),design:defDesign(c?.city||p.city),
    tasks:[],checks:{},readings:{},serials:[],photos:[],save:{mode:'amps',amps:5,ampPrice:0,cur:'usd',cover:100,liters:3,fuel:0,genMaint:0,bill:0},notes:''};
  put('projects',id,pr);return id}
const saveProj=pr=>put('projects',pr.id,pr);

R.projects=()=>{const el=$('#v-projects');const L=Object.values(D.projects).sort((a,b)=>(b.created||'').localeCompare(a.created||'')||b.no-a.no);
  const f=R.projects.f??='all',q=(R.projects.q||'').trim();
  const show=L.filter(p=>(f==='all'||p.status===f)&&(!q||`${p.title} ${cname(p.clientId)} ${p.no}`.includes(q)));
  el.innerHTML=`<div class="head"><div><h1>المشاريع والدراسات</h1><p>كل منظومة بتبلّش «كشف» وبتمشي لعرض السعر والتركيب والتسليم. افتح أي مشروع لتحسب الأحمال وتصمّم وتطلع العرض.</p></div>
    <button class="acc" id="npBtn">+ دراسة جديدة</button></div>
    <div class="pipe">${PST_ORDER.map(s=>{const n=L.filter(p=>p.status===s).length;return `<button class="pp ${f===s?'on':''}" data-f="${s}"><b>${n}</b><span>${PST[s]}</span></button>`}).join('')}<button class="pp ${f==='all'?'on':''}" data-f="all"><b>${L.length}</b><span>الكل</span></button></div>
    <div class="row" style="margin:12px 0"><input id="pq" placeholder="دوّر باسم الزبون أو رقم المشروع" value="${esc(q)}" style="max-width:360px"></div>
    ${show.length?`<div class="tbl"><table><thead><tr><th>#</th><th>المشروع</th><th>الزبون</th><th>الحالة</th><th>القدرة</th><th>السعر</th><th>المدفوع</th><th>التاريخ</th></tr></thead><tbody>
    ${show.map(p=>{let r;try{r=design(p.design)}catch(e){r=null}const pr=projPrice(p),pd=projPaid(p);return `<tr class="click" data-id="${p.id}"><td>${p.no}</td><td><a href="#project/${p.id}">${esc(p.title)}</a></td><td>${esc(cname(p.clientId))}</td><td>${stBadge(p.status)}</td>
      <td>${r&&r.pvReal?fu(r.pvReal/1000,2,'kWp'):'—'}</td><td>${pr?usd(pr):'—'}</td><td class="${pr&&pd<pr?'warn':''}">${pd?usd(pd):'—'}</td><td>${fmtD(p.created)}</td></tr>`}).join('')}</tbody></table></div>`
    :`<div class="empty"><h3>ما في مشاريع ${f==='all'?'لسّا':'بهالحالة'}</h3><p>اضغط «دراسة جديدة» وبلّش بحساب أحمال الزبون.</p></div>`}`;
  $('#npBtn').onclick=async()=>{const cid=await pickClient();if(cid===false)return;go('project/'+newProject(cid))};
  $$('.pp').forEach(b=>b.onclick=()=>{R.projects.f=b.dataset.f;R.projects()});
  $('#pq').oninput=e=>{R.projects.q=e.target.value;clearTimeout(R.projects.t);R.projects.t=setTimeout(()=>{R.projects();const i=$('#pq');i.focus();i.setSelectionRange(i.value.length,i.value.length)},350)};
  $$('tr.click').forEach(t=>t.onclick=e=>{if(e.target.tagName!=='A')go('project/'+t.dataset.id)})};
async function pickClient(){const L=Object.values(D.clients).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  return modal('لمين الدراسة؟',`<div class="grid" style="gap:10px"><label>زبون موجود<select id="pcS"><option value="">— بدون زبون هلق —</option>${opts(L.map(c=>[c.id,c.name+(c.city?' · '+c.city:'')]))}</select></label>
    <p class="small mute" style="margin:0">أو زبون جديد:</p><div class="fgrid"><label>الاسم<input id="pcN"></label><label>الموبايل<input id="pcT" inputmode="tel"></label><label>المدينة<select id="pcC">${opts(Object.keys(CITIES),P().city)}</select></label></div></div>`,
    [['متابعة',()=>{const n=$('#pcN').value.trim();if(n){const id=uid();put('clients',id,{id,name:n,phone:$('#pcT').value.trim(),city:$('#pcC').value,created:today()});return id}return $('#pcS').value},'acc'],['إلغاء',false,'ghost']])}

/* ---------- workspace ---------- */
const PTABS=[['loads','١ الأحمال'],['design','٢ التصميم'],['strings','٣ السترينغات'],['cables','٤ الكابلات والحمايات'],['sun','٥ الإنتاج والميلان'],['roof','٦ السطح'],['sld','٧ المخطط'],['bom','٨ المواد'],['quote','٩ عرض السعر'],['save','١٠ التوفير'],['handover','١١ التسليم'],['track','١٢ الدفعات والمهام']];
R.project=()=>{const el=$('#v-project'),pr=D.projects[vArg[0]];
  if(!pr){el.innerHTML='<div class="empty"><h3>المشروع مو موجود</h3><a href="#projects">رجوع للمشاريع</a></div>';return}
  const tab=PTABS.some(t=>t[0]===vArg[1])?vArg[1]:'loads';
  el.innerHTML=`<div class="phead"><div class="row sb"><div><a href="#projects" class="small mute">← المشاريع</a><h1 class="ptitle"><input id="ptT" value="${esc(pr.title)}" aria-label="اسم المشروع"></h1></div>
    <div class="row"><span class="chip">#${pr.no}</span><select id="ptS" class="wb" aria-label="الحالة">${opts(PST_ORDER.map(s=>[s,PST[s]]),pr.status)}</select><button class="sm ghost" id="ptDel">حذف</button></div></div>
    <div class="row" style="margin-top:6px"><label class="inl">الزبون <select id="ptC"><option value="">—</option>${opts(Object.values(D.clients).map(c=>[c.id,c.name]),pr.clientId)}</select></label>
    <label class="inl">المدينة <select id="ptCity">${opts(Object.keys(CITIES),pr.design.city)}</select></label>${pr.clientId&&D.clients[pr.clientId]?.phone?`<a class="chip" href="tel:${esc(telOf(D.clients[pr.clientId].phone))}">📞 ${esc(D.clients[pr.clientId].phone)}</a>`:''}</div></div>
    <nav class="tabs ptabs">${PTABS.map(([k,n])=>`<a class="tab ${k===tab?'on':''}" href="#project/${pr.id}/${k}">${n}</a>`).join('')}</nav>
    <div id="ptBody" class="ptbody"></div>`;
  $('#ptT').onchange=e=>{pr.title=e.target.value.trim()||pr.title;saveProj(pr)};
  $('#ptS').onchange=e=>{pr.status=e.target.value;if(pr.status==='done'&&!pr.installDate)pr.installDate=today();saveProj(pr);toast('تغيّرت الحالة: '+PST[pr.status])};
  $('#ptC').onchange=e=>{pr.clientId=e.target.value;saveProj(pr);R.project()};
  $('#ptCity').onchange=e=>{pr.design.city=e.target.value;saveProj(pr);R.project()};
  $('#ptDel').onclick=async()=>{if(await confirmBox('حذف المشروع',`بدك تحذف «${pr.title}»؟ الدفعات المسجّلة إله بتضل بالحسابات.`)){put('projects',pr.id,null);go('projects')}};
  T[tab](pr,$('#ptBody'))};
const T={};
const rerender=pr=>{saveProj(pr);R.project()};
const warnBox=r=>r.warn.length?`<div class="alert">${r.warn.map(w=>`<p>⚠️ ${esc(w)}</p>`).join('')}</div>`:'';

/* 1 loads */
T.loads=(pr,el)=>{const d=pr.design,ls=loadStats(d);
  el.innerHTML=`<div class="grid g2x"><div class="card"><h3>أجهزة الزبون</h3><p class="small mute">اكبس على جهاز ليضاف، وبعدين عدّل الواط والعدد وساعات التشغيل. <b>نهار</b> = وقت الشمس، <b>ليل</b> = وقت ما في شمس.</p>
    <div class="chips cat">${LOADCAT.map((c,i)=>`<button class="sm ghost" data-cat="${i}">+ ${esc(c[0])}</button>`).join('')}<button class="sm ghost" data-cat="-1">+ جهاز تاني</button></div>
    <div class="tbl" style="margin-top:12px"><table class="ltbl"><thead><tr><th>الجهاز</th><th>واط</th><th>العدد</th><th>ساعات نهار</th><th>ساعات ليل</th><th title="مضاعف تيار الإقلاع">إقلاع ×</th><th>Wh/يوم</th><th></th></tr></thead><tbody>
    ${(d.loads||[]).map((l,i)=>`<tr data-i="${i}"><td><input data-k="n" value="${esc(l.n)}" aria-label="اسم الجهاز"></td>${['w','q','hd','hn','s'].map(k=>`<td><input data-k="${k}" class="ni" inputmode="decimal" value="${esc(l[k])}" aria-label="${k}"></td>`).join('')}
      <td>${fx(num(l.w)*Math.max(1,num(l.q))*(num(l.hd)+num(l.hn)))}</td><td><button class="sm ghost" data-del="${i}" aria-label="حذف">✕</button></td></tr>`).join('')||'<tr><td colspan="8" class="mute">لسّا ما في أجهزة.</td></tr>'}</tbody></table></div>
    <details class="aiBox" hidden style="margin-top:12px"><summary>🤖 احكي الأحمال بالكلام وClaude بيعبّيها</summary><textarea id="aiL" placeholder="مثال: بيت فيه براد وفريزر وغسالة، مكيف طن ونص بالصيف بس بالنهار، مضخة مي حصان ساعة باليوم، ٨ لمبات وتلفزيون وراوتر ٢٤ ساعة"></textarea><button class="sm acc" id="aiLb">عبّي الأحمال</button><div id="aiLs"></div></details></div>
    <div class="card"><h3>إعدادات الاستهلاك</h3><div class="grid" style="gap:10px">
      ${fld('معامل التزامن (كم بالمية من الأجهزة بيشتغلوا سوا)',ninp('dDiv',d.div),'0.7 يعني 70٪. للمحلات والورش خليه أعلى.')}
      ${fld('ساعات الكهربا العامة بالليل تقريباً',ninp('dGn',d.gridNightH),'إذا الكهربا بتجي بالليل، البطارية بتحمل أقل.')}
      ${fld('أيام بدون شمس (احتياط غيم)',ninp('dAut',d.aut),'0 = البطارية بتغطي الليل بس.')}</div>
      <div class="tiles mini2">${[['استهلاك النهار',fu(ls.day/1000,2,'kWh')],['استهلاك الليل',fu(ls.night/1000,2,'kWh')],['المجموع اليومي',fu(ls.total/1000,2,'kWh')],['الأحمال الموصولة',fu(ls.conn,'W')],['الحمل الأعظمي',fu(ls.peak,'W')],['مع إقلاع أكبر محرك',fu(ls.surge,'W')]].map(([a,b])=>`<div class="tile"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
      <a class="btn acc" href="#project/${pr.id}/design">التالي: التصميم ←</a></div></div>`;
  $$('[data-cat]').forEach(b=>b.onclick=()=>{const c=LOADCAT[+b.dataset.cat];d.loads=d.loads||[];d.loads.push(c?{n:c[0],w:c[1],q:1,hd:c[3],hn:c[4],s:c[2]}:{n:'جهاز',w:100,q:1,hd:1,hn:0,s:1});rerender(pr)});
  $$('.ltbl input').forEach(i=>i.onchange=()=>{const l=d.loads[+i.closest('tr').dataset.i];l[i.dataset.k]=i.dataset.k==='n'?i.value:num(i.value);rerender(pr)});
  $$('[data-del]').forEach(b=>b.onclick=()=>{d.loads.splice(+b.dataset.del,1);rerender(pr)});
  $('#dDiv').onchange=e=>{d.div=clamp(num(e.target.value),0.2,1);rerender(pr)};$('#dGn').onchange=e=>{d.gridNightH=clamp(num(e.target.value),0,12);rerender(pr)};$('#dAut').onchange=e=>{d.aut=clamp(num(e.target.value),0,5);rerender(pr)};
  $('#aiLb').onclick=async()=>{const t=$('#aiL').value.trim();if(!t)return;$('#aiLs').innerHTML=busy('عم يقرأ…');
    try{const r=await ask(`أنت مهندس طاقة شمسية في سوريا. حوّل وصف الأحمال التالي لقائمة أجهزة. لكل جهاز: الاسم بالعربي، القدرة بالواط لجهاز واحد (قيمة واقعية)، العدد، ساعات التشغيل الفعلية بالنهار (وقت الشمس) وبالليل، ومضاعف تيار الإقلاع (1 للأجهزة العادية، 3 للمضخات والكمبروسرات العادية، 1.5 للمكيفات الانفرتر). للبراد والفريزر احسب ساعات فعلية (الكمبروسر نص الوقت تقريباً).
الوصف: """${t}"""
أرجع JSON فقط: {"loads":[{"n":"","w":0,"q":1,"hd":0,"hn":0,"s":1}]}`,{json:true});
      const L=(r?.loads||[]).filter(x=>x&&x.n).map(x=>({n:String(x.n).slice(0,60),w:num(x.w),q:Math.max(1,num(x.q)),hd:num(x.hd),hn:num(x.hn),s:Math.max(1,num(x.s))}));
      if(!L.length)throw new Error('ما فهمت الأجهزة، جرّب تكتبها أوضح');d.loads=(d.loads||[]).concat(L);rerender(pr);toast(`انضاف ${L.length} جهاز`)}
    catch(e){$('#aiLs').innerHTML=`<p class="neg">${esc(e.message)}</p>`}}};

/* 2 design */
T.design=(pr,el)=>{const d=pr.design,r=design(d);
  const po=(cat,sel,auto)=>`<option value="">${auto}</option>${opts(partsOf(cat).map(x=>[x.id,x.name]),sel)}`;
  el.innerHTML=`<div class="grid g2x"><div class="card"><h3>خيارات التصميم</h3><div class="grid" style="gap:10px">
    ${fld('نوع البطاريات',`<select id="dBt">${opts(Object.entries(BATT).map(([k,v])=>[k,v.n]),d.battType)}</select>`)}
    ${fld('الحساب على أساس شمس',`<select id="dBs">${opts([['winter','أسوأ شهر بالشتاء (الأضمن)'],['spring','الربيع والخريف'],['avg','معدّل السنة']],d.basis)}</select>`)}
    <div class="fgrid">${fld('ميلان الألواح°',ninp('dTi',d.tilt??'','any','placeholder="تلقائي"'),`الأفضل: ${optTilt(d.city,d.basis==='winter'?'winter':'year')}°`)}${fld('انحراف عن الجنوب°',ninp('dAz',d.az),'0 = جنوب تماماً')}${fld('احتياط ٪',ninp('dRs',d.reserve))}</div>
    ${fld('اللوح',`<select id="dPn">${po('panel',d.panelId,'تلقائي (الأوفر بالواط)')}</select>`)}
    ${fld('الإنفرتر',`<select id="dIv">${po('inverter',d.invId,'تلقائي (أصغر واحد بيكفي)')}</select>`)}
    ${fld('البطارية',`<select id="dBa">${po('battery',d.battId,'تلقائي (الأوفر من النوع المختار)')}</select>`)}
    <p class="small mute">القطع جاية من <a href="#parts">قاعدة القطع</a>. ضيف قطعك وأسعارك هونيك.</p></div></div>
    <div class="grid" style="gap:12px;align-content:start">${warnBox(r)}
    <div class="res"><div class="rc"><span>الألواح</span><b>${fu(r.pvReal/1000,2,'kWp')}</b><small>${r.pan?`${r.np} × ${esc(r.pan.name)}`:'ما في لوح بالقاعدة'}<br>المطلوب حسابياً ${fu(r.pvW/1000,2,'kWp')}</small></div>
    <div class="rc"><span>الإنفرتر</span><b>${r.inv?fu(num(r.inv.kw)/1000,1,'kW'):'—'}</b><small>${r.inv?esc(r.inv.name):''}<br>المطلوب ≥ ${fu(r.needInv,'W')} · نظام ${r.vsys}V</small></div>
    <div class="rc"><span>البطاريات</span><b>${r.bat?fu(r.bankWh/1000,1,'kWh'):'—'}</b><small>${r.bat?`${r.bs*r.bp} × ${esc(r.bat.name)} (${r.bs} توالي × ${r.bp} توازي)`:''}<br>المطلوب ${fu(r.capWh/1000,1,'kWh')} (${BATT[d.battType].n}، تفريغ ${Math.round(r.bt.dod*100)}٪)</small></div>
    <div class="rc"><span>الشمس المعتمدة</span><b>${fx(r.psh,2)} ساعة</b><small>ميلان ${r.tilt}° · كفاءة النظام ${Math.round(r.pr*100)}٪</small></div></div>
    <div class="card"><h4 style="margin-top:0">التغطية الشهرية (إنتاج الألواح ÷ حاجة الزبون اليومية)</h4>${coverBars(r)}</div>
    <details class="card small"><summary><b>كيف انحسب؟</b></summary><p>الطاقة اللازمة يومياً = نهار ${fu(r.ls.day,'Wh')} ÷ كفاءة الإنفرتر 93٪ + ليل ${fu(r.nightUse,'Wh')} ÷ (كفاءة البطارية ${Math.round(r.bt.eff*100)}٪ × 93٪) = <b>${fu(r.dailyNeed,'Wh')}</b>.<br>
    قدرة الألواح = ${fx(r.dailyNeed)} × (1 + ${d.reserve}٪) ÷ (${fx(r.psh,2)} ساعة × ${r.pr}) = <b>${fu(r.pvW,'W')}</b>.<br>
    سعة البطارية = ${fu(r.need,'Wh')} ÷ (عمق تفريغ ${r.bt.dod} × 0.93) = <b>${fu(r.capWh,'Wh')}</b>.<br>الإنفرتر ≥ أكبر من (الحمل الأعظمي × 1.25 = ${fx(r.ls.peak*1.25)}) و(الإقلاع ÷ 2 = ${fx(r.ls.surge/2)}).</p></details></div></div>`;
  const ch=(id,k,f=v=>v)=>$('#'+id).onchange=e=>{d[k]=f(e.target.value);if(k==='panelId'||k==='invId')d.strCfg='';rerender(pr)};
  ch('dBt','battType');ch('dBs','basis');ch('dTi','tilt',v=>v===''?null:clamp(num(v),0,90));ch('dAz','az',v=>clamp(num(v),-180,180));ch('dRs','reserve',v=>clamp(num(v),0,100));
  ch('dPn','panelId');ch('dIv','invId');ch('dBa','battId')};
function coverBars(r){const mx=Math.max(1.4,...r.cover);
  return `<div class="cov" role="img" aria-label="تغطية الإنتاج لكل شهر">${r.cover.map((c,m)=>`<div class="cb" title="${MON[m]}: ${Math.round(c*100)}٪"><i style="height:${Math.min(100,c/mx*100)}%" class="${c<1?'lo':''}"></i><span>${MONS[m]}</span></div>`).join('')}<div class="cl" style="bottom:calc(${1/mx*100}% * .82 + 22px)"><span>100٪</span></div></div>
  <p class="small mute" style="margin:6px 0 0">${r.cover.every(c=>c>=1)?'✓ الإنتاج بيكفي كل أشهر السنة.':`الأشهر الأقل من 100٪: ${r.cover.map((c,m)=>c<1?MON[m]:'').filter(Boolean).join('، ')}. بهالأشهر البطارية ما بتتعبّى كامل بالأيام الغايمة.`}</p>`}

/* 3 strings */
T.strings=(pr,el)=>{const d=pr.design,r=design(d),s=r.st;
  if(!s){el.innerHTML=`<div class="empty"><h3>لازم يكون في لوح وإنفرتر</h3><p>ضيف قطع بـ<a href="#parts">قاعدة القطع</a> أو اختار من التصميم.</p></div>`;return}
  el.innerHTML=`<div class="grid g2x"><div class="card"><h3>حدود الفولتية والتيار</h3><table class="kv"><tbody>
    <tr><th>أبرد حرارة بـ${esc(d.city)}</th><td>${s.tmin}°C</td></tr><tr><th>Voc اللوح بالبرد</th><td>${fu(s.vocMax,1,'V')}</td></tr><tr><th>Vmp اللوح بالحر (خلية 70°C)</th><td>${fu(s.vmpHot,1,'V')}</td></tr>
    <tr><th>أقصى DC للإنفرتر</th><td>${fu(s.vdc,"V")}</td></tr><tr><th>مجال MPPT</th><td><bdi dir="ltr">${s.mMin}–${s.mMax} V</bdi></td></tr><tr><th>أقصى تيار لكل MPPT</th><td>${fu(s.iMax,"A")} · عدد MPPT: ${s.nM}</td></tr>
    <tr><th>عدد الألواح بالسترينغ</th><td><b>من ${s.sMin} لـ ${s.sMax}</b></td></tr><tr><th>أقصى سترينغات بالتوازي لكل MPPT</th><td><b>${s.pMax}</b></td></tr></tbody></table>
    ${s.sMin>s.sMax?'<p class="neg">⚠️ هاللوح ما بيركب مع هالإنفرتر: أقل عدد أكبر من أعلى عدد.</p>':''}</div>
    <div class="card"><h3>التوزيعات المقترحة</h3><p class="small mute">المطلوب حسابياً ${Math.ceil(r.pvW/num(r.pan.wp))} لوح. اختار التوزيع وبيتعدّل التصميم.</p>
    ${s.opts.length?`<div class="tbl"><table><thead><tr><th></th><th>التوزيع</th><th>الألواح</th><th>Voc بالبرد</th><th>Vmp بالحر</th><th>Isc</th></tr></thead><tbody>
    ${s.opts.map(o=>`<tr><td><input type="radio" name="sc" value="${o.key}" ${r.cfg?.key===o.key?'checked':''} aria-label="اختار"></td><td><b>${o.m>1?o.m+' MPPT × ':''}${o.p} × ${o.s}</b><br><small class="mute">${o.p} سترينغ توازي، كل واحد ${o.s} لوح توالي</small></td><td>${o.total}</td>
      <td class="${o.voc>s.vdc*0.97?'warn':''}">${fu(o.voc,'V')}</td><td>${fu(o.vmpH,'V')}</td><td>${fu(o.isc,1,'A')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="neg">ما لقيت توزيع مناسب لهالعدد. جرّب إنفرتر تاني أو لوح تاني.</p>'}</div></div>`;
  $$('[name=sc]').forEach(i=>i.onchange=()=>{d.strCfg=i.value;rerender(pr)})};

/* 4 cables & protection */
T.cables=(pr,el)=>{const d=pr.design,r=design(d),cab=cables(r,d),pro=protections(r),rn=d.runs=d.runs||{};
  el.innerHTML=`<div class="card"><h3>أطوال التمديدات (باتجاه واحد)</h3><div class="fgrid">${[['pv','من الألواح للإنفرتر (م)'],['batt','من البطاريات للإنفرتر (م)'],['ac','من الإنفرتر للوحة البيت (م)'],['grid','من عداد الكهربا للإنفرتر (م)']].map(([k,n])=>fld(n,ninp('rn'+k,rn[k]))).join('')}</div></div>
  <h3 style="margin:18px 0 8px">الكابلات</h3><div class="tbl"><table><thead><tr><th>الخط</th><th>تيار التصميم</th><th>الطول</th><th>المقطع</th><th>تحمّل الكابل</th><th>هبوط الجهد</th><th>ملاحظة</th></tr></thead><tbody>
  ${cab.map(c=>`<tr><td>${esc(c.n)}</td><td>${fu(c.I,1,'A')}</td><td>${c.L} م</td><td><b>${c.a} مم²</b></td><td>${fu(c.amp,"A")}</td><td class="${c.vd>(c.k==='batt'?1:c.k==='pv'?2:3)?'warn':'ok'}">${fx(c.vd,2)}٪</td><td class="small">${esc(c.note)}${c.over?' <span class="warn">الطول كبير، فكّر بتقريب الإنفرتر.</span>':''}</td></tr>`).join('')}</tbody></table></div>
  <h3 style="margin:18px 0 8px">الحمايات</h3><div class="tbl"><table><thead><tr><th>الحماية</th><th>القيمة</th><th>العدد</th><th>ملاحظة</th></tr></thead><tbody>
  ${pro.map(p=>`<tr><td>${esc(p.n)}</td><td><b dir="ltr">${esc(p.v)}</b></td><td>${p.q}</td><td class="small">${esc(p.why)}</td></tr>`).join('')}</tbody></table></div>
  <p class="small mute">الحساب: هبوط الجهد = 2 × الطول × التيار × 0.0175 ÷ المقطع ÷ الفولت. الهدف: ألواح ≤ 2٪، بطارية ≤ 1٪، AC ≤ 3٪. تحمّل الكابلات تقريبي لنحاس بالهوا، خفّضه إذا الكابل بقسطل أو حرارة عالية.</p>`;
  ['pv','batt','ac','grid'].forEach(k=>$('#rn'+k).onchange=e=>{rn[k]=clamp(num(e.target.value),0.5,300);rerender(pr)})};

/* 5 sun & production */
T.sun=(pr,el)=>{const d=pr.design,r=design(d),yr=r.prodM.reduce((a,c)=>a+c,0),ta=optTilt(d.city,'year'),tw=optTilt(d.city,'winter');
  const pa=poaYear(d.city,ta),pw=poaYear(d.city,tw),sum=a=>a.reduce((x,y)=>x+y*30.4,0);
  el.innerHTML=`<div class="tiles">${[['إنتاج السنة المتوقع',fu(yr,'kWh')],['معدّل اليوم',fu(yr/365,1,'kWh')],['أضعف شهر',MON[r.prodM.indexOf(Math.min(...r.prodM))]],['الميلان الحالي',r.tilt+'°']].map(([a,b])=>`<div class="tile"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
  <div class="card" style="margin-top:14px"><h3>الإنتاج الشهري (kWh)</h3>${barChart(r.prodM,MONS,'kWh',MON)}</div>
  <div class="grid g2" style="margin-top:14px"><div class="card"><h3>أفضل ميلان بـ${esc(d.city)}</h3><table class="kv"><tbody>
    <tr><th>لأعلى إنتاج بالسنة</th><td><b>${ta}°</b> · ${fu(sum(pa),'kWh')}/م² بالسنة</td></tr><tr><th>لأفضل إنتاج بالشتاء</th><td><b>${tw}°</b> · الشتاء أحسن ${fx((pw[11]/pa[11]-1)*100)}٪</td></tr>
    <tr><th>للأنظمة اللي عليها بطاريات</th><td>الأحسن تختار ميلان الشتاء، لأن الشتاء هو أصعب وقت.</td></tr></tbody></table>
    <div class="row"><button class="sm ghost" data-t="${ta}">طبّق ${ta}°</button><button class="sm ghost" data-t="${tw}">طبّق ${tw}°</button></div></div>
    <div class="card"><h3>الشمس على سطح الألواح (ساعات ذروة باليوم)</h3><div class="tbl"><table class="mini"><thead><tr><th>الشهر</th>${MONS.map(m=>`<th>${m}</th>`).join('')}</tr></thead><tbody><tr><th>ساعات</th>${r.poa.map(v=>`<td>${fx(v,1)}</td>`).join('')}</tr><tr><th>kWh/يوم</th>${r.prodM.map((v,m)=>`<td>${fx(v/DIM[m],1)}</td>`).join('')}</tr></tbody></table></div>
    <p class="small mute">قيم الإشعاع تقريبية لمنطقة ${esc(d.city)} (معدّلات مناخية)، بنموذج Liu-Jordan. الإنتاج الحقيقي بيتأثر بالغبار والظل والحرارة.</p></div></div>`;
  $$('[data-t]').forEach(b=>b.onclick=()=>{d.tilt=+b.dataset.t;rerender(pr)})};
function barChart(vals,labels,unit,full){const mx=Math.max(...vals)*1.1||1,W=720,H=240,pl=48,pb=28,bw=(W-pl)/vals.length;
  const ticks=[0,0.25,0.5,0.75,1].map(t=>t*mx);
  return `<div class="chartw"><svg viewBox="0 0 ${W} ${H}" class="bar" role="img" aria-label="رسم بياني">
  ${ticks.map(t=>{const y=H-pb-(t/mx)*(H-pb-10);return `<line x1="${pl}" x2="${W}" y1="${y}" y2="${y}" class="gl"/><text x="${pl-6}" y="${y+4}" text-anchor="end" class="ax">${fx(t)}</text>`}).join('')}
  ${vals.map((v,i)=>{const h=(v/mx)*(H-pb-10),x=pl+i*bw+bw*0.18,w=bw*0.64;return `<g class="bg"><rect x="${pl+i*bw}" y="0" width="${bw}" height="${H-pb}" class="hit"/><path d="M${x} ${H-pb} V${H-pb-h+4} q0 -4 4 -4 H${x+w-4} q4 0 4 4 V${H-pb} Z" class="bm"/><title>${esc(full?.[i]||labels[i])}: ${fx(v)} ${unit}</title><text x="${x+w/2}" y="${H-pb-h-6}" text-anchor="middle" class="vl">${fx(v)}</text></g><text x="${x+w/2}" y="${H-8}" text-anchor="middle" class="ax">${esc(labels[i])}</text>`}).join('')}
  </svg></div>`}

/* 6 roof */
T.roof=(pr,el)=>{const d=pr.design,r=design(d),rf=d.roof=d.roof||{},lay=roofLayout(d,r);
  el.innerHTML=`<div class="grid g2x"><div class="card"><h3>مقاسات السطح</h3><div class="fgrid">${fld('عرض السطح شرق-غرب (م)',ninp('rfW',rf.w))}${fld('عمق السطح شمال-جنوب (م)',ninp('rfD',rf.d))}${fld('بعد عن الحافة (م)',ninp('rfS',rf.set))}
    ${fld('وضعية اللوح',`<select id="rfO">${opts([['p','طولي (عامودي)'],['l','عرضي (أفقي)']],rf.orient)}</select>`)}</div>
    ${lay?`<table class="kv" style="margin-top:12px"><tbody><tr><th>عمق اللوح المايل</th><td>${fx(lay.depth,2)} م</td></tr><tr><th>المسافة بين الصفوف (فراغ)</th><td><b>${fx(lay.gap,2)} م</b></td></tr><tr><th>خطوة الصف</th><td>${fx(lay.pitch,2)} م</td></tr>
    <tr><th>بالصف</th><td>${lay.per} لوح</td></tr><tr><th>عدد الصفوف</th><td>${lay.rows}</td></tr><tr><th>بيساع</th><td><b class="${lay.fit<r.np?'neg':'ok'}">${lay.fit} لوح</b> (المطلوب ${r.np})</td></tr></tbody></table>
    <p class="small mute">الفراغ محسوب حتى ما يعمل صف ضل عالتاني بأقصر يوم بالسنة (21 كانون الأول) من الساعة 10 للساعة 2. ارتفاع الشمس الساعة 10: ${fx(lay.alt,1)}°.</p>`:''}</div>
    <div class="card">${lay?roofSVG(lay,r.np):'<p>اختار لوح بالتصميم أول.</p>'}${lay&&lay.fit<r.np?`<p class="neg">السطح ما بيساع كل الألواح. جرّب الوضعية التانية، أو ميلان أقل (بيقصّر المسافة بين الصفوف)، أو هيكل مرتفع.</p>`:''}</div></div>`;
  [['rfW','w'],['rfD','d'],['rfS','set']].forEach(([id,k])=>$('#'+id).onchange=e=>{rf[k]=clamp(num(e.target.value),0,200);rerender(pr)});$('#rfO').onchange=e=>{rf.orient=e.target.value;rerender(pr)}};

/* 7 single-line diagram */
T.sld=(pr,el)=>{const d=pr.design,r=design(d),cab=cables(r,d),pro=protections(r);
  el.innerHTML=`<div class="row sb"><p class="mute" style="margin:0">مخطط أحادي الخط للمنظومة بالقيم المحسوبة.</p><button class="acc" id="sldPdf">طباعة المخطط PDF</button></div>
  <div class="card sldw" style="margin-top:10px">${slSVG(r,cab,pro)}</div>`;
  $('#sldPdf').onclick=async()=>{const b=$('#sldPdf');b.disabled=true;try{await pagesPdf([await docHead('المخطط الكهربائي',pr)+`<div class="pdfsld">${slSVG(r,cab,pro)}</div>`+specTable(r)+pdfFoot()],`SLD-${pr.no}.pdf`)}catch(e){toast(e.message)}b.disabled=false}};
function specTable(r){return `<table class="pt"><tbody><tr><th>الألواح</th><td>${r.pan?`${r.np} × ${esc(r.pan.name)} = ${fu(r.pvReal/1000,2,'kWp')}`:''}${r.cfg?` · ${r.cfg.m>1?r.cfg.m+' MPPT × ':''}${r.cfg.p} سترينغ × ${r.cfg.s} لوح`:''}</td></tr>
  <tr><th>الإنفرتر</th><td>${r.inv?esc(r.inv.name)+` · ${r.vsys}V`:''}</td></tr><tr><th>البطاريات</th><td>${r.bat?`${r.bs*r.bp} × ${esc(r.bat.name)} = ${fu(r.bankWh/1000,1,'kWh')}`:''}</td></tr><tr><th>الميلان</th><td>${r.tilt}° باتجاه الجنوب</td></tr></tbody></table>`}

/* 8 BOM */
T.bom=(pr,el)=>{const d=pr.design,r=design(d),auto=bom(d,r),L=pr.bom||auto,t=bomTotals(L,P().margin);const fixed=!!pr.bom;
  el.innerHTML=`<div class="row sb"><p class="mute" style="margin:0">${fixed?'القائمة مثبّتة وفيك تعدّلها. التغييرات بالتصميم ما بتغيّرها.':'القائمة بتطلع لحالها من التصميم. ثبّتها إذا بدك تعدّل عليها.'}</p>
    <div class="row">${fixed?'<button class="sm ghost" id="bAuto">رجّعها تلقائية</button><button class="sm ghost" id="bAdd">+ بند</button>':'<button class="sm ghost" id="bFix">ثبّت للتعديل</button>'}<button class="sm ghost" id="bWa">أرسل للمورّد (واتساب)</button><button class="sm acc" id="bPdf">قائمة مواد PDF</button></div></div>
  <div class="tbl" style="margin-top:10px"><table class="bomt"><thead><tr><th>الصنف</th><th>البند</th><th>الكمية</th><th>الوحدة</th><th>سعر المبيع</th><th>التكلفة</th><th>المجموع</th>${fixed?'<th></th>':''}</tr></thead><tbody>
  ${L.map((l,i)=>`<tr data-i="${i}"><td><span class="chip">${CATN[l.cat]||l.cat}</span></td><td>${fixed?`<input data-k="name" value="${esc(l.name)}">`:esc(l.name)}${l.note?`<br><small class="mute">${esc(l.note)}</small>`:''}</td>
    ${['q','unit','price','cost'].map(k=>`<td>${fixed?`<input data-k="${k}" class="${k==='unit'?'':'ni'}" value="${esc(l[k])}">`:k==='price'||k==='cost'?usd(l[k]):esc(l[k])}</td>`).join('')}<td>${usd(l.q*l.price)}</td>${fixed?`<td><button class="sm ghost" data-del="${i}">✕</button></td>`:''}</tr>`).join('')}</tbody>
  <tfoot><tr><th colspan="6">المجموع قبل الربح</th><td>${usd(t.sub)}</td></tr><tr><th colspan="6">ربحك (${t.margin}٪)</th><td>${usd(t.total-t.sub)}</td></tr><tr class="tot"><th colspan="6">السعر للزبون</th><td>${both(t.total)}</td></tr><tr><th colspan="6" class="mute">تكلفتك التقريبية</th><td class="mute">${usd(t.cost)}</td></tr></tfoot></table></div>
  <p class="small mute">أسعار القواعد والكابلات والحمايات من <a href="#prefs">الإعدادات ← أسعار المواد</a>. نسبة الربح كمان من الإعدادات.</p>`;
  $('#bFix')?.addEventListener('click',()=>{pr.bom=JSON.parse(JSON.stringify(auto));rerender(pr)});
  $('#bAuto')?.addEventListener('click',()=>{delete pr.bom;rerender(pr)});
  $('#bAdd')?.addEventListener('click',()=>{pr.bom.push({cat:'other',name:'بند',q:1,unit:'قطعة',price:0,cost:0,note:''});rerender(pr)});
  $$('.bomt input').forEach(i=>i.onchange=()=>{const l=pr.bom[+i.closest('tr').dataset.i],k=i.dataset.k;l[k]=k==='name'||k==='unit'?i.value:num(i.value);rerender(pr)});
  $$('[data-del]').forEach(b=>b.onclick=()=>{pr.bom.splice(+b.dataset.del,1);rerender(pr)});
  $('#bWa').onclick=()=>{const txt=`طلبية مواد — مشروع #${pr.no}\n`+L.filter(l=>l.cat!=='labour').map(l=>`• ${l.name}: ${l.q} ${l.unit}`).join('\n')+`\n\n${P().eng}`;shareText(txt,'')};
  $('#bPdf').onclick=async()=>{const b=$('#bPdf');b.disabled=true;try{await pagesPdf([await docHead('قائمة المواد',pr)+`<table class="pt"><thead><tr><th>البند</th><th>الكمية</th><th>الوحدة</th></tr></thead><tbody>${L.filter(l=>l.cat!=='labour').map(l=>`<tr><td>${esc(l.name)}</td><td>${l.q}</td><td>${esc(l.unit)}</td></tr>`).join('')}</tbody></table>`+pdfFoot()],`BOM-${pr.no}.pdf`)}catch(e){toast(e.message)}b.disabled=false}};

/* 9 quote */
T.quote=(pr,el)=>{const d=pr.design,p=P();const tiers=['eco','mid','pro'].map(k=>{const{d:dd,r}=tierDesign(d,k),L=bom(dd,r),t=bomTotals(L,p.margin);return {k,dd,r,L,t}});
  const cur=design(d),curL=pr.bom||bom(d,cur),curT=bomTotals(curL,p.margin);
  el.innerHTML=`<div class="card"><h3>المنظومة الحالية</h3><p>${esc(specLine(cur))}</p><p class="big">${both(curT.total)}</p>
    <div class="row"><button class="acc" id="qOne">عرض سعر مفصّل PDF</button><button class="ghost" id="qSet">اعتمد هالسعر للمشروع</button><button class="ghost" id="qWa">ابعت للزبون واتساب</button></div></div>
  <h3 style="margin:18px 0 8px">٣ خيارات للزبون</h3><div class="tiers">${tiers.map(x=>`<div class="tier t-${x.k}"><h4>${TIERN[x.k]}</h4><p class="big">${usd(x.t.total)}</p><p class="small mute">${syp(x.t.total)}</p>
    <ul class="small"><li>ألواح ${fu(x.r.pvReal/1000,2,'kWp')} (${x.r.np} × ${esc(x.r.pan?.name||'')})</li><li>إنفرتر ${x.r.inv?esc(x.r.inv.name):'—'}</li><li>بطاريات ${x.r.bat?`${fu(x.r.bankWh/1000,1,'kWh')} ${BATT[x.r.bat.type].n}`:'—'}</li></ul>
    ${x.r.warn.length?`<p class="small warn">⚠️ ${x.r.warn.length} ملاحظة</p>`:''}<button class="sm ghost" data-ap="${x.k}">اعتمد هالخيار</button></div>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="acc" id="qThree">عرض سعر بـ٣ خيارات PDF</button></div>
  <p class="small mute">«اعتمد» بيحط القطع بتصميم المشروع وبيسجّل السعر كسعر الاتفاق (بيبيّن بالدفعات والديون).</p>`;
  $('#qSet').onclick=()=>{pr.price=r2(curT.total);if(pr.status==='survey')pr.status='quote';rerender(pr);toast('تسجّل السعر: '+usd(pr.price))};
  $$('[data-ap]').forEach(b=>b.onclick=()=>{const x=tiers.find(t=>t.k===b.dataset.ap);Object.assign(pr.design,{battType:x.dd.battType,panelId:x.r.pan?.id||'',invId:x.r.inv?.id||'',battId:x.r.bat?.id||'',strCfg:''});delete pr.bom;pr.price=r2(x.t.total);pr.tier=x.k;if(pr.status==='survey'||pr.status==='quote')pr.status='approved';rerender(pr);toast('اعتمدت الخيار '+TIERN[x.k])});
  $('#qWa').onclick=()=>{const c=D.clients[pr.clientId];shareText(fillMsg(P().msgs.find(m=>m.id==='quote')?.t||'',pr,{مبلغ:usd(curT.total).replace(/[\u2066\u2069]/g,'')}),c?.phone)};
  $('#qOne').onclick=async e=>{e.target.disabled=true;try{await quotePdf(pr,[{k:'',r:cur,L:curL,t:curT}],true)}catch(er){toast(er.message)}e.target.disabled=false};
  $('#qThree').onclick=async e=>{e.target.disabled=true;try{await quotePdf(pr,tiers,false)}catch(er){toast(er.message)}e.target.disabled=false}};
const specLine=r=>`ألواح ${fu(r.pvReal/1000,2,'kWp')} · إنفرتر ${r.inv?fx(num(r.inv.kw)/1000,1)+'kW':'—'} · بطاريات ${r.bat?fx(r.bankWh/1000,1)+' kWh '+BATT[r.bat.type].n:'—'}`.replace(/[\u2066\u2069]/g,'');
async function docHead(title,pr){const p=P(),lu=await logoURL(),c=D.clients[pr?.clientId];
  return `<div class="ph"><div class="phl">${lu?`<img src="${lu}" class="plogo">`:'<div class="psun">☀</div>'}<div><b>${esc(p.eng)}</b><br><span>${esc(p.company)}</span>${p.phone?`<br><span dir="ltr">${esc(p.phone)}</span>`:''}</div></div>
  <div class="phr"><h2>${esc(title)}</h2><span>${fmtD(today())}${pr?` · مشروع #${pr.no}`:''}</span></div></div>
  ${c?`<div class="pcl"><b>السيد/ة:</b> ${esc(c.name)} ${c.phone?`· <span dir="ltr">${esc(c.phone)}</span>`:''} ${c.city||c.address?`· ${esc([c.city,c.address].filter(Boolean).join('، '))}`:''}</div>`:''}`}
const pdfFoot=()=>{const p=P();return `<div class="pf">${esc(p.eng)} · ${esc(p.company)}${p.address?' · '+esc(p.address):''}${p.phone?` · <span dir="ltr">${esc(p.phone)}</span>`:''}</div>`};
async function quotePdf(pr,list,detailed){const p=P(),rate=p.rate?.syp;
  const pages=[];let h=await docHead(detailed?'عرض سعر منظومة طاقة شمسية':'عرض سعر — ٣ خيارات',pr);
  const ls=list[0].r.ls;
  h+=`<p class="pint">بناءً على دراسة أحمال المكان (استهلاك يومي ${fu(ls.total/1000,1,'kWh')}، منها ${fu(ls.night/1000,1,'kWh')} بالليل، وحمل أعظمي ${fx(ls.peak)} واط)، منقدّم العرض التالي:</p>`;
  if(detailed){const x=list[0];h+=specTable(x.r)+`<table class="pt"><thead><tr><th>البند</th><th>الكمية</th><th>الكفالة</th><th>السعر</th></tr></thead><tbody>${x.L.map(l=>{const pp=part(l.ref);return `<tr><td>${esc(l.name)}</td><td>${l.q} ${esc(l.unit)}</td><td>${pp?.warrantyY?pp.warrantyY+' سنة':''}</td><td>${usd(l.q*l.price*(1+x.t.margin/100))}</td></tr>`}).join('')}</tbody>
    <tfoot><tr class="tot"><th colspan="3">المجموع</th><td>${usd(x.t.total)}${rate?`<br><small>≈ ${syp(x.t.total)}</small>`:''}</td></tr></tfoot></table>`}
  else h+=`<table class="pt tiers3"><thead><tr><th></th>${list.map(x=>`<th>${TIERN[x.k]}</th>`).join('')}</tr></thead><tbody>
    <tr><th>الألواح</th>${list.map(x=>`<td>${fu(x.r.pvReal/1000,2,'kWp')}<br><small>${x.r.np} × ${esc(x.r.pan?.name||'')}</small></td>`).join('')}</tr>
    <tr><th>الإنفرتر</th>${list.map(x=>`<td>${x.r.inv?esc(x.r.inv.name):'—'}</td>`).join('')}</tr>
    <tr><th>البطاريات</th>${list.map(x=>`<td>${x.r.bat?`${fu(x.r.bankWh/1000,1,'kWh')}<br><small>${x.r.bs*x.r.bp} × ${esc(x.r.bat.name)}</small>`:'—'}</td>`).join('')}</tr>
    <tr><th>عمر البطارية التقريبي</th>${list.map(x=>`<td>${x.r.bat?.type==='lifepo4'?'8–10 سنين':'2–4 سنين'}</td>`).join('')}</tr>
    <tr><th>الحمايات والتمديدات والتركيب</th>${list.map(()=>'<td>✓ كاملة</td>').join('')}</tr>
    <tr class="tot"><th>السعر</th>${list.map(x=>`<td>${usd(x.t.total)}${rate?`<br><small>≈ ${syp(x.t.total)}</small>`:''}</td>`).join('')}</tr></tbody></table>`;
  h+=`<div class="pterms"><p><b>الكفالة:</b> ${esc(p.warranty)}</p><p><b>الدفع:</b> ${esc(p.payTerms)}</p><p><b>صلاحية العرض:</b> ${p.validity} أيام من تاريخه${rate?`، على سعر صرف ${sypN(rate)} ل.س للدولار`:''}.</p></div>
  <div class="psig"><div>توقيع المهندس<br><br>${esc(p.eng)}</div><div>موافقة الزبون<br><br>.....................</div></div>`+pdfFoot();
  pages.push(h);await pagesPdf(pages,`Quote-${pr.no}${detailed?'':'-3'}.pdf`)}

/* 10 savings */
T.save=(pr,el)=>{const s=pr.save=pr.save||{mode:'amps',cur:'usd',cover:100},d=pr.design,r=design(d),cost=num(pr.price)||bomTotals(pr.bom||bom(d,r),P().margin).total,sv=savings(s,cost,r);
  const rate=P().rate?.syp;const cum=Array.from({length:11},(_,y)=>sv.save*12*y-cost-(sv.battRep&&y>=3?sv.battRep*Math.floor(y/3):0));
  el.innerHTML=`<div class="grid g2x"><div class="card"><h3>شو بيدفع الزبون هلق؟</h3><div class="grid" style="gap:10px">
    ${fld('مصدر الكهربا الحالي',`<select id="sM">${opts([['amps','اشتراك أمبيرات'],['gen','مولدة خاصة'],['grid','فاتورة كهربا']],s.mode)}</select>`)}
    ${fld('العملة اللي بتدخّل فيها',`<select id="sC">${opts([['usd','دولار'],['syp','ليرة سورية']],s.cur)}</select>`,s.cur==='syp'&&!rate?'<span class="warn">لازم سعر الصرف بالإعدادات</span>':'')}
    ${s.mode==='amps'?`<div class="fgrid">${fld('عدد الأمبيرات',ninp('sA',s.amps))}${fld('سعر الأمبير بالأسبوع',ninp('sAp',s.ampPrice))}</div>`:''}
    ${s.mode==='gen'?`<div class="fgrid">${fld('ليترات مازوت/بنزين باليوم',ninp('sL',s.liters))}${fld('سعر الليتر',ninp('sF',s.fuel))}${fld('صيانة المولدة بالشهر',ninp('sGm',s.genMaint))}</div>`:''}
    ${s.mode==='grid'?fld('الفاتورة بالشهر',ninp('sB',s.bill)):''}
    ${fld('قديش المنظومة رح تغطي من هالمصروف ٪',ninp('sCv',s.cover))}</div></div>
    <div class="grid" style="gap:12px;align-content:start"><div class="tiles">${[['المصروف الحالي بالشهر',usd(sv.monthly)],['التوفير بالشهر',usd(sv.save)],['سعر المنظومة',usd(cost)],['بيرجع حقها بعد',isFinite(sv.months)?`${fx(sv.months,1)} شهر`:'—']].map(([a,b])=>`<div class="tile"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <div class="card"><h4 style="margin-top:0">صافي الربح التراكمي للزبون (بالسنين)</h4>${lineChart(cum)}<p class="small mute">${sv.battRep?`محسوب تبديل البطاريات (${usd(sv.battRep)}) كل ٣ سنين لأنها مو ليثيوم.`:'البطاريات ليثيوم، عمرها الطويل محسوب.'} بعد ٥ سنين: <b>${usd(sv.y5)}</b> · بعد ١٠ سنين: <b>${usd(sv.y10)}</b></p></div></div></div>`;
  const ch=(id,k,f=num)=>$('#'+id)&&($('#'+id).onchange=e=>{s[k]=f(e.target.value);rerender(pr)});
  ch('sM','mode',v=>v);ch('sC','cur',v=>v);ch('sA','amps');ch('sAp','ampPrice');ch('sL','liters');ch('sF','fuel');ch('sGm','genMaint');ch('sB','bill');ch('sCv','cover',v=>clamp(num(v),0,100))};
function lineChart(v){const W=720,H=220,pl=64,pb=26,mn=Math.min(0,...v),mx=Math.max(1,...v),sy=y=>10+(mx-y)/(mx-mn)*(H-pb-10),sx=i=>pl+i*(W-pl-14)/(v.length-1);
  const pts=v.map((y,i)=>`${sx(i)},${sy(y)}`).join(' ');
  return `<div class="chartw"><svg viewBox="0 0 ${W} ${H}" class="bar" role="img" aria-label="صافي الربح التراكمي">
  ${[mn,(mn+mx)/2,mx,0].map(t=>`<line x1="${pl}" x2="${W}" y1="${sy(t)}" y2="${sy(t)}" class="${t===0?'zl':'gl'}"/><text x="${pl-6}" y="${sy(t)+4}" text-anchor="end" class="ax">${usd(Math.round(t))}</text>`).join('')}
  <polyline points="${pts}" class="ln"/>${v.map((y,i)=>`<g class="bg"><circle cx="${sx(i)}" cy="${sy(y)}" r="5" class="pt0"/><circle cx="${sx(i)}" cy="${sy(y)}" r="14" class="hit"/><title>سنة ${i}: ${usd(y).replace(/[\u2066\u2069]/g,'')}</title></g><text x="${sx(i)}" y="${H-6}" text-anchor="middle" class="ax">${i}</text>`).join('')}</svg></div>`}

/* 11 handover */
T.handover=(pr,el)=>{const p=P(),ch=pr.checks=pr.checks||{},rd=pr.readings=pr.readings||{},r=design(pr.design);pr.serials=pr.serials||[];
  const inStock=Object.values(D.stock).filter(s=>(s.serials||[]).length);
  el.innerHTML=`<div class="grid g2x"><div class="card"><h3>فحص التسليم</h3>${p.checks.map((c,i)=>{const x=ch[i]||{};return `<div class="chk"><label class="ck"><input type="checkbox" data-c="${i}" ${x.ok?'checked':''}> ${esc(c)}</label>
    <div class="row"><input data-n="${i}" value="${esc(x.note||'')}" placeholder="ملاحظة" class="sm"><label class="filebtn sm">📷<input type="file" accept="image/*" capture="environment" data-ph="${i}" hidden></label>${x.photo?imgTag(x.photo,'th'):''}</div></div>`}).join('')}
    <p class="small mute">${Object.values(ch).filter(x=>x.ok).length} من ${p.checks.length} تمام. القائمة بتتعدّل من الإعدادات.</p></div>
    <div class="grid" style="gap:12px;align-content:start"><div class="card"><h3>القياسات</h3><div class="fgrid">
      ${r.cfg?Array.from({length:r.cfg.p*r.cfg.m},(_,i)=>fld(`Voc سترينغ ${i+1} (المتوقع ~${fu(num(r.pan.voc)*r.cfg.s,'V')})`,ninp('rv'+i,rd['v'+i]))).join(''):''}
      ${fld('فولت البطارية',ninp('rbat',rd.bat))}${fld('مقاومة التأريض (أوم)',ninp('rearth',rd.earth))}${fld('تاريخ التركيب',`<input type="date" id="rdate" value="${esc(pr.installDate||'')}">`)}</div></div>
    <div class="card"><h3>القطع المركّبة (سيريالات وكفالات)</h3>${pr.serials.length?`<ul class="list">${pr.serials.map((s,i)=>`<li><b>${esc(s.name)}</b> <span dir="ltr" class="chip">${esc(s.sn)}</span> كفالة ${s.wy||0} سنة<button class="sm ghost" data-rs="${i}" style="margin-inline-start:auto">✕</button></li>`).join('')}</ul>`:'<p class="mute small">لسّا ما في.</p>'}
      ${inStock.length?`<div class="row"><select id="snI">${opts(inStock.map(s=>[s.id,`${s.name} (${s.serials.length})`]))}</select><button class="sm" id="snPick">اختار سيريال من المخزون</button></div>`:'<p class="small mute">ضيف السيريالات بـ<a href="#stock">المخزون</a> لتختارها هون.</p>'}
      <div class="row" style="margin-top:6px"><input id="snN" placeholder="أو اكتب: اسم القطعة" style="flex:2"><input id="snS" placeholder="السيريال" dir="ltr" style="flex:1"><input id="snW" placeholder="كفالة (سنين)" inputmode="decimal" style="width:110px"><button class="sm ghost" id="snAdd">ضيف</button></div></div>
    <button class="acc" id="hoPdf">تقرير التسليم PDF</button></div></div>`;
  fillImgs(el);
  $$('[data-c]').forEach(i=>i.onchange=()=>{(ch[i.dataset.c]??={}).ok=i.checked;saveProj(pr)});
  $$('[data-n]').forEach(i=>i.onchange=()=>{(ch[i.dataset.n]??={}).note=i.value;saveProj(pr)});
  $$('[data-ph]').forEach(i=>i.onchange=async()=>{const f=i.files[0];if(!f)return;toast('عم يحفظ الصورة…');(ch[i.dataset.ph]??={}).photo=await storeBlob(await shrinkImg(f,1400));rerender(pr)});
  $$('[id^=rv]').forEach(i=>i.onchange=()=>{rd['v'+i.id.slice(2)]=num(i.value);saveProj(pr)});
  $('#rbat').onchange=e=>{rd.bat=num(e.target.value);saveProj(pr)};$('#rearth').onchange=e=>{rd.earth=num(e.target.value);saveProj(pr)};
  $('#rdate').onchange=e=>{pr.installDate=e.target.value;saveProj(pr)};
  $$('[data-rs]').forEach(b=>b.onclick=()=>{const s=pr.serials.splice(+b.dataset.rs,1)[0];if(s?.stockId&&D.stock[s.stockId]){const st=D.stock[s.stockId];st.serials=(st.serials||[]).concat(s.sn);st.qty=num(st.qty)+1;put('stock',st.id,st)}rerender(pr)});
  $('#snPick')?.addEventListener('click',async()=>{const st=D.stock[$('#snI').value];if(!st)return;
    const sn=await modal('اختار السيريال',`<select id="snX">${opts(st.serials)}</select>`,[['ركّب',()=>$('#snX').value,'acc'],['إلغاء',false,'ghost']]);if(!sn)return;
    st.serials=st.serials.filter(x=>x!==sn);st.qty=Math.max(0,num(st.qty)-1);put('stock',st.id,st);
    pr.serials.push({name:st.name,sn,wy:num(part(st.partId)?.warrantyY)||num(st.wy)||0,stockId:st.id,partId:st.partId||''});rerender(pr)});
  $('#snAdd').onclick=()=>{const n=$('#snN').value.trim(),s=$('#snS').value.trim();if(!n||!s)return toast('اكتب الاسم والسيريال');pr.serials.push({name:n,sn:s,wy:num($('#snW').value)});rerender(pr)};
  $('#hoPdf').onclick=async e=>{e.target.disabled=true;try{await handoverPdf(pr,r)}catch(er){toast(er.message)}e.target.disabled=false}};
async function handoverPdf(pr,r){const p=P(),ch=pr.checks||{},rd=pr.readings||{};const photos=[];
  for(const [i,x] of Object.entries(ch))if(x.photo){const u=await urlOf(x.photo);if(u)photos.push([p.checks[i],u])}
  let h=await docHead('تقرير تسليم منظومة',pr)+specTable(r)+`<table class="pt"><thead><tr><th>الفحص</th><th>الحالة</th><th>ملاحظة</th></tr></thead><tbody>${p.checks.map((c,i)=>`<tr><td>${esc(c)}</td><td>${ch[i]?.ok?'✓':'—'}</td><td>${esc(ch[i]?.note||'')}</td></tr>`).join('')}</tbody></table>
  <table class="pt"><tbody>${Object.entries(rd).filter(([k])=>k.startsWith('v')).map(([k,v])=>`<tr><th>Voc سترينغ ${+k.slice(1)+1}</th><td>${fu(v,1,"V")}</td></tr>`).join('')}${rd.bat?`<tr><th>فولت البطارية</th><td>${fu(rd.bat,1,"V")}</td></tr>`:''}${rd.earth?`<tr><th>مقاومة التأريض</th><td>${fu(rd.earth,1,"Ω")}</td></tr>`:''}<tr><th>تاريخ التركيب</th><td>${fmtD(pr.installDate||today())}</td></tr></tbody></table>
  ${(pr.serials||[]).length?`<table class="pt"><thead><tr><th>القطعة</th><th>السيريال</th><th>الكفالة لغاية</th></tr></thead><tbody>${pr.serials.map(s=>`<tr><td>${esc(s.name)}</td><td dir="ltr">${esc(s.sn)}</td><td>${s.wy?fmtD(addDays(pr.installDate||today(),Math.round(s.wy*365))):'—'}</td></tr>`).join('')}</tbody></table>`:''}
  <div class="psig"><div>المهندس<br><br>${esc(p.eng)}</div><div>استلمت المنظومة بحالة سليمة<br><br>.....................</div></div>`+pdfFoot();
  const pages=[h];if(photos.length){for(let i=0;i<photos.length;i+=4)pages.push(await docHead('صور التركيب',pr)+`<div class="pgrid">${photos.slice(i,i+4).map(([c,u])=>`<figure><img src="${u}"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>`+pdfFoot())}
  await pagesPdf(pages,`Handover-${pr.no}.pdf`)}

/* 12 payments, tasks, jobs, notes, photos */
T.track=(pr,el)=>{const price=num(pr.price),paid=projPaid(pr),spent=projSpent(pr),r=design(pr.design),cost=bomTotals(pr.bom||bom(pr.design,r),0).cost;
  const pays=Object.values(D.money).filter(m=>m.projectId===pr.id).sort((a,b)=>a.date.localeCompare(b.date));const jobs=Object.values(D.jobs).filter(j=>j.projectId===pr.id).sort((a,b)=>a.date.localeCompare(b.date));
  pr.tasks=pr.tasks||[];pr.photos=pr.photos||[];
  el.innerHTML=`<div class="tiles">${[['سعر الاتفاق',price?usd(price):'—'],['المدفوع',usd(paid)],['الباقي',usd(Math.max(0,price-paid))],['ربح تقريبي',price?usd(price-cost-spent):'—']].map(([a,b],i)=>`<div class="tile ${i===2&&price-paid>0?'neg':''}"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
  <div class="grid g2" style="margin-top:14px"><div class="card"><h3>الدفعات والمصاريف</h3><div class="row"><label class="inl">سعر الاتفاق $ ${ninp('tPr',price||'')}</label></div>
    ${pays.length?`<ul class="list" style="margin-top:8px">${pays.map(m=>`<li><span class="chip ${m.type==='in'?'pos':'neg'}">${m.type==='in'?'دفعة':'مصروف'}</span> ${usd(m.amount)} · ${fmtD(m.date)} <span class="mute small">${esc(m.note||m.cat||'')}</span><button class="sm ghost" data-dm="${m.id}" style="margin-inline-start:auto">✕</button></li>`).join('')}</ul>`:'<p class="mute small">لسّا ما في.</p>'}
    <div class="row"><button class="sm acc" id="tPay">+ دفعة من الزبون</button><button class="sm ghost" id="tExp">+ مصروف عالمشروع</button>${price-paid>0&&D.clients[pr.clientId]?.phone?'<button class="sm ghost" id="tRem">ذكّر الزبون بالدفعة</button>':''}</div></div>
    <div class="card"><h3>المهام</h3><ul class="list">${pr.tasks.map((t,i)=>`<li><label class="ck"><input type="checkbox" data-tk="${i}" ${t.done?'checked':''}> <span class="${t.done?'mute strike':''}">${esc(t.t)}</span></label>${t.date?`<span class="chip">${fmtD(t.date)}</span>`:''}<button class="sm ghost" data-td="${i}" style="margin-inline-start:auto">✕</button></li>`).join('')}</ul>
    <div class="row"><input id="tkT" placeholder="مهمة جديدة" style="flex:1"><input type="date" id="tkD" style="width:auto"><button class="sm" id="tkA">ضيف</button></div>
    <h4>مواعيد الفنيين</h4>${jobs.length?`<ul class="list">${jobs.map(j=>`<li>${fmtD(j.date)} · ${esc(j.kind)} · ${esc(techName(j.techId))} ${j.done?'✓':''}</li>`).join('')}</ul>`:'<p class="small mute">ما في.</p>'}<button class="sm ghost" id="tJob">+ موعد بجدول الفنيين</button></div>
    <div class="card"><h3>ملاحظات</h3><textarea id="tNo">${esc(pr.notes||'')}</textarea></div>
    <div class="card"><h3>صور الموقع</h3><div class="thumbs">${pr.photos.map((ph,i)=>`<div class="thw">${imgTag(ph,'th')}<button class="sm ghost" data-pd="${i}" aria-label="حذف">✕</button></div>`).join('')}</div><label class="filebtn sm">+ صور<input type="file" accept="image/*" multiple id="tPh" hidden></label></div></div>`;
  fillImgs(el);
  $('#tPr').onchange=e=>{pr.price=num(e.target.value);rerender(pr)};
  const addMoney=async type=>{const v=await moneyForm(type,{projectId:pr.id});if(v)rerender(pr)};
  $('#tPay').onclick=()=>addMoney('in');$('#tExp').onclick=()=>addMoney('out');
  $('#tRem')?.addEventListener('click',()=>shareText(fillMsg(P().msgs.find(m=>m.id==='pay')?.t||'',pr,{باقي:usd(price-paid).replace(/[\u2066\u2069]/g,'')}),D.clients[pr.clientId]?.phone));
  $$('[data-dm]').forEach(b=>b.onclick=async()=>{if(await confirmBox('حذف','تحذف هالحركة؟')){put('money',b.dataset.dm,null);rerender(pr)}});
  $$('[data-tk]').forEach(i=>i.onchange=()=>{pr.tasks[+i.dataset.tk].done=i.checked;rerender(pr)});$$('[data-td]').forEach(b=>b.onclick=()=>{pr.tasks.splice(+b.dataset.td,1);rerender(pr)});
  $('#tkA').onclick=()=>{const t=$('#tkT').value.trim();if(!t)return;pr.tasks.push({t,date:$('#tkD').value,done:false});rerender(pr)};
  $('#tJob').onclick=async()=>{if(await jobForm({projectId:pr.id}))rerender(pr)};
  $('#tNo').onchange=e=>{pr.notes=e.target.value;saveProj(pr)};
  $('#tPh').onchange=async e=>{toast('عم يحفظ الصور…');for(const f of e.target.files)pr.photos.push(await storeBlob(await shrinkImg(f)));rerender(pr)};
  $$('[data-pd]').forEach(b=>b.onclick=()=>{pr.photos.splice(+b.dataset.pd,1);rerender(pr)})};
