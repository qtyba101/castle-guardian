/* ZAKHM — business: dashboard, orders, labels, products, shipping, money, customers, places, drops, settings */
'use strict';
const prods=()=>Object.values(D.products).sort((a,b)=>(b.created||0)-(a.created||0));
const orders=()=>Object.values(D.orders).sort((a,b)=>(b.no||0)-(a.no||0));
const coName=id=>P().cos.find(c=>c.id===id)?.name||id||'—';
const sub=o=>(o.items||[]).reduce((a,i)=>a+num(i.qty)*num(i.price),0);
const codOf=o=>r2(sub(o)-num(o.discount)+(o.payer==='customer'?num(o.fee):0));
const qtyOf=o=>(o.items||[]).reduce((a,i)=>a+num(i.qty),0);
const costOf=o=>(o.items||[]).reduce((a,i)=>a+num(i.qty)*num(D.products[i.pid]?.cost),0);
const itemTxt=i=>`${i.qty}× ${i.name||'كنزة'}${i.color?' '+i.color:''}${i.size?' '+i.size:''}`;
function lowStock(){const L=P().low,out=[];for(const p of prods())for(const[k,v]of Object.entries(p.stock||{}))if(num(v)<=L){const[c,s]=k.split('|');out.push({p,c,s,v:num(v)})}return out}
const stBadge=s=>`<span class="st st-${s}">${ST[s]||s}</span>`;
const telLink=p=>p?`<a href="tel:${esc(String(p).replace(/[^\d+]/g,''))}" dir="ltr">${esc(p)}</a>`:'';

/* stock moves with order state: items are out of stock unless the order is cancelled/returned */
function stockApply(o,sign){for(const i of o.items||[]){const p=D.products[i.pid];if(!p)continue;const k=`${i.color}|${i.size}`;const st={...(p.stock||{})};
  st[k]=num(st[k])+sign*num(i.qty);put('products',p.id,{...p,stock:st})}}
function setOrder(o){const prev=D.orders[o.id],was=prev?prev.stockOut:false,want=!['cancelled','returned'].includes(o.status);
  if(was)stockApply(prev,+1);if(want)stockApply(o,-1);o.stockOut=want;put('orders',o.id,o)}
function setStatus(o,s){const n={...o,status:s,history:[...(o.history||[]),{s,d:today()}]};if(s==='delivered')n.delivered=today();if(s==='shipped')n.shipped=today();setOrder(n);render();toast('صار الطلب #'+o.no+': '+ST[s])}

/* ---------- dashboard ---------- */
R.dash=()=>{const el=$('#v-dash'),p=P(),os=orders(),m=today().slice(0,7);
  const cnt=s=>os.filter(o=>o.status===s).length,codPend=os.filter(o=>o.status==='delivered'&&!o.collected).reduce((a,o)=>a+codOf(o),0);
  const inTransit=os.filter(o=>o.status==='shipped').reduce((a,o)=>a+codOf(o),0);
  const F=finance(m),low=lowStock(),drops=Object.values(D.drops).filter(d=>d.date>=today()).sort((a,b)=>a.date<b.date?-1:1).slice(0,3);
  el.innerHTML=`<div class="head"><div><h1 class="brandword"><img src="brand/logo.png" alt="${esc(p.brand)}"></h1><p>كل شي عن البراند بمكان واحد: التصاميم، الطلبات، الشحن، والمصاري.</p></div>
    <div class="row"><button id="dNew" class="acc">+ طلب جديد</button><button id="dDes" class="ghost">+ تصميم</button><button id="dLab" class="ghost">اطبع البوالص</button></div></div>
  <div class="tiles">
    <a class="tile" href="#orders" data-f="new"><b>${cnt('new')}</b><span>طلبات جديدة</span></a>
    <a class="tile" href="#orders" data-f="prep"><b>${cnt('prep')}</b><span>عم تتجهّز</span></a>
    <a class="tile" href="#ship"><b>${cnt('shipped')}</b><span>بالطريق · ${usd(inTransit)}</span></a>
    <a class="tile" href="#ship"><b>${usd(codPend)}</b><span>مصاري عند شركات الشحن</span></a>
    <a class="tile" href="#money"><b>${usd(F.sales)}</b><span>مبيعات ${MON[new Date().getMonth()]}</span></a>
    <a class="tile ${F.net<0?'neg':''}" href="#money"><b>${usd(F.net)}</b><span>الربح الصافي هالشهر</span></a>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><div class="row sb"><h3>سعر الدولار اليوم</h3>${AI?`<button class="sm ghost" id="dRate">${p.rate?.syp?'حدّث':'جيب السعر'}</button>`:''}</div>
      ${p.rate?.syp?`<p class="big">1$ = ${sypN(p.rate.syp)} <small>ل.س</small></p><p class="small mute">${p.rate.cur==='old'?'بالليرة القديمة':'بالليرة الجديدة'} · ${esc(fmtD(p.rate.date))}${p.rate.src?` · المصدر: ${p.rate.url?`<a href="${esc(p.rate.url)}" target="_blank" rel="noopener">${esc(p.rate.src)}</a>`:esc(p.rate.src)}`:''}</p>`
      :`<p class="mute">لسّا ما في سعر. ${AI?'اضغط «جيب السعر» وأنا بجيبه من النت، أو':''} حطه بإيدك من الإعدادات.</p>`}
      <div class="row conv"><label>دولار<input id="cvU" inputmode="decimal" value="1"></label><span>⇄</span><label>ليرة سورية<input id="cvS" inputmode="decimal" value="${p.rate?.syp||''}"></label></div></div>
    <div class="card"><h3>نقص بالمخزون</h3>${low.length?`<ul class="list">${low.slice(0,8).map(x=>`<li><b>${esc(x.p.name)}</b> ${esc(x.c)} ${esc(x.s)} <span class="${x.v<=0?'neg':'warn'}">باقي ${x.v}</span></li>`).join('')}</ul>`:'<p class="mute">كل المقاسات متوفرة ✓</p>'}</div>
    <div class="card"><h3>آخر الطلبات</h3>${os.length?`<ul class="list">${os.slice(0,6).map(o=>`<li><a href="#orders" data-open="${o.id}">#${o.no} ${esc(o.name)}</a> · ${esc(o.gov||'')} ${stBadge(o.status)} <b>${usd(codOf(o))}</b></li>`).join('')}</ul>`:'<p class="mute">ما في طلبات لسّا. اضغط «طلب جديد».</p>'}</div>
    <div class="card"><h3>الدروبات الجاية</h3>${drops.length?`<ul class="list">${drops.map(d=>`<li><b>${esc(d.name)}</b> · ${esc(fmtD(d.date))} <span class="chip">باقي ${Math.max(0,Math.round((pd(d.date)-pd(today()))/864e5))} يوم</span></li>`).join('')}</ul>`:'<p class="mute">ما في دروب مخطط. <a href="#drops">خطّط لدروب</a></p>'}</div>
  </div>`;
  $('#dNew').onclick=()=>orderForm();$('#dDes').onclick=()=>go('maker');$('#dLab').onclick=()=>go('labels');$('#dRate')?.addEventListener('click',()=>fetchRate());
  el.querySelectorAll('.tile[data-f]').forEach(a=>a.onclick=e=>{ordFilter=a.dataset.f});
  el.querySelectorAll('[data-open]').forEach(a=>a.onclick=e=>{e.preventDefault();orderForm(D.orders[a.dataset.open])});
  const U=$('#cvU'),Sx=$('#cvS'),rt=()=>P().rate?.syp||0;U.oninput=()=>{if(rt())Sx.value=sypN(num(U.value)*rt())};Sx.oninput=()=>{if(rt())U.value=r2(num(Sx.value)/rt())};U.oninput()};

/* ---------- orders ---------- */
let ordFilter='all',ordQ='';
R.orders=()=>{const el=$('#v-orders'),os=orders();
  const list=os.filter(o=>(ordFilter==='all'||o.status===ordFilter)&&(!ordQ||[o.name,o.phone,o.gov,'#'+o.no,o.waybill].join(' ').includes(ordQ)));
  el.innerHTML=`<div class="head"><div><h1>الطلبات</h1><p>رتّب الطلبات من جديد لحد ما تنسلّم. كل طلب بينقص المخزون لحاله.</p></div><button id="oNew" class="acc">+ طلب جديد</button></div>
  <div class="tabs">${[['all','الكل'],...ST_ORDER.map(s=>[s,ST[s]])].map(([k,n])=>`<button class="tab ${ordFilter===k?'on':''}" data-f="${k}">${n} <small>${k==='all'?os.length:os.filter(o=>o.status===k).length}</small></button>`).join('')}</div>
  <input id="oQ" placeholder="دوّر بالاسم أو الرقم أو رقم الطلب أو البوليصة" value="${esc(ordQ)}" style="margin:10px 0">
  <div class="tbl"><table><thead><tr><th>#</th><th>الزبون</th><th>المحافظة</th><th>القطع</th><th>الشحن</th><th>المطلوب</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${list.map(o=>`<tr><td>${o.no}<div class="small mute">${esc(fmtD(o.date))}</div></td><td><b>${esc(o.name)}</b><div class="small">${telLink(o.phone)}</div></td><td>${esc(o.gov||'')}</td>
    <td class="small">${(o.items||[]).map(i=>esc(itemTxt(i))).join('<br>')}</td><td class="small">${esc(coName(o.co))}${o.waybill?`<div class="mute" dir="ltr">${esc(o.waybill)}</div>`:''}</td>
    <td><b>${usd(codOf(o))}</b>${syp(codOf(o))?`<div class="small mute">${syp(codOf(o))}</div>`:''}</td><td>${stBadge(o.status)}</td>
    <td class="acts">${nextBtn(o)}<button class="sm ghost" data-e="${o.id}">فتح</button></td></tr>`).join('')||`<tr><td colspan="8" class="mute">ما في طلبات هون.</td></tr>`}
  </tbody></table></div>`;
  $('#oNew').onclick=()=>orderForm();
  el.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{ordFilter=b.dataset.f;R.orders()});
  const q=$('#oQ');q.oninput=()=>{ordQ=q.value.trim();clearTimeout(q.t);q.t=setTimeout(()=>{R.orders();const n=$('#oQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)},350)};
  el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>orderForm(D.orders[b.dataset.e]));
  el.querySelectorAll('[data-nx]').forEach(b=>b.onclick=()=>{const o=D.orders[b.dataset.nx];if(b.dataset.s==='shipped'&&!o.waybill)return askWaybill(o);setStatus(o,b.dataset.s)})};
function nextBtn(o){const n={new:['prep','جهّزته'],prep:['shipped','انشحن'],shipped:['delivered','انسلّم']}[o.status];return n?`<button class="sm" data-nx="${o.id}" data-s="${n[0]}">${n[1]}</button>`:''}
async function askWaybill(o){const v=await modal('رقم البوليصة',`<p class="small mute">رقم البوليصة من ${esc(coName(o.co))} (إذا ما عندك، اتركه فاضي).</p><input id="wbN" dir="ltr">`,[['انشحن',()=>$('#wbN').value.trim()||'-','acc'],['إلغاء',null,'ghost']]);
  if(v==null)return;setStatus({...o,waybill:v==='-'?'':v},'shipped')}

function orderForm(o){const p=P(),isNew=!o;o=o?JSON.parse(JSON.stringify(o)):{id:uid(),no:p.nextNo,date:today(),name:'',phone:'',gov:'',addr:'',items:[],co:p.cos[0]?.id||'',fee:0,payer:p.shipPayer,discount:0,status:'new',history:[],src:'إنستغرام',note:''};
  if(!o.items.length)o.items.push({pid:prods()[0]?.id||'',name:prods()[0]?.name||'',color:'',size:'M',qty:1,price:prods()[0]?.price||0});
  const pl=prods();
  const itemRow=(i,ix)=>{const pr=D.products[i.pid];const cols=pr?.colors?.length?pr.colors:p.shirtColors.map(c=>c.n),sz=pr?.sizes?.length?pr.sizes:SIZES;
    const stk=pr?num(pr.stock?.[`${i.color||cols[0]}|${i.size}`]):null;
    return `<div class="irow" data-ix="${ix}"><select data-k="pid" aria-label="المنتج">${pl.length?opts(pl.map(x=>[x.id,x.name]),i.pid):'<option value="">كنزة</option>'}</select>
      <select data-k="color" aria-label="اللون">${opts(cols,i.color||cols[0])}</select><select data-k="size" aria-label="المقاس">${opts(sz,i.size)}</select>
      <input data-k="qty" inputmode="numeric" value="${i.qty}" aria-label="العدد"><input data-k="price" inputmode="decimal" value="${i.price}" aria-label="السعر $">
      <button class="sm ghost" data-rm aria-label="شيل">✕</button>${pr&&stk!==null?`<span class="small ${stk<=0?'neg':'mute'}">بالمخزون: ${stk}</span>`:''}</div>`};
  const html=()=>`${isNew&&AI?`<details class="aiBox" ${isNew?'open':''}><summary>الصق رسالة الزبون وأنا بعبّي الطلب</summary><textarea id="oMsg" placeholder="مثال: مرحبا بدي كنزة سودا لارج وحدة بيضا ميديوم، اسمي أحمد، رقمي 0933..، حمص"></textarea><button id="oAI" class="sm">عبّيلي الطلب</button><div id="oAIs"></div></details>`:''}
    <div class="fgrid"><label>اسم الزبون<input id="oN" value="${esc(o.name)}"></label><label>رقم الزبون<input id="oP" dir="ltr" inputmode="tel" value="${esc(o.phone)}"></label>
    <label>المحافظة<select id="oG"><option value="">—</option>${opts(GOVS,o.gov)}</select></label><label>تفاصيل إضافية (اختياري)<input id="oA" value="${esc(o.addr||'')}"></label>
    <label>شركة الشحن<select id="oC">${opts(p.cos.map(c=>[c.id,c.name]),o.co)}</select></label><label>أجرة الشحن $<input id="oF" inputmode="decimal" value="${o.fee}"></label>
    <label>الشحن على<select id="oPy">${opts([['customer','الزبون (بتنضاف للمبلغ)'],['us','علينا']],o.payer)}</select></label><label>حسم $<input id="oD" inputmode="decimal" value="${o.discount||0}"></label>
    <label>مصدر الطلب<select id="oS">${opts(['إنستغرام','واتساب','تيك توك','فيسبوك','محل','غير ذلك'],o.src)}</select></label><label>التاريخ<input id="oDt" type="date" value="${o.date}"></label></div>
    <h4 style="margin-top:12px">القطع <span class="small mute">(المنتج، اللون، المقاس، العدد، السعر $)</span></h4><div id="oItems">${o.items.map(itemRow).join('')}</div>
    <button class="sm ghost" id="oAdd">+ قطعة</button>
    <label style="margin-top:10px">ملاحظات<input id="oNt" value="${esc(o.note||'')}"></label>
    ${!isNew?`<label>رقم البوليصة<input id="oW" dir="ltr" value="${esc(o.waybill||'')}"></label><label>الحالة<select id="oSt">${opts(ST_ORDER.map(s=>[s,ST[s]]),o.status)}</select></label>
      ${o.status==='delivered'?`<label class="ck"><input type="checkbox" id="oCol" ${o.collected?'checked':''}> استلمت المبلغ من شركة الشحن</label>`:''}`:''}
    <div class="sum" id="oSum"></div>`;
  const read=()=>{const g=id=>$('#'+id);o.name=g('oN').value.trim();o.phone=g('oP').value.trim();o.gov=g('oG').value;o.addr=g('oA').value.trim();o.co=g('oC').value;o.fee=num(g('oF').value);
    o.payer=g('oPy').value;o.discount=num(g('oD').value);o.src=g('oS').value;o.date=g('oDt').value||today();o.note=g('oNt').value.trim();
    if(g('oW'))o.waybill=g('oW').value.trim();if(g('oSt'))o.status=g('oSt').value;if(g('oCol'))o.collected=g('oCol').checked;
    $$('#oItems .irow').forEach(r=>{const i=o.items[+r.dataset.ix];r.querySelectorAll('[data-k]').forEach(f=>{i[f.dataset.k]=['qty','price'].includes(f.dataset.k)?num(f.value):f.value});i.name=D.products[i.pid]?.name||i.name||'كنزة'})};
  const sum=()=>{$('#oSum').innerHTML=`المجموع: <b>${usd(sub(o))}</b>${o.discount?` − حسم ${usd(o.discount)}`:''}${o.payer==='customer'&&o.fee?` + شحن ${usd(o.fee)}`:''} · <b>المطلوب من الزبون: ${both(codOf(o))}</b>`};
  const bind=()=>{
    $('#oItems').onchange=e=>{const r=e.target.closest('.irow');if(!r)return;read();const i=o.items[+r.dataset.ix];
      if(e.target.dataset.k==='pid'){const pr=D.products[i.pid];if(pr){i.price=pr.price;i.name=pr.name;i.color=pr.colors?.[0]||''}}redraw()};
    $('#oItems').oninput=()=>{read();sum()};
    $('#oItems').onclick=e=>{if(e.target.matches('[data-rm]')){read();o.items.splice(+e.target.closest('.irow').dataset.ix,1);redraw()}};
    $('#oAdd').onclick=()=>{read();const f=prods()[0];o.items.push({pid:f?.id||'',name:f?.name||'',color:f?.colors?.[0]||'',size:'M',qty:1,price:f?.price||0});redraw()};
    const feeAuto=()=>{const c=p.cos.find(c=>c.id=== $('#oC').value);const f=c?.fees?.[$('#oG').value];if(f!=null&&f!=='')$('#oF').value=f;read();sum()};
    $('#oG').onchange=feeAuto;$('#oC').onchange=feeAuto;
    ['oF','oD','oPy'].forEach(id=>$('#'+id).addEventListener('input',()=>{read();sum()}));$('#oPy').onchange=()=>{read();sum()};
    $('#oAI')?.addEventListener('click',()=>aiOrder(o,()=>{redrawAll()}));sum()};
  const redraw=()=>{$('#oItems').innerHTML=o.items.map(itemRow).join('');sum()};
  const redrawAll=()=>{$('#mB').innerHTML=html();bind()};
  const btns=[['حفظ',()=>{read();if(!o.name&&!o.phone){toast('اكتب اسم الزبون أو رقمه');return false}o.items=o.items.filter(i=>num(i.qty)>0);
      if(isNew){o.history=[{s:o.status,d:today()}];setP({nextNo:Math.max(P().nextNo,o.no)+1})}else if(D.orders[o.id]?.status!==o.status){o.history=[...(o.history||[]),{s:o.status,d:today()}];if(o.status==='delivered')o.delivered=today()}
      setOrder(o);toast(isNew?'انضاف الطلب #'+o.no:'انحفظ الطلب');render();return true},'acc']];
  if(!isNew)btns.push(['بوليصة',()=>{read();setOrder(o);labelSel=new Set([o.id]);go('labels');return true},'ghost'],['حذف',()=>{confirmBox('حذف الطلب','بدك تحذف الطلب #'+o.no+'؟ المخزون برجع.').then(y=>{if(y){const prev=D.orders[o.id];if(prev?.stockOut)stockApply(prev,+1);put('orders',o.id,null);render()}});return true},'ghost']);
  btns.push(['إلغاء',null,'ghost']);
  modal(isNew?`طلب جديد #${o.no}`:`الطلب #${o.no}`,html(),btns,true);bind()}

async function aiOrder(o,done){const msg=$('#oMsg').value.trim(),st=$('#oAIs');if(!msg){toast('الصق الرسالة أول');return}
  st.innerHTML=busy('عم اقرأ الرسالة…');const pl=prods().map(p=>({id:p.id,name:p.name,colors:p.colors,sizes:p.sizes,price:p.price}));
  try{const r=await ask(`استخرج طلب شراء من رسالة زبون لمتجر ملابس سوري (كنزات رياضية نص كم).
المنتجات المتوفرة (JSON): ${JSON.stringify(pl)}
المحافظات المسموحة: ${GOVS.join('، ')}
المقاسات: ${SIZES.join(', ')} (ميديوم=M، لارج=L، اكس لارج=XL، سمول=S، دبل اكس=2XL)
الرسالة:
"""${msg.slice(0,3000)}"""
أرجع JSON فقط: {"name":"","phone":"","gov":"واحدة من المحافظات أو فارغ","addr":"تفاصيل العنوان إن وجدت","items":[{"pid":"id من المنتجات أو فارغ","color":"اسم اللون كما في المنتج","size":"M","qty":1}],"note":""}`,{json:true,tier:'quick'});
    if(r.name)o.name=String(r.name).slice(0,80);if(r.phone)o.phone=String(r.phone).slice(0,30);if(GOVS.includes(r.gov))o.gov=r.gov;if(r.addr)o.addr=String(r.addr).slice(0,120);if(r.note)o.note=String(r.note).slice(0,200);
    if(Array.isArray(r.items)&&r.items.length)o.items=r.items.slice(0,12).map(i=>{const pr=D.products[i.pid]||prods()[0];return {pid:pr?.id||'',name:pr?.name||'كنزة',color:String(i.color||pr?.colors?.[0]||''),size:SIZES.includes(i.size)?i.size:'M',qty:Math.max(1,num(i.qty)||1),price:pr?.price||0}});
    const c=P().cos.find(c=>c.id===o.co);const f=c?.fees?.[o.gov];if(f!=null&&f!=='')o.fee=num(f);
    done();toast('عبّيت الطلب، راجعه قبل الحفظ')}catch(e){st.textContent=e.message}}

/* ---------- labels 15×10 ---------- */
let labelSel=new Set();
function labelHTML(o){const p=P(),qr=qrURL(`ZAKHM #${o.no} | ${o.phone||''}`),cod=codOf(o),s=syp(cod);
  return `<div class="label" dir="rtl"><div class="lb-top"><div class="lb-letter">${esc(p.letter||'B')}</div><div class="lb-brand">${esc(p.brand||'ZAKHM')}</div>${LOGO?`<img class="lb-logo" src="${esc(LOGO)}" alt="">`:'<div class="lb-no">#'+o.no+'</div>'}</div>
  <div class="lb-body"><div class="lb-f">
    <div><span>الاسم</span><b>${esc(o.name||'—')}</b></div>
    <div><span>الرقم</span><b dir="ltr">${esc(o.phone||'—')}</b></div>
    <div><span>المحافظة</span><b>${esc(o.gov||'—')}${o.addr?` <small>${esc(o.addr)}</small>`:''}</b></div>
    <div><span>الشحن</span><b>${esc(coName(o.co))}</b>${LOGO?`<span style="margin-inline-start:auto">طلب</span><b>#${o.no}</b>`:''}</div>
    <div class="lb-cod"><span>المطلوب</span><b>${s?esc(s):usd(cod)}</b>${s?`<small dir="ltr">(${usd(cod)})</small>`:''}</div>
  </div><div class="lb-qr">${qr?`<img src="${qr}" alt="">`:''}<small>${esc(fmtD(o.date))}</small></div></div>
  <div class="lb-items">${(o.items||[]).map(i=>esc(itemTxt(i))).join(' · ')}</div></div>`}
let qrReady=false,LOGO='';async function refreshLogo(){LOGO=(P().logo?await urlOf(P().logo):'')||'brand/logo-label.png'}
function qrURL(t){if(!window.qrcode)return '';try{const q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(t)));q.make();return q.createDataURL(6,2)}catch(e){return ''}}
R.labels=()=>{const el=$('#v-labels'),os=orders().filter(o=>!['cancelled'].includes(o.status));
  if(!window.qrcode&&!qrReady){qrReady=true;lib(QR).then(()=>view==='labels'&&R.labels()).catch(()=>{})}
  const pend=os.filter(o=>['new','prep'].includes(o.status));if(!labelSel.size)pend.forEach(o=>labelSel.add(o.id));
  el.innerHTML=`<div class="head"><div><h1>بوالص الشحن</h1><p>ملصق ١٥×١٠ سم: فوق <b>${esc(P().brand)}</b> وبالزاوية حرف <b>${esc(P().letter)}</b>، مع اسم الزبون ورقمه والمحافظة وشركة الشحن.</p></div>
    <div class="row"><button id="lPdf" class="acc">اطبع المحدد (PDF ١٥×١٠)</button></div></div>
  <div class="grid lgrid"><div class="card"><div class="row sb"><h3>اختار الطلبات</h3><span class="small"><button class="sm ghost" id="lAll">الجاهزة للشحن</button> <button class="sm ghost" id="lNone">ولا شي</button></span></div>
    <div class="ltable">${os.slice(0,120).map(o=>`<label class="ck"><input type="checkbox" data-l="${o.id}" ${labelSel.has(o.id)?'checked':''}> #${o.no} ${esc(o.name)} · ${esc(o.gov||'')} ${stBadge(o.status)}</label>`).join('')||'<p class="mute">ما في طلبات.</p>'}</div></div>
    <div><p class="small mute">معاينة (${labelSel.size} ملصق):</p><div id="lPrev" class="lprev">${[...labelSel].map(id=>D.orders[id]).filter(Boolean).slice(0,8).map(labelHTML).join('')}</div></div></div>`;
  el.querySelectorAll('[data-l]').forEach(c=>c.onchange=()=>{c.checked?labelSel.add(c.dataset.l):labelSel.delete(c.dataset.l);R.labels()});
  $('#lAll').onclick=()=>{labelSel=new Set(pend.map(o=>o.id));if(!labelSel.size)labelSel.add('_');R.labels();labelSel.delete('_')};$('#lNone').onclick=()=>{labelSel=new Set(['_']);R.labels();labelSel.clear()};
  $('#lPdf').onclick=printLabels};
async function printLabels(){const sel=[...labelSel].map(id=>D.orders[id]).filter(Boolean);if(!sel.length){toast('اختار طلب واحد عالأقل');return}
  const b=$('#lPdf');b.disabled=true;b.textContent='عم جهّز…';
  try{await lib(QR);await Promise.all([lib(H2C),lib(JSPDF)]);const host=document.createElement('div');host.className='lhost';document.body.appendChild(host);
    const{jsPDF}=window.jspdf;const pdf=new jsPDF({orientation:'l',unit:'mm',format:[150,100],compress:true});
    for(let i=0;i<sel.length;i++){host.innerHTML=labelHTML(sel[i]);await Promise.all([...host.querySelectorAll('img')].map(im=>im.complete?0:new Promise(r=>{im.onload=im.onerror=r})));
      const c=await snap(host.firstElementChild,3);if(i)pdf.addPage([150,100],'l');pdf.addImage(c.toDataURL('image/png'),'PNG',0,0,150,100)}
    host.remove();await saveFile(sel.length===1?`ZAKHM-label-${sel[0].no}.pdf`:`ZAKHM-labels-${today()}.pdf`,pdf.output('blob'))}
  catch(e){toast('ما زبط التصدير: '+e.message)}finally{b.disabled=false;b.textContent='اطبع المحدد (PDF ١٥×١٠)'}}

/* ---------- products & stock ---------- */
R.products=()=>{const el=$('#v-products'),pl=prods(),L=P().low;
  el.innerHTML=`<div class="head"><div><h1>المنتجات والمخزون</h1><p>كل كنزة بألوانها ومقاساتها. المخزون بينقص لحاله مع كل طلب، وبينبّهك لما يوصل ${L} أو أقل.</p></div><button id="pNew" class="acc">+ منتج</button></div>
  ${pl.length?'':'<div class="empty"><h2>ضيف أول كنزة</h2><p>مثلاً «كنزة رياضية نص كم — Spider Drop»، مع سعر البيع والتكلفة وكم قطعة عندك من كل لون ومقاس.</p></div>'}
  <div class="grid">${pl.map(p=>{const tot=Object.values(p.stock||{}).reduce((a,b)=>a+num(b),0),sold=orders().filter(o=>o.stockOut).reduce((a,o)=>a+(o.items||[]).filter(i=>i.pid===p.id).reduce((x,i)=>x+num(i.qty),0),0);
    return `<div class="card"><div class="row sb"><div class="row">${p.design?`<img class="pth" data-did="${esc(p.design)}" alt="">`:''}<div><h3>${esc(p.name)}</h3><p class="small mute">سعر ${usd(p.price)} · تكلفة ${usd(p.cost)} · ربح القطعة <b>${usd(num(p.price)-num(p.cost))}</b> · عندك ${tot} قطعة · انباع ${sold}</p></div></div>
      <div class="row"><button class="sm ghost" data-pe="${p.id}">تعديل</button></div></div>
      <div class="tbl"><table class="stk"><thead><tr><th>اللون \\ المقاس</th>${(p.sizes||SIZES).map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>
      ${(p.colors||[]).map(c=>`<tr><th>${esc(c)}</th>${(p.sizes||SIZES).map(s=>{const v=num(p.stock?.[`${c}|${s}`]);return `<td><input class="si ${v<=0?'z':v<=L?'w':''}" data-p="${p.id}" data-k="${esc(c)}|${s}" value="${v}" inputmode="numeric" aria-label="${esc(c)} ${s}"></td>`}).join('')}</tr>`).join('')}
      </tbody></table></div></div>`}).join('')}</div>`;
  $('#pNew').onclick=()=>prodForm();el.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>prodForm(D.products[b.dataset.pe]));
  el.querySelectorAll('.si').forEach(i=>i.onchange=()=>{const p=D.products[i.dataset.p];put('products',p.id,{...p,stock:{...(p.stock||{}),[i.dataset.k]:num(i.value)}});i.className='si '+(num(i.value)<=0?'z':num(i.value)<=L?'w':'');nav()});
  hydrate(el)};
function prodForm(p){const isNew=!p,ps=P();p=p?{...p}:{id:uid(),name:'كنزة رياضية نص كم',price:20,cost:8,colors:['أسود'],sizes:['S','M','L','XL','2XL'],stock:{},created:Date.now(),design:''};
  const ds=Object.values(D.designs);
  modal(isNew?'منتج جديد':'تعديل المنتج',`<div class="fgrid"><label>الاسم<input id="pN" value="${esc(p.name)}"></label><label>التصميم<select id="pD"><option value="">—</option>${opts(ds.map(d=>[d.id,d.name]),p.design)}</select></label>
    <label>سعر البيع $<input id="pPr" inputmode="decimal" value="${p.price}"></label><label>التكلفة للقطعة $ (كنزة + طباعة + تغليف)<input id="pC" inputmode="decimal" value="${p.cost}"></label></div>
    <p class="small mute" style="margin:10px 0 4px">الألوان</p><div class="chips">${ps.shirtColors.map(c=>`<label class="ck chipck"><input type="checkbox" value="${esc(c.n)}" data-c ${p.colors.includes(c.n)?'checked':''}><i class="dot" style="background:${esc(c.c)}"></i>${esc(c.n)}</label>`).join('')}</div>
    <p class="small mute" style="margin:10px 0 4px">المقاسات</p><div class="chips">${SIZES.map(s=>`<label class="ck chipck"><input type="checkbox" value="${s}" data-s ${p.sizes.includes(s)?'checked':''}>${s}</label>`).join('')}</div>
    ${isNew?'<label style="margin-top:10px">كمية أولية لكل لون ومقاس<input id="pQ" inputmode="numeric" value="0"></label>':''}`,
    [['حفظ',()=>{p.name=$('#pN').value.trim()||'كنزة';p.design=$('#pD').value;p.price=num($('#pPr').value);p.cost=num($('#pC').value);
      p.colors=$$('#mB [data-c]:checked').map(x=>x.value);p.sizes=$$('#mB [data-s]:checked').map(x=>x.value);if(!p.colors.length||!p.sizes.length){toast('اختار لون ومقاس عالأقل');return false}
      if(isNew){const q=num($('#pQ').value);p.stock={};p.colors.forEach(c=>p.sizes.forEach(s=>p.stock[`${c}|${s}`]=q))}
      put('products',p.id,p);render();return true},'acc'],...(isNew?[]:[['حذف',()=>{confirmBox('حذف المنتج','متأكد؟ الطلبات القديمة بتضل.').then(y=>{if(y){put('products',p.id,null);render()}});return true},'ghost']]),['إلغاء',null,'ghost']],true)}

/* ---------- shipping & parcels ---------- */
R.ship=()=>{const el=$('#v-ship'),p=P(),os=orders();
  const byCo=p.cos.map(c=>{const mine=os.filter(o=>o.co===c.id);return {c,transit:mine.filter(o=>o.status==='shipped'),held:mine.filter(o=>o.status==='delivered'&&!o.collected),ret:mine.filter(o=>o.status==='returned')}});
  el.innerHTML=`<div class="head"><div><h1>الشحن والطرود</h1><p>وين صارت طرودك، وكم مصاري لسّا عند كل شركة شحن من الدفع عند الاستلام.</p></div><button id="cNew" class="ghost">+ شركة شحن</button></div>
  <div class="grid g2">${byCo.map(({c,transit,held,ret})=>`<div class="card"><div class="row sb"><h3>${esc(c.name)}</h3><button class="sm ghost" data-fees="${c.id}">أجور المحافظات</button></div>
    <div class="tiles mini"><div class="tile"><b>${transit.length}</b><span>بالطريق</span></div><div class="tile"><b>${usd(held.reduce((a,o)=>a+codOf(o),0))}</b><span>عندهم (${held.length} طلب)</span></div><div class="tile"><b>${ret.length}</b><span>راجع</span></div></div>
    ${held.length?`<button class="sm" data-col="${c.id}">استلمت المبلغ (${usd(held.reduce((a,o)=>a+codOf(o),0))})</button>`:''}</div>`).join('')}</div>
  <h2 style="margin:24px 0 10px">الطرود بالطريق</h2>
  <div class="tbl"><table><thead><tr><th>#</th><th>الزبون</th><th>المحافظة</th><th>الشركة</th><th>رقم البوليصة</th><th>انشحن</th><th></th></tr></thead><tbody>
  ${os.filter(o=>o.status==='shipped').map(o=>`<tr><td>${o.no}</td><td>${esc(o.name)}<div class="small">${telLink(o.phone)}</div></td><td>${esc(o.gov||'')}</td><td>${esc(coName(o.co))}</td>
    <td><input class="wb" data-w="${o.id}" dir="ltr" value="${esc(o.waybill||'')}" aria-label="رقم البوليصة"></td><td class="small">${esc(fmtD(o.shipped||o.date))}</td>
    <td class="acts"><button class="sm" data-d="${o.id}">انسلّم</button><button class="sm ghost" data-r="${o.id}">رجع</button></td></tr>`).join('')||'<tr><td colspan="7" class="mute">ما في طرود بالطريق.</td></tr>'}</tbody></table></div>`;
  $('#cNew').onclick=async()=>{const n=await modal('شركة شحن جديدة','<input id="cn" placeholder="اسم الشركة">',[['ضيف',()=>$('#cn').value.trim()||false,'acc'],['إلغاء',null,'ghost']]);if(n){setP({cos:[...P().cos,{id:uid(),name:n,fees:{}}]});render()}};
  el.querySelectorAll('[data-fees]').forEach(b=>b.onclick=()=>feesForm(b.dataset.fees));
  el.querySelectorAll('[data-col]').forEach(b=>b.onclick=async()=>{const held=os.filter(o=>o.co===b.dataset.col&&o.status==='delivered'&&!o.collected);
    if(!await confirmBox('استلام المبلغ',`استلمت ${usd(held.reduce((a,o)=>a+codOf(o),0))} من ${coName(b.dataset.col)} عن ${held.length} طلب؟`))return;held.forEach(o=>put('orders',o.id,{...o,collected:true,collectedOn:today()}));render()});
  el.querySelectorAll('[data-w]').forEach(i=>i.onchange=()=>{const o=D.orders[i.dataset.w];put('orders',o.id,{...o,waybill:i.value.trim()})});
  el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>setStatus(D.orders[b.dataset.d],'delivered'));
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>setStatus(D.orders[b.dataset.r],'returned'))};
function feesForm(id){const p=P(),c=p.cos.find(x=>x.id===id);
  modal('أجور '+c.name+' ($)',`<p class="small mute">الأجرة بتنعبّى لحالها بالطلب حسب المحافظة.</p><div class="fgrid">${GOVS.map(g=>`<label>${g}<input data-g="${g}" inputmode="decimal" value="${c.fees?.[g]??''}"></label>`).join('')}</div>
    <label style="margin-top:8px">اسم الشركة<input id="cnm" value="${esc(c.name)}"></label>`,
    [['حفظ',()=>{const f={};$$('#mB [data-g]').forEach(i=>{if(i.value.trim()!=='')f[i.dataset.g]=num(i.value)});setP({cos:P().cos.map(x=>x.id===id?{...x,name:$('#cnm').value.trim()||x.name,fees:f}:x)});render();return true},'acc'],
     ['حذف الشركة',()=>{if(P().cos.length<2){toast('لازم يضل شركة وحدة عالأقل');return false}setP({cos:P().cos.filter(x=>x.id!==id)});render();return true},'ghost'],['إلغاء',null,'ghost']],true)}

/* ---------- money ---------- */
const CATS=['كنزات خام','طباعة','تغليف','إعلانات','شحن','أجور','تصوير','إيجار','أدوات','غير ذلك'];
function finance(month){const os=orders().filter(o=>o.status==='delivered'&&(o.delivered||o.date).slice(0,7)===month);
  const ret=orders().filter(o=>o.status==='returned'&&(o.date||'').slice(0,7)===month);
  const sales=os.reduce((a,o)=>a+sub(o)-num(o.discount),0),cogs=os.reduce((a,o)=>a+costOf(o),0);
  const shipUs=os.filter(o=>o.payer==='us').reduce((a,o)=>a+num(o.fee),0)+ret.reduce((a,o)=>a+num(o.fee),0);
  const mm=Object.values(D.money).filter(m=>(m.date||'').slice(0,7)===month),exp=mm.filter(m=>m.type==='out').reduce((a,m)=>a+num(m.amount),0),inc=mm.filter(m=>m.type==='in').reduce((a,m)=>a+num(m.amount),0);
  return {os,ret,sales,cogs,shipUs,exp,inc,mm,net:sales-cogs-shipUs-exp+inc,pieces:os.reduce((a,o)=>a+qtyOf(o),0)}}
let monSel=today().slice(0,7);
R.money=()=>{const el=$('#v-money'),F=finance(monSel);
  const months=[...new Set([today().slice(0,7),...orders().map(o=>(o.delivered||o.date||'').slice(0,7)),...Object.values(D.money).map(m=>(m.date||'').slice(0,7))])].filter(Boolean).sort().reverse();
  const perP={},perG={};F.os.forEach(o=>{(o.items||[]).forEach(i=>{const k=i.pid||i.name;perP[k]??={n:D.products[i.pid]?.name||i.name,q:0,rev:0,cost:0};perP[k].q+=num(i.qty);perP[k].rev+=num(i.qty)*num(i.price);perP[k].cost+=num(i.qty)*num(D.products[i.pid]?.cost)});perG[o.gov||'—']=(perG[o.gov||'—']||0)+1});
  const cats={};F.mm.filter(m=>m.type==='out').forEach(m=>cats[m.cat]=(cats[m.cat]||0)+num(m.amount));
  const row=(l,v,cls='')=>`<tr class="${cls}"><td>${l}</td><td><b>${usd(v)}</b></td><td class="mute small">${syp(v)}</td></tr>`;
  el.innerHTML=`<div class="head"><div><h1>المصاريف والأرباح</h1><p>كل شي بالدولار، وجنبه بالليرة حسب سعر اليوم.</p></div>
    <div class="row"><label>الشهر<select id="mSel">${opts(months.map(m=>[m,MON[+m.slice(5)-1]+' '+m.slice(0,4)]),monSel)}</select></label><button id="mAdd" class="acc">+ مصروف</button><button id="mInc" class="ghost">+ دخل</button></div></div>
  <div class="grid g2"><div class="card"><h3>تقرير الشهر</h3><div class="tbl"><table class="rep"><tbody>
    ${row(`المبيعات (${F.os.length} طلب انسلّم، ${F.pieces} قطعة)`,F.sales)}${row('− تكلفة القطع المبيوعة',-F.cogs)}${row('− شحن علينا / مرتجعات',-F.shipUs)}${row('− المصاريف',-F.exp)}${F.inc?row('+ دخل تاني',F.inc):''}
    ${row('الربح الصافي',F.net,F.net<0?'tot neg':'tot')}</tbody></table></div>
    <p class="small mute">المبيعات بتنحسب من الطلبات اللي «انسلّمت» هالشهر.</p></div>
    <div class="card"><h3>ربح كل منتج</h3><div class="tbl"><table><thead><tr><th>المنتج</th><th>قطع</th><th>مبيعات</th><th>ربح</th></tr></thead><tbody>
    ${Object.values(perP).sort((a,b)=>b.rev-b.cost-(a.rev-a.cost)).map(x=>`<tr><td>${esc(x.n)}</td><td>${x.q}</td><td>${usd(x.rev)}</td><td><b>${usd(x.rev-x.cost)}</b></td></tr>`).join('')||'<tr><td colspan="4" class="mute">ما في مبيعات هالشهر.</td></tr>'}</tbody></table></div>
    <h4 style="margin-top:14px">أكتر المحافظات طلباً</h4><p>${Object.entries(perG).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([g,n])=>`<span class="chip">${esc(g)} ${n}</span>`).join(' ')||'<span class="mute">—</span>'}</p>
    <h4>المصاريف حسب النوع</h4><p>${Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<span class="chip">${esc(c)} ${usd(v)}</span>`).join(' ')||'<span class="mute">—</span>'}</p></div></div>
  <h2 style="margin:24px 0 10px">حركات الشهر</h2>
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>النوع</th><th>البند</th><th>المبلغ</th><th>ملاحظة</th><th></th></tr></thead><tbody>
  ${F.mm.sort((a,b)=>a.date<b.date?1:-1).map(m=>`<tr><td>${esc(fmtD(m.date))}</td><td>${m.type==='in'?'<span class="pos">دخل</span>':'مصروف'}</td><td>${esc(m.cat||'')}</td><td><b>${usd(m.amount)}</b><div class="small mute">${m.syp?sypN(m.syp)+' ل.س':''}</div></td><td class="small">${esc(m.note||'')}</td><td><button class="sm ghost" data-me="${m.id}">تعديل</button></td></tr>`).join('')||'<tr><td colspan="6" class="mute">ما في حركات.</td></tr>'}</tbody></table></div>`;
  $('#mSel').onchange=e=>{monSel=e.target.value;R.money()};$('#mAdd').onclick=()=>moneyForm({type:'out'});$('#mInc').onclick=()=>moneyForm({type:'in'});
  el.querySelectorAll('[data-me]').forEach(b=>b.onclick=()=>moneyForm(D.money[b.dataset.me]))};
function moneyForm(m){const isNew=!m.id;m={id:uid(),date:today(),cat:m.type==='in'?'دخل':CATS[0],amount:'',note:'',...m};const rt=P().rate?.syp||0;
  modal(m.type==='in'?'دخل':'مصروف',`<div class="fgrid">${m.type==='out'?`<label>النوع<select id="xC">${opts(CATS,m.cat)}</select></label>`:`<label>البند<input id="xC" value="${esc(m.cat)}"></label>`}<label>التاريخ<input id="xD" type="date" value="${m.date}"></label>
    <label>المبلغ $<input id="xA" inputmode="decimal" value="${m.amount}"></label><label>أو بالليرة السورية<input id="xS" inputmode="decimal" placeholder="${rt?'بيتحوّل لحاله':'حط سعر الدولار أول'}" value="${m.syp||''}" ${rt?'':'disabled'}></label></div>
    <label style="margin-top:8px">ملاحظة<input id="xN" value="${esc(m.note)}"></label>`,
    [['حفظ',()=>{const a=num($('#xA').value);if(!a){toast('اكتب المبلغ');return false}put('money',m.id,{...m,cat:$('#xC').value,date:$('#xD').value||today(),amount:a,syp:num($('#xS').value)||0,note:$('#xN').value.trim()});render();return true},'acc'],
     ...(isNew?[]:[['حذف',()=>{put('money',m.id,null);render();return true},'ghost']]),['إلغاء',null,'ghost']]);
  $('#xS').oninput=()=>{if(rt)$('#xA').value=r2(num($('#xS').value)/rt)};$('#xA').oninput=()=>{if(rt)$('#xS').value=Math.round(num($('#xA').value)*rt)}}

/* ---------- customers ---------- */
let custQ='';
R.customers=()=>{const el=$('#v-customers'),map={};
  orders().forEach(o=>{const k=(o.phone||'').replace(/\D/g,'')||o.name;if(!k)return;const c=map[k]??={k,name:o.name,phone:o.phone,gov:o.gov,os:[],spent:0};c.os.push(o);if(o.status==='delivered')c.spent+=codOf(o);if(!c.name)c.name=o.name});
  const list=Object.values(map).filter(c=>!custQ||[c.name,c.phone,c.gov].join(' ').includes(custQ)).sort((a,b)=>b.os.length-a.os.length||b.spent-a.spent);
  el.innerHTML=`<div class="head"><div><h1>الزبائن</h1><p>${Object.keys(map).length} زبون · ${Object.values(map).filter(c=>c.os.length>1).length} رجعوا اشتروا أكتر من مرة.</p></div></div>
  <input id="cQ" placeholder="دوّر بالاسم أو الرقم" value="${esc(custQ)}" style="margin-bottom:10px">
  <div class="tbl"><table><thead><tr><th>الزبون</th><th>الرقم</th><th>المحافظة</th><th>طلبات</th><th>دفع</th><th>آخر طلب</th><th></th></tr></thead><tbody>
  ${list.map(c=>`<tr><td><b>${esc(c.name)}</b> ${c.os.length>1?'<span class="chip">زبون دائم</span>':''}</td><td>${telLink(c.phone)}</td><td>${esc(c.gov||'')}</td><td>${c.os.length}</td><td>${usd(c.spent)}</td><td class="small">${esc(fmtD(c.os[0].date))}</td><td><button class="sm ghost" data-c="${esc(c.k)}">السجل</button></td></tr>`).join('')||'<tr><td colspan="7" class="mute">الزبائن بيطلعوا هون لحالهم من الطلبات.</td></tr>'}</tbody></table></div>`;
  const q=$('#cQ');q.oninput=()=>{custQ=q.value.trim();clearTimeout(q.t);q.t=setTimeout(()=>{R.customers();const n=$('#cQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)},350)};
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=map[b.dataset.c];modal(c.name,`<p>${telLink(c.phone)} · ${esc(c.gov||'')}</p><ul class="list">${c.os.map(o=>`<li>#${o.no} · ${esc(fmtD(o.date))} · ${(o.items||[]).map(i=>esc(itemTxt(i))).join('، ')} ${stBadge(o.status)} <b>${usd(codOf(o))}</b></li>`).join('')}</ul>`)})};

/* ---------- places ---------- */
const PT=['مستودع','مطبعة','خياط','مورّد كنزات','تغليف','مصوّر','محل','غير ذلك'];
R.places=()=>{const el=$('#v-places'),pl=Object.values(D.places).sort((a,b)=>PT.indexOf(a.type)-PT.indexOf(b.type));
  el.innerHTML=`<div class="head"><div><h1>الأماكن والموردين</h1><p>المستودع، المطبعة، الخياط، والموردين مع أرقامهم.</p></div><button id="plN" class="acc">+ مكان</button></div>
  <div class="grid g3">${pl.map(x=>`<div class="card"><span class="chip">${esc(x.type)}</span><h3 style="margin-top:8px">${esc(x.name)}</h3><p class="small">${telLink(x.phone)}${x.city?' · '+esc(x.city):''}</p>${x.note?`<p class="small mute">${esc(x.note)}</p>`:''}<button class="sm ghost" data-pe="${x.id}">تعديل</button></div>`).join('')||'<p class="mute">ضيف مطبعتك وخياطك والمورّد لتلاقي أرقامهم بسرعة.</p>'}</div>`;
  $('#plN').onclick=()=>placeForm();el.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>placeForm(D.places[b.dataset.pe]))};
function placeForm(x){const isNew=!x;x=x||{id:uid(),type:PT[1],name:'',phone:'',city:'',note:''};
  modal(isNew?'مكان جديد':'تعديل',`<div class="fgrid"><label>النوع<select id="yT">${opts(PT,x.type)}</select></label><label>الاسم<input id="yN" value="${esc(x.name)}"></label><label>الرقم<input id="yP" dir="ltr" value="${esc(x.phone)}"></label><label>المدينة / العنوان<input id="yC" value="${esc(x.city)}"></label></div><label style="margin-top:8px">ملاحظات (أسعار، مواعيد…)<textarea id="yNo">${esc(x.note)}</textarea></label>`,
    [['حفظ',()=>{const n=$('#yN').value.trim();if(!n){toast('اكتب الاسم');return false}put('places',x.id,{...x,type:$('#yT').value,name:n,phone:$('#yP').value.trim(),city:$('#yC').value.trim(),note:$('#yNo').value.trim()});render();return true},'acc'],...(isNew?[]:[['حذف',()=>{put('places',x.id,null);render();return true},'ghost']]),['إلغاء',null,'ghost']])}

/* ---------- drops ---------- */
const DS=['فكرة','تصميم','عيّنة','إنتاج','جاهز','انطلق'];
R.drops=()=>{const el=$('#v-drops'),dl=Object.values(D.drops).sort((a,b)=>(a.date||'')<(b.date||'')?-1:1);
  el.innerHTML=`<div class="head"><div><h1>الدروبات</h1><p>خطّط لكل كولكشن: التصاميم، الكميات، التكلفة، وموعد الإطلاق.</p></div><button id="drN" class="acc">+ دروب</button></div>
  <div class="grid g2">${dl.map(d=>{const days=d.date?Math.round((pd(d.date)-pd(today()))/864e5):null,cost=num(d.qty)*num(d.unit);
    return `<div class="card"><div class="row sb"><h3>${esc(d.name)}</h3><span class="chip">${esc(d.status)}</span></div>
      <p class="small mute">${d.date?esc(fmtD(d.date))+(days>=0?` · باقي ${days} يوم`:' · انطلق'):'بدون موعد'} · ${num(d.qty)} قطعة · تكلفة تقريبية ${usd(cost)}${d.price?` · ربح متوقع ${usd(num(d.qty)*(num(d.price)-num(d.unit)))}`:''}</p>
      <div class="thumbs">${(d.designs||[]).map(id=>D.designs[id]?`<img data-did="${esc(id)}" alt="${esc(D.designs[id].name)}" title="${esc(D.designs[id].name)}">`:'').join('')}</div>
      ${d.note?`<p class="small">${esc(d.note)}</p>`:''}<button class="sm ghost" data-de="${d.id}">تعديل</button></div>`}).join('')||'<p class="mute">ما في دروبات لسّا.</p>'}</div>`;
  $('#drN').onclick=()=>dropForm();el.querySelectorAll('[data-de]').forEach(b=>b.onclick=()=>dropForm(D.drops[b.dataset.de]));hydrate(el)};
function dropForm(d){const isNew=!d;d=d||{id:uid(),name:'',date:'',status:DS[0],designs:[],qty:50,unit:8,price:20,note:''};const ds=Object.values(D.designs);
  modal(isNew?'دروب جديد':'تعديل الدروب',`<div class="fgrid"><label>الاسم<input id="zN" value="${esc(d.name)}" placeholder="مثلاً: Web of Pain"></label><label>موعد الإطلاق<input id="zD" type="date" value="${esc(d.date)}"></label>
    <label>المرحلة<select id="zS">${opts(DS,d.status)}</select></label><label>الكمية<input id="zQ" inputmode="numeric" value="${d.qty}"></label><label>تكلفة القطعة $<input id="zU" inputmode="decimal" value="${d.unit}"></label><label>سعر البيع $<input id="zP" inputmode="decimal" value="${d.price||''}"></label></div>
    <p class="small mute" style="margin:10px 0 4px">التصاميم</p><div class="chips">${ds.map(x=>`<label class="ck chipck"><input type="checkbox" value="${x.id}" data-ds ${d.designs.includes(x.id)?'checked':''}>${esc(x.name)}</label>`).join('')||'<span class="mute small">ما في تصاميم بالمكتبة لسّا.</span>'}</div>
    <label style="margin-top:8px">ملاحظات<textarea id="zNo">${esc(d.note)}</textarea></label>`,
    [['حفظ',()=>{const n=$('#zN').value.trim();if(!n){toast('اكتب اسم الدروب');return false}put('drops',d.id,{...d,name:n,date:$('#zD').value,status:$('#zS').value,qty:num($('#zQ').value),unit:num($('#zU').value),price:num($('#zP').value),designs:$$('#mB [data-ds]:checked').map(x=>x.value),note:$('#zNo').value.trim()});render();return true},'acc'],
     ...(isNew?[]:[['حذف',()=>{put('drops',d.id,null);render();return true},'ghost']]),['إلغاء',null,'ghost']],true)}

/* ---------- settings ---------- */
R.prefs=()=>{const el=$('#v-prefs'),p=P();
  el.innerHTML=`<div class="head"><div><h1>الإعدادات</h1></div></div>
  <div class="grid g2"><div class="card grid" style="gap:12px;align-content:start"><h3>البراند</h3>
    <label>اسم البراند (بيطلع عالبوليصة)<input id="sB" value="${esc(p.brand)}" dir="ltr"></label>
    <label>الحرف اللي بالزاوية<input id="sL" value="${esc(p.letter)}" maxlength="3" dir="ltr"></label>
    <div><p class="small mute" style="margin:0 0 6px">اللوغو</p><div class="row">${LOGO?`<img src="${esc(LOGO)}" class="logoPrev" alt="اللوغو">`:'<span class="mute small">ما في لوغو لسّا</span>'}
      <label class="filebtn">ارفع لوغو تاني<input type="file" id="sLogo" accept="image/png,image/svg+xml,image/jpeg,image/webp" hidden></label>${p.logo?'<button class="sm ghost" id="sLogoX">رجّع لوغو زخم</button>':'<span class="small mute">(لوغو زخم الأساسي)</span>'}</div></div>
    <label>الشكل<select id="sTh">${opts([['dark','غامق'],['light','فاتح'],['auto','حسب الجهاز']],p.theme)}</select></label>
    <label>تنبيه نقص المخزون عند<input id="sLow" inputmode="numeric" value="${p.low}"></label>
    <label>الشحن عادةً على<select id="sPy">${opts([['customer','الزبون'],['us','علينا']],p.shipPayer)}</select></label>
    <label>نوع الطباعة الافتراضي<select id="sPt">${opts(['DTF','سلك سكرين','DTG','تطريز','سبلميشن'],p.printType)}</select></label></div>
  <div class="grid" style="gap:16px;align-content:start">
    <div class="card grid" style="gap:10px"><h3>سعر الدولار</h3>
      <label>1$ = كم ليرة سورية<input id="sR" inputmode="decimal" value="${p.rate?.syp||''}"></label>
      <div class="row">${AI?`<button id="sRf" class="sm">جيب سعر اليوم من النت</button>`:''}<label class="ck"><input type="checkbox" id="sRa" ${p.rateAuto?'checked':''}> حدّثه لحاله كل يوم</label></div>
      <p class="small mute" style="margin:0">${p.rate?.date?`آخر تحديث: ${esc(fmtD(p.rate.date))}${p.rate.src?' من '+esc(p.rate.src):''}`:''} ${AI&&!AIweb?'(البحث بالنت مو متاح بحسابك هلق، فـClaude رح يعطي آخر سعر بيعرفه. تأكد منه.)':''}</p></div>
    <div class="card"><h3>ألوان البراند</h3><p class="small mute">بتنستعمل بصانع التصاميم وبتنحفظ لكل تصميم.</p><div id="pal" class="pal">${p.palette.map((c,i)=>`<div class="pc"><input type="color" value="${esc(c.c)}" data-i="${i}" aria-label="${esc(c.n)}"><input value="${esc(c.n)}" data-n="${i}" aria-label="اسم اللون"><button class="sm ghost" data-x="${i}" aria-label="شيل">✕</button></div>`).join('')}</div><button class="sm ghost" id="palAdd">+ لون</button></div>
    <div class="card"><h3>ألوان الكنزات</h3><div id="scol" class="pal">${p.shirtColors.map((c,i)=>`<div class="pc"><input type="color" value="${esc(c.c)}" data-i="${i}" aria-label="${esc(c.n)}"><input value="${esc(c.n)}" data-n="${i}" aria-label="اسم اللون"><button class="sm ghost" data-x="${i}" aria-label="شيل">✕</button></div>`).join('')}</div><button class="sm ghost" id="scAdd">+ لون كنزة</button></div>
    <div class="card grid" style="gap:10px"><h3>نسخة احتياطية</h3><div class="row"><button class="sm ghost" id="bkSave">نزّل نسخة (JSON)</button><label class="filebtn sm">رجّع نسخة<input type="file" id="bkIn" accept="application/json,.json" hidden></label></div></div>
    <div class="card" id="inst"></div></div></div>`;
  const sv=(id,k,f=v=>v)=>$('#'+id).onchange=e=>{setP({[k]:f(e.target.value)});render()};
  sv('sB','brand',v=>v.trim()||'ZAKHM');sv('sL','letter',v=>v.trim()||'B');sv('sTh','theme');sv('sLow','low',v=>num(v));sv('sPy','shipPayer');sv('sPt','printType');
  $('#sR').onchange=e=>{setP({rate:{...P().rate,syp:num(e.target.value),date:today(),src:'يدوي',url:'',fetched:today()}});render()};
  $('#sRf')?.addEventListener('click',()=>fetchRate());$('#sRa').onchange=e=>setP({rateAuto:e.target.checked});
  $('#sLogo').onchange=async e=>{const f=e.target.files[0];if(!f)return;toast('عم ارفع اللوغو…');try{const ref=await storeBlob(f);setP({logo:ref});await refreshLogo();toast('انحفظ اللوغو');render()}catch(er){toast(er.message)}};
  $('#sLogoX')?.addEventListener('click',()=>{setP({logo:null});LOGO='brand/logo-label.png';render()});
  const palBind=(id,key,addId,def)=>{const box=$('#'+id),get=()=>P()[key].map(x=>({...x}));
    box.oninput=e=>{const l=get();if(e.target.dataset.i!=null)l[+e.target.dataset.i].c=e.target.value;if(e.target.dataset.n!=null)l[+e.target.dataset.n].n=e.target.value;setP({[key]:l})};
    box.onclick=e=>{if(e.target.dataset.x!=null){const l=get();l.splice(+e.target.dataset.x,1);setP({[key]:l});render()}};
    $('#'+addId).onclick=()=>{setP({[key]:[...get(),def]});render()}};
  palBind('pal','palette','palAdd',{n:'لون',c:'#888888'});palBind('scol','shirtColors','scAdd',{n:'لون',c:'#777777'});
  $('#bkSave').onclick=()=>saveFile(`zakhm-backup-${today()}.json`,new Blob([JSON.stringify({app:'zakhm',v:1,data:D})],{type:'application/json'}));
  $('#bkIn').onchange=async e=>{try{const o=JSON.parse(await e.target.files[0].text());if(!o?.data)throw 0;if(!await confirmBox('رجّع النسخة','رح تنضاف بيانات النسخة لبياناتك الحالية. متأكد؟'))return;
    for(const k in D)for(const id in (o.data[k]||{}))put(k,id,o.data[k][id]);toast('رجعت النسخة');render()}catch(er){toast('الملف مو نسخة صحيحة')}};
  $('#inst')?.remove();(async()=>{try{const dk=null,st=await dk?.install?.state?.();const b=$('#inst');if(!b)return;
    if(st==='available'){b.innerHTML='<h3>تطبيق على اللابتوب</h3><p class="small mute">نزّل زخم كتطبيق بأيقونة ونافذة لحاله.</p><button id="instB">نزّل التطبيق</button>';$('#instB').onclick=()=>dk.install.request()}
    else if(st==='installed'&&dk.install.open){b.innerHTML='<button id="instO" class="ghost">افتح تطبيق اللابتوب</button>';$('#instO').onclick=()=>dk.install.open()}else b.remove()}catch(e){$('#inst')?.remove()}})()};
