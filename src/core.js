/* ===== Phần tính toán thuần (kiểm thử được) ===== */
const PERIODS={month:{label:'Hằng tháng',years:1/12},'2week':{label:'2 tuần/kỳ',years:14/365},week:{label:'Hằng tuần',years:7/365}};
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
function kyDate(day,k){const s=parseD(day.start);
  if(day.period==='month'){const t=new Date(s.getFullYear(),s.getMonth()+k-1,1);
    const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(s.getDate(),last));return t}
  s.setDate(s.getDate()+(day.period==='week'?7:14)*(k-1));return s}
function dueDate(day,k){const d=kyDate(day,k);d.setDate(d.getDate()+(+day.grace||0));return d}
const nOf=day=>day.members.length;
const winOf=(day,k)=>(day.wins||{})[k]||null;
const openedCount=day=>{let k=0;while(winOf(day,k+1))k++;return k};
const wonAt=(day,mid)=>{for(const k in day.wins||{})if(day.wins[k].mid===mid)return +k;return 0};
/* Trần thăm theo Điều 21 NĐ 19/2019 (cách hiểu đơn giản: gốc còn phải góp x 20%/năm x thời gian còn lại, chia cho số phần hụi sống phải nhận lãi) */
function capBid(M,N,k,period){if(k>=N)return 0;return Math.floor(M*0.2*(N-k)*PERIODS[period].years/1000)*1000}
/* Số tiền hụi viên mid phải đóng ở kỳ k (chỉ khi kỳ đã mở) */
function dueAmt(day,k,mid){const w=winOf(day,k);if(!w||w.mid===mid)return 0;const j=wonAt(day,mid);
  return (j&&j<k)?day.M:day.M-w.bid}
function potGross(day,k){return day.members.reduce((s,m)=>s+dueAmt(day,k,m.id),0)}
const isPaid=(day,k,mid)=>!!(day.paid||{})[k+'_'+mid];
/* Mô phỏng: thăm mỗi kỳ = frac x trần */
function simulate(M,N,period,frac,saveRate,fee){
  const py=PERIODS[period].years;const bids=[];for(let k=1;k<=N;k++)bids.push(Math.round(capBid(M,N,k,period)*frac/1000)*1000);
  const rows=[];
  for(let p=1;p<=N;p++){let paid=0;const flows=[];
    for(let k=1;k<=N;k++){if(k===p){const pot=(k-1)*M+(N-k)*(M-bids[k-1])-fee;flows.push(pot)}
      else{const a=k<p?M-bids[k-1]:M;paid+=a;flows.push(-a)}}
    rows.push({p,pot:flows[p-1],paid,net:flows[p-1]-paid,flows})}
  const last=rows[N-1];
  let fv=0;for(let k=1;k<N;k++)fv+=-last.flows[k-1]*Math.pow(1+saveRate*py,N-k);
  /* IRR theo kỳ: người hốt cuối (cho vay) và người hốt đầu (đi vay) */
  const solve=f=>{let lo=-0.5,hi=1;const s=Math.sign(f(lo));if(s===Math.sign(f(hi)))return null;
    for(let i=0;i<100;i++){const mid=(lo+hi)/2;if(Math.sign(f(mid))===s)lo=mid;else hi=mid}return (lo+hi)/2};
  const npv=flows=>r=>flows.reduce((a,c,i)=>a+c/Math.pow(1+r,i),0);
  const rl=solve(npv(last.flows)),rf=solve(npv(rows[0].flows));
  const extra=last.pot-fv;
  return {bids,rows,lastYield:rl===null?null:rl/py,firstCost:rf===null?null:rf/py,extra,breakeven:extra>0?extra/last.pot:0,fvSave:fv}
}
/* ===== VietQR (chuẩn EMVCo / NAPAS 247) ===== */
const tlv=(id,v)=>id+pad(v.length)+v;
function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}
  return c.toString(16).toUpperCase().padStart(4,'0')}
const noMark=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^A-Za-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function vietqr(bin,acc,amount,info){
  const bene=tlv('00',bin)+tlv('01',acc);
  const merchant=tlv('00','A000000727')+tlv('01',bene)+tlv('02','QRIBFTTA');
  let s=tlv('00','01')+tlv('01','12')+tlv('38',merchant)+tlv('53','704')+tlv('54',String(Math.round(amount)))+tlv('58','VN')+tlv('62',tlv('08',noMark(info).slice(0,25)))+'6304';
  return s+crc16(s)}
const validBank=b=>!!b&&/^\d{6}$/.test(b.bin||'')&&/^[A-Za-z0-9]{4,19}$/.test(b.acc||'');
if(typeof module!=='undefined')module.exports={PERIODS,kyDate,iso,capBid,dueAmt,potGross,simulate,vietqr,crc16,noMark,openedCount,wonAt,validBank};
