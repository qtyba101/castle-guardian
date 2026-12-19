/* ZAKHM — procedural gothic generators: thorn tribal back pieces, spiked metal lettering, spider emblems.
   Shapes are built so that no horizontal bar crosses the vertical spine (no cross forms). */
'use strict';
const bez=(p0,p1,p2,n)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,a=(1-t)*(1-t),b=2*(1-t)*t,c=t*t;o.push([a*p0[0]+b*p1[0]+c*p2[0],a*p0[1]+b*p1[1]+c*p2[1]])}return o};
const f1=v=>v.toFixed(1);
// tapered thorny stroke along a centerline → closed path
function thorn(pts,w0,r,spk=0.3,{blunt=0.6,bothSides=true,spLen=1.4,serr=0.35}={}){const n=pts.length,L=[],R=[];
  for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;const nx=-ty,ny=tx;
    const t=i/(n-1),w=w0*Math.pow(1-t,0.85)+blunt*(1-t),[x,y]=pts[i];
    L.push([x+nx*w/2,y+ny*w/2]);R.push([x-nx*w/2,y-ny*w/2]);
    if(i>0&&i<n-2&&r()<serr&&w>5){const sd=r()<.5?1:-1,len=w*(0.35+r()*0.5);(sd>0?L:R).push([x+nx*sd*(w/2+len)+tx*len*.9,y+ny*sd*(w/2+len)+ty*len*.9],[x+nx*sd*w*.45+tx*1.5,y+ny*sd*w*.45+ty*1.5])}
    if(i>0&&i<n-2&&r()<spk){const sd=bothSides?(r()<.5?1:-1):1,len=w0*(0.5+r()*spLen)*(1-t*.6)+4,ax=nx*sd*0.75+tx*0.65,ay=ny*sd*0.75+ty*0.65,al=Math.hypot(ax,ay);
      const tip=[x+nx*sd*w/2+ax/al*len,y+ny*sd*w/2+ay/al*len];(sd>0?L:R).push(tip,[x+nx*sd*w*0.35+tx*2,y+ny*sd*w*0.35+ty*2])}}
  const all=L.concat(R.reverse());return 'M'+all.map(p=>f1(p[0])+' '+f1(p[1])).join('L')+'Z'}
const centerline=pts=>'M'+pts.map(p=>f1(p[0])+' '+f1(p[1])).join('L');
function gradDefs(o,id,vertical=true){return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical?0:1}" y2="${vertical?1:0}"><stop offset="0" stop-color="${o.c1}"/><stop offset=".55" stop-color="${o.c1}"/><stop offset="1" stop-color="${o.c2}"/></linearGradient>`}
function grain(r,x0,y0,w,h,n=900){let d='';for(let i=0;i<n;i++){const x=x0+r()*w,y=y0+r()*h,s=0.8+r()*r()*4;d+=`M${f1(x-s)} ${f1(y)}a${f1(s)} ${f1(s)} 0 1 0 ${f1(2*s)} 0a${f1(s)} ${f1(s)} 0 1 0 ${f1(-2*s)} 0`}return d}

/* symmetric thorn tribal back piece (wings sweep upward, scythes sweep down: never a crossbar) */
function makeThorn(o){const r=rng(o.seed),W=1200,H=1500,cx=600,main=[],fine=[],ghost=[],ridge=[],den=o.density??1;
  // spine: upper blade + long lower blade meeting at a pointed knot
  const ky=470+r()*80;
  main.push(thorn(bez([cx,ky],[cx+(r()-.5)*20,ky-180],[cx,150],30),58,r,0.5*den));
  main.push(thorn(bez([cx,ky],[cx+(r()-.5)*30,ky+420],[cx,1430],48),70,r,0.45*den));
  main.push(`M${cx} ${f1(ky-70)}L${cx+34} ${f1(ky)}L${cx} ${f1(ky+95)}L${cx-34} ${f1(ky)}Z`);
  ridge.push(centerline([[cx,170],[cx,1400]]));
  // thistle crown on top
  for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*0.28+(r()-.5)*.1,L=50+r()*90*(1-Math.abs(i-4)/6),s=[cx,175];main.push(thorn(bez(s,[s[0]+Math.cos(a)*L*.5,s[1]+Math.sin(a)*L*.5-10],[s[0]+Math.cos(a)*L,s[1]+Math.sin(a)*L],8),14,r,0.25))}
  const half=[];
  // wings: 3 branches from the spine sweeping up and out
  const nW=2+Math.round(r()*1.5);
  for(let k=0;k<nW;k++){const y0=ky-30+k*55+(r()-.5)*20,ex=cx+380+r()*170-k*40,ey=y0-260-r()*170+k*90,c=[cx+150+r()*90,y0-60-r()*60];
    const pts=bez([cx+8,y0],c,[ex,ey],34);half.push(thorn(pts,56-k*12,r,0.45*den));ridge.push(centerline(pts.slice(0,24)));
    for(let m=0;m<2+Math.round(den);m++){const q=pts[8+Math.floor(r()*18)],a=-Math.PI/2+r()*1.3,L=50+r()*110;half.push(thorn(bez(q,[q[0]+Math.cos(a+.4)*L*.5,q[1]+Math.sin(a+.4)*L*.5],[q[0]+Math.cos(a)*L,q[1]+Math.sin(a)*L],12),16,r,0.3))}
    // scythe sweeping down from the wing tip
    const sp=bez([ex,ey],[ex+90+r()*60,ey+260],[ex-40-r()*60,ey+480+r()*200],28);half.push(thorn(sp,20,r,0.3*den,{bothSides:false}))}
  // lower blades sweeping down/out
  for(let k=0;k<2;k++){const y0=ky+220+k*170+r()*40,pts=bez([cx+10,y0],[cx+90+r()*40,y0+120],[cx+170+r()*90,y0+380+r()*120],24);half.push(thorn(pts,34-k*8,r,0.4*den))}
  // fine filigree
  for(let i=0;i<Math.round(16*den);i++){const sx=cx+12+r()*180,sy=200+r()*1000,a=-Math.PI/2+r()*1.9,L=70+r()*220,c=[sx+Math.cos(a+.5)*L*.5,sy+Math.sin(a+.5)*L*.5];
    fine.push(thorn(bez([sx,sy],c,[sx+Math.cos(a)*L,sy+Math.sin(a)*L],14),9+r()*9,r,0.35,{spLen:2}))}
  // grey ghost thorns behind (like the second ink in the references)
  for(let i=0;i<Math.round(10*den);i++){const sx=cx+60+r()*380,sy=150+r()*1100,a=-Math.PI/2+(r()-.3)*2.4,L=120+r()*260;
    ghost.push(thorn(bez([sx,sy],[sx+Math.cos(a+.6)*L*.5,sy+Math.sin(a+.6)*L*.5],[sx+Math.cos(a)*L,sy+Math.sin(a)*L],18),14+r()*16,r,0.45))}
  const mir=s=>`${s}<g transform="translate(${W} 0) scale(-1 1)">${s}</g>`;
  const halves=half.map(d=>`<path d="${d}"/>`).join(''),fines=fine.map(d=>`<path d="${d}"/>`).join(''),ghosts=ghost.map(d=>`<path d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${gradDefs(o,'tg')}<mask id="tm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${o.fx?.distress===false?'':`<path d="${grain(r,0,0,W,H,1400)}" fill="#000"/>`}</mask></defs>
<g mask="url(#tm)"><g fill="${o.ghost||'#8d8d92'}" opacity=".55">${mir(ghosts)}</g>
<g fill="url(#tg)">${main.map(d=>`<path d="${d}"/>`).join('')}${mir(halves)}${mir(fines)}</g>
<g fill="none" stroke="#000" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round">${mir(ridge.map(d=>`<path d="${d}"/>`).join(''))}</g></g></svg>`}

/* spiked black-metal style lettering (symmetric spikes, bat-wing underline) */
function makeMetal(o){const r=rng(o.seed),W=1700,H=1000,cx=W/2,t=(o.text||'ZAKHM').slice(0,24),font=o.font||'MetalMania';
  let fs=Math.min(330,1250/Math.max(1,textW(t,font,100)/100));const tw=textW(t,font,fs),ty=470,top=ty-fs*.72,bot=ty+fs*.05;
  const half=[];const n=Math.round(10+tw/60);
  for(let i=0;i<n;i++){const x=cx+r()*tw/2,up=r()<.35;const y=up?top+fs*.15:bot-fs*.12,L=(up?40+r()*120:60+r()*(230))*(1-Math.abs(x-cx)/(tw*.9));
    half.push(thorn(bez([x,y],[x+(r()-.5)*40,y+(up?-1:1)*L*.5],[x+(r()-.5)*50,y+(up?-1:1)*L],10),8+r()*10,r,0.25,{spLen:1.2}))}
  // bat-wing underline
  const wy=bot+40;half.push(thorn(bez([cx,wy+120],[cx+tw*.28,wy+10],[cx+tw*.62+40,wy-fs*.55],30),26,r,0.4));
  half.push(thorn(bez([cx+tw*.2,wy+60],[cx+tw*.36,wy+150],[cx+tw*.5,wy+300],20),14,r,0.3));
  const mir=s=>`${s}<g transform="translate(${W} 0) scale(-1 1)">${s}</g>`,hp=half.map(d=>`<path d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${gradDefs(o,'mg')}<mask id="mm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><path d="${grain(r,0,0,W,H,1100)}" fill="#000"/></mask></defs>
<g mask="url(#mm)" fill="url(#mg)"><text x="${cx}" y="${ty}" text-anchor="middle" font-family="'${font}'" font-size="${fs.toFixed(0)}" stroke="${o.c1}" stroke-width="${(fs*.02).toFixed(1)}" stroke-linejoin="miter">${esc(t)}</text>${mir(hp)}</g></svg>`}

/* original gothic spider emblem (thorny legs, elongated body) */
function makeSpider(o){const r=rng(o.seed),W=1000,H=1300,cx=500,half=[],main=[];
  const by=430;
  main.push(`M${cx} ${by-120}C${cx+48} ${by-110} ${cx+52} ${by-40} ${cx+26} ${by-10}C${cx+70} ${by+40} ${cx+78} ${by+200} ${cx} ${by+330}C${cx-78} ${by+200} ${cx-70} ${by+40} ${cx-26} ${by-10}C${cx-52} ${by-40} ${cx-48} ${by-110} ${cx} ${by-120}Z`);
  main.push(`M${cx-18} ${by-112}L${cx-34} ${by-170}L${cx-6} ${by-120}ZM${cx+18} ${by-112}L${cx+34} ${by-170}L${cx+6} ${by-120}Z`);
  // legs: two upper pairs bend up, two lower pairs reach long and down
  const legs=[[[cx+30,by-60],[cx+150,by-230],[cx+120,by-370],[cx+170,by-470]],[[cx+40,by-20],[cx+260,by-130],[cx+300,by-260],[cx+360,by-330]],
    [[cx+48,by+40],[cx+250,by+60],[cx+300,by+260],[cx+320,by+520]],[[cx+40,by+90],[cx+170,by+160],[cx+190,by+420],[cx+200,by+760]]];
  legs.forEach(([a,b,c,d],i)=>{const j=(p,s)=>[p[0]+(r()-.5)*s,p[1]+(r()-.5)*s],cc=j(c,30);const pts=bez(a,j(b,30),cc,14).concat(bez(cc,[cc[0]+(d[0]-cc[0])*.5+(r()-.5)*30,cc[1]+(d[1]-cc[1])*.5],j(d,40),18).slice(1));
    half.push(thorn(pts,30-i*2,r,0.3,{blunt:4,serr:0.2}))});
  const mir=s=>`${s}<g transform="translate(${W} 0) scale(-1 1)">${s}</g>`,hp=half.map(d=>`<path d="${d}"/>`).join('');
  const veins=`<path d="M${cx} ${by-90}L${cx} ${by+300}M${cx} ${by+60}l-30 60M${cx} ${by+60}l30 60M${cx} ${by+150}l-34 70M${cx} ${by+150}l34 70" stroke="#000" stroke-opacity=".5" stroke-width="5" fill="none"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${gradDefs(o,'sg')}<mask id="sm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${o.fx?.distress?`<path d="${grain(r,0,0,W,H,900)}" fill="#000"/>`:''}</mask></defs>
<g mask="url(#sm)" fill="url(#sg)">${mir(hp)}${main.map(d=>`<path d="${d}"/>`).join('')}${veins}</g></svg>`}

const KINDS=[['thorn','شوكي قبلي (للظهر)'],['metal','كتابة ميتال شوكية (للصدر)'],['spider','عنكبوت جوثيك'],['text','كتابة بتأثيرات']];
const COMBOS=[['بنفسجي','#c9bfff','#6a3cff'],['أحمر','#e23a3a','#7a0c12'],['أزرق جليدي','#f0f4ff','#2f6bff'],['ذهبي','#ffc44d','#d9661a'],['فضي','#f2f2f2','#8a8a8f'],['عظمي ودم','#ece6da','#b3121f']];
function genSvg(o){return o.kind==='thorn'?makeThorn(o):o.kind==='metal'?makeMetal(o):o.kind==='spider'?makeSpider(o):makeSvg(o)}
