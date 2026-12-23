'use strict';
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const web=u=>/^https:\/\//.test(u||'')?esc(u):'';
const color=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'#777';
const GOVS=['دمشق','ريف دمشق','حلب','حمص','حماة','اللاذقية','طرطوس','إدلب','درعا','السويداء','القنيطرة','دير الزور','الرقة','الحسكة'];
const MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
let S={},secs=[],prods=[],pick={},cust={},q={t:'',size:'',sort:'new'},orderNo='';
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let cart=load('zakhm-cart',[]);cust=load('zakhm-cust',{});if(!Array.isArray(cart))cart=[];

const usd=n=>'\u2066$'+(+n||0).toLocaleString('en-US',{maximumFractionDigits:2})+'\u2069';
const syp=n=>S.rate>0?Math.round(n*S.rate).toLocaleString('en-US')+' ل.س':'';
const money=p=>`<div class="price">${usd(p.price)}${p.old>p.price?`<s>${usd(p.old)}</s>`:''}${S.rate>0?`<small>≈ ${syp(p.price)}</small>`:''}</div>`;
const left=(p,c,s)=>Math.max(0,+(p.stock||{})[`${c}|${s}`]||0);
const total=p=>Object.values(p.stock||{}).reduce((a,n)=>a+Math.max(0,+n||0),0);
const dropDay=p=>{const[y,m,d]=(p.dropAt||'').split('-').map(Number);return y?new Date(y,m-1,d):null};
const soon=p=>{const d=dropDay(p);return d&&d>new Date()?`${d.getDate()} ${MON[d.getMonth()]}`:''};
const img=(p,alt='')=>p.images?.[0]?`<img src="${esc(p.images[0])}" alt="${esc(alt)}" loading="lazy">`:'<div class="none"><img src="brand/logo.png" alt=""></div>';
const tag=p=>p.sample?'<span class="tag k">نموذج</span>':soon(p)?`<span class="tag k">ينزل ${soon(p)}</span>`:!total(p)?'<span class="tag k">نفدت</span>':p.old>p.price?`<span class="tag">خصم ${Math.round((1-p.price/p.old)*100)}%</span>`:'';
const card=p=>`<a class="card" href="#p-${esc(p.id)}"><div class="pic">${img(p,p.name)}${tag(p)}</div><h3>${esc(p.name)}</h3>${money(p)}${p.colors?.length>1?`<div class="dots">${p.colors.map(c=>`<i style="background:${color(c.c)}" title="${esc(c.n)}"></i>`).join('')}</div>`:''}</a>`;
const inSec=id=>id==='offers'?prods.filter(p=>p.old>p.price):id==='all'?prods:prods.filter(p=>p.sections?.includes(id));
const allSecs=()=>[...secs,...(inSec('offers').length?[{id:'offers',name:'العروض'}]:[])];
const wa=()=>String(S.whatsapp||'').replace(/\D/g,'').replace(/^00/,'');
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};

function home(){
  const first=secs[0]?'s-'+secs[0].id:'s-all';
  const rows=allSecs().map(s=>[s,inSec(s.id)]).filter(r=>r[1].length);
  return `<div class="hero"><div class="txt"><h1>${esc(S.heroTitle||'زخم by Qutaiba')}</h1>${S.heroText?`<p>${esc(S.heroText)}</p>`:''}<a class="btn white" href="#${esc(first)}">شوف ${esc(secs[0]?.name||'المنتجات')}</a></div><img src="${esc(S.heroImage||'brand/hero.webp')}" alt=""></div>
  ${S.trust?.length?`<div class="trust">${S.trust.map(t=>`<div><b>${esc(t.t)}</b><span>${esc(t.d)}</span></div>`).join('')}</div>`:''}
  ${rows.map(([s,l])=>`<section><div class="top"><div><h2>${esc(s.name)}</h2>${s.desc?`<p>${esc(s.desc)}</p>`:''}</div><a href="#s-${esc(s.id)}">كل القطع (${l.length})</a></div><div class="grid">${l.slice(0,4).map(card).join('')}</div></section>`).join('')||'<section><div class="empty">القطع الأولى نازلة قريبًا.</div></section>'}`}

function list(){const id=location.hash.slice(3),w=q.t.trim().toLowerCase();
  let l=inSec(id).filter(p=>(!w||`${p.name} ${p.desc||''} ${p.type||''}`.toLowerCase().includes(w))&&(!q.size||(p.colors?.length?p.colors.map(c=>c.n):['']).some(c=>left(p,c,q.size))));
  if(q.sort==='low')l=[...l].sort((a,b)=>a.price-b.price);if(q.sort==='high')l=[...l].sort((a,b)=>b.price-a.price);
  $('#list').innerHTML=l.length?`<div class="grid">${l.map(card).join('')}</div>`:`<div class="empty">${w||q.size?'ما في قطع بهالمواصفات. جرّب بحث أو مقاس تاني.':'هالقسم فاضي هلق. القطع نازلة قريبًا.'}</div>`}
function section(id){const s=allSecs().find(s=>s.id===id)||{name:'كل المنتجات'},sizes=[...new Set(inSec(id).flatMap(p=>p.sizes||[]))];
  return `<section><div class="top"><div><h2>${esc(s.name)}</h2>${s.desc?`<p>${esc(s.desc)}</p>`:''}</div></div>
  <div class="tools"><input id="qT" type="search" placeholder="ابحث باسم القطعة" aria-label="بحث" value="${esc(q.t)}"><select id="qS" aria-label="المقاس"><option value="">كل المقاسات</option>${sizes.map(z=>`<option ${z===q.size?'selected':''}>${esc(z)}</option>`).join('')}</select>
  <select id="qO" aria-label="الترتيب">${[['new','الأحدث'],['low','الأرخص أولًا'],['high','الأغلى أولًا']].map(([v,t])=>`<option value="${v}" ${v===q.sort?'selected':''}>${t}</option>`).join('')}</select></div><div id="list"></div></section>`}

function product(p){const s=secs.find(s=>p.sections?.includes(s.id));
  const media=[...(p.images||[]).map(u=>`<img src="${esc(u)}" alt="${esc(p.name)}">`),...(p.video?[`<video src="${esc(p.video)}" controls playsinline preload="metadata"></video>`]:[])];
  const chart=(p.sizes||[]).filter(z=>p.chart?.[z]?.w||p.chart?.[z]?.l);
  const more=prods.filter(x=>x.id!==p.id&&x.sections?.some(i=>p.sections?.includes(i))).slice(0,4);
  return `<a class="back" href="#s-${esc(s?.id||'all')}">رجوع إلى ${esc(s?.name||'كل المنتجات')}</a><section class="prod"><div><div class="gal" tabindex="0" aria-label="صور القطعة">${media.join('')||'<div class="none"><img src="brand/logo.png" alt=""></div>'}</div>
  ${media.length>1?`<div class="thumbs">${(p.images||[]).map((u,i)=>`<button data-g="${i}" aria-label="صورة ${i+1}"><img src="${esc(u)}" alt=""></button>`).join('')}${p.video?`<button data-g="${p.images?.length||0}">فيديو</button>`:''}</div>`:''}</div>
  <div class="info"><h1>${esc(p.name)}</h1>${money(p)}${p.desc?`<p class="desc">${esc(p.desc)}</p>`:''}<div id="buy"></div>
  <dl>${[['النوع',p.type],['القماش',p.fabric],['القَصّة',p.fit],['العناية',p.care]].filter(r=>r[1]).map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
  ${web(p.videoUrl)?`<a href="${web(p.videoUrl)}" target="_blank" rel="noopener">شوف فيديو القطعة</a>`:''}
  ${chart.length?`<div><h3>قياسات القطعة بالسنتيمتر</h3><div class="scroll"><table><tr><th>المقاس</th><th>العرض</th><th>الطول</th></tr>${chart.map(z=>`<tr><td>${esc(z)}</td><td>${esc(p.chart[z].w)}</td><td>${esc(p.chart[z].l)}</td></tr>`).join('')}</table></div></div>`:''}</div></section>
  ${more.length?`<section><div class="top"><h2>من نفس القسم</h2></div><div class="grid">${more.map(card).join('')}</div></section>`:''}`}
function buy(p){const cs=p.colors||[];
  if(pick.id!==p.id){const c=cs.find(c=>(p.sizes||[]).some(z=>left(p,c.n,z)))||cs[0];pick={id:p.id,color:c?.n||'',size:'',qty:1}}
  const n=pick.size?left(p,pick.color,pick.size):0,off=p.sample||soon(p)||!total(p);
  $('#buy').innerHTML=`<div class="info">${cs.length?`<fieldset><legend>اللون: ${esc(pick.color)}</legend><div class="opts">${cs.map(c=>`<button data-c="${esc(c.n)}" aria-pressed="${c.n===pick.color}"><i style="background:${color(c.c)}"></i>${esc(c.n)}</button>`).join('')}</div></fieldset>`:''}
  <fieldset><legend>المقاس</legend><div class="opts">${(p.sizes||[]).map(z=>`<button data-z="${esc(z)}" aria-pressed="${z===pick.size}" ${left(p,pick.color,z)?'':'disabled'}>${esc(z)}</button>`).join('')}</div></fieldset>
  ${n&&n<=3?`<p class="warn">${n===1?'بقيت قطعة وحدة':n===2?'بقيت قطعتين':'بقيت ٣ قطع'} من هالمقاس</p>`:''}
  <div class="buy"><div class="qty"><button class="line" data-q="-1" aria-label="أنقص">−</button><b>${pick.qty}</b><button class="line" data-q="1" aria-label="زيد">+</button></div>
  <button class="go" id="add" ${off?'disabled':''}>${p.sample?'نموذج للعرض فقط':soon(p)?`ينزل ${soon(p)}`:!total(p)?'نفدت الكمية':pick.size?'أضف للسلة':'اختار المقاس'}</button></div></div>`}

const lines=()=>cart.map((i,ix)=>({...i,ix,p:prods.find(p=>p.id===i.id)})).filter(i=>i.p&&!i.p.sample&&left(i.p,i.color,i.size)).map(i=>({...i,qty:Math.min(i.qty,left(i.p,i.color,i.size))}));
const sum=()=>lines().reduce((a,i)=>a+i.qty*i.p.price,0);
function count(){$('#cartN').textContent=lines().reduce((a,i)=>a+i.qty,0)}
function orderText(){return [`طلب جديد من موقع زخم #${orderNo}`,'',...lines().map(i=>`• ${i.p.name}${i.color?' - '+i.color:''} - مقاس ${i.size} × ${i.qty} = $${+(i.qty*i.p.price).toFixed(2)}`),'',`المجموع: $${+sum().toFixed(2)}${S.rate>0?` (≈ ${syp(sum())})`:''} بدون الشحن`,`الاسم: ${cust.name||''}`,`الموبايل: ${cust.phone||''}`,`المحافظة: ${cust.gov||''}`,`العنوان: ${cust.addr||''}`,...(cust.note?[`ملاحظة: ${cust.note}`]:[])].join('\n')}
const link=()=>{const a=$('#send');if(a)a.href=`https://wa.me/${wa()}?text=${encodeURIComponent(orderText())}`};
function drawCart(){const l=lines(),c=$('#cart');count();
  c.innerHTML=`<div class="top"><h2>سلة الطلب</h2><button class="line" id="shut">إغلاق</button></div>${l.length?l.map(i=>`<div class="item">${i.p.images?.[0]?`<img src="${esc(i.p.images[0])}" alt="">`:'<span></span>'}<div><b>${esc(i.p.name)}</b><div class="note">${esc([i.color,i.size].filter(Boolean).join(' · '))}</div><div class="qty"><button class="line" data-i="${i.ix}" data-d="-1" aria-label="أنقص أو احذف">−</button><b>${i.qty}</b><button class="line" data-i="${i.ix}" data-d="1" aria-label="زيد">+</button></div></div><b>${usd(i.qty*i.p.price)}</b></div>`).join('')+`<div class="sum"><span>المجموع</span><span>${usd(sum())}</span></div><p class="note">${S.rate>0?`≈ ${syp(sum())}. `:''}أجرة الشحن بنأكدها معك على واتساب.</p>
  <form><label>الاسم الكامل<input id="cName" autocomplete="name" value="${esc(cust.name)}"></label><label>رقم الموبايل<input id="cPhone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(cust.phone)}"></label><label>المحافظة<select id="cGov"><option value="">اختار</option>${GOVS.map(g=>`<option ${g===cust.gov?'selected':''}>${g}</option>`).join('')}</select></label><label>العنوان أو أقرب فرع شحن<input id="cAddr" autocomplete="street-address" value="${esc(cust.addr)}"></label><label>ملاحظة (اختياري)<textarea id="cNote" rows="2">${esc(cust.note)}</textarea></label>
  <p class="warn" id="cErr" role="alert"></p>${wa()?'<a class="btn" id="send" target="_blank" rel="noopener">أرسل الطلب على واتساب</a><p class="note">بيفتح واتساب والرسالة جاهزة، اضغط إرسال ليوصلنا طلبك.</p>':'<button type="button" disabled>الطلب بيتفعّل قريبًا</button>'}</form>`:'<div class="empty">السلة فاضية. اختار قطعة ومقاسها وبتلاقيها هون.</div>'}`;link()}

function foot(){const soc=[['إنستغرام',S.instagram],['فيسبوك',S.facebook],['تيك توك',S.tiktok],['تيليغرام',S.telegram]].filter(x=>web(x[1]));
  const contact=(wa()?`<a href="https://wa.me/${wa()}" target="_blank" rel="noopener">واتساب: <bdi dir="ltr">+${wa()}</bdi></a>`:'')+soc.map(x=>`<a href="${web(x[1])}" target="_blank" rel="noopener">${x[0]}</a>`).join('');
  $('#foot').innerHTML=`<div><img src="brand/logo.png" alt="زخم by Qutaiba"><p>${esc(S.about)}</p></div>
  ${S.address||web(S.mapUrl)?`<div><h3>موقعنا</h3><p>${esc(S.address)}</p>${web(S.mapUrl)?`<a href="${web(S.mapUrl)}" target="_blank" rel="noopener">افتح على الخريطة</a>`:''}${S.hours?`<p>${esc(S.hours)}</p>`:''}</div>`:''}
  ${contact?`<div><h3>حساباتنا الرسمية</h3>${contact}</div>`:''}${S.shipping?`<div><h3>الشحن والدفع</h3><p>${esc(S.shipping)}</p></div>`:''}${S.returns?`<div><h3>التبديل والإرجاع</h3><p>${esc(S.returns)}</p></div>`:''}`}
let last='';
function route(){const h=location.hash.slice(1)||'home',m=$('#main'),p=h.startsWith('p-')&&prods.find(p=>p.id===h.slice(2));
  if(h!==last&&h.startsWith('s-'))q={t:'',size:'',sort:'new'};
  $('#nav').innerHTML=[...allSecs(),{id:'all',name:'الكل'}].map(s=>`<a href="#s-${esc(s.id)}" ${h==='s-'+s.id?'aria-current="page"':''}>${esc(s.name)}</a>`).join('');
  if(p){m.innerHTML=product(p);buy(p)}else if(h.startsWith('p-'))m.innerHTML='<section><div class="empty">هالقطعة ما عادت معروضة. <a href="#s-all">شوف كل المنتجات</a></div></section>';
  else if(h.startsWith('s-')){m.innerHTML=section(h.slice(2));list()}else m.innerHTML=home();
  document.title=p?`${p.name} | زخم`:'زخم by Qutaiba';if(h!==last)scrollTo(0,0);last=h}

document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const p=prods.find(p=>p.id===pick.id),d=b.dataset;
  if(b.id==='cartBtn'){orderNo||=Date.now().toString(36).slice(-5).toUpperCase();drawCart();$('#cart').showModal()}
  else if(b.id==='shut')$('#cart').close();
  else if('g' in d){const g=$('.gal');g.scrollTo({left:-g.clientWidth*d.g-8*d.g,behavior:'smooth'})}
  else if('c' in d){pick.color=d.c;if(!left(p,pick.color,pick.size))pick.size='';pick.qty=1;buy(p);$(`[data-c="${CSS.escape(d.c)}"]`)?.focus()}
  else if('z' in d){pick.size=d.z;pick.qty=1;buy(p);$(`[data-z="${CSS.escape(d.z)}"]`)?.focus()}
  else if('q' in d){pick.qty=Math.max(1,Math.min(pick.size?left(p,pick.color,pick.size):1,pick.qty+ +d.q));buy(p);$(`[data-q="${d.q}"]`).focus()}
  else if(b.id==='add'){if(!pick.size)return toast('اختار المقاس أول');const n=left(p,pick.color,pick.size),x=cart.find(i=>i.id===p.id&&i.color===pick.color&&i.size===pick.size),had=x?.qty||0;
    if(had>=n)return toast('كل الكمية المتوفرة صارت بسلتك');if(x)x.qty=Math.min(n,had+pick.qty);else cart.push({id:p.id,color:pick.color,size:pick.size,qty:pick.qty});keep('zakhm-cart',cart);count();toast('انضافت للسلة')}
  else if('i' in d){const i=cart[d.i],pr=prods.find(p=>p.id===i.id);i.qty=Math.min(left(pr,i.color,i.size),i.qty+ +d.d);if(i.qty<1)cart.splice(d.i,1);keep('zakhm-cart',cart);drawCart()}
  else if(b.id==='send'){const miss=[['cName',cust.name?.trim()],['cPhone',String(cust.phone||'').replace(/[^\d٠-٩]/g,'').length>=9],['cGov',cust.gov],['cAddr',cust.addr?.trim()]].find(x=>!x[1]);
    if(miss){e.preventDefault();$('#cErr').textContent={cName:'اكتب اسمك الكامل',cPhone:'اكتب رقم موبايل صحيح',cGov:'اختار المحافظة',cAddr:'اكتب العنوان'}[miss[0]];$('#'+miss[0]).focus()}else $('#cErr').textContent=''}});
document.addEventListener('input',e=>{const k={cName:'name',cPhone:'phone',cGov:'gov',cAddr:'addr',cNote:'note'}[e.target.id];
  if(k){$('#cErr').textContent='';cust[k]=e.target.value;keep('zakhm-cust',cust);link()}
  if(['qT','qS','qO'].includes(e.target.id)){q={t:$('#qT').value,size:$('#qS').value,sort:$('#qO').value};list()}});
document.addEventListener('submit',e=>e.preventDefault());
$('#cart').addEventListener('click',e=>{if(e.target.id==='cart')e.target.close()});
addEventListener('hashchange',route);

fetch('data/store.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json()}).then(d=>{
  S=d.settings||{};secs=(d.sections||[]).filter(s=>!s.hidden);prods=(d.products||[]).filter(p=>!p.hidden).sort((a,b)=>(b.featured?1:0)-(a.featured?1:0)||(b.created||0)-(a.created||0));
  $('#announce').textContent=S.announce||'';$('#announce').hidden=!S.announce;foot();count();route();
}).catch(e=>{console.error(e);$('#main').innerHTML='<p class="wait">ما قدرنا نفتح المتجر. تأكد من الإنترنت وحدّث الصفحة.</p>'});
}
