/* ZAKHM — studio: design library, maker (generator + AI), 3D tee, print files */
'use strict';
const designs=()=>Object.values(D.designs).sort((a,b)=>(b.created||0)-(a.created||0));
const DPI=300,PXCM=DPI/2.54;
const svgUrls={};
async function designURL(d){if(!d)return '';
  if(d.kind==='svg'){const k=d.id+':'+(d.rev||0);if(svgUrls[k])return svgUrls[k];const s=await embedFonts(d.svg);return svgUrls[k]=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))}
  return await urlOf(d.file)}
function hydrate(el){el.querySelectorAll('img[data-did]').forEach(async im=>{const u=await designURL(D.designs[im.dataset.did]).catch(()=>'');if(u)im.src=u})}
const aspectOf=d=>d?(d.h||1)/(d.w||1):1;
const maxCm=d=>d?.kind==='svg'?Infinity:(d?.w||0)/PXCM;

/* ---------- color helpers ---------- */
const hexRgb=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return [n>>16&255,n>>8&255,n&255]};
const rgbHex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
function cmyk([r,g,b]){r/=255;g/=255;b/=255;const k=1-Math.max(r,g,b);if(k>=1)return [0,0,0,100];return [(1-r-k)/(1-k),(1-g-k)/(1-k),(1-b-k)/(1-k),k].map(v=>Math.round(v*100))}
function svgColors(svg){const m=svg.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi)||[];const c={};m.forEach(x=>{x=x.toLowerCase();if(x.length===4)x='#'+x.slice(1).split('').map(y=>y+y).join('');c[x]=(c[x]||0)+1});
  return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,12)}
function imgColors(img){const c=document.createElement('canvas'),s=Math.min(1,160/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));c.width=Math.max(1,(img.naturalWidth||img.width)*s);c.height=Math.max(1,(img.naturalHeight||img.height)*s);
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,b={};
  for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const k=(d[i]>>5)<<10|(d[i+1]>>5)<<5|(d[i+2]>>5);const e=b[k]??=[0,0,0,0];e[0]+=d[i];e[1]+=d[i+1];e[2]+=d[i+2];e[3]++}
  const tot=Object.values(b).reduce((a,e)=>a+e[3],0);return Object.values(b).sort((a,b)=>b[3]-a[3]).filter(e=>e[3]/tot>0.015).slice(0,8).map(e=>rgbHex(e[0]/e[3],e[1]/e[3],e[2]/e[3]))}

/* ---------- raster helpers: upscale, sharpen, background removal ---------- */
function cv(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function upscale(src,tw,th){let w=src.naturalWidth||src.width,h=src.naturalHeight||src.height,cur=src;
  while(w*2<tw&&h*2<th){const c=cv(w*2,h*2),x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(cur,0,0,c.width,c.height);cur=c;w=c.width;h=c.height}
  const c=cv(tw,th),x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(cur,0,0,tw,th);return c}
function sharpen(c,amt=0.55){const x=c.getContext('2d',{willReadFrequently:true}),W=c.width,H=c.height,im=x.getImageData(0,0,W,H),s=im.data,o=new Uint8ClampedArray(s);
  for(let y=1;y<H-1;y++)for(let xx=1;xx<W-1;xx++){const i=(y*W+xx)*4;if(s[i+3]===0)continue;
    for(let k=0;k<3;k++){const v=s[i+k]*(1+4*amt)-amt*(s[i+k-4]+s[i+k+4]+s[i+k-W*4]+s[i+k+W*4]);o[i+k]=v}
    const a=s[i+3];o[i+3]=a<10?0:a>245?255:a}
  im.data.set(o);x.putImageData(im,0,0);return c}
function removeBg(img,tol=38){const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height,c=cv(W,H),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
  const im=x.getImageData(0,0,W,H),d=im.data,seen=new Uint8Array(W*H),q=[];
  const corners=[[0,0],[W-1,0],[0,H-1],[W-1,H-1]].map(([a,b])=>{const i=(b*W+a)*4;return [d[i],d[i+1],d[i+2]]});
  const near=i=>corners.some(c=>Math.abs(d[i]-c[0])+Math.abs(d[i+1]-c[1])+Math.abs(d[i+2]-c[2])<tol*3);
  for(let xx=0;xx<W;xx++){q.push(xx,(H-1)*W+xx)}for(let y=0;y<H;y++){q.push(y*W,y*W+W-1)}
  while(q.length){const p=q.pop();if(seen[p])continue;seen[p]=1;const i=p*4;if(!near(i))continue;d[i+3]=0;const xx=p%W,y=(p-xx)/W;
    if(xx>0)q.push(p-1);if(xx<W-1)q.push(p+1);if(y>0)q.push(p-W);if(y<H-1)q.push(p+W)}
  // soften the edge by one pixel
  for(let p=0;p<W*H;p++){const i=p*4;if(d[i+3]===0)continue;const xx=p%W;if((xx>0&&d[i-1]===0)||(xx<W-1&&d[i+7]===0)||(p>=W&&d[i-W*4+3]===0)||(p<W*H-W&&d[i+W*4+3]===0))d[i+3]=Math.min(d[i+3],150)}
  x.putImageData(im,0,0);return c}
async function trimCanvas(c,pad=4){const x=c.getContext('2d',{willReadFrequently:true}),{width:W,height:H}=c,d=x.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++)if(d[(y*W+xx)*4+3]>8){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return c;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(W-1,x1+pad);y1=Math.min(H-1,y1+pad);const o=cv(x1-x0+1,y1-y0+1);o.getContext('2d').drawImage(c,-x0,-y0);return o}
// crop an SVG's viewBox to its painted area
async function autoCrop(svg){const b=svgBox(svg),k=900/Math.max(b.w,b.h),img=await svgImage(svg,b.w*k,b.h*k),c=cv(b.w*k,b.h*k),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;
  for(let y=0;y<c.height;y++)for(let xx=0;xx<c.width;xx++)if(d[(y*c.width+xx)*4+3]>6){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return svg;const m=svg.match(/viewBox\s*=\s*["']\s*([-\d.e]+)[\s,]+([-\d.e]+)/i),ox=m?+m[1]:0,oy=m?+m[2]:0,pad=6;
  const vb=[ox+(x0-pad)/k,oy+(y0-pad)/k,(x1-x0+2*pad)/k,(y1-y0+2*pad)/k].map(v=>Math.round(v*10)/10).join(' ');
  return svg.replace(/viewBox\s*=\s*["'][^"']*["']/i,`viewBox="${vb}"`)}

/* ---------- saving designs ---------- */
async function addSvgDesign(svg,name,source){svg=cleanSvg(svg);const b=svgBox(svg);const d={id:uid(),name:name||'تصميم',kind:'svg',svg,w:b.w,h:b.h,colors:svgColors(svg),created:Date.now(),source,rev:1};
  if(svg.length>700000)throw new Error('التصميم كبير كتير ليتخزّن');put('designs',d.id,d);return d}
async function addImgDesign(blob,name,source,w,h){if(!w){const im=await loadImg(URL.createObjectURL(blob));w=im.naturalWidth;h=im.naturalHeight}
  const file=await storeBlob(blob);const d={id:uid(),name:name||'صورة',kind:'img',file,w,h,created:Date.now(),source,rev:1};
  try{d.colors=imgColors(await loadImg(await urlOf(file)))}catch(e){d.colors=[]}put('designs',d.id,d);return d}

/* ---------- library ---------- */
R.designs=()=>{const el=$('#v-designs'),ds=designs();
  el.innerHTML=`<div class="head"><div><h1>مكتبة التصاميم</h1><p>ارفع تصاميمك (PNG، JPG، SVG) أو اعمل وحدة بصانع التصاميم. كل تصميم فيك تجرّبه عالكنزة 3D وتطلّعله ملف طباعة.</p></div>
    <div class="row"><label class="filebtn acc">ارفع تصاميم<input type="file" id="dUp" multiple accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label><button class="ghost" id="dMk">صانع التصاميم</button><button class="ghost" id="dLogo">ضيف لوغو زخم</button></div></div>
  <div id="dSt"></div>
  ${ds.length?'':'<div class="empty"><h2>المكتبة فاضية</h2><p>ارفع تصميم من جهازك، أو روح على «صانع التصاميم» وخلّي Claude يطلعلك أفكار بستايل جوثيك ورياضي.</p></div>'}
  <div class="dgrid">${ds.map(d=>{const mc=maxCm(d);return `<div class="dcard"><div class="chk"><img data-did="${d.id}" alt="${esc(d.name)}"></div>
    <div class="dmeta"><b>${esc(d.name)}</b><span class="small mute">${d.kind==='svg'?'فيكتور: بيكبر لأي حجم بدون ما يخرب':`${d.w}×${d.h} بكسل · ${mc>=25?'دقة ممتازة':'بيطلع واضح لحد'} ${mc<25?Math.floor(mc)+' سم':''}`}</span>
    <div class="row">${(d.colors||[]).slice(0,6).map(c=>`<i class="dot" style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</div>
    <div class="row"><button class="sm" data-try="${d.id}">جرّبه عالكنزة</button><button class="sm ghost" data-tools="${d.id}">أدوات</button></div></div></div>`}).join('')}</div>`;
  hydrate(el);$('#dMk').onclick=()=>go('maker');
  $('#dLogo').onclick=async()=>{try{const b=await (await fetch('brand/logo.png')).blob();await addImgDesign(b,'لوغو زخم','logo');toast('انضاف اللوغو للمكتبة');R.designs()}catch(e){toast(e.message)}};
  $('#dUp').onchange=async e=>{const fs=[...e.target.files];e.target.value='';const st=$('#dSt');st.innerHTML=busy('عم ارفع…');
    try{for(const f of fs){const nm=f.name.replace(/\.[^.]+$/,'');if(f.type==='image/svg+xml'||/\.svg$/i.test(f.name))await addSvgDesign(await f.text(),nm,'upload');else await addImgDesign(f,nm,'upload')}
      st.innerHTML='';toast('انضافوا '+fs.length+' تصميم');R.designs();
      const low=designs().slice(0,fs.length).filter(d=>d.kind==='img'&&maxCm(d)<25);if(low.length)toast('في تصاميم دقتها قليلة: افتح «أدوات» ← «رفع الدقة للطباعة»')}
    catch(er){st.textContent=er.message}};
  el.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{studio.side='front';studio.place.front={...(studio.place.front||{}),did:b.dataset.try};studio.dirty=true;go('studio')});
  el.querySelectorAll('[data-tools]').forEach(b=>b.onclick=()=>designTools(D.designs[b.dataset.tools]))};

async function designTools(d){const isSvg=d.kind==='svg',mc=maxCm(d);
  const html=`<div class="chk big"><img id="tPrev" alt=""></div>
    <label>الاسم<input id="tN" value="${esc(d.name)}"></label>
    <p class="small mute">${isSvg?'فيكتور، بيطبع بأي حجم بدقة كاملة.':`الحجم ${d.w}×${d.h} بكسل. بدقة طباعة 300DPI بيطلع واضح لحد عرض <b>${mc.toFixed(1)} سم</b>.`}</p>
    ${isSvg?`<h4>غيّر الألوان</h4><div id="tCols" class="pal">${svgColors(d.svg).map(c=>`<div class="pc"><input type="color" value="${c}" data-old="${c}" aria-label="${c}"><span class="small" dir="ltr">${c}</span></div>`).join('')||'<span class="mute small">ما لقيت ألوان قابلة للتغيير</span>'}</div>
      <div class="row small">ألوان البراند: ${P().palette.map(p=>`<button class="sw" style="background:${esc(p.c)}" data-pc="${esc(p.c)}" title="${esc(p.n)}" aria-label="${esc(p.n)}"></button>`).join('')}</div>`
    :`<h4>تجهيز للطباعة</h4><div class="grid" style="gap:8px">
      <div class="row"><label style="flex:1">العرض المطلوب بالطباعة (سم)<input id="tW" inputmode="decimal" value="30"></label><button class="sm" id="tUp">رفع الدقة لـ300DPI</button></div>
      <div class="row"><button class="sm ghost" id="tBg">شيل الخلفية</button><label class="small" style="flex:1">الحساسية<input type="range" id="tTol" min="10" max="90" value="38"></label></div>
      <button class="sm ghost" id="tVec">حوّله لفيكتور (للشعارات والكتابة بألوان قليلة)</button>
      ${AI&&AIimg?'<button class="sm" id="tAI">خلّي Claude يعيد رسمه فيكتور بدقة عالية</button>':''}</div>`}
    <div id="tSt"></div>`;
  const p=modal('أدوات التصميم',html,[['حفظ',()=>{const n=$('#tN').value.trim()||d.name;let nd={...D.designs[d.id],name:n};if(isSvg&&cur!==d.svg){nd={...nd,svg:cur,colors:svgColors(cur),rev:(nd.rev||0)+1}}put('designs',d.id,nd);render();return true},'acc'],
    ['حذف',()=>{confirmBox('حذف التصميم','متأكد بدك تحذف «'+d.name+'»؟').then(async y=>{if(y){if(d.file)await dropBlob(d.file);put('designs',d.id,null);render()}});return true},'ghost'],['إغلاق',null,'ghost']],true);
  let cur=d.svg;const prev=async()=>{$('#tPrev').src=isSvg?URL.createObjectURL(new Blob([await embedFonts(cur)],{type:'image/svg+xml'})):await designURL(d)};prev();
  const st=t=>$('#tSt').innerHTML=t;
  if(isSvg){let last=null;$('#tCols').oninput=e=>{const o=e.target.dataset.old;if(!o)return;const re=new RegExp(o.replace('#','#'),'gi');cur=cur.replace(re,e.target.value);e.target.dataset.old=e.target.value;e.target.nextElementSibling.textContent=e.target.value;prev()};
    $('#tCols').onfocusin=e=>{if(e.target.dataset.old)last=e.target};
    $$('#mB [data-pc]').forEach(b=>b.onclick=()=>{const t=last||$('#tCols input');if(!t)return;t.value=b.dataset.pc;t.dispatchEvent(new Event('input',{bubbles:true}))});return p}
  const src=async()=>loadImg(await designURL(d));
  $('#tUp').onclick=async()=>{const w=num($('#tW').value)||30;st(busy('عم كبّر وحسّن الصورة…'));await new Promise(r=>setTimeout(r,30));
    try{const im=await src(),tw=Math.round(w*PXCM),th=Math.round(tw*im.naturalHeight/im.naturalWidth);if(th*tw>60e6)throw new Error('الحجم كبير كتير');
      const c=sharpen(upscale(im,tw,th),tw/im.naturalWidth>3?0.7:0.45);const blob=await pngWithDpi(await canvasBlob(c),DPI);
      const nd=await addImgDesign(blob,d.name+' (HD '+w+'سم)','upscaled',tw,th);st(`<p class="ok">انعمل نسخة ${tw}×${th} بكسل (300DPI لعرض ${w} سم) وانضافت للمكتبة باسم «${esc(nd.name)}».</p><p class="small mute">التكبير بينعّم الحواف وبيحسّن الحدّة، بس ما بيخترع تفاصيل مو موجودة بالصورة الأصلية. للشعارات والكتابة، «حوّله لفيكتور» أو «خلّي Claude يعيد رسمه» بيعطوا نتيجة أنظف.</p>`);render()}
    catch(e){st(`<p class="neg">${esc(e.message)}</p>`)}};
  $('#tBg').onclick=async()=>{st(busy('عم شيل الخلفية…'));await new Promise(r=>setTimeout(r,30));try{const c=removeBg(await src(),+$('#tTol').value),t=await trimCanvas(c);
    const nd=await addImgDesign(await pngWithDpi(await canvasBlob(t)),d.name+' (بدون خلفية)','nobg',t.width,t.height);st(`<p class="ok">انعملت نسخة بخلفية شفافة: «${esc(nd.name)}».</p>`);render()}catch(e){st(`<p class="neg">${esc(e.message)}</p>`)}};
  $('#tVec').onclick=async()=>{st(busy('عم حوّل لفيكتور… (ممكن ياخد شوي)'));try{await lib(TRACER);const im=await src();const k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),c=cv(im.naturalWidth*k,im.naturalHeight*k);
      const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);const id=x.getImageData(0,0,c.width,c.height);
      const svg=ImageTracer.imagedataToSVG(id,{numberofcolors:8,ltres:0.5,qtres:0.5,pathomit:6,blurradius:0,strokewidth:0,linefilter:true,rightangleenhance:true,viewbox:true,roundcoords:1});
      // drop fully transparent layers
      const clean=svg.replace(/<path[^>]*opacity="0"[^>]*\/>/g,'').replace(/<path[^>]*fill="rgb\(\d+,\d+,\d+\)" stroke="[^"]*" stroke-width="0" opacity="0"[^>]*\/>/g,'');
      const nd=await addSvgDesign(clean.replace(/rgb\((\d+),(\d+),(\d+)\)/g,(m,a,b,c2)=>rgbHex(+a,+b,+c2)),d.name+' (فيكتور)','vector');st(`<p class="ok">انعمل فيكتور «${esc(nd.name)}»، بيطبع بأي حجم.</p>`);render()}
    catch(e){st(`<p class="neg">${esc(e.message)}</p>`)}};
  $('#tAI')?.addEventListener('click',async()=>{st(busy('Claude عم يعيد رسم التصميم…'));try{const im=await src(),k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),c=cv(im.naturalWidth*k,im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      const blob=await canvasBlob(c);let n=0;
      const t=await ask(`${SVG_RULES}\nالمهمة: أعد رسم التصميم الموجود بالصورة كـ SVG فيكتور نظيف وحاد للطباعة، مطابق للأصل بأكبر قدر ممكن (الشكل، الكتابة، الألوان، التوزيع). لا تضف عناصر جديدة ولا خلفية. إذا فيه كتابة استعمل أقرب خط من الخطوط المسموحة.`,{images:[blob],tier:'complex',onText:({text})=>{if(++n%20===0)st(busy('عم يرسم… '+text.length+' حرف'))}});
      const svg=await autoCrop(cleanSvg(extractSvg(t)));const nd=await addSvgDesign(svg,d.name+' (فيكتور Claude)','ai');st(`<p class="ok">انرسم «${esc(nd.name)}» وانضاف للمكتبة. قارنه بالأصل قبل الطباعة.</p>`);render()}
    catch(e){st(`<p class="neg">${esc(e.message)}</p>`)}});
  return p}

/* ---------- maker: procedural generator ---------- */
function rng(seed){let s=seed>>>0||1;return ()=>(s=(s*1664525+1013904223)>>>0)/4294967296}
const FX=[['scratch','خرابيش'],['web','شبكة عنكبوت'],['stars','نجوم Y2K'],['drip','سيلان'],['distress','تآكل قديم'],['crack','تشقّق'],['wire','سلك شائك'],['chrome','كروم'],['outline','إطار'],['glow','توهّج']];
const mk={kind:'thorn',density:1,text:'ZAKHM',sub:'EST. 2025 — DAMASCUS',font:'Unifraktur',layout:'arch',fx:{scratch:true,web:true,stars:true},c1:'#c9bfff',c2:'#6a3cff',seed:7,name:''};
function textW(t,font,size){const c=textW.c??=document.createElement('canvas').getContext('2d');c.font=`${size}px '${font}'`;return c.measureText(t).width||t.length*size*.6}
function makeSvg(o){const r=rng(o.seed),W=1600,H=1200,cx=W/2,fx=o.fx,defs=[],back=[],front=[],cut=[];
  const t=(o.text||'ZAKHM').slice(0,40),font=o.font;let fs=Math.min(420,1350/Math.max(1,textW(t,font,100)/100));
  const fill=fx.chrome?'url(#chr)':o.c1;
  if(fx.chrome)defs.push(`<linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#a7adb4"/><stop offset=".5" stop-color="#2a2c30"/><stop offset=".62" stop-color="#e9ecef"/><stop offset="1" stop-color="#6b7077"/></linearGradient>`);
  if(fx.glow)defs.push(`<filter id="gl" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="14" result="b"/><feFlood flood-color="${o.c2}"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
  let ty=640,textEl;const stroke=fx.outline?` stroke="${o.c2}" stroke-width="${Math.max(6,fs*.045)}" paint-order="stroke" stroke-linejoin="round"`:'';
  const attrs=`font-family="'${font}'" font-size="${fs.toFixed(0)}" fill="${fill}"${stroke} text-anchor="middle"${fx.glow?' filter="url(#gl)"':''}`;
  if(o.layout==='arch'){const span=Math.min(1450,textW(t,font,fs)*1.08+120),x0=cx-span/2,x1=cx+span/2,rise=span*.22;fs*=0.92;
    defs.push(`<path id="arc" d="M ${x0} ${ty+60} Q ${cx} ${ty-rise*2+60} ${x1} ${ty+60}"/>`);
    textEl=`<text ${attrs.replace(/font-size="[\d.]+"/,`font-size="${fs.toFixed(0)}"`)}><textPath href="#arc" startOffset="50%">${esc(t)}</textPath></text>`;ty=ty+60-rise*.6}
  else if(o.layout==='stack'&&t.includes(' ')){const ls=t.split(/\s+/).slice(0,3);fs=Math.min(360,1300/Math.max(...ls.map(l=>textW(l,font,100)/100)));
    textEl=ls.map((l,i)=>`<text ${attrs.replace(/font-size="[\d.]+"/,`font-size="${fs.toFixed(0)}"`)} x="${cx}" y="${(ty-(ls.length-1)*fs*.45+i*fs*.9).toFixed(0)}">${esc(l)}</text>`).join('')}
  else textEl=`<text ${attrs} x="${cx}" y="${ty}">${esc(t)}</text>`;
  const tw=Math.min(1450,textW(t,font,fs)),tx0=cx-tw/2,tx1=cx+tw/2,tTop=ty-fs*.75,tBot=ty+fs*.12;
  if(fx.web){const wx=r()<.5?tx0+60:tx1-60,wy=tTop+20,R=fs*1.35,n=11,rings=6,sp=[];back.push(`<g stroke="${o.c2}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".95">`);
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+r()*.2,L=R*(.75+r()*.4);sp.push([a,L]);back.push(`<line x1="${wx}" y1="${wy}" x2="${(wx+Math.cos(a)*L).toFixed(1)}" y2="${(wy+Math.sin(a)*L).toFixed(1)}"/>`)}
    for(let k=1;k<=rings;k++){let d='';sp.forEach(([a,L],i)=>{const[b,L2]=sp[(i+1)%n],f=k/rings,p1=[wx+Math.cos(a)*L*f,wy+Math.sin(a)*L*f],p2=[wx+Math.cos(b)*L2*f,wy+Math.sin(b)*L2*f],m=(a+b+(i===n-1?Math.PI*2:0))/2,sag=.86;
      const q=[wx+Math.cos(m)*(L+L2)/2*f*sag,wy+Math.sin(m)*(L+L2)/2*f*sag];d+=(i?'':`M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} `)+`Q ${q[0].toFixed(1)} ${q[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `});back.push(`<path d="${d}"/>`)}
    back.push(`<path d="M ${wx} ${wy} l 0 ${(R*.55).toFixed(0)}" stroke-width="2"/><g transform="translate(${wx} ${(wy+R*.55+18).toFixed(0)})" fill="${o.c2}" stroke-width="3"><ellipse rx="13" ry="17"/><circle cy="-22" r="9"/>${[-1,1].map(s=>[0,1,2,3].map(j=>`<path d="M ${s*8} ${-8+j*6} q ${s*20} ${-14+j*6} ${s*30} ${6+j*8}" fill="none"/>`).join('')).join('')}</g></g>`)}
  if(fx.stars)for(let i=0;i<7;i++){const s=18+r()*46,x=tx0-80+r()*(tw+160),y=tTop-120+r()*(fs+260);if(x>tx0+40&&x<tx1-40&&y>tTop&&y<tBot)continue;
    front.push(`<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(s/10).toFixed(2)})" d="M0-10C0.8-2 2-0.8 10 0C2 0.8 0.8 2 0 10C-0.8 2-2 0.8-10 0C-2-0.8-0.8-2 0-10Z" fill="${r()<.5?o.c1:o.c2}"/>`)}
  if(fx.drip){const n=6+Math.floor(r()*5);let d='';for(let i=0;i<n;i++){const x=tx0+40+r()*(tw-80),w=8+r()*16,L=40+r()*170,y=tBot-fs*.18;d+=`M ${(x-w/2).toFixed(1)} ${y.toFixed(1)} L ${(x-w/2).toFixed(1)} ${(y+L).toFixed(1)} A ${(w/2).toFixed(1)} ${(w/2).toFixed(1)} 0 0 0 ${(x+w/2).toFixed(1)} ${(y+L).toFixed(1)} L ${(x+w/2).toFixed(1)} ${y.toFixed(1)} Z `;
      if(r()<.5)d+=`M ${x.toFixed(1)} ${(y+L+w*1.6).toFixed(1)} m -${(w*.35).toFixed(1)} 0 a ${(w*.35).toFixed(1)} ${(w*.45).toFixed(1)} 0 1 0 ${(w*.7).toFixed(1)} 0 a ${(w*.35).toFixed(1)} ${(w*.45).toFixed(1)} 0 1 0 -${(w*.7).toFixed(1)} 0 `}
    front.push(`<path d="${d}" fill="${fx.chrome?'#9aa0a6':o.c1}"/>`)}
  if(fx.wire){const y=tBot+70+(fx.drip?150:0);let d=`M ${tx0-40} ${y} `;for(let x=tx0-40;x<tx1+40;x+=26)d+=`Q ${x+13} ${y+(r()-.5)*10} ${x+26} ${y} `;
    let b='';for(let x=tx0;x<tx1;x+=110+r()*40){b+=`M ${x-16} ${y-14} L ${x-3} ${y-1} M ${x+3} ${y+1} L ${x+16} ${y+14} M ${x-9} ${y} a 9 5 0 1 0 18 0 a 9 5 0 1 0 -18 0 `}
    front.push(`<g fill="none" stroke="${o.c1}" stroke-linecap="round"><path d="${d}" stroke-width="7"/><path d="${d}" stroke-width="7" transform="translate(0 6)" opacity=".7"/><path d="${b}" stroke-width="6"/></g>`)}
  if(fx.scratch){for(let i=0;i<12;i++){const x0=tx0-60+r()*(tw+120),y0=tTop-60+r()*(fs+140),a=-0.5+r()*0.35,L=120+r()*420;let d=`M ${x0.toFixed(0)} ${y0.toFixed(0)}`;
      for(let k=1;k<=6;k++){d+=` L ${(x0+Math.cos(a)*L*k/6+(r()-.5)*10).toFixed(0)} ${(y0+Math.sin(a)*L*k/6+(r()-.5)*10).toFixed(0)}`}
      (i%3?cut:front).push(`<path d="${d}" stroke="${i%3?'#000':o.c2}" stroke-width="${(2+r()*5).toFixed(1)}" fill="none" stroke-linecap="round"/>`)}}
  if(fx.crack){for(let i=0;i<4;i++){let x=tx0+r()*tw,y=tTop-10,d=`M ${x.toFixed(0)} ${y.toFixed(0)}`;while(y<tBot+20){x+=(r()-.5)*60;y+=20+r()*40;d+=` L ${x.toFixed(0)} ${y.toFixed(0)}`}cut.push(`<path d="${d}" stroke="#000" stroke-width="${(5+r()*6).toFixed(0)}" fill="none" stroke-linejoin="bevel"/>`)}}
  if(fx.distress){let d='';for(let i=0;i<650;i++){const x=tx0-40+r()*(tw+80),y=tTop-40+r()*(fs+120),s=1+r()*r()*9;d+=`M ${x.toFixed(0)} ${y.toFixed(0)} m -${s.toFixed(1)} 0 a ${s.toFixed(1)} ${s.toFixed(1)} 0 1 0 ${(2*s).toFixed(1)} 0 a ${s.toFixed(1)} ${s.toFixed(1)} 0 1 0 -${(2*s).toFixed(1)} 0 `}cut.push(`<path d="${d}" fill="#000"/>`)}
  const subEl=o.sub?`<text x="${cx}" y="${(tBot+(fx.drip?230:fx.wire?40:80)+(fx.wire?110:0)).toFixed(0)}" font-family="'Bebas'" font-size="72" letter-spacing="14" fill="${o.c2}" text-anchor="middle">${esc(o.sub.slice(0,60))}</text>`:'';
  if(cut.length)defs.push(`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${cut.join('')}</mask>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${defs.join('')}</defs><g${cut.length?' mask="url(#m)"':''}>${back.join('')}${textEl}${front.join('')}${subEl}</g></svg>`}

/* ---------- maker: AI ---------- */
const STYLES=[['thorn','شوكي قبلي جوثيك: أشكال شوكية حادة متناظرة متل الأشواك والأجنحة، فروع منحنية لفوق، تفاصيل دقيقة كثيرة، طبقة شوك رمادي خفيف ورا، تدرّج لوني'],['gothic','جوثيك: خط قوطي، شبكة عنكبوت، أسلاك شائكة، جماجم'],['sport','رياضي: أرقام فرق، خطوط سرعة، شعارات نوادي، كتابة مائلة'],['grunge','خرابيش ستريت: رسم يدوي، خربشات، تكسير، نجوم'],['y2k','Y2K كروم: كروم لامع، نجوم، لهب، شبكات'],['minimal','بسيط: علامة صغيرة نظيفة أو كلمة وحدة']];
const SVG_RULES=`أنت مصمم جرافيك محترف لبراند ستريت وير سوري اسمه ZAKHM (زخم). الستايل: جوثيك ورياضي (خط قوطي/بلاك ليتر، خرابيش كثيرة، شبكات عنكبوت، نجوم، أسلاك شائكة، كروم، لهب، تشققات، أرقام رياضية).
قواعد ممنوعة تماماً: لا صليب بأي شكل (ولا زخرفة تشبه الصليب، ولا خط أفقي يقطع خط عمودي بالنص، ولا علامة + كبيرة)، لا المسيح ولا قديسين ولا ملائكة ولا أي رمز ديني لأي دين، لا نجمة خماسية شيطانية ولا 666 ولا رموز شيطانية، لا عُري، لا نسخ لشعارات براندات موجودة (Hellstar, Sp5der, Corteiz, Trapstar, Chrome Hearts وغيرها). التصميم أصلي 100%.
قواعد تقنية: أرجع كود SVG واحد فقط بدون أي شرح وبدون \`\`\`. استعمل viewBox بدون width/height. الخلفية شفافة (لا تضع مستطيل خلفية). عناصر مسموحة فقط: g, path, text, textPath, tspan, circle, ellipse, rect, line, polyline, polygon, defs, linearGradient, radialGradient, stop, mask, clipPath, pattern, filter (feTurbulence, feDisplacementMap, feGaussianBlur, feMorphology, feColorMatrix, feComposite, feMerge, feOffset, feFlood). ممنوع image وscript وأي رابط خارجي.
الخطوط المسموحة فقط (font-family): ${FONTS.map(F=>`'${F.f}' (${F.l})`).join('، ')}. للكتابة العربية استعمل 'Rakkas' أو 'Lalezar'.
اجعل التصميم غني بالتفاصيل ومتوازن وجاهز للطباعة (خطوط ليست أرق من 3 وحدات عند viewBox بعرض 1200)، وحجم الكود أقل من 50 ألف حرف.`;
const extractSvg=t=>{const m=String(t||'').match(/<svg[\s\S]*<\/svg>/i);if(!m)throw new Error('Claude ما رجّع تصميم SVG، جرّب مرة تانية');return m[0]};
let aiOut=[],aiSlog=[];
R.maker=()=>{const el=$('#v-maker'),p=P();
  el.innerHTML=`<div class="head"><div><h1>صانع التصاميم</h1><p>طلّع تصاميم جديدة بستايل زخم: جوثيك، رياضي، خرابيش. كلها أصلية، بدون صلبان أو رموز دينية.</p></div></div>
  <div class="grid mk">
    <div class="card grid" hidden style="gap:12px;align-content:start"><h3>تصميم بالذكاء الاصطناعي (Claude)</h3>
      
      <label>فكرتك<textarea id="aIdea" placeholder="مثال: جمجمة مكسورة جواتها شبكة عنكبوت، وكلمة ZAKHM بخط قوطي فوقها، وتحتها رقم 99 رياضي">${esc(mk.idea||'')}</textarea></label>
      <div class="fgrid"><label>الستايل<select id="aSt">${opts(STYLES.map(s=>[s[0],s[1].split(':')[0]]),mk.style||'thorn')}</select></label>
      <label>الكتابة جوّا التصميم<input id="aTx" value="${esc(mk.aiText??'ZAKHM')}" dir="auto"></label>
      <label>لون الكنزة<select id="aSh">${opts(p.shirtColors.map(c=>[c.c,c.n]),mk.shirt||p.shirtColors[0]?.c)}</select></label>
      <label>المكان<select id="aPl">${opts([['chest','صدر كامل'],['back','ظهر كامل'],['logo','شعار صغير عالصدر']],mk.pl||'chest')}</select></label></div>
      <div class="row small">ألوان التصميم: ${p.palette.map((c,i)=>`<label class="ck chipck"><input type="checkbox" data-ap="${i}" ${(mk.aiPal||[0,1,2]).includes(i)?'checked':''}><i class="dot" style="background:${esc(c.c)}"></i>${esc(c.n)}</label>`).join('')}</div>
      <div class="row"><button id="aGo" class="acc" hidden>صمّملي</button><button id="aSlog" class="ghost" hidden>أفكار عبارات</button></div>
      <div id="aSt2"></div><div id="aOut" class="dgrid"></div><div id="aSl"></div></div>
    <div class="card grid" style="gap:12px;align-content:start"><h3>مولّد زخم السريع</h3><p class="small mute" style="margin:0">بيشتغل فوراً بدون إنترنت: اختار الكتابة والخط والتأثيرات، واضغط 🎲 لتوزيع جديد.</p>
      <div class="chk big dark" id="gPrevBox"><img id="gPrev" alt="معاينة"></div>
      <div class="row small"><span>الخلفية:</span><button class="sw" style="background:#111" data-bg="dark" aria-label="غامق"></button><button class="sw" style="background:#f2f2ef" data-bg="light" aria-label="فاتح"></button><button class="sw chkbg" data-bg="chk" aria-label="شفاف"></button></div>
      <label>النوع<select id="gK">${opts(KINDS,mk.kind)}</select></label>
      <div class="row small">ألوان جاهزة: ${COMBOS.map((c,i)=>`<button class="sm ghost" data-cb="${i}"><i class="dot" style="background:linear-gradient(${c[1]},${c[2]})"></i>${c[0]}</button>`).join('')}</div>
      ${mk.kind==='thorn'?`<label>كثافة التفاصيل<input type="range" id="gDn" min="0.5" max="1.8" step="0.1" value="${mk.density}"></label>`:''}
      <div class="fgrid"><label>الكتابة<input id="gT" value="${esc(mk.text)}" dir="auto"></label><label>سطر صغير<input id="gS" value="${esc(mk.sub)}" dir="auto"></label>
      <label>الخط<select id="gF">${opts(FONTS.map(F=>[F.f,F.l]),mk.font)}</select></label><label>الشكل<select id="gL">${opts([['arch','مقوّس'],['straight','مستقيم'],['stack','سطور فوق بعض']],mk.layout)}</select></label>
      <label>اللون الأساسي<input type="color" id="gC1" value="${mk.c1}"></label><label>اللون التاني<input type="color" id="gC2" value="${mk.c2}"></label></div>
      <div class="row small">${p.palette.map(c=>`<button class="sw" style="background:${esc(c.c)}" data-gc="${esc(c.c)}" title="${esc(c.n)} — كبسة للأساسي، Shift للتاني" aria-label="${esc(c.n)}"></button>`).join('')}</div>
      <div class="chips">${FX.map(([k,n])=>`<label class="ck chipck"><input type="checkbox" data-fx="${k}" ${mk.fx[k]?'checked':''}>${n}</label>`).join('')}</div>
      <div class="row"><button id="gR" class="ghost">🎲 توزيع جديد</button><button id="gSave" class="acc">احفظ بالمكتبة</button></div></div>
  </div>`;
  // generator
  const draw=async()=>{await document.fonts.load(`80px '${mk.font}'`).catch(()=>{});$('#gPrev').src=URL.createObjectURL(new Blob([await embedFonts(genSvg(mk))],{type:'image/svg+xml'}))};
  const rd=()=>{mk.text=$('#gT').value;mk.sub=$('#gS').value;mk.font=$('#gF').value;mk.layout=$('#gL').value;mk.c1=$('#gC1').value;mk.c2=$('#gC2').value;$$('[data-fx]').forEach(c=>mk.fx[c.dataset.fx]=c.checked);draw()};
  ['gT','gS'].forEach(id=>$('#'+id).oninput=()=>{clearTimeout(rd.t);rd.t=setTimeout(rd,250)});['gF','gL','gC1','gC2'].forEach(id=>$('#'+id).onchange=rd);$('#gC1').oninput=rd;$('#gC2').oninput=rd;
  $$('[data-fx]').forEach(c=>c.onchange=rd);
  $('#gK').onchange=e=>{mk.kind=e.target.value;if(mk.kind==='metal'&&!['MetalMania','Pirata','Unifraktur','Grenze','Nosifer'].includes(mk.font))mk.font='MetalMania';R.maker()};
  $('#gDn')?.addEventListener('input',e=>{mk.density=+e.target.value;clearTimeout(rd.t);rd.t=setTimeout(draw,200)});
  $$('[data-cb]').forEach(b=>b.onclick=()=>{const c=COMBOS[+b.dataset.cb];mk.c1=c[1];mk.c2=c[2];$('#gC1').value=c[1];$('#gC2').value=c[2];draw()});$('#gR').onclick=()=>{mk.seed=Math.floor(Math.random()*1e6);draw()};
  $$('[data-gc]').forEach(b=>b.onclick=e=>{$(e.shiftKey?'#gC2':'#gC1').value=b.dataset.gc;rd()});
  $$('[data-bg]').forEach(b=>b.onclick=()=>{$('#gPrevBox').className='chk big '+(b.dataset.bg==='chk'?'':b.dataset.bg)});
  $('#gSave').onclick=async()=>{const b=$('#gSave');b.disabled=true;try{await document.fonts.load(`80px '${mk.font}'`);const svg=await autoCrop(genSvg(mk));const d=await addSvgDesign(svg,(mk.kind==='thorn'?'Thorn':mk.kind==='spider'?'Spider':(mk.text||'ZAKHM'))+' — '+(KINDS.find(k=>k[0]===mk.kind)[1]),'maker');toast('انحفظ «'+d.name+'» بالمكتبة');nav()}catch(e){toast(e.message)}finally{b.disabled=false}};
  draw();
  // AI
  const aread=()=>{mk.idea=$('#aIdea').value;mk.style=$('#aSt').value;mk.aiText=$('#aTx').value;mk.shirt=$('#aSh').value;mk.pl=$('#aPl').value;mk.aiPal=$$('[data-ap]:checked').map(c=>+c.dataset.ap)};
  el.querySelectorAll('#aIdea,#aSt,#aTx,#aSh,#aPl,[data-ap]').forEach(i=>i.addEventListener('change',aread));
  $('#aGo').onclick=async()=>{aread();const b=$('#aGo'),st=$('#aSt2');b.disabled=true;st.innerHTML=busy('Claude عم يصمّم… (بياخد دقيقة تقريباً)');
    const pal=mk.aiPal.map(i=>p.palette[i]).filter(Boolean),sh=p.shirtColors.find(c=>c.c===mk.shirt);
    const q=`${SVG_RULES}
المطلوب: تصميم ${({chest:'لصدر الكنزة (عرض الطباعة حوالي 28 سم)',back:'لظهر الكنزة كامل (حوالي 32 سم عرض، ممكن يكون طولي)',logo:'شعار صغير على يسار الصدر (حوالي 9 سم): بسيط وواضح بدون تفاصيل دقيقة'})[mk.pl]}.
الستايل: ${STYLES.find(s=>s[0]===mk.style)[1]}.
${mk.aiText?`الكتابة المطلوبة: "${mk.aiText}"`:'بدون كتابة أو بكتابة ZAKHM صغيرة فقط.'}
فكرة الزبون: ${mk.idea||'اقترح فكرة قوية جديدة تناسب الستايل.'}
الألوان المسموحة: ${pal.map(c=>c.n+' '+c.c).join('، ')||'أسود وأبيض وأحمر'}. الكنزة لونها ${sh?.n||''} (${mk.shirt}) فخلي التصميم واضح عليها (لا تستعمل نفس لون الكنزة كلون أساسي).`;
    let n=0;try{const t=await ask(q,{tier:'complex',onText:({text})=>{if(++n%25===0)st.innerHTML=busy('عم يرسم… '+text.length+' حرف')}});
      const svg=await autoCrop(cleanSvg(extractSvg(t)));aiOut.unshift({svg,name:(mk.aiText||'تصميم')+' — '+STYLES.find(s=>s[0]===mk.style)[1].split(':')[0]});aiOut=aiOut.slice(0,6);st.innerHTML='';showAI()}
    catch(e){st.innerHTML=`<p class="neg">${esc(e.message)}</p>`}finally{b.disabled=false}};
  $('#aSlog').onclick=async()=>{aread();const st=$('#aSl');st.innerHTML=busy('عم فكّر بعبارات…');
    try{const r=await ask(`اقترح 10 عبارات قصيرة أصلية لطباعة على كنزات براند ستريت وير سوري اسمه ZAKHM (زخم) بستايل ${STYLES.find(s=>s[0]===mk.style)[1]}. ${mk.idea?'الفكرة: '+mk.idea:''}
نص إنكليزي قوي وقصير، ومعه ترجمة أو مقابل عربي بلهجة شامية حلوة. بدون أي محتوى ديني أو صلبان أو شيطاني. أرجع JSON فقط: {"items":[{"en":"","ar":"","why":"جملة قصيرة ليش بتنفع"}]}`,{json:true,tier:'default'});
      aiSlog=(r.items||[]).slice(0,10);st.innerHTML=`<h4>أفكار عبارات</h4><ul class="list">${aiSlog.map((s,i)=>`<li><b dir="ltr">${esc(s.en)}</b> · ${esc(s.ar)} <span class="small mute">${esc(s.why||'')}</span> <button class="sm ghost" data-us="${i}">استعملها</button></li>`).join('')}</ul>`;
      st.querySelectorAll('[data-us]').forEach(b=>b.onclick=()=>{const s=aiSlog[+b.dataset.us];$('#aTx').value=s.en;$('#gT').value=s.en;aread();rd();toast('حطيتها بالكتابة')})}
    catch(e){st.innerHTML=`<p class="neg">${esc(e.message)}</p>`}};
  showAI()};
async function showAI(){const box=$('#aOut');if(!box)return;box.innerHTML=aiOut.map((o,i)=>`<div class="dcard"><div class="chk dark"><img data-ai="${i}" alt="${esc(o.name)}"></div><div class="dmeta"><b>${esc(o.name)}</b><div class="row"><button class="sm acc" data-as="${i}">احفظ</button><button class="sm ghost" data-at="${i}">جرّبه عالكنزة</button><button class="sm ghost" data-ax="${i}">شيل</button></div></div></div>`).join('');
  for(const im of box.querySelectorAll('[data-ai]'))im.src=URL.createObjectURL(new Blob([await embedFonts(aiOut[+im.dataset.ai].svg)],{type:'image/svg+xml'}));
  const save=async i=>{const o=aiOut[i];if(o.saved)return D.designs[o.saved];const d=await addSvgDesign(o.svg,o.name,'ai');o.saved=d.id;return d};
  box.querySelectorAll('[data-as]').forEach(b=>b.onclick=async()=>{try{const d=await save(+b.dataset.as);toast('انحفظ «'+d.name+'»');b.disabled=true}catch(e){toast(e.message)}});
  box.querySelectorAll('[data-at]').forEach(b=>b.onclick=async()=>{try{const d=await save(+b.dataset.at);studio.place[studio.side]={...(studio.place[studio.side]||{}),did:d.id};studio.dirty=true;go('studio')}catch(e){toast(e.message)}});
  box.querySelectorAll('[data-ax]').forEach(b=>b.onclick=()=>{aiOut.splice(+b.dataset.ax,1);showAI()})}

/* ---------- studio: 3D tee + print files ---------- */
const SIDES=[['front','قدّام'],['back','ورا'],['sleeveL','الكم اليسار'],['sleeveR','الكم اليمين']],sideName=s=>SIDES.find(x=>x[0]===s)?.[1]||s,isSleeve=s=>s==='sleeveL'||s==='sleeveR';
const SLV=[['على الكم',{w:8,y:6,x:1.5,rot:0}],['طولي على طول الكم',{w:14,y:7.5,x:1,rot:0}],['شعار صغير',{w:5,y:7,x:2.5,rot:0}],['ملفوف عالكم كله',{w:15,y:8,x:0,rot:0}]];
const PRESETS={sleeveL:SLV,sleeveR:SLV,front:[['صدر كامل',{w:28,y:8,x:0}],['شعار يسار الصدر',{w:9,y:7,x:9}],['وسط الصدر صغير',{w:12,y:7,x:0}]],back:[['ظهر كامل',{w:32,y:7,x:0}],['أعلى الظهر',{w:28,y:4,x:0}],['تحت الياقة',{w:8,y:2.5,x:0}]]};
const studio={side:'front',color:null,place:{front:{did:'',w:28,y:8,x:0,rot:0},back:{did:'',w:32,y:7,x:0,rot:0},sleeveL:{did:'',w:8,y:6,x:1.5,rot:0},sleeveR:{did:'',w:8,y:6,x:1.5,rot:0}},guides:false,auto:false,tee:null,dirty:true,note:'',ptype:null,mockId:null,shape:{fit:'compression',sleeve:'short',neck:'crew'},trim:{panel:'',stitch:''},model:'none',scene:'studio',light:'soft'};
const FITN={compression:'كومبريشن (ضيقة عالجسم)',athletic:'رياضية (سليم فِت)',regular:'عادية (مريحة)'},SLVN={short:'نص كم',mid:'كم لنص الإيد',long:'كم طويل',none:'بدون أكمام (تانك)'},NECKN={crew:'ياقة مدوّرة',mock:'ياقة عالية (موك)'};
const SLMAX={short:15,mid:26,long:48,none:0};
const prodName=()=>`كنزة ${({compression:'كومبريشن',athletic:'رياضية',regular:'عادية'})[studio.shape.fit]} · ${SLVN[studio.shape.sleeve]} · ${NECKN[studio.shape.neck]}`;
function pushLook(){const t=studio.tee;if(!t)return;t.setShape(studio.shape);t.setTrim(studio.trim);t.setModel(studio.model);t.setScene(studio.scene);t.setLight(studio.light)}
let teeMod=null;
async function teeImage(d,wCm){if(!d)return null;const pxW=Math.min(2048,Math.max(256,Math.round(wCm*25.6*1.6)));
  if(d.kind==='svg')return await svgImage(d.svg,pxW,pxW*aspectOf(d));return await loadImg(await designURL(d))}
async function pushTee(){const t=studio.tee;if(!t)return;t.setColor(studio.color||P().shirtColors[0]?.c||'#111');
  for(const s of SIDES.map(x=>x[0])){const pl=studio.place[s],d=D.designs[pl.did];
    try{t.setDesign(s,d?{img:await teeImage(d,pl.w),w:pl.w,h:pl.w*aspectOf(d),x:pl.x,y:pl.y,rot:pl.rot}:null)}catch(e){console.warn(e)}}}
function specHTML(){const pl=studio.place[studio.side],d=D.designs[pl.did],h=d?pl.w*aspectOf(d):0,eff=d&&d.kind==='img'?Math.round(d.w/(pl.w/2.54)):null;
  return `${d?`الطبعة: <b>${pl.w} × ${h.toFixed(1)} سم</b> · ملف الطباعة: <b dir="ltr">${Math.round(pl.w*PXCM)} × ${Math.round(h*PXCM)} px</b> @300DPI
      ${eff!=null?`<br>دقة صورتك بهالحجم: <b class="${eff<150?'neg':eff<240?'warn':'ok'}">${eff} DPI</b> ${eff<240?'— قليلة، رح كبّرها وحسّنها لحالها بالتصدير، أو استعمل «أدوات ← رفع الدقة» أو «فيكتور».':'✓'}`:'<br>فيكتور: دقة كاملة بأي حجم ✓'}
      ${h>45||pl.w>36?'<br><span class="warn">انتبه: أكبر من مساحة الطباعة العادية (A3 تقريباً 30×42 سم).</span>':''}`:'<span class="mute">اختار تصميم.</span>'}`}
R.studio=()=>{const el=$('#v-studio'),p=P();studio.color??=p.shirtColors[0]?.c||'#111111';studio.ptype??=p.printType;
  const s=studio.side,pl=studio.place[s],d=D.designs[pl.did],h=d?pl.w*aspectOf(d):0,ds=designs();
  const eff=d&&d.kind==='img'?Math.round(d.w/(pl.w/2.54)):null;
  if(!el.querySelector('#tee3d')){el.innerHTML=`<div class="head"><div><h1>الكنزة 3D</h1><p>حرّك الكنزة بالماوس بكل الاتجاهات (اسحب للّف، والعجلة للتقريب). إذا عجبتك، طلّع ملف الطباعة.</p></div></div>
    <div class="studio"><div class="stage"><div id="tee3d"></div><div class="stg-bar"><button class="sm ghost" data-v="front">قدّام</button><button class="sm ghost" data-v="back">ورا</button><button class="sm ghost" data-v="sleeveL">الكم اليسار</button><button class="sm ghost" data-v="sleeveR">الكم اليمين</button>
      <select id="sModel" class="sm" aria-label="الموديل"><option value="none">بدون موديل</option><option value="grey">مانيكان عضلي رمادي</option><option value="skin">مانيكان عضلي بلون البشرة</option></select><select id="sScene" class="sm" aria-label="المكان"><option value="studio">استوديو</option><option value="room">غرفة قياس</option><option value="black">خلفية سودا</option><option value="white">خلفية بيضا</option></select><select id="sLight" class="sm" aria-label="الإضاءة"><option value="soft">إضاءة ناعمة</option><option value="dramatic">إضاءة درامية</option><option value="warm">إضاءة دافية</option><option value="flat">بدون إضاءة (ألوان حقيقية)</option></select><button class="sm ghost" data-v="full">الجسم كامل</button><label class="ck small"><input type="checkbox" id="sAuto"> لف لحاله</label><label class="ck small"><input type="checkbox" id="sGd"> حدود الطباعة</label><button class="sm ghost" id="sShot">صورة موكاب</button></div><div id="teeMsg" class="small mute"></div></div>
    <div class="panel" id="sPanel"></div></div>`;
    initTee()}
  $('#sPanel').innerHTML=`<div class="grid" style="gap:12px">
    <div><p class="lbl">لون الكنزة</p><div class="row">${p.shirtColors.map(c=>`<button class="sw lg ${c.c===studio.color?'on':''}" style="background:${esc(c.c)}" data-col="${esc(c.c)}" title="${esc(c.n)}" aria-label="${esc(c.n)}"></button>`).join('')}<input type="color" id="sCol" value="${esc(studio.color)}" aria-label="لون تاني"></div></div>
    <details class="cut" open><summary><b>قصّة الكنزة</b></summary><div class="grid" style="gap:8px;margin-top:8px">
      <label>القصّة<select id="shFit">${opts(Object.entries(FITN),studio.shape.fit)}</select></label>
      <label>الأكمام<select id="shSlv">${opts(Object.entries(SLVN),studio.shape.sleeve)}</select></label>
      <label>الياقة<select id="shNeck">${opts(Object.entries(NECKN),studio.shape.neck)}</select></label>
      <div class="row"><label class="ck small"><input type="checkbox" id="trP" ${studio.trim.panel?'checked':''}> جوانب بلون تاني</label>${studio.trim.panel?`<input type="color" id="trPc" value="${esc(studio.trim.panel)}" aria-label="لون الجوانب">`:''}</div>
      <div class="row"><label class="ck small"><input type="checkbox" id="trS" ${studio.trim.stitch?'checked':''}> خياطة ملوّنة</label>${studio.trim.stitch?`<input type="color" id="trSc" value="${esc(studio.trim.stitch)}" aria-label="لون الخياطة">`:''}</div>
    </div></details>
    <div class="seg seg4">${SIDES.map(([k,n])=>`<button class="${s===k?'on':''}" data-side="${k}">${n}${studio.place[k].did?' ●':''}</button>`).join('')}</div>
    <label>التصميم (${sideName(s)})<select id="sD"><option value="">— بدون —</option>${opts(ds.map(x=>[x.id,x.name]),pl.did)}</select></label>
    ${ds.length?'':'<p class="small mute">المكتبة فاضية. <a href="#maker">اعمل تصميم</a> أو <a href="#designs">ارفع واحد</a>.</p>'}
    <div class="row">${PRESETS[s].map(([n],i)=>`<button class="sm ghost" data-pre="${i}">${n}</button>`).join('')}</div>
    ${isSleeve(s)&&studio.shape.sleeve==='none'?`<p class="warn small" style="margin:0">الكنزة هلق بدون أكمام، فطبعة الكم ما رح تبيّن. غيّر «الأكمام» من «قصّة الكنزة».</p>`:''}
    ${isSleeve(s)?`<p class="small mute" style="margin:0">طبعة الكم بتلف فوق طيّة الكم: قسم منها بيبيّن من قدّام والباقي من ورا. «الإزاحة» بتحركها لقدّام أو لورا.</p>`:''}
    <label>${isSleeve(s)?'الطول على الكم':'العرض'}: <b id="vW">${pl.w} سم</b><input type="range" id="sW" min="${isSleeve(s)?2:4}" max="${isSleeve(s)?18:40}" step="0.5" value="${pl.w}"></label>
    <label>${isSleeve(s)?'البعد عن خياطة الكتف':'البعد عن الياقة'}: <b id="vY">${pl.y} سم</b><input type="range" id="sY" min="0" max="${isSleeve(s)?SLMAX[studio.shape.sleeve]||15:40}" step="0.5" value="${pl.y}"></label>
    <label>${isSleeve(s)?'الإزاحة (+ لقدّام، − لورا)':'يمين/يسار عن النص'}: <b id="vX">${pl.x} سم</b><input type="range" id="sX" min="${isSleeve(s)?-8:-16}" max="${isSleeve(s)?8:16}" step="0.5" value="${pl.x}"></label>
    <label>دوران: <b id="vR">${pl.rot}°</b><input type="range" id="sR" min="-30" max="30" step="1" value="${pl.rot}"></label>
    <div class="spec" id="sSpec">${specHTML()}</div>
    <h3 style="margin-top:6px">ملف الطباعة</h3>
    <label>نوع الطباعة<select id="sPT">${opts(['DTF','سلك سكرين','DTG','تطريز','سبلميشن'],studio.ptype)}</select></label>
    <div class="grid" style="gap:8px">
      <button class="acc" id="xPng" ${d?'':'disabled'}>PNG شفاف 300DPI (${sideName(s)})</button>
      <button class="ghost" id="xPdf" ${d?'':'disabled'}>PDF بالمقاس الحقيقي</button>
      ${d?.kind==='svg'?'<button class="ghost" id="xSvg">SVG فيكتور</button>':''}
      <button id="xSpec" ${SIDES.some(([k])=>studio.place[k].did)?'':'disabled'}>ورقة مواصفات للمطبعة (PDF)</button></div>
    <label>ملاحظات للمطبعة<textarea id="sNote" placeholder="مثال: الطباعة DTF، لون الأحمر Pantone 186C، 50 قطعة">${esc(studio.note)}</textarea></label>
    <div class="row"><button class="sm ghost" id="sSave">احفظ الموكاب</button>${Object.keys(D.mocks).length?`<select id="sLoad" aria-label="موكابات محفوظة"><option value="">موكابات محفوظة…</option>${opts(Object.values(D.mocks).map(m=>[m.id,m.name]))}</select>`:''}</div>
    <div id="xSt"></div></div>`;
  bindStudio();if(studio.dirty){studio.dirty=false;pushTee()}};
async function initTee(){const msg=$('#teeMsg');msg.textContent='عم حمّل الكنزة…';
  try{await lib(DELA);teeMod??=await import('./tee3d.js');studio.tee?.dispose?.();studio.tee=teeMod.createTee($('#tee3d'));msg.textContent='';studio.tee.setGuides(studio.guides);studio.tee.setAuto(studio.auto);pushLook();await pushTee()}
  catch(e){console.error(e);msg.textContent='ما قدرت شغّل الـ3D على هالجهاز: '+e.message}
  $$('.stg-bar [data-v]').forEach(b=>b.onclick=()=>studio.tee?.view(b.dataset.v));
  for(const[id,k,f]of[['sModel','model','setModel'],['sScene','scene','setScene'],['sLight','light','setLight']]){const e=$('#'+id);e.value=studio[k];e.onchange=()=>{studio[k]=e.value;studio.tee?.[f](e.value)}}
  $('#sAuto').checked=studio.auto;$('#sAuto').onchange=e=>{studio.auto=e.target.checked;studio.tee?.setAuto(studio.auto)};
  $('#sGd').checked=studio.guides;$('#sGd').onchange=e=>{studio.guides=e.target.checked;studio.tee?.setGuides(studio.guides)};
  $('#sShot').onclick=async()=>{if(!studio.tee)return;const u=studio.tee.snapshot(studio.side,1600,1800);await saveFile(`zakhm-mockup-${studio.side}.png`,await (await fetch(u)).blob())}}
function bindStudio(){const s=studio.side,pl=studio.place[s];
  const upd=(full)=>{const d=D.designs[pl.did];if(full){studio.dirty=true;R.studio();return}
    $('#vW').textContent=pl.w+' سم';$('#vY').textContent=pl.y+' سم';$('#vX').textContent=pl.x+' سم';$('#vR').textContent=pl.rot+'°';
    clearTimeout(upd.t);upd.t=setTimeout(async()=>{if(!studio.tee)return;studio.tee.setDesign(s,d?{img:await teeImage(d,pl.w),w:pl.w,h:pl.w*aspectOf(d),x:pl.x,y:pl.y,rot:pl.rot}:null)},60);
    $('#sSpec').innerHTML=specHTML()};
  $$('#sPanel [data-col]').forEach(b=>b.onclick=()=>{studio.color=b.dataset.col;studio.tee?.setColor(studio.color);R.studio()});
  $('#sCol').onchange=e=>{studio.color=e.target.value;studio.tee?.setColor(studio.color);R.studio()};
  const shp=(k,v)=>{studio.shape[k]=v;studio.tee?.setShape(studio.shape);const mx=SLMAX[studio.shape.sleeve];for(const q of['sleeveL','sleeveR'])if(mx&&studio.place[q].y>mx)studio.place[q].y=mx;R.studio()};
  $('#shFit').onchange=e=>shp('fit',e.target.value);$('#shSlv').onchange=e=>shp('sleeve',e.target.value);$('#shNeck').onchange=e=>shp('neck',e.target.value);
  const trm=()=>{studio.tee?.setTrim(studio.trim)};
  $('#trP').onchange=e=>{studio.trim.panel=e.target.checked?'#b3121f':'';trm();R.studio()};$('#trS').onchange=e=>{studio.trim.stitch=e.target.checked?'#ff3344':'';trm();R.studio()};
  $('#trPc')?.addEventListener('input',e=>{studio.trim.panel=e.target.value;trm()});$('#trSc')?.addEventListener('input',e=>{studio.trim.stitch=e.target.value;trm()});
  $$('#sPanel [data-side]').forEach(b=>b.onclick=()=>{studio.side=b.dataset.side;studio.tee?.view(studio.side);R.studio()});
  $('#sD').onchange=e=>{pl.did=e.target.value;const d=D.designs[pl.did],mx=isSleeve(s)?14:42;if(d&&pl.w*aspectOf(d)>mx)pl.w=Math.max(2,Math.floor(mx/aspectOf(d)));upd(true)};
  $$('#sPanel [data-pre]').forEach(b=>b.onclick=()=>{Object.assign(pl,PRESETS[s][+b.dataset.pre][1]);upd(true)});
  [['sW','w'],['sY','y'],['sX','x'],['sR','rot']].forEach(([id,k])=>$('#'+id).oninput=e=>{pl[k]=+e.target.value;upd()});
  $('#sPT').onchange=e=>studio.ptype=e.target.value;$('#sNote').oninput=e=>studio.note=e.target.value;
  $('#xPng')?.addEventListener('click',()=>exportPrint('png'));$('#xPdf')?.addEventListener('click',()=>exportPrint('pdf'));$('#xSvg')?.addEventListener('click',()=>exportPrint('svg'));$('#xSpec')?.addEventListener('click',specSheet);
  $('#sSave').onclick=async()=>{const n=await modal('احفظ الموكاب',`<input id="mkN" value="${esc(D.designs[studio.place.front.did]?.name||'موكاب')}">`,[['حفظ',()=>$('#mkN').value.trim()||false,'acc'],['إلغاء',null,'ghost']]);if(!n)return;
    const id=studio.mockId||uid();studio.mockId=id;put('mocks',id,{id,name:n,color:studio.color,place:JSON.parse(JSON.stringify(studio.place)),note:studio.note,ptype:studio.ptype,shape:{...studio.shape},trim:{...studio.trim}});toast('انحفظ الموكاب');R.studio()};
  $('#sLoad')?.addEventListener('change',e=>{const m=D.mocks[e.target.value];if(!m)return;Object.assign(studio,{color:m.color,place:{...JSON.parse(JSON.stringify(studio.place)),...JSON.parse(JSON.stringify(m.place))},note:m.note||'',ptype:m.ptype||studio.ptype,mockId:m.id,dirty:true,shape:{...studio.shape,...(m.shape||{})},trim:{panel:'',stitch:'',...(m.trim||{})}});pushLook();R.studio()})}

// render the artwork at exact print size (transparent), upscaling rasters
async function printCanvas(side){const pl=studio.place[side],d=D.designs[pl.did];if(!d)throw new Error('ما في تصميم');
  const w=Math.round(pl.w*PXCM),h=Math.round(pl.w*aspectOf(d)*PXCM);let c;
  if(d.kind==='svg'){const im=await svgImage(d.svg,w,h);c=cv(w,h);c.getContext('2d').drawImage(im,0,0,w,h)}
  else{const im=await loadImg(await designURL(d));c=im.naturalWidth>=w?(()=>{const k=cv(w,h),x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);return k})():sharpen(upscale(im,w,h),w/im.naturalWidth>3?0.65:0.4)}
  if(pl.rot){const a=pl.rot*Math.PI/180,W2=Math.ceil(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a))),H2=Math.ceil(Math.abs(w*Math.sin(a))+Math.abs(h*Math.cos(a))),r=cv(W2,H2),x=r.getContext('2d');
    x.translate(W2/2,H2/2);x.rotate(a);x.drawImage(c,-w/2,-h/2);c=r}
  return {c,d,pl,wCm:c.width/PXCM,hCm:c.height/PXCM}}
const fileBase=(d,side)=>`ZAKHM-${(d.name||'').replace(/[^A-Za-z0-9 _-]+/g,' ').trim().replace(/\s+/g,'-').slice(0,30)||'design-'+d.id.slice(-4)}-${{front:'front',back:'back',sleeveL:'sleeve-left',sleeveR:'sleeve-right'}[side]||side}`;
async function exportPrint(kind){const st=$('#xSt'),side=studio.side;st.innerHTML=busy('عم جهّز ملف الطباعة…');await new Promise(r=>setTimeout(r,30));
  try{if(kind==='svg'){const d=D.designs[studio.place[side].did],pl=studio.place[side],h=pl.w*aspectOf(d);
      const s=(await embedFonts(d.svg)).replace(/<svg\b([^>]*)>/,(m,a)=>`<svg${a.replace(/\s(width|height)\s*=\s*["'][^"']*["']/g,'')} width="${pl.w}cm" height="${h.toFixed(2)}cm">`);
      await saveFile(fileBase(d,side)+'.svg',new Blob([s],{type:'image/svg+xml'}));st.innerHTML='';return}
    const{c,d,wCm,hCm}=await printCanvas(side);
    if(kind==='png'){await saveFile(`${fileBase(d,side)}-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm-300dpi.png`,await pngWithDpi(await canvasBlob(c),DPI))}
    else{await lib(JSPDF);const{jsPDF}=window.jspdf;const wmm=wCm*10,hmm=hCm*10,pdf=new jsPDF({orientation:wmm>hmm?'l':'p',unit:'mm',format:[wmm,hmm],compress:true});
      pdf.addImage(c.toDataURL('image/png'),'PNG',0,0,wmm,hmm,undefined,'SLOW');await saveFile(`${fileBase(d,side)}-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm.pdf`,pdf.output('blob'))}
    st.innerHTML=`<p class="ok small">جاهز: ${c.width}×${c.height} بكسل = ${wCm.toFixed(1)}×${hCm.toFixed(1)} سم بدقة 300DPI، خلفية شفافة.</p>`}
  catch(e){console.error(e);st.innerHTML=`<p class="neg">${esc(e.message)}</p>`}}
async function specSheet(){const st=$('#xSt'),p=P();st.innerHTML=busy('عم جهّز ورقة المواصفات…');
  try{await Promise.all([lib(H2C),lib(JSPDF)]);const t=studio.tee,shots={front:t?.snapshot('front',700,780),back:t?.snapshot('back',700,780)};if(t&&(studio.place.sleeveL.did||studio.place.sleeveR.did))shots.sleeve=t.snapshot(studio.place.sleeveL.did?'sleeveL':'sleeveR',700,780);if(t)t.view(studio.side);
    const sc=p.shirtColors.find(c=>c.c===studio.color),sides=[];
    for(const s of SIDES.map(x=>x[0])){const pl=studio.place[s],d=D.designs[pl.did];if(!d)continue;const h=pl.w*aspectOf(d);
      let prev;{const W=640,H=Math.round(W*aspectOf(d)),im=d.kind==='svg'?await svgImage(d.svg,W,H):await loadImg(await designURL(d)),c=cv(W,H);c.getContext('2d').drawImage(im,0,0,W,H);prev=c.toDataURL('image/png')}
      const cols=d.colors?.length?d.colors:(d.kind==='svg'?svgColors(d.svg):[]);sides.push({s,pl,d,h,prev,cols,eff:d.kind==='img'?Math.round(d.w/(pl.w/2.54)):null})}
    const host=document.createElement('div');host.className='lhost';document.body.appendChild(host);
    host.innerHTML=`<div class="sheet" dir="rtl"><div class="sh-top"><div class="sh-brand">${esc(p.brand)}</div><div><b>ورقة مواصفات طباعة</b><br><span>${esc(fmtD(today()))}</span></div></div>
      <div class="sh-row"><div class="sh-shots">${['front','back','sleeve'].map(s=>shots[s]?`<figure><img src="${shots[s]}"><figcaption>${s==='sleeve'?'الكم':sideName(s)}</figcaption></figure>`:'').join('')}</div>
      <table class="sh-t"><tr><th>المنتج</th><td>${esc(prodName())}</td></tr>${studio.trim.panel?`<tr><th>الجوانب</th><td><i class="dot" style="background:${esc(studio.trim.panel)}"></i> <span dir="ltr">${esc(studio.trim.panel)}</span></td></tr>`:''}${studio.trim.stitch?`<tr><th>لون الخياطة</th><td><i class="dot" style="background:${esc(studio.trim.stitch)}"></i> <span dir="ltr">${esc(studio.trim.stitch)}</span></td></tr>`:''}<tr><th>لون الكنزة</th><td><i class="dot" style="background:${esc(studio.color)}"></i> ${esc(sc?.n||'')} <span dir="ltr">${esc(studio.color)}</span></td></tr>
        <tr><th>نوع الطباعة</th><td>${esc(studio.ptype)}</td></tr><tr><th>الدقة</th><td>300 DPI · خلفية شفافة</td></tr></table></div>
      ${sides.map(x=>`<div class="sh-side"><div class="chk sh-art" style="background:${esc(studio.color)}"><img src="${x.prev}"></div><div><h3>${({front:'الطبعة الأمامية',back:'الطبعة الخلفية',sleeveL:'طبعة الكم اليسار (يسار اللابس)',sleeveR:'طبعة الكم اليمين (يمين اللابس)'})[x.s]} — ${esc(x.d.name)}</h3>
        <table class="sh-t"><tr><th>الحجم</th><td><b>${x.pl.w} × ${x.h.toFixed(1)} سم</b></td></tr><tr>${isSleeve(x.s)?`<th>على الكم</th><td>مركز الطبعة على بعد ${x.pl.y} سم من خياطة الكتف، على طول الكم (العرض ${x.pl.w} سم بيمشي مع طول الكم)</td>`:`<th>البعد عن الياقة</th><td>${x.pl.y} سم (من خياطة الياقة لأعلى الطبعة)</td>`}</tr>
        <tr><th>الموضع</th><td>${isSleeve(x.s)?(x.pl.x?`مزاحة ${Math.abs(x.pl.x)} سم ${x.pl.x>0?'لقدّام':'لورا'} عن طيّة الكم`:'بنص طيّة الكم (نصها قدّام ونصها ورا)')+(x.pl.rot?` · دوران ${x.pl.rot}°`:''):x.pl.x?`${Math.abs(x.pl.x)} سم ${x.pl.x>0?(x.s==='front'?'لجهة يسار اللابس':'لجهة يمين اللابس'):(x.s==='front'?'لجهة يمين اللابس':'لجهة يسار اللابس')} عن المنتصف`+(x.pl.rot?` · دوران ${x.pl.rot}°`:''):'بالمنتصف'+(x.pl.rot?` · دوران ${x.pl.rot}°`:'')}</td></tr>
        <tr><th>الملف</th><td dir="ltr">${esc(fileBase(x.d,x.s))}.png — ${Math.round(x.pl.w*PXCM)}×${Math.round(x.h*PXCM)} px</td></tr>
        ${x.eff!=null?`<tr><th>دقة الأصل</th><td>${x.eff} DPI ${x.eff<240?'(تكبّرت وتحسّنت بالتصدير)':''}</td></tr>`:'<tr><th>النوع</th><td>فيكتور</td></tr>'}</table>
        <div class="sh-cols">${x.cols.slice(0,8).map(c=>{const rgb=hexRgb(c),k=cmyk(rgb);return `<div><i style="background:${c}"></i><b dir="ltr">${c.toUpperCase()}</b><span dir="ltr">RGB ${rgb.join(',')}</span><span dir="ltr">CMYK ${k.join(',')}</span></div>`}).join('')}</div></div></div>`).join('')}
      ${studio.note?`<div class="sh-note"><b>ملاحظات:</b> ${esc(studio.note)}</div>`:''}<div class="sh-foot">ألوان CMYK تقريبية. اطلب عيّنة قبل الكمية.</div></div>`;
    await Promise.all([...host.querySelectorAll('img')].map(im=>im.complete?0:new Promise(r=>{im.onload=im.onerror=r})));
    const c=await snap(host.firstElementChild,2);host.remove();const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
    const k=Math.min(200/c.width,287/c.height);pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',(210-c.width*k)/2,5,c.width*k,c.height*k);
    await saveFile(`ZAKHM-spec-${today()}.pdf`,pdf.output('blob'));st.innerHTML='<p class="ok small">انحفظت ورقة المواصفات. ابعتها للمطبعة مع ملفات الـPNG.</p>'}
  catch(e){console.error(e);st.innerHTML=`<p class="neg">${esc(e.message)}</p>`}}
