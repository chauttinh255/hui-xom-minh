/* ===== Giao diện ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n||0).toLocaleString('vi-VN')+'đ';
const short=n=>{const a=Math.abs(n);if(a>=1e9)return (n/1e9).toLocaleString('vi-VN',{maximumFractionDigits:2})+' tỷ';if(a>=1e6)return (n/1e6).toLocaleString('vi-VN',{maximumFractionDigits:2})+' tr';if(a>=1e3)return Math.round(n/1e3).toLocaleString('vi-VN')+'k';return String(Math.round(n))};
const dmy=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
const dm=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1);
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const num=v=>Number(String(v).replace(/[^\d]/g,''))||0;
const rid=()=>Math.random().toString(36).slice(2,8);
const BANKS=[['970436','Vietcombank'],['970415','VietinBank'],['970418','BIDV'],['970405','Agribank'],['970407','Techcombank'],['970422','MB'],['970416','ACB'],['970432','VPBank'],['970423','TPBank'],['970403','Sacombank'],['970437','HDBank'],['970441','VIB'],['970443','SHB'],['970448','OCB'],['970426','MSB'],['970440','SeABank'],['970431','Eximbank'],['970449','LPBank'],['970428','Nam A Bank']];
const bankName=b=>(BANKS.find(x=>x[0]===b)||[0,b||''])[1];

let db=null,user=null,downloads=null,me=null,admin=false,demo=false,booted=false,offline=false;
let real={days:[],bids:{},claims:{},joins:{}},mem=null;
const ui={tab:'home',dayId:null,ky:0,payMid:null,sim:{M:5000000,N:12,period:'month',frac:45,save:6,fee:0,risk:1},draft:{},demoRole:'admin'};
let view=null,local=null,viewError='',cloud=null,shareTok='',cloudMsg='';
const S=()=>demo?mem:real;
const isAdmin=()=>demo?ui.demoRole==='admin':admin;
const myId=()=>demo?'demo-me':me;
const day=()=>S().days.find(d=>d.id===ui.dayId)||S().days[0]||null;
const member=(d,mid)=>d.members.find(m=>m.id===mid);
const mine=d=>d.members.filter(m=>m.uid&&m.uid===myId());

function demoData(){
  const names=['Cô Ba','Chú Bảy','Chị Tư','Dì Sáu','Anh Hai','Bác Năm','Chị Út','Cô Chín','Anh Tám','Thím Hai','Cậu Út','Chị Mười'];
  const members=names.map((n,i)=>({id:'m'+(i+1),name:n,bin:'970436',acc:'0000000000',accName:'TAI KHOAN MAU',uid:i===6?'demo-me':''}));
  const d={id:'demo',name:'Dây mẫu 12 người',code:'MAU',M:5000000,period:'month',start:'2026-08-05',type:'lai',fee:0,grace:2,payTo:'winner',ownerName:'Chủ hụi mẫu',ownerBank:{bin:'970436',acc:'0000000000',accName:'TAI KHOAN MAU'},members,wins:{},paid:{},handed:{}};
  [['m2',450000],['m5',400000],['m9',360000],['m1',300000]].forEach((w,i)=>{d.wins[i+1]={mid:w[0],bid:w[1],at:iso(kyDate(d,i+1))}});
  for(let k=1;k<=4;k++)members.forEach(m=>{if(d.wins[k].mid!==m.id&&!(k===4&&['m7','m11'].includes(m.id)))d.paid[k+'_'+m.id]={at:iso(kyDate(d,k))}});
  [1,2,3].forEach(k=>d.handed[k]={at:d.wins[k].at});
  return {days:[d],bids:{x1:{v:{'demo_5_m4':{amt:250000}}},x2:{v:{'demo_5_m8':{amt:200000}}}},claims:{},joins:{}};
}

/* Khuôn mặt bà con: vẽ theo số thứ tự */
function face(i){const bg=['#FFD98A','#BFE6D8','#FFC4B8','#CFE0FF','#E6F2B6','#F3CDEB'][i%6],skin=['#F2C29B','#E8AE82','#F7CFAE','#D99A6C'][i%4],ao=['#C8322B','#0F6E6A','#6A4C93','#2F6FB0','#2F8F4E'][i%5],t=i%4;
  const hair=t===0?'<path d="M4 25L32 5l28 20q-28-9-56 0z" fill="#E9C46A" stroke="#9C7A2B" stroke-width="1.5"/>':t===1?'<circle cx="32" cy="11" r="8" fill="#2B2220"/><path d="M17 31q0-18 15-18t15 18q-5-10-15-10t-15 10z" fill="#2B2220"/>':t===2?'<path d="M17 29q1-17 15-17t15 17q-8-8-30 0z" fill="#3A2C28"/>':'<path d="M16 46V28q1-17 16-17t16 17v18h-6V27q-12 1-20-6-2 8 0 25z" fill="#2B2220"/>';
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="'+bg+'"/><path d="M10 64q2-18 22-18t22 18z" fill="'+ao+'"/><circle cx="32" cy="31" r="15" fill="'+skin+'"/>'+hair+'<circle cx="26.5" cy="31" r="2" fill="#2B2220"/><circle cx="37.5" cy="31" r="2" fill="#2B2220"/><path d="M26 37q6 5 12 0" fill="none" stroke="#8A3B2C" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="36" r="2.5" fill="#E8736A" opacity=".45"/><circle cx="42" cy="36" r="2.5" fill="#E8736A" opacity=".45"/></svg>'}
const faceOf=(d,m)=>face(d.members.indexOf(m));

/* Mâm hụi: bà con ngồi quanh bàn */
function mam(d){const s=stats(d),N=s.N,o=s.o,nk=s.next,many=N>16;
  const sel=member(d,ui.seat)||mine(d)[0]||(o?member(d,winOf(d,o).mid):d.members[0]);
  const state=m=>{if(!o||!dueAmt(d,o,m.id))return '';return isPaid(d,o,m.id)?'paid':today()>dueDate(d,o)?'late':'owe'};
  const days=nk?Math.round((kyDate(d,nk)-today())/864e5):0;
  let h='<div class="mam'+(many?' many':'')+'"><div class="ban">'+(nk?'<span>Kỳ '+nk+' mở '+dm(kyDate(d,nk))+'</span><b>'+(days>0?'Còn '+days+' ngày':days===0?'Hôm nay':'Trễ '+(-days)+' ngày')+'</b><span>Mỗi phần '+short(d.M)+'</span>':'<b>Mãn hụi</b><span>Đủ '+N+' kỳ</span>')+'</div>';
  d.members.forEach((m,i)=>{const a=-Math.PI/2+i*2*Math.PI/N,j=wonAt(d,m.id),r=N>12?43:40.5;
    h+='<button class="seat '+state(m)+(m===sel?' sel':'')+'" data-act="seat" data-v="'+m.id+'"'+(many?'':' style="left:'+(50+r*Math.cos(a)).toFixed(2)+'%;top:'+(50+r*Math.sin(a)).toFixed(2)+'%'+(N>12?';width:15%':'')+'"')+' aria-label="'+esc(m.name)+'"><span class="face">'+face(i)+(j?'<i>hốt K'+j+'</i>':'')+'</span><small>'+esc(m.name)+'</small></button>'});
  h+='</div><div class="legend"><span><i style="border-color:#6FE08F"></i>Đã góp kỳ '+(o||1)+'</span><span><i style="border-color:#F2B33D"></i>Chưa góp</span><span><i style="border-color:#FF5A4F"></i>Trễ hạn</span></div>';
  let owe=0;for(let k=1;k<=o;k++)if(!isPaid(d,k,sel.id))owe+=dueAmt(d,k,sel.id);const j=wonAt(d,sel.id);
  h+='<div class="bubble" aria-live="polite">'+faceOf(d,sel)+'<div><b>'+esc(sel.name)+'</b> <span class="badge g">'+(j?'Hụi chết, hốt kỳ '+j:'Hụi sống')+'</span><div>'+(owe?'Còn góp <span class="bad">'+fmt(owe)+'</span>':'<span class="ok">Góp đủ, không nợ kỳ nào</span>')+'</div></div></div>';
  return h}

/* Mở thăm: lắc ống thăm rồi xướng tên */
function party(d,mid,k,bid){const p=$('#party'),m=member(d,mid),c=['#F2B33D','#fff','#6FE08F','#7FD1FF'];
  let bits='';for(let i=0;i<40;i++)bits+='<s style="left:'+(i*37%100)+'%;background:'+c[i%4]+';animation-delay:'+(0.9+(i%10)/10)+'s"></s>';
  p.innerHTML='<div class="lon">Đang lắc thăm...</div>'+bits+'<div class="face">'+faceOf(d,m)+'</div><h3>'+esc(m.name)+' hốt hụi!</h3><p>Kỳ '+k+', thăm '+fmt(bid)+'<br>Nhận '+fmt(potGross({...d,wins:{...d.wins,[k]:{mid,bid}}},k)-(+d.fee||0))+'</p><button data-act="partyoff">Ghi vào sổ rồi</button>';p.hidden=false}

/* ---------- Ghi dữ liệu ---------- */
let chain=Promise.resolve();
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,3200)}
function fail(e){toast(e&&e.code==='invalid_argument'?'Không có quyền ghi. Nhờ chủ hụi cấp quyền Contributor.':'Chưa lưu được, thử lại sau.')}
function saveDay(d){
  if(demo){const i=mem.days.findIndex(x=>x.id===d.id);i<0?mem.days.push(d):mem.days[i]=d;ui.dayId=d.id;render();return Promise.resolve(true)}
  const body=JSON.parse(JSON.stringify(d));delete body.id;
  {const i=real.days.findIndex(x=>x.id===d.id);i<0?real.days.push(d):real.days[i]=d;ui.dayId=d.id;render()}
  chain=chain.then(()=>db.doc('hui/'+d.id).set(body)).then(()=>{ui.dayId=d.id;return true}).catch(e=>{fail(e);return false});return chain}
function saveMine(col,patch){
  const id=myId();
  if(demo){const cur=mem[col][id]||{};mem[col][id]=col==='joins'?patch:{v:{...(cur.v||{}),...patch.v}};render();return Promise.resolve(true)}
  if(!id){toast('Cần đăng nhập Claude để thao tác.');return Promise.resolve(false)}
  const ref=db.doc(col+'/'+id);
  chain=chain.then(async()=>{const snap=await ref.get();if(snap.exists&&col!=='joins')await ref.update(patch);else await ref.set(patch);return true}).catch(e=>{fail(e);return false});return chain}
const clone=d=>JSON.parse(JSON.stringify(d));

/* ---------- Truy vấn thăm / báo chuyển (chỉ nhận của đúng tài khoản đã liên kết) ---------- */
function bidsFor(d,k){const out=[];for(const[uid,doc]of Object.entries(S().bids))for(const[key,v]of Object.entries(doc.v||{})){
  const p=key.split('_');if(p[0]!==d.id||+p[1]!==k)continue;const m=member(d,p[2]);
  if(!m||wonAt(d,m.id)||(!demo&&m.uid!==uid&&!(admin&&uid===me)))continue;const amt=Number(v.amt);
  if(!(amt>=0&&amt<=capBid(d.M,nOf(d),k,d.period)))continue;out.push({mid:m.id,amt})}
  return out.sort((a,b)=>b.amt-a.amt)}
function claimed(d,k,mid){const key=d.id+'_'+k+'_'+mid;const m=member(d,mid);return Object.entries(S().claims).some(([uid,doc])=>(demo||m.uid===uid)&&doc.v&&doc.v[key])}

/* ---------- Trạng thái ---------- */
function payee(d,k){const w=winOf(d,k);if(!w)return null;
  if(d.payTo==='owner')return {who:d.ownerName||'Chủ hụi',...(d.ownerBank||{})};
  const m=member(d,w.mid);return {who:m.name,bin:m.bin,acc:m.acc,accName:m.accName}}
const late=(d,k,mid)=>{const p=(d.paid||{})[k+'_'+mid];return p?parseD(p.at)>dueDate(d,k):today()>dueDate(d,k)};
function stats(d){const N=nOf(d),o=openedCount(d);let need=0,got=0,over=0;const per=[];
  for(let k=1;k<=o;k++){let n=0,g=0;d.members.forEach(m=>{const a=dueAmt(d,k,m.id);if(!a)return;n+=a;if(isPaid(d,k,m.id))g+=a;else if(today()>dueDate(d,k))over+=a});need+=n;got+=g;per.push({k,n,g})}
  let exposure=0;d.members.forEach(m=>{const j=wonAt(d,m.id);if(!j)return;exposure+=d.M*(N-o);for(let k=1;k<=o;k++)if(!isPaid(d,k,m.id))exposure+=dueAmt(d,k,m.id)});
  return {N,o,need,got,over,exposure,per,next:o<N?o+1:null}}
const spark=vals=>{if(vals.length<2)return '<svg viewBox="0 0 100 34"></svg>';const mx=Math.max(...vals),mn=Math.min(...vals),r=mx-mn||1;
  const p=vals.map((v,i)=>[4+i*92/(vals.length-1),29-(v-mn)/r*24]);return '<svg viewBox="0 0 100 34" preserveAspectRatio="none"><polyline fill="none" stroke="#1F3C70" stroke-width="1.4" points="'+p.map(a=>a.join(',')).join(' ')+'"/>'+p.map(a=>'<circle cx="'+a[0]+'" cy="'+a[1]+'" r="2" fill="#1F3C70"/>').join('')+'</svg>'};
const kpi=(v,l,s)=>'<div class="kpi"><div class="v">'+v+'</div><div class="l">'+l+'</div>'+(s?spark(s):'')+'</div>';

/* ---------- Các màn hình ---------- */
function vHome(d){
  const s=stats(d),M=d.M,nk=s.next,N=s.N;
  const rate=s.need?Math.round(s.got/s.need*100):100;
  let h='<div class="home"><div class="left">'+mam(d)+'</div><div class="right">';
  const mm=mine(d);
  if(!isAdmin()&&mm.length){h+='<div class="grid2">';mm.forEach(m=>{let owe=0;for(let k=1;k<=s.o;k++)if(!isPaid(d,k,m.id))owe+=dueAmt(d,k,m.id);
    if(owe)h+='<div class="navy"><div class="l">'+esc(m.name)+' đang cần góp</div><div class="v">'+fmt(owe)+'</div><div class="row" style="justify-content:center"><button data-act="tab" data-v="pay">Lấy mã QR góp hụi</button></div></div>'});h+='</div>'}
  h+='<div class="kpis">'+kpi(s.o+'/'+N,'Kỳ đã mở')+kpi(short(M*N),'Một dây mỗi kỳ')+kpi(rate+'%','Tiền đã thu')+kpi(short(s.exposure),'Hụi chết còn phải góp')+'</div>';
  const lateNames=d.members.filter(m=>{for(let k=1;k<=s.o;k++)if(dueAmt(d,k,m.id)&&!isPaid(d,k,m.id)&&today()>dueDate(d,k))return true;return false}).map(m=>m.name);
  h+='<div class="insight"><h4>Sổ tay nhắc việc</h4><p><strong>Tình hình:</strong> thu '+short(s.got)+' trên '+short(s.need)+', quá hạn '+short(s.over)+(lateNames.length?' ('+esc(lateNames.join(', '))+')':'')+'.</p><p><strong>Rủi ro:</strong> người đã hốt còn phải góp '+short(s.exposure)+'. Họ ngưng góp là cả xóm kẹt.</p><p><strong>Việc cần làm:</strong></p><ul>'+(s.over?'<li>Thu đủ '+short(s.over)+' trước khi giao hụi kỳ kế.</li>':'')+(nk?'<li>Nhận thăm kỳ '+nk+', trần '+short(capBid(M,N,nk,d.period))+'.</li>':'<li>Đối chiếu sổ rồi đóng dây.</li>')+'<li>Người mới vào phải xác minh được nơi ở và nguồn thu.</li></ul></div>';
  h+='<div class="grid2"><div class="panel scroll" style="grid-column:1/-1"><h4>Lịch các kỳ</h4><table><tr><th>Kỳ</th><th>Ngày mở</th><th>Người hốt</th><th class="num">Thăm</th><th class="num">Hốt được</th></tr>';
  for(let k=1;k<=N;k++){const w=winOf(d,k);h+='<tr><td>'+k+'</td><td>'+dm(kyDate(d,k))+'</td><td>'+(w?esc(member(d,w.mid).name):(k===nk?'<span class="badge">Sắp mở</span>':'<span class="muted">chờ</span>'))+'</td><td class="num">'+(w?short(w.bid):'')+'</td><td class="num">'+(w?short(potGross(d,k)-(+d.fee||0)):'')+'</td></tr>'}
  return h+'</table></div></div></div></div>'}

function vPay(d){
  const o=openedCount(d);if(!o)return '<div class="note">Chưa mở kỳ nào. Mã QR xuất hiện sau khi chủ hụi mở hụi, vì số tiền phụ thuộc tiền thăm.</div>';
  if(!ui.ky||ui.ky>o)ui.ky=o;const k=ui.ky,w=winOf(d,k),p=payee(d,k);
  let h='<div class="row"><select class="slicer" data-chg="ky">';for(let i=o;i>=1;i--)h+='<option value="'+i+'"'+(i===k?' selected':'')+'>Kỳ '+i+' · '+dmy(kyDate(d,i))+'</option>';
  h+='</select><span class="muted">Người hốt: <b>'+esc(member(d,w.mid).name)+'</b> · Hạn đóng '+dmy(dueDate(d,k))+'</span></div>';
  const payers=d.members.filter(m=>dueAmt(d,k,m.id)>0);
  let list=isAdmin()?payers:mine(d).filter(m=>dueAmt(d,k,m.id)>0);
  if(!isAdmin()&&!mine(d).length)return h+'<div class="note">'+(view?'Chọn tên của bạn ở đầu trang để xem phần phải góp.':'Tài khoản này chưa được gắn vào hụi viên nào. Vào tab Bà con để gửi yêu cầu.')+'</div>';
  h+='<div class="grid2"><div class="panel"><h4>'+(isAdmin()?'Thu tiền kỳ '+k:'Phần của tôi')+'</h4>';
  if(!list.length)h+='<div class="muted">Kỳ này bạn là người hốt, không phải đóng.</div>';
  list.forEach(m=>{const a=dueAmt(d,k,m.id),paid=isPaid(d,k,m.id),c=claimed(d,k,m.id);
    h+='<div class="item"><div class="who">'+faceOf(d,m)+'<div><b>'+esc(m.name)+'</b><div class="muted">'+fmt(a)+'</div></div></div><div class="row" style="margin:0">'+
    (paid?'<span class="ok">Đã nhận</span><button class="ghost sm" data-act="receipt" data-v="'+m.id+'">Biên nhận</button>':(c?'<span class="badge g">Đã báo chuyển</span>':late(d,k,m.id)?'<span class="bad">Quá hạn</span>':'<span class="muted">Chưa đóng</span>')+
    '<button class="sm" data-act="qr" data-v="'+m.id+'">Mã QR</button>')+
    (isAdmin()?'<button class="ghost sm" data-act="paid" data-v="'+m.id+'">'+(paid?'Hủy':'Xác nhận')+'</button>':'')+'</div></div>'});
  if(isAdmin()){const n=payers.reduce((s,m)=>s+dueAmt(d,k,m.id),0),g=payers.reduce((s,m)=>s+(isPaid(d,k,m.id)?dueAmt(d,k,m.id):0),0);
    h+='<div class="item"><b>Tổng đã thu</b><b>'+fmt(g)+' / '+fmt(n)+'</b></div><div class="row"><button class="ghost" data-act="remind">Tin nhắn nhắc đóng</button><button data-act="handed">'+((d.handed||{})[k]?'Đã giao hụi ngày '+dm(parseD(d.handed[k].at))+' (hủy)':'Xác nhận đã giao hụi')+'</button></div>'+(+d.fee?'<div class="muted" style="margin-top:6px">Hoa hồng chủ hụi mỗi kỳ: '+fmt(d.fee)+(d.payTo==='owner'?', trừ vào tiền giao cho người hốt.':', người hốt chuyển lại cho chủ hụi.')+'</div>':'')}
  h+='</div><div class="panel qr" id="qrbox">';
  const sel=list.find(m=>m.id===ui.payMid&&!isPaid(d,k,m.id))||list.find(m=>!isPaid(d,k,m.id));
  if(!sel)h+='<h4>Mã thanh toán</h4><div class="muted">Không còn khoản nào cần đóng.</div>';
  else{const a=dueAmt(d,k,sel.id),info=noMark('HUI '+d.code+' K'+k+' '+sel.name).slice(0,25);
    h+='<h4>'+esc(sel.name)+' đóng cho '+esc(p.who)+'</h4>';
    if(!demo&&!validBank(p))h+='<div class="note">Người nhận chưa có số tài khoản hợp lệ. Chủ hụi cập nhật ở tab Bà con.</div>';
    else h+='<canvas id="qr" data-pay="'+esc(demo?'QR MAU - KHONG CHUYEN TIEN':vietqr(p.bin,p.acc,a,info))+'"></canvas>'+(demo?'<div class="bad">QR MẪU, không chuyển tiền được</div>':'<div class="muted">Quét bằng app ngân hàng. Kiểm tra đúng tên người nhận trước khi chuyển.</div>')+
      '<div class="copyline"><span>Ngân hàng</span><b>'+esc(bankName(p.bin))+'</b></div><div class="copyline"><span>Số TK</span><b>'+esc(p.acc)+'</b><button class="ghost sm" data-act="copy" data-v="'+esc(p.acc)+'">Chép</button></div><div class="copyline"><span>Chủ TK</span><b>'+esc(p.accName||p.who)+'</b></div><div class="copyline"><span>Số tiền</span><b>'+fmt(a)+'</b><button class="ghost sm" data-act="copy" data-v="'+a+'">Chép</button></div><div class="copyline"><span>Nội dung</span><b>'+esc(info)+'</b><button class="ghost sm" data-act="copy" data-v="'+esc(info)+'">Chép</button></div><div class="row" style="justify-content:center">'+
      (downloads||demo?'<button class="ghost" data-act="saveqr" data-v="HUI-'+esc(noMark(d.code))+'-K'+k+'-'+esc(noMark(sel.name))+'">Lưu ảnh QR</button>':'')+
      (view&&sel.uid==='viewer'?'<button data-act="copy" data-v="'+esc(sel.name+' đã chuyển '+fmt(a)+' góp hụi kỳ '+k+', dây '+d.name+'.')+'">Chép tin báo đã chuyển</button>':'')+(!view&&sel.uid===myId()&&myId()?'<button data-act="claim" data-v="'+sel.id+'"'+(claimed(d,k,sel.id)?' disabled':'')+'>'+(claimed(d,k,sel.id)?'Chờ chủ hụi xác nhận':'Tôi đã chuyển')+'</button>':'')+'</div>'}
  return h+'</div></div><div class="note">Tiền đi thẳng giữa các tài khoản ngân hàng, app không giữ tiền và không tự kiểm tra sao kê. Người nhận đối chiếu tài khoản rồi mới bấm Xác nhận.</div>'}

function vBid(d){
  const s=stats(d),k=s.next;if(!k)return '<div class="note">Dây này đã mở đủ '+s.N+' kỳ.</div>';
  const cap=d.type==='khong'?0:capBid(d.M,s.N,k,d.period),alive=d.members.filter(m=>!wonAt(d,m.id));
  let h='<div class="grid2"><div class="navy"><div class="l">Kỳ '+k+' · mở ngày '+dmy(kyDate(d,k))+'</div><div class="v">'+fmt(cap)+'</div><div class="l">'+(d.type==='khong'?'Hụi không lãi, không bỏ thăm':'Trần tiền thăm ước tính (20%/năm)')+'</div></div><div class="card">';
  if(d.type!=='khong'&&k<s.N){const mm=mine(d).filter(m=>!wonAt(d,m.id));
    const targets=isAdmin()?alive:mm;
    if(targets.length){const sm=ui.draft.bidMid&&targets.some(m=>m.id===ui.draft.bidMid)?ui.draft.bidMid:targets[0].id;ui.draft.bidMid=sm;
      h+='<label for="bm">'+(isAdmin()?'Ghi thăm thay hụi viên':'Phần hụi của tôi')+'</label><select id="bm" data-draft="bidMid">'+targets.map(m=>'<option value="'+m.id+'"'+(m.id===sm?' selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select><label for="ba">Tiền thăm (đồng)</label><input id="ba" inputmode="numeric" data-draft="bidAmt" value="'+esc(ui.draft.bidAmt||'')+'" placeholder="Tối đa '+cap.toLocaleString('vi-VN')+'">'+(view?'<div class="row"><button data-act="bidmsg">Chép tin bỏ thăm</button></div><div class="muted" style="margin-top:6px">Dán tin này nhắn riêng cho chủ hụi.</div>':'<div class="row"><button data-act="bid">Gửi thăm kín</button></div><div class="muted" style="margin-top:6px">'+(WEB&&!demo?'Chủ hụi ghi thăm của từng người tại đây.':'Hụi viên khác không xem được thăm của bạn. Chủ hụi xem được.')+'</div>')}
    else h+='<div class="muted">'+(mine(d).length?'Bạn đã hốt rồi nên không bỏ thăm nữa.':'Chưa gắn tài khoản vào hụi viên.')+'</div>'}
  else h+='<div class="muted">'+(k===s.N?'Kỳ cuối: người còn lại nhận hụi, không cần thăm.':'Chủ hụi chọn người nhận theo thứ tự đã thỏa thuận.')+'</div>';
  h+='</div></div>';
  if(view)return h;
  if(!isAdmin()){const my=mine(d).map(m=>{const b=bidsFor(d,k).find(x=>x.mid===m.id);return b?esc(m.name)+': '+fmt(b.amt):''}).filter(Boolean);if(my.length)h+='<div class="note">Thăm đã gửi: '+my.join(', ')+'</div>';return h}
  const bids=bidsFor(d,k);
  h+='<h2>Mở hụi kỳ '+k+'</h2><div class="panel"><h4>Thăm đã nhận ('+bids.length+')</h4>'+(bids.length?bids.map((b,i)=>'<div class="item"><b>'+esc(member(d,b.mid).name)+'</b><span class="badge'+(i?' g':'')+'">'+fmt(b.amt)+'</span></div>').join(''):'<div class="muted">Chưa có thăm.</div>');
  if(k<s.N&&d.type!=='khong'&&bids.length)h+='<div class="row"><button data-act="open">Mở thăm: cao nhất hốt</button></div><div class="muted" style="margin-top:6px">Bằng thăm thì app bốc ngẫu nhiên.</div>';
  const pick=ui.draft.pick&&alive.some(m=>m.id===ui.draft.pick)?ui.draft.pick:alive[0].id;ui.draft.pick=pick;
  h+='<label for="pk">'+(bids.length?'Hoặc chỉ định':'Chỉ định')+' người hốt (thăm 0đ, theo thỏa thuận)</label><select id="pk" data-draft="pick">'+alive.map(m=>'<option value="'+m.id+'"'+(m.id===pick?' selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select><div class="row"><button class="ghost" data-act="assign">Chỉ định</button>'+(alive.length>1?'<button class="ghost" data-act="lot">Bốc ngẫu nhiên</button>':'')+(s.o?'<button class="ghost" data-act="undo">Hủy kỳ '+s.o+' vừa mở</button>':'')+'</div></div>';
  return h}

function vBook(d){
  const s=stats(d);let h='<h2>Sổ hụi</h2><div class="panel scroll"><table class="matrix"><tr><th>Hụi viên</th>';
  for(let k=1;k<=s.N;k++)h+='<th>K'+k+'<br><span class="muted">'+dm(kyDate(d,k))+'</span></th>';h+='<th class="num">Đã đóng</th><th class="num">Đã hốt</th></tr>';
  let tp=0,th=0;d.members.forEach(m=>{h+='<tr><td>'+esc(m.name)+'</td>';let paid=0,got=0;
    for(let k=1;k<=s.N;k++){const w=winOf(d,k);if(!w)h+='<td class="h0">·</td>';else if(w.mid===m.id){got=potGross(d,k)-(+d.fee||0);h+='<td class="h3">Hốt</td>'}else{const a=dueAmt(d,k,m.id);if(isPaid(d,k,m.id)){paid+=a;h+='<td class="h2">'+short(a)+'</td>'}else h+='<td class="h1">'+(late(d,k,m.id)?'<span class="bad">!</span> ':'')+short(a)+'</td>'}}
    tp+=paid;th+=got;h+='<td class="num">'+short(paid)+'</td><td class="num">'+(got?short(got):'·')+'</td></tr>'});
  h+='<tr class="total"><td>Tổng</td><td colspan="'+s.N+'"></td><td class="num">'+short(tp)+'</td><td class="num">'+short(th)+'</td></tr></table></div><div class="note">Ô xanh: đã góp. Ô vàng: chưa góp, dấu ! là quá hạn. Ô đỏ: kỳ hốt.</div>';
  if(downloads||demo)h+='<div class="row"><button class="ghost" data-act="csv">Tải sổ hụi (CSV)</button></div>';
  return h}

const bankForm=(m,p)=>'<label>Ngân hàng</label><select id="'+p+'bin"><option value="">Chọn ngân hàng</option>'+BANKS.map(b=>'<option value="'+b[0]+'"'+(m.bin===b[0]?' selected':'')+'>'+b[1]+'</option>').join('')+'</select><label>Số tài khoản</label><input id="'+p+'acc" value="'+esc(m.acc||'')+'"><label>Tên chủ tài khoản</label><input id="'+p+'name2" value="'+esc(m.accName||'')+'">';

function vMembers(d){
  let h='';const joins=Object.entries(S().joins).filter(([uid])=>!S().days.some(x=>x.members.some(m=>m.uid===uid)));
  if(view){}else if(!isAdmin()){const mm=mine(d);
    h+='<h2>Tài khoản của tôi</h2><div class="card">'+(mm.length?'Đã đăng nhập với vai trò: <b>'+mm.map(m=>esc(m.name)).join(', ')+'</b>':joinForm())+'</div>'}
  else if(joins.length){h+='<h2>Yêu cầu tham gia</h2><div class="panel">'+joins.map(([uid,j])=>'<div class="item"><div><b>'+esc(j.name)+'</b><div class="muted">Tài khoản: <span data-uid="'+esc(uid)+'">đang tải</span></div></div><div class="row" style="margin:0"><select data-link="'+esc(uid)+'" style="width:auto"><option value="">Gắn vào...</option>'+d.members.filter(m=>!m.uid).map(m=>'<option value="'+m.id+'">'+esc(m.name)+'</option>').join('')+'</select></div></div>').join('')+'<div class="muted">Gọi điện xác nhận đúng người trước khi gắn.</div></div>'}
  h+='<h2>Danh sách hụi viên ('+d.members.length+')</h2><div class="panel roster">';
  const o=openedCount(d);
  d.members.forEach((m,i)=>{let lateN=0;for(let k=1;k<=o;k++)if(dueAmt(d,k,m.id)&&late(d,k,m.id))lateN++;const j=wonAt(d,m.id);
    h+='<div class="item"><div class="who">'+face(i)+'<div><b>'+esc(m.name)+'</b> '+(j?'<span class="badge">Hụi chết K'+j+'</span>':'<span class="badge g">Hụi sống</span>')+'<div class="muted">'+(m.acc?esc(bankName(m.bin))+' · '+maskAcc(m.acc):'Chưa có tài khoản ngân hàng')+(WEB?'':' · '+(m.uid?'Đã gắn đăng nhập':'Chưa đăng nhập'))+(lateN?' · <span class="bad">trễ '+lateN+' kỳ</span>':'')+'</div></div></div>'+(isAdmin()?'<div class="row">'+(WEB?'<button class="sm" data-act="mlink" data-v="'+m.id+'">Link riêng</button>'+(cloud&&(cloud.shares['hui/'+d.id]||{})[m.id]?'<button class="ghost sm" data-act="munlink" data-v="'+m.id+'">Thu hồi</button>':''):'')+'<button class="ghost sm" data-act="editm" data-v="'+m.id+'">Sửa</button></div>':'')+'</div>'});
  h+='</div>';
  if(isAdmin()&&WEB)h+=webBox();
  if(isAdmin())h+='<div class="row"><button data-act="new">+ Tạo dây hụi mới</button><button class="ghost" data-act="del">Xóa dây này</button></div>';
  if(isAdmin()&&!WEB)h+='<div class="note">Trang này chỉ chủ hụi xem được. Link riêng cho hụi viên tạo ở bản web. Chuyển sổ sang bản web: tải bản sao lưu ở đây rồi bấm Khôi phục bên đó.</div><div class="row"><button class="ghost" data-act="backup">Tải bản sao lưu</button></div>';
  return h}
const cloudBox=()=>cloud?'<div class="card" style="margin-top:14px"><h4>Sổ đám mây</h4><div class="muted">Đăng nhập: <b>'+esc(cloud.email)+'</b> · '+({ok:'đã lưu',saving:'đang lưu...',err:'chưa lưu được, đang thử lại'}[cloud.status]||'')+'. Sổ lưu trên máy chủ, mở bằng tài khoản này ở máy nào cũng thấy. Link riêng của hụi viên luôn cập nhật theo sổ.</div><div class="row"><button class="ghost" data-act="cl_out">Đăng xuất</button></div></div>':'<div class="card" style="margin-top:14px"><h4>Đăng nhập để lưu sổ lên đám mây</h4><div class="muted">'+(cloudMsg?'<span class="bad">'+esc(cloudMsg)+'</span> ':'')+'Chưa đăng nhập thì sổ chỉ nằm trong trình duyệt này. Đăng nhập (chủ hụi) để sổ không mất, mở được trên nhiều máy, và link riêng của hụi viên tự cập nhật.</div><label for="cl_em">Email</label><input id="cl_em" type="email" autocomplete="email" inputmode="email"><label for="cl_pw">Mật khẩu (ít nhất 8 ký tự)</label><input id="cl_pw" type="password" autocomplete="current-password"><div class="row"><button data-act="cl_in">Đăng nhập</button><button class="ghost" data-act="cl_up">Tạo tài khoản</button></div></div>';
const webBox=()=>'<div class="grid2"><div class="card"><h4>Link riêng từng người</h4><div class="muted">Bấm "Link riêng" cạnh tên rồi nhắn riêng cho đúng người. Họ thấy mâm hụi, tên bà con và phần của mình. Không có số tài khoản của người khác (trừ người họ đang phải chuyển tiền), không biết ai còn nợ. '+(cloud?'Link luôn cập nhật theo sổ, không cần gửi lại. Bấm Thu hồi để khóa link.':'Sổ thay đổi thì gửi link mới (đăng nhập ở Đồ nghề để link tự cập nhật).')+'</div></div><div class="card"><h4>Sao lưu sổ</h4><div class="muted">'+(cloud?'Sổ đã lưu trên đám mây. Vẫn nên tải bản sao thỉnh thoảng.':'Sổ chỉ nằm trong trình duyệt của máy này. Xóa dữ liệu trình duyệt là mất, nhớ tải bản sao sau mỗi kỳ.')+'</div><div class="row"><button data-act="backup">Tải bản sao lưu</button><label class="btn ghost" style="margin:0">Khôi phục<input type="file" id="restore" accept=".json,application/json" hidden></label></div></div></div>';
const joinForm=()=>{const sent=S().joins[myId()];return (sent?'<div class="note" style="margin:0 0 8px">Đã gửi yêu cầu với tên "'+esc(sent.name)+'". Chờ chủ hụi gắn tài khoản.</div>':'')+'<label for="jn">Tên của bạn trong dây hụi</label><input id="jn" data-draft="join" maxlength="60" value="'+esc(ui.draft.join||'')+'"><div class="row"><button data-act="join">Gửi yêu cầu đăng nhập</button></div>'};

function simOut(){
  const x=ui.sim,r=simulate(x.M,x.N,x.period,x.frac/100,x.save/100,x.fee);
  const mx=Math.max(...r.rows.map(a=>Math.abs(a.net)),1);
  const pct=v=>v===null?'n/a':(v*100).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%';
  let h='';
  const ev=r.extra-x.risk/100*(r.rows[x.N-1].pot);
  h+='<div class="kpis">'+kpi(pct(r.lastYield),'Lãi/năm của người hốt cuối')+kpi(pct(r.firstCost),'Giá vốn/năm của người hốt đầu')+kpi(short(r.extra),'Hơn gửi tiết kiệm')+kpi(pct(r.breakeven),'Rủi ro hòa vốn')+'</div>';
  h+='<div class="panel" style="margin-top:14px"><h4>Lời (+) / lỗ lãi (−) theo thứ tự hốt</h4><div class="bars">'+r.rows.map((a,i)=>{const hh=Math.round(Math.abs(a.net)/mx*70);const lab=x.N<=14?'<span>'+(a.net>0?'+':'')+(a.net/1e6).toFixed(1)+'</span>':'';return '<div class="bar"><div class="t">'+(a.net>=0?lab+'<i class="'+(i===x.N-1?'top':'')+'" style="height:'+hh+'px"></i>':'')+'</div><div class="b">'+(a.net<0?'<i style="height:'+hh+'px"></i>'+lab:'')+'</div><em>'+(x.N<=24||i%5===0?a.p:'')+'</em></div>'}).join('')+'</div><div class="muted">Đơn vị: triệu đồng. Trục ngang: kỳ hốt.</div></div>';
  h+='<div class="insight"><p><strong>Tình hình:</strong> người hốt cuối lời '+fmt(r.rows[x.N-1].net)+', người hốt đầu trả lãi '+fmt(-r.rows[0].net)+'.</p><p><strong>Ý nghĩa:</strong> so với gửi tiết kiệm '+x.save+'%/năm, người hốt cuối chênh '+fmt(r.extra)+'. Trừ rủi ro '+x.risk+'% mất trắng, còn '+fmt(ev)+'.</p><p><strong>Nên làm:</strong> '+(ev<=0?'phần lãi thêm không đủ bù rủi ro. Chỉ nên chơi nếu giá trị chính là kỷ luật tiết kiệm.':'có lãi kỳ vọng trên giấy, chỉ tham gia khi kiểm chứng được chủ hụi và số tiền mất được không làm vỡ kế hoạch gia đình.')+'</p><p class="muted">Giả định: lãi tiết kiệm do bạn nhập; mất trắng tính trên toàn bộ tiền hốt của người cuối.</p></div>';
  return h}
function vTools(d){
  const x=ui.sim;
  const inp=(k,l)=>'<div><label for="s_'+k+'">'+l+'</label><input id="s_'+k+'" data-sim="'+k+'" inputmode="decimal" value="'+x[k]+'"></div>';
  let h=(WEB&&!view&&!demo?cloudBox():'')+'<h2>1. Máy tính lãi: dây này có đáng chơi?</h2><div class="card"><div class="grid2" style="margin:0;grid-template-columns:1fr 1fr;gap:8px">'+inp('M','Tiền một phần/kỳ')+inp('N','Số phần (3 đến 60)')+inp('frac','Thăm = % của trần')+inp('save','Lãi tiết kiệm %/năm')+inp('fee','Hoa hồng/kỳ')+inp('risk','Xác suất mất trắng %')+'</div><label for="s_period">Chu kỳ</label><select id="s_period" data-sim="period">'+Object.entries(PERIODS).map(([k,v])=>'<option value="'+k+'"'+(x.period===k?' selected':'')+'>'+v.label+'</option>').join('')+'</select></div><div id="simout">'+simOut()+'</div>';
  if(!d||view)return h;
  const total=d.M*nOf(d),mineDays=S().days.length,must=total>=1e8||mineDays>=2;
  h+='<h2>2. Kiểm tra pháp lý</h2><div class="card"><div class="item"><span>Giá trị các phần hụi một kỳ: <b>'+fmt(total)+'</b> · số dây trong app: <b>'+mineDays+'</b></span>'+(must?'<span class="bad">Phải thông báo UBND cấp xã</span>':'<span class="ok">Chưa tới ngưỡng thông báo</span>')+'</div><div class="item">Thỏa thuận dây hụi lập thành văn bản</div><div class="item">Có sổ hụi, cấp biên nhận khi góp và lĩnh</div><div class="item">Tiền thăm không vượt trần 20%/năm (app chặn khi bỏ thăm)</div><div class="muted">Mức phạt theo Điều 19 NĐ 282/2025 (từ 15/12/2025): 2 đến 5 triệu nếu thiếu thỏa thuận, sổ, biên nhận; 5 đến 10 triệu nếu không thông báo khi từ 100 triệu/kỳ hoặc từ 2 dây.</div></div>';
  const nk=openedCount(d)+1;
  h+='<h2>3. Tiện ích</h2><div class="card"><div class="row" style="margin:0"><button class="ghost" data-act="agree">Bản nháp thỏa thuận dây hụi</button><button class="ghost" data-act="notice">Mẫu thông báo UBND</button><button class="ghost" data-act="remind">Tin nhắn nhắc đóng</button>';
  if(nk<=nOf(d)){const a=kyDate(d,nk),b=new Date(a);b.setDate(b.getDate()+1);const f=z=>iso(z).replace(/-/g,'');
    h+='<a class="btn ghost" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Mở hụi '+d.name+' kỳ '+nk)+'&dates='+f(a)+'/'+f(b)+'">Nhắc lịch kỳ '+nk+' vào Google Calendar</a>'}
  return h+'</div></div>'}

/* ---------- Hộp thoại ---------- */
function modal(title,html){$('#modal').innerHTML='<h3>'+esc(title)+'</h3>'+html;$('#overlay').hidden=false}
const closeM=()=>{$('#overlay').hidden=true;$('#modal').innerHTML=''};
function ask(title,text,yes){modal(title,'<p style="margin:10px 0">'+esc(text)+'</p><div class="row"><button id="yes">Đồng ý</button><button class="ghost" data-act="close">Không</button></div>');$('#yes').onclick=()=>{closeM();yes()}}
function textDoc(title,text,file){modal(title,'<textarea class="doc" id="tx" readonly></textarea><div class="row"><button data-act="copytx">Chép</button>'+(downloads?'<button class="ghost" id="dl">Tải .txt</button>':'')+'<button class="ghost" data-act="close">Đóng</button></div>');
  $('#tx').value=text;const b=$('#dl');if(b)b.onclick=()=>dl(file+'.txt',text)}
async function dl(filename,data){if(!downloads){toast('Bản này chưa tải được file.');return}try{await downloads.save({filename,data})}catch(e){if(e.code!=='declined')toast('Không tải được file.')}}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Đã chép')}catch(e){if($('#overlay').hidden)textDoc('Chép thủ công',String(t),'tin-nhan');else toast('Hãy giữ vào chữ để chép thủ công.')}}

function formNew(){const t=iso(today());
  modal('Tạo dây hụi',
  '<label>Tên dây</label><input id="f_name" placeholder="VD: Hụi tháng 5 triệu"><label>Danh sách hụi viên (mỗi dòng một phần hụi)</label><textarea id="f_mem" rows="6"></textarea><label>Tiền một phần mỗi kỳ (đồng)</label><input id="f_M" inputmode="numeric" value="5000000"><label>Chu kỳ</label><select id="f_period">'+Object.entries(PERIODS).map(([k,v])=>'<option value="'+k+'">'+v.label+'</option>').join('')+'</select><label>Ngày mở kỳ 1</label><input type="date" id="f_start" value="'+t+'"><label>Loại hụi</label><select id="f_type"><option value="lai">Có lãi (bỏ thăm)</option><option value="khong">Không lãi</option></select><label>Hoa hồng chủ hụi mỗi kỳ (đồng)</label><input id="f_fee" inputmode="numeric" value="0"><label>Số ngày được đóng sau ngày mở</label><input id="f_grace" inputmode="numeric" value="2"><label>Hụi viên chuyển tiền cho</label><select id="f_payTo"><option value="winner">Thẳng người hốt (khuyên dùng)</option><option value="owner">Chủ hụi gom rồi giao</option></select><label>Tên chủ hụi</label><input id="f_owner">'+bankForm({},'f_')+'<div class="row"><button data-act="create">Tạo dây</button><button class="ghost" data-act="close">Hủy</button></div>')}
function create(){const g=id=>$('#'+id).value.trim();
  const names=g('f_mem').split('\n').map(s=>s.trim()).filter(Boolean),M=num(g('f_M'));
  if(!g('f_name'))return toast('Nhập tên dây.');if(names.length<3||names.length>60)return toast('Cần từ 3 đến 60 phần hụi.');if(M<10000)return toast('Tiền một phần quá nhỏ.');if(!g('f_start'))return toast('Chọn ngày mở kỳ 1.');
  if(num(g('f_fee'))>=M)return toast('Hoa hồng phải nhỏ hơn một phần hụi.');
  const d={id:'d'+rid(),name:g('f_name').slice(0,60),code:rid().slice(0,4).toUpperCase(),M,period:g('f_period'),start:g('f_start'),type:g('f_type'),fee:num(g('f_fee')),grace:Math.min(num(g('f_grace')),30),payTo:g('f_payTo'),ownerName:g('f_owner'),ownerBank:{bin:g('f_bin'),acc:g('f_acc').replace(/\s/g,''),accName:g('f_name2')},members:names.map((n,i)=>({id:'m'+(i+1),name:n.slice(0,60),bin:'',acc:'',accName:'',uid:''})),wins:{},paid:{},handed:{}};
  closeM();saveDay(d).then(ok=>{if(ok){ui.tab='members';render();toast('Đã tạo. Nhập tài khoản ngân hàng cho từng người.')}})}
function formMember(d,m){modal('Sửa hụi viên','<label>Tên</label><input id="m_name" value="'+esc(m.name)+'">'+bankForm(m,'m_')+(m.uid?'<label><input type="checkbox" id="m_unlink" style="width:auto"> Gỡ tài khoản đăng nhập</label>':(myId()?'<label><input type="checkbox" id="m_self" style="width:auto"> Phần hụi này là của tôi</label>':''))+'<div class="row"><button id="msave">Lưu</button><button class="ghost" data-act="close">Hủy</button></div>');
  $('#msave').onclick=()=>{const n=clone(d),t=member(n,m.id);t.name=$('#m_name').value.trim().slice(0,60)||t.name;t.bin=$('#m_bin').value;t.acc=$('#m_acc').value.replace(/\s/g,'');t.accName=$('#m_name2').value.trim();if($('#m_unlink')&&$('#m_unlink').checked)t.uid='';if($('#m_self')&&$('#m_self').checked)t.uid=myId();
    if(t.acc&&!validBank(t))return toast('Chọn ngân hàng và nhập số tài khoản hợp lệ.');closeM();saveDay(n)}}

function setWin(d,k,mid,bid){const n=clone(d);n.wins=n.wins||{};n.wins[k]={mid,bid,at:iso(today())};saveDay(n).then(ok=>{if(ok){ui.ky=k;party(n,mid,k,bid);toast('Kỳ '+k+': '+member(n,mid).name+' hốt, thăm '+fmt(bid))}})}
const rand=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};

const docs={
 agree:d=>'THỎA THUẬN VỀ DÂY HỤI (BẢN NHÁP)\nĐối chiếu Nghị định 19/2019/NĐ-CP trước khi ký.\n\nTên dây: '+d.name+'\nChủ hụi: '+(d.ownerName||'........')+'  CCCD: ........  Nơi cư trú: ........\nSố phần hụi: '+nOf(d)+'. Giá trị một phần: '+fmt(d.M)+' mỗi kỳ.\nThời gian: từ '+dmy(kyDate(d,1))+' đến '+dmy(kyDate(d,nOf(d)))+', '+PERIODS[d.period].label.toLowerCase()+'.\nThể thức góp: chuyển khoản trong '+d.grace+' ngày từ ngày mở kỳ, '+(d.payTo==='winner'?'chuyển thẳng cho người lĩnh hụi':'chuyển cho chủ hụi để giao cho người lĩnh')+'.\nThể thức lĩnh: '+(d.type==='lai'?'bỏ thăm kín, thăm cao nhất lĩnh; lãi không vượt giới hạn pháp luật (20%/năm).':'theo thứ tự thỏa thuận, không lãi.')+'\nHoa hồng chủ hụi: '+fmt(d.fee)+' mỗi kỳ.\nChậm góp, chậm giao: lãi ........ %/năm, phạt vi phạm ........\nChuyển giao phần hụi, ra khỏi dây, chấm dứt dây: ........\nSổ hụi: chủ hụi lập và giữ; thành viên được xem, sao chụp và nhận biên nhận.\n\nDANH SÁCH THÀNH VIÊN (họ tên, CCCD, nơi cư trú, chữ ký)\n'+d.members.map((m,i)=>(i+1)+'. '+m.name+'  ........').join('\n'),
 notice:d=>'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n\nTHÔNG BÁO VỀ VIỆC TỔ CHỨC DÂY HỤI\nKính gửi: Ủy ban nhân dân xã/phường ........\n\nTôi là: '+(d.ownerName||'........')+'  CCCD: ........\nNơi cư trú: ........\nTổ chức dây hụi: '+d.name+'\nThời gian: từ '+dmy(kyDate(d,1))+' đến '+dmy(kyDate(d,nOf(d)))+'\nSố thành viên (phần hụi): '+nOf(d)+'\nGiá trị các phần hụi tại một kỳ mở hụi: '+fmt(d.M*nOf(d))+'\n\nTôi cam kết thông báo bổ sung khi thông tin thay đổi.\n\nNgày ... tháng ... năm ...\nNgười thông báo (ký, ghi rõ họ tên)'
};
function remindText(d){const o=openedCount(d);if(!o)return null;const k=ui.ky&&ui.ky<=o?ui.ky:o,p=payee(d,k);if(!d.members.some(m=>dueAmt(d,k,m.id)&&!isPaid(d,k,m.id)))return null;
  return '['+d.name+'] Kỳ '+k+', hạn góp '+dmy(dueDate(d,k))+'.\nNgười nhận: '+(p.accName||p.who)+(p.acc?', '+bankName(p.bin)+', số tài khoản đuôi '+String(p.acc).slice(-4):'')+'.\nMỗi người xem số tiền và mã QR trong link riêng của mình.\nCảm ơn bà con.'}

/* ---------- Sự kiện ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,v=b.dataset.v,d=day();
  const k=d?(ui.ky||openedCount(d)):0;
  if(a==='tab'){ui.tab=v;render();scrollTo(0,0)}
  else if(a==='close')closeM();
  else if(a==='partyoff')$('#party').hidden=true;
  else if(a==='seat'){ui.seat=v;render();const el=document.querySelector('.seat[data-v="'+v+'"]');if(el)el.focus({preventScroll:true})}
  else if(a==='demo'){demo=true;mem=demoData();ui.dayId='demo';ui.ky=0;ui.draft={};ui.tab='home';render()}
  else if(a==='exitdemo'){demo=false;ui.dayId=null;ui.ky=0;ui.draft={};render()}
  else if(a==='role'){ui.demoRole=ui.demoRole==='admin'?'member':'admin';ui.draft={};ui.payMid=null;render()}
  else if(a==='new')formNew();
  else if(a==='bidmsg'){const sl=view||memberSlice(mem.days[0],'m7',true),raw=(ui.draft.bidAmt||'').trim(),amt=num(raw);if(!raw)return toast('Nhập tiền thăm.');if(amt>sl.next.cap)return toast('Vượt trần '+fmt(sl.next.cap)+'.');copy(sl.me.name+' bỏ thăm kỳ '+sl.next.k+', dây '+sl.name+': '+fmt(amt))}
  else if(a==='bseat'){ui.bseat=+v;render();const el=document.querySelector('.seat[data-v="'+v+'"]');if(el)el.focus({preventScroll:true})}
  else if(a==='saveqr'){const c=$('#qr');if(c)c.toBlob(bl=>dl(v+'.png',bl))}
  else if(a==='create')create();
  else if(a==='copy')copy(v);
  else if(a==='copytx')copy($('#tx').value);
  else if(a==='backup')dl('sao-luu-hui-'+iso(today())+'.json',JSON.stringify({app:'hui-xom-minh',data:WEB?local.dump():Object.fromEntries(real.days.map(x=>{const b={...x};delete b.id;return ['hui/'+x.id,b]}))}));
  else if(a==='mlink'){if(!WEB)return;const x=day(),m=member(x,v),base=location.href.split('#')[0],msg=u=>'Chào '+m.name+', đây là phần hụi của riêng bạn. Đừng chuyển link cho người khác.\n'+u;
    if(cloud&&!demo){toast('Đang tạo link...');cloud.flush().then(()=>cloud.share('hui/'+x.id,v,memberSlice(x,v,false))).then(t=>{render();textDoc('Link riêng của '+m.name,msg(base+'#m='+t)+'\n(Link luôn cập nhật theo sổ. Chủ hụi thu hồi được bất cứ lúc nào.)','link-'+noMark(m.name))}).catch(e=>toast('Không tạo được link: '+((e&&e.message)||'lỗi mạng')))}
    else packSlice(memberSlice(x,v,demo)).then(p=>textDoc('Link riêng của '+m.name,msg(base+'#p='+p),'link-'+noMark(m.name)))}
  else if(a==='munlink'){if(!cloud)return;const x=day(),m=member(x,v);ask('Thu hồi link','Link riêng của '+m.name+' sẽ ngừng mở được ngay. Tạo lại link mới khi cần.',()=>cloud.unshare('hui/'+x.id,v).then(()=>{render();toast('Đã thu hồi link')}).catch(()=>toast('Chưa thu hồi được, thử lại.')))}
  else if(a==='cl_in'||a==='cl_up'){const em=($('#cl_em').value||'').trim(),pw=$('#cl_pw').value||'';if(!/^\S+@\S+\.\S+$/.test(em))return toast('Nhập email đúng định dạng.');if(pw.length<8)return toast('Mật khẩu cần ít nhất 8 ký tự.');
    b.disabled=true;toast(a==='cl_up'?'Đang tạo tài khoản...':'Đang đăng nhập...');
    (a==='cl_up'?sbAuth.signUp(em,pw):sbAuth.signIn(em,pw)).then(async s=>{
      if(!s){b.disabled=false;return modal('Kiểm tra email','<p style="margin:10px 0">Em đã gửi thư xác nhận tới '+esc(em)+'. Mở thư, bấm xác nhận, rồi quay lại đây bấm Đăng nhập.</p><div class="row"><button data-act="close">Đóng</button></div>')}
      try{const c=await cloudBackend(s);const mine=local&&!local.cloud?local.dump():{};
        const n=Object.keys(mine).filter(k=>k.startsWith('hui/')).length;
        if(c.empty()&&n&&await new Promise(ok=>{modal('Chuyển sổ lên đám mây','<p style="margin:10px 0">Máy này đang có '+n+' dây hụi. Chuyển lên tài khoản '+esc(s.email)+'?</p><div class="row"><button id="c_y">Chuyển lên</button><button class="ghost" id="c_n">Để trống</button></div>');$('#c_y').onclick=()=>{closeM();ok(true)};$('#c_n').onclick=()=>{closeM();ok(false)}}))c.replace(clone(mine));
        await c.flush();location.reload()}catch(e){sbSave(null);b.disabled=false;toast('Đăng nhập được nhưng chưa tải được sổ: '+e.message)}
    }).catch(e=>{b.disabled=false;toast(e.message||'Không đăng nhập được.')})}
  else if(a==='cl_out'){const go=()=>{sbAuth.signOut(cloud.sess).then(()=>location.reload())};if(cloud.status==='saving'||cloud.status==='err')cloud.flush().then(go);else go()}
  else if(a==='join'){const n=(ui.draft.join||'').trim();if(!n)return toast('Nhập tên của bạn.');saveMine('joins',{name:n.slice(0,60),at:iso(today())}).then(ok=>ok&&toast('Đã gửi yêu cầu'))}
  else if(!d)return;
  else if(a==='qr'){ui.payMid=v;render();$('#qrbox').scrollIntoView({behavior:'smooth'})}
  else if(a==='claim')saveMine('claims',{v:{[d.id+'_'+k+'_'+v]:{at:iso(today())}}}).then(ok=>ok&&toast('Đã báo, chờ xác nhận'));
  else if(a==='paid'){const n=clone(d),key=k+'_'+v;n.paid=n.paid||{};if(n.paid[key])delete n.paid[key];else{let at=iso(today());for(const doc of Object.values(S().claims)){const c=(doc.v||{})[d.id+'_'+key];if(c&&/^\d{4}-\d\d-\d\d$/.test(c.at)&&c.at<at&&claimed(d,k,v))at=c.at}n.paid[key]={at}}saveDay(n)}
  else if(a==='handed'){const n=clone(d);n.handed=n.handed||{};if(n.handed[k]){delete n.handed[k];return saveDay(n)}
    const un=d.members.filter(m=>dueAmt(d,k,m.id)&&!isPaid(d,k,m.id)).length;const go=()=>{n.handed[k]={at:iso(today())};saveDay(n)};
    un?ask('Còn '+un+' người chưa đóng','Vẫn xác nhận đã giao hụi kỳ '+k+'?',go):go()}
  else if(a==='receipt'){const m=member(d,v),p=(d.paid||{})[k+'_'+v],py=payee(d,k);textDoc('Biên nhận','BIÊN NHẬN GÓP HỤI\nDây: '+d.name+' (mã '+d.code+')\nKỳ: '+k+' ('+dmy(kyDate(d,k))+')\nNgười góp: '+m.name+'\nSố tiền: '+fmt(dueAmt(d,k,v))+'\nNgười nhận: '+py.who+'\nNgày xác nhận: '+dmy(parseD(p.at))+'\n\nChủ hụi (ký): ........','bien-nhan-K'+k+'-'+noMark(m.name))}
  else if(a==='remind'){const t=remindText(d);t?textDoc('Tin nhắn nhắc đóng (dán vào Zalo)',t,'nhac-dong'):toast('Không còn ai nợ ở kỳ này.')}
  else if(a==='agree')textDoc('Thỏa thuận dây hụi',docs.agree(d),'thoa-thuan-hui');
  else if(a==='notice')textDoc('Thông báo UBND',docs.notice(d),'thong-bao-ubnd');
  else if(a==='bid'){const K=openedCount(d)+1,cap=capBid(d.M,nOf(d),K,d.period),raw=(ui.draft.bidAmt||'').trim(),amt=num(raw),mid=ui.draft.bidMid;
    if(!raw)return toast('Nhập tiền thăm.');if(amt>cap)return toast('Vượt trần '+fmt(cap)+'. Phần vượt không có hiệu lực.');
    saveMine('bids',{v:{[d.id+'_'+K+'_'+mid]:{amt}}}).then(ok=>{if(ok){ui.draft.bidAmt='';render();toast('Đã gửi thăm')}})}
  else if(a==='open'){const K=openedCount(d)+1,bs=bidsFor(d,K);if(!bs.length)return;const top=bs.filter(x=>x.amt===bs[0].amt),w=top[rand(top.length)];ask('Mở thăm kỳ '+K,member(d,w.mid).name+' có thăm cao nhất '+fmt(w.amt)+(top.length>1?' (bốc ngẫu nhiên trong '+top.length+' người bằng thăm)':'')+'. Ghi vào sổ?',()=>setWin(d,K,w.mid,w.amt))}
  else if(a==='assign'){const K=openedCount(d)+1,mid=ui.draft.pick;ask('Chỉ định người hốt',member(d,mid).name+' hốt kỳ '+K+', thăm 0đ?',()=>setWin(d,K,mid,0))}
  else if(a==='lot'){const K=openedCount(d)+1,al=d.members.filter(m=>!wonAt(d,m.id));ask('Bốc ngẫu nhiên','Bốc một người trong '+al.length+' phần hụi sống cho kỳ '+K+', thăm 0đ?',()=>setWin(d,K,al[rand(al.length)].id,0))}
  else if(a==='undo'){const K=openedCount(d);if(Object.keys(d.paid||{}).some(x=>x.startsWith(K+'_'))||(d.handed||{})[K])return toast('Kỳ này đã có xác nhận thu hoặc giao tiền, hủy xác nhận trước.');ask('Hủy kỳ '+K,'Xóa kết quả mở hụi kỳ '+K+'?',()=>{const n=clone(d);delete n.wins[K];saveDay(n)})}
  else if(a==='editm')formMember(d,member(d,v));
  else if(a==='del')ask('Xóa dây hụi','Xóa "'+d.name+'" và toàn bộ sổ? Nên tải CSV trước. Không khôi phục được.',()=>{if(demo){mem.days=mem.days.filter(x=>x.id!==d.id);render()}else{chain=chain.then(()=>db.doc('hui/'+d.id).delete()).catch(fail)}});
  else if(a==='csv'){const q=s=>'"'+String(s).replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')+'"';const rows=[['Kỳ','Ngày','Hụi viên','Vai trò','Số tiền','Tiền thăm','Ngày xác nhận']];
    for(let i=1;i<=openedCount(d);i++){const w=winOf(d,i);d.members.forEach(m=>{const hot=w.mid===m.id;rows.push([i,dmy(kyDate(d,i)),m.name,hot?'Lĩnh':'Góp',hot?potGross(d,i)-(+d.fee||0):dueAmt(d,i,m.id),w.bid,hot?((d.handed||{})[i]||{}).at||'':((d.paid||{})[i+'_'+m.id]||{}).at||''])})}
    dl('so-hui-'+noMark(d.code)+'.csv','﻿'+rows.map(r=>r.map(q).join(',')).join('\n'))}
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.draft)ui.draft[t.dataset.draft]=t.value});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='restore'&&t.files[0]){t.files[0].text().then(x=>{let j;try{j=JSON.parse(x)}catch(_){}if(!j||j.app!=='hui-xom-minh'||!j.data||typeof j.data!=='object')return toast('File này không phải bản sao lưu của app.');
    ask('Khôi phục sổ','Dữ liệu đang có trên máy này sẽ được thay bằng bản sao lưu. Tiếp tục?',()=>{try{local.replace(j.data);toast('Đã khôi phục')}catch(_){toast('Không ghi được vào trình duyệt.')}})});return}

  if(t.dataset.chg==='day'){ui.dayId=t.value;ui.ky=0;ui.payMid=null;ui.draft={};render()}
  else if(t.dataset.chg==='ky'){ui.ky=+t.value;ui.payMid=null;render()}
  else if(t.dataset.sim){const k=t.dataset.sim,x=ui.sim;if(k==='period')x.period=t.value;else{let v=parseFloat(String(t.value).replace(k==='M'||k==='fee'?/[^\d]/g:',',k==='M'||k==='fee'?'':'.'))||0;
      if(k==='N')v=Math.min(60,Math.max(3,Math.round(v)));if(k==='frac')v=Math.min(100,Math.max(0,v));if(k==='M')v=Math.max(10000,v);if(k==='risk')v=Math.min(100,Math.max(0,v));x[k]=v;t.value=v}$('#simout').innerHTML=simOut()}
  else if(t.dataset.link&&t.value){const d=day(),n=clone(d),uid=t.dataset.link;member(n,t.value).uid=uid;saveDay(n).then(ok=>ok&&toast('Đã gắn đăng nhập'))}
});

/* ---------- Vẽ ---------- */
const ICON={home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',pay:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 20h1M20 14h1M14 20h1"/>',bid:'<path d="M4 20h16M6 16l9-9 3 3-9 9H6zM13 5l2-2 6 6-2 2"/>',book:'<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h4"/>',members:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 5a4 4 0 010 7M22 21c0-3-2-5-4-5.5"/>',tools:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#fff"/><circle cx="15" cy="12" r="2" fill="#fff"/><circle cx="8" cy="18" r="2" fill="#fff"/>'};
const TABS=[['home','Mâm hụi'],['pay','Góp hụi'],['bid','Bỏ thăm'],['book','Sổ hụi'],['members','Bà con'],['tools','Đồ nghề']];
function render(){
  const d=day();if(d)ui.dayId=d.id;
  const focus=document.activeElement&&document.activeElement.id,inMain=focus&&$('#main').contains(document.activeElement);
  $('#nav').innerHTML=TABS.map(t=>'<button data-act="tab" data-v="'+t[0]+'" class="'+(ui.tab===t[0]?'on':'')+'" aria-label="'+t[1]+'"><svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'+t[1]+'</button>').join('');
  $('#slicers').innerHTML=(S().days.length?'<select class="slicer" data-chg="day" aria-label="Chọn dây hụi">'+S().days.map(x=>'<option value="'+x.id+'"'+(d&&x.id===d.id?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>':'')+(d?'<span class="badge g" style="align-self:center">'+(isAdmin()?'Chủ hụi':'Hụi viên')+'</span>':'')+(cloud?'<span class="badge" style="align-self:center" title="Sổ đám mây">☁ '+({ok:'đã lưu',saving:'đang lưu',err:'lỗi lưu'}[cloud.status]||'')+'</span>':'');
  if(view||viewError){$('#slicers').innerHTML='';$('#nav').innerHTML='';$('#nav').hidden=true;
    $('#main').innerHTML=view?memberPage(view):'<div class="note">'+esc(viewError)+'</div>';drawQR();return}
  let h='';
  if(demo)h+='<div class="demo"><span>Đang dùng thử với dữ liệu mẫu, không lưu lại.</span><span><button class="sm" data-act="role">Xem vai '+(ui.demoRole==='admin'?'hụi viên':'chủ hụi')+'</button> <button class="sm" data-act="exitdemo">Thoát</button></span></div>';
  $('#nav').hidden=!isAdmin()&&(demo||booted);
  if(demo&&ui.demoRole==='member'){$('#slicers').innerHTML='';$('#main').innerHTML=h+memberPage(memberSlice(mem.days[0],'m7',true));drawQR();return}
  if(!demo&&booted&&!WEB&&!admin){$('#slicers').innerHTML='';$('#main').innerHTML='<div class="card" style="margin-top:14px"><p><b>Trang này dành cho chủ hụi.</b> Hụi viên dùng link riêng do chủ hụi gửi.</p><div class="row"><button data-act="demo">Dùng thử dữ liệu mẫu</button></div></div>';return}
  if(!demo&&!booted)h+='<div class="note">Đang tải dữ liệu...</div>';
  else if(!d&&ui.tab!=='tools'){
    h+='<div class="card" style="margin-top:14px">';
    if(!demo&&!db)h+='<p>Không kết nối được kho dữ liệu. Đăng nhập Claude rồi mở lại trang, hoặc dùng thử trước.</p>';
    else if(isAdmin())h+='<p><b>Chưa có dây hụi nào.</b> Tạo dây đầu tiên, hoặc xem dữ liệu mẫu để hiểu cách chạy.</p>';
    else h+='<p style="margin-bottom:6px"><b>Chưa thấy dây hụi nào.</b> Cần chủ hụi cấp quyền Contributor. Gửi tên để được gắn vào dây:</p>'+joinForm();
    h+='<div class="row">'+(isAdmin()&&(db||demo)?'<button data-act="new">+ Tạo dây hụi</button>':'')+(demo?'':'<button class="ghost" data-act="demo">Dùng thử dữ liệu mẫu</button>')+'</div></div>';
  } else {
    h+={home:vHome,pay:vPay,bid:vBid,book:vBook,members:vMembers,tools:vTools}[ui.tab](d);
    if(!demo&&ui.tab==='home')h+='<div class="row"><button class="ghost sm" data-act="demo">Xem dữ liệu mẫu</button></div>';
  }
  if(offline&&!demo)h='<div class="note">Chưa kết nối được dữ liệu, số liệu có thể cũ.</div>'+h;
  $('#main').innerHTML=h;
  if(inMain){const f=document.getElementById(focus);if(f){f.focus({preventScroll:true});if(f.setSelectionRange&&f.value)try{f.setSelectionRange(f.value.length,f.value.length)}catch(_){}}}
  drawQR();names();
}
function drawQR(){const c=$('#qr');if(!c)return;const q=qrcode(0,'M');q.addData(c.dataset.pay);q.make();const n=q.getModuleCount(),s=8,m=4;c.width=c.height=(n+2*m)*s;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*s,(r+m)*s,s,s)}
async function names(){const els=[...document.querySelectorAll('[data-uid]')];if(!els.length)return;if(!user||demo){els.forEach(e=>e.textContent='không rõ');return}const ps=await user.profiles(els.map(e=>e.dataset.uid));els.forEach(e=>e.textContent=(ps[e.dataset.uid]||{}).name||'không rõ tên')}

/* ---------- Khởi động ---------- */
const DATE=/^\d{4}-\d\d-\d\d$/;
function clean(d){if(!Array.isArray(d.members)||!d.members.length||!PERIODS[d.period]||!DATE.test(d.start)||!d.members.every(m=>m&&/^m\d+$/.test(m.id)))return null;
  d.M=Number(d.M)||0;d.fee=Number(d.fee)||0;d.grace=Number(d.grace)||0;d.name=String(d.name||'');d.code=String(d.code||'');
  const w={};for(let k=1;k<=d.members.length;k++){const x=(d.wins||{})[k];if(!x||!d.members.some(m=>m.id===x.mid))break;w[k]={mid:x.mid,bid:Number(x.bid)||0,at:x.at}}d.wins=w;
  for(const f of ['paid','handed']){d[f]=d[f]||{};for(const key in d[f])if(!DATE.test((d[f][key]||{}).at))delete d[f][key]}return d}
(async()=>{
  render();
  const use=n=>window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  if(WEB){
    const h=location.hash;
    if(h.startsWith('#v='))viewError='Đây là link kiểu cũ. Nhờ chủ hụi gửi link riêng mới.';
    else if(h.startsWith('#m=')){shareTok=h.slice(3);
      try{view=checkSlice(await sbGetShare(shareTok));if(!view)throw 0}catch(e){view=null;viewError=e&&e.code==='net'?'Không có mạng. Mở lại link khi có mạng.':'Link này không còn hiệu lực. Nhờ chủ hụi gửi lại.'}
      if(view){const again=()=>sbGetShare(shareTok).then(j=>{const n=checkSlice(j);if(n&&JSON.stringify(n)!==JSON.stringify(view)){view=n;render()}}).catch(()=>{});
        document.addEventListener('visibilitychange',()=>{if(!document.hidden)again()});setInterval(again,120000)}}
    else if(h.startsWith('#p=')){try{view=checkSlice(await unpackDay(h.slice(3)));if(!view)throw 0}catch(_){view=null;viewError='Link bị thiếu hoặc hỏng. Nhờ chủ hụi gửi lại.'}}
    if(view||viewError){booted=true;render();return}
    const sess=sbSess();
    if(sess){try{cloud=await cloudBackend(sess)}catch(e){
      if(e.status===400||e.status===401||e.status===403){sbSave(null);cloudMsg='Phiên đăng nhập hết hạn. Đăng nhập lại ở mục Đồ nghề để dùng sổ đám mây.'}
      else{viewError='Không nối được sổ trên đám mây (kiểm tra mạng). Tải lại trang để thử lại.';booted=true;render();return}}}
    local=cloud||localBackend();({db,user,downloads}=local);
    if(cloud){cloud.onStatus=s=>{if(s==='err')toast('Chưa lưu được lên đám mây, đang thử lại.');render()};
      cloud.afterSync=async paths=>{for(const p of paths){if(!/^hui\//.test(p)||!cloud.shares[p])continue;const x=real.days.find(z=>z.id===p.split('/')[1]);if(!x)continue;
        const sl={};for(const mid of Object.keys(cloud.shares[p]))if(x.members.some(m=>m.id===mid))sl[mid]=memberSlice(x,mid,false);await cloud.pushShares(p,sl)}}}
    addEventListener('hashchange',()=>{if(/^#[pvm]=/.test(location.hash))location.reload()});
  }else [db,user,downloads]=await Promise.all([use('db'),use('user'),use('downloads')]);
  if(user){admin=await user.canEdit();me=await user.id()}
  if(!db){booted=true;demo=true;mem=demoData();ui.dayId='demo';render();return}
  const timer=setTimeout(()=>{booted=true;offline=true;render()},10000);
  const err=()=>{clearTimeout(timer);booted=true;offline=true;render()};
  const ready=()=>{clearTimeout(timer);booted=true;offline=false;if(!demo)render()};
  db.collection('hui').onSnapshot(s=>{real.days=s.docs.map(x=>clean({...clone(x.data()),id:x.id})).filter(Boolean);ready()},err);
  for(const col of ['bids','claims','joins']){
    if(admin)db.collection(col).onSnapshot(s=>{real[col]=Object.fromEntries(s.docs.map(x=>[x.id,x.data()]));if(!demo&&booted)render()},()=>{});
    else if(me)db.doc(col+'/'+me).onSnapshot(s=>{real[col]=s.exists?{[me]:s.data()}:{};if(!demo&&booted)render()},()=>{});
  }
})();
