// تطبيق دراسة قتيبة: التراكمات، البرنامج، المؤقت، المساعد الذكي، خرائط المفاهيم، ورقة القوانين، البطاقات، الملاحظات، الإحصائيات
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AN=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const today=()=>ymd(new Date());
const dDiff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const DAYN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const fmtD=s=>{const d=pd(s);return `${DAYN[d.getDay()]} ${AN(d.getDate())} ${MON[d.getMonth()]}`};
const hm=m=>{m=Math.round(m);return `${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};
const toM=s=>{const[h,m]=(s||'16:00').split(':').map(Number);return h*60+(m||0)};
const dur=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?`${AN(h)} س${r?` و${AN(r)} د`:''}`:`${AN(r)} د`};
const COLORS=['#0e6e64','#ff5a3c','#3a6ea5','#c2185b','#8a5a00','#6a4fb3','#2e7d32','#d97706','#0f766e','#b91c1c'];
const STN=['ما بلّشت','نصّه','خلص'];

/* ---------- storage: claude db (per-user, private) with a local copy ---------- */
const LS='qutaiba-study-v1';
const D={subjects:{},plan:{},days:{},cards:{},notes:{},maps:{},sheets:{},meta:{}};
try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o)for(const k in D)D[k]=o[k]||{}}catch(e){}
let db=null,base='';
const lsSave=()=>{try{localStorage.setItem(LS,JSON.stringify(D))}catch(e){}};
const wq=[];let wbusy=false;
function put(c,id,v){if(v==null)delete D[c][id];else D[c][id]=v;lsSave();if(db){wq.push([c,id,v]);pump()}}
async function pump(){if(wbusy)return;wbusy=true;setSync('saving');
  while(wq.length){const[c,id,v]=wq.shift();if(wq.some(w=>w[0]===c&&w[1]===id))continue;
    try{const r=db.doc(`${base}${c}/${id}`);v==null?await r.delete():await r.set(v)}catch(e){console.warn(e);setSync('err')}}
  wbusy=false;setSync('ok')}
function setSync(s){$('#sync').textContent={ok:'محفوظ بحسابك ✓',saving:'عم يحفظ…',err:'تعذّر الحفظ بالحساب، محفوظ على الجهاز',local:'محفوظ على هذا الجهاز'}[s]}
async function connect(){
  return;
  try{const[dbx,u]=await Promise.all([c.use('db'),c.use('user')]);if(!dbx||!u)return;const id=await u.id();if(!id)return;
    const b=`data/users/${id}/lists/`,cols=Object.keys(D);
    const res=await Promise.race([Promise.all(cols.map(k=>dbx.collection(b+k).get())),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),10000))]);
    db=dbx;base=b;const up=[];
    cols.forEach((k,i)=>{const snap=res[i],docs=snap.docs||[];
      if(docs.length){const o={};docs.forEach(d=>{const v=d.data();o[v.id||d.id]=v});
        for(const lid in D[k])if(!o[lid])up.push([k,lid,D[k][lid]]); // local-only items move to the account
        D[k]={...o,...Object.fromEntries(up.filter(u=>u[0]===k).map(u=>[u[1],u[2]]))}}
      else if(!snap.metadata?.fromCache)for(const lid in D[k])up.push([k,lid,D[k][lid]])});
    lsSave();up.forEach(([k,i,v])=>wq.push([k,i,v]));pump();setSync('ok');render()}
  catch(e){console.warn(e);setSync('local')}}

/* ---------- settings ---------- */
const DEFS={id:'settings',name:'قتيبة',theme:'auto',start:'16:00',blk:50,brk:10,hours:[4,4,4,4,4,6,5],deadline:'',pomo:25,pbrk:5,lbrk:15,branch:''};
const P=()=>({...DEFS,...(D.meta.settings||{})});
const setP=o=>put('meta','settings',{...P(),...o});
function applyTheme(){const t=P().theme;if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t}

/* ---------- helpers ---------- */
const subs=()=>Object.values(D.subjects).sort((a,b)=>(a.order||0)-(b.order||0));
const sub=id=>D.subjects[id];
const remOf=l=>l.status===2?0:l.doneMins?Math.max(0,l.mins-l.doneMins):Math.round(l.mins*(l.status===1?.5:1));
const subRem=s=>s.lessons.reduce((a,l)=>a+remOf(l),0);
const subTot=s=>s.lessons.reduce((a,l)=>a+l.mins,0);
const subPct=s=>{const t=subTot(s);return t?Math.round((t-subRem(s))/t*100):0};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function modal(title,html,btns){$('#mT').textContent=title;$('#mB').innerHTML=html;$('#mR').innerHTML='';
  return new Promise(res=>{btns.forEach(([t,v,cls])=>{const b=document.createElement('button');b.textContent=t;if(cls)b.className=cls;b.onclick=()=>{$('#modal').hidden=true;res(v)};$('#mR').appendChild(b)});$('#modal').hidden=false})}
const confirmBox=(t,msg)=>modal(t,`<p>${esc(msg)}</p>`,[['نعم',true,'acc'],['لا',false,'ghost']]);
const subOpts=(sel,all)=>(all?`<option value="">كل المواد</option>`:'')+subs().map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${esc(s.name)}</option>`).join('');
function dayLog(d){return D.days[d]||{id:d,m:{}}}
function addMinutes(sid,mins){if(mins<.5)return;const d=today(),L=dayLog(d);L.m={...L.m};L.m[sid||'_']=(L.m[sid||'_']||0)+mins;put('days',d,{...L});checkBadges()}
const dayTotal=d=>Object.values(dayLog(d).m).reduce((a,b)=>a+b,0);

/* ---------- AI (Claude) ---------- */
let AI=null,AIimg=false;
/* backup: no AI */
const ROLE='أنت مدرّس خبير بمنهاج البكالوريا السوري، وتحكي مع الطالب قتيبة بلهجة شامية بسيطة وواضحة. ';
async function ask(prompt,{json=false,images=[],tier='default',onText}={}){
  if(!AI)throw new Error('الذكاء الاصطناعي مو متاح بهالنسخة. افتح التطبيق من Claude.');
  const o={modelTier:tier};if(images.length)o.images=images;if(onText)o.onText=onText;
  try{return json?await AI.json(prompt,o):(await AI(prompt,o)).text}
  catch(e){if(e?.code==='not_granted')throw new Error('لازم توافق على استخدام Claude بالتطبيق أول مرة.');if(e?.code==='rate_limited')throw new Error('وصلت للحد المسموح هلق، جرّب بعد شوي.');throw new Error(e?.message||'صار خطأ بالاتصال مع Claude')}}
async function shrink(file){ // images ≤1600px JPEG
  try{const bmp=await createImageBitmap(file),k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=bmp.width*k;c.height=bmp.height*k;
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',.88))}catch(e){return file}}
function imgPicker(id,store){ // binds a file input + thumbs
  const inp=$('#'+id),th=$('#'+id+'T');
  inp.onchange=async()=>{for(const f of inp.files){if(!f.type.startsWith('image/'))continue;store.push(await shrink(f))}inp.value='';draw()};
  function draw(){th.innerHTML=store.map((b,i)=>`<img src="${URL.createObjectURL(b)}" alt="صورة ${AN(i+1)}" data-i="${i}" title="اضغط للحذف">`).join('');
    th.querySelectorAll('img').forEach(im=>im.onclick=()=>{store.splice(+im.dataset.i,1);draw()})}
  draw()}
const busy=t=>`<div class="busy"><div class="spin"></div>${esc(t)}</div>`;
function katexR(tex,disp){try{return window.katex?katex.renderToString(tex,{throwOnError:false,displayMode:disp,output:'html'}):esc(tex)}catch(e){return esc(tex)}}
function md(t){ // tiny safe markdown: headings, lists, bold, $math$
  const out=[];let list=null,ord=false;
  const inl=s=>s.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g).map(p=>{if(p.length>2&&p[0]==='$'&&p.at(-1)==='$'){const d=p.startsWith('$$');return katexR(p.slice(d?2:1,d?-2:-1),d)}
    return esc(p).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}).join('');
  const flush=()=>{if(list){out.push(`<${ord?'ol':'ul'}>${list.map(x=>`<li>${x}</li>`).join('')}</${ord?'ol':'ul'}>`);list=null}};
  for(const raw of String(t||'').split('\n')){const l=raw.trim(),m=l.match(/^([-*•]|\d+[.)-])\s+(.*)/);
    if(m){const o=/\d/.test(m[1]);if(list&&o!==ord)flush();if(!list){list=[];ord=o}list.push(inl(m[2]));continue}
    flush();if(!l)continue;const h=l.match(/^#{1,4}\s+(.*)/);out.push(h?`<h4>${inl(h[1])}</h4>`:`<p>${inl(l)}</p>`)}
  flush();return out.join('')}

/* ---------- export (PDF / PNG) ---------- */
const libs={};const lib=u=>libs[u]??=new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>j(new Error('تعذّر تحميل أداة التصدير'));document.head.appendChild(s)});
const H2C='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
async function snap(el,scale=2){await lib(H2C);await document.fonts?.ready;return html2canvas(el,{scale,backgroundColor:'#ffffff',useCORS:true,logging:false})}
async function saveFile(name,blob){
  let dl=null;
  if(dl){try{await dl.save({filename:name,data:blob});toast('انحفظ الملف: '+name);return}catch(e){if(/declin|cancel/i.test(e?.code||e?.message||''))return;console.warn(e)}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},4000);toast('انحفظ الملف: '+name)}
async function pdfFromCanvases(cs,orient,name){await lib(JSPDF);const{jsPDF}=window.jspdf;const pdf=new jsPDF({orientation:orient,unit:'mm',format:'a4',compress:true});
  const W=orient==='l'?297:210,Hh=orient==='l'?210:297,m=6;
  cs.forEach((c,i)=>{if(i)pdf.addPage('a4',orient);const k=Math.min((W-2*m)/c.width,(Hh-2*m)/c.height),w=c.width*k,h=c.height*k;pdf.addImage(c.toDataURL('image/jpeg',.93),'JPEG',(W-w)/2,(Hh-h)/2,w,h)});
  await saveFile(name,pdf.output('blob'))}

/* ---------- navigation ---------- */
const VIEWS=[['today','اليوم'],['backlog','التراكمات'],['plan','البرنامج'],['timer','المؤقّت'],['quran','القرآن الكريم'],['maps','خرائط المفاهيم'],['sheet','ورقة القوانين'],['cards','البطاقات'],['notes','الملاحظات'],['stats','الإحصائيات'],['prefs','الإعدادات']];
let view='today';
function go(v){if(!VIEWS.some(x=>x[0]===v))v='today';view=v;if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);render();$('#main').scrollTop=0;scrollTo(0,0)}
addEventListener('hashchange',()=>go(location.hash.slice(1)));
function nav(){const due=dueCards().length;$('#nav').innerHTML=VIEWS.map(([k,n])=>`<a href="#${k}" class="${k===view?'on':''}">${n}${k==='cards'&&due?`<i>${AN(due)}</i>`:''}${k==='timer'&&T.run?'<i>●</i>':''}</a>`).join('')}
function render(){applyTheme();$('#hello').textContent='أهلاً '+P().name;nav();$$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));R[view]?.()}
const R={};

/* ================= TODAY ================= */
R.today=()=>{const el=$('#v-today'),p=P(),d=today(),h=new Date().getHours();
  const greet=h<12?'صباح الخير':h<18?'نهارك سعيد':'مساء الخير';
  if(!subs().length){el.innerHTML=`<div class="head"><div><h1>${greet} يا ${esc(p.name)}</h1><p>${fmtD(d)}</p></div></div>${emptyBox()}`;bindEmpty(el);return}
  const blocks=(D.plan[d]?.blocks||[]),mins=dayTotal(d),goal=(p.hours[new Date().getDay()]||0)*60;
  const tot=subs().reduce((a,s)=>a+subTot(s),0),rem=subs().reduce((a,s)=>a+subRem(s),0),pct=tot?Math.round((tot-rem)/tot*100):0;
  const exams=subs().filter(s=>s.exam&&dDiff(d,s.exam)>=0).sort((a,b)=>a.exam.localeCompare(b.exam));
  el.innerHTML=`<div class="head"><div><h1>${greet} يا ${esc(p.name)}</h1><p>${fmtD(d)} · ${blocks.length?`عندك ${AN(blocks.filter(b=>!b.done).length)} بلوك دراسة باقي اليوم`:'ما في برنامج لليوم'}</p></div>
    <div class="row"><button id="tStart" class="acc">ابدأ الدراسة الآن</button><a class="small" href="#plan">البرنامج كامل</a></div></div>
  <div class="hero"><div class="card"><h2 style="margin-bottom:12px">برنامج اليوم</h2>${blocks.length?`<div class="blocks">${blocks.map(blkHTML).join('')}</div>`:`<p class="mute">ما في بلوكات لليوم. روح عـ«البرنامج» واضغط «اعمل لي برنامج».</p><a href="#plan"><button>اعمل برنامج</button></a>`}</div>
   <div class="grid">
    <div class="card grid g3" style="gap:10px">
      <div class="stat"><b>${dur(mins)}</b><span>درست اليوم${goal?` من ${dur(goal)}`:''}</span><div class="bar" style="margin-top:6px"><i style="width:${goal?Math.min(100,mins/goal*100):0}%"></i></div></div>
      <div class="stat"><b>${AN(streak())} يوم</b><span>ورا بعض بدون انقطاع</span></div>
      <div class="stat"><b>${AN(pct)}٪</b><span>خلصت من التراكم</span><div class="bar" style="margin-top:6px"><i style="width:${pct}%;background:var(--acc)"></i></div></div>
    </div>
    <div class="card"><h3 style="margin-bottom:8px">الامتحانات الجاية</h3>${exams.length?exams.slice(0,5).map(s=>{const n=dDiff(d,s.exam);return`<div class="row" style="justify-content:space-between;padding:6px 0"><span class="row"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</span><b>${n===0?'اليوم!':n===1?'بكرا':`باقي ${AN(n)} يوم`}</b></div>`}).join(''):'<p class="mute small">حط مواعيد الامتحانات من «التراكمات» لتشوف العد التنازلي هون.</p>'}</div>
    <div class="card"><h3 style="margin-bottom:8px">بطاقات للمراجعة</h3><p class="mute small" style="margin:0 0 8px">${AN(dueCards().length)} بطاقة مستحقة اليوم</p><a href="#cards"><button class="ghost sm">راجعها</button></a></div>
   </div></div>`;
  bindBlocks(el,d);$('#tStart').onclick=()=>{const b=blocks.find(x=>!x.done);if(b)startBlock(d,b.id);else go('timer')}};
function blkHTML(b){const s=sub(b.sid),late=!b.done&&b.date<today();
  return`<div class="blk ${b.done?'done':''} ${late?'late':''}" data-b="${b.id}" data-d="${b.date}"><span class="tm">${b.start}–${b.end}</span><span class="cl" style="background:${s?.color||'#999'}"></span>
   <span class="tt"><b>${esc(s?.name||'مادة محذوفة')}</b><span>${esc(b.title)} — ${dur(b.mins)}</span></span>
   <span class="row" style="gap:6px"><button class="sm ghost" data-go="${b.id}" aria-label="ابدأ المؤقت">ابدأ</button><button class="chk ${b.done?'on':''}" data-ck="${b.id}" aria-label="خلّصته">${b.done?'✓':''}</button></span></div>`}
function bindBlocks(el){el.querySelectorAll('[data-ck]').forEach(b=>b.onclick=()=>{const r=b.closest('.blk');toggleBlock(r.dataset.d,b.dataset.ck)});
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const r=b.closest('.blk');startBlock(r.dataset.d,b.dataset.go)})}
function toggleBlock(d,id){const day=D.plan[d];if(!day)return;const blocks=day.blocks.map(b=>({...b}));const b=blocks.find(x=>x.id===id);if(!b)return;
  b.done=!b.done;put('plan',d,{...day,blocks});
  const s=sub(b.sid);if(s){const lessons=s.lessons.map(l=>({...l}));const l=lessons.find(x=>x.id===b.lid);
    if(l){l.doneMins=Math.max(0,(l.doneMins||0)+(b.done?b.mins:-b.mins));l.status=l.doneMins>=l.mins-1?2:l.doneMins>0?1:0;put('subjects',s.id,{...s,lessons})}}
  if(b.done)toast('عاشت إيدك! ✓');checkBadges();render()}

/* ================= BACKLOG ================= */
const PRESETS={sci:['الرياضيات','الفيزياء','الكيمياء','علم الأحياء','اللغة العربية','اللغة الإنكليزية','اللغة الفرنسية','التربية الدينية'],
  lit:['اللغة العربية','الفلسفة','التاريخ','الجغرافيا','اللغة الإنكليزية','اللغة الفرنسية','التربية الدينية','الرياضيات']};
function emptyBox(){return`<div class="empty"><h2>خلّينا نبلّش بموادك</h2><p>اختار فرعك لنحطلك مواد البكالوريا جاهزة، وبعدها بتضيف دروس كل مادة يلي عليك (التراكمات). أو ضيف المواد بنفسك.</p>
  <div class="row"><button class="acc" data-pre="sci">بكالوريا علمي</button><button class="acc" data-pre="lit">بكالوريا أدبي</button><button class="ghost" data-pre="">مادة لحالها</button></div></div>`}
function bindEmpty(el){el.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{const k=b.dataset.pre;if(!k){go('backlog');setTimeout(()=>$('#nsName')?.focus(),50);return}
  PRESETS[k].forEach((n,i)=>{const id=uid()+i;put('subjects',id,{id,name:n,color:COLORS[i%COLORS.length],exam:'',order:i,lessons:[]})});setP({branch:k});toast('انضافت المواد، هلق ضيف الدروس');go('backlog')})}
let openSub=null,onlyRem=false;
R.backlog=()=>{const el=$('#v-backlog'),ss=subs();
  const tot=ss.reduce((a,s)=>a+subTot(s),0),rem=ss.reduce((a,s)=>a+subRem(s),0);
  el.innerHTML=`<div class="head"><div><h1>التراكمات</h1><p>${ss.length?`باقي عليك ${dur(rem)} من أصل ${dur(tot)} · خلصت ${AN(tot?Math.round((tot-rem)/tot*100):0)}٪`:'ضيف موادك ودروسها'}</p></div>
   <label class="row" style="flex-direction:row;align-items:center"><input type="checkbox" id="onlyRem" style="width:20px;min-height:20px" ${onlyRem?'checked':''}> بس اللي ما خلص</label></div>
  ${ss.length?'':emptyBox()}
  <div class="grid g2" id="subList">${ss.map(s=>subCard(s)).join('')}</div>
  <div class="card" style="margin-top:16px"><h3 style="margin-bottom:10px">ضيف مادة</h3><form id="nsF" class="row"><input id="nsName" placeholder="اسم المادة" style="flex:2 1 180px"><label style="flex:1 1 150px">موعد الامتحان<input type="date" id="nsExam"></label><button>إضافة</button></form></div>`;
  if(!ss.length)bindEmpty(el);
  $('#onlyRem').onchange=e=>{onlyRem=e.target.checked;R.backlog()};
  $('#nsF').onsubmit=e=>{e.preventDefault();const n=$('#nsName').value.trim();if(!n)return;const id=uid();put('subjects',id,{id,name:n,color:COLORS[ss.length%COLORS.length],exam:$('#nsExam').value,order:ss.length,lessons:[]});openSub=id;R.backlog()};
  ss.forEach(s=>bindSub(s))};
function subCard(s){const pct=subPct(s),open=openSub===s.id,ls=s.lessons.filter(l=>!onlyRem||l.status!==2);
  return`<div class="card subj" id="s_${s.id}"><div class="row" style="justify-content:space-between"><h2 class="row"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</h2>
   <span class="mute small">${AN(s.lessons.filter(l=>l.status===2).length)}/${AN(s.lessons.length)} درس · باقي ${dur(subRem(s))}</span></div>
   <div class="bar"><i style="width:${pct}%;background:${s.color}"></i></div>
   <div class="row small"><label style="flex-direction:row;align-items:center;gap:6px">الامتحان<input type="date" data-exam value="${s.exam||''}" style="width:auto;min-height:36px"></label>
    <input type="color" data-color value="${s.color}" aria-label="لون المادة" style="width:44px;padding:2px"><button class="sm ghost" data-open>${open?'سكّر':'الدروس'}</button><button class="sm x" data-del aria-label="حذف المادة">حذف</button></div>
   ${open?`<div class="lessons">${ls.map(l=>`<div class="les" data-l="${l.id}"><button class="st st${l.status}" data-st>${STN[l.status]}</button><input data-t value="${esc(l.title)}" aria-label="اسم الدرس"><label class="mins" style="flex-direction:row;align-items:center;gap:4px"><input data-m type="number" min="5" step="5" value="${l.mins}" aria-label="دقائق">د</label><button class="x" data-rm aria-label="حذف الدرس">✕</button></div>`).join('')||'<p class="mute small">ما في دروس لسّا.</p>'}</div>
   <label>ضيف دروس (كل درس بسطر، وإذا بدك اكتب الدقائق بعد |، مثلاً: التكامل | 120)<textarea data-add placeholder="النهايات | 90&#10;الاشتقاق&#10;التكامل بالتجزئة | 120"></textarea></label>
   <div class="row"><button class="sm" data-addb>ضيف الدروس</button><button class="sm acc" data-ai hidden>ضيف وقدّر الأوقات بالذكاء الاصطناعي</button><span class="small mute" data-msg></span></div>`:''}</div>`}
function bindSub(s){const c=$('#s_'+s.id);if(!c)return;const save=o=>put('subjects',s.id,{...sub(s.id),...o});
  c.querySelector('[data-exam]').onchange=e=>save({exam:e.target.value});
  c.querySelector('[data-color]').onchange=e=>{save({color:e.target.value});R.backlog()};
  c.querySelector('[data-open]').onclick=()=>{openSub=openSub===s.id?null:s.id;R.backlog()};
  c.querySelector('[data-del]').onclick=async()=>{if(await confirmBox('حذف المادة',`أكيد بدك تحذف «${s.name}» مع كل دروسها؟`)){put('subjects',s.id,null);R.backlog()}};
  const upd=(lid,f)=>{const lessons=sub(s.id).lessons.map(l=>l.id===lid?f({...l}):l).filter(Boolean);save({lessons})};
  c.querySelectorAll('.les').forEach(r=>{const lid=r.dataset.l;
    r.querySelector('[data-st]').onclick=()=>{upd(lid,l=>{l.status=(l.status+1)%3;l.doneMins=l.status===2?l.mins:0;return l});checkBadges();R.backlog()};
    r.querySelector('[data-t]').onchange=e=>upd(lid,l=>({...l,title:e.target.value}));
    r.querySelector('[data-m]').onchange=e=>upd(lid,l=>({...l,mins:Math.max(5,+e.target.value||30)}));
    r.querySelector('[data-rm]').onclick=()=>{upd(lid,()=>null);R.backlog()}});
  const ta=c.querySelector('[data-add]');if(!ta)return;
  const parse=()=>ta.value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const[t,m]=x.split('|').map(y=>y.trim());return{id:uid(),title:t,mins:Math.max(5,parseInt(m)||60),status:0,doneMins:0,_m:!!parseInt(m)}});
  c.querySelector('[data-addb]').onclick=()=>{const ls=parse();if(!ls.length)return;save({lessons:[...sub(s.id).lessons,...ls.map(({_m,...l})=>l)]});toast(`انضاف ${AN(ls.length)} درس`);R.backlog()};
  c.querySelector('[data-ai]').onclick=async e=>{const ls=parse();if(!ls.length)return;const msg=c.querySelector('[data-msg]');e.target.disabled=true;msg.innerHTML=busy('Claude عم يقدّر الأوقات…');
    try{const r=await ask(ROLE+`قدّر الوقت اللازم بالدقائق لطالب بكالوريا ليدرس كل درس من دروس مادة «${s.name}» دراسة جيدة مع حل تمارين. أعد JSON فقط: {"lessons":[{"title":"...","mins":رقم}]} بنفس الترتيب ونفس العناوين. الدروس:\n`+ls.map(l=>'- '+l.title).join('\n'),{json:true});
      const arr=r?.lessons||[];ls.forEach((l,i)=>{if(!l._m&&arr[i]?.mins)l.mins=Math.max(10,Math.round(arr[i].mins/5)*5)});
      save({lessons:[...sub(s.id).lessons,...ls.map(({_m,...l})=>l)]});toast('انضافت الدروس مع الأوقات المقدّرة');R.backlog()}
    catch(err){msg.textContent=err.message;e.target.disabled=false}}}

/* ================= PLAN ================= */
let planNote='';
function buildPlan(){
  const p=P(),blk=Math.max(20,+p.blk||50),brk=Math.max(0,+p.brk||0),t0=today(),now=new Date(),nowM=now.getHours()*60+now.getMinutes();
  const gDead=p.deadline||null;const ss=subs().filter(s=>subRem(s)>0);
  const Q={},deadline={};let maxDead=gDead||ymd(addD(new Date(),28));
  for(const s of ss){Q[s.id]=[];for(const l of s.lessons){let r=remOf(l);if(r<=0)continue;const parts=Math.ceil(r/blk);let k=1;
      while(r>0){const m=Math.min(blk,r);Q[s.id].push({lid:l.id,title:l.title+(parts>1?` (جزء ${AN(k)} من ${AN(parts)})`:''),mins:m});r-=m;k++}}
    let dl=gDead;if(s.exam){const e=ymd(addD(pd(s.exam),-1));dl=!dl||e<dl?e:dl}deadline[s.id]=dl||maxDead;if(deadline[s.id]>maxDead)maxDead=deadline[s.id]}
  const qRem=id=>Q[id].reduce((a,c)=>a+c.mins,0);
  const plan={};let last=null,dd=0,finish=null;
  for(let day=new Date();dd<400;dd++,day=addD(day,1)){const ds=ymd(day),cap0=(p.hours[day.getDay()]||0)*60;if(!Object.values(Q).some(q=>q.length))break;
    let t=toM(p.start),cap=cap0;if(ds===t0&&nowM>t){cap=Math.max(0,cap0-(nowM-t));t=Math.ceil(nowM/5)*5}
    const blocks=[];
    while(cap>=15){const avail=ss.filter(s=>Q[s.id].length);if(!avail.length)break;
      let best=null,bs=-1;for(const s of avail){const left=Math.max(1,dDiff(ds,deadline[s.id])+1);let u=qRem(s.id)/left;if(dDiff(ds,deadline[s.id])<0)u*=3;if(s.id===last&&avail.length>1)u*=.55;if(u>bs){bs=u;best=s}}
      const q=Q[best.id];let c=q[0];if(c.mins>cap){if(cap<20)break;const rest={...c,mins:c.mins-cap};c={...c,mins:cap};q[0]=rest}else q.shift();
      blocks.push({id:uid(),date:ds,start:hm(t),end:hm(t+c.mins),sid:best.id,lid:c.lid,title:c.title,mins:c.mins,done:false});
      t+=c.mins+brk;cap-=c.mins;last=best.id}
    if(blocks.length){plan[ds]={id:ds,blocks};finish=ds}}
  for(const k of Object.keys(D.plan))if(k>=t0){const old=D.plan[k];const keep=old.blocks.filter(b=>b.done);if(plan[k])plan[k].blocks=[...keep,...plan[k].blocks];else if(keep.length)plan[k]={id:k,blocks:keep};else put('plan',k,null)}
  for(const k in plan)put('plan',k,plan[k]);
  const late=ss.filter(s=>{const ds=Object.values(plan).flatMap(x=>x.blocks).filter(b=>b.sid===s.id&&!b.done).map(b=>b.date).sort().at(-1);return ds&&ds>deadline[s.id]});
  const rem=ss.reduce((a,s)=>a+subRem(s),0);
  planNote=`<b>البرنامج جاهز.</b> مجموع الباقي ${dur(rem)}، ورح تخلّص التراكم ${finish?`بـ${fmtD(finish)}`:'—'}.`+(late.length?`<br>⚠️ ما في وقت كافي قبل امتحان: ${late.map(s=>esc(s.name)).join('، ')}. زيد ساعات الدراسة أو قدّم موعد البداية.`:'');
  setP({made:today()});toast('انعمل البرنامج');}
R.plan=()=>{const el=$('#v-plan'),p=P(),t0=today();
  const days=Object.keys(D.plan).filter(k=>k>=ymd(addD(new Date(),-7))).sort();
  const lateN=Object.values(D.plan).flatMap(d=>d.blocks).filter(b=>!b.done&&b.date<t0).length;
  const weeks={};days.forEach(k=>{const d=pd(k),ws=ymd(addD(d,-((d.getDay()+1)%7)));(weeks[ws]??=[]).push(k)}); // week starts Saturday
  el.innerHTML=`<div class="head"><div><h1>برنامج الدراسة</h1><p>البرنامج بيتوزّع بالساعات والأيام لحد ما يخلص التراكم، وبيراعي مواعيد الامتحانات.</p></div></div>
  <div class="grid g2"><form class="card grid" id="pF" style="gap:12px">
    <div class="row"><label style="flex:1 1 150px">آخر موعد لخلّص التراكم<input type="date" id="pDead" value="${p.deadline}"></label><label style="flex:1 1 120px">ببلّش دراسة الساعة<input type="time" id="pStart" value="${p.start}"></label></div>
    <div class="row"><label style="flex:1 1 120px">طول البلوك (دقيقة)<input type="number" id="pBlk" min="20" max="120" step="5" value="${p.blk}"></label><label style="flex:1 1 120px">استراحة بين البلوكات<input type="number" id="pBrk" min="0" max="45" step="5" value="${p.brk}"></label></div>
    <div><div class="small mute" style="margin-bottom:4px">كم ساعة فيك تدرس بكل يوم؟ (٠ = عطلة)</div><div class="hours">${DAYN.map((n,i)=>`<label>${n}<input type="number" min="0" max="14" step=".5" data-h="${i}" value="${p.hours[i]}"></label>`).join('')}</div></div>
    <div class="row"><button class="acc">${Object.keys(D.plan).length?'رتّب البرنامج من جديد':'اعمل لي برنامج'}</button><button type="button" class="ghost" id="pCoach" hidden>نصيحة المدرّب الذكي</button></div>
  </form>
  <div class="card grid" style="gap:10px;align-content:start">${planNote?`<div class="warn">${planNote}</div>`:''}
    ${lateN?`<div class="warn">في ${AN(lateN)} بلوك فات وقته وما خلص. اضغط «رتّب البرنامج من جديد» ليتوزّعوا عالأيام الجاية.</div>`:''}
    <div id="coach" class="out">${subs().length?'<p class="mute">كل ما تعدّل التراكمات أو يفوتك يوم، اضغط «رتّب البرنامج من جديد».</p>':emptyBox()}</div></div></div>
  ${Object.entries(weeks).map(([ws,ks])=>`<div class="week"><h2 style="margin-bottom:10px">أسبوع ${fmtD(ws)}</h2><div class="days">${ks.map(k=>{const b=D.plan[k].blocks,m=b.reduce((a,x)=>a+x.mins,0),dn=b.filter(x=>x.done).length;
     return`<div class="card day ${k===t0?'today':''}"><h3><span>${fmtD(k)}${k===t0?' · اليوم':''}</span><span class="mute small">${dur(m)}، خلص ${AN(dn)} من ${AN(b.length)}</span></h3><div class="blocks">${b.map(blkHTML).join('')}</div></div>`}).join('')}</div></div>`).join('')}`;
  if(!subs().length)bindEmpty(el);bindBlocks(el);
  $('#pF').onsubmit=e=>{e.preventDefault();setP({deadline:$('#pDead').value,start:$('#pStart').value||'16:00',blk:+$('#pBlk').value||50,brk:+$('#pBrk').value||0,hours:$$('[data-h]').map(i=>Math.max(0,+i.value||0))});
    if(!subs().some(s=>subRem(s)>0)){toast('ما في تراكمات باقية، ضيف دروس أول');return}buildPlan();checkBadges();R.plan()};
  $('#pCoach').onclick=async()=>{const box=$('#coach');box.innerHTML=busy('المدرّب عم يقرأ وضعك…');
    const info=subs().map(s=>`- ${s.name}: باقي ${Math.round(subRem(s)/60*10)/10} ساعة من ${Math.round(subTot(s)/60*10)/10}${s.exam?`، الامتحان ${s.exam}`:''}`).join('\n');
    const week=[...Array(7)].map((_,i)=>{const d=ymd(addD(new Date(),-i));return`${d}: ${Math.round(dayTotal(d))} دقيقة`}).join('، ');
    try{const t=await ask(ROLE+`اليوم ${today()}. هي حالة تراكمات قتيبة:\n${info}\nساعات الدراسة المتاحة بالأسبوع (أحد→سبت): ${p.hours.join(', ')}. آخر موعد: ${p.deadline||'غير محدد'}.\nدراسته آخر ٧ أيام: ${week}.\nأعطه ٥ نصائح عملية قصيرة ومحددة بالأرقام (أي مادة يبدأ فيها، هل الساعات كافية، كيف يوزع المراجعة، تقنية دراسة لكل مادة صعبة). اكتب بنقاط، بدون مقدمة.`);
      box.innerHTML=md(t)}catch(err){box.innerHTML=`<p class="warn">${esc(err.message)}</p>`}}};

/* ================= TIMER ================= */
const TK='qutaiba-study-timer';
let T={mode:'pomo',phase:'work',run:false,t0:0,acc:0,target:25*60,sid:'',bid:'',bdate:'',cycles:0,logged:0};
try{Object.assign(T,JSON.parse(localStorage.getItem(TK)||'{}'))}catch(e){}
const tSave=()=>{try{localStorage.setItem(TK,JSON.stringify(T))}catch(e){}};
const elapsed=()=>T.acc+(T.run?(Date.now()-T.t0)/1000:0);
function tTarget(){const p=P();return T.mode==='pomo'?(T.phase==='work'?p.pomo:(T.cycles%4===0?p.lbrk:p.pbrk))*60:T.mode==='count'?T.target:0}
function logNow(){ // log study minutes not yet logged
  if(T.mode==='pomo'&&T.phase!=='work')return;const m=elapsed()/60-T.logged;if(m>=.5){addMinutes(T.sid,m);T.logged+=m;tSave()}}
function tStart(){if(T.run)return;T.run=true;T.t0=Date.now();tSave();audio();qSync();render()}
function tPause(){if(!T.run)return;T.acc=elapsed();T.run=false;logNow();tSave();qSync();render()}
function tReset(){logNow();T.run=false;T.acc=0;T.logged=0;tSave();render()}
function startBlock(d,id){const b=D.plan[d]?.blocks.find(x=>x.id===id);if(!b)return;logNow();Object.assign(T,{mode:'pomo',phase:'work',sid:b.sid,bid:b.id,bdate:d,acc:0,logged:0,run:false});tSave();go('timer');tStart()}
let AC=null;function audio(){try{AC??=new (window.AudioContext||window.webkitAudioContext)();AC.state==='suspended'&&AC.resume()}catch(e){}}
function chime(n=3){audio();if(!AC)return;const t=AC.currentTime;for(let i=0;i<n;i++)[880,1320].forEach((f,k)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;o.type='sine';
  g.gain.setValueAtTime(.0001,t+i*.45+k*.12);g.gain.exponentialRampToValueAtTime(.25,t+i*.45+k*.12+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.45+k*.12+.6);o.connect(g);g.connect(AC.destination);o.start(t+i*.45+k*.12);o.stop(t+i*.45+k*.12+.7)})}
let noise=null,noiseKind='',noiseVol=.4;
function setNoise(kind){noiseKind=kind;if(noise){try{noise.src.stop()}catch(e){}noise=null}if(!kind)return;audio();if(!AC)return;
  const n=AC.sampleRate*4,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);let last=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;if(kind==='brown'){last=(last+.02*w)/1.02;a[i]=last*3.5}else a[i]=w*.5}
  const src=AC.createBufferSource();src.buffer=b;src.loop=true;const f=AC.createBiquadFilter();f.type=kind==='rain'?'bandpass':'lowpass';f.frequency.value=kind==='rain'?1800:kind==='white'?9000:600;f.Q.value=kind==='rain'?.6:.7;
  const g=AC.createGain();g.gain.value=noiseVol*(kind==='white'?.35:.8);src.connect(f);f.connect(g);g.connect(AC.destination);src.start();noise={src,g,kind};
  if(kind==='rain'){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=.13;lg.gain.value=400;l.connect(lg);lg.connect(f.frequency);l.start()}}
const fmtT=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':':'')+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')};
function phaseDone(){chime();T.acc=0;T.logged=0;T.t0=Date.now();
  if(T.mode==='pomo'){if(T.phase==='work'){T.cycles++;T.phase='brk';toast('خلصت الجلسة! خود استراحة')}else{T.phase='work';toast('يلا رجعنا للدراسة')}}
  else{T.run=false;toast('خلص الوقت!')}
  tSave();qSync();render()}
function tick(){const tg=tTarget();
  if(T.run&&tg&&elapsed()>=tg){logNow();phaseDone()}
  if(T.run&&(T.mode==='sw'||T.mode==='count'||T.phase==='work')&&elapsed()/60-T.logged>=1)logNow();
  const left=tg?tg-elapsed():elapsed(),str=fmtT(left);
  const te=$('#tTime');if(te){te.textContent=str;const c=$('#tArc');if(c){const k=tg?Math.min(1,elapsed()/tg):(elapsed()%60)/60;c.style.strokeDashoffset=String(565.5*(1-k))}}
  if(!$('#focus').hidden){$('#fTime').textContent=str;$('#fPhase').textContent=phaseName();$('#fToggle').textContent=T.run?'إيقاف مؤقت':'كمّل'}
  document.title=T.run?`${str} · ${phaseName()}`:'دراسة قتيبة';
  const now=new Date(),hmS=hm(now.getHours()*60+now.getMinutes());
  for(const a of (D.meta.alarms?.list||[]))if(a.on&&a.t===hmS&&a.last!==today()+hmS){a.last=today()+hmS;put('meta','alarms',{...D.meta.alarms});chime(6);modal('⏰ المنبّه',`<p>${esc(a.label||'صار الوقت!')}</p>`,[['تمام',1]])}}
setInterval(tick,250);
const phaseName=()=>T.mode==='pomo'?(T.phase==='work'?'وقت الدراسة':'استراحة'):T.mode==='sw'?'ساعة إيقاف':'مؤقّت';
R.timer=()=>{const el=$('#v-timer'),p=P(),b=T.bid?D.plan[T.bdate]?.blocks.find(x=>x.id===T.bid):null,al=D.meta.alarms?.list||[];
  const logToday=dayLog(today()).m;
  el.innerHTML=`<div class="head"><div><h1>المؤقّت</h1><p>كل دقيقة بتدرسها بتنحسب عالمادة المختارة.</p></div></div>
  <div class="grid g2"><div class="tbox">
    <div class="tabs" role="tablist">${[['pomo','بومودورو'],['sw','ساعة إيقاف'],['count','مؤقّت']].map(([k,n])=>`<button class="${T.mode===k?'on':''}" data-mode="${k}">${n}</button>`).join('')}</div>
    <div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" fill="none" stroke="#ffffff22" stroke-width="10"/><circle id="tArc" cx="100" cy="100" r="90" fill="none" stroke="${T.phase==='brk'&&T.mode==='pomo'?'#7dd3c0':'#ff5a3c'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="565.5" stroke-dashoffset="565.5"/></svg>
      <div class="t"><div><b id="tTime">00:00</b><span>${phaseName()}${T.mode==='pomo'?` · جلسة ${AN(T.cycles+(T.phase==='work'?1:0))}`:''}</span></div></div></div>
    ${b?`<div style="text-align:center"><b>${esc(sub(b.sid)?.name||'')}</b><div style="opacity:.8">${esc(b.title)}</div></div>`:''}
    <select id="tSub" aria-label="المادة"><option value="">بدون مادة</option>${subOpts(T.sid)}</select>
    ${T.mode==='count'?`<div class="row"><label style="color:#fff">دقائق<input type="number" id="tMin" min="1" value="${Math.round(T.target/60)}" style="width:110px;background:#ffffff14;color:#fff"></label></div>`:''}
    <div class="row" style="justify-content:center"><button class="acc" id="tGo">${T.run?'إيقاف مؤقت':elapsed()>0?'كمّل':'ابدأ'}</button><button class="ghost" id="tRst" style="color:#fff;border-color:#ffffff55">تصفير</button><button class="ghost" id="tFocus" style="color:#fff;border-color:#ffffff55">وضع التركيز</button></div>
    ${b?`<button class="sm" id="tDoneB" style="background:#fff;color:var(--side)">${b.done?'✓ هالبلوك خالص':'خلّصت هالبلوك'}</button>`:''}
  </div>
  <div class="grid" style="align-content:start">
    <div class="card grid" style="gap:10px"><h3>أصوات للتركيز</h3><div class="row">${[['','بدون'],['rain','مطر'],['white','ضجيج أبيض'],['brown','ضجيج بنّي']].map(([k,n])=>`<button class="sm ${noiseKind===k?'':'ghost'}" data-noise="${k}">${n}</button>`).join('')}</div>
      <label>الصوت<input type="range" id="nVol" min="0" max="1" step=".05" value="${noiseVol}"></label></div>
    <div class="card grid" style="gap:10px"><h3>إعدادات البومودورو</h3><div class="row"><label style="flex:1">دراسة<input type="number" id="pW" min="5" max="120" value="${p.pomo}"></label><label style="flex:1">استراحة<input type="number" id="pB" min="1" max="30" value="${p.pbrk}"></label><label style="flex:1">استراحة طويلة<input type="number" id="pL" min="5" max="60" value="${p.lbrk}"></label></div></div>
    <div class="card grid" style="gap:10px"><h3>المنبّه</h3>${al.map((a,i)=>`<div class="row" style="justify-content:space-between"><span><b style="direction:ltr;display:inline-block">${a.t}</b> · ${esc(a.label||'')}</span><span class="row"><button class="sm ${a.on?'':'ghost'}" data-al="${i}">${a.on?'شغّال':'مطفي'}</button><button class="x" data-alx="${i}" aria-label="حذف">✕</button></span></div>`).join('')||'<p class="mute small" style="margin:0">ما في منبّهات.</p>'}
      <form id="alF" class="row"><input type="time" id="alT" style="width:130px"><input id="alL" placeholder="شو بدك تتذكّر؟" style="flex:1 1 140px"><button class="sm">إضافة</button></form><p class="small mute" style="margin:0">المنبّه بيرنّ طالما التطبيق مفتوح.</p></div>
    <div class="card"><h3 style="margin-bottom:8px">درست اليوم</h3>${Object.keys(logToday).length?`<div class="bars">${Object.entries(logToday).map(([sid,m])=>`<div class="brow"><span>${esc(sub(sid)?.name||'عام')}</span><div class="bar"><i style="width:${Math.min(100,m/Math.max(...Object.values(logToday))*100)}%;background:${sub(sid)?.color||'#999'}"></i></div><span>${dur(m)}</span></div>`).join('')}</div>`:'<p class="mute small">لسّا ما في دراسة اليوم.</p>'}</div>
  </div></div>`;
  el.querySelectorAll('[data-mode]').forEach(x=>x.onclick=()=>{logNow();Object.assign(T,{mode:x.dataset.mode,phase:'work',run:false,acc:0,logged:0});tSave();R.timer()});
  $('#tSub').onchange=e=>{logNow();T.sid=e.target.value;T.bid='';tSave();R.timer()};
  $('#tMin')&&($('#tMin').onchange=e=>{T.target=Math.max(1,+e.target.value||25)*60;tSave()});
  $('#tGo').onclick=()=>T.run?tPause():tStart();$('#tRst').onclick=tReset;
  $('#tFocus').onclick=()=>{$('#focus').hidden=false;$('#fTask').textContent=b?`${sub(b.sid)?.name||''} · ${b.title}`:(sub(T.sid)?.name||'وقت التركيز');document.documentElement.requestFullscreen?.().catch(()=>{});if(!T.run)tStart()};
  $('#tDoneB')&&($('#tDoneB').onclick=()=>{logNow();toggleBlock(T.bdate,T.bid)});
  el.querySelectorAll('[data-noise]').forEach(x=>x.onclick=()=>{setNoise(x.dataset.noise);R.timer()});
  $('#nVol').oninput=e=>{noiseVol=+e.target.value;if(noise)noise.g.gain.value=noiseVol*(noise.kind==='white'?.35:.8)};
  ['pW','pB','pL'].forEach((id,i)=>$('#'+id).onchange=e=>setP({[['pomo','pbrk','lbrk'][i]]:Math.max(1,+e.target.value||5)}));
  const alS=list=>put('meta','alarms',{id:'alarms',list});
  el.querySelectorAll('[data-al]').forEach(x=>x.onclick=()=>{const l=al.map(a=>({...a}));l[+x.dataset.al].on=!l[+x.dataset.al].on;alS(l);R.timer()});
  el.querySelectorAll('[data-alx]').forEach(x=>x.onclick=()=>{alS(al.filter((_,i)=>i!==+x.dataset.alx));R.timer()});
  $('#alF').onsubmit=e=>{e.preventDefault();const t=$('#alT').value;if(!t)return;audio();alS([...al,{t,label:$('#alL').value.trim(),on:true}]);R.timer()};
  tick()};
$('#fToggle').onclick=()=>T.run?tPause():tStart();
$('#fExit').onclick=()=>{$('#focus').hidden=true;if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})};
addEventListener('beforeunload',logNow);

/* ================= QURAN PLAYER ================= */
// الملفات الصوتية بتنحفظ على نفس الجهاز (IndexedDB) وبتشتغل من جوّا التطبيق
const IDB=(()=>{let p;const open=()=>p??=new Promise((r,j)=>{const q=indexedDB.open('qutaiba-quran',1);q.onupgradeneeded=()=>q.result.createObjectStore('f',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
  const tx=async(m,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error)})};
  return{all:()=>tx('readonly',s=>s.getAll()),put:v=>tx('readwrite',s=>s.put(v)),del:id=>tx('readwrite',s=>s.delete(id))}})();
const QK='qutaiba-quran-prefs',QA=new Audio();QA.preload='auto';
let QL=[],QI=-1,QURL='';const QP={vol:.6,loop:'all',withTimer:false,last:''};
try{Object.assign(QP,JSON.parse(localStorage.getItem(QK)||'{}'))}catch(e){}
const qSave=()=>{try{localStorage.setItem(QK,JSON.stringify({...QP,last:QL[QI]?.id||QP.last}))}catch(e){}};
QA.volume=QP.vol;
const RECITERS=['محمد اللحيدان','جمال سالم جمال','منصور السالمي','ياسر الدوسري','إسلام صبحي','عبد الرحمن مسعد','هزاع البلوشي','مشاري العفاسي'];
async function qLoad(){try{QL=(await IDB.all()).sort((a,b)=>a.reciter.localeCompare(b.reciter,'ar')||a.order-b.order);const i=QL.findIndex(x=>x.id===QP.last);if(QI<0&&i>=0)qPick(i,false)}catch(e){QL=[]}qBar();if(view==='quran')R.quran()}
function qPick(i,play=true){if(!QL.length)return;QI=(i+QL.length)%QL.length;if(QURL)URL.revokeObjectURL(QURL);QURL=URL.createObjectURL(QL[QI].blob);QA.src=QURL;qSave();if(play)qPlay();qBar();if(view==='quran')R.quran()}
function qPlay(){if(QI<0&&QL.length)return qPick(0);QA.play().catch(()=>toast('اضغط تشغيل مرة تانية'))}
function qToggle(){if(QI<0)return qPick(0);QA.paused?qPlay():QA.pause()}
function qSync(){if(!QP.withTimer||!QL.length)return;const study=T.run&&(T.mode!=='pomo'||T.phase==='work');if(study&&QA.paused)qPlay();else if(!study&&!QA.paused)QA.pause()}
QA.onended=()=>{if(QP.loop==='one'){QA.currentTime=0;qPlay()}else if(QP.loop==='all'||QI<QL.length-1)qPick(QI+1)};
QA.onplay=QA.onpause=()=>{qBar();if(view==='quran')qBtns()};
const tmS=s=>{s=Math.floor(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
QA.ontimeupdate=()=>{const r=$('#qSeek');if(r&&QA.duration){r.max=QA.duration;r.value=QA.currentTime;$('#qPos').textContent=tmS(QA.currentTime)+' / '+tmS(QA.duration)}};
function qBar(){const b=$('#qbar'),t=QL[QI];b.hidden=!t;if(!t)return;$('#qbT').textContent=`${t.reciter} — ${t.name}`;$('#qbP').textContent=QA.paused?'▶':'❚❚';$('#qbP').setAttribute('aria-label',QA.paused?'تشغيل':'إيقاف')}
function qBtns(){const b=$('#qPlay');if(b)b.textContent=QA.paused?'▶ تشغيل':'❚❚ إيقاف'}
R.quran=()=>{const el=$('#v-quran'),groups={};QL.forEach((t,i)=>(groups[t.reciter]??=[]).push([t,i]));const cur=QL[QI];
  el.innerHTML=`<div class="head"><div><h1>القرآن الكريم</h1><p>تلاوات هادئة تسمعها وأنت عم تدرس. ضيف ملفات التلاوات (MP3) مرة وحدة، وبتضل محفوظة على هاللابتوب.</p></div></div>
  <div class="grid g2"><div class="tbox" style="align-content:start">
    <div style="text-align:center"><div style="opacity:.75;font-size:14px">${cur?esc(cur.reciter):'ما في تلاوة مختارة'}</div><h2 style="color:#fff;margin-top:4px">${cur?esc(cur.name):'ضيف تلاوة لتبلّش'}</h2></div>
    <input type="range" id="qSeek" min="0" max="1" step="1" value="0" aria-label="موضع التلاوة" style="width:100%;max-width:360px"><div id="qPos" style="direction:ltr;opacity:.8;font-size:14px">0:00 / 0:00</div>
    <div class="row" style="justify-content:center"><button class="ghost" id="qNext" style="color:#fff;border-color:#ffffff55" aria-label="التالي">التالي</button><button class="acc" id="qPlay" ${QL.length?'':'disabled'}>▶ تشغيل</button><button class="ghost" id="qPrev" style="color:#fff;border-color:#ffffff55" aria-label="السابق">السابق</button></div>
    <label style="color:#fff;width:100%;max-width:360px">الصوت<input type="range" id="qVol" min="0" max="1" step=".05" value="${QP.vol}"></label>
    <div class="tabs">${[['all','كرّر القائمة'],['one','كرّر هالسورة'],['none','بدون تكرار']].map(([k,n])=>`<button class="${QP.loop===k?'on':''}" data-loop="${k}">${n}</button>`).join('')}</div>
    <label style="display:flex;flex-direction:row;align-items:center;gap:8px;color:#fff"><input type="checkbox" id="qWT" ${QP.withTimer?'checked':''} style="width:20px;min-height:20px"> تشتغل مع جلسة الدراسة وتوقف بالاستراحة</label>
  </div>
  <div class="grid" style="align-content:start">
    <form class="card grid" id="qF" style="gap:10px"><h3>ضيف تلاوات</h3>
      <label>اسم القارئ<input id="qRec" list="qRecL" value="${esc(QP.rec||RECITERS[0])}"><datalist id="qRecL">${RECITERS.map(r=>`<option value="${r}">`).join('')}</datalist></label>
      <label class="drop">اختار ملفات MP3 (فيك تختار أكتر من ملف مع بعض)<input type="file" id="qFiles" accept="audio/*,.mp3,.m4a,.ogg,.wav" multiple style="border:0;min-height:0"></label>
      <p class="small mute" style="margin:0">ما عندك ملفات؟ نزّلها مجاناً من موقع <a href="https://mp3quran.net/ar" target="_blank" rel="noopener">mp3quran.net</a>: ابحث عن اسم القارئ، واضغط تحميل جنب السورة.</p></form>
    <div class="card"><h3 style="margin-bottom:8px">تلاواتي (${AN(QL.length)})</h3>${QL.length?Object.entries(groups).map(([r,ts])=>`<div style="margin-bottom:10px"><b>${esc(r)}</b><div class="grid" style="gap:4px;margin-top:6px">${ts.map(([t,i])=>`<div class="row" style="justify-content:space-between;padding:6px 10px;border-radius:10px;background:${i===QI?'color-mix(in srgb,var(--teal) 18%,var(--card))':'var(--soft)'}"><button class="x" data-qp="${i}" style="color:var(--ink);font-weight:${i===QI?700:500};flex:1;text-align:start">${i===QI&&!QA.paused?'🔊 ':''}${esc(t.name)}</button><button class="x" data-qx="${t.id}" aria-label="حذف">✕</button></div>`).join('')}</div></div>`).join(''):'<p class="mute small">لسّا ما ضفت تلاوات.</p>'}</div>
  </div></div>`;
  qBtns();QA.ontimeupdate();
  $('#qPlay').onclick=qToggle;$('#qNext').onclick=()=>qPick(QI+1);$('#qPrev').onclick=()=>qPick(QI-1);
  $('#qSeek').oninput=e=>{QA.currentTime=+e.target.value};
  $('#qVol').oninput=e=>{QP.vol=QA.volume=+e.target.value;qSave()};
  el.querySelectorAll('[data-loop]').forEach(b=>b.onclick=()=>{QP.loop=b.dataset.loop;qSave();R.quran()});
  $('#qWT').onchange=e=>{QP.withTimer=e.target.checked;qSave();qSync()};
  $('#qRec').onchange=e=>{QP.rec=e.target.value.trim();qSave()};
  el.querySelectorAll('[data-qp]').forEach(b=>b.onclick=()=>+b.dataset.qp===QI?qToggle():qPick(+b.dataset.qp));
  el.querySelectorAll('[data-qx]').forEach(b=>b.onclick=async()=>{const id=b.dataset.qx,t=QL.find(x=>x.id===id);if(!await confirmBox('حذف التلاوة',`بدك تحذف «${t.name}»؟`))return;
    if(QL[QI]?.id===id){QA.pause();QA.removeAttribute('src');QI=-1}await IDB.del(id);const keep=QL[QI]?.id;await qLoad();QI=QL.findIndex(x=>x.id===keep);qBar();R.quran()});
  $('#qFiles').onchange=async e=>{const fs=[...e.target.files],rec=($('#qRec').value||'').trim()||'قارئ';QP.rec=rec;qSave();let n=0;
    for(const f of fs){if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|ogg|wav|aac)$/i.test(f.name))continue;
      try{await IDB.put({id:uid(),name:f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim(),reciter:rec,blob:f,order:Date.now()+n,added:Date.now()});n++}catch(err){toast('ما قدرت احفظ '+f.name)}}
    e.target.value='';toast(n?`انضافت ${AN(n)} تلاوة`:'ما في ملفات صوت');const keep=QL[QI]?.id;await qLoad();QI=keep?QL.findIndex(x=>x.id===keep):QI;R.quran()}};
$('#qbP').onclick=qToggle;$('#qbN').onclick=()=>qPick(QI+1);$('#qbO').onclick=()=>go('quran');

/* ================= AI ASSISTANT ================= */
const aiImgs=[];let aiChat=[],aiLast={kind:'',text:''};
const ACTIONS=[['explain','اشرحلي','اشرح المحتوى التالي شرحاً مبسطاً وواضحاً خطوة بخطوة، مع أمثلة، واختم بأهم ٣ نقاط لازم يحفظها.'],
  ['sum','لخّصلي','لخّص المحتوى التالي تلخيصاً مركّزاً بنقاط وعناوين، مع كل التعاريف والقوانين المهمة.'],
  ['solve','حلّ خطوة بخطوة','حلّ المسألة أو التمرين التالي خطوة بخطوة مع شرح سبب كل خطوة والقانون المستخدم، واكتب الجواب النهائي بوضوح.'],
  ['quiz','اختبرني',''],['cards','حوّل لبطاقات','']];
R.ai=()=>{const el=$('#v-ai');
  el.innerHTML=`<div class="head"><div><h1>المساعد الذكي</h1><p>الصق درس أو مسألة، أو ضيف صور من دفترك، واختار شو بدك.</p></div></div>
  ${AI?'':'<p class="warn">الذكاء الاصطناعي بيشتغل لما تفتح التطبيق من Claude.</p>'}
  <div class="grid g2"><div class="card grid" style="gap:10px;align-content:start">
    <select id="aSub" aria-label="المادة"><option value="">المادة (اختياري)</option>${subOpts(aiLast.sid)}</select>
    <textarea id="aTxt" placeholder="الصق نص الدرس أو المسألة هون…" style="min-height:200px"></textarea>
    <label class="drop">ضيف صور (صفحات كتاب أو دفتر)${AIimg?'':' — الصور مو متاحة بهالنسخة'}<input type="file" id="aImg" accept="image/*" multiple ${AIimg?'':'disabled'} style="border:0;min-height:0"></label><div class="thumbs" id="aImgT"></div>
    <div class="row">${ACTIONS.map(([k,n])=>`<button class="sm ${k==='quiz'||k==='cards'?'acc':''}" data-act="${k}" hidden>${n}</button>`).join('')}</div>
  </div>
  <div class="card grid" style="gap:10px;align-content:start"><div id="aOut" class="out"><p class="mute">الجواب بيطلع هون.</p></div>
    <div id="chatBox" class="chat"></div>
    <form id="aAskF" class="row"><input id="aQ" placeholder="اسأل سؤال تاني عن نفس الموضوع…" style="flex:1 1 200px"><button class="sm" hidden>اسأل</button></form></div></div>`;
  imgPicker('aImg',aiImgs);drawChat();
  el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>runAct(b.dataset.act));
  $('#aAskF').onsubmit=async e=>{e.preventDefault();const q=$('#aQ').value.trim();if(!q)return;$('#aQ').value='';
    aiChat.push({role:'user',content:q});drawChat(true);
    const ctx=aiLast.text?`السياق السابق (المادة: ${sub(aiLast.sid)?.name||'غير محددة'}):\n${aiLast.text.slice(0,6000)}\n\n`:'';
    const msgs=aiChat.map((m,i)=>i===0?{role:'user',content:ROLE+'جاوب باختصار ووضوح، واكتب المعادلات بصيغة LaTeX بين $.\n'+ctx+m.content}:m);
    try{const t=await ask(msgs,{onText:({text})=>{const last=$('#chatBox .msg.ai:last-child');if(last&&last.dataset.live)last.innerHTML=md(text)}});aiChat.push({role:'assistant',content:t});drawChat()}
    catch(err){aiChat.pop();drawChat();toast(err.message)}}};
function drawChat(pending){const c=$('#chatBox');if(!c)return;c.innerHTML=aiChat.map(m=>`<div class="msg ${m.role==='user'?'me':'ai'}">${m.role==='user'?esc(m.content):md(m.content)}</div>`).join('')+(pending?`<div class="msg ai" data-live="1">${busy('عم يفكّر…')}</div>`:'');c.scrollTop=c.scrollHeight}
async function runAct(k){const txt=$('#aTxt').value.trim(),sid=$('#aSub').value,out=$('#aOut');
  if(!txt&&!aiImgs.length){toast('الصق نص أو ضيف صورة أول');return}
  const subj=sub(sid)?.name||'',src=(subj?`المادة: ${subj}\n`:'')+(txt?`المحتوى:\n${txt}`:'المحتوى بالصور المرفقة.');
  aiLast={kind:k,text:txt||'(صور)',sid};aiChat=[];drawChat();out.innerHTML=busy('Claude عم يشتغل…');
  try{
    if(k==='quiz'){const r=await ask(ROLE+`اعمل اختبار من ٦ أسئلة اختيار من متعدد عن المحتوى التالي، بمستوى أسئلة البكالوريا، مع شرح قصير للجواب الصحيح. المعادلات بصيغة LaTeX بين $. أعد JSON فقط: {"questions":[{"q":"","options":["","","",""],"correct":0,"why":""}]}\n`+src,{json:true,images:aiImgs});
      drawQuiz(r?.questions||[]);return}
    if(k==='cards'){const r=await ask(ROLE+`حوّل المحتوى التالي إلى بطاقات مراجعة (سؤال وجواب قصير)، من ٨ إلى ١٥ بطاقة، تغطي التعاريف والقوانين والأفكار المهمة. أعد JSON فقط: {"cards":[{"q":"","a":""}]}\n`+src,{json:true,images:aiImgs});
      const cs=r?.cards||[];cs.forEach(c=>{const id=uid();put('cards',id,{id,sid,q:c.q,a:c.a,due:today(),ivl:0,ease:2.5,n:0})});out.innerHTML=`<p><b>انعملت ${AN(cs.length)} بطاقة</b> وصارت بقسم البطاقات.</p><ul>${cs.map(c=>`<li>${esc(c.q)}</li>`).join('')}</ul><a href="#cards"><button class="sm">راجعها هلق</button></a>`;checkBadges();nav();return}
    const a=ACTIONS.find(x=>x[0]===k);
    const t=await ask(ROLE+a[2]+' استخدم عناوين ونقاط، واكتب المعادلات بصيغة LaTeX بين $.\n'+src,{images:aiImgs,onText:({text})=>{out.innerHTML=md(text)}});
    aiLast.text=(txt?txt+'\n\n':'')+'جواب سابق:\n'+t;out.innerHTML=md(t)}
  catch(err){out.innerHTML=`<p class="warn">${esc(err.message)}</p>`}}
function drawQuiz(qs){const out=$('#aOut');let score=0,done=0;
  out.innerHTML=`<h4>اختبار: ${AN(qs.length)} أسئلة</h4>`+qs.map((q,i)=>`<div class="q" data-q="${i}"><b>${AN(i+1)}. </b>${md(q.q).replace(/^<p>|<\/p>$/g,'')}<div class="opts">${q.options.map((o,j)=>`<button data-o="${j}">${md(o).replace(/^<p>|<\/p>$/g,'')}</button>`).join('')}</div><div class="why small" hidden></div></div>`).join('')+`<p id="qScore" class="mute"></p>`;
  out.querySelectorAll('.q').forEach(box=>{const q=qs[+box.dataset.q];box.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(box.dataset.done)return;box.dataset.done=1;done++;
    const j=+b.dataset.o;if(j===q.correct)score++;b.classList.add(j===q.correct?'right':'wrong');box.querySelector(`[data-o="${q.correct}"]`).classList.add('right');
    const w=box.querySelector('.why');w.hidden=false;w.innerHTML=md(q.why||'');if(done===qs.length)$('#qScore').innerHTML=`<b>نتيجتك: ${AN(score)} من ${AN(qs.length)}</b> ${score===qs.length?'— ممتاز!':score>=qs.length/2?'— منيح، راجع الغلطات':'— بدها مراجعة كمان'}`})})}

/* ================= CONCEPT MAPS ================= */
const mapImgs=[];let curMap=null,mapZoom=1;
R.maps=()=>{const el=$('#v-maps'),ms=Object.values(D.maps).sort((a,b)=>b.created-a.created);if(!curMap&&ms[0])curMap=ms[0].id;const m=D.maps[curMap];
  el.innerHTML=`<div class="head"><div><h1>خرائط المفاهيم</h1><p>خرائطك المحفوظة، وفيك تصدّرها PDF أو صورة للطباعة.</p></div></div>
  <div class="grid g2"><div class="card grid" hidden style="gap:10px;align-content:start">
    <div class="row"><select id="mSub" style="flex:1 1 140px" aria-label="المادة"><option value="">المادة</option>${subOpts('')}</select><input id="mTitle" placeholder="عنوان الدرس" style="flex:2 1 180px"></div>
    <textarea id="mTxt" placeholder="الصق نص الدرس كامل…" style="min-height:160px"></textarea>
    <label class="drop">أو ضيف صور صفحات الدرس${AIimg?'':' — الصور مو متاحة بهالنسخة'}<input type="file" id="mImg" accept="image/*" multiple ${AIimg?'':'disabled'} style="border:0;min-height:0"></label><div class="thumbs" id="mImgT"></div>
    <div class="row"><button class="acc" id="mGo" hidden>اعمل خارطة مفاهيم</button><span id="mMsg" class="small mute"></span></div>
  </div>
  <div class="card grid" style="gap:8px;align-content:start"><h3>خرائطي</h3><div class="mlist">${ms.map(x=>`<button class="mitem ${x.id===curMap?'on':''}" data-m="${x.id}"><span>${esc(x.title)}</span><span class="small mute">${esc(sub(x.sid)?.name||'')}</span></button>`).join('')||'<p class="mute small">لسّا ما عملت خرائط.</p>'}</div></div></div>
  ${m?`<div style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2>${esc(m.title)}</h2><div class="row">
     <label style="flex-direction:row;align-items:center;gap:6px">تكبير<input type="range" id="mZoom" min=".4" max="1.4" step=".05" value="${mapZoom}" style="width:120px"></label>
     <button class="sm" id="mPdf">تصدير PDF</button><button class="sm ghost" id="mPng">صورة PNG</button><button class="sm x" id="mDel">حذف</button></div></div>
   <div class="mapwrap"><div class="cmap" id="cmap" style="zoom:${mapZoom}">${tree(m.tree,0)}</div></div><p class="small mute">${AN(countNodes(m.tree))} فكرة بالخارطة.</p></div>`:''}`;
  imgPicker('mImg',mapImgs);
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{curMap=b.dataset.m;R.maps()});
  $('#mGo').onclick=makeMap;
  if(m){$('#mZoom').oninput=e=>{mapZoom=+e.target.value;$('#cmap').style.zoom=mapZoom};
    $('#mDel').onclick=async()=>{if(await confirmBox('حذف الخارطة',`بدك تحذف «${m.title}»؟`)){put('maps',m.id,null);curMap=null;R.maps()}};
    $('#mPdf').onclick=()=>exportMap(m,'pdf');$('#mPng').onclick=()=>exportMap(m,'png')}};
function tree(n,lv){if(!n)return'';const kids=n.children||[];
  return`<div class="tn l${Math.min(lv,5)}"><div class="nd"><b>${esc(n.label||n.title||'')}</b>${n.note?`<small>${esc(n.note)}</small>`:''}</div>${kids.length?`<ul class="kids">${kids.map(k=>`<li>${tree(k,lv+1)}</li>`).join('')}</ul>`:''}</div>`}
const countNodes=n=>n?1+(n.children||[]).reduce((a,k)=>a+countNodes(k),0):0;
async function makeMap(){const txt=$('#mTxt').value.trim(),sid=$('#mSub').value,title=$('#mTitle').value.trim(),msg=$('#mMsg');
  if(!txt&&!mapImgs.length){toast('الصق الدرس أو ضيف صور');return}
  $('#mGo').disabled=true;msg.innerHTML=busy('عم يقرأ الدرس ويبني الخارطة… (ممكن ياخد دقيقة)');
  try{const r=await ask(ROLE+`حوّل الدرس التالي${sub(sid)?` من مادة ${sub(sid).name}`:''} إلى خارطة مفاهيم تفصيلية كاملة.
شروط مهمة جداً:
- لا تحذف أي شيء: كل فكرة، تعريف، قانون، شرط، خاصية، مثال، رقم، تاريخ، تصنيف، استثناء، ومقارنة لازم تكون موجودة.
- رتّب الأفكار بشكل هرمي منطقي (من العام للخاص)، حتى ٥ مستويات.
- label: عنوان قصير للفكرة (حتى ٨ كلمات). note: التفصيل أو التعريف أو المثال أو القانون (حتى ٣٥ كلمة، اختياري).
- اكتب بالعربية الفصحى البسيطة. القوانين اكتبها نصاً عادياً واضحاً (مثل: F = m × a).
أعد JSON فقط بالشكل: {"title":"عنوان الدرس","children":[{"label":"","note":"","children":[...]}]}
${title?`عنوان الدرس: ${title}\n`:''}${txt?`الدرس:\n${txt}`:'الدرس بالصور المرفقة.'}`,{json:true,images:mapImgs,tier:'complex'});
    if(!r?.children?.length)throw new Error('ما طلعت خارطة، جرّب مرة تانية');
    const id=uid();put('maps',id,{id,sid,title:title||r.title||'خارطة مفاهيم',tree:{label:title||r.title||'الدرس',children:r.children},created:Date.now()});curMap=id;mapImgs.length=0;checkBadges();R.maps();toast('الخارطة جاهزة')}
  catch(err){msg.textContent=err.message;$('#mGo').disabled=false}}
async function exportMap(m,kind){toast('عم يجهّز الملف…');
  const holder=document.createElement('div');holder.style.cssText='position:fixed;left:-99999px;top:0;background:#fff';
  holder.innerHTML=`<div class="cmap print" dir="rtl"><h2 style="font:700 26px 'Readex Pro',sans-serif;color:#0d3b35;margin:0 0 18px">${esc(m.title)}</h2>${tree(m.tree,0)}</div>`;document.body.appendChild(holder);
  try{const c=await snap(holder.firstChild,2);const name=(m.title||'خارطة').replace(/[\\/:*?"<>|]/g,'')+(kind==='pdf'?'.pdf':'.png');
    if(kind==='png'){const b=await new Promise(r=>c.toBlob(r,'image/png'));await saveFile(name,b)}else await pdfFromCanvases([c],c.width>=c.height?'l':'p',name)}
  catch(e){toast(e.message||'صار خطأ بالتصدير')}finally{holder.remove()}}

/* ================= LAW SHEET ================= */
const shImgs=[];let curSheet=null;
R.sheet=()=>{const el=$('#v-sheet'),list=Object.values(D.sheets).sort((a,b)=>b.created-a.created);if(!curSheet&&list[0])curSheet=list[0].id;const s=D.sheets[curSheet];
  el.innerHTML=`<div class="head"><div><h1>ورقة القوانين</h1><p>أوراق القوانين المحفوظة، جاهزة للطباعة.</p></div></div>
  <div class="grid g2"><div class="card grid" hidden style="gap:10px;align-content:start">
    <div class="row"><select id="shSub" style="flex:1 1 140px" aria-label="المادة"><option value="">المادة</option>${subOpts('')}</select><input id="shTitle" placeholder="عنوان الورقة (مثلاً: قوانين الاهتزازات)" style="flex:2 1 200px"></div>
    <textarea id="shTxt" placeholder="الصق الدرس أو القوانين…" style="min-height:150px"></textarea>
    <label class="drop">ضيف صور من الدفتر أو الكتاب${AIimg?'':' — الصور مو متاحة بهالنسخة'}<input type="file" id="shImg" accept="image/*" multiple ${AIimg?'':'disabled'} style="border:0;min-height:0"></label><div class="thumbs" id="shImgT"></div>
    <div class="row"><button class="acc" id="shGo" hidden>طلّعلي ورقة القوانين</button><span id="shMsg" class="small mute"></span></div></div>
  <div class="card grid" style="gap:8px;align-content:start"><h3>أوراقي</h3><div class="mlist">${list.map(x=>`<button class="mitem ${x.id===curSheet?'on':''}" data-s="${x.id}"><span>${esc(x.title)}</span><span class="small mute">${AN(x.data.sections.reduce((a,c)=>a+c.items.length,0))} قانون</span></button>`).join('')||'<p class="mute small">لسّا ما في أوراق.</p>'}</div></div></div>
  ${s?`<div style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2>${esc(s.title)}</h2><div class="row"><button class="sm" id="shPdf">تصدير PDF للطباعة</button><button class="sm ghost" id="shPng">صور PNG</button><button class="sm x" id="shDel">حذف</button></div></div>
   <p class="small mute">اضغط ✕ جنب أي قانون لتشيله قبل الطباعة.</p><div class="pages" id="pages"></div></div>`:''}`;
  imgPicker('shImg',shImgs);
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{curSheet=b.dataset.s;R.sheet()});
  $('#shGo').onclick=makeSheet;
  if(s){layoutSheet(s);$('#shDel').onclick=async()=>{if(await confirmBox('حذف الورقة',`بدك تحذف «${s.title}»؟`)){put('sheets',s.id,null);curSheet=null;R.sheet()}};
    $('#shPdf').onclick=()=>exportSheet(s,'pdf');$('#shPng').onclick=()=>exportSheet(s,'png')}};
function lawHTML(it,si,ii,edit){return`<div class="law">${edit?`<button class="rm" data-rm="${si}.${ii}" aria-label="شيل القانون">✕</button>`:''}<b>${esc(it.name)}</b>${it.tex?`<div class="f">${katexR(it.tex,false)}</div>`:''}${it.note?`<small>${esc(it.note)}</small>`:''}</div>`}
function layoutSheet(s,target=$('#pages'),edit=true){ // fill A4 pages, two halves each
  target.innerHTML='';let page,col,ci=0,pn=0;
  const newPage=()=>{pn++;page=document.createElement('div');page.className='page';page.innerHTML=`<div class="ph"><b>${esc(s.title)}</b><span>${esc(sub(s.sid)?.name||'')} · ورقة القوانين</span></div><div class="cols"><div class="col"></div><div class="col"></div></div><div class="pf">${AN(pn)}</div>`;target.appendChild(page);ci=0;col=page.querySelectorAll('.col')[0]};
  const nextCol=()=>{if(ci===0){ci=1;col=page.querySelectorAll('.col')[1]}else newPage()};
  const add=html=>{const w=document.createElement('div');w.innerHTML=html;const n=w.firstChild;col.appendChild(n);
    if(col.scrollHeight>col.clientHeight+1&&col.children.length>1){n.remove();nextCol();col.appendChild(n)}};
  newPage();
  s.data.sections.forEach((sec,si)=>{add(`<div class="sec">${esc(sec.heading)}</div>`);sec.items.forEach((it,ii)=>add(lawHTML(it,si,ii,edit)));});
  // a section title must not sit alone at the bottom of a column
  target.querySelectorAll('.col').forEach(c=>{const l=c.lastElementChild;if(l?.classList.contains('sec')){const nx=c.nextElementSibling||c.closest('.page').nextElementSibling?.querySelector('.col');if(nx){nx.prepend(l)}}});
  if(edit)target.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const[si,ii]=b.dataset.rm.split('.').map(Number);const data=structuredClone(s.data);data.sections[si].items.splice(ii,1);data.sections=data.sections.filter(x=>x.items.length);
    put('sheets',s.id,{...s,data});R.sheet()});
  const fit=()=>{const w=target.clientWidth;target.querySelectorAll('.page').forEach(p=>{const k=Math.min(1,(w-16)/794);p.style.zoom=k})};if(edit){fit();addEventListener('resize',fit,{once:true})}}
async function makeSheet(){const txt=$('#shTxt').value.trim(),sid=$('#shSub').value,title=$('#shTitle').value.trim(),msg=$('#shMsg');
  if(!txt&&!shImgs.length){toast('الصق الدرس أو ضيف صور');return}
  $('#shGo').disabled=true;msg.innerHTML=busy('عم يستخرج القوانين… (ممكن ياخد دقيقة)');
  try{const r=await ask(ROLE+`استخرج من المحتوى التالي${sub(sid)?` (مادة ${sub(sid).name})`:''} كل القوانين والعلاقات والمعادلات والثوابت والوحدات والنتائج المهمة، بدون ما تنسى ولا قانون، ورتّبها بأقسام حسب الموضوع.
لكل قانون: name اسم القانون أو شو بيحسب (قصير)، tex القانون بصيغة LaTeX صحيحة (بدون $، استخدم \\frac و\\sqrt و\\vec حسب الحاجة)، note شرح الرموز والوحدات أو شرط الاستخدام (قصير جداً، اختياري).
أعد JSON فقط: {"title":"","sections":[{"heading":"","items":[{"name":"","tex":"","note":""}]}]}
${txt?`المحتوى:\n${txt}`:'المحتوى بالصور المرفقة (صور دفتر أو كتاب).'}`,{json:true,images:shImgs,tier:'complex'});
    const secs=(r?.sections||[]).map(x=>({heading:x.heading||'',items:(x.items||[]).filter(i=>i&&(i.name||i.tex))})).filter(x=>x.items.length);
    if(!secs.length)throw new Error('ما لقيت قوانين، جرّب نص أوضح أو صور أوضح');
    const id=uid();put('sheets',id,{id,sid,title:title||r.title||'ورقة القوانين',data:{sections:secs},created:Date.now()});curSheet=id;shImgs.length=0;checkBadges();R.sheet();toast('ورقة القوانين جاهزة')}
  catch(err){msg.textContent=err.message;$('#shGo').disabled=false}}
async function exportSheet(s,kind){toast('عم يجهّز الملف…');
  const holder=document.createElement('div');holder.style.cssText='position:fixed;left:-99999px;top:0;width:820px';document.body.appendChild(holder);
  try{layoutSheet(s,holder,false);await document.fonts?.ready;const cs=[];for(const p of holder.querySelectorAll('.page'))cs.push(await snap(p,2));
    const nm=(s.title||'قوانين').replace(/[\\/:*?"<>|]/g,'');
    if(kind==='pdf')await pdfFromCanvases(cs,'p',nm+'.pdf');else for(let i=0;i<cs.length;i++){const b=await new Promise(r=>cs[i].toBlob(r,'image/png'));await saveFile(`${nm}-${i+1}.png`,b)}}
  catch(e){toast(e.message||'صار خطأ بالتصدير')}finally{holder.remove()}}

/* ================= FLASHCARDS ================= */
const dueCards=sid=>Object.values(D.cards).filter(c=>c.due<=today()&&(!sid||c.sid===sid));
let cardSub='',revQ=null,revShow=false;
R.cards=()=>{const el=$('#v-cards'),all=Object.values(D.cards).filter(c=>!cardSub||c.sid===cardSub),due=dueCards(cardSub);
  if(revQ&&!revQ.length)revQ=null;const c=revQ?.[0];
  el.innerHTML=`<div class="head"><div><h1>بطاقات المراجعة</h1><p>البطاقة اللي بتعرفها بترجع بعد أيام أكتر، واللي بتغلط فيها بترجع بكرا.</p></div>
   <select id="cSub" style="width:auto" aria-label="المادة">${subOpts(cardSub,true)}</select></div>
  <div class="grid g2"><div class="grid" style="align-content:start;gap:12px">
   ${c?`<div class="flash" id="flash"><div><div>${md(c.q)}</div>${revShow?`<div class="a">${md(c.a)}</div>`:''}</div></div>
     <div class="row" style="justify-content:center">${revShow?`<button class="acc" data-r="0">ما عرفتها</button><button data-r="1">صعبة</button><button data-r="2">عرفتها</button><button class="ghost" data-r="3">سهلة كتير</button>`:`<button id="cShow">ورجيني الجواب</button>`}</div>
     <p class="mute small" style="text-align:center">باقي ${AN(revQ.length)} بطاقة</p>`
    :`<div class="card"><div class="big">${AN(due.length)}</div><p class="mute">بطاقة مستحقة للمراجعة${cardSub?' بهالمادة':''}</p><button class="acc" id="cStart" ${due.length?'':'disabled'}>ابدأ المراجعة</button></div>`}
   <form class="card grid" id="cF" style="gap:8px"><h3>بطاقة جديدة</h3><select id="cNs" aria-label="المادة">${subOpts(cardSub)}</select><input id="cQ" placeholder="السؤال"><textarea id="cA" placeholder="الجواب" style="min-height:70px"></textarea><button>إضافة</button><p class="small mute" style="margin:0">أو خلّي المساعد الذكي يعملها من درس: «المساعد الذكي» ← «حوّل لبطاقات».</p></form></div>
  <div class="card"><h3 style="margin-bottom:8px">كل البطاقات (${AN(all.length)})</h3><div class="grid" style="gap:6px;max-height:70vh;overflow:auto">${all.map(x=>`<div class="row" style="justify-content:space-between;padding:6px 8px;background:var(--soft);border-radius:10px"><span class="small">${esc(x.q)}</span><span class="row small mute">${x.due<=today()?'اليوم':fmtD(x.due)}<button class="x" data-cx="${x.id}" aria-label="حذف">✕</button></span></div>`).join('')||'<p class="mute small">ما في بطاقات.</p>'}</div></div></div>`;
  $('#cSub').onchange=e=>{cardSub=e.target.value;revQ=null;R.cards()};
  $('#cStart')&&($('#cStart').onclick=()=>{revQ=[...due].sort(()=>Math.random()-.5);revShow=false;R.cards()});
  $('#cShow')&&($('#cShow').onclick=()=>{revShow=true;R.cards()});
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const q=+b.dataset.r,x={...D.cards[c.id]};
    if(q===0){x.ivl=0;x.n=0;x.ease=Math.max(1.3,x.ease-.2);revQ.push(revQ.shift())}else{x.n=(x.n||0)+1;x.ease=Math.max(1.3,x.ease+(q===1?-.15:q===3?.15:0));x.ivl=x.n===1?1:x.n===2?3:Math.round((x.ivl||1)*x.ease*(q===1?.8:q===3?1.3:1));revQ.shift()}
    x.due=ymd(addD(new Date(),x.ivl));put('cards',x.id,x);const st=D.meta.stats||{id:'stats',rev:0};put('meta','stats',{...st,rev:(st.rev||0)+1});revShow=false;checkBadges();if(!revQ.length)toast('خلصت المراجعة!');R.cards();nav()});
  el.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>{put('cards',b.dataset.cx,null);R.cards()});
  $('#cF').onsubmit=e=>{e.preventDefault();const q=$('#cQ').value.trim(),a=$('#cA').value.trim();if(!q||!a)return;const id=uid();put('cards',id,{id,sid:$('#cNs').value,q,a,due:today(),ivl:0,ease:2.5,n:0});R.cards();nav()}};

/* ================= NOTES ================= */
let noteSub='';
R.notes=()=>{const el=$('#v-notes'),ss=subs();if(!noteSub&&ss[0])noteSub=ss[0].id;
  el.innerHTML=`<div class="head"><div><h1>الملاحظات</h1><p>دفتر لكل مادة، بينحفظ لحاله وأنت عم تكتب.</p></div></div>
  ${ss.length?`<div class="row" style="margin-bottom:12px">${ss.map(s=>`<button class="sm ${s.id===noteSub?'':'ghost'}" data-n="${s.id}">${esc(s.name)}</button>`).join('')}</div>
  <textarea id="nTxt" style="min-height:60vh" aria-label="ملاحظات" placeholder="اكتب ملاحظاتك هون…">${esc(D.notes[noteSub]?.text||'')}</textarea><p class="small mute" id="nSaved"></p>`:emptyBox()}`;
  if(!ss.length){bindEmpty(el);return}
  el.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{noteSub=b.dataset.n;R.notes()});
  let t;$('#nTxt').oninput=e=>{clearTimeout(t);$('#nSaved').textContent='…';t=setTimeout(()=>{put('notes',noteSub,{id:noteSub,text:e.target.value,at:Date.now()});$('#nSaved').textContent='انحفظ ✓'},700)}};

/* ================= STATS & BADGES ================= */
function streak(){let n=0,d=new Date();if(dayTotal(ymd(d))<1)d=addD(d,-1);while(dayTotal(ymd(d))>=1){n++;d=addD(d,-1)}return n}
function bestStreak(){const ks=Object.keys(D.days).filter(k=>dayTotal(k)>=1).sort();let b=0,c=0,prev=null;for(const k of ks){c=prev&&dDiff(prev,k)===1?c+1:1;b=Math.max(b,c);prev=k}return b}
const totalMin=()=>Object.keys(D.days).reduce((a,k)=>a+dayTotal(k),0);
const BADGES=[['first','أول خطوة','أول جلسة دراسة',()=>totalMin()>=1],['h10','١٠ ساعات','مجموع ١٠ ساعات دراسة',()=>totalMin()>=600],['h50','٥٠ ساعة','مجموع ٥٠ ساعة',()=>totalMin()>=3000],['h100','١٠٠ ساعة','مجموع ١٠٠ ساعة',()=>totalMin()>=6000],
  ['s3','٣ أيام ورا بعض','درست ٣ أيام بدون انقطاع',()=>bestStreak()>=3],['s7','أسبوع كامل','٧ أيام بدون انقطاع',()=>bestStreak()>=7],['s30','شهر حديد','٣٠ يوم بدون انقطاع',()=>bestStreak()>=30],
  ['l10','١٠ دروس','خلّصت ١٠ دروس',()=>subs().reduce((a,s)=>a+s.lessons.filter(l=>l.status===2).length,0)>=10],['l50','٥٠ درس','خلّصت ٥٠ درس',()=>subs().reduce((a,s)=>a+s.lessons.filter(l=>l.status===2).length,0)>=50],
  ['sub','مادة خالصة','خلّصت تراكم مادة كاملة',()=>subs().some(s=>s.lessons.length&&subRem(s)===0)],['plan','المخطّط','عملت أول برنامج',()=>!!P().made],
  ['rev100','ذاكرة قوية','راجعت ١٠٠ بطاقة',()=>(D.meta.stats?.rev||0)>=100],['map','راسم الخرائط','أول خارطة مفاهيم',()=>Object.keys(D.maps).length>0],['sheet','ورقة الامتحان','أول ورقة قوانين',()=>Object.keys(D.sheets).length>0],
  ['day6','يوم بطل','درست ٦ ساعات بيوم واحد',()=>Object.keys(D.days).some(k=>dayTotal(k)>=360)]];
function checkBadges(){const got=D.meta.badges?.got||[];const nw=BADGES.filter(b=>!got.includes(b[0])&&b[3]());if(!nw.length)return;put('meta','badges',{id:'badges',got:[...got,...nw.map(b=>b[0])]});setTimeout(()=>toast('🏆 شارة جديدة: '+nw.map(b=>b[1]).join('، ')),400)}
R.stats=()=>{const el=$('#v-stats'),got=D.meta.badges?.got||[];
  const last=[...Array(14)].map((_,i)=>ymd(addD(new Date(),i-13))),mx=Math.max(60,...last.map(dayTotal));
  const per={};Object.values(D.days).forEach(d=>Object.entries(d.m).forEach(([s,m])=>per[s]=(per[s]||0)+m));const pmx=Math.max(1,...Object.values(per));
  const wk=last.slice(7).reduce((a,k)=>a+dayTotal(k),0),pwk=last.slice(0,7).reduce((a,k)=>a+dayTotal(k),0);
  el.innerHTML=`<div class="head"><div><h1>${wk>=pwk?'هالأسبوع أحسن من اللي قبله':'هالأسبوع أقل من اللي قبله'}</h1><p>درست ${dur(wk)} آخر ٧ أيام، مقابل ${dur(pwk)} بالأسبوع اللي قبله.</p></div></div>
  <div class="card grid g3" style="margin-bottom:16px"><div class="stat"><b>${dur(totalMin())}</b><span>مجموع الدراسة</span></div><div class="stat"><b>${AN(streak())} يوم</b><span>الأيام ورا بعض هلق</span></div><div class="stat"><b>${AN(bestStreak())} يوم</b><span>أطول سلسلة</span></div>
   <div class="stat"><b>${AN(subs().reduce((a,s)=>a+s.lessons.filter(l=>l.status===2).length,0))}</b><span>درس خالص</span></div></div>
  <div class="grid g2"><div class="card"><h3 style="margin-bottom:10px">آخر ١٤ يوم</h3><div class="bars">${last.map(k=>`<div class="brow"><span>${DAYN[pd(k).getDay()]} ${AN(pd(k).getDate())}</span><div class="bar"><i style="width:${dayTotal(k)/mx*100}%;${k===today()?'background:var(--acc)':''}"></i></div><span>${dur(dayTotal(k))}</span></div>`).join('')}</div></div>
   <div class="card"><h3 style="margin-bottom:10px">حسب المادة</h3><div class="bars">${Object.entries(per).sort((a,b)=>b[1]-a[1]).map(([s,m])=>`<div class="brow"><span>${esc(sub(s)?.name||'عام')}</span><div class="bar"><i style="width:${m/pmx*100}%;background:${sub(s)?.color||'#999'}"></i></div><span>${dur(m)}</span></div>`).join('')||'<p class="mute small">لسّا ما في دراسة مسجّلة. شغّل المؤقت وأنت عم تدرس.</p>'}</div>
    <h3 style="margin:16px 0 10px">تقدّم التراكمات</h3><div class="bars">${subs().map(s=>`<div class="brow"><span>${esc(s.name)}</span><div class="bar"><i style="width:${subPct(s)}%;background:${s.color}"></i></div><span>${AN(subPct(s))}٪</span></div>`).join('')}</div></div></div>
  <h2 style="margin:22px 0 10px">الشارات (${AN(got.length)} من ${AN(BADGES.length)})</h2><div class="badges">${BADGES.map(b=>`<div class="badge ${got.includes(b[0])?'on':''}"><b>${b[1]}</b><span>${b[2]}</span></div>`).join('')}</div>`};

/* ================= PREFS ================= */
R.prefs=()=>{const el=$('#v-prefs'),p=P();
  el.innerHTML=`<div class="head"><div><h1>الإعدادات</h1></div></div>
  <div class="grid g2"><div class="card grid" style="gap:12px;align-content:start">
    <label>اسمك<input id="sName" value="${esc(p.name)}"></label>
    <label>المظهر<select id="sTheme">${[['auto','حسب الجهاز'],['light','نهاري'],['dark','ليلي']].map(([k,n])=>`<option value="${k}" ${p.theme===k?'selected':''}>${n}</option>`).join('')}</select></label>
    <div id="inst"></div></div>
  <div class="card grid" style="gap:10px;align-content:start"><h3>نسخة احتياطية</h3><p class="small mute" style="margin:0">بياناتك محفوظة على هذا الجهاز وبهالمتصفح. خود نسخة احتياطية كل فترة واحفظها.</p>
    <div class="row"><button class="sm" id="bkSave">نزّل نسخة احتياطية</button><button class="sm ghost" id="bkCopy">انسخ النسخة</button></div>
    <label>رجّع نسخة (الصق النص هون)<textarea id="bkIn" style="min-height:80px"></textarea></label><button class="sm ghost" id="bkLoad">رجّع النسخة</button></div></div>`;
  $('#sName').onchange=e=>{setP({name:e.target.value.trim()||'قتيبة'});render()};
  $('#sTheme').onchange=e=>{setP({theme:e.target.value});applyTheme()};
  const json=()=>JSON.stringify({v:1,at:Date.now(),data:D});
  $('#bkSave').onclick=()=>saveFile(`نسخة-دراسة-${today()}.json`,new Blob([json()],{type:'application/json'}));
  $('#bkCopy').onclick=async()=>{try{await navigator.clipboard.writeText(json());toast('انسخت النسخة')}catch(e){toast('ما قدرت انسخ')}};
  $('#bkLoad').onclick=async()=>{try{const o=JSON.parse($('#bkIn').value);if(!o?.data)throw 0;if(!await confirmBox('رجّع النسخة','رح تنضاف بيانات النسخة لبياناتك الحالية. متأكد؟'))return;
    for(const k in D)for(const id in (o.data[k]||{}))put(k,id,o.data[k][id]);toast('رجعت النسخة');render()}catch(e){toast('النص مو نسخة صحيحة')}};
  (async()=>{try{const dk=null,st=await dk?.install?.state?.();const b=$('#inst');if(!b)return;
    if(st==='available'){b.innerHTML='<h3>تطبيق على اللابتوب</h3><p class="small mute" style="margin:0">نزّل التطبيق بأيقونة ونافذة لحاله.</p><button id="instB">نزّل التطبيق على اللابتوب</button>';$('#instB').onclick=()=>dk.install.request()}
    else if(st==='installed'&&dk.install.open)b.innerHTML='<button id="instO" class="ghost">افتح تطبيق اللابتوب</button>',$('#instO').onclick=()=>dk.install.open()}catch(e){}})()};

/* ---------- boot ---------- */
go(location.hash.slice(1)||'today');setSync('local');connect();qLoad();
}
