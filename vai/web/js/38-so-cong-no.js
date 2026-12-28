/* ================= SỔ CÔNG NỢ: bấm ô tổng ở Khách, công nợ → danh sách nợ gọn, có tìm; bấm từng người → bên trái mua hàng theo đơn, bên phải các khoản đã trả, cuối trang còn nợ ================= */
var BK=null,BKTC=0; // BKTC=1: hộp thu, trả mở từ màn Thu chi, xong thì về lại đó
const DKL={customer:'Khách hàng',supplier:'Nhà cung cấp',service:'Chi phí'};
const nf0=v=>Math.round(+v||0).toLocaleString('vi-VN');
const bkBack=pid=>BKTC?close():BK&&BK.id===pid&&PA[pid]?debtBook(pid):partnerView(pid);
/* Tách công nợ một người thành 2 cột, tổng 2 cột trừ nhau đúng bằng balance() (và cnyBal() với NCC tính theo tệ) */
function bookOf(id){const p=PA[id];if(!p)return null;const sup=isOwe(p.kind),svc=p.kind==='service',cy=isCny(p),r=cy?pRate(id):0;const L=[],P=[];
 const oc=cy?obCnyOf(p,r):0;if(+p.ob||oc)L.push({k:'ob',at:p.obAt||p.at||0,v:+p.ob||0,c:oc,neg:(+p.ob||0)<0});
 if(svc)for(const x of EX)if(x.partner===id)L.push({k:'ex',at:x.at,x,v:+x.amount||0,c:0});
 for(const m of MV){if(m.shipTo===id&&m.type==='in')L.push({k:'sh',at:m.at,m,v:+m.ship||0,c:r>0?shipOf(m)/r:0});if(m.partner!==id)continue;
  if(sup){if(m.type==='in')L.push({k:'mv',at:m.at,m,v:(+m.total||0)-shipOf(m),c:cy?mvCny(m,r):0});else if(m.type==='rs')L.push({k:'mv',at:m.at,m,v:-(+m.total||0),c:cy?-mvCny(m,r):0,neg:1})}
  else{if(m.type==='out')L.push({k:'mv',at:m.at,m,v:+m.total||0,c:0});else if(m.type==='ret')L.push({k:'mv',at:m.at,m,v:-(+m.total||0),c:0,neg:1})}}
 for(const y of PY){if(y.partner!==id)continue;const a=+y.amount||0,pos=sup?y.dir!=='in':y.dir==='in';P.push({at:y.at,y,v:pos?a:-a,c:cy?(pos?1:-1)*yCny(y,r):0,neg:!pos})}
 L.sort((a,b)=>b.at-a.at);P.sort((a,b)=>b.at-a.at);
 const tl=L.reduce((a,x)=>a+x.v,0),tp=P.reduce((a,x)=>a+x.v,0),cl=L.reduce((a,x)=>a+x.c,0),cp=P.reduce((a,x)=>a+x.c,0);
 return{p,sup,svc,cy,r,L,P,tl:Math.round(tl),tp:Math.round(tp),b:Math.round(tl-tp),cl:r2c(cl),cp:r2c(cp),cb:r2c(cl-cp),last:Math.max(L[0]?.at||0,P[0]?.at||0),no:L.filter(x=>x.k==='mv'||x.k==='ex').length}}
const avC=s=>{let h=0;for(const ch of String(s||''))h=(h*31+ch.codePointAt(0))%360;return h};
const avH=(name,lg)=>`<span class="av${lg?' lg':''}" style="--avh:${avC(name)}">${esc((String(name||'?').trim()[0]||'?').toUpperCase())}</span>`;
function debtList(kind,all,q){if(!R('p_view'))return toast('Bạn chưa được cấp quyền xem công nợ');kind=DKL[kind]?kind:'customer';BK={kind,all:!!all,q:q||'',id:null};
 sheet(`<div class="dbtop"><h2>📒 Sổ công nợ</h2><div class="row" style="margin:0;gap:6px">${full||R('p_edit')?`<button class="btn s" data-dnew>+ Thêm ${kind==='customer'?'khách':kind==='supplier'?'NCC':'mới'}</button>`:''}<button class="btn back s" data-x>Đóng</button></div></div>
 <div class="seg dbseg" id="dl-k">${Object.entries(DKL).map(([k,l])=>`<button data-dk="${k}" class="${k===kind?'on':''}">${l}</button>`).join('')}</div>
 <div id="dl-s" class="kp dbsum"></div>${kind==='service'&&exDue()>0?`<div class="note">Chi phí ghi chưa trả, không có tên người nhận: <b>${money(exDue())}</b>. <button type="button" class="btn g s" data-exdue>Mở danh sách</button></div>`:''}
 <div class="dlsrch"><input id="dl-q" class="in" type="search" placeholder="🔍 Tìm theo tên${kind==='customer'?' khách':kind==='supplier'?' nhà cung cấp':''}, số điện thoại…" value="${esc(BK.q)}" autocomplete="off" enterkeyhint="search"><div class="seg" id="dl-f" style="margin:8px 0 0"></div></div>
 <div id="dl-l" class="dll"></div>`);
 const rows=Object.entries(PA).filter(([,p])=>p.kind===kind).map(([id,p])=>{const B=bookOf(id);return{id,p,B}});
 const sup=isOwe(kind),svc=kind==='service',owe=rows.filter(x=>x.B.b>0),tot=owe.reduce((a,x)=>a+x.B.b,0);
 const C=sup&&!svc?rows.filter(x=>x.B.cy&&x.B.cb>0):[],cT=C.reduce((a,x)=>a+x.B.cb,0),cV=C.reduce((a,x)=>a+Math.max(0,x.B.b),0);
 $('#dl-s').innerHTML=`<div class="${tot?'bad':''}"><b>${money(tot)}</b><span>${svc?'shop đang nợ phí':sup?'shop đang nợ NCC':'khách đang nợ shop'}</span></div>${cT>0?`<div class="bad"><b>${dualH(cT,cV)}</b><span>trong đó NCC tính theo tệ</span></div>`:''}<div><b>${owe.length} / ${rows.length}</b><span>${svc?'người':sup?'NCC':'khách'} còn nợ / tất cả</span></div>`;
 const drawL=()=>{const qq=norm(BK.q);const L=rows.filter(x=>(BK.all||x.B.b!==0||(x.B.cy&&x.B.cb!==0))&&(!qq||norm(x.p.name+' '+(x.p.phone||'')).includes(qq))).sort((a,b)=>b.B.b-a.B.b||String(a.p.name).localeCompare(String(b.p.name),'vi'));
  $('#dl-f').innerHTML=`<button data-df="0" class="${BK.all?'':'on'}">Còn nợ (${rows.filter(x=>x.B.b!==0||(x.B.cy&&x.B.cb!==0)).length})</button><button data-df="1" class="${BK.all?'on':''}">Tất cả (${rows.length})</button>`;
  $('#dl-l').innerHTML=L.map(x=>{const B=x.B,b=B.b,neg=B.cy?B.cb<0:b<0,zero=B.cy?B.cb===0&&b<=0:b===0;
   const amt=B.cy?(zero?'Hết nợ':`<span class="dbd"><b>${neg?'dư ':''}${cnyF(Math.abs(B.cb))}</b><small>${money(Math.abs(b))}</small></span>`):(zero?'Hết nợ':`${neg?'dư ':''}${money(Math.abs(b))}`);
   return `<div class="dlr" data-pid="${esc(x.id)}">${avH(x.p.name)}<div class="dln"><b>${esc(x.p.name)}</b><small>${esc([svc?(SROLE[x.p.role]||SROLE.other):'',x.p.phone].filter(Boolean).join(' · '))}${B.no?(svc||x.p.phone?' · ':'')+B.no+(svc?' khoản':' đơn'):''}${B.last?' · gần nhất '+fdate(B.last):''}</small></div><div class="dla${!zero&&!neg?' pos':''}${zero?' z':''}">${amt}${!zero?`<small>${neg?(sup?'NCC giữ dư':'shop giữ dư'):sup?'shop nợ':'khách nợ'}</small>`:''}</div><i class="dlx">›</i></div>`}).join('')||`<div class="empty">${rows.length?(BK.q?'Không có ai khớp “'+esc(BK.q)+'”.':'Không ai còn nợ. Bấm <b>Tất cả</b> để xem hết.'):'Chưa có '+(svc?'đơn vị vận chuyển, người nhận phí':sup?'nhà cung cấp':'khách hàng')+' nào.'}</div>`};
 drawL();
 $('#sh').oninput=e=>{if(e.target.id==='dl-q'){BK.q=e.target.value;drawL()}};
 $('#sh').onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='dl-q'){e.preventDefault();e.target.blur()}};
 $('#sh').onclick=e=>{const r=e.target.closest('[data-pid]');if(r)return debtBook(r.dataset.pid);const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('x' in d)return close();if('exdue' in d)return exDueGo();if('dnew' in d){const k=BK.kind;return partnerForm(k,null,id=>debtBook(id))}if(d.dk)return debtList(d.dk,BK.all,'');if(d.df!=null){BK.all=d.df==='1';return drawL()}}}
function debtBook(id){const B=bookOf(id);if(!B)return;const {p,sup,svc,cy}=B;if(!BK||BK.kind!==p.kind)BK={kind:p.kind,all:false,q:''};BK.id=id;
 const A=(c,v,neg)=>cy?`<span class="dbd"><b>${neg?'−':''}${cnyF(Math.abs(c))}</b><small>${neg?'−':''}${money(Math.abs(v))}</small></span>`:`<b>${neg?'−':''}${money(Math.abs(v))}</b>`;
 const T=(c,v,neg)=>cy?`<b>${neg?'−':''}${cnyF(Math.abs(c))}</b><small>${neg?'−':''}${money(Math.abs(v))}</small>`:`<b>${neg?'−':''}${money(Math.abs(v))}</b>`;
 const line=(m,l)=>{const f=F[l.fab],u=un(f),bu=cy&&m.type==='in'?(m.buy||[]).find(b=>f&&norm(b.code)===norm(f.code)):null,cn=bu&&bu.cur==='cny'&&+bu.cny>0&&!(+bu.kg>0);
  const qr=cn&&Array.isArray(l.yd)?r2(l.yd.reduce((a,v)=>a+(+v||0),0)):l.qty,qu=cn&&Array.isArray(l.yd)?'yd':u;
  return `<div class="dbl"><div><b>${esc(f?.code||'?')}</b> ${esc(l.color||'')}</div><div class="r">${qf(qr)} ${qu}</div></div><div class="dbl s"><div>× ${cn?cnyF(bu.cny):nf0(l.price)}</div><div class="r">${cn?cnyF(qr*(+bu.cny)):nf0((+l.qty||0)*(+l.price||0))}</div></div>`};
 const lcard=x=>{if(x.k==='ob')return `<div class="dbo" data-obe><div class="dbh"><b>${svc?'Chi phí đầu kỳ':'Nợ đầu kỳ'}</b><span>${fdate(x.at)}</span></div>${p.obNote?`<div class="dbn">${esc(p.obNote)}</div>`:''}<div class="dbt"><span>${sup?'shop nợ từ trước':'nợ từ trước'}</span>${A(x.c,x.v,x.neg)}</div></div>`;
  if(x.k==='ex')return `<div class="dbo" data-exid="${esc(x.x.id)}"><div class="dbh"><b>${esc(ECAT[x.x.cat]||'Chi phí')}</b><span>${fdate(x.at)}</span></div>${x.x.note?`<div class="dbn">${esc(x.x.note)}</div>`:''}<div class="dbt"><span>Phát sinh</span>${A(0,x.v)}</div></div>`;
  if(x.k==='sh')return `<div class="dbo" data-mid="${esc(x.m.id)}"><div class="dbh"><b>Cước ${esc(x.m.no)}</b><span>${fdate(x.at)}</span></div><div class="dbn">phiếu nhập của ${esc(pName(x.m.partner,'in'))}</div><div class="dbt"><span>Cước vận chuyển</span>${A(0,x.v)}</div>${paidShip(x.m.id)?`<div class="dbn">đã trả ngay ${nf0(paidShip(x.m.id))}, xem cột bên</div>`:''}</div>`;
  const m=x.m,pd=paidOf(m.id);return `<div class="dbo${x.neg?' ng':''}" data-mid="${esc(m.id)}"><div class="dbh"><b>${esc(m.no)}</b><span>${fdate(m.at)}</span></div>${x.neg?`<div class="dbtag">${m.type==='ret'?'Khách trả hàng':'Trả hàng NCC'}</div>`:''}${(m.lines||[]).map(l=>line(m,l)).join('')}
   ${m.disc?`<div class="dbl s"><div>Chiết khấu</div><div class="r">−${nf0(m.disc)}</div></div>`:''}${shipOf(m)?`<div class="dbl s"><div>Cước ghi cho ${esc(pName(m.shipTo))}</div><div class="r">−${nf0(shipOf(m))}</div></div>`:''}
   <div class="dbt"><span>${x.neg?'Trừ nợ':'Tiền đơn'}</span>${A(x.c,x.v,x.neg)}</div>${pd&&!x.neg?`<div class="dbn">đã trả ngay ${nf0(pd)}, xem cột bên</div>`:''}</div>`};
 const PL=x=>x.neg?(svc?'Hoàn lại':sup?'NCC hoàn tiền':'Trả lại khách'):(svc?'Đã trả':sup?'Trả NCC':'Khách trả');
 const pcard=x=>{const y=x.y,m=y.move&&MV.find(z=>z.id===y.move);return `<div class="dbp${x.neg?' ng':''}" data-yid="${esc(y.id)}"><div class="dbh"><b>${PL(x)}</b><span>${fdate(x.at)}</span></div><div class="dbv">${A(x.c,x.v,x.neg)}</div><div class="dbn">${esc([METHOD[y.method]||'',m?'theo phiếu '+m.no:'',cy&&+y.rate?'tỷ giá '+(+y.rate).toLocaleString('vi-VN'):'',y.note&&!(m&&/phiếu/.test(y.note))?y.note:''].filter(Boolean).join(' · '))}${Array.isArray(y.imgs)&&y.imgs.length?' · 📷 '+y.imgs.length:''}</div></div>`};
 const b=B.b,ng=cy?B.cb<0:b<0,z=cy?B.cb===0&&b<=0:b===0;
 sheet(`<div class="dbtop"><button class="btn back s" data-x>‹ Danh sách</button><span class="hint" style="margin:0">Sổ công nợ</span></div>
 <div class="dbhd">${avH(p.name,1)}<div style="min-width:0"><h2>${esc(p.name)}</h2><div class="hint" style="margin:2px 0 0">${esc([svc?(SROLE[p.role]||SROLE.other):sup?'Nhà cung cấp':'Khách hàng',p.phone,p.addr].filter(Boolean).join(' · '))}${cy?' · tính nợ theo tệ':''}</div></div></div>
 <div class="row dbact">${R('p_pay')?(svc?'<button class="btn s" data-pay="out">Trả tiền</button>':sup?'<button class="btn s" data-pay="out">Trả tiền NCC</button>':'<button class="btn s" data-pay="in">Thu tiền khách</button>'):''}<button class="btn g s xp" data-stm>Sao kê PDF, Excel</button><button class="btn g s" data-pv>Trang đầy đủ</button></div>
 <div class="dbgrid"><section class="dbc"><div class="dbch">${svc?'🧾 Phát sinh':sup?'📦 Nhập hàng':'🧾 Mua hàng'}<small>${B.no} ${svc?'khoản':'đơn'}</small></div>${B.L.map(lcard).join('')||'<div class="hint">Chưa có.</div>'}</section>
 <section class="dbc pay"><div class="dbch">💵 Đã trả<small>${B.P.length} lần</small></div>${B.P.map(pcard).join('')||'<div class="hint">Chưa trả lần nào.</div>'}</section></div>
 <div class="dbf"><div><span>${svc?'Tổng phát sinh':sup?'Tổng tiền hàng':'Tổng mua'}</span>${T(B.cl,B.tl,B.tl<0)}</div><div><span>Đã trả</span>${T(B.cp,B.tp,B.tp<0)}</div><div class="dbr${!z&&!ng?' bad':''}"><span>${z?'Hết nợ':ng?(sup?'NCC đang giữ dư':'Shop giữ dư'):(sup?'Shop còn nợ':'Còn nợ')}</span>${T(B.cb,b,false)}</div></div>${linkBox(id)}`);
 $('#sh').oninput=null;$('#sh').onkeydown=null;
 $('#sh').onclick=e=>{const back=()=>debtBook(id);if(linkClick(e,id,back))return;
  const r=e.target.closest('[data-mid]');if(r){const m=MV.find(x=>x.id===r.dataset.mid);if(m){slipView(m.id,m);bkWrap(back)}return}
  const xr=e.target.closest('[data-exid]');if(xr){const x=EX.find(z=>z.id===xr.dataset.exid);if(x&&x.move&&MV.find(m=>m.id===x.move)){slipView(x.move);return bkWrap(back)}if(x&&R('e_edit'))return expForm(x.id,{back:id});return}
  const yr=e.target.closest('[data-yid]');if(yr){payView(yr.dataset.yid);return bkWrap(back)}
  if(e.target.closest('[data-obe]')){if(R('p_edit'))return partnerForm(p.kind,id);if(full||R('p_pay'))return obQuick(p.kind);return}
  const bt=e.target.closest('button');if(!bt)return;const d=bt.dataset;
  if('x' in d)return debtList(BK.kind,BK.all,BK.q);if(d.pay)return payForm(id,d.pay);if('stm' in d)return xpAsk('sao kê công nợ '+p.name,()=>partnerSpec(id));if('pv' in d){BK=null;return partnerView(id)}}}
/* Mở phiếu, khoản tiền từ sổ công nợ: nút Đóng, Xem công nợ quay lại đúng trang sổ */
function bkWrap(back){const o=$('#sh').onclick;$('#sh').onclick=e=>{const b=e.target.closest('button');if(b&&('x' in b.dataset||'pv' in b.dataset))return back();return o&&o(e)}}
$('#pkp').onclick=e=>{const t=e.target.closest('#pkp>div');if(!t)return;debtList(PK,t===$('#pkp').firstElementChild,'')};