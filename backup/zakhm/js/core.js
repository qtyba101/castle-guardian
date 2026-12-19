/* ZAKHM — core: utils, storage, AI, export helpers, navigation */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>ymd(new Date());
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const fmtD=s=>{if(!s)return '';const d=pd(s);return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`};
const num=v=>{const n=parseFloat(String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g,''));return isFinite(n)?n:0};
const r2=n=>Math.round(n*100)/100;
const usd=n=>{n=r2(n||0);return '\u2066'+(n<0?'-':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+'\u2069'};
const sypN=n=>Math.round(n).toLocaleString('en-US');
function syp(nUsd){const r=P().rate;if(!r?.syp)return '';return sypN(nUsd*r.syp)+' ل.س'}
const both=n=>{const s=syp(n);return s?`${usd(n)} <span class="mute small">≈ ${s}</span>`:usd(n)};
const GOVS=['دمشق','ريف دمشق','حلب','حمص','حماة','اللاذقية','طرطوس','إدلب','درعا','السويداء','القنيطرة','دير الزور','الرقة','الحسكة'];
const SIZES=['S','M','L','XL','2XL','3XL'];
const ST={new:'جديد',prep:'عم يتجهّز',shipped:'انشحن',delivered:'انسلّم',returned:'رجع',cancelled:'ملغي'};
const ST_ORDER=['new','prep','shipped','delivered','returned','cancelled'];

/* ---------- storage: claude db (per-user, private) + local copy ---------- */
const LS='zakhm-v1';
const D={designs:{},products:{},orders:{},money:{},places:{},drops:{},mocks:{},meta:{}};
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
    lsSave();up.forEach(([k,i,v])=>wq.push([k,i,v]));pump();setSync('ok');render()}
  catch(e){console.warn(e);setSync('local')}}

/* ---------- settings ---------- */
const DEF_PAL=[{n:'أسود',c:'#0b0b0b'},{n:'عظمي',c:'#ece6da'},{n:'أحمر دم',c:'#b3121f'},{n:'كروم',c:'#c7c9cc'},{n:'رمادي فحمي',c:'#3a3a3d'}];
const DEFS={id:'settings',brand:'ZAKHM',letter:'B',theme:'dark',palette:DEF_PAL,
  cos:[{id:'qadmous',name:'القدموس',fees:{}},{id:'masarat',name:'مسارات',fees:{}}],
  shipPayer:'customer',low:3,nextNo:1001,rate:{syp:0,date:'',src:'',note:''},rateAuto:false,logo:null,printType:'DTF',
  shirtColors:[{n:'أسود',c:'#111111'},{n:'أبيض',c:'#f2f2ef'},{n:'رمادي',c:'#8c8f93'},{n:'كحلي',c:'#1b2233'},{n:'خمري',c:'#4a1016'}]};
const P=()=>({...DEFS,...(D.meta.settings||{})});
const setP=o=>put('meta','settings',{...P(),...o});
function applyTheme(){const t=P().theme;if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t}

/* ---------- UI helpers ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800)}
function modal(title,html,btns,wide){$('#mT').textContent=title;$('#mB').innerHTML=html;$('#mR').innerHTML='';$('#modal .mbox').classList.toggle('wide',!!wide);
  return new Promise(res=>{(btns||[['تمام',true]]).forEach(([t,v,cls])=>{const b=document.createElement('button');b.textContent=t;if(cls)b.className=cls;
    b.onclick=()=>{const r=typeof v==='function'?v():v;if(r===false)return;$('#modal').hidden=true;res(r)};$('#mR').appendChild(b)});
    $('#modal').hidden=false;setTimeout(()=>($('#mB').querySelector('input,textarea,select')||$('#mR button'))?.focus(),30)})}
const confirmBox=(t,msg)=>modal(t,`<p>${esc(msg)}</p>`,[['نعم',true,'acc'],['لا',false,'ghost']]);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden){$('#modal').hidden=true}});
const busy=t=>`<div class="busy"><div class="spin"></div>${esc(t)}</div>`;
const opts=(list,sel)=>list.map(x=>{const[v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(l)}</option>`}).join('');

/* ---------- AI (Claude via sample) ---------- */
let AI=null,AIimg=false,AIweb=false;
(async()=>{if(document.readyState==='loading')await new Promise(r=>addEventListener('DOMContentLoaded',r,{once:true}));render()})();
async function ask(prompt,{json=false,images=[],tier='default',onText,web=false}={}){
  throw new Error('هالنسخة بدون ذكاء اصطناعي.');
  const o={modelTier:tier};if(images.length)o.images=images;if(onText)o.onText=onText;if(web&&AIweb)o.webSearch=true;
  try{if(json)return await AI.json(prompt,o);const r=await AI(prompt,o);return web?r:r.text}
  catch(e){if(e?.code==='not_granted')throw new Error('لازم توافق على استخدام Claude بالتطبيق أول مرة.');if(e?.code==='rate_limited')throw new Error('وصلت للحد المسموح هلق، جرّب بعد شوي.');throw new Error(e?.message||'صار خطأ بالاتصال مع Claude')}}

/* ---------- exchange rate (USD → SYP) ---------- */
let rateBusy=false;
async function fetchRate(silent){
  if(rateBusy)return;rateBusy=true;if(!silent)toast('عم جيب سعر الدولار اليوم…');
  try{const q=`ابحث عن سعر صرف الدولار الأمريكي مقابل الليرة السورية في السوق (سعر المبيع في دمشق) لتاريخ اليوم ${today()} من مواقع متابعة سعر الليرة (مثل sp-today أو الليرة اليوم).
انتبه: سوريا أصدرت ليرة جديدة بحذف صفرين. أعطني السعر بالليرة الجديدة إذا كانت هي المتداولة، واذكر ذلك.
أرجع JSON فقط: {"syp": رقم سعر مبيع الدولار, "currency":"new" أو "old", "date":"YYYY-MM-DD", "source":"اسم الموقع", "url":"https://..."}`;
    const r=await ask(q,{json:true,web:true,tier:'quick'});
    const v=num(r?.syp);if(!v||v<=0)throw new Error('ما لقيت سعر واضح');
    setP({rate:{syp:v,date:r.date||today(),src:String(r.source||'').slice(0,60),url:/^https:\/\//.test(r.url||'')?String(r.url).slice(0,300):'',cur:r.currency==='old'?'old':'new',fetched:today()},rateAuto:true});
    if(!silent)toast('تحدّث السعر: 1$ = '+sypN(v)+' ل.س');render()}
  catch(e){if(!silent)toast(e.message)}finally{rateBusy=false}}
function autoRate(){const p=P();if(AI&&p.rateAuto&&p.rate?.fetched!==today())setTimeout(()=>fetchRate(true),4000)}

/* ---------- libraries & files ---------- */
const libs={};const lib=u=>libs[u]??=new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>{delete libs[u];j(new Error('تعذّر تحميل أداة'))};document.head.appendChild(s)});
const H2C='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  QR='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',TRACER='https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/imagetracer_v1.2.6.js',DELA='https://cdn.jsdelivr.net/npm/delaunator@5.0.1/delaunator.min.js';
async function snap(el,scale=2,bg='#ffffff'){await lib(H2C);await document.fonts?.ready;return html2canvas(el,{scale,backgroundColor:bg,useCORS:true,logging:false})}
async function saveFile(name,blob){
  let dl=null;
  if(dl){try{await dl.save({filename:name,data:blob});toast('انحفظ الملف: '+name);return}catch(e){if(/declin|cancel/i.test(e?.code||e?.message||''))return;console.warn(e)}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},4000);toast('انحفظ الملف: '+name)}
const canvasBlob=(c,type='image/png',q)=>new Promise(r=>c.toBlob(r,type,q));
// PNG with real DPI (pHYs chunk) so print software reads the true size
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xffffffff;for(const x of b)c=CRC[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
async function pngWithDpi(blob,dpi=300){
  const src=new Uint8Array(await blob.arrayBuffer()),ppm=Math.round(dpi/0.0254);
  const chunk=new Uint8Array(21),dv=new DataView(chunk.buffer);dv.setUint32(0,9);chunk.set([112,72,89,115],4);dv.setUint32(8,ppm);dv.setUint32(12,ppm);chunk[16]=1;
  dv.setUint32(17,crc32(chunk.subarray(4,17)));
  let p=8;const parts=[src.subarray(0,8)];// keep chunks, drop existing pHYs, insert ours after IHDR
  while(p<src.length){const len=new DataView(src.buffer,src.byteOffset+p).getUint32(0),type=String.fromCharCode(...src.subarray(p+4,p+8)),end=p+12+len;
    if(type!=='pHYs')parts.push(src.subarray(p,end));if(type==='IHDR')parts.push(chunk);p=end}
  return new Blob(parts,{type:'image/png'})}

/* ---------- fonts (bundled; embedded into SVG before rasterizing) ---------- */
const FONTS=[
  {f:'Unifraktur',file:'UnifrakturMaguntia-Book.ttf',l:'جوثيك كلاسيكي'},{f:'Pirata',file:'PirataOne-Regular.ttf',l:'جوثيك حاد'},
  {f:'Grenze',file:'GrenzeGotisch-VF.ttf',l:'جوثيك عريض'},{f:'MetalMania',file:'MetalMania-Regular.ttf',l:'ميتال'},
  {f:'Nosifer',file:'Nosifer-Regular.ttf',l:'سائل/دم'},{f:'WetPaint',file:'RubikWetPaint-Regular.ttf',l:'دهان سائل'},
  {f:'Glitch',file:'RubikGlitch-Regular.ttf',l:'جليتش'},{f:'Marker',file:'PermanentMarker-Regular.ttf',l:'خربشة ماركر'},
  {f:'Bebas',file:'BebasNeue-Regular.ttf',l:'رياضي عريض'},{f:'Rakkas',file:'Rakkas-Regular.ttf',l:'عربي فني (رقّاص)'},
  {f:'Lalezar',file:'Lalezar-Regular.ttf',l:'عربي عريض (لاله‌زار)'}];
const fontData={};
async function fontB64(f){if(fontData[f])return fontData[f];const F=FONTS.find(x=>x.f===f);if(!F)return '';
  const b=await (await fetch('fonts/'+F.file)).arrayBuffer();let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
  return fontData[f]=btoa(s)}
async function embedFonts(svg){
  const used=FONTS.filter(F=>new RegExp(`['"\\s:,]${F.f}['"\\s;,)]`).test(svg));if(!used.length)return svg;
  const css=(await Promise.all(used.map(async F=>`@font-face{font-family:'${F.f}';src:url(data:font/ttf;base64,${await fontB64(F.f)}) format('truetype')}`))).join('');
  return svg.replace(/<svg\b[^>]*>/,m=>m+`<style>${css}</style>`)}
// strip anything active / external from SVG coming from Claude or uploads
function cleanSvg(txt){
  const doc=new DOMParser().parseFromString(String(txt||''),'image/svg+xml'),s=doc.documentElement;
  if(!s||s.nodeName.toLowerCase()!=='svg'||doc.querySelector('parsererror'))throw new Error('ملف SVG مو سليم');
  s.querySelectorAll('script,foreignObject,iframe,audio,video,a').forEach(n=>n.replaceWith(...(n.nodeName==='a'?n.childNodes:[])));
  s.querySelectorAll('*').forEach(n=>{for(const a of [...n.attributes]){const v=a.value.trim().toLowerCase();
    if(/^on/i.test(a.name))n.removeAttribute(a.name);
    else if(/href$/i.test(a.name)&&!v.startsWith('#')&&!v.startsWith('data:image/'))n.removeAttribute(a.name);
    else if(/url\(\s*['"]?(?!#)/i.test(a.value)&&a.name!=='style')n.removeAttribute(a.name)}});
  s.querySelectorAll('style').forEach(st=>{st.textContent=st.textContent.replace(/@import[^;]*;?/gi,'').replace(/url\(\s*['"]?(?!#|data:)[^)]*\)/gi,'none')});
  s.setAttribute('xmlns','http://www.w3.org/2000/svg');
  if(!s.getAttribute('viewBox')){const w=parseFloat(s.getAttribute('width'))||1000,h=parseFloat(s.getAttribute('height'))||1000;s.setAttribute('viewBox',`0 0 ${w} ${h}`)}
  return new XMLSerializer().serializeToString(s)}
function svgBox(svg){const m=svg.match(/viewBox\s*=\s*["']\s*([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([-\d.e]+)/i);return m?{w:+m[3]||1000,h:+m[4]||1000}:{w:1000,h:1000}}
function sizedSvg(svg,w,h){return svg.replace(/<svg\b([^>]*)>/,(m,a)=>`<svg${a.replace(/\s(width|height)\s*=\s*["'][^"']*["']/g,'')} width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet">`)}
const loadImg=url=>new Promise((r,j)=>{const i=new Image();i.decoding='async';i.onload=()=>r(i);i.onerror=()=>j(new Error('تعذّر فتح الصورة'));i.src=url});
async function svgImage(svg,w,h){const s=await embedFonts(sizedSvg(svg,Math.round(w),Math.round(h)));const u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));
  try{const i=await loadImg(u);await i.decode?.().catch(()=>{});return i}finally{setTimeout(()=>URL.revokeObjectURL(u),3000)}}

/* ---------- image storage: assets capability, local IndexedDB fallback ---------- */
const IDB={db:null,open(){return this.db??=new Promise((r,j)=>{const q=indexedDB.open('zakhm-files',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})},
  async put(k,v){const d=await this.open();return new Promise((r,j)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=r;t.onerror=()=>j(t.error)})},
  async get(k){const d=await this.open();return new Promise((r,j)=>{const q=d.transaction('f').objectStore('f').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})},
  async del(k){const d=await this.open();return new Promise(r=>{const t=d.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=r;t.onerror=r})}};
let ASSETS;const assetsNS=()=>ASSETS??=(async()=>{return null})();
async function storeBlob(blob){ // → {asset} or {local}
  const a=await assetsNS();
  if(a){try{const r=await a.upload(blob);await IDB.put('a:'+r.id,blob).catch(()=>{});return {asset:r.id}}catch(e){console.warn('asset upload',e)}}
  const k='l:'+uid();await IDB.put(k,blob);return {local:k}}
const urlCache={};
async function blobOf(ref){if(!ref)return null;
  if(ref.asset){const c=await IDB.get('a:'+ref.asset).catch(()=>null);if(c)return c;try{const r=await fetch('/_blob/'+ref.asset);if(r.ok){const b=await r.blob();IDB.put('a:'+ref.asset,b).catch(()=>{});return b}}catch(e){}return null}
  if(ref.local)return await IDB.get(ref.local).catch(()=>null);return null}
async function urlOf(ref){const k=ref?.asset||ref?.local;if(!k)return '';if(urlCache[k])return urlCache[k];
  const b=await blobOf(ref);if(!b)return ref.asset?'/_blob/'+ref.asset:'';return urlCache[k]=URL.createObjectURL(b)}
async function dropBlob(ref){if(!ref)return;if(ref.local)await IDB.del(ref.local);if(ref.asset){await IDB.del('a:'+ref.asset);/* asset itself kept: deleting is permanent and other rows may use it */}}

/* ---------- navigation ---------- */
const VIEWS=[
  ['h','الاستوديو'],['designs','مكتبة التصاميم'],['maker','صانع التصاميم'],['studio','الكنزة 3D وملف الطباعة'],
  ['h','البزنس'],['dash','لوحة التحكم'],['orders','الطلبات'],['labels','بوالص الشحن'],['products','المنتجات والمخزون'],['ship','الشحن والطرود'],
  ['money','المصاريف والأرباح'],['customers','الزبائن'],['places','الأماكن والموردين'],['drops','الدروبات'],
  ['h',''],['prefs','الإعدادات']];
let view='dash';
function go(v){if(!VIEWS.some(x=>x[0]===v&&v!=='h'))v='dash';view=v;if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);render();$('#main').scrollTop=0;scrollTo(0,0);document.body.classList.remove('navopen')}
window.addEventListener('hashchange',()=>go(location.hash.slice(1)));
function navBadge(k){if(k==='orders'){const n=Object.values(D.orders).filter(o=>o.status==='new').length;return n?`<i>${n}</i>`:''}
  if(k==='products'){const n=lowStock().length;return n?`<i class="w">${n}</i>`:''}return ''}
function nav(){$('#nav').innerHTML=VIEWS.map(([k,n])=>k==='h'?(n?`<div class="nh">${n}</div>`:'<hr>'):`<a href="#${k}" class="${k===view?'on':''}">${n}${navBadge(k)}</a>`).join('')}
const R={};
function render(){applyTheme();nav();$$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));try{R[view]?.()}catch(e){console.error(e)}}
