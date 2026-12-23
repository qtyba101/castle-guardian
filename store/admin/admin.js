'use strict';
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.').replace(/[,٬]/g,''));return isFinite(n)&&n>0?n:0};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const copy=o=>JSON.parse(JSON.stringify(o));
const LS='zakhm-store-gh',BRANCH='main',SIZES=['S','M','L','XL','2XL','3XL'];
const COLORS=[{n:'أسود',c:'#19191b'},{n:'أبيض',c:'#ece9e4'},{n:'أحمر',c:'#b8161e'},{n:'رمادي',c:'#6f7175'},{n:'كحلي',c:'#1b2233'},{n:'خمري',c:'#5d0f16'},{n:'بيج',c:'#cdbb9a'},{n:'زيتي',c:'#4a4d33'}];
// Repository is derived from the GitHub Pages address (<owner>.github.io/<repo>/store/admin/).
const m=location.hostname.match(/^(.+)\.github\.io$/),REPO=m?`${m[1]}/${location.pathname.split('/')[1]}`:'qtyba101/castle-guardian';
const RAW=`https://raw.githubusercontent.com/${REPO}/${BRANCH}/store/`;
let token='',demo=false,D=null,tab='products',F={t:'',s:'',st:''},local={};
try{token=localStorage.getItem(LS)||''}catch{}

const toast=t=>{const e=$('#toast');($('#dlg').open?$('#dlg'):document.body).append(e);e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),4000)};
const busy=t=>{const e=$('#busy');($('#dlg').open?$('#dlg'):document.body).append(e);e.hidden=!t;e.firstChild.textContent=t||''};
const src=u=>local[u]||(u.startsWith('blob:')?u:demo?'../'+u:RAW+u);

/* ---------- GitHub ---------- */
async function gh(path,opt={},raw){
  let r;try{r=await fetch(`https://api.github.com/repos/${REPO}${path}`,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}})}
  catch{throw new Error('ما في اتصال بالإنترنت، أو GitHub مو شغّال هلق.')}
  if(r.ok)return r.status===204?null:r.json();
  const e=new Error({401:'مفتاح الربط غلط أو خلصت مدته. اعمل مفتاح جديد من تبويب الربط.',403:'المفتاح ما معه صلاحية كتابة. لازم Contents تكون Read and write.',404:'المفتاح ما بيوصل لمشروع المتجر. تأكد إنك اخترت castle-guardian.'}[r.status]||`GitHub رد بخطأ ${r.status}.`);e.status=r.status;throw e}
const post=(p,b,method='POST')=>gh(p,{method,body:JSON.stringify(b)});
const refs=d=>new Set([d.settings.heroImage,...d.products.flatMap(p=>[...(p.images||[]),p.video])].filter(u=>u?.startsWith('media/')));
const b64=blob=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.onerror=()=>no(new Error('ما قدرنا نقرأ الملف.'));f.readAsDataURL(blob)});
const readStore=ref=>gh(`/contents/store/data/store.json?ref=${ref}`,{},true);

// Applies `change` to the newest published data, so edits from two devices do not overwrite each other.
// Data and media go out in one commit, which means one site rebuild.
async function publish(msg,change,files=[]){
  if(demo){change(D);files.forEach(f=>local[f.path]=f.url);render();toast('تم (تجربة، ما انحفظ عالموقع)');return true}
  busy('عم ننشر على الموقع…');
  try{
    const up=[];for(const[i,f]of files.entries()){busy(`عم نرفع الملفات ${i+1} من ${files.length}…`);up.push({path:'store/'+f.path,mode:'100644',type:'blob',sha:(await post('/git/blobs',{content:await b64(f.blob),encoding:'base64'})).sha})}
    busy('عم ننشر على الموقع…');
    for(let n=0;;n++){
      const head=(await gh(`/git/ref/heads/${BRANCH}`)).object.sha,base=(await gh(`/git/commits/${head}`)).tree.sha;
      const next=await readStore(head),before=refs(next);change(next);const after=refs(next),gone=[...before].filter(x=>!after.has(x));
      const have=gone.length?new Set((await gh(`/contents/store/media?ref=${head}`)).map(f=>'media/'+f.name)):new Set();
      const tree=await post('/git/trees',{base_tree:base,tree:[...up,{path:'store/data/store.json',mode:'100644',type:'blob',content:JSON.stringify(next,null,1)+'\n'},...gone.filter(x=>have.has(x)).map(x=>({path:'store/'+x,mode:'100644',type:'blob',sha:null}))]});
      const c=await post('/git/commits',{message:msg,tree:tree.sha,parents:[head]});
      try{await post(`/git/refs/heads/${BRANCH}`,{sha:c.sha,force:false},'PATCH')}catch(e){if((e.status===422||e.status===409)&&n<3)continue;throw e}
      D=next;files.forEach(f=>local[f.path]=f.url);break}
    render();toast('انحفظ. بيظهر على الموقع خلال دقيقة أو دقيقتين.');return true
  }catch(e){console.error(e);toast(e.message);return false}finally{busy('')}}

async function photo(file){let im;const u=URL.createObjectURL(file);
  try{im=new Image();im.src=u;await im.decode()}catch{throw new Error(`الصورة ${file.name} نوعها غير مدعوم. استعمل JPG أو PNG.`)}
  const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));return{path:`media/${uid()}.jpg`,blob,url:URL.createObjectURL(blob)}}
function clip(file){const ext={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[file.type];if(!ext)throw new Error('نوع الفيديو غير مدعوم. استعمل MP4.');
  if(file.size>25*1048576)throw new Error('الفيديو أكبر من 25 ميغا. قصّره، أو حط رابطه من إنستغرام أو يوتيوب.');return{path:`media/${uid()}.${ext}`,blob:file,url:URL.createObjectURL(file)}}

/* ---------- views ---------- */
const total=p=>Object.values(p.stock||{}).reduce((a,n)=>a+(+n||0),0);
const TABS=[['products','المنتجات'],['sections','الأقسام'],['shop','المتجر'],['link','الربط']];
function render(){
  $('#mode').hidden=!demo;$('#mode').textContent='وضع التجربة: التعديلات ما بتنحفظ. اربط التطبيق من تبويب الربط.';
  if(!D){$('#tabs').innerHTML='';$('#main').innerHTML=linkView();return}
  $('#tabs').innerHTML=TABS.map(([k,t])=>`<button data-tab="${k}" aria-pressed="${k===tab}">${t}</button>`).join('');
  $('#main').innerHTML={products:prodView,sections:secView,shop:shopView,link:linkView}[tab]();if(tab==='products')rows()}
function prodView(){const p=D.products,s=p.filter(x=>x.sample).length;
  return `<div class="row sb"><h1>المنتجات</h1><button data-act="new">أضف منتج</button></div>
  <div class="stats"><div><b>${p.filter(x=>!x.hidden).length}</b><span>معروض</span></div><div><b>${p.filter(x=>x.hidden).length}</b><span>مخفي</span></div><div><b>${p.reduce((a,x)=>a+total(x),0)}</b><span>قطعة بالمخزون</span></div><div><b>${p.filter(x=>!total(x)).length}</b><span>نفد</span></div></div>
  ${s?`<div class="row sb box"><p>في ${s} نماذج للعرض، والزبون ما بيقدر يطلبها.</p><button class="line" data-act="clean">احذف النماذج</button></div>`:''}
  <div class="find"><input id="fT" type="search" placeholder="ابحث عن منتج" aria-label="بحث" value="${esc(F.t)}"><select id="fS" aria-label="القسم"><option value="">كل الأقسام</option>${D.sections.map(x=>`<option value="${esc(x.id)}" ${F.s===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><select id="fX" aria-label="الحالة">${[['','كل الحالات'],['on','معروض'],['off','مخفي'],['out','نفد']].map(([v,t])=>`<option value="${v}" ${F.st===v?'selected':''}>${t}</option>`).join('')}</select></div><div id="rows"></div>`}
function rows(){const w=F.t.trim().toLowerCase(),l=D.products.filter(p=>(!w||p.name.toLowerCase().includes(w))&&(!F.s||p.sections?.includes(F.s))&&(!F.st||(F.st==='on'?!p.hidden:F.st==='off'?p.hidden:!total(p)))).sort((a,b)=>(b.created||0)-(a.created||0));
  $('#rows').innerHTML=l.map(p=>`<div class="p">${p.images?.[0]?`<img src="${esc(src(p.images[0]))}" alt="" loading="lazy">`:'<i></i>'}<div><h3>${esc(p.name)}</h3><p>$${esc(p.price)}${p.old>p.price?` <s class="note">$${esc(p.old)}</s>`:''} · ${total(p)} قطعة</p><p>${p.sample?'<span class="b">نموذج</span>':''}${p.hidden?'<span class="b">مخفي</span>':''}${!total(p)?'<span class="b r">نفد</span>':''}<span class="note">${esc(D.sections.filter(s=>p.sections?.includes(s.id)).map(s=>s.name).join('، '))}</span></p></div>
  <div class="row"><button data-act="edit" data-id="${esc(p.id)}">عدّل</button><button class="line" data-act="hide" data-id="${esc(p.id)}">${p.hidden?'اعرض':'أخفِ'}</button><button class="line" data-act="dup" data-id="${esc(p.id)}">انسخ</button></div></div>`).join('')||'<p class="note">ما في منتجات هون. اضغط «أضف منتج» لتبدأ.</p>'}
const secView=()=>`<div class="row sb"><h1>الأقسام</h1><button data-act="secAdd">أضف قسم</button></div><p class="note">ترتيبها هون هو ترتيبها بالمتجر. قسم «العروض» بيطلع لحاله لما تحط سعر قديم لمنتج.</p><form id="secs" class="box">${D.sections.map((s,i)=>secRow(s,i)).join('')}</form><button data-act="secSave">احفظ الأقسام</button>`;
const secRow=s=>`<div class="sec row" data-id="${esc(s.id)}"><input aria-label="اسم القسم" class="sn" value="${esc(s.name)}" style="flex:1 1 150px;width:auto"><input aria-label="وصف قصير" placeholder="وصف قصير" class="sd" value="${esc(s.desc)}" style="flex:2 1 200px;width:auto"><label class="ck"><input type="checkbox" class="sh" ${s.hidden?'':'checked'}>ظاهر</label><button type="button" class="line" data-act="secUp" aria-label="لفوق">▲</button><button type="button" class="line" data-act="secDown" aria-label="لتحت">▼</button><button type="button" class="line" data-act="secDel">احذف</button></div>`;
const f=(k,t,v,x='')=>`<label>${t}<input id="${k}" value="${esc(v)}" ${x}></label>`,ta=(k,t,v,r=3)=>`<label>${t}<textarea id="${k}" rows="${r}">${esc(v)}</textarea></label>`;
let hero=null;
function shopView(){const s=D.settings;hero=null;return `<div class="row sb"><h1>المتجر</h1><button data-act="shopSave">احفظ</button></div>
  <div class="box"><h2>التواصل والموقع</h2><div class="two">${f('x-whatsapp','رقم واتساب مع رمز البلد',s.whatsapp,'dir="ltr" inputmode="tel" placeholder="9639xxxxxxxx"')}${f('x-instagram','رابط إنستغرام',s.instagram,'dir="ltr" placeholder="https://"')}${f('x-facebook','رابط فيسبوك',s.facebook,'dir="ltr" placeholder="https://"')}${f('x-tiktok','رابط تيك توك',s.tiktok,'dir="ltr" placeholder="https://"')}${f('x-telegram','رابط تيليغرام',s.telegram,'dir="ltr" placeholder="https://"')}${f('x-mapUrl','رابط الموقع على الخريطة',s.mapUrl,'dir="ltr" placeholder="https://"')}${f('x-address','العنوان',s.address)}${f('x-hours','أوقات الدوام',s.hours)}</div></div>
  <div class="box"><h2>واجهة المتجر</h2>${f('x-announce','الشريط الأحمر فوق',s.announce)}${f('x-heroTitle','العنوان الكبير',s.heroTitle)}${ta('x-heroText','النص تحت العنوان',s.heroText,2)}<div class="row"><span class="btn line file">غيّر صورة الواجهة<input type="file" id="heroF" accept="image/*" aria-label="صورة الواجهة"></span>${s.heroImage?'<label class="ck"><input type="checkbox" id="heroX">ارجع للصورة الأصلية</label>':''}<span class="note" id="heroN"></span></div></div>
  <div class="box"><h2>عبارات الثقة</h2><p class="note">اكتب بس يلي بتلتزم فيه. العبارة الفاضية ما بتظهر.</p>${[0,1,2,3].map(i=>`<div class="two">${f('t'+i,'العبارة '+(i+1),s.trust?.[i]?.t)}${f('d'+i,'شرحها',s.trust?.[i]?.d)}</div>`).join('')}</div>
  <div class="box"><h2>السعر والسياسات</h2>${f('x-rate','سعر الدولار بالليرة (اتركه فاضي إذا بدك تعرض بالدولار بس)',s.rate||'','inputmode="decimal"')}${ta('x-shipping','الشحن والدفع',s.shipping)}${ta('x-returns','سياسة التبديل والإرجاع',s.returns)}${ta('x-about','نبذة عن زخم',s.about,2)}</div><button data-act="shopSave">احفظ</button>`}
const linkView=()=>`<h1>${D&&!demo?'الربط':'اربط التطبيق بالموقع'}</h1>${token&&D&&!demo?`<div class="box"><p>التطبيق مربوط بـ <bdi dir="ltr">${esc(REPO)}</bdi>، وكل حفظ بينزل على الموقع.</p><button class="line" data-act="out">افصل هالجهاز</button></div>`:`<p>مرة وحدة على كل جهاز. المفتاح هو كلمة سر التطبيق، لا تعطيه لحدا.</p><div class="box"><ol><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">افتح صفحة المفاتيح على GitHub</a> وسجّل دخولك.</li><li>بخانة Token name اكتب zakhm، وبـ Expiration اختار المدة يلي بدك ياها.</li><li>بـ Repository access اختار Only select repositories، وبعدين castle-guardian.</li><li>بـ Permissions أضف Contents وخليها Read and write.</li><li>اضغط Generate token، انسخ المفتاح، والصقه هون.</li></ol><form id="login"><label>المفتاح<input id="tok" type="password" dir="ltr" autocomplete="off" placeholder="github_pat_…"></label></form><div class="row"><button data-act="login">اربط</button>${demo?'':'<button class="line" data-act="demo">جرّب بدون ربط</button>'}</div><p class="note">المفتاح بينحفظ على هالجهاز بس. إذا ضاع جهازك، احذف المفتاح من GitHub.</p></div>`}`;

/* ---------- product form ---------- */
let P=null,files=[],dirty=false;
function open(p){P=copy(p);files=[];dirty=false;$('#dlg').innerHTML=form();parts();$('#dlg').showModal()}
function form(){return `<div class="bar"><h2>${D.products.some(x=>x.id===P.id)?'عدّل المنتج':'منتج جديد'}</h2><button class="line" data-act="close">إلغاء</button><button data-act="save">احفظ وانشر</button></div><form>
 <div class="box"><h2>الصور والفيديو</h2><div class="imgs" id="imgs"></div><div class="row"><span class="btn line file">أضف صور<input type="file" id="pImg" accept="image/*" multiple aria-label="أضف صور"></span><span class="btn line file">أضف فيديو<input type="file" id="pVid" accept="video/mp4,video/webm,video/quicktime" aria-label="أضف فيديو"></span></div><p class="note">أول صورة هي الغلاف. الأفضل صور طولية. الفيديو لحد 25 ميغا.</p>${f('pVu','أو رابط فيديو',P.videoUrl,'dir="ltr" placeholder="https://"')}</div>
 <div class="box"><h2>المعلومات</h2><div class="two">${f('pN','اسم المنتج',P.name)}${f('pT','النوع',P.type,'list="types" placeholder="كنزة، هودي…"')}<datalist id="types">${['كنزة نص كم','كنزة كم طويل','هودي','بنطلون','شورت','جاكيت','طاقية'].map(x=>`<option value="${x}">`).join('')}</datalist>${f('pP','السعر بالدولار',P.price||'','inputmode="decimal"')}${f('pO','السعر قبل الخصم (اختياري)',P.old||'','inputmode="decimal"')}</div>${ta('pD','الوصف',P.desc,4)}<div class="two">${f('pF','القماش',P.fabric,'placeholder="قطن 100%، 240 غرام"')}${f('pC','القَصّة',P.fit,'placeholder="أوفر سايز"')}${f('pW','العناية',P.care)}${f('pA','موعد نزول الدروب (اختياري)',P.dropAt,'type="date"')}</div></div>
 <div class="box"><h2>الأقسام</h2><div class="chips" id="pS"></div></div>
 <div class="box"><h2>الألوان والمقاسات</h2><div class="chips" id="pCol"></div><div class="row"><input id="cn" placeholder="اسم لون تاني" aria-label="اسم لون تاني" style="width:170px"><input type="color" id="cc" value="#7a1f2a" aria-label="درجة اللون"><button type="button" class="line" data-act="colAdd">أضف اللون</button></div><div class="chips" id="pZ"></div></div>
 <div class="box"><h2>الكمية لكل لون ومقاس</h2><div class="scroll" id="pQ"></div></div>
 <div class="box"><h2>قياسات القطعة بالسم (اختياري)</h2><div class="scroll" id="pH"></div></div>
 <div class="box"><label class="ck"><input type="checkbox" id="pV" ${P.hidden?'':'checked'}>ظاهر بالمتجر</label><label class="ck"><input type="checkbox" id="pX" ${P.featured?'checked':''}>مميز، يطلع أول القسم</label></div>
 ${D.products.some(x=>x.id===P.id)?'<button type="button" class="line" data-act="del">احذف المنتج</button>':''}</form>`}
function parts(){
  $('#imgs').innerHTML=P.images.map((u,i)=>`<div><img src="${esc(src(u))}" alt="صورة ${i+1}"><div class="row"><button type="button" class="line" data-act="imF" data-i="${i}" ${i?'':'disabled'} aria-label="قدّم الصورة">▶</button><button type="button" class="line" data-act="imX" data-i="${i}" aria-label="احذف الصورة">✕</button></div></div>`).join('')+(P.video?`<div><video src="${esc(src(P.video))}" muted playsinline controls></video><div class="row"><button type="button" class="line" data-act="viX" aria-label="احذف الفيديو">✕</button></div></div>`:'');
  $('#pS').innerHTML=D.sections.map(s=>`<button type="button" data-sec="${esc(s.id)}" aria-pressed="${P.sections.includes(s.id)}">${esc(s.name)}</button>`).join('');
  const all=[...COLORS,...P.colors.filter(c=>!COLORS.some(x=>x.n===c.n))];
  $('#pCol').innerHTML=all.map(c=>`<button type="button" data-col="${esc(c.n)}" data-hex="${esc(c.c)}" aria-pressed="${P.colors.some(x=>x.n===c.n)}"><i style="background:${/^#[0-9a-f]{3,8}$/i.test(c.c)?c.c:'#777'}"></i>${esc(c.n)}</button>`).join('');
  $('#pZ').innerHTML=[...SIZES,'مقاس واحد'].map(z=>`<button type="button" data-size="${z}" aria-pressed="${P.sizes.includes(z)}">${z}</button>`).join('');
  const cs=P.colors.length?P.colors.map(c=>c.n):[''];
  $('#pQ').innerHTML=P.sizes.length?`<table><tr><th></th>${P.sizes.map(z=>`<th>${esc(z)}</th>`).join('')}</tr>${cs.map(c=>`<tr><th>${esc(c||'الكمية')}</th>${P.sizes.map(z=>`<td><input inputmode="numeric" data-st="${esc(c+'|'+z)}" aria-label="${esc(c+' '+z)}" value="${+P.stock[c+'|'+z]||0}"></td>`).join('')}</tr>`).join('')}</table>`:'<p class="note">اختار المقاسات أول.</p>';
  $('#pH').innerHTML=P.sizes.length?`<table><tr><th></th>${P.sizes.map(z=>`<th>${esc(z)}</th>`).join('')}</tr>${[['w','العرض'],['l','الطول']].map(([k,t])=>`<tr><th>${t}</th>${P.sizes.map(z=>`<td><input inputmode="decimal" data-ch="${k}" data-z="${esc(z)}" aria-label="${t} ${esc(z)}" value="${esc(P.chart?.[z]?.[k]||'')}"></td>`).join('')}</tr>`).join('')}</table>`:'<p class="note">اختار المقاسات أول.</p>'}
const blank=()=>({id:uid(),name:'',type:'',desc:'',price:0,old:0,sections:D.sections[0]?[D.sections[0].id]:[],colors:[],sizes:['M','L','XL'],stock:{},images:[],video:'',videoUrl:'',fabric:'',fit:'',care:'',chart:{},dropAt:'',featured:false,hidden:false,created:Date.now()});
const badUrl=u=>u&&!/^https:\/\//.test(u);
async function save(){const g=k=>$('#'+k).value.trim();
  Object.assign(P,{name:g('pN'),type:g('pT'),desc:g('pD'),price:num(g('pP')),old:num(g('pO')),fabric:g('pF'),fit:g('pC'),care:g('pW'),dropAt:g('pA'),videoUrl:g('pVu'),hidden:!$('#pV').checked,featured:$('#pX').checked});
  const err=!P.name?['pN','اكتب اسم المنتج']:!P.price?['pP','اكتب السعر']:P.old&&P.old<=P.price?['pO','السعر قبل الخصم لازم يكون أعلى من السعر']:badUrl(P.videoUrl)?['pVu','الرابط لازم يبدأ بـ https://']:!P.sizes.length?['pN','اختار مقاس واحد على الأقل']:null;
  if(err){toast(err[1]);$('#'+err[0]).focus();return}
  delete P.sample;const ks=new Set((P.colors.length?P.colors.map(c=>c.n):['']).flatMap(c=>P.sizes.map(z=>c+'|'+z)));P.stock=Object.fromEntries(Object.entries(P.stock).filter(([k])=>ks.has(k)));
  const v=copy(P),used=files.filter(x=>v.images.includes(x.path)||v.video===x.path);
  if(await publish('متجر زخم: حفظ منتج',d=>{const i=d.products.findIndex(x=>x.id===v.id);i<0?d.products.push(v):d.products[i]=v},used)){dirty=false;$('#dlg').close()}}
const close=()=>{if(!dirty||confirm('في تعديلات ما انحفظت. بدك تطلع؟')){dirty=false;$('#dlg').close()}};
const readSecs=()=>$$('.sec').map(e=>({id:e.dataset.id,name:e.querySelector('.sn').value.trim(),desc:e.querySelector('.sd').value.trim(),hidden:!e.querySelector('.sh').checked}));

async function connect(t){token=t;busy('عم نربط…');try{D=await readStore(BRANCH);demo=false;tab='products';try{localStorage.setItem(LS,t)}catch{}render()}catch(e){if(e.status===401){try{localStorage.removeItem(LS)}catch{}token=''}render();toast(e.message)}finally{busy('')}}
const patch=(id,msg,fn)=>publish(msg,d=>{const p=d.products.find(x=>x.id===id);if(p)fn(p,d)});
const A={
  login(){const t=$('#tok').value.trim();t?connect(t):toast('الصق المفتاح أول')},
  async demo(){D=await(await fetch('../data/store.json')).json();demo=true;tab='products';render()},
  out(){if(confirm('بدك تفصل هالجهاز عن المتجر؟')){try{localStorage.removeItem(LS)}catch{}token='';D=null;render()}},
  new(){open(blank())},edit(b){open(D.products.find(p=>p.id===b.dataset.id))},
  hide(b){const h=!D.products.find(p=>p.id===b.dataset.id).hidden;return patch(b.dataset.id,'متجر زخم: إظهار أو إخفاء منتج',p=>p.hidden=h)},
  dup(b){const p=copy(D.products.find(p=>p.id===b.dataset.id));open({...p,id:uid(),name:p.name+' (نسخة)',created:Date.now()});dirty=true},
  clean(){if(confirm('نحذف كل النماذج من المتجر؟'))return publish('متجر زخم: حذف النماذج',d=>{d.products=d.products.filter(p=>!p.sample)})},
  close,save,
  async del(){if(confirm(`نحذف «${P.name}» نهائيًا من المتجر؟`)){const id=P.id;if(await publish('متجر زخم: حذف منتج',d=>{d.products=d.products.filter(p=>p.id!==id)})){dirty=false;$('#dlg').close()}}},
  imF(b){const i=+b.dataset.i;[P.images[i-1],P.images[i]]=[P.images[i],P.images[i-1]];parts()},imX(b){P.images.splice(+b.dataset.i,1);parts()},viX(){P.video='';parts()},
  colAdd(){const n=$('#cn').value.trim().replace(/\|/g,'');if(!n)return toast('اكتب اسم اللون');if(!P.colors.some(c=>c.n===n))P.colors.push({n,c:$('#cc').value});$('#cn').value='';parts()},
  secAdd(){$('#secs').insertAdjacentHTML('beforeend',secRow({id:uid(),name:'',desc:''}));$('.sec:last-child .sn').focus()},
  secUp(b){const e=b.closest('.sec');e.previousElementSibling?.before(e);b.focus()},secDown(b){const e=b.closest('.sec');e.nextElementSibling?.after(e);b.focus()},
  secDel(b){const e=b.closest('.sec'),n=D.products.filter(p=>p.sections?.includes(e.dataset.id)).length;if(!n||confirm(`بهالقسم ${n} منتجات. رح يضلوا بالمتجر بس بدون هالقسم. نكمل؟`))e.remove()},
  secSave(){const l=readSecs();if(l.some(s=>!s.name))return toast('في قسم بدون اسم');const ids=new Set(l.map(s=>s.id));return publish('متجر زخم: تعديل الأقسام',d=>{d.sections=l;d.products.forEach(p=>p.sections=(p.sections||[]).filter(i=>ids.has(i)))})},
  shopSave(){const v={};$$('[id^="x-"]').forEach(e=>v[e.id.slice(2)]=e.value.trim());v.rate=num(v.rate);
    let w=v.whatsapp.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'').replace(/^00/,'');if(/^09\d{8}$/.test(w))w='963'+w.slice(1);if(w&&(w.length<10||w[0]==='0')){toast('اكتب رقم واتساب مع رمز البلد، مثل 9639xxxxxxxx');return $('#x-whatsapp').focus()}v.whatsapp=w;
    for(const k of['instagram','facebook','tiktok','telegram','mapUrl'])if(badUrl(v[k])){toast('الرابط لازم يبدأ بـ https://');return $('#x-'+k).focus()}
    v.trust=[0,1,2,3].map(i=>({t:$('#t'+i).value.trim(),d:$('#d'+i).value.trim()})).filter(x=>x.t);const h=hero;if(h)v.heroImage=h.path;else if($('#heroX')?.checked)v.heroImage='';
    return publish('متجر زخم: تعديل معلومات المتجر',d=>Object.assign(d.settings,v),h?[h]:[])}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){tab=d.tab;render()}else if(d.act){if(b.closest('#dlg form')&&d.act!=='del')dirty=true;A[d.act](b)}
  else if(d.sec){P.sections=P.sections.includes(d.sec)?P.sections.filter(x=>x!==d.sec):[...P.sections,d.sec];dirty=true;parts()}
  else if(d.col){P.colors=P.colors.some(c=>c.n===d.col)?P.colors.filter(c=>c.n!==d.col):[...P.colors,{n:d.col,c:d.hex}];dirty=true;parts()}
  else if(d.size){P.sizes=P.sizes.includes(d.size)?P.sizes.filter(x=>x!==d.size):[...SIZES,'مقاس واحد'].filter(z=>z===d.size||P.sizes.includes(z));dirty=true;parts()}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(t.closest('#dlg'))dirty=true;
  if(d.st)P.stock[d.st]=Math.floor(num(t.value));else if(d.ch){P.chart||={};(P.chart[d.z]||={})[d.ch]=num(t.value)}
  else if(['fT','fS','fX'].includes(t.id)){F={t:$('#fT').value,s:$('#fS').value,st:$('#fX').value};rows()}});
document.addEventListener('change',async e=>{const t=e.target,l=[...(t.files||[])];if(!l.length)return;busy('عم نجهّز الملفات…');
  try{if(t.id==='pImg')for(const x of l){const p=await photo(x);files.push(p);local[p.path]=p.url;P.images.push(p.path)}
    if(t.id==='pVid'){const v=clip(l[0]);files.push(v);local[v.path]=v.url;P.video=v.path}
    if(t.id==='heroF'){hero=await photo(l[0]);$('#heroN').textContent='الصورة جاهزة، اضغط احفظ.'}
  }catch(x){toast(x.message)}finally{busy('');t.value='';if($('#dlg').open)parts()}});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='login')A.login()});
$('#dlg').addEventListener('cancel',e=>{e.preventDefault();close()});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
token?connect(token):render();
}
