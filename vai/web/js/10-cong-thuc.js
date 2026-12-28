/* ================= CÔNG THỨC NGHIỆP VỤ: tồn kho, công nợ (VND, tệ), lãi lỗ, quỹ, vốn, lương, chốt ngày, nhớ giá ================= */
/* Chỉ đọc biến trạng thái (F, RL, MV, PA, PY, EX, FU… ở 00-nen.js; BP, H, CL, LSG ở file giao diện) và hàm thuần ở 00-nen.js; không đụng giao diện. Test Node nạp file này cùng 00-nen.js (test/helpers/core.mjs), thay BP/H/CL/LSG bằng giá trị trình duyệt mới mở. */
const ECAT={rent:'Thuê mặt bằng',salary:'Lương nhân công',ship:'Vận chuyển, giao hàng',util:'Điện, nước, mạng',comm:'Hoa hồng, cò',mkt:'Quảng cáo, khuyến mãi',pack:'Bao bì, dụng cụ',tax:'Thuế, phí',other:'Khác',inv:'Chi đầu tư',inc:'Thu khác'};
/* CR-018: inv, inc cũng là bản ghi expenses nhưng không phải chi phí hoạt động; inc lưu số âm nên quỹ tự cộng (docs/02 mục 9.1) */
const isCost=e=>e.cat!=='inv'&&e.cat!=='inc';
/* Bộ nhớ một lượt vẽ (CR-023, tốc độ): trong inPass(fn) dữ liệu không đổi nên chỉ mục theo mẫu vải, theo người lập một lần.
   Ngoài lượt vẽ (lúc lưu, app sửa thẳng RL, MV…) tính thẳng như cũ. Chỉ mục giữ đúng thứ tự gốc nên số ra y hệt. */
let PASS=null;
function inPass(fn){if(PASS)return fn();PASS={};try{return fn()}finally{PASS=null}}
const passGet=(k,mk)=>PASS?(PASS[k]??=mk()):null;
const grp=(L,key)=>{const m=new Map();for(const x of L)for(const k of key(x))if(k){const a=m.get(k);a?a.push(x):m.set(k,[x])}return m};
const rlOf=fab=>{const M=passGet('rl',()=>grp(Object.entries(RL),([,r])=>[r.fab]));return M?M.get(fab)||[]:Object.entries(RL)};
const mvOf=pid=>{const M=passGet('mv',()=>grp(MV,m=>m.shipTo&&m.shipTo!==m.partner?[m.partner,m.shipTo]:[m.partner]));return M?M.get(pid)||[]:MV};
const pyOf=pid=>{const M=passGet('py',()=>grp(PY,y=>[y.partner]));return M?M.get(pid)||[]:PY};
const exOf=pid=>{const M=passGet('ex',()=>grp(EX,e=>[e.partner]));return M?M.get(pid)||[]:EX};
/* CR-079: khoản chi không ghi tên người nhận (partner) có thể ghi chưa trả (paid false), trả sau thì có ngày trả riêng (paidAt). Lãi lỗ tính theo at, tiền theo exAt */
const exOwe=e=>!e.partner&&!e.hold&&e.paid===false,exAt=e=>+e.paidAt||+e.at||0,exDue=()=>EX.reduce((a,e)=>a+(exOwe(e)?+e.amount||0:0),0);
const incAmt=e=>e.cat==='inc'?-(+e.amount||0):+e.amount||0;
/* ---------- tồn kho ---------- */
/* Tồn kỳ trước: bản ghi trong rolls có bulk:1, là tổng số mét tồn không chia cây (nhập tồn cũ), bán dần theo số mét */
const recsOf=(fab,color)=>Object.entries(RL).filter(([,r])=>r.fab===fab&&(color==null||(r.color||'')===(color||''))&&r.left>EPS).map(([id,r])=>({...r,id})).sort((a,b)=>a.left-b.left);
const rollsOf=(fab,color)=>recsOf(fab,color).filter(r=>!r.bulk);
const bulksOf=(fab,color)=>recsOf(fab,color).filter(r=>r.bulk).sort((a,b)=>(a.at||0)-(b.at||0));
const bulkQ=(fab,color)=>r2(bulksOf(fab,color).reduce((a,r)=>a+r.left,0));
const isBulkCut=x=>!!(x.bulk||RL[x.roll]?.bulk);
const cutsLab=(cuts,p)=>{const c=cuts||[],nc=c.filter(x=>!isBulkCut(x)).length,hb=c.some(isBulkCut);const t=nc>1||c.some(x=>x.whole&&!isBulkCut(x))?nc+' cây'+(hb?' + tồn kỳ trước':''):hb?'từ tồn kỳ trước':'';return t?(p?' ('+t+')':' · '+t):''};
function stockOf(fab){const by={};let n=0,q=0,v=0,ln=0,lq=0,bq=0;for(const [,r] of rlOf(fab)){if(r.fab!==fab||r.left<=EPS)continue;const c=r.color||'—';by[c]=by[c]||{n:0,q:0};if(r.bulk){by[c].bq=(by[c].bq||0)+r.left;bq+=r.left}else{by[c].n++;n++}by[c].q+=r.left;q+=r.left;v+=r.left*(+r.cost||0);if(r.lost){ln++;lq+=r.left;by[c].ln=(by[c].ln||0)+1}}
 for(const c of F[fab]?.colors||[])if(!by[c])by[c]={n:0,q:0};return{by,n,q:r2(q),v,ln,lq:r2(lq),bq:r2(bq)}}
/* Tồn mọi nơi (CR-010), mã nào có hàng mới có: {at:{nơi:{q,n}}, go: số đang chuyển, goBy:{màu:số}, q: tổng gồm đang chuyển, n: số cây trong kho}. Chỉ để xem, không có giá vốn */
const trGoing=m=>m.type==='tr'&&['wait','recv','rej','ask'].includes(m.st);
function stockAll(){const A={},L=new Set(LOCS().map(l=>l.id)),of=f=>A[f]=A[f]||{at:{},go:0,goBy:{},q:0,n:0};
 for(const r of Object.values(RAW.RL)){const b=brOf(r);if(!(r.left>EPS)||!L.has(b))continue;const s=of(r.fab),x=s.at[b]=s.at[b]||{q:0,n:0};x.q+=r.left;s.q+=r.left;if(!r.bulk){x.n++;s.n++}}
 for(const m of RAW.MV)if(trGoing(m))for(const l of m.lines||[])for(const c of l.cuts||[]){const s=of(l.fab),q=+c.qty||0,k=l.color||'—';s.go+=q;s.q+=q;s.goBy[k]=(s.goBy[k]||0)+q}
 for(const s of Object.values(A)){s.q=r2(s.q);s.go=r2(s.go);for(const x of Object.values(s.at))x.q=r2(x.q)}return A}
function costInfo(fab){const G={};let q=0,v=0;
 for(const [id,r] of rlOf(fab)){if(r.fab!==fab)continue;const k=r.src||('lot:'+(r.lot||''));const g=(G[k]=G[k]||{src:r.src,at:r.at,lot:r.lot,ret:r.ret,cost:0,n:0,len:0,ln:0,left:0,lv:0});
  g.len+=+r.len||0;g.cost+=(+r.len||0)*(+r.cost||0);g.n++;if(r.left>EPS){g.ln++;g.left+=r.left;g.lv+=r.left*(+r.cost||0);q+=r.left;v+=r.left*(+r.cost||0)}if(r.at<g.at)g.at=r.at}
 const B=Object.values(G).map(g=>({...g,uc:g.len?Math.round(g.cost/g.len):0})).sort((a,b)=>b.at-a.at);
 return{avg:q>EPS?Math.round(v/q):0,val:v,q,B,live:B.filter(g=>g.left>EPS)}}
const rollLab=r=>r.bulk?'📦 Tồn kỳ trước (không chia cây)':(r.lot?'Lô '+r.lot+' · ':'')+'cây '+(r.n||'?')+(r.lost?' ⚠ mất số':'');
const isLow=(f,s)=>s.q>EPS&&+f.min>0&&s.q<=+f.min;
const fabName=id=>F[id]?(F[id].code+(F[id].name?' '+F[id].name:'')):'(mẫu đã xóa)';
/* tên đối tác (CR-016): so bỏ qua hoa thường, khoảng trắng, chấm, gạch; dấu tiếng Việt thì phân biệt (server/quyen.mjs dùng cùng cách) */
const nameKey=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[\s.\-_–—]+/g,'');
/* "Khách lẻ", gõ có dấu hay không dấu; "Khách Lê" là tên người */
const isLe=s=>/^kh[aá]chl[eẻ]$/.test(nameKey(s));
/* người đang giữ tên này ở bất kỳ nơi nào, loại nào: {id,p}, {le:1} nếu là "Khách lẻ", null nếu tên còn trống. Ưu tiên người cùng loại kind ở nơi khác để hỏi nối */
function nameClash(name,id,kind){const n=nameKey(name);if(!n)return null;if(isLe(name))return{le:1};
 const L=Object.keys(RAW.PA).filter(k=>k!==id&&nameKey(RAW.PA[k].name)===n);if(!L.length)return null;
 const k=L.find(k=>inBr(RAW.PA[k]))||L.find(k=>RAW.PA[k].kind===kind)||L[0];return{id:k,p:RAW.PA[k]}}
const freeName=n=>{n=String(n||'').trim();let i=2;while(nameClash(n+' '+i))i++;return n+' '+i};
/* các tên khác của cùng một người (partners.same) */
const linkedOf=id=>{const p=RAW.PA[id];return p&&p.same?Object.keys(RAW.PA).filter(k=>k!==id&&RAW.PA[k].same===p.same&&RAW.PA[k].kind===p.kind):[]};
/* chạy fn với dữ liệu của nơi br (chỉ đọc) rồi trả lại đúng dữ liệu nơi đang làm */
function atPlace(br,fn){const o=[BR,RL,PA,H,MV,PY,EX,FU,COSTS,DLV],ps=PASS;try{BR=br;scope();if(ps)PASS={};return fn()}finally{[BR,RL,PA,H,MV,PY,EX,FU,COSTS,DLV]=o;PASS=ps}} /* mỗi nơi chỉ mục riêng (CR-023) */
/* cộng kết quả của fn ở mọi nơi: số cộng số, danh sách nối nhau, đối tượng cộng từng mục */
function sumUp(L){const k=L.find(x=>x!=null);if(typeof k==='number')return L.reduce((a,x)=>a+(+x||0),0);if(Array.isArray(k))return L.flatMap(x=>x||[]);if(!k||typeof k!=='object')return k;
 const o={};for(const x of new Set(L.flatMap(x=>Object.keys(x||{}))))o[x]=sumUp(L.map(y=>y?.[x]));return o}
const sumPlaces=fn=>sumUp(LOCS().map(l=>atPlace(l.id,fn)));
const pName=(id,t)=>id&&PA[id]?PA[id].name:t==='open'?'Hàng tồn đầu kỳ':t==='in'?'Không ghi NCC':'Khách lẻ';

/* ---------- công nợ ---------- */
function balance(pid){const p=PA[pid];if(!p)return 0;const B=passGet('bal',()=>new Map());if(B?.has(pid))return B.get(pid);let b=+p.ob||0;const sup=isOwe(p.kind);
 if(p.kind==='service')for(const e of exOf(pid))if(e.partner===pid)b+=+e.amount||0;
 for(const m of mvOf(pid)){if(m.shipTo===pid&&m.type==='in')b+=+m.ship||0;if(m.partner!==pid)continue;if(sup){if(m.type==='in')b+=(+m.total||0)-shipOf(m);if(m.type==='rs')b-=+m.total||0}else{if(m.type==='out')b+=+m.total||0;if(m.type==='ret')b-=+m.total||0}}
 for(const y of pyOf(pid)){if(y.partner!==pid)continue;const a=+y.amount||0;if(sup)b+=y.dir==='out'?-a:a;else b+=y.dir==='in'?-a:a}
 b=Math.round(b);B?.set(pid,b);return b}

/* cước phiếu nhập ghi nợ riêng cho đơn vị vận chuyển (m.shipTo, m.ship) */
const shipOf=m=>m&&m.type==='in'&&m.shipTo?(+m.ship||0):0;
/* NCC tính công nợ theo tệ: p.cur==='cny', p.rate (tỷ giá đ/tệ), p.obCny (nợ đầu kỳ bằng tệ) */
/* NCC có phiếu nhập giá tệ thì tự tính nợ theo tệ, trừ khi đã chọn hẳn Tiền Việt (cur==='vnd') */
let _cyM=null,_cyL=-1,_cyS=new Set();
const cnyIds=()=>{if(_cyM!==MV||_cyL!==MV.length){_cyM=MV;_cyL=MV.length;_cyS=new Set(MV.filter(m=>m.type==='in'&&m.partner&&(m.buy||[]).some(b=>b.cur==='cny')).map(m=>m.partner))}return _cyS};
const isCny=p=>{if(!p||p.kind!=='supplier')return false;if(p.cur==='cny')return true;if(p.cur==='vnd')return false;const S=cnyIds();if(!S.size)return false;for(const k in PA)if(PA[k]===p)return S.has(k);return false};
const decV=v=>{const s=String(v??'').trim().replace(/\s/g,'').replace(/^¥/,'');return /^-?\d{1,3}(\.\d{3})+$/.test(s)?+s.replace(/\./g,''):dec(s)};
const r2c=v=>Math.round((+v||0)*100)/100;
const cnyF=v=>'¥'+r2c(v).toLocaleString('vi-VN',{maximumFractionDigits:2});
function pRate(pid){const p=PA[pid];let r=mon(p?.rate);if(r>0)return r;let best=null;for(const m of MV)if(m.partner===pid&&m.type==='in')for(const b of m.buy||[])if(b.cur==='cny'&&+b.rate>0&&(!best||m.at>best.at))best={at:m.at,r:+b.rate};if(best)return best.r;r=mon(LSG('rate'));return r>0?r:0}
function mvCny(m,r){const T=+m.total||0;if(m.type==='in'){let t=0,cv=0;for(const b of m.buy||[])if(b.cur==='cny'&&+b.rate>0){t+=(+b.vnd||0)/ +b.rate;cv+=+b.vnd||0}return t+(r>0?(T-shipOf(m)-cv)/r:0)}return rsCny(m,r)}
/* trả vải cho NCC: đổi ra tệ theo tỷ giá của phiếu đã nhập cây đó (LT-004); không rõ phiếu nhập thì theo tỷ giá đang dùng */
function rsCny(m,r){let t=0,v=0;for(const l of m.lines||[])for(const c of l.cuts||[]){const s=RL[c.roll]?.src,n=s&&MV.find(x=>x.id===s&&x.type==='in'),k=codeKey(F[l.fab]?.code),b=n&&(n.buy||[]).find(b=>b.cur==='cny'&&+b.rate>0&&codeKey(b.code)===k);if(b){const a=(+c.qty||0)*(+l.price||0);v+=a;t+=a/ +b.rate}}
 return t+(r>0?((+m.total||0)-v)/r:0)}
const bCny=m=>(m.buy||[]).filter(b=>b.cur==='cny'&&+b.rate>0).reduce((a,b)=>a+(+b.vnd||0)/ +b.rate,0);
const dualH=(c,v,neg)=>`<span class="dl"><b class="dlc">${neg?'dư ':''}${cnyF(c)}</b><b class="dlv">${money(v)}</b></span>`;
/* khoản trả kèm phiếu nhập không ghi số tệ: đổi theo tỷ giá của chính phiếu đó, để phiếu đã trả đủ thì hết nợ tệ dù sau này tỷ giá đổi (LT-004) */
const yCny=(y,r)=>{if(+y.cny)return +y.cny;const a=+y.amount||0,m=y.move&&!y.ship&&MV.find(x=>x.id===y.move&&x.type==='in');if(m){const o=(+m.total||0)-shipOf(m),c=mvCny(m,r);if(o>0&&c>0)return a*c/o}return r>0?a/r:0};
const obCnyOf=(p,r)=>+p.obCny||(+p.ob&&r>0?+p.ob/r:0);
function cnyBal(pid){const p=PA[pid];if(!isCny(p))return null;const r=pRate(pid);let t=obCnyOf(p,r);
 for(const m of MV){if(m.shipTo===pid&&r>0)t+=shipOf(m)/r;if(m.partner!==pid)continue;if(m.type==='in')t+=mvCny(m,r);else if(m.type==='rs')t-=mvCny(m,r)}
 for(const y of PY){if(y.partner!==pid)continue;const c=yCny(y,r);t+=y.dir==='out'?-c:c}
 return r2c(t)}

/* tiền trả kèm phiếu: paidOf cho người đứng tên phiếu, paidShip cho bên vận chuyển của phiếu nhập (khoản có ship:1) */
function paidOf(id){return PY.filter(y=>y.move===id&&!y.exp&&!y.ship).reduce((a,y)=>a+(+y.amount||0),0)}
function paidShip(id){return PY.filter(y=>y.move===id&&y.ship).reduce((a,y)=>a+(+y.amount||0),0)}
function pnl(a,z){const inR=t=>t>=a&&t<z;let sales=0,disc=0,retv=0,cogs=0,loss=0,nOut=0,buy=0,lq={n:0,rev:0,cost:0},sLoss=0,sGain=0;const sd=[];const q={},byF={},byC={};
 for(const m of MV){if(!inR(m.at))continue;
  if(m.type==='out'){nOut++;sales+=+(m.sub??m.total)||0;disc+=+m.disc||0;if(m.liq){lq.n++;lq.rev+=+m.total||0;lq.cost+=+m.cost||0}
   for(const l of m.lines||[]){for(const c of l.cuts||[])if(c.book!=null){const d=(+c.book-c.qty)*(+c.cost||0);if(d>0)sLoss+=d;else sGain-=d;sd.push({at:m.at,no:m.no,fab:l.fab,color:l.color,roll:c.roll,book:+c.book,act:c.qty,v:Math.round(-d)})}
    cogs+=+l.cost||0;const u=un(F[l.fab]);q[u]=(q[u]||0)+l.qty;const k=l.fab;const x=(byF[k]=byF[k]||{q:0,amt:0,cost:0});x.q+=l.qty;x.amt+=l.qty*l.price;x.cost+=+l.cost||0}
   const c=m.partner||'';byC[c]=(byC[c]||0)+(+m.total||0)}
  if(m.type==='ret'){retv+=+m.total||0;for(const l of m.lines||[]){cogs-=(+l.cost||0)*l.qty;const u=un(F[l.fab]);q[u]=(q[u]||0)-l.qty}}
  if(m.type==='in')buy+=+m.total||0;if(m.type==='rs'){buy-=+m.total||0;loss+=(+m.cost||0)-(+m.total||0)}
  if(m.type==='adj'&&!m.ob)for(const l of m.lines||[])loss+=((+l.from||0)-(+l.to||0))*(+l.cost||0)}
 const ex={};let exT=0,oi=0,inv=0;for(const e of EX){if(!inR(e.at))continue;const v=+e.amount||0;if(e.cat==='inc'){oi-=v;continue}if(e.cat==='inv'){inv+=v;continue}ex[e.cat||'other']=(ex[e.cat||'other']||0)+v;exT+=v}
 sLoss=Math.round(sLoss);sGain=Math.round(sGain);const rev=sales-disc-retv,gp=rev-cogs,np=gp-loss-sLoss+sGain-exT+oi;
 return{sales,disc,retv,rev,cogs,gp,loss,sLoss,sGain,sd,ex,exT,oi,inv,np,nOut,buy,q,byF,byC,lq}}
/* Tồn quỹ (docs/02 mục 6). Mốc của từng quỹ = lần đầu đặt số tiền thật, hoặc tiền dư kỳ trước có ngày chốt; chưa có mốc thì tính từ phiếu đầu tiên, từ 0.
   Bản ghi "set" lưu amount = phần chênh lúc nhập, to = số tiền thật: ở mốc phải lấy to. Tiền dư kỳ trước cũ không có cờ moc: chỉ là mốc khi là bản ghi quỹ sớm nhất. */
const fAcc=x=>x.acc==='bank'?'bank':'cash',mAcc=x=>x.method==='transfer'?'bank':'cash';
function fundMark(acc){const g=Math.min(...FU.map(x=>+x.at||0));let k=null;for(const x of FU)if(fAcc(x)===acc&&((x.kind==='set'&&(x.to!=null||(+x.at||0)===g))||(x.kind==='open'&&(x.moc||(+x.at||0)===g)))&&(!k||(+x.at||0)<(+k.at||0)))k=x;return k}
/* Mọi dòng tiền của quỹ: {acc, at, v, on (0 = trước mốc, không tính), k: 'fu' | 'py' | 'ex', x: bản ghi gốc} */
function fundLines(){const K={cash:fundMark('cash'),bank:fundMark('bank')},L=[],add=(k,x,acc,v,at=+x.at||0)=>{const m=K[acc];L.push({k,x,acc,at,v,on:!m||x===m||at>=(+m.at||0)?1:0})};
 for(const x of FU){const acc=fAcc(x);add('fu',x,acc,x===K[acc]&&x.kind==='set'?+(x.to??x.amount)||0:+x.amount||0)}
 for(const y of PY)if(y.method!=='none')add('py',y,mAcc(y),(y.dir==='in'?1:-1)*(+y.amount||0));
 for(const e of EX)if(!e.partner&&!e.hold&&!exOwe(e)&&e.method!=='none')add('ex',e,mAcc(e),-(+e.amount||0),exAt(e));
 return L}
function fundBal(){const b={cash:0,bank:0},t0={cash:null,bank:null};for(const l of fundLines())if(l.on)b[l.acc]+=l.v;
 for(const a in t0){const m=fundMark(a);if(m)t0[a]=+m.at||0}
 return{cash:Math.round(b.cash),bank:Math.round(b.bank),t0,on:t0.cash!=null||t0.bank!=null}}
/* Vốn thực tế: chưa trừ công nợ = hàng trong kho và hàng đã giao chờ chốt (giá vốn) + khách đang nợ + tiền mặt + tài khoản; sau khi trừ công nợ = trừ tiếp nợ NCC, chi phí còn nợ và tiền khách trả trước, cọc (cp, CR-022) */
function realCap(){let sv=0,kd=0,sd=0,xd=exDue(),cp=0,ap=0;for(const r of Object.values(RL))if(r.left>EPS)sv+=r.left*(+r.cost||0);sv+=sentVal();
 for(const [id,p] of Object.entries(PA)){const b=balance(id);if(b<0){if(isOwe(p.kind))ap-=b;else cp-=b}if(b<=0)continue;if(p.kind==='supplier')sd+=b;else if(p.kind==='service')xd+=b;else kd+=b}
 const F0=fundBal(),cash=F0.cash,bank=F0.bank;sv=Math.round(sv);ap=Math.round(ap);const gross=sv+kd+ap+cash+bank;return{sv,kd,ap,cash,bank,fon:F0.on,sd,xd,cp,gross,net:gross-sd-xd-cp,tot:gross}}
/* Vốn ban đầu = tồn vải đầu kỳ (phiếu DK, tồn kỳ trước, theo giá vốn) + nợ khách đầu kỳ − nợ NCC đầu kỳ − chi phí còn nợ đầu kỳ */
/* CR-026: tổng tiền chủ rút khỏi quỹ ở nơi đang xem, theo lý do (why; phiếu rút cũ không lý do = none). Chỉ để biết, không trừ thêm vào vốn, không vào lãi lỗ */
function drawSum(){const by={};let tot=0;for(const x of FU){if(x.kind!=='out')continue;const v=-(+x.amount||0);if(!(v>0))continue;const k=x.why||'none';by[k]=(by[k]||0)+v;tot+=v}return{tot,by}}
/* CR-029: mã nên nhập lại ở nơi đang xem: bán (gồm thanh lý) trừ khách trả trong 30 ngày tới lúc t ≥ 10, số còn chỉ đủ bán ≤ 15 ngày. {fab:{b30,q,days,add}} */
function restock(t=Date.now()){const a=t-30*864e5,b={};for(const m of MV){if(m.at<a||m.at>t||(m.type!=='out'&&m.type!=='ret'))continue;const g=m.type==='out'?1:-1;for(const l of m.lines||[])if(l.fab)b[l.fab]=(b[l.fab]||0)+g*(+l.qty||0)}
 const o={};for(const[id,v]of Object.entries(b)){const b30=r2(v);if(b30<10-EPS||!F[id]||F[id].off)continue;const q=r2(Math.max(0,stockOf(id).q));if(q>b30/2+EPS)continue;o[id]={b30,q,days:Math.floor(q/(b30/30)+EPS),add:Math.ceil(b30-q-EPS)}}return o}
function capInfo(){let st=0,n=0,adj=0;for(const m of MV){if(m.type==='open'&&inBr(m)){n++;for(const l of m.lines||[])st+=Math.round((+l.qty||0)*(+l.cost||0))}else if(m.type==='adj'&&m.ob&&inBr(m))for(const l of m.lines||[])adj+=Math.round(((+l.to||0)-(+l.from||0))*(+l.cost||0))}st+=adj;const c0=cash0();
 let kc=0,sc=0,xc=0,nk=0,ns=0,nx=0;for(const p of Object.values(PA)){const o=Math.round(+p.ob||0);if(!o)continue;if(p.kind==='supplier'){sc+=o;ns++}else if(p.kind==='service'){xc+=o;nx++}else{kc+=o;nk++}}
 return{st,n,adj,kc,sc,xc,nk,ns,nx,cash:c0.cash,bank:c0.bank,tot:c0.cash+c0.bank+st+kc-sc-xc}}
/* ---------- chuyển hàng và báo cáo tổng hợp (CR-014, docs/02 mục 8.1) ---------- */
/* giá vốn hàng trong một phiếu chuyển; hàng đang chuyển của mọi nơi */
const trVal=m=>(m.lines||[]).reduce((a,l)=>a+(l.cuts||[]).reduce((b,c)=>b+(+c.qty||0)*(+c.cost||0),0),0);
/* ---------- đơn bàn giao (CR-019, docs/02 mục 14.1) ---------- */
const dvCuts=lines=>(lines||[]).flatMap(l=>(l.cuts||[]).map(c=>({...c,fab:l.fab,color:l.color||''})));
/* giá vốn hàng đã giao, chờ chủ shop chốt: kho đã trừ nhưng vẫn là vốn hàng của nơi đang xem */
const sentVal=()=>Object.values(DLV).reduce((a,d)=>a+(d.st==='sent'?dvCuts(d.real).reduce((b,c)=>b+(+c.qty||0)*(+RAW.RL[c.roll]?.cost||0),0):0),0);
/* số đang chờ giao: đã báo mà kho chưa trừ */
/* gom một lần cho mỗi lần scope(): đơn đã xong tích lại nhiều năm cũng không làm chậm màn Kho */
let DUE=null,DUEOF=null;
const dueMap=()=>{if(DUEOF!==DLV){DUEOF=DLV;DUE={};for(const [id,d] of Object.entries(DLV))if(d.st==='wait'||d.st==='ask')for(const c of dvCuts(d.lines))(DUE[c.fab]=DUE[c.fab]||[]).push([id,c.color,+c.qty||0])}return DUE};
const dueQ=(fab,color,skip)=>r2((dueMap()[fab]||[]).reduce((a,[id,c,q])=>a+(id!==skip&&(color==null||c===(color||''))?q:0),0));
const goVal=()=>Math.round(RAW.MV.reduce((a,m)=>a+(trGoing(m)?trVal(m):0),0));
/* nơi đang xem so với vốn ban đầu: in = hàng nhận từ nơi khác, out = hàng chuyển đi (cả đang chuyển), d = tăng giảm thật, không tính hai khoản đó */
function capGap(){let i=0,o=0;for(const m of MV)if(m.type==='tr'&&m.st!=='cx'){const v=trVal(m);if(inBr(m))o+=v;else if(!trGoing(m))i+=v}
 /* cộng hàng chuyển vào vốn hàng trước rồi mới làm tròn, để số mét lẻ không sinh chênh 1 đồng */
 let sv=sentVal();for(const r of Object.values(RL))if(r.left>EPS)sv+=r.left*(+r.cost||0);const V=realCap();return{in:Math.round(i),out:Math.round(o),d:V.net-V.sv+Math.round(sv-i+o)-capInfo().tot}}
/* lãi lỗ để hiện và xuất file: làm tròn giá vốn, hao hụt của từng nơi trước, nên cộng các nơi và cộng từng dòng đều khớp */
function pnlR(a,z){const P=pnl(a,z);P.cogs=Math.round(P.cogs);P.loss=Math.round(P.loss);P.gp=P.rev-P.cogs;P.np=Math.round(P.gp-P.loss-P.sLoss+P.sGain-P.exT+P.oi);for(const x of P.sd)x.br=BR;return P}
/* mỗi nơi một dòng và dòng tổng; vốn hàng ở dòng tổng gồm hàng đang chuyển (go) */
function repPlaces(a,z){const L=LOCS().map(l=>atPlace(l.id,()=>{const P=pnlR(a,z),V=realCap();return{id:l.id,name:l.name,rev:P.rev,np:P.np,nOut:P.nOut,fund:V.cash+V.bank,sv:V.sv}})),go=goVal(),T={rev:0,np:0,nOut:0,fund:0,sv:go};
 for(const x of L)for(const k in T)T[k]+=x[k];return{L,go,T}}
/* công nợ hiện tại: khách nợ (kd, nk người), nợ NCC, nợ phí; cny, cnyV = phần NCC tính theo tệ */
function debtSum(){const D={kd:0,nk:0,sd:0,xd:exDue(),cny:0,cnyV:0};for(const [id,p] of Object.entries(PA)){const b=balance(id);if(isCny(p)){const c=cnyBal(id);if(c>0){D.cny+=c;D.cnyV+=Math.max(0,b)}}if(b<=0)continue;if(p.kind==='supplier')D.sd+=b;else if(p.kind==='service')D.xd+=b;else{D.kd+=b;D.nk++}}return D}
/* khoản trả ngay cùng lúc ghi chi đầu tư */
const payInv=y=>!!y.exp&&EX.find(e=>e.id===y.exp)?.cat==='inv';
/* dòng tiền trong kỳ */
function cashFlow(a,z){const inR=t=>t>=a&&t<z,S={cin:0,cash:0,tr:0,sout:0,rout:0,exPaid:0,oi:0,inv:0};
 for(const y of PY){if(!inR(y.at))continue;const v=+y.amount||0,p=PA[y.partner];if(p&&p.kind==='service'){S[payInv(y)?'inv':'exPaid']+=y.dir==='out'?v:-v;continue}if(y.dir==='in'){S.cin+=v;y.method==='transfer'?S.tr+=v:S.cash+=v}else{p&&p.kind==='customer'?S.rout+=v:S.sout+=v}}
 for(const e of EX)if(!e.partner&&!exOwe(e)&&inR(exAt(e)))S[e.cat==='inc'?'oi':e.cat==='inv'?'inv':'exPaid']+=incAmt(e);return S}
/* Tiền dư kỳ trước: dòng quỹ có open:1 (và dòng "Số dư ban đầu" cũ khi mới bật tồn quỹ) */
const isOpenFU=x=>!!x.open||(x.kind==='set'&&x.note==='Số dư ban đầu');
function cash0(){const c={cash:0,bank:0};for(const x of FU)if(isOpenFU(x))c[x.acc==='bank'?'bank':'cash']+=+x.amount||0;return{cash:Math.round(c.cash),bank:Math.round(c.bank),on:FU.some(isOpenFU)}}
/* ứng lương (CR-036, docs/02 mục 10): khoản ứng là chi phí salary có adv = tên. Đã trừ khi id nằm trong advs của một khoản lương; phần âm (net < 0) của khoản lương trước đã trừ khi id nằm trong oweOf */
const stSlips=()=>EX.filter(e=>e.cat==='salary'&&Array.isArray(e.staff?.list));
/* khoản ứng, khoản lương âm đã được một khoản lương khác dùng tới: trả khoản lương đó */
const stUsed=id=>EX.find(e=>e.eid&&Object.keys(e.advs||{}).some(k=>k===id||k.startsWith(id+'#')))||stSlips().find(e=>e.id!==id&&e.staff.list.some(x=>(x.advs||[]).includes(id)||(x.oweOf||[]).includes(id)));
/* tiền ứng chưa trừ và phần âm lần lương trước của một người */
function stDue(name){const k=nameKey(name),o={adv:0,advs:[],owe:0,oweOf:[]};if(!k)return o;const L=stSlips(),ua=new Set(),uo=new Set();for(const e of L)for(const x of e.staff.list){(x.advs||[]).forEach(i=>ua.add(i));if(nameKey(x.name)===k)(x.oweOf||[]).forEach(i=>uo.add(i))}
 for(const e of [...EX].sort((a,b)=>a.at-b.at))if(e.adv&&nameKey(e.adv)===k&&!ua.has(e.id)){o.adv+=+e.amount||0;o.advs.push(e.id)}
 for(const e of L)if(!uo.has(e.id))for(const x of e.staff.list)if(nameKey(x.name)===k&&+x.net<0){o.owe-=+x.net;if(!o.oweOf.includes(e.id))o.oweOf.push(e.id)}return o}
/* còn lại sau khi trừ ứng, âm được; số tiền trả tháng này chỉ cộng người còn được nhận */
const stRest=(x,days)=>stNet(x,days)-(+x.adv||0)-(+x.owe||0);
const stPay=(list,days)=>list.reduce((a,x)=>a+Math.max(0,stRest(x,days)),0);
const stNet=(x,days)=>{const sal=+x.sal||0,off=+dec(String(x.off??''))||0;return Math.max(0,Math.round(sal-off*(days>0?sal/days:0)))};
const dkey=t=>{const d=new Date(t);return (BR?BR+'_':'')+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())};
/* a: đầu ngày; z: tới lúc nào (mặc định hết ngày) */
function daySum(a,z=a+864e5){const inR=t=>t>=a&&t<z;const S={out:0,nOut:0,ret:0,q:{},inv:0,nIn:0,inC:0,inT:0,outC:0,outT:0,exC:0,exT:0,oiC:0,oiT:0,ivC:0,ivT:0,qiC:0,qiT:0,qoC:0,qoT:0,debt:0,dep:0,coll:0,rows:[]};
 for(const m of MV){if(!inR(m.at))continue;if(m.type==='out'){S.nOut++;S.out+=+m.total||0;S.debt+=Math.max(0,(+m.total||0)-paidOf(m.id));for(const l of m.lines||[]){const u=un(F[l.fab]);S.q[u]=r2((S.q[u]||0)+(+l.qty||0))}}
  if(m.type==='ret')S.ret+=+m.total||0;if(m.type==='in'){S.nIn++;S.inv+=+m.total||0}S.rows.push([when(m.at).split(' ').pop()||'',m.liq?'Thanh lý':TYP[m.type],m.no,pName(m.partner,m.type),+m.total||0])}
 for(const y of PY){if(!inR(y.at)||y.method==='none')continue;const a=+y.amount||0,c=y.method!=='transfer';if(y.dir==='in'){c?S.inC+=a:S.inT+=a;if(y.hold)S.dep+=a;else if(!y.move)S.coll+=a}else if(payInv(y))S[c?'ivC':'ivT']+=a;else{c?S.outC+=a:S.outT+=a}
  S.rows.push([when(y.at).split(' ').pop()||'',y.dir==='in'?'Thu':'Chi',METHOD[y.method]||'',pName(y.partner)+(y.note?' · '+y.note:''),y.dir==='in'?a:-a])}
 for(const e of EX){if(e.partner||e.hold||exOwe(e)||!inR(exAt(e)))continue;const a=incAmt(e),k=e.cat==='inc'?'oi':e.cat==='inv'?'iv':'ex';S[k+(e.method==='transfer'?'T':'C')]+=a;S.rows.push([when(exAt(e)).split(' ').pop()||'',isCost(e)?'Chi phí':ECAT[e.cat],isCost(e)?ECAT[e.cat]||'':METHOD[e.method]||'',e.note||'',k==='oi'?a:-a])}
 /* chủ góp, rút quỹ cũng làm đổi tiền trong két (LT-008); số dư đầu và đặt lại theo thực tế chỉ sửa sổ, không tính */
 for(const x of FU){if(!inR(x.at)||(x.kind!=='add'&&x.kind!=='out'))continue;const v=+x.amount||0;S[(v<0?'qo':'qi')+(fAcc(x)==='bank'?'T':'C')]+=Math.abs(v);S.rows.push([when(x.at).split(' ').pop()||'',v<0?'Rút quỹ':'Góp quỹ',METHOD[fAcc(x)==='bank'?'transfer':'cash']||'',x.note||'',v])}
 S.rows.sort((x,y)=>String(x[0]).localeCompare(String(y[0])));S.netC=S.inC+S.oiC+S.qiC-S.outC-S.exC-S.ivC-S.qoC;S.netT=S.inT+S.oiT+S.qiT-S.outT-S.exT-S.ivT-S.qoT;return S}
/* tiền mặt đầu ngày a = số đếm của lần chốt trước (c, ngày d = 'YYYYMMDD') + thu − chi tiền mặt từ lúc chốt đó, gồm cả những ngày quên chốt (CR-022) */
function tillOpen(c,d,a){const counted=+c?.counted||0;if(!c)return{counted,more:0,open:0};const t=new Date(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6)).getTime(),from=Math.min(Math.max(+c.at||0,t),t+864e5),more=from<a?daySum(from,a).netC:0;return{counted,more,open:counted+more}}
/* giá vải của một cây theo phiếu nhập, không gồm cước (CR-022); không rõ phiếu nhập thì lấy giá vốn */
function fabPrice(r){const m=r&&MV.find(x=>x.id===r.src&&x.type==='in'),k=codeKey(F[r?.fab]?.code),b=m&&(m.buy||[]).find(b=>codeKey(b.code)===k),q=b?(m.lines||[]).reduce((s,l)=>s+(l.fab===r.fab?+l.qty||0:0),0):0,v=q>0?Math.round((+b.vnd||0)/q):0;return v>0?v:Math.round(+r?.cost||0)}
/* giá theo nhóm khách (CR-033): khách sỉ lấy giá sỉ, khách lẻ lấy giá lẻ; chưa chọn nhóm thì 0. Khách sỉ mà mẫu chưa có giá sỉ cũng là 0, không lấy giá lẻ */
const tierPrice=(fab,pid=BP)=>{const t=PA[pid]?.tier;return t==='si'?+F[fab]?.priceSi||0:t==='le'?+F[fab]?.price||0:0};
/* giá niêm yết cho người không được sửa giá */
const retPrice=(fab,pid)=>PA[pid]?.tier?lastSale(fab,null,pid)?.price||tierPrice(fab,pid):+F[fab]?.price||0; // giá trả lại: khách có nhóm lấy giá đã bán gần nhất rồi giá theo nhóm, khách khác giá lẻ
const listPrice=(fab,pid=BP)=>PA[pid]?.tier==='si'?tierPrice(fab,pid):+F[fab]?.price||0;
/* giá lần bán gần nhất của đúng mã cho đúng khách (phiếu sửa giữ ngày gốc, ghi lúc sửa ở edAt nên vẫn tính là mới nhất); cùng màu trước, không có thì cùng mã màu khác */
function lastSale(fab,color,pid=BP){if(!pid||!fab)return null;let same=null,any=null;const tm=m=>+m.edAt||+m.at||0;for(const m of MV)if(m.type==='out'&&m.partner===pid&&!m.liq)for(const l of m.lines||[])if(l.fab===fab&&+l.price>0){const o={price:+l.price,at:m.at,no:m.no,t:tm(m)};if(color!=null&&l.color===color&&(!same||o.t>same.t))same=o;if(!any||o.t>any.t)any=o}
 return same?{...same,same:true}:any?{...any,same:false}:null}/* ---------- rà soát dữ liệu (CR-023, docs/02 mục 17) ----------
   Phiếu đã lưu mà không làm đổi kho hay công nợ: tìm bản ghi trỏ tới thứ không còn, cây lệch số, tổng tiền sai. Xét bản ghi ở nơi đang xem,
   tìm thứ được trỏ tới trong dữ liệu mọi nơi (RAW). Trả [{k, c, id, msg}]; rỗng là ổn. */
const auDay=t=>new Date(+t||0).toLocaleDateString('vi-VN');
function audit(){const out=[],add=(k,c,id,msg)=>out.push({k,c,id,msg}),MI=new Set(RAW.MV.map(m=>m.id)),lab=m=>(m.no||'không số'),adjR=new Set();
 for(const m of RAW.MV)if(m.type==='adj')for(const l of m.lines||[])if(l.roll)adjR.add(l.roll);
 const sold=new Set();
 for(const m of MV){const L=m.lines||[];
  if(['out','rs','tr'].includes(m.type)&&m.st!=='cx'){const miss=new Set();for(const l of L)for(const c of l.cuts||[]){if(!(+c.qty>EPS))continue;if(c.roll&&!RAW.RL[c.roll])miss.add(c.roll);else if(m.type==='out'&&c.whole&&!isBulkCut(c))sold.add(c.roll)}
   if(miss.size)add('cut-miss','moves',m.id,'Phiếu '+lab(m)+' lấy hàng từ '+miss.size+' cây không còn trong kho: kho không trừ đúng số')}
  if(m.type==='adj'&&L.some(l=>l.roll&&!RAW.RL[l.roll]))add('cut-miss','moves',m.id,'Phiếu kiểm kho '+lab(m)+' sửa cây không còn trong kho');
  if(['in','ret','open'].includes(m.type)){let n=0;for(const l of L)for(const r of l.rolls||[])if(!RAW.RL[r])n++;if(n)add('in-miss','moves',m.id,'Phiếu '+lab(m)+' thiếu '+n+' cây trong kho: hàng chưa vào kho đủ')}
  if(m.partner&&!RAW.PA[m.partner])add('partner-miss','moves',m.id,'Phiếu '+lab(m)+' ghi cho khách hoặc NCC không còn trong danh sách: công nợ không hiện ở ai');
  if(m.type==='out'&&L.some(l=>l.amt!=null)){const s=L.reduce((a,l)=>a+(+l.amt||0),0)-(+m.disc||0);if(Math.abs(s-(+m.total||0))>1)add('total','moves',m.id,'Phiếu '+lab(m)+': tổng tiền '+money(+m.total||0)+' khác cộng các dòng trừ giảm giá '+money(s))}}
 for(const [id,r] of Object.entries(RL)){if(r.bulk)continue;const left=+r.left||0,len=+r.len||0;
  if(left<-EPS)add('left-neg','rolls',id,'Cây '+rollLab(r)+' của '+fabName(r.fab)+' còn số âm ('+qf(left)+')');
  else if(left>len+0.01&&!adjR.has(id))add('left-over','rolls',id,'Cây '+rollLab(r)+' của '+fabName(r.fab)+' còn '+qf(left)+', nhiều hơn lúc vào kho ('+qf(len)+')');
  else if(sold.has(id)&&len>0&&left>=len-EPS)add('whole-left','rolls',id,'Cây '+rollLab(r)+' của '+fabName(r.fab)+' đã bán nguyên cây mà kho vẫn còn đủ '+qf(left)+': kho chưa trừ')}
 for(const y of PY)if(y.move&&!MI.has(y.move))add('pay-orphan','payments',y.id,'Khoản '+(y.dir==='in'?'thu':'chi')+' '+money(+y.amount||0)+' ngày '+auDay(y.at)+' gắn với phiếu không còn');
 for(const e of EX)if(e.move&&!MI.has(e.move))add('exp-orphan','expenses',e.id,'Chi phí '+money(+e.amount||0)+' ngày '+auDay(e.at)+' gắn với phiếu không còn');
 for(const [id,h] of Object.entries(H))if(h.status==='done'&&h.move&&!MI.has(h.move))add('hold-orphan','holds',id,'Phần giữ hàng đã lấy mà không còn phiếu bán');
 return out}
/* ----- Đơn đặt NCC (CR-044): đã về tính từ phiếu nhập có trường po, không lưu trong đơn; không công thức nào ở trên đọc bảng này ----- */
let POA=null,POX={};
const poMv=id=>{if(POA!==RAW.MV){POA=RAW.MV;POX={};for(const m of RAW.MV)if(m.po&&m.type==='in')(POX[m.po]=POX[m.po]||[]).push(m)}return POX[id]||[]};
const YDM=.9144;
/* số của một dòng phiếu nhập theo đơn vị đặt; khác loại (kg với mét) thì không quy đổi được, tính 0 */
const poIn1=(l,u)=>{const fu=F[l.fab]?.unit||'m';if(fu==='kg'||u==='kg')return fu===u?+l.qty||0:0;if(fu==='yd')return(+l.qty||0)*(u==='yd'?1:YDM);return u==='yd'?Array.isArray(l.yd)?l.yd.reduce((a,x)=>a+(+x||0),0):(+l.qty||0)/YDM:+l.qty||0};
/* từng dòng đơn kèm got (đã về), left (còn). Dòng không ghi màu nhận phần các dòng có màu cùng mã không nhận */
function poLeft(o){const I=poMv(o.id).flatMap(m=>m.lines||[]),is=(l,x)=>l.fab===x.fab&&!!l.fab||!!codeKey(l.code)&&codeKey(l.code)===codeKey(F[x.fab]?.code);
 return (o.lines||[]).map(l=>{const c=norm(l.color),its=I.filter(x=>is(l,x)&&(c?norm(x.color)===c:!(o.lines||[]).some(y=>y!==l&&norm(y.color)&&is(y,x)&&norm(y.color)===norm(x.color))));
  const got=r2(its.reduce((a,x)=>a+poIn1(x,l.unit||'m'),0));return{...l,got,left:r2(Math.max(0,(+l.qty||0)-got))}})}
const poOpen=o=>o.st!=='closed'&&poLeft(o).some(l=>l.left>EPS);
/* đang về theo mẫu vải ở nơi đang xem: {mã: {q theo đơn vị của mẫu, eta: ngày hẹn gần nhất}} */
function poMap(){const O={};for(const [id,o] of Object.entries(RAW.PO))if(inBr(o)&&o.st!=='closed')for(const l of poLeft({...o,id})){if(!(l.left>EPS))continue;
 const f=F[l.fab]?l.fab:Object.keys(F).find(k=>codeKey(F[k].code)===codeKey(l.code));if(!f)continue;const x=O[f]=O[f]||{q:0,eta:''},fu=F[f].unit||'m';if((fu==='kg')!==(l.unit==='kg'))continue;
 x.q=r2(x.q+(l.unit===fu?l.left:l.unit==='yd'?l.left*YDM:fu==="yd"?l.left/YDM:l.left));if(o.eta&&(!x.eta||o.eta<x.eta))x.eta=o.eta}
 for(const k in O)if(!(O[k].q>EPS))delete O[k];return O}
