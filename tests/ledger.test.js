const c=require('../src/core.js'),assert=require('assert');
const qrcode=require('qrcode-generator'),jsQR=require('jsqr');
assert.strictEqual(c.crc16('123456789'),'29B1');
const p=c.vietqr('970436','0123456789',4750000,'HUI AB12 K4 Giang');
const q=qrcode(0,'M');q.addData(p);q.make();const n=q.getModuleCount(),s=6,m=4,W=(n+2*m)*s,px=new Uint8ClampedArray(W*W*4).fill(255);
for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))for(let y=0;y<s;y++)for(let x=0;x<s;x++){const i=(((r+m)*s+y)*W+(k+m)*s+x)*4;px[i]=px[i+1]=px[i+2]=0}
assert.strictEqual(jsQR(px,W,W).data,p);console.log('QR decode ok\n'+p);
// conservation: sum paid by others == pot; whole-cycle net sums to -fee*N
for(const [N,per,fr,fee] of [[12,'month',0.45,0],[10,'week',1,100000],[24,'2week',0.2,50000]]){
 const r=c.simulate(5e6,N,per,fr,0.06,fee);assert.ok(Math.round(r.rows.reduce((a,x)=>a+x.net,0))==-fee*N);
 const day={M:5e6,period:per,members:[...Array(N)].map((_,i)=>({id:'m'+i})),wins:{}};r.bids.forEach((b,i)=>day.wins[i+1]={mid:'m'+i,bid:b});
 r.rows.forEach((row,i)=>{assert.strictEqual(c.potGross(day,i+1)-fee,row.pot);let paid=0;for(let k=1;k<=N;k++)paid+=c.dueAmt(day,k,'m'+i);assert.strictEqual(paid,row.paid)})}
console.log('ledger = simulator ok');
const r=c.simulate(5e6,12,'month',0.45,0.065,0);console.log('12x5tr, thăm 45% trần: lãi cuối',(r.lastYield*100).toFixed(1)+'%','hơn TK',Math.round(r.extra),'hòa vốn',(r.breakeven*100).toFixed(2)+'%','giá vốn đầu',(r.firstCost*100).toFixed(1)+'%');
console.log(c.iso(c.kyDate({start:'2026-01-31',period:'month'},2)), c.capBid(5e6,12,1,'month'));
