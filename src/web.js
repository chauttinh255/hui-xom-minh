/* ===== Chạy ngoài Claude: lưu trên trình duyệt, link xem cho bà con ===== */
const WEB=!window.claude;
const LS='hui-xom-minh-v1';
function lsRead(){try{return JSON.parse(localStorage.getItem(LS))||{}}catch(_){return {}}}
function localBackend(){
  let store=lsRead(),broken=false;const subs=[];
  const snap=p=>({id:p.split('/').pop(),exists:p in store,data:()=>store[p]});
  const fire=()=>subs.forEach(f=>f());
  const save=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(_){broken=true;throw {code:'unavailable'}}fire()};
  const merge=(a,b)=>{for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k])merge(a[k],b[k]);else a[k]=b[k]}};
  addEventListener('storage',e=>{if(e.key===LS){store=lsRead();fire()}});
  const db={doc:p=>({get:async()=>snap(p),set:async d=>{store[p]=JSON.parse(JSON.stringify(d));save()},update:async d=>{merge(store[p],d);save()},delete:async()=>{delete store[p];save()},onSnapshot:n=>{const f=()=>n(snap(p));subs.push(f);setTimeout(f)}}),
    collection:c=>({onSnapshot:n=>{const f=()=>n({docs:Object.keys(store).filter(p=>p.startsWith(c+'/')).map(snap)});subs.push(f);setTimeout(f)}})};
  const user={canEdit:async()=>true,id:async()=>'local',profiles:async()=>({})};
  const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}};
  return {db,user,downloads,dump:()=>store,replace:s=>{store=s;save()}}
}
const b64=u8=>{let s='';u8.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pipe(u8,T){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer())}
async function packSlice(o){const raw=new TextEncoder().encode(JSON.stringify(o));
  return window.CompressionStream?'z'+b64(await pipe(raw,CompressionStream)):'j'+b64(raw)}
async function unpackDay(s){let u=unb64(s.slice(1));if(s[0]==='z')u=await pipe(u,DecompressionStream);return JSON.parse(new TextDecoder().decode(u))}
