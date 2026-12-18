/* Image cleanup shared with the document scanner (scanner/index.html):
   page-edge detection, perspective correction, deskew and shadow removal. */
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const clamp=v=>v<0?0:v>1?1:v;
/* ---------- geometry ---------- */
function solve(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];
  for(let r=0;r<n;r++){if(r===c)continue;const f=A[r][c]/A[c][c];for(let k=c;k<=n;k++)A[r][k]-=f*A[c][k]}}
 return A.map((r,i)=>r[n]/r[i])}
function homography(from,to){const A=[],B=[];
 for(let i=0;i<4;i++){const[x,y]=from[i],[u,v]=to[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v)}
 return [...solve(A,B),1]}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const full=c=>[[0,0],[c.width,0],[c.width,c.height],[0,c.height]];
const isFull=(q,c)=>q.every((p,i)=>dist(p,full(c)[i])<1);
const area=q=>Math.abs(q.reduce((s,p,i)=>{const n=q[(i+1)%q.length];return s+p[0]*n[1]-n[0]*p[1]},0))/2;
function bilinear(s,w,h,X,Y,d,o){
 if(X<0)X=0;if(Y<0)Y=0;if(X>w-1.001)X=w-1.001;if(Y>h-1.001)Y=h-1.001;
 const x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,i=(y0*w+x0)*4,j=i+w*4;
 for(let k=0;k<3;k++){const a=s[i+k]+(s[i+4+k]-s[i+k])*fx,b=s[j+k]+(s[j+4+k]-s[j+k])*fx;d[o+k]=a+(b-a)*fy}
 d[o+3]=255}

function down(src,w,h){ // stepwise downscale for clean averaging
 let c=src;while(c.width/2>w*1.2){const n=mk(c.width/2,c.height/2);const x=n.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,n.width,n.height);c=n}
 const o=mk(w,h),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,o.width,o.height);return o}

function warp(src,q,max){
 const[tl,tr,br,bl]=q;let W=Math.max(dist(tl,tr),dist(bl,br)),H=Math.max(dist(tl,bl),dist(tr,br));
 const k=Math.min(1,max/Math.max(W,H));W=Math.round(W*k);H=Math.round(H*k);
 if(isFull(q,src))return down(src,W,H);
 const m=homography([[0,0],[W,0],[W,H],[0,H]],q);
 const sw=src.width,sh=src.height,s=src.getContext('2d').getImageData(0,0,sw,sh).data;
 const out=mk(W,H),ox=out.getContext('2d'),id=ox.createImageData(W,H),d=id.data;
 for(let y=0;y<H;y++){const yy=y+.5;for(let x=0;x<W;x++){const xx=x+.5,z=m[6]*xx+m[7]*yy+1;
  bilinear(s,sw,sh,(m[0]*xx+m[1]*yy+m[2])/z-.5,(m[3]*xx+m[4]*yy+m[5])/z-.5,d,(y*W+x)*4)}}
 ox.putImageData(id,0,0);return out}

/* ---------- detection ---------- */
function filt(a,w,h,r,max){const t=new Float32Array(a.length),o=new Float32Array(a.length);
 const pass=(src,dst,horiz)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=max?-1e9:0,n=0;
  for(let k=-r;k<=r;k++){const xx=horiz?x+k:x,yy=horiz?y:y+k;if(xx<0||yy<0||xx>=w||yy>=h)continue;const v=src[yy*w+xx];if(max){if(v>s)s=v}else{s+=v;n++}}
  dst[y*w+x]=max?s:s/n}};
 pass(a,t,1);pass(t,o,0);return o}
function largest(m,w,h){const N=w*h,seen=new Uint8Array(N),st=new Int32Array(N);let best=null;
 for(let i=0;i<N;i++){if(!m[i]||seen[i])continue;let sp=0,cnt=0,edge=0;st[sp++]=i;seen[i]=1;const px=[];
  while(sp){const j=st[--sp];px.push(j);cnt++;const x=j%w,y=(j/w)|0;if(x===0||y===0||x===w-1||y===h-1)edge++;
   if(x>0&&m[j-1]&&!seen[j-1]){seen[j-1]=1;st[sp++]=j-1}if(x<w-1&&m[j+1]&&!seen[j+1]){seen[j+1]=1;st[sp++]=j+1}
   if(y>0&&m[j-w]&&!seen[j-w]){seen[j-w]=1;st[sp++]=j-w}if(y<h-1&&m[j+w]&&!seen[j+w]){seen[j+w]=1;st[sp++]=j+w}}
  if(!best||cnt>best.area)best={area:cnt,border:edge/(2*(w+h)),px}}
 return best}
function hull(P){P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),L=[],U=[];
 for(const p of P){while(L.length>1&&cr(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(U.length>1&&cr(U[U.length-2],U[U.length-1],p)<=0)U.pop();U.push(p)}
 return L.slice(0,-1).concat(U.slice(0,-1))}
function toQuad(h){h=h.slice();while(h.length>4){let mi=0,ma=1e18;const n=h.length;
  for(let i=0;i<n;i++){const a=h[(i+n-1)%n],b=h[i],c=h[(i+1)%n],v=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]));if(v<ma){ma=v;mi=i}}h.splice(mi,1)}
 const cx=h.reduce((s,p)=>s+p[0],0)/4,cy=h.reduce((s,p)=>s+p[1],0)/4;h.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));
 let f=0;h.forEach((p,i)=>{if(p[0]+p[1]<h[f][0]+h[f][1])f=i});return h.slice(f).concat(h.slice(0,f))}
function quadOf(r,w,h){const set=new Uint8Array(w*h);for(const j of r.px)set[j]=1;const pts=[];
 for(const j of r.px){const x=j%w,y=j/w|0;if(x===0||y===0||x===w-1||y===h-1||!set[j-1]||!set[j+1]||!set[j-w]||!set[j+w])pts.push([x+.5,y+.5])}
 if(pts.length<8)return null;const H=hull(pts);if(H.length<4)return null;const q=toQuad(H),ha=area(H);
 return{q,fit:area(q)/ha,ratio:ha/(w*h),border:r.border}}
function detectQuad(src){
 const k=480/Math.max(src.width,src.height),w=Math.round(src.width*k),h=Math.round(src.height*k);
 const d=down(src,w,h).getContext('2d').getImageData(0,0,w,h).data,N=w*h;
 let g=new Float32Array(N);for(let i=0;i<N;i++)g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
 g=filt(g,w,h,1,0);
 const cands=[];
 // 1) brightness contrast between paper and surface (Otsu)
 const hist=new Array(256).fill(0);for(const v of g)hist[Math.min(255,v|0)]++;
 let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,bv=0,t=128;
 for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;const wF=N-wB;if(!wF)break;sB+=i*hist[i];const v=wB*wF*(sB/wB-(sum-sB)/wF)**2;if(v>bv){bv=v;t=i}}
 for(const bright of[true,false]){const m=new Uint8Array(N);for(let i=0;i<N;i++)m[i]=(g[i]>t)===bright?1:0;const r=largest(m,w,h);if(r)cands.push(quadOf(r,w,h))}
 // 2) closed outline: Sobel edges, then everything the border cannot reach
 const mag=new Float32Array(N);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,
  gx=g[i-w+1]+2*g[i+1]+g[i+w+1]-g[i-w-1]-2*g[i-1]-g[i+w-1],gy=g[i+w-1]+2*g[i+w]+g[i+w+1]-g[i-w-1]-2*g[i-w]-g[i-w+1];mag[i]=Math.hypot(gx,gy)}
 const et=Math.max(60,Float32Array.from(mag).sort()[Math.floor(N*.9)]),em=filt(mag.map(v=>v>et?1:0),w,h,1,1);
 const out=new Uint8Array(N),st=new Int32Array(N);let sp=0;
 for(let x=0;x<w;x++)for(const y of[0,h-1]){const i=y*w+x;if(!em[i]&&!out[i]){out[i]=1;st[sp++]=i}}
 for(let y=0;y<h;y++)for(const x of[0,w-1]){const i=y*w+x;if(!em[i]&&!out[i]){out[i]=1;st[sp++]=i}}
 while(sp){const j=st[--sp],x=j%w;for(const n of[x>0?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(n>=0&&n<N&&!out[n]&&!em[n]){out[n]=1;st[sp++]=n}}
 const inn=new Uint8Array(N);for(let i=0;i<N;i++)inn[i]=out[i]?0:1;const r2=largest(inn,w,h);if(r2)cands.push(quadOf(r2,w,h));
 let best=null;
 const inside=q=>q.every((a,i)=>{const b=q[(i+1)%4];return (b[0]-a[0])*(h/2-a[1])-(b[1]-a[1])*(w/2-a[0])>=0});
 for(const c of cands){if(!c||c.ratio<.18||c.ratio>.97||c.fit<.86||c.border>.55||!inside(c.q))continue;c.sc=c.ratio*c.fit**3*(1-c.border*.6);if(!best||c.sc>best.sc)best=c}
 if(!best)return full(src);
 const sx=src.width/w,sy=src.height/h;
 return best.q.map(([x,y])=>[Math.min(src.width,Math.max(0,x*sx)),Math.min(src.height,Math.max(0,y*sy))])}

/* ---------- text analysis: skew angle and content box ---------- */
function analyze(c,deskew){
 const k=Math.min(1,1000/Math.max(c.width,c.height)),w=Math.round(c.width*k),h=Math.round(c.height*k),N=w*h;
 const s=down(c,w,h),d=s.getContext('2d').getImageData(0,0,w,h).data,bg=background(s),m=new Uint8Array(N);
 let pr=0,pg=0,pb=0;
 for(let i=0;i<N;i++){const o=i*4,L=.299*d[o]+.587*d[o+1]+.114*d[o+2],B=.299*bg[o]+.587*bg[o+1]+.114*bg[o+2];m[i]=L<B*.66&&L<B-28?1:0;pr+=bg[o];pg+=bg[o+1];pb+=bg[o+2]}
 const paper=[pr/N,pg/N,pb/N].map(v=>Math.round(Math.min(255,v)));
 // group ink into words; drop specks and anything stuck to the page edge (shadows, table slivers)
 const dm=filt(Float32Array.from(m),w,h,2,1),lab=new Int32Array(N),st=new Int32Array(N),keep=[0],bd=Math.max(2,Math.round(.012*Math.max(w,h)));let L=0;
 for(let i=0;i<N;i++){if(!dm[i]||lab[i])continue;L++;let sp=0,cnt=0,edge=false;st[sp++]=i;lab[i]=L;
  while(sp){const j=st[--sp],x=j%w,y=j/w|0;cnt++;if(x<bd||y<bd||x>=w-bd||y>=h-bd)edge=true;
   for(const n of[x>0?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(n>=0&&n<N&&dm[n]&&!lab[n]){lab[n]=L;st[sp++]=n}}
  keep[L]=!edge&&cnt>=30}
 const P=[];for(let i=0;i<N;i++)if(m[i]&&keep[lab[i]])P.push(i%w+.5,(i/w|0)+.5);
 const n=P.length/2;let ang=0;
 if(deskew&&n>300){
  const step=Math.max(1,Math.floor(n/25000)),H2=Math.ceil(w+h)*2;
  const score=a=>{const t=a*Math.PI/180,sn=Math.sin(t),cs=Math.cos(t),hs=new Float32Array(H2);for(let i=0;i<n;i+=step){const y=P[2*i]*sn+P[2*i+1]*cs+w;hs[y|0]++}let s=0;for(const v of hs)s+=v*v;return s};
  const sc=[];let ba=0,bs=-1;for(let a=-20;a<=20;a+=.5){const v=score(a);sc.push(v);if(v>bs){bs=v;ba=a}}
  for(let a=ba-.5;a<=ba+.5;a+=.05){const v=score(a);if(v>bs){bs=v;ba=a}}
  sc.sort((a,b)=>a-b);if(bs>sc[sc.length>>1]*1.25&&Math.abs(ba)>.1)ang=ba}
 let box=null;
 if(n>40){const t=ang*Math.PI/180,sn=Math.sin(t),cs=Math.cos(t),cx=w/2,cy=h/2;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<n;i++){const X=P[2*i]-cx,Y=P[2*i+1]-cy,x=X*cs-Y*sn+cx,y=X*sn+Y*cs+cy;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  x0-=1;y0-=1;x1+=1;y1+=1;if((x1-x0)*(y1-y0)>N*.02)box=[x0/k,y0/k,(x1-x0)/k,(y1-y0)/k]}
 return{ang,box,paper}}
function reframe(c,ang,box,paper,mp){if(!ang&&!box)return c;
 const t=ang*Math.PI/180,cx=c.width/2,cy=c.height/2;let bx=0,by=0,bw=c.width,bh=c.height,m=0;
 if(box){[bx,by,bw,bh]=box;m=Math.round(mp/100*Math.max(bw,bh))}
 const o=mk(bw+2*m,bh+2*m),x=o.getContext('2d');x.fillStyle=`rgb(${paper.join(',')})`;x.fillRect(0,0,o.width,o.height);
 x.imageSmoothingQuality='high';x.translate(m-bx+cx,m-by+cy);x.rotate(t);x.translate(-cx,-cy);x.drawImage(c,0,0);return o}

/* ---------- enhancement ---------- */
function background(c){ // paper illumination map, text removed
 const w=c.width,h=c.height,s=Math.max(w,h)/100,bw=Math.max(4,Math.round(w/s)),bh=Math.max(4,Math.round(h/s));
 const sm=down(c,bw,bh),x=sm.getContext('2d'),id=x.getImageData(0,0,bw,bh),d=id.data,N=bw*bh;
 for(let ch=0;ch<3;ch++){let a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=d[i*4+ch];
  a=filt(filt(a,bw,bh,2,1),bw,bh,3,0);
  const paper=Float32Array.from(a).sort()[Math.floor(N*.9)],floor=paper*.55;
  for(let i=0;i<N;i++)d[i*4+ch]=Math.max(a[i],floor,8)}
 x.putImageData(id,0,0);
 const big=mk(w,h),y=big.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(sm,0,0,w,h);
 return y.getImageData(0,0,w,h).data}
function sharpen(d,w,h,a){const s=new Uint8ClampedArray(d),W=w*4;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;for(let k=0;k<3;k++){const j=i+k;d[j]=s[j]+a*(4*s[j]-s[j-4]-s[j+4]-s[j-W]-s[j+W])}}}
function enhance(c,f,br,ct){
 const w=c.width,h=c.height,x=c.getContext('2d'),id=x.getImageData(0,0,w,h),d=id.data;
 const bg=f==='original'?null:background(c);
 const C=1+ct/55,B=br/220,thr=.74-br/260,lo=.14,hi=.9,cv=v=>clamp((v-lo)/(hi-lo))**1.2;
 for(let i=0;i<d.length;i+=4){
  let r,g,b;
  if(bg){r=Math.min(1,d[i]/bg[i]);g=Math.min(1,d[i+1]/bg[i+1]);b=Math.min(1,d[i+2]/bg[i+2])}else{r=d[i]/255;g=d[i+1]/255;b=d[i+2]/255}
  if(f==='magic'){r=cv(r);g=cv(g);b=cv(b);const L=(r+g+b)/3;r=L+(r-L)*1.35;g=L+(g-L)*1.35;b=L+(b-L)*1.35}
  else if(f==='gray'){r=g=b=cv(.299*r+.587*g+.114*b)}
  else if(f==='bw'){r=g=b=clamp((.299*r+.587*g+.114*b-thr)/.1+.5)}
  if(f!=='bw'){r=(r-.5)*C+.5+B;g=(g-.5)*C+.5+B;b=(b-.5)*C+.5+B}
  d[i]=r*255;d[i+1]=g*255;d[i+2]=b*255;d[i+3]=255}
 if(f==='magic'||f==='gray')sharpen(d,w,h,.35);
 x.putImageData(id,0,0)}
function rotate(c,r){if(!r)return c;const q=r%2!==0,o=mk(q?c.height:c.width,q?c.width:c.height),x=o.getContext('2d');
 x.translate(o.width/2,o.height/2);x.rotate(r*Math.PI/2);x.drawImage(c,-c.width/2,-c.height/2);return o}

/* clean one photographed page: find the sheet, flatten it, straighten the lines, whiten the paper */
function cleanPage(src,max){let c=warp(src,detectQuad(src),max);const a=analyze(c,true);c=reframe(c,a.ang,null,a.paper,0);enhance(c,'magic',0,0);return c}
