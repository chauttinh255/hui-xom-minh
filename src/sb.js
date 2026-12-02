/* ===== Supabase: đăng nhập chủ hụi, lưu sổ trên đám mây, link riêng theo token ===== */
const SB_URL='https://wffnsekdquvvpuzvmcnq.supabase.co';
const SB_KEY='sb_publishable_xCKfjK0Ivp-MQRd4tbCrpA_DR5JJLNJ';
const SB_LS='hui-xom-minh-sb';
const sbSess=()=>{try{const s=JSON.parse(localStorage.getItem(SB_LS));return s&&s.access_token&&s.refresh_token?s:null}catch(_){return null}};
const sbSave=s=>{try{s?localStorage.setItem(SB_LS,JSON.stringify(s)):localStorage.removeItem(SB_LS)}catch(_){}};
function sbErr(j,st){const m=String((j&&(j.msg||j.message||j.error_description||j.error))||'');
  if(/invalid login/i.test(m))return 'Sai email hoặc mật khẩu.';
  if(/already registered|already exists/i.test(m))return 'Email này đã có tài khoản. Bấm Đăng nhập.';
  if(/password/i.test(m)&&/(least|short|weak)/i.test(m))return 'Mật khẩu cần ít nhất 8 ký tự.';
  if(/rate limit|too many/i.test(m)||st===429)return 'Thử quá nhiều lần. Chờ vài phút rồi thử lại.';
  if(/email.*(invalid|valid)/i.test(m))return 'Email chưa đúng.';
  if(/not confirmed/i.test(m))return 'Email chưa xác nhận. Mở thư xác nhận rồi đăng nhập lại.';
  return m||'Lỗi kết nối ('+st+')'}
async function sbFetch(path,o={},tok){
  const h={apikey:SB_KEY,'Content-Type':'application/json',...(o.headers||{})};
  h.Authorization='Bearer '+(tok||SB_KEY);
  let r;try{r=await fetch(SB_URL+path,{...o,headers:h})}catch(_){throw {code:'net',message:'Không có mạng.'}}
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(_){}
  if(!r.ok)throw {code:'http',status:r.status,message:sbErr(j,r.status),body:j};
  return j}
const sbAuth={
  async signUp(email,password){const j=await sbFetch('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password})});
    if(j&&j.access_token)return sbSession(j);return null},
  async signIn(email,password){return sbSession(await sbFetch('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})}))},
  async refresh(s){return sbSession(await sbFetch('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.refresh_token})}))},
  async signOut(s){try{await sbFetch('/auth/v1/logout',{method:'POST'},s.access_token)}catch(_){}sbSave(null)}
};
function sbSession(j){const s={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:(j.user||{}).id,email:(j.user||{}).email};sbSave(s);return s}
/* Gọi API có token của chủ hụi, tự làm mới khi hết hạn */
function sbClient(sess){
  const ensure=async()=>{if(sess.expires_at-60<Date.now()/1000){const n=await sbAuth.refresh(sess);Object.assign(sess,n)}return sess.access_token};
  return {sess,async req(path,o){try{return await sbFetch(path,o,await ensure())}catch(e){
    if(e.status===401){const n=await sbAuth.refresh(sess);Object.assign(sess,n);return sbFetch(path,o,sess.access_token)}throw e}}}}
/* Link riêng của hụi viên: không cần đăng nhập, chỉ gọi hàm get_share bằng token */
async function sbGetShare(token){
  if(!/^[0-9a-f]{12,64}$/.test(token))return null;
  return sbFetch('/rest/v1/rpc/get_share',{method:'POST',body:JSON.stringify({p_token:token})})}

/* Kho dữ liệu đám mây, cùng giao diện với localBackend */
async function cloudBackend(sess){
  const cl=sbClient(sess);
  const rows=await cl.req('/rest/v1/hui_docs?select=path,data');
  const shRows=await cl.req('/rest/v1/hui_shares?select=token,doc_path,member_id');
  let store={};rows.forEach(r=>store[r.path]=r.data);
  const synced={};for(const p in store)synced[p]=JSON.stringify(store[p]);
  const shares={};shRows.forEach(r=>{(shares[r.doc_path]=shares[r.doc_path]||{})[r.member_id]=r.token});
  const subs=[];const fire=()=>subs.forEach(f=>f());
  const snap=p=>({id:p.split('/').pop(),exists:p in store,data:()=>store[p]});
  const merge=(a,b)=>{for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k])merge(a[k],b[k]);else a[k]=b[k]}};
  const be={status:'ok',email:sess.email,shares,afterSync:null,onStatus:null};
  const setStatus=s=>{be.status=s;if(be.onStatus)be.onStatus(s)};
  let timer=null,running=false,dirty=false;
  async function flush(){
    if(running){dirty=true;return}running=true;dirty=false;
    try{
      const ch=[],gone=[];
      for(const p in store)if(JSON.stringify(store[p])!==synced[p])ch.push(p);
      for(const p in synced)if(!(p in store))gone.push(p);
      if(ch.length)await cl.req('/rest/v1/hui_docs?on_conflict=owner,path',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(ch.map(p=>({path:p,data:store[p]})))});
      ch.forEach(p=>synced[p]=JSON.stringify(store[p]));
      for(const p of gone){await cl.req('/rest/v1/hui_docs?path=eq.'+encodeURIComponent(p),{method:'DELETE'});delete synced[p];
        if(shares[p]){await cl.req('/rest/v1/hui_shares?doc_path=eq.'+encodeURIComponent(p),{method:'DELETE'});delete shares[p]}}
      if(be.afterSync&&ch.length){try{await be.afterSync(ch)}catch(e){ch.forEach(q=>delete synced[q]);throw e}}
      setStatus('ok')
    }catch(e){setStatus('err');be.lastError=e;timer=setTimeout(flush,8000)}
    finally{running=false;if(dirty&&!timer){timer=setTimeout(()=>{timer=null;flush()},400)}}
  }
  const save=()=>{setStatus('saving');clearTimeout(timer);timer=setTimeout(()=>{timer=null;flush()},500);fire()};
  const db={doc:p=>({get:async()=>snap(p),set:async d=>{store[p]=JSON.parse(JSON.stringify(d));save()},update:async d=>{merge(store[p],d);save()},delete:async()=>{delete store[p];save()},onSnapshot:n=>{const f=()=>n(snap(p));subs.push(f);setTimeout(f)}}),
    collection:c=>({onSnapshot:n=>{const f=()=>n({docs:Object.keys(store).filter(p=>p.startsWith(c+'/')).map(snap)});subs.push(f);setTimeout(f)}})};
  const user={canEdit:async()=>true,id:async()=>sess.uid,profiles:async()=>({})};
  const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}};
  addEventListener('beforeunload',e=>{if(be.status==='saving'||be.status==='err'){e.preventDefault();e.returnValue=''}});
  Object.assign(be,{db,user,downloads,cloud:true,empty:()=>!Object.keys(store).length,
    dump:()=>store,replace:s=>{store=s;save()},flush,
    async share(path,mid,slice){const r=await cl.req('/rest/v1/hui_shares?on_conflict=owner,doc_path,member_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({doc_path:path,member_id:mid,slice})});
      const t=r[0].token;(shares[path]=shares[path]||{})[mid]=t;return t},
    async unshare(path,mid){const t=(shares[path]||{})[mid];if(!t)return;await cl.req('/rest/v1/hui_shares?token=eq.'+t,{method:'DELETE'});delete shares[path][mid]},
    async pushShares(path,slices){for(const mid in shares[path]||{}){if(slices[mid])await cl.req('/rest/v1/hui_shares?token=eq.'+shares[path][mid],{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({slice:slices[mid]})});else await be.unshare(path,mid)}}
  });
  return be}
