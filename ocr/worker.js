/* 在手机里认字：图片不离开这台设备。先找出一行行字在哪，再一行行念出来 */
importScripts('ort.js');
let det,rec,keys;
const gz=async(u,step)=>{const r=await fetch(u);if(!r.ok)throw Error('net');const n=+r.headers.get('content-length')||0,rd=r.body.getReader(),c=[];let k=0;for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);k+=value.length;step(value.length)}
 const b=new Blob(c),h=new Uint8Array(await b.slice(0,2).arrayBuffer());return h[0]===31&&h[1]===139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()};
let loading;const load=()=>loading??=(async()=>{let k=0;const st=n=>{k+=n;postMessage({load:Math.min(1,k/SIZE)})};
 const [w,d,r,t]=await Promise.all([gz('engine.wasm.gz',st),gz('det.onnx.gz',st),gz('rec.onnx.gz',st),gz('keys.txt.gz',st)]);
 ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=w;ort.env.wasm.wasmPaths={mjs:new URL('ort.mjs',location).href};ort.env.logLevel='error';
 const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};det=await ort.InferenceSession.create(d,o);rec=await ort.InferenceSession.create(r,o);keys=['',...new TextDecoder().decode(t).split('\n'),' '];postMessage({load:1})})().catch(e=>{loading=null;throw e});
const SIZE=6708579;
const ctx=(w,h)=>new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
const feed=(d,n,m,s)=>{const f=new Float32Array(n*3);for(let i=0;i<n;i++)for(let c=0;c<3;c++)f[c*n+i]=(d[i*4+2-c]/255-m[c])/s[c];return f};
/* 一团像素的最小外接矩形 */
function rect(P){P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const X=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=p=>{const h=[];for(const q of p){while(h.length>1&&X(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q)}h.pop();return h};const H=[...half(P),...half([...P].reverse())];let best=null;
 for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;const u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of H){const x=q[0]*u+q[1]*v,y=-q[0]*v+q[1]*u;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}const A=(x1-x0)*(y1-y0);if(!best||A<best.A){const cx=(x0+x1)/2,cy=(y0+y1)/2;best={A,w:x1-x0,h:y1-y0,x:cx*u-cy*v,y:cx*v+cy*u,t:Math.atan2(v,u)}}}
 if(!best)return null;let{w,h,t}=best;while(t>Math.PI/4+1e-6){t-=Math.PI/2;[w,h]=[h,w]}while(t<-Math.PI/4-1e-6){t+=Math.PI/2;[w,h]=[h,w]}return{...best,w,h,t}}
async function lines(bmp,L){const W=bmp.width,H=bmp.height,k=Math.min(1,L/Math.max(W,H)),w=Math.max(32,Math.round(W*k/32)*32),h=Math.max(32,Math.round(H*k/32)*32),g=ctx(w,h);g.drawImage(bmp,0,0,w,h);
 const n=w*h,o=await det.run({[det.inputNames[0]]:new ort.Tensor('float32',feed(g.getImageData(0,0,w,h).data,n,MD,SD),[1,3,h,w])}),p=o[det.outputNames[0]].data,seen=new Uint8Array(n),out=[],st=new Int32Array(n);
 for(let s=0;s<n;s++){if(seen[s]||p[s]<.3)continue;let c=0,sum=0,m=0;st[c++]=s;seen[s]=1;const E=new Map();while(c){const i=st[--c],x=i%w,y=i/w|0;sum+=p[i];m++;const e=E.get(y);if(e){if(x<e[0])e[0]=x;if(x>e[1])e[1]=x}else E.set(y,[x,x]);for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const X=x+dx,Y=y+dy,j=Y*w+X;if(X>=0&&Y>=0&&X<w&&Y<h&&!seen[j]&&p[j]>=.3){seen[j]=1;st[c++]=j}}}
  if(m<12||sum/m<.5)continue;const P=[];for(const[y,[a,b]]of E)P.push([a,y],[b+1,y],[a,y+1],[b+1,y+1]);const r=rect(P);if(!r||Math.min(r.w,r.h)<3)continue;const d=r.w*r.h*1.6/(2*(r.w+r.h));out.push({x:r.x*W/w,y:r.y*H/h,w:(r.w+2*d)*W/w,h:(r.h+2*d)*H/h,t:Math.atan2(Math.sin(r.t)*H/h,Math.cos(r.t)*W/w)})}
 return out}
async function read(bmp,b){const h=48,w=Math.max(48,Math.min(1600,Math.ceil(b.w/b.h*48/8)*8)),g=ctx(w,h);g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.setTransform(w/b.w,0,0,h/b.h,w/2,h/2);g.rotate(-b.t);g.translate(-b.x,-b.y);g.drawImage(bmp,0,0);
 const n=w*h,o=await rec.run({[rec.inputNames[0]]:new ort.Tensor('float32',feed(g.getImageData(0,0,w,h).data,n,[.5,.5,.5],[.5,.5,.5]),[1,3,h,w])}),T=o[rec.outputNames[0]],[,S,C]=T.dims,d=T.data;let s='',q=0,c=0,last=0;
 for(let i=0;i<S;i++){let m=0,v=-1;for(let j=0,z=i*C;j<C;j++)if(d[z+j]>v){v=d[z+j];m=j}if(m&&m!==last){s+=keys[m]??'';q+=v;c++}last=m}return{s:s.trim(),q:c?q/c:0}}
const MD=[.5,.5,.5],SD=[.5,.5,.5];
onmessage=async({data:{id,file,warm}})=>{try{await load();if(warm)return;let bmp=await createImageBitmap(file);const m=Math.max(bmp.width,bmp.height);if(m>3200){const k=3200/m,b=await createImageBitmap(bmp,{resizeWidth:Math.round(bmp.width*k),resizeHeight:Math.round(bmp.height*k),resizeQuality:'high'});bmp.close();bmp=b}
 const B=(await lines(bmp,1280)).sort((a,b)=>a.y-b.y).slice(0,140),L=[];for(let i=0;i<B.length;i++){const r=await read(bmp,B[i]);if(r.s&&r.q>.5)L.push({...B[i],...r});if(i%4===0)postMessage({id,at:i/B.length})}
 postMessage({id,L,W:bmp.width,H:bmp.height});bmp.close()}catch(e){postMessage({id,err:String(e?.message||e)})}};
