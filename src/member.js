/* ===== Trang của hụi viên ===== */
/* Mâm hụi phía hụi viên: tên và hụi sống/chết, không có công nợ của ai */
function memberTable(s,won){
  const badge=j=>'<span class="badge g">'+(j?'Hụi chết, hốt kỳ '+j:'Hụi sống')+'</span>';
  if(!s.ban)return '<div class="bubble" style="margin-top:14px">'+face(s.me.i)+'<div><b>'+esc(s.me.name)+'</b> '+badge(won?won.k:0)+'<div class="muted">'+esc(s.name)+', mỗi phần '+fmt(s.M)+'</div></div></div>';
  const N=s.ban.length,many=N>16,sel=s.ban[ui.bseat]?+ui.bseat:(s.ban[s.me.i]?s.me.i:0),nk=s.next&&s.rows[s.next.k-1];
  const days=nk?Math.round((parseD(nk.date)-today())/864e5):0;
  let h='<h2 style="text-align:center">'+esc(s.name)+'</h2><div class="mam'+(many?' many':'')+'"><div class="ban">'+(nk?'<span>Kỳ '+s.next.k+' mở '+vi(nk.date).slice(0,5)+'</span><b>'+(days>0?'Còn '+days+' ngày':days===0?'Hôm nay':'Trễ '+(-days)+' ngày')+'</b><span>Mỗi phần '+short(s.M)+'</span>':'<b>Mãn hụi</b><span>Đủ '+N+' kỳ</span>')+'</div>';
  s.ban.forEach((m,i)=>{const a=-Math.PI/2+i*2*Math.PI/N,r=N>12?43:40.5;
    h+='<button class="seat'+(i===sel?' sel':'')+'" data-act="bseat" data-v="'+i+'"'+(many?'':' style="left:'+(50+r*Math.cos(a)).toFixed(2)+'%;top:'+(50+r*Math.sin(a)).toFixed(2)+'%'+(N>12?';width:15%':'')+'"')+' aria-label="'+esc(m.n)+'"><span class="face">'+face(i)+(m.j?'<i>hốt K'+m.j+'</i>':'')+'</span><small>'+esc(m.n)+'</small></button>'});
  const x=s.ban[sel];
  return h+'</div><div class="bubble" style="margin-top:12px" aria-live="polite">'+face(sel)+'<div><b>'+esc(x.n)+'</b> '+badge(x.j)+'<div class="muted">'+(sel===s.me.i?'Phần của bạn, mỗi kỳ '+fmt(s.M):'Cùng mâm với bạn')+'</div></div></div>'}
const vi=s=>String(s||'').split('-').reverse().join('/');
function checkSlice(s){
  const D=/^\d{4}-\d\d-\d\d$/;
  if(!s||s.v!==2||!s.me||!Array.isArray(s.rows)||!s.rows.length||s.rows.length>60)return null;
  for(const r of s.rows){r.k=Number(r.k)||0;if(!D.test(r.date))return null;for(const f of ['bid','due','receive','got','of'])if(f in r)r[f]=Number(r[f])||0;
    for(const f of ['paid','deadline'])if(f in r&&!D.test(r[f]))delete r[f];if(r.pay)for(const f of ['who','bin','acc','accName'])r.pay[f]=String(r.pay[f]||'')}
  if(s.next){s.next.k=Number(s.next.k)||0;s.next.cap=Number(s.next.cap)||0}
  s.ban=Array.isArray(s.ban)&&s.ban.length>1&&s.ban.length<=60?s.ban.map(x=>({n:String((x&&x.n)||'').slice(0,60),j:Number(x&&x.j)||0})):null;
  s.me.i=Number(s.me.i)||0;
  s.M=Number(s.M)||0;s.N=s.rows.length;s.sentAt=D.test(s.sentAt)?s.sentAt:'';return s}
function memberPage(s){
  const now=iso(today()),owing=s.rows.filter(r=>r.pay),owe=owing.reduce((a,r)=>a+r.due,0),won=s.rows.find(r=>r.mine);
  const cur=owing.find(r=>r.k===ui.ky)||owing[0];
  let h='<div class="mp">'+memberTable(s,won);
  h+='<div class="grid2"><div class="navy"><div class="l">'+(owe?'Bạn đang cần góp':'Bạn đã góp đủ')+'</div><div class="v">'+fmt(owe)+'</div>'+(s.next?'<div class="l">Kỳ '+s.next.k+' mở ngày '+vi(s.rows[s.next.k-1].date)+'</div>':'<div class="l">Dây đã mở đủ kỳ</div>')+'</div>';
  if(won)h+='<div class="card"><h4>Phần bạn hốt</h4><div class="item"><span>Kỳ '+won.k+', được nhận</span><b>'+fmt(won.receive)+'</b></div><div class="item"><span>Đã góp cho bạn</span><b>'+won.got+' trên '+won.of+' phần</b></div></div>';
  h+='</div>';
  if(cur){const p=cur.pay,info=noMark('HUI '+s.code+' K'+cur.k+' '+s.me.name).slice(0,25),ok=validBank(p);
    h+='<h2>Góp hụi</h2><div class="panel qr">';
    if(owing.length>1)h+='<select class="slicer" data-chg="ky" aria-label="Chọn kỳ">'+owing.map(r=>'<option value="'+r.k+'"'+(r===cur?' selected':'')+'>Kỳ '+r.k+': '+fmt(r.due)+'</option>').join('')+'</select>';
    h+='<h4>Kỳ '+cur.k+', hạn '+vi(cur.deadline)+(cur.deadline<now?' <span class="bad">(quá hạn)</span>':'')+'</h4>';
    if(s.demo)h+='<canvas id="qr" data-pay="QR MAU - KHONG CHUYEN TIEN"></canvas><div class="bad">QR mẫu, không chuyển tiền được</div>';
    else if(ok)h+='<canvas id="qr" data-pay="'+esc(vietqr(p.bin,p.acc,cur.due,info))+'"></canvas>';
    else h+='<div class="note">Chưa có số tài khoản người nhận. Hỏi chủ hụi.</div>';
    h+='<div class="copyline"><span>Người nhận</span><b>'+esc(p.accName||p.who)+'</b></div><div class="copyline"><span>Ngân hàng</span><b>'+esc(bankName(p.bin))+'</b></div><div class="copyline"><span>Số TK</span><b>'+esc(maskAcc(p.acc))+'</b><button class="ghost sm" data-act="copy" data-v="'+esc(p.acc)+'">Chép đủ số</button></div><div class="copyline"><span>Số tiền</span><b>'+fmt(cur.due)+'</b><button class="ghost sm" data-act="copy" data-v="'+cur.due+'">Chép</button></div><div class="copyline"><span>Nội dung</span><b>'+esc(info)+'</b><button class="ghost sm" data-act="copy" data-v="'+esc(info)+'">Chép</button></div><div class="row" style="justify-content:center">'+(downloads?'<button class="ghost" data-act="saveqr" data-v="HUI-K'+cur.k+'">Lưu ảnh QR</button>':'')+'<button data-act="copy" data-v="'+esc(s.me.name+' đã chuyển '+fmt(cur.due)+' góp hụi kỳ '+cur.k+', dây '+s.name+'.')+'">Chép tin báo đã chuyển</button></div></div><div class="note">Trước khi chuyển: tên người nhận và 4 số cuối tài khoản phải khớp với tin chủ hụi báo trong nhóm. Lệch thì dừng lại, gọi chủ hụi.</div>'}
  if(s.next&&s.next.open&&s.next.cap)h+='<h2>Bỏ thăm kỳ '+s.next.k+'</h2><div class="card"><label for="ba">Tiền thăm, tối đa '+fmt(s.next.cap)+'</label><input id="ba" inputmode="numeric" data-draft="bidAmt" value="'+esc(ui.draft.bidAmt||'')+'"><div class="row"><button data-act="bidmsg">Chép tin bỏ thăm</button></div><div class="muted" style="margin-top:6px">Nhắn riêng tin này cho chủ hụi.</div></div>';
  h+='<h2>Lịch và phần góp của bạn</h2><div class="panel scroll"><table><tr><th>Kỳ</th><th>Ngày</th><th>Người hốt</th><th class="num">Thăm</th><th class="num">Bạn góp</th></tr>';
  s.rows.forEach(r=>{h+='<tr><td>'+r.k+'</td><td>'+vi(r.date).slice(0,5)+'</td><td>'+(r.win?(r.mine?'<b>Bạn</b>':esc(r.win)):'<span class="muted">chờ</span>')+'</td><td class="num">'+(r.win?short(r.bid):'')+'</td><td class="num">'+(!r.win?'':r.mine?'<span class="badge">Hốt</span>':r.paid?'<span class="ok">'+short(r.due)+' ✓</span>':'<span class="bad">'+short(r.due)+'</span>')+'</td></tr>'});
  h+='</table></div><div class="note">Số liệu tại ngày '+vi(s.sentAt)+'. Cần đối chiếu sổ hụi đầy đủ thì hỏi chủ hụi, đó là quyền của thành viên.</div></div>';
  return h}
