/* AI: engineering assistant (with project context), options comparison, fault guide */
'use strict';
const SYS=`أنت مساعد هندسي خبير بأنظمة الطاقة الشمسية (أوف غريد وهايبرد) في سوريا، تساعد مهندساً محترفاً. اكتب بالعربية بلهجة شامية واضحة ومختصرة.
أعطِ أرقاماً وحسابات حين يلزم، واذكر الافتراضات. نبّه على السلامة الكهربائية (DC عالي، البطاريات، التأريض). لا تخترع مواصفات موديل محدد؛ إن لم تكن متأكداً قل ذلك.
سياق سوريا: تقنين كهرباء طويل، أمبيرات ومولدات، غبار، شتاء بارد في الداخل والشمال، الأسعار بالدولار.`;
function projContext(id){const pr=D.projects[id];if(!pr)return '';const r=design(pr.design),ls=r.ls;
  return `\n\nسياق المشروع #${pr.no} (${pr.design.city}):
- الأحمال: ${(pr.design.loads||[]).map(l=>`${l.n} ${l.w}W×${l.q} (نهار ${l.hd}س، ليل ${l.hn}س)`).join('؛ ')||'لا يوجد'}
- استهلاك يومي ${fu(ls.total/1000,2,'kWh')} (ليل ${fx(ls.night/1000,2)})، حمل أعظمي ${fu(ls.peak,'W')}، إقلاع ${fu(ls.surge,'W')}
- التصميم: ${specLine(r)}، نظام ${r.vsys}V، ميلان ${r.tilt}°، شمس معتمدة ${fx(r.psh,2)} ساعة
- ملاحظات الحساب: ${r.warn.join(' | ')||'لا يوجد'}`.replace(/[\u2066\u2069]/g,'')}
R.ai=()=>{const el=$('#v-ai'),H=R.ai.h||=[];const prj=Object.values(D.projects).sort((a,b)=>b.no-a.no);
  if(!el.querySelector('#aiLog')){el.innerHTML=`<div class="head"><div><h1>المساعد الهندسي</h1><p>اسأل أي سؤال هندسي، أو اختار مشروع ليجاوبك عليه بالأرقام. فيك كمان تبعت صورة (لوحة، توصيل، شاشة إنفرتر).</p></div></div>
    <div class="grid g2x"><div class="card chat"><div id="aiLog" class="log" aria-live="polite"></div>
      <div class="row"><select id="aiP" class="wb"><option value="">بدون مشروع</option>${opts(prj.map(p=>[p.id,`#${p.no} ${p.title}`]),R.ai.pid)}</select><label class="filebtn sm">📷<input type="file" accept="image/*" id="aiI" hidden></label><span id="aiIs" class="small mute"></span></div>
      <textarea id="aiQ" placeholder="مثال: زبون عنده مضخة 1.5 حصان وبراد، شو أنسب إنفرتر؟"></textarea><div class="row"><button class="acc" id="aiGo">اسأل</button><button class="ghost sm" id="aiClr">محادثة جديدة</button></div></div>
    <div class="card"><h3>أسئلة جاهزة</h3><div class="grid" style="gap:6px">${[
      ['cmp','قارن: ليثيوم ولا جل/أنبوبية لهالمشروع؟'],['cmp2','قارن: إنفرتر هايبرد ولا أوف غريد مع ATS؟'],['rev','راجع تصميم المشروع وقلّي إذا في غلط'],['sell','اكتبلي كلام مقنع للزبون عن العرض'],
      ['pump','كيف بشغّل مضخة غاطسة على الطاقة الشمسية بدون بطاريات؟'],['dust','كل قديش لازم تنظيف الألواح بسوريا وكيف؟'],['earth','كيف بعمل تأريض صح لمنظومة على سطح؟'],['batt','كيف بوصل بطاريات ليثيوم بالتوازي بشكل صحيح؟']]
      .map(([k,q])=>`<button class="ghost sm qq" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div><p class="small mute">الأسئلة اللي فيها «هالمشروع» بتحتاج تختار مشروع.</p></div></div>`;
    $('#aiGo').onclick=()=>send();$('#aiQ').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))send()};$('#aiClr').onclick=()=>{R.ai.h=[];R.ai.img=null;el.innerHTML='';R.ai()};
    $('#aiP').onchange=e=>R.ai.pid=e.target.value;$('#aiI').onchange=async e=>{const f=e.target.files[0];if(!f)return;R.ai.img=await fileToB64(new File([await shrinkImg(f,1600)],'i.jpg',{type:'image/jpeg'}));$('#aiIs').textContent='✓ صورة مرفقة'};
    $$('.qq').forEach(b=>b.onclick=()=>{$('#aiQ').value=b.dataset.q;send()})}
  draw();
  function draw(){$('#aiLog').innerHTML=H.length?H.map(m=>`<div class="msg ${m.r}">${m.r==='u'?esc(m.t).replace(/\n/g,'<br>'):md(m.t)}</div>`).join(''):'<p class="mute">اكتب سؤالك تحت.</p>';$('#aiLog').scrollTop=1e9}
  async function send(){const q=$('#aiQ').value.trim();if(!q)return;if(!AI){toast('الذكاء الاصطناعي بيشتغل لما تفتح التطبيق من Claude');return}
    const ctx=projContext($('#aiP').value);H.push({r:'u',t:q});const a={r:'a',t:'…'};H.push(a);$('#aiQ').value='';draw();$('#aiGo').disabled=true;
    const conv=H.slice(-12,-1).map(m=>(m.r==='u'?'المهندس: ':'المساعد: ')+m.t).join('\n\n');
    try{const img=R.ai.img;R.ai.img=null;$('#aiIs').textContent='';
      a.t=await ask(`${conv}${ctx}\n\nجاوب على آخر سؤال للمهندس.`,{system:SYS,images:img?[img]:[],onText:t=>{a.t=t;draw()}})}
    catch(e){a.t='⚠️ '+e.message}$('#aiGo').disabled=false;draw()}};

/* ---------- fault guide ---------- */
const FAULTS=[
  ['البطارية بتفضى بسرعة بالليل','أحمال الليل أكبر من الحساب، أو البطارية ضعفت (جل/أنبوبية بعد ٢-٣ سنين)، أو إعداد قطع الفولت عالي. قيس الاستهلاك الفعلي وافحص فولت كل بطارية لحالها.'],
  ['الإنفرتر بيفصل لما تشتغل المضخة','تيار الإقلاع أكبر من تحمّل الإنفرتر، أو كابلات البطارية رفيعة فبيهبط الفولت. جرّب سوفت ستارتر أو VFD للمضخة، وكبّر كابل البطارية.'],
  ['إنتاج الألواح قليل','غبار أو ظل، سترينغ مفصول (فيوز/كونيكتر)، أو Vmp تحت مجال MPPT بالصيف. قيس Voc وIsc لكل سترينغ وقارنهم.'],
  ['خطأ عزل / Isolation fault','تسريب DC للأرضي: كابل مقشور، كونيكتر داخله مي، أو لوح مكسور. افصل السترينغات واحد واحد وقيس العزل.'],
  ['حرارة عالية / Over temperature','الإنفرتر بمكان مسكّر أو بالشمس، أو المروحة معطّلة. أمّن تهوية ونظّف الفلاتر.'],
  ['البطارية ما بتتعبّى للآخر','تيار الشحن محدد قليل، أو الألواح قليلة للشتاء، أو إعدادات فولت الشحن غلط لنوع البطارية. راجع إعدادات Bulk/Float.'],
  ['ليثيوم BMS بيقطع','تيار أكبر من حد الـBMS، أو خلية مختلّة، أو برد شديد بالشحن. افحص التيار وحرارة البطارية، والتواصل بين الإنفرتر والـBMS.'],
  ['فولت الكهربا العامة بيرجّع الإنفرتر لـبطارية كل شوي','الكهربا ضعيفة أو متذبذبة. وسّع مجال دخل AC بالإعدادات (وضع UPS ← APL/Generator).']];
R.faults=()=>{const el=$('#v-faults');
  if(!el.querySelector('#fQ'))el.innerHTML=`<div class="head"><div><h1>دليل الأعطال</h1><p>اكتب رمز الخطأ اللي طالع عالإنفرتر مع الموديل، أو صوّر الشاشة، وClaude بيشرحلك المعنى والحلول المحتملة.</p></div></div>
  <div class="grid g2x"><div class="card"><div class="grid" style="gap:10px">${fld('الإنفرتر أو القطعة',`<input id="fM" placeholder="الماركة والموديل، مثال: هايبرد 6.2kW 48V">`)}${fld('رمز الخطأ أو شو صاير',`<textarea id="fQ" placeholder="مثال: خطأ 08، أو: الإنفرتر بيصفّر وبيفصل الصبح"></textarea>`)}
    <div class="row"><label class="filebtn sm">📷 صورة الشاشة<input type="file" accept="image/*" id="fI" hidden></label><span id="fIs" class="small mute"></span></div><button class="acc" id="fGo">اشرحلي العطل</button></div><div id="fA" style="margin-top:12px"></div></div>
  <div class="card"><h3>أعطال شائعة</h3>${FAULTS.map(([q,a])=>`<details><summary>${esc(q)}</summary><p class="small">${esc(a)}</p></details>`).join('')}<p class="small mute">رموز الأخطاء بتختلف من شركة لشركة، فالأدق ترجع لكتالوج الموديل.</p></div></div>`;
  let img=null;$('#fI').onchange=async e=>{const f=e.target.files[0];if(!f)return;img=await fileToB64(new File([await shrinkImg(f,1600)],'i.jpg',{type:'image/jpeg'}));$('#fIs').textContent='✓ صورة مرفقة'};
  $('#fGo').onclick=async()=>{const q=$('#fQ').value.trim(),m=$('#fM').value.trim();if(!q&&!img)return toast('اكتب العطل أو ارفع صورة');const out=$('#fA');out.innerHTML=busy('عم يفكّر…');
    try{await ask(`القطعة: ${m||'غير محدد'}\nالعطل: ${q||'(بالصورة)'}\n\nاشرح: ١) شو معنى الرمز/العطل على الأغلب (وإذا الرمز بيختلف حسب الشركة قول هيك ولا تخترع) ٢) الأسباب المحتملة مرتبة من الأرجح ٣) خطوات فحص عملية بالترتيب مع القياسات ٤) الحل ٥) تحذيرات سلامة.`,{system:SYS,images:img?[img]:[],onText:t=>out.innerHTML=`<div class="msg a">${md(t)}</div>`})}
    catch(e){out.innerHTML=`<p class="neg">${esc(e.message)}</p>`}}};
