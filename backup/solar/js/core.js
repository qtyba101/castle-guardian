/* Solar engineer app — core: utils, storage, settings, AI, exchange rate, files, navigation */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>ymd(new Date());
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const daysTo=s=>Math.round((pd(s)-pd(today()))/864e5);
const MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const MONS=['ك٢','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','ت١','ت٢','ك١'];
const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const fmtD=s=>{if(!s)return '';const d=pd(s);return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`};
const num=v=>{const n=parseFloat(String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫]/g,'.').replace(/,/g,''));return isFinite(n)?n:0};
const r1=n=>Math.round(n*10)/10,r2=n=>Math.round(n*100)/100;
const fx=(n,d=0)=>'\u2066'+Number(n||0).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:0})+'\u2069';
const fu=(...a)=>{const u=a.pop();return '\u2066'+Number(a[0]||0).toLocaleString('en-US',{maximumFractionDigits:a[1]||0})+' '+u+'\u2069'};
const usd=n=>{n=r2(n||0);return '\u2066'+(n<0?'-':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+'\u2069'};
const sypN=n=>Math.round(n).toLocaleString('en-US');
function syp(nUsd){const r=P().rate;if(!r?.syp)return '';return '\u2066'+sypN(nUsd*r.syp)+'\u2069 ل.س'}
const both=n=>{const s=syp(n);return s?`${usd(n)} <span class="mute small">≈ ${s}</span>`:usd(n)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const telOf=p=>String(p||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d+]/g,'').replace(/^00/,'+').replace(/^0(9\d{8})$/,'+963$1').replace(/^(9\d{8})$/,'+963$1');

/* ---------- storage: claude db (per-user, private) + local copy ---------- */
const LS='solar-ik-v1';
const D={clients:{},projects:{},parts:{},stock:{},money:{},jobs:{},meta:{}};
try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o)for(const k in D)D[k]=o[k]||{}}catch(e){}
let db=null,base='';
const lsSave=()=>{try{localStorage.setItem(LS,JSON.stringify(D))}catch(e){console.warn('local save failed',e)}};
const wq=[];let wbusy=false;
function put(c,id,v){if(v==null)delete D[c][id];else D[c][id]=v;lsSave();if(db){wq.push([c,id,v]);pump()}}
async function pump(){if(wbusy)return;wbusy=true;setSync('saving');let bad=false;
  while(wq.length){const[c,id,v]=wq.shift();if(wq.some(w=>w[0]===c&&w[1]===id))continue;
    try{const r=db.doc(`${base}${c}/${id}`);v==null?await r.delete():await r.set(v)}catch(e){console.warn(e);bad=true}}
  wbusy=false;setSync(bad?'err':'ok')}
function setSync(s){const e=$('#sync');if(e)e.textContent={ok:'محفوظ بحسابك ✓',saving:'عم يحفظ…',err:'تعذّر الحفظ بالحساب، محفوظ على الجهاز',local:'محفوظ على هذا الجهاز'}[s]}
async function connect(){
  return;
  try{const[dbx,u]=await Promise.all([c.use('db'),c.use('user')]);if(!dbx||!u)return;const id=await u.id();if(!id)return;
    const b=`data/users/${id}/lists/`,cols=Object.keys(D);
    const res=await Promise.race([Promise.all(cols.map(k=>dbx.collection(b+k).get())),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),10000))]);
    db=dbx;base=b;const up=[];
    cols.forEach((k,i)=>{const snap=res[i],docs=snap.docs||[];
      if(docs.length){const o={};docs.forEach(d=>{const v=d.data();o[v.id||d.id]=v});
        for(const lid in D[k])if(!o[lid])up.push([k,lid,D[k][lid]]);
        D[k]={...o,...Object.fromEntries(up.filter(u=>u[0]===k).map(u=>[u[1],u[2]]))}}
      else if(!snap.metadata?.fromCache)for(const lid in D[k])up.push([k,lid,D[k][lid]])});
    lsSave();up.forEach(([k,i,v])=>wq.push([k,i,v]));pump();setSync('ok');seedParts();render()}
  catch(e){console.warn(e);setSync('local')}}

/* ---------- settings ---------- */
const MISC_DEF=[
  ['mount','قاعدة/ستراكتشر لكل لوح','لوح',18],['pvcable','كابل سولار DC (متر)','م',0.9],['mc4','زوج كونيكتر MC4','زوج',1.5],
  ['dcbrk','قاطع DC للألواح','قطعة',14],['dcspd','حماية صواعق DC (SPD)','قطعة',22],['sfuse','فيوز سترينغ مع حامل','قطعة',5],
  ['battcable','كابل بطارية (متر، حسب المقطع)','م',4],['lug','كبّاس/لَغ نحاس','قطعة',1],['battbrk','قاطع/فيوز بطارية','قطعة',28],
  ['acbrk','قاطع AC','قطعة',8],['acspd','حماية صواعق AC','قطعة',18],['ats','مفتاح تحويل (ATS) / تبديل','قطعة',35],
  ['earth','قضيب تأريض مع كابل','طقم',25],['box','علبة حمايات','قطعة',20],['conduit','بوري/قسطل وملحقات','مقطوعة',15],['acc','براغي وربطات وتنقيات','مقطوعة',10]];
const CHECK_DEF=['الألواح مربوطة والقواعد مشدودة','اتجاه وميلان الألواح صحيح','قياس Voc لكل سترينغ مطابق للحساب','قطبية DC صحيحة قبل الوصل','الكابلات مثبتة ومحمية من الشمس','الكونيكترات MC4 مكبوسة صح','قواطع وفيوزات DC بالقيم الصحيحة','حماية الصواعق DC و AC مركبة','التأريض موصول ومقاسه مقبول','وصلات البطاريات مشدودة ومعزولة','إعدادات الإنفرتر (نوع البطارية، الشحن، الأولوية)','تجربة تشغيل الأحمال الكبيرة (مضخة، براد…)','تجربة القطع والرجعة للكهربا','تنظيف الموقع وتسليم الزبون شرح الاستخدام'];
const MSG_DEF=[
  {id:'quote',n:'إرسال عرض السعر',t:'مرحباً {اسم}،\nحضّرنالك عرض سعر لمنظومة طاقة شمسية {قدرة} مع {بطارية}.\nالمبلغ الإجمالي: {مبلغ}.\nأي سؤال أنا جاهز.\n{مهندس}'},
  {id:'maint',n:'تذكير صيانة',t:'مرحباً {اسم}،\nصار وقت صيانة منظومتك الشمسية ({صيانة}). بتناسبك زيارة هالأسبوع؟\n{مهندس}'},
  {id:'pay',n:'تذكير بدفعة',t:'مرحباً {اسم}،\nتذكير لطيف: باقي عليك {باقي} من مشروع المنظومة. شكراً لتعاونك.\n{مهندس}'},
  {id:'done',n:'تم التركيب',t:'مرحباً {اسم}،\nالحمد لله خلصنا تركيب منظومتك {قدرة}. الكفالة مسجّلة من تاريخ {تاريخ}.\nإذا صار أي شي احكيني.\n{مهندس}'},
  {id:'visit',n:'موعد زيارة',t:'مرحباً {اسم}،\nموعدنا للكشف/التركيب يوم {موعد}. منكون عندك إن شاء الله.\n{مهندس}'}];
const DEFS={id:'settings',eng:'م. إبراهيم الكوسى',company:'أنظمة الطاقة الشمسية',phone:'',address:'',city:'دمشق',logo:null,theme:'auto',
  rate:{syp:0,date:'',src:''},rateAuto:false,margin:15,labourKw:60,labourMin:80,transport:30,pr:0.75,validity:7,
  payTerms:'٥٠٪ دفعة أولى عند الموافقة، والباقي عند التسليم.',warranty:'كفالة التركيب سنة كاملة. كفالة القطع حسب كفالة الشركة المصنّعة لكل قطعة (مذكورة بالجدول).',
  misc:Object.fromEntries(MISC_DEF.map(m=>[m[0],m[3]])),checks:CHECK_DEF,msgs:MSG_DEF,techs:[{id:'t1',n:'الفني ١'}],
  maintPlan:[{k:'clean',n:'تنظيف الألواح',days:45},{k:'batt',n:'فحص البطاريات والوصلات',days:90},{k:'bolts',n:'شد البراغي وفحص الحمايات',days:180}]};
const P=()=>({...DEFS,...(D.meta.settings||{})});
const setP=o=>put('meta','settings',{...P(),...o});
function applyTheme(){const t=P().theme;if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t}

/* ---------- UI helpers ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3000)}
function modal(title,html,btns,wide){$('#mT').textContent=title;$('#mB').innerHTML=html;$('#mR').innerHTML='';$('#modal .mbox').classList.toggle('wide',!!wide);
  return new Promise(res=>{(btns||[['تمام',true]]).forEach(([t,v,cls])=>{const b=document.createElement('button');b.textContent=t;if(cls)b.className=cls;
    b.onclick=()=>{const r=typeof v==='function'?v():v;if(r===false)return;$('#modal').hidden=true;res(r)};$('#mR').appendChild(b)});
    $('#modal').hidden=false;setTimeout(()=>($('#mB').querySelector('input,textarea,select')||$('#mR button'))?.focus(),30)})}
const confirmBox=(t,msg)=>modal(t,`<p>${esc(msg)}</p>`,[['نعم',true,'acc'],['لا',false,'ghost']]);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden){$('#modal').hidden=true}});
const busy=t=>`<div class="busy"><div class="spin"></div>${esc(t)}</div>`;
const opts=(list,sel)=>list.map(x=>{const[v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(l)}</option>`}).join('');
const fld=(lab,html,hint)=>`<label>${lab}${html}${hint?`<small class="mute">${hint}</small>`:''}</label>`;
const ninp=(id,v,step='any',extra='')=>`<input id="${id}" type="text" inputmode="decimal" value="${esc(v??'')}" ${extra}>`;
// markdown-ish → safe html (for AI answers)
function md(t){let h=esc(t||'');h=h.replace(/^### (.*)$/gm,'<h4>$1</h4>').replace(/^## (.*)$/gm,'<h3>$1</h3>').replace(/^# (.*)$/gm,'<h3>$1</h3>')
  .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^\s*[-*•] (.*)$/gm,'<li>$1</li>').replace(/(<li>.*<\/li>\n?)+/g,m=>`<ul>${m}</ul>`)
  .replace(/^\|(.+)\|\s*$/gm,(m,r)=>/^[\s|:-]+$/.test(r)?'':`<tr>${r.split('|').map(c=>`<td>${c.trim()}</td>`).join('')}</tr>`).replace(/(<tr>.*<\/tr>\n?)+/g,m=>`<div class="tbl"><table>${m}</table></div>`)
  .replace(/\n{2,}/g,'<br><br>').replace(/\n/g,'<br>');return h}

/* ---------- AI (Claude via sample) ---------- */
let AI=null,AIimg=false,AIweb=false;
(async()=>{if(document.readyState==='loading')await new Promise(r=>addEventListener('DOMContentLoaded',r,{once:true}));render();autoRate()})();
async function ask(prompt,{json=false,images=[],tier='default',onText,web=false,system}={}){
  if(!AI)throw new Error('الذكاء الاصطناعي مو متاح هون. افتح التطبيق من Claude وسجّل دخول.');
  const o={modelTier:tier};if(images.length)o.images=images;if(onText)o.onText=onText;if(web&&AIweb)o.webSearch=true;if(system)o.system=system;
  try{if(json)return await AI.json(prompt,o);const r=await AI(prompt,o);return r.text}
  catch(e){if(e?.code==='not_granted')throw new Error('لازم توافق على استخدام Claude بالتطبيق أول مرة.');if(e?.code==='rate_limited')throw new Error('وصلت للحد المسموح هلق، جرّب بعد شوي.');throw new Error(e?.message||'صار خطأ بالاتصال مع Claude')}}
const fileToB64=f=>new Promise((r,j)=>{const fr=new FileReader();fr.onload=()=>r({data:String(fr.result).split(',')[1],mediaType:f.type||'image/jpeg'});fr.onerror=j;fr.readAsDataURL(f)});
async function shrinkImg(file,max=1600){const u=URL.createObjectURL(file);try{const i=await loadImg(u),k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.86));return b}finally{URL.revokeObjectURL(u)}}

/* ---------- exchange rate (USD → SYP) ---------- */
let rateBusy=false;
async function fetchRate(silent){
  if(rateBusy)return;rateBusy=true;if(!silent)toast('عم جيب سعر الدولار اليوم…');
  try{const q=`ابحث عن سعر صرف الدولار الأمريكي مقابل الليرة السورية في السوق (سعر المبيع في دمشق) لتاريخ اليوم ${today()} من مواقع متابعة سعر الليرة.
انتبه: سوريا أصدرت ليرة جديدة بحذف صفرين. أعطني السعر بالليرة المتداولة حالياً واذكر هل هي الجديدة أم القديمة.
أرجع JSON فقط: {"syp": رقم سعر مبيع الدولار, "currency":"new" أو "old", "date":"YYYY-MM-DD", "source":"اسم الموقع"}`;
    const r=await ask(q,{json:true,web:true,tier:'quick'});
    const v=num(r?.syp);if(!v||v<=0)throw new Error('ما لقيت سعر واضح');
    setP({rate:{syp:v,date:r.date||today(),src:String(r.source||'').slice(0,60),cur:r.currency==='old'?'old':'new',fetched:today()},rateAuto:true});
    if(!silent)toast('تحدّث السعر: 1$ = '+sypN(v)+' ل.س');render()}
  catch(e){if(!silent)toast(e.message)}finally{rateBusy=false}}
function autoRate(){const p=P();if(AI&&p.rateAuto&&p.rate?.fetched!==today())setTimeout(()=>fetchRate(true),4000)}

/* ---------- libraries & files ---------- */
const libs={};const lib=u=>libs[u]??=new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>{delete libs[u];j(new Error('تعذّر تحميل أداة'))};document.head.appendChild(s)});
const H2C='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
async function saveFile(name,blob){
  let dl=null;
  if(dl){try{await dl.save({filename:name,data:blob});toast('انحفظ الملف: '+name);return}catch(e){if(/declin|cancel/i.test(e?.code||e?.message||''))return;console.warn(e)}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},4000);toast('انحفظ الملف: '+name)}
const loadImg=url=>new Promise((r,j)=>{const i=new Image();i.decoding='async';i.onload=()=>r(i);i.onerror=()=>j(new Error('تعذّر فتح الصورة'));i.src=url});
// Render A4 pages (HTML, 794px wide each) to a PDF. Arabic text is drawn by the browser, then captured.
async function pagesPdf(pagesHtml,name){
  await Promise.all([lib(H2C),lib(JSPDF)]);await document.fonts?.ready;
  const host=document.createElement('div');host.className='phost';document.body.appendChild(host);
  try{const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
    for(let i=0;i<pagesHtml.length;i++){host.innerHTML=`<div class="a4" dir="rtl">${pagesHtml[i]}</div>`;
      await Promise.all([...host.querySelectorAll('img')].map(im=>im.complete?0:new Promise(r=>{im.onload=im.onerror=r})));
      const c=await html2canvas(host.firstElementChild,{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
      if(i)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',0,0,210,297,undefined,'FAST')}
    await saveFile(name,pdf.output('blob'))}finally{host.remove()}}
const asciiName=s=>String(s||'').replace(/[^A-Za-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);

/* ---------- photos: assets capability, local IndexedDB fallback ---------- */
const IDB={db:null,open(){return this.db??=new Promise((r,j)=>{const q=indexedDB.open('solar-files',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})},
  async put(k,v){const d=await this.open();return new Promise((r,j)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=r;t.onerror=()=>j(t.error)})},
  async get(k){const d=await this.open();return new Promise((r,j)=>{const q=d.transaction('f').objectStore('f').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})},
  async del(k){const d=await this.open();return new Promise(r=>{const t=d.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=r;t.onerror=r})}};
let ASSETS;const assetsNS=()=>ASSETS??=(async()=>{return null})();
async function storeBlob(blob){const a=await assetsNS();
  if(a){try{const r=await a.upload(blob);await IDB.put('a:'+r.id,blob).catch(()=>{});return {asset:r.id}}catch(e){console.warn('asset upload',e)}}
  const k='l:'+uid();await IDB.put(k,blob);return {local:k}}
const urlCache={};
async function urlOf(ref){const k=ref?.asset||ref?.local;if(!k)return '';if(urlCache[k])return urlCache[k];
  let b=null;if(ref.asset){b=await IDB.get('a:'+ref.asset).catch(()=>null);if(!b)return '/_blob/'+ref.asset}else b=await IDB.get(ref.local).catch(()=>null);
  return b?urlCache[k]=URL.createObjectURL(b):''}
async function fillImgs(root=document){for(const im of root.querySelectorAll('img[data-ref]')){try{const u=await urlOf(JSON.parse(im.dataset.ref));if(u)im.src=u}catch(e){}}}
const imgTag=(ref,cls='')=>ref?`<img class="${cls}" data-ref='${esc(JSON.stringify(ref))}' alt="">`:'';
async function logoURL(){const l=P().logo;return l?await urlOf(l):''}

/* ---------- navigation ---------- */
const VIEWS=[
  ['h',''],['dash','الرئيسية'],['projects','المشاريع والدراسات'],['clients','الزبائن'],['schedule','جدول الفنيين'],
  ['h','المحل'],['stock','المخزون والسيريالات'],['money','المصاريف والأرباح'],['parts','قاعدة القطع'],
  ['h','المتابعة'],['maint','الصيانة والكفالات'],['msgs','رسائل واتساب'],
  
  ['h',''],['prefs','الإعدادات']];
let view='dash',vArg=[];
function go(h){const[v,...a]=String(h||'dash').split('/');const ok=VIEWS.some(x=>x[0]===v&&v!=='h')||v==='project';
  view=ok?v:'dash';vArg=ok?a:[];const nh=view+(vArg.length?'/'+vArg.join('/'):'');if(location.hash!=='#'+nh)history.replaceState(null,'','#'+nh);
  render();$('#main').scrollTop=0;scrollTo(0,0);document.body.classList.remove('navopen')}
window.addEventListener('hashchange',()=>go(location.hash.slice(1)));
function navBadge(k){
  if(k==='maint'){const n=maintDue().filter(m=>m.days<=7).length;return n?`<i class="w">${n}</i>`:''}
  if(k==='stock'){const n=Object.values(D.stock).filter(s=>s.min&&s.qty<=s.min).length;return n?`<i class="w">${n}</i>`:''}
  if(k==='schedule'){const n=Object.values(D.jobs).filter(j=>j.date===today()&&!j.done).length;return n?`<i>${n}</i>`:''}return ''}
function nav(){const cur=view==='project'?'projects':view;$('#nav').innerHTML=VIEWS.map(([k,n])=>k==='h'?(n?`<div class="nh">${n}</div>`:'<hr>'):`<a href="#${k}" class="${k===cur?'on':''}">${n}${navBadge(k)}</a>`).join('')}
const R={};
function render(){applyTheme();nav();const vv=view==='project'?'project':view;$$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+vv));try{R[vv]?.()}catch(e){console.error(e)}}
