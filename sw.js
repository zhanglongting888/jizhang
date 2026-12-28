const V='jz-76b886147e',R='jzocr-fbb95a9762',F=["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "fonts/b.woff2", "fonts/n.woff2", "fonts/p.woff2", "img/black0.webp", "img/black1.webp", "img/blue0.webp", "img/blue1.webp", "img/red0.webp", "img/red1.webp", "img/yellow0.webp", "img/yellow1.webp", "snd/k.wav"];
/* 整个程序装进手机，没网也能开；认字的文件单独放，更新程序时不用重新下 */
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jz')&&x!==V&&x!==R).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.includes('/ocr/')){e.respondWith(caches.open(R).then(async c=>{const h=await c.match(u.pathname);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(u.pathname,r.clone());return r}));return}
 e.respondWith(caches.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
