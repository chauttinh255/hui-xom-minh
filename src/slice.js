/* ===== Phần của một hụi viên: chỉ những gì người đó cần ===== */
const maskAcc=a=>a?'••••'+String(a).slice(-4):'';
function memberSlice(d,mid,isDemo){
  const me=d.members.find(m=>m.id===mid),N=d.members.length,o=openedCount(d),fee=+d.fee||0,rows=[];
  for(let k=1;k<=N;k++){
    const w=(d.wins||{})[k],r={k,date:iso(kyDate(d,k))};
    if(w){const mine=w.mid===mid,winner=d.members.find(m=>m.id===w.mid);
      r.bid=w.bid;r.win=winner.name;if(mine)r.mine=1;r.due=dueAmt(d,k,mid);
      const p=(d.paid||{})[k+'_'+mid];if(p)r.paid=p.at;
      if(r.due>0&&!p){r.deadline=iso(dueDate(d,k));
        const to=d.payTo==='owner'?{who:d.ownerName||'Chủ hụi',...(d.ownerBank||{})}:{who:winner.name,bin:winner.bin,acc:winner.acc,accName:winner.accName};
        r.pay={who:to.accName?'':to.who,bin:to.bin||'',acc:to.acc||'',accName:to.accName||''}}
      if(mine){const payers=d.members.filter(m=>dueAmt(d,k,m.id)>0);
        r.receive=potGross(d,k)-fee;r.got=payers.filter(m=>(d.paid||{})[k+'_'+m.id]).length;r.of=payers.length}}
    rows.push(r)}
  const next=o<N?{k:o+1,cap:d.type==='khong'?0:capBid(d.M,N,o+1,d.period),open:!wonAt(d,mid)}:null;
  return {v:2,demo:!!isDemo,name:d.name,code:d.code,M:d.M,N,owner:d.ownerName||'',me:{name:me.name,i:d.members.indexOf(me)},
    ban:d.members.map(m=>({n:m.name,j:wonAt(d,m.id)||0})),next,rows,sentAt:iso(new Date())}}
if(typeof module!=='undefined')module.exports={maskAcc,memberSlice};
