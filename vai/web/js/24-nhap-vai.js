/* ================= NHẬP VẢI ================= */
/* Mỗi phiếu nhập có thể gồm nhiều mẫu vải (khối). Mỗi khối: mã, tên, ảnh, đơn vị, các màu, từng cây. */
let NMODE='in',NP='',assets=null,NAT=[];
const UNL={yd:'Yard (y)',m:'Mét (m)',kg:'Kg'},USH={yd:'y',m:'m',kg:'kg'};
const fabImgs=f=>(f&&Array.isArray(f.imgs))?f.imgs:[];
const blobUrl=id=>(window.VAI_BASE||'')+'/_blob/'+encodeURIComponent(id);
function autoCode(){const used=new Set([...Object.values(F).map(f=>codeKey(f.code)),...NB.map(b=>codeKey(b.code))]);let n=Object.keys(F).length+1,c;do{c='VAI'+String(n++).padStart(2,'0')}while(used.has(codeKey(c)));return c}
const LSG=k=>{try{return localStorage.getItem('kv:'+k)||''}catch{return ''}},LSS=(k,v)=>{try{localStorage.setItem('kv:'+k,v)}catch{}};
const LSU=()=>LSG('unit');
/* Đơn vị kho: vải mới nhập theo Yard thì kho tính bằng mét chính phẩm (giống KamyHome). Mã có sẵn giữ đơn vị cũ. */
const stU=b=>{const f=b.fab&&F[b.fab];return f?(f.unit||'m'):(b.unit==='kg'?'kg':'m')};
const conv=b=>b.unit==='yd'&&stU(b)==='m';
const defK=()=>LSG('k_yd')||'0,9144';
const KFAC=b=>conv(b)?(dec(b.k||defK())||0.9144):1;
const unitsOk=b=>{const f=b.fab&&F[b.fab];return f?(f.unit==='m'&&NMODE!=='ret'?['yd','m']:[f.unit||'m']):['yd','m','kg']};
const ymd=t=>{const d=new Date(t||Date.now());return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function newNB(fab){const f=fab&&F[fab];let unit=LSU()||'yd';if(f)unit=f.unit||'m';else if(!['yd','m','kg'].includes(unit))unit='yd';
 /* ok: người nhập đã chủ ý nhập thêm vào mã có sẵn; gõ hay AI đọc ra mã có sẵn thì phải bấm xác nhận (CR-009) */
 return{fab:f?fab:'',ok:!!f,code:f?f.code:'',name:f?(f.name||''):'',unit,imgs:[],nf:[],cols:[{color:'',rl:['']}],price:'',sale:'',lot:'',cur:LSG('cur')||'cny',cny:'',rate:LSG('rate'),k:'',kg:'',kgp:LSG('kgp'),ship:''}}
/* giá trả lại tự điền theo khách (CR-033); pa: số máy đã điền, khác đi là người dùng đã gõ thì giữ */
function retFill(b){if(!b.fab||!F[b.fab]||(String(b.price||'').trim()&&b.price!==b.pa))return;const v=retPrice(b.fab,NP);b.price=b.pa=v>0?String(v):''}
let NPAY='',NMETH='cash',NDATE='',NNOTE='',NSHIP='',NSPAY='',NSMETH='cash',NCHK=false;
let NB=[newNB()];NB[0].code='';
function setNMode(m){if(m!==NMODE){NMODE=m;NPO='';NP='';NPAY='';NSHIP='';NSPAY='';NCHK=false;NB.forEach(b=>{if(b.fab&&F[b.fab])b.price=b.pa=''})}
 $('#v-nhap').dataset.m=m;$$('#nmode button').forEach(b=>b.classList.toggle('on',b.dataset.m===m))}
$('#nmode').onclick=e=>{const b=e.target.closest('[data-m]');if(b){setNMode(b.dataset.m);renderNhap()}};
const rlQ=c=>c.rl.map(dec).filter(x=>x>0).map(r2);
function shipAuto(b){return Math.round(dec(b.kg)*mon(b.kgp))}
function bCalc(b){let n=0,q=0;for(const c of b.cols){const a=rlQ(c);n+=a.length;q+=a.reduce((x,y)=>x+y,0)}q=r2(q);const K=KFAC(b),Q=Math.round(q*K*100)/100;
 if(NMODE==='ret'){const pr=mon(b.price),tot=Math.round(Q*pr);return{n,q,Q,K,vnd:tot,ship:0,tot,ppu:pr,amt:tot}}
 const vnd=b.cur==='cny'?Math.round(q*dec(b.cny)*mon(b.rate)):Math.round(q*mon(b.price));
 const ship=String(b.ship).trim()!==''?mon(b.ship):shipAuto(b),tot=vnd+ship;
 const rt=b.cur==='cny'?mon(b.rate):0,cy=b.cur==='cny'?r2c(q*dec(b.cny)):0,cyT=rt>0?r2c(cy+ship/rt):0;
 return{n,q,Q,K,vnd,ship,tot,ppu:Q>0?Math.round(tot/Q):0,amt:tot,cy,cyT,rt}}
function blkEmpty(b){return !b.fab&&!b.code.trim()&&!b.cols.some(c=>c.color.trim()||rlQ(c).length)}
function renderNhap(){try{trBanners()}catch(e){console.warn(e)}const ret=NMODE==='ret';if(ret)NB.forEach(retFill);later(()=>{try{qkNhap()}catch(e){console.warn(e)}});
 $('#ntitle').textContent=ret?'Khách trả lại vải':'Nhập vải · tạo mã vải';$('#npartl').textContent=ret?'Khách trả hàng, hoàn tiền':'Nhà cung cấp, thanh toán';
 poBtn();partOpts($('#npart'),ret?'customer':'supplier',NP,ret?'— Chọn khách —':'— Chọn nhà cung cấp —');
 $('#nai').hidden=!sample&&!NAT.length&&false;
 $('#fabcodes').innerHTML=Object.values(F).filter(f=>ret||!f.off).map(f=>`<option value="${esc(f.code)}">${esc(f.name||'')}</option>`).join('');
 $('#nblocks').innerHTML=NB.map((b,i)=>{const f=b.fab&&F[b.fab],u=USH[b.unit]||'m',s=f?stockOf(b.fab):null;
  const sugC=[...new Set([...(f?.colors||[]),...Object.values(F).flatMap(x=>x.colors||[])])].filter(c=>!b.cols.some(x=>norm(x.color)===norm(c))).slice(0,16);
  return `<div class="fblk" data-b="${i}">
  <div class="fbcode"><div class="row" style="justify-content:space-between;align-items:center"><b class="fbh">Mẫu vải ${NB.length>1?i+1:''}</b>${NB.length>1?`<button class="ib sm" data-brm="${i}" aria-label="Bỏ mẫu vải này">✕</button>`:''}</div>
   <label class="f" for="bc-${i}">Mã vải</label><input class="in big" id="bc-${i}" data-bk="code" list="fabcodes" value="${esc(b.code)}" placeholder="Gõ mã có sẵn, hoặc mã mới VD: VAI03" autocomplete="off">
   ${f?.off&&!ret?`<div class="fbdup"><div><b>Mã ${esc(f.code)} đã dừng kinh doanh</b><br>Mở lại thì mới nhập được.</div><div class="row">${R('k_edit')?`<button class="btn s" data-bop="${i}">Kinh doanh lại</button>`:''}<button class="btn g s" data-bno="${i}">Đổi mã khác</button></div></div>`:f&&!b.ok&&!ret?`<div class="fbdup">${fabImgs(f)[0]?`<img src="${blobUrl(fabImgs(f)[0])}" alt="">`:''}<div><b>Mã ${esc(f.code)} đã có</b><br>${esc(f.name||'Chưa ghi tên')} · đang còn ${s.n} cây · ${qf(s.q)} ${un(f)}</div><div class="row"><button class="btn s" data-bok="${i}">Nhập thêm vào mã này</button><button class="btn g s" data-bno="${i}">Đổi mã khác</button></div></div>`:''}<div class="hint" style="margin:4px 2px 0"${f&&(!b.ok||f.off)&&!ret?' hidden':''}>${f?`${f.off?'<b>Mã đang dừng kinh doanh</b>, lưu phiếu thì tự kinh doanh lại':'Mã có sẵn'} · đang còn <b>${s.n}</b> cây · <b>${qf(s.q)}</b> ${un(f)}`:b.code.trim()?'<b style="color:var(--sc)">Mã mới</b>, sẽ tạo mẫu vải khi lưu phiếu.':'Chọn mã có sẵn trong danh sách gợi ý, hoặc gõ mã mới.'}</div>
   <label class="f" for="bn-${i}">Tên vải</label><input class="in" id="bn-${i}" data-bk="name" value="${esc(b.name)}" placeholder="VD: Kaki thun, lụa satin, bò 12oz"${f?' readonly':''}>
   <label class="f">Ảnh vải</label><div class="fbimgs">${[...(f?fabImgs(f):[]).map(x=>`<img src="${blobUrl(x)}" alt="">`),...b.imgs.map((x,k)=>`<span class="th"><img src="${blobUrl(x)}" alt=""><button data-bir="${i}|${k}" aria-label="Bỏ ảnh">✕</button></span>`),...b.nf.map((x,k)=>`<span class="th"><img src="${URL.createObjectURL(x)}" alt=""><button data-bnr="${i}|${k}" aria-label="Bỏ ảnh">✕</button></span>`)].join('')}</div>
   <label class="btn g s" style="display:inline-flex;cursor:pointer">📷 Gắn ảnh<input type="file" data-bimg="${i}" accept="image/*" multiple hidden></label>
  </div>
  <div class="fbsec">Màu và cây vải</div>
  <div class="row" style="gap:8px;align-items:center"><span class="hint" style="margin:0">Đơn vị nhập</span><div class="seg" style="margin:0">${Object.entries(UNL).map(([k,l])=>`<button data-bu="${i}|${k}" class="${b.unit===k?'on':''}"${unitsOk(b).includes(k)?'':' disabled'}>${l}</button>`).join('')}</div></div>
  ${conv(b)?`<label class="f" for="bk-${i}">Quy đổi: 1 y = ? mét chính phẩm</label><input class="in" id="bk-${i}" data-bk="k" inputmode="decimal" value="${esc(b.k||defK())}" style="max-width:180px"><div class="hint" style="margin:4px 2px 0">Kho sẽ tính bằng <b>mét chính phẩm</b> = số yard × hệ số này.</div>`:''}
  <div class="hint" style="margin:6px 2px">Mỗi màu ghi số <b>${u}</b> của từng cây</div>
  ${b.cols.map((c,j)=>{const a=rlQ(c),q=r2(a.reduce((x,y)=>x+y,0));if(c.fold&&a.length)return `<div class="fcol rsum"><div><b>${esc(c.color||'(chưa ghi màu)')} · ${a.length} cây · ${qf(q)} ${u}</b><small>${a.map(qf).join(' · ')}</small></div><button class="btn g s" data-funfold="${i}|${j}">✎ Sửa</button></div>`;
  return `<div class="fcol">${a.length>=2?`<div class="rdone"><span>${esc(c.color||'Màu này')}: <b>${a.length} cây · ${qf(q)} ${u}</b></span><button class="btn s" data-ffold="${i}|${j}">✓ Xong màu này</button></div>`:''}<div class="row" style="gap:6px;flex-wrap:nowrap"><input class="in" data-fc="${i}|${j}" value="${esc(c.color)}" placeholder="Màu" style="flex:1;font-weight:700"><button class="ib sm" data-fcrm="${i}|${j}" aria-label="Bỏ màu">✕</button></div>
   <div class="hint" style="margin:6px 2px 4px">Số ${u} của từng cây (số ${b.unit==='yd'?'yard':b.unit==='kg'?'kg':'mét'} ghi trên tem cây vải):</div>
   <div class="rlw">${c.rl.map((v,k)=>`<input class="in rli" data-fr="${i}|${j}|${k}" inputmode="decimal" placeholder="Số ${u}" value="${esc(v)}">`).join('')}<button class="btn g s" data-frl="${i}|${j}">+ Cây</button></div>
   <div class="kpcach" style="margin-top:6px"><input class="in" inputmode="decimal" data-fp="${i}|${j}" placeholder="Nhiều cây: 45 48,5 hoặc 10x50"><button type="button" class="btn g s" data-kpcach aria-label="Sang cây tiếp theo">+ Cây</button><button type="button" class="btn g s" data-kpcach="x" aria-label="Nhân số cây">×</button></div>
   <div class="hint" data-fs="${i}|${j}" style="margin:4px 2px 0">${a.length?`<b>${a.length} cây</b> · tổng <b>${qf(q)} ${u}</b>`:''}</div></div>`}).join('')}
  <button class="btn g s" data-fcadd="${i}">+ Thêm màu</button>
  ${sugC.length?`<div class="sug">${sugC.map(c=>`<button class="chip" data-fcs="${i}|${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
  ${ret?`<div class="fbsec">Giá</div>
  <div class="fbg2"><div><label class="f" for="bp-${i}">Giá trả lại / ${USH[stU(b)]} (đ)</label><input class="in" id="bp-${i}" data-bk="price" inputmode="numeric" value="${esc(b.price)}" placeholder="VD: 65k"></div>
  <div><label class="f" for="bl-${i}">Lô (không bắt buộc)</label><input class="in" id="bl-${i}" data-bk="lot" value="${esc(b.lot)}" placeholder="VD: A12"></div></div>`:`<div class="fbsec">Giá và cước</div>
  <div class="seg" style="margin:0 0 6px"><button data-bcur="${i}|cny" class="${b.cur==='cny'?'on':''}">Giá theo tệ</button><button data-bcur="${i}|vnd" class="${b.cur!=='cny'?'on':''}">Giá tiền Việt</button></div>
  <div class="fbg2">${b.cur==='cny'?`<div><label class="f" for="by-${i}">Giá 1 ${u} (tệ)</label><input class="in" id="by-${i}" data-bk="cny" inputmode="decimal" value="${esc(b.cny)}" placeholder="VD: 12,5"></div>
  <div><label class="f" for="br-${i}">Tỷ giá (đ/tệ)</label><input class="in" id="br-${i}" data-bk="rate" inputmode="numeric" value="${esc(b.rate)}" placeholder="VD: 3.650"></div>`:`<div><label class="f" for="bp-${i}">Giá 1 ${u} (đ)</label><input class="in" id="bp-${i}" data-bk="price" inputmode="numeric" value="${esc(b.price)}" placeholder="VD: 45k"></div>`}</div>
  <label class="f">Cước: số kg × giá 1 kg</label>
  <div class="fbship"><input class="in" data-bk="kg" inputmode="decimal" value="${esc(b.kg)}" placeholder="Số kg" aria-label="Số kg"><span class="op">×</span><input class="in" data-bk="kgp" inputmode="numeric" value="${esc(b.kgp)}" placeholder="Giá 1 kg" aria-label="Giá 1 kg"><span class="op">=</span><input class="in" data-bk="ship" data-ship="${i}" inputmode="numeric" value="${esc(String(b.ship).trim()!==''?b.ship:(shipAuto(b)?shipAuto(b).toLocaleString('vi-VN'):''))}" placeholder="Cước đ" aria-label="Tiền cước"></div>
  <div class="fbg2">${f?'':`<div><label class="f" for="bs-${i}">Giá lẻ / ${USH[stU(b)]} (đ)</label><input class="in" id="bs-${i}" data-bk="sale" inputmode="numeric" value="${esc(b.sale)}" placeholder="VD: 65k"></div>`}
  <div><label class="f" for="bl-${i}">Lô (không bắt buộc)</label><input class="in" id="bl-${i}" data-bk="lot" value="${esc(b.lot)}" placeholder="VD: A12"></div></div>`}
  <div class="fbres" data-bsum="${i}"></div></div>`}).join('');
 NB.forEach((b,i)=>bSum(i));nPayUI();nTot();const ne=$('#nedit');ne.hidden=!editHere('in');ne.innerHTML=editHere('in')?`Đang sửa phiếu <b>${esc(EDITNO)}</b>. ${EDOLD?'Phiếu cũ giữ nguyên tới khi bấm lưu. Bỏ dở thì bấm Làm lại.':'Bấm lưu để tạo phiếu mới thay thế. Bỏ dở thì khôi phục phiếu cũ ở Phiếu › Đã hủy.'}${editNote(EDITT||'in')}`:'';nMissUI()}
/* các điểm còn thiếu của phiếu nhập, khách trả (CR-008) */
function nMiss(){const ret=NMODE==='ret',M=[],blks=NB.map((b,i)=>({b,i,c:bCalc(b)})).filter(x=>!blkEmpty(x.b));if(!blks.length)M.push({t:'Chưa có mẫu vải nào',s:'#bc-0'});
 for(const {b,i,c} of blks){const n=b.code.trim()?'Mã '+b.code.trim():'Mẫu vải '+(i+1);if(!b.code.trim())M.push({t:n+': chưa có mã',s:'#bc-'+i});if(F[b.fab]?.off&&!ret)M.push({t:n+' đã dừng kinh doanh: mở lại hoặc đổi mã khác',s:`[data-bno="${i}"]`});else if(b.fab&&!b.ok&&!ret)M.push({t:n+' đã có: chọn Nhập thêm vào mã này, hoặc đổi mã khác',s:`[data-bok="${i}"]`});
  if(!c.n)M.push({t:`${n}: chưa ghi số ${USH[b.unit]||'m'} từng cây`,s:`[data-fr="${i}|0|0"]`,f:`[data-b="${i}"]`});
  if(b.cols.filter(x=>rlQ(x).length).length>1)b.cols.forEach((x,j)=>{if(rlQ(x).length&&!x.color.trim())M.push({t:n+': có màu chưa ghi tên',s:`[data-fc="${i}|${j}"]`,f:`[data-b="${i}"]`})});
  if(!ret&&b.cur==='cny'){if(!(dec(b.cny)>0))M.push({t:n+': chưa có giá (tệ)',s:'#by-'+i});if(!(mon(b.rate)>0))M.push({t:n+': chưa có tỷ giá (đ/tệ)',s:'#br-'+i})}
  else if(!(mon(b.price)>0))M.push({t:n+(ret?': chưa có giá trả lại':': chưa có giá'),s:'#bp-'+i});
  if(!ret&&dec(b.kg)>0&&!c.ship)M.push({t:n+': có số kg cước, chưa có giá 1 kg',s:`[data-b="${i}"] [data-bk="kgp"]`})}
 if(!NP)M.push({t:ret?'Chưa chọn khách trả hàng':'Chưa chọn nhà cung cấp',s:'#npart'});
 const sh=nShipT();if(sh>0&&!NP&&!NSHIP)M.push({t:`Cước ${money(sh)}: chưa chọn đơn vị vận chuyển`,s:'#nship'});return M}
function nMissUI(){const box=$('#nmiss');if(!box)return;const L=NCHK?nMiss():[];if(!L.length)NCHK=false;missDraw(box,L,$('#v-nhap'));return L}
$('#v-nhap').addEventListener('input',()=>{if(NCHK)nMissUI()});$('#v-nhap').addEventListener('change',()=>{if(NCHK)nMissUI()});
function bSum(i){const el=$(`#nblocks [data-bsum="${i}"]`);if(!el)return;const b=NB[i],c=bCalc(b),u=USH[b.unit]||'m',su=USH[stU(b)]||'m';
 const qL=conv(b)?'Mét chính phẩm':'Tổng số '+(su==='kg'?'kg':su==='y'?'yard':'mét');
 el.innerHTML=NMODE==='ret'?`<div><span>Số cây</span><b>${c.n}</b></div><div><span>${qL}</span><b>${qf(c.Q)} ${su}</b></div><div class="hl" style="grid-column:1/-1"><span>Tiền trả lại</span><b>${money(c.tot)}</b></div>`
 :`<div><span>${qL} · ${c.n} cây</span><b>${qf(c.Q)} ${su}</b></div><div><span>Tiền vải</span><b>${money(c.vnd)}</b>${b.cur==='cny'?`<b class="cyv">${cnyF(c.cy)}</b>`:''}</div><div><span>Tổng tiền${c.ship?' (có cước)':''}</span><b>${money(c.tot)}</b>${b.cur==='cny'&&c.rt>0?`<b class="cyv">${cnyF(c.cyT)}</b>${c.ship?'<small class="cyn">cước đổi theo tỷ giá</small>':''}`:''}</div><div class="hl"><span>Giá 1 ${su} vải</span><b>${c.Q?money(c.ppu):'—'}</b></div>`;
 b.cols.forEach((col,j)=>{const h=$(`#nblocks [data-fs="${i}|${j}"]`);if(!h)return;const a=rlQ(col);h.innerHTML=a.length?`<b>${a.length} cây</b> · tổng <b>${qf(a.reduce((x,y)=>x+y,0))} ${u}</b>`:''})}
function nTot(){let n=0,amt=0,cyA=0,nc=0,nb=0;const q={};for(const b of NB){const c=bCalc(b);n+=c.n;amt+=c.amt;if(NMODE!=='ret'&&!blkEmpty(b)){nb++;if(b.cur==='cny'&&c.rt>0){nc++;cyA+=c.cyT}}const u=USH[stU(b)]||'m';q[u]=(q[u]||0)+c.Q}
 nOwe(amt);
 $('#ntot').innerHTML=`<span>Tổng số cây</span><b>${n}</b><span>Tổng số lượng</span><b>${Object.entries(q).filter(([,v])=>v>0).map(([u,v])=>qf(v)+' '+u).join(' · ')||0}</b><span>Thành tiền</span><b>${money(amt)}</b>${nc?`<span>${nc===nb?'Thành tiền theo tệ':'Phần giá tệ'}</span><b>${cnyF(cyA)}</b>`:''}`}
/* tiền cước trả riêng cho đơn vị vận chuyển; 0 khi không có cước hoặc cước gộp vào NCC vải */
const nShipX=()=>NMODE!=='ret'&&NSHIP&&NSHIP!==NP&&PA[NSHIP]?nShipT():0;
const nShipT=()=>NMODE==='ret'?0:NB.reduce((a,b)=>a+bCalc(b).ship,0);
function nShipUI(){const w=$('#nshipw'),sel=$('#nship');if(!w||!sel)return;const sh=nShipT();w.hidden=!sh;if(NSHIP&&(!PA[NSHIP]||NSHIP===NP))NSHIP='';if(!sh)return;
 $('#nshipl').innerHTML=`Cước vận chuyển <b>${money(sh)}</b> ghi nợ cho`;
 const by=k=>Object.entries(PA).filter(([id,p])=>p.kind===k&&id!==NP).sort((a,b)=>(k==='service'?((a[1].role==='ship'?0:1)-(b[1].role==='ship'?0:1)):0)||String(a[1].name).localeCompare(String(b[1].name),'vi'));
 const S=by('service'),U=by('supplier'),key=NP+'|'+S.map(x=>x[0]).join()+'|'+U.map(x=>x[0]).join();
 if(sel.dataset.k!==key){sel.dataset.k=key;sel.innerHTML=`<option value="">Nhà cung cấp vải (gộp vào nợ NCC)</option>${S.length?`<optgroup label="Đơn vị vận chuyển">${S.map(([id,p])=>`<option value="${esc(id)}">${esc(p.name)}</option>`).join('')}</optgroup>`:''}${U.length?`<optgroup label="Nhà cung cấp khác">${U.map(([id,p])=>`<option value="${esc(id)}">${esc(p.name)}</option>`).join('')}</optgroup>`:''}`}
 sel.value=NSHIP}
function nBuy(){return NB.filter(b=>!blkEmpty(b)).map(b=>{const c=bCalc(b);return{cur:b.cur,rate:b.cur==='cny'?mon(b.rate):0,vnd:c.vnd}})}
function nOwe(total){nShipUI();const ret=NMODE==='ret',el=$('#nowe');if(!el)return;if(total==null)total=NB.reduce((a,b)=>a+bCalc(b).amt,0);
 const sx=nShipX();nsPayUI(sx);$('#npayl').textContent=ret?'Hoàn tiền cho khách ngay (để trống nếu trừ vào công nợ)':sx?'Trả bên bán vải'+(NP?' · '+pName(NP):'')+' (để trống là chưa trả)':'Đã trả ngay (mặc định chưa thanh toán)';
 if(!NP){el.innerHTML=ret?'Chọn khách trả hàng.':'Chọn nhà cung cấp để ghi nợ hoặc ghi số tiền đã trả.';return}
 const old=balance(NP),pay=mon(NPAY),own=total-sx;
 let cy='';if(!ret&&isCny(PA[NP])){const r=pRate(NP),c0=cnyBal(NP),mc=mvCny({type:'in',buy:nBuy(),total,shipTo:NSHIP,ship:sx},r),pc=own>0?pay*mc/own:0;cy=`<br>Theo tệ: nợ cũ <b>${cnyF(c0)}</b> + phiếu này <b>${cnyF(mc-pc)}</b> → <b>${cnyF(c0+mc-pc)}</b>`}
 el.innerHTML=ret?`Khách đang nợ <b>${money(old)}</b> → sau phiếu <b>${money(old-total+pay)}</b>`:`Nợ cũ <b>${money(old)}</b> + phiếu này <b>${money(own-pay)}</b> → tổng nợ NCC <b>${money(old+own-pay)}</b>${cy}`}
function nsPayUI(sx){$('#nspayw').hidden=!sx;if(!sx)return;const old=balance(NSHIP),v=mon(NSPAY);$('#nspayl').textContent='Trả bên vận chuyển · '+pName(NSHIP)+' (để trống là chưa trả)';if($('#nspay').value!==NSPAY)$('#nspay').value=NSPAY;$$('#nsmeth button').forEach(x=>x.classList.toggle('on',x.dataset.m===NSMETH));
 $('#nsowe').innerHTML=v>sx?`<b class="pos">Nhiều hơn tiền cước ${money(v-sx)}</b>`:`Nợ cũ <b>${money(old)}</b> + cước phiếu này <b>${money(sx-v)}</b> → tổng nợ <b>${money(old+sx-v)}</b>`}
function nPayUI(){const ret=NMODE==='ret';
 $('#npay0').textContent=ret?'Không hoàn':'Chưa trả';$('#npayf').textContent=ret?'Hoàn đủ':'Trả đủ';$('#ndatel').textContent=ret?'Ngày trả':'Ngày nhập';
 $('#npay').value=NPAY;$('#npay').disabled=!NP&&!ret;$$('#nmeth button').forEach(x=>x.classList.toggle('on',x.dataset.m===NMETH));
 if(!NDATE)NDATE=ymd();$('#ndate').value=NDATE;$('#nnote').value=NNOTE}
$('#npay').oninput=e=>{NPAY=e.target.value;nOwe()};
$('#npay0').onclick=()=>{NPAY='';$('#npay').value='';nOwe()};
$('#nship').onchange=e=>{NSHIP=e.target.value;nOwe()};
$('#nshipn').onclick=()=>partnerForm('service',null,id=>{NSHIP=id;renderNhap()},'ship');
$('#npayf').onclick=()=>{if(!NP&&NMODE!=='ret')return toast('Chọn nhà cung cấp trước');const t=NB.reduce((a,b)=>a+bCalc(b).amt,0)-nShipX();NPAY=t.toLocaleString('vi-VN');$('#npay').value=NPAY;nOwe()};
$('#nmeth').onclick=e=>{const b=e.target.closest('[data-m]');if(b){NMETH=b.dataset.m;$$('#nmeth button').forEach(x=>x.classList.toggle('on',x===b))}};
$('#nspay').oninput=e=>{NSPAY=e.target.value;nOwe()};$('#nspay0').onclick=()=>{NSPAY='';nOwe()};$('#nspayf').onclick=()=>{NSPAY=nShipX().toLocaleString('vi-VN');nOwe()};
$('#nsmeth').onclick=e=>{const b=e.target.closest('[data-m]');if(b){NSMETH=b.dataset.m;nOwe()}};
$('#ndate').onchange=e=>NDATE=e.target.value;$('#nnote').oninput=e=>NNOTE=e.target.value;
function setCode(i,v){const b=NB[i];b.code=v;const id=fabByCode(v);if(id){const f=F[id];if(b.fab!==id)b.ok=false;if(NB.some((x,k)=>k!==i&&x.fab===id)){toast('Mã '+f.code+' đã có ở trên, nhập thêm màu vào đó');}b.fab=id;b.code=f.code;b.name=f.name||'';if(!unitsOk(b).includes(b.unit))b.unit=f.unit||'m';if(NMODE==='ret')retFill(b)}else if(b.fab){b.fab='';b.name='';b.ok=false}}
$('#npart').onchange=e=>{NP=e.target.value;poBtn();if(NMODE==='ret')renderNhap();nPayUI();nOwe()};
$('#npartn').onclick=()=>partnerForm(NMODE==='ret'?'customer':'supplier',null,id=>{NP=id;renderNhap()});
$('#nadd').onclick=()=>{NB.push(newNB());renderNhap();$(`#bc-${NB.length-1}`)?.focus()};
$('#nclear').onclick=async()=>{if(NB.some(b=>!blkEmpty(b))&&!await ask('Xóa hết các mẫu vải đang nhập?','Làm lại'))return;editEnd('in');NB=[newNB()];NP='';NPAY='';NSHIP='';NSPAY='';NNOTE='';NDATE='';NPO='';NAT=[];NCHK=false;natDraw();renderNhap()};
$('#nblocks').addEventListener('input',e=>{const t=e.target,d=t.dataset,bl=t.closest('[data-b]');if(!bl)return;const i=+bl.dataset.b,b=NB[i];
 if(d.bk&&d.bk!=='code'){b[d.bk]=t.value;if(d.bk==='price')b.pa='';
  if(d.bk==='kg'||d.bk==='kgp'){b.ship='';const sh=$(`#nblocks [data-ship="${i}"]`);if(sh){const v=shipAuto(b);sh.value=v?v.toLocaleString('vi-VN'):''}}
  if(d.bk==='rate'&&t.value.trim())LSS('rate',t.value.trim());if(d.bk==='kgp'&&t.value.trim())LSS('kgp',t.value.trim());if(d.bk==='k'&&t.value.trim())LSS('k_yd',t.value.trim());
  if(d.bk==='k'||d.bk==='rate'||d.bk==='cny'){for(const x of NB){if(x!==b&&d.bk!=='cny'&&!String(x[d.bk]).trim())x[d.bk]=t.value}}
  bSum(i);nTot();return}
 if(d.fc){const [,j]=d.fc.split('|');b.cols[+j].color=t.value;return}
 if(d.fr){const [,j,k]=d.fr.split('|');b.cols[+j].rl[+k]=t.value;bSum(i);nTot()}});
$('#nblocks').addEventListener('change',e=>{const t=e.target,d=t.dataset,bl=t.closest('[data-b]');if(!bl)return;const i=+bl.dataset.b,b=NB[i];
 if(d.bk==='code'){setCode(i,t.value.trim().toUpperCase());later(renderNhap);return}
 if(d.fp){const [,j]=d.fp.split('|');const a=lens(t.value);if(!a.length)return;const c=b.cols[+j];c.rl=[...c.rl.filter(x=>String(x).trim()!==''),...a.map(x=>String(x).replace('.',','))];renderNhap();return}
 if(d.bimg!=null){b.nf.push(...t.files);t.value='';renderNhap()}});
$('#nblocks').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset,bl=t.closest('[data-b]');if(!bl)return;const i=+bl.dataset.b,b=NB[i];
 if(d.ffold||d.funfold){const j=+(d.ffold||d.funfold).split('|')[1];b.cols[j].fold=!!d.ffold;renderNhap();if(d.ffold)setTimeout(()=>{const x=$(`#nblocks [data-b="${i}"] .fcol:nth-of-type(${j+1})`)||$(`#nblocks [data-b="${i}"]`);x?.scrollIntoView({block:'center',behavior:'smooth'})},30);return}
 if(d.fcadd!=null){for(const c of b.cols)if(rlQ(c).length&&c.color.trim())c.fold=true}
 if(d.bop!=null){const id=NB[i].fab;return fabOpen(id).then(ok=>ok&&renderNhap())}
 if(d.bok!=null){b.ok=true;return renderNhap()}
 if(d.bno!=null){setCode(i,'');renderNhap();$('#bc-'+i)?.focus();return}
 if(d.brm!=null){NB.splice(i,1);if(!NB.length)NB=[newNB()];return renderNhap()}
 if(d.bu){const [,u]=d.bu.split('|');b.unit=u;LSS('unit',u);return renderNhap()}
 if(d.bcur){const [,c]=d.bcur.split('|');b.cur=c;LSS('cur',c);return renderNhap()}
 if(d.frl){const [,j]=d.frl.split('|');b.cols[+j].rl.push('');renderNhap();const el=$(`#nblocks [data-fr="${i}|${j}|${b.cols[+j].rl.length-1}"]`);if(el)el.focus();return}
 if(d.fcadd!=null){b.cols.push({color:'',rl:['']});renderNhap();$(`#nblocks [data-fc="${i}|${b.cols.length-1}"]`)?.focus();return}
 if(d.fcrm){const [,j]=d.fcrm.split('|');b.cols.splice(+j,1);if(!b.cols.length)b.cols.push({color:'',rl:['']});return renderNhap()}
 if(d.fcs){const c=d.fcs.slice(d.fcs.indexOf('|')+1);let r=b.cols.find(x=>!x.color.trim());if(!r){r={color:'',rl:['']};b.cols.push(r)}r.color=c;return renderNhap()}
 if(d.bir){const [,k]=d.bir.split('|');b.imgs.splice(+k,1);return renderNhap()}
 if(d.bnr){const [,k]=d.bnr.split('|');b.nf.splice(+k,1);return renderNhap()}});
async function upImgs(files){if(!assets)return[];const r=await Promise.all(files.map(async f=>{try{const up=await assets.upload(await shrink(f));return up?.id||null}catch{return null}}));return r.filter(Boolean)}
async function shrink(f){try{const b=await createImageBitmap(f);const s=Math.min(1,1600/Math.max(b.width,b.height));const c=document.createElement('canvas');c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(x=>r(x||f),'image/jpeg',.85))}catch{return f}}
/* CR-030: mẫu trong phiếu đang điền vừa bị xóa: bỏ gắn, coi như mã mới, để người nhập xem lại */
function nGone(){const L=NB.filter(b=>b.fab&&!F[b.fab]);if(!L.length)return false;L.forEach(b=>{b.fab='';b.ok=false});close();renderNhap();toast('Mẫu '+L.map(b=>b.code).join(', ')+' vừa bị xóa. Lưu tiếp thì app tạo lại mẫu mới, xem lại rồi bấm Lưu.',7000);return true}
$('#nsave').onclick=async()=>{if(!need())return;if(nGone())return;const ret=NMODE==='ret';/* mã vừa được máy khác tạo trong lúc đang điền */let dup=false;NB.forEach((b,i)=>{if(!b.fab&&b.code.trim()&&fabByCode(b.code)){setCode(i,b.code);dup=true}});if(dup)renderNhap();NCHK=true;if(nMissUI().length){$('#nmiss').scrollIntoView({block:'center'});return}
 const blks=NB.map((b,i)=>({b,i,c:bCalc(b)})).filter(x=>!blkEmpty(x.b));
 const seen=new Set();
 for(const {b,c} of blks){if(!b.fab&&ret)return toast('Mã '+b.code+' chưa có trong kho, khách trả phải là mã có sẵn');
  const k=codeKey(b.code);if(seen.has(k))return toast('Mã '+b.code+' bị lặp, gộp các màu vào một khối');seen.add(k);
  {const cs=(b.cols||[]).filter(x=>(x.rl||[]).some(v=>String(v||'').trim())).map(x=>norm(x.color||''));const d=cs.find((x,j)=>cs.indexOf(x)!==j);if(d!=null)return toast('Mã '+b.code+' có màu "'+((b.cols||[]).find(x=>norm(x.color||'')===d)?.color||'không màu')+'" ghi 2 lần, gộp số cây vào một dòng',4500)}}
 for(const {b,c} of blks){if(conv(b)&&!(KFAC(b)>0))return toast('Mã '+b.code+': hệ số quy đổi chưa đúng')}
 const total=blks.reduce((a,x)=>a+x.c.amt,0),newF=blks.filter(x=>!x.b.fab).length,shipT=ret?0:blks.reduce((a,x)=>a+x.c.ship,0),shipTo=nShipX()?NSHIP:'',spay=shipTo?mon(NSPAY):0,pay=mon(NPAY);
 const offs=offOf(blks.map(x=>x.b.fab)); /* khách trả: hàng về thì server tự mở mã */
 if(pay<0||spay<0)return toast('Số tiền không hợp lệ');
 if(spay>shipT)return toast('Trả bên vận chuyển '+money(spay)+' nhiều hơn tiền cước '+money(shipT)+'. Sửa lại số tiền trả.',5000);
 const at0=editAt(ret?'ret':'in'),at=at0&&(NDATE||ymd())===ymd(at0)?at0:NDATE&&NDATE!==ymd()?new Date(NDATE+'T12:00:00').getTime():Date.now();if(!(at>0))return toast('Ngày không hợp lệ');
 const own=total-(shipTo?shipT:0),old=balance(NP);
 if(!ret&&pay>own){const con=old-(pay-own);if(!await ask(`Trả <b>${esc(pName(NP))}</b> <b>${money(pay)}</b>, nhiều hơn tiền phiếu này <b>${money(pay-own)}</b>. Phần dư trừ vào nợ cũ: nợ cũ ${money(old)}, ${con>=0?'còn '+money(con):'thành bên bán vải giữ dư '+money(-con)}.`,'Vẫn tiếp tục',false))return}
 const payL=(ten,phai,tra,mt)=>`<div class="sum"><span>Trả ${esc(ten)}</span><b>${money(tra)}${tra?' · '+(mt==='cash'?'tiền mặt':'chuyển khoản'):''}</b><span>Còn nợ phiếu này</span><b class="${phai>tra?'pos':''}">${money(Math.max(0,phai-tra))}</b></div>`;
 sheet(`<h2>${ret?'Kiểm tra phiếu khách trả':'Kiểm tra phiếu nhập'}</h2><p>${ret?'Khách':'Nhà cung cấp'}: <b>${esc(pName(NP))}</b> · ${ret?'Ngày trả':'Ngày nhập'} <b>${day(at)}/${new Date(at).getFullYear()}</b>${newF?`<br><span class="hint">Sẽ tạo ${newF} mẫu vải mới.</span>`:''}</p>
 <table class="it"><thead><tr><th>Vải, màu</th><th class="r">Số cây</th><th class="r">Số lượng</th><th class="r">Tiền</th></tr></thead><tbody>${blks.flatMap(({b,c})=>b.cols.filter(col=>rlQ(col).length).map(col=>{const a=rlQ(col),q=r2(a.reduce((x,y)=>x+y,0)),Q=Math.round(q*c.K*100)/100;return `<tr><td><b>${esc(b.code)}</b> ${esc(col.color||'')}${b.fab?'':' <span class="badge">mới</span>'}<small>${esc(a.map(qf).join(' · '))} ${USH[b.unit]}${b.lot?' · lô '+esc(b.lot):''}</small></td><td class="r">${a.length}</td><td class="r">${qf(Q)} ${USH[stU(b)]}${conv(b)?`<small>${qf(q)} y</small>`:''}</td><td class="r">${money(c.q?Math.round(c.tot*q/c.q):0)}${b.cur==='cny'&&c.rt>0&&c.q?`<small>${cnyF(c.cyT*q/c.q)}</small>`:''}</td></tr>`})).join('')}</tbody></table>
 ${blks.some(x=>x.c.ship)?`<div class="sum"><span>Trong đó cước</span><b>${money(blks.reduce((a,x)=>a+x.c.ship,0))}${shipTo?' · của '+esc(pName(shipTo)):''}</b></div>`:''}
 <div class="sum"><span>Tổng tiền</span><b class="big">${money(total)}</b>${blks.some(x=>x.b.cur==='cny'&&x.c.rt>0)?`<span>${blks.every(x=>x.b.cur==='cny'&&x.c.rt>0)?'Theo tệ':'Phần giá tệ'}</span><b>${cnyF(blks.reduce((a,x)=>a+(x.b.cur==='cny'?x.c.cyT:0),0))}</b>`:''}</div>
 ${shipTo?payL(pName(NP),own,pay,NMETH)+payL(pName(shipTo),shipT,spay,NSMETH):`<div class="sum"><span>${ret?'Hoàn tiền ngay':'Đã trả ngay'}</span><b>${money(pay)}${pay?' · '+(NMETH==='cash'?'tiền mặt':'chuyển khoản'):''}</b></div>`}
 ${offs.length?`<div class="note">${esc(offSoon(offs))}</div>`:''}${NNOTE.trim()?`<p>Ghi chú: ${esc(NNOTE.trim())}</p>`:''}
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu phiếu</button><button class="btn back" data-x>Quay lại sửa</button></div>`);
 const meth=NMETH,smeth=NSMETH;
 $('#sh').onclick=async e=>{const bt=e.target.closest('button');if(!bt)return;
  if('x' in bt.dataset)return close();if(!('sv' in bt.dataset))return;if(editStop(ret?'ret':'in'))return;if(nGone())return;if(!(at0&&ymd(at0)===ymd(at))&&!await clGate(at,'phiếu'))return;
  if(editOn(ret?'ret':'in')&&!await edAsk({lines:blks.flatMap(({b,c})=>b.cols.filter(x=>rlQ(x).length).map(x=>({fab:b.fab,code:b.code,color:x.color.trim(),qty:r2(rlQ(x).reduce((a,y)=>a+Math.round(y*c.K*100)/100,0)),price:ret?mon(b.price):c.ppu}))),total:own,paid:pay,partner:NP}))return;if(editStop(ret?'ret':'in'))return;
  busy(bt,true);$$('#sh [data-x]').forEach(x=>x.disabled=true);
  try{const mref=db.collection('moves').doc();const lines=[],W=[];
   await Promise.all(blks.filter(x=>x.b.nf.length).map(async({b})=>{b.imgs.push(...await upImgs(b.nf));b.nf=[]}));
   /* ảnh tải lên lâu: máy khác có thể vừa khôi phục phiếu cũ */
   if(editLost(ret?'ret':'in')){busy(bt,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);return editStop(ret?'ret':'in')}
   if(nGone())return;
   if(editOn(ret?'ret':'in')&&!await edSwap()){busy(bt,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);return}
   for(const {b,c} of blks){const pr=c.ppu;let fab=b.fab;
    const colsNow=b.cols.filter(x=>rlQ(x).length).map(x=>x.color.trim()).filter(Boolean);
    if(!fab){const ref=db.collection('fabrics').doc();const d={code:b.code.trim().toUpperCase(),name:b.name.trim(),comp:'',width:'',unit:stU(b),cost:pr,price:mon(b.sale),colors:[...new Set(colsNow)],min:0,note:'',imgs:b.imgs,at};W.push(ref.set(d));F[ref.id]=d;fab=ref.id}
    else{const f=F[fab];const addC=colsNow.filter(x=>!(f.colors||[]).some(y=>norm(y)===norm(x)));if(addC.length||b.imgs.length||(!ret&&pr>0&&pr!==+f.cost)){const nf={...f,colors:[...(f.colors||[]),...new Set(addC)],imgs:[...fabImgs(f),...b.imgs],...(!ret&&pr>0?{cost:pr}:{})};W.push(db.doc('fabrics/'+fab).set(nf));F[fab]=nf}}
    const f=F[fab],lot=b.lot.trim()||day(at),K=c.K,ucost=ret?(+f.cost||0):pr;
    for(const col of b.cols){const L0=rlQ(col);if(!L0.length)continue;const L=L0.map(x=>Math.round(x*K*100)/100);const ids=[];let k=0;
     for(const len of L){const raw=L0[k];k++;const rr=db.collection('rolls').doc();const rd={fab,color:col.color.trim(),lot,n:k,len,left:len,cost:ucost,unit:f.unit||'m',src:mref.id,at,...(conv(b)?{yd:raw}:{}),...(ret?{ret:1}:{})};W.push(rr.set(rd));RL[rr.id]=rd;ids.push(rr.id)}
     const q=r2(L.reduce((x,y)=>x+y,0));lines.push({fab,color:col.color.trim(),lot,lens:L,qty:q,price:ret?mon(b.price):pr,cost:ucost,rolls:ids,...(conv(b)?{yd:L0,k:K}:{})})}}
   const buy=ret?null:blks.map(({b,c})=>({code:b.code,cur:b.cur,cny:b.cur==='cny'?dec(b.cny):0,rate:b.cur==='cny'?mon(b.rate):0,vnd:c.vnd,kg:dec(b.kg),kgp:mon(b.kgp),ship:c.ship,k:c.K}));
   const mv={type:ret?'ret':'in',no:slipNo(ret?'T':'N',at),partner:NP||'',lines,total,...(buy?{buy}:{}),...poFor(),...(shipTo?{shipTo,ship:shipT}:{}),note:NNOTE.trim(),at,by:myName,...(editOn(ret?'ret':'in')?{edited:EDITNO,edAt:Date.now(),...(EDITIMG.length?{imgs:EDITIMG}:{})}:{})};W.push(mref.set(mv));editDone(W,mv.no,mref.id,mv.type);
   let y=null;if(pay>0&&NP){const pr=db.collection('payments').doc();y={partner:NP,dir:'out',amount:pay,method:meth,move:mref.id,note:(ret?'Hoàn tiền phiếu ':'Trả tiền phiếu ')+mv.no,at,by:myName,id:pr.id};W.push(pr.set(stripId(y)))}
   let ys=null;if(spay>0){const pr=db.collection('payments').doc();ys={partner:shipTo,dir:'out',amount:spay,method:smeth,move:mref.id,ship:1,note:'Trả cước phiếu '+mv.no,at,by:myName,id:pr.id};W.push(pr.set(stripId(ys)))}
   await Promise.all(W);upd1(MV,{...mv,id:mref.id},1);if(y)upd1(PY,y);if(ys)upd1(PY,ys);
   const nR=lines.reduce((a,l)=>a+l.lens.length,0),okMsg=ret?'Đã lưu phiếu khách trả, vải đã cộng lại vào kho'+offBack(offs):'Đã nhập '+nR+' cây vải vào kho';
   /* phiếu nhập có tạo mã mới: hỏi có tạo mã tiếp không; giữ thông tin phiếu vừa lưu, chỉ bỏ mã vải và ảnh */
   const nBlk=ret?[]:blks.filter(x=>!x.b.fab).map(({b})=>({...JSON.parse(JSON.stringify({...b,nf:[]})),fab:'',code:'',imgs:[],nf:[]}));
   const keep={NP,NNOTE,NSHIP,NDATE,NPO};
   NB=[newNB()];NP='';NPAY='';NMETH=NSMETH='cash';/* phiếu sau luôn về tiền mặt, chưa trả (CR-022) */NNOTE='';NSHIP='';NSPAY='';NDATE='';NPO='';NAT=[];sheetDirty=false;editEnd('in');
   if(!nBlk.length){slipView(mref.id,mv,okMsg);later(()=>{natDraw();renderNhap();window.scrollTo(0,0)});return}
   const nc=blks.filter(x=>!x.b.fab).map(x=>x.b.code.trim().toUpperCase());
   sheet(`<div class="okb"><i>✓</i><span>${esc(okMsg)}</span></div><h2>Đã tạo mã ${nc.map(c=>'<b>'+esc(c)+'</b>').join(', ')}</h2><p>Bạn có muốn tạo mã mới tiếp không?</p><p class="hint">Chọn Có: giữ nguyên thông tin vừa nhập, chỉ để trống mã vải, ảnh và tiền trả.</p>
   <div class="row" style="margin-top:14px"><button class="btn" data-nyes>Có, tạo mã tiếp</button><button class="btn g" data-nno>Không, về trang chủ</button><button class="btn g" data-nview>Xem phiếu vừa lưu</button></div>`);
   $('#sh').onclick=e=>{const q=e.target.closest('button');if(!q)return;
    if('nview' in q.dataset){slipView(mref.id,mv,okMsg);later(()=>{natDraw();renderNhap()});return}
    if('nno' in q.dataset){close();natDraw();renderNhap();show('kho');render('kho');window.scrollTo(0,0);return}
    if('nyes' in q.dataset){NB=nBlk;({NP,NNOTE,NSHIP,NDATE,NPO}=keep);close();natDraw();show('nhap');renderNhap();window.scrollTo(0,0);setTimeout(()=>$('#bc-0')?.focus(),60)}}}
  catch(er){busy(bt,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);toast('Chưa lưu được: '+wErr(er),5000)}}};

/* ---------- AI điền nhanh: đính kèm ảnh, PDF, Excel ---------- */
const loadJs=src=>new Promise((ok,no)=>{const x=document.createElement('script');x.src=src;x.onload=ok;x.onerror=no;document.head.appendChild(x)});
let xlsLib=null;const xlsLoad=()=>xlsLib||(xlsLib=loadJs('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js').catch(e=>{xlsLib=null;throw e}));
let pdfjsP=null;const pdfLoad=()=>pdfjsP||(pdfjsP=(async()=>{const B='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';await loadJs(B+'pdf.min.js');const L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc=B+'pdf.worker.min.js';return L})().catch(e=>{pdfjsP=null;throw e}));
async function attPdf(f,nm){const L=await pdfLoad();const doc=await L.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;const N=Math.min(doc.numPages,20);let tx='';
 for(let i=1;i<=N;i++){const pg=await doc.getPage(i);const c=await pg.getTextContent();let ln='',y=null;for(const it of c.items){const yy=Math.round(it.transform[5]);if(y!=null&&Math.abs(yy-y)>3){tx+=ln.trim()+'\n';ln=''}y=yy;ln+=(it.str||'')+(it.hasEOL?'\n':' ')}tx+=ln.trim()+'\n'}
 tx=tx.replace(/\n{2,}/g,'\n').trim();
 if(tx.replace(/\s/g,'').length>=40)return[{kind:'text',name:nm,text:`[PDF ${doc.numPages} trang]\n`+tx.slice(0,60000),pdf:1}];
 const out=[];for(let i=1;i<=Math.min(doc.numPages,4);i++){const pg=await doc.getPage(i);const v0=pg.getViewport({scale:1});const sc=Math.min(2.5,1600/Math.max(v0.width,v0.height));const v=pg.getViewport({scale:sc});const cv=document.createElement('canvas');cv.width=Math.round(v.width);cv.height=Math.round(v.height);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);await pg.render({canvasContext:cx,viewport:v}).promise;
  const blob=await new Promise(r=>cv.toBlob(b=>r(b),'image/jpeg',.85));out.push({kind:'img',name:nm+(doc.numPages>1?' · trang '+i:''),blob,url:URL.createObjectURL(blob),pdf:1})}
 return out}
async function attRead(f){const nm=f.name||'file',ty=f.type||'',ext=(nm.split('.').pop()||'').toLowerCase();
 if(ty.startsWith('image/')||['heic','heif','jpg','jpeg','png','webp'].includes(ext)){const blob=await shrink(f);return[{kind:'img',name:nm,blob,file:f,url:URL.createObjectURL(blob)}]}
 if(['xlsx','xls','xlsm','ods'].includes(ext)||/spreadsheet|ms-excel/.test(ty)){await xlsLoad();const X=window.XLSX;const wb=X.read(new Uint8Array(await f.arrayBuffer()),{type:'array'});let out='';
  for(const n of wb.SheetNames){const sh=wb.Sheets[n];if(!sh)continue;const csv=X.utils.sheet_to_csv(sh,{blankrows:false}).split('\n').filter(l=>l.replace(/,/g,'').trim()).slice(0,800);if(!csv.length)continue;out+=`[Trang tính "${n}"]\n${csv.join('\n')}\n`}
  return[{kind:'text',name:nm,text:out.slice(0,60000)||'(file trống)',xl:1}]}
 if(ext==='pdf'||ty==='application/pdf')return attPdf(f,nm);
 if(['csv','txt','tsv'].includes(ext)||ty.startsWith('text/'))return[{kind:'text',name:nm,text:(await f.text()).slice(0,60000)}];
 throw new Error('loai')}
function natDraw(){const w=$('#nath');if(!w)return;w.innerHTML=NAT.map((a,i)=>`<div class="attc">${a.kind==='img'?`<img src="${a.url}" alt="">`:`<i class="ai"${a.pdf?' style="background:#c62828"':''}>${a.pdf?'PDF':a.xl?'XLS':'TXT'}</i>`}<span>${esc(a.name)}</span><button data-natx="${i}" aria-label="Bỏ file">✕</button></div>`).join('')}
$('#naif').onchange=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){try{NAT.push(...await attRead(f))}catch{toast('Không đọc được file '+(f.name||''))}}natDraw()};
const AT={b:[],k:[],m:[]};
function atDraw(k){const w=$('#'+k+'ath');if(!w)return;w.innerHTML=AT[k].map((a,i)=>`<div class="attc">${a.kind==='img'?`<img src="${a.url}" alt="">`:`<i class="ai"${a.pdf?' style="background:#c62828"':''}>${a.pdf?'PDF':a.xl?'XLS':'TXT'}</i>`}<span>${esc(a.name)}</span><button data-atx="${i}" aria-label="Bỏ file">✕</button></div>`).join('')}
['b','k'].forEach(k=>{$('#'+k+'aif').onchange=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){try{AT[k].push(...await attRead(f))}catch{toast('Không đọc được file '+(f.name||''))}}atDraw(k);if(AT[k].length&&!sample)toast('Máy này chưa dùng được AI để đọc ảnh, file')};
 $('#'+k+'ath').onclick=e=>{const b=e.target.closest('[data-atx]');if(b){AT[k].splice(+b.dataset.atx,1);atDraw(k)}}});
const atSplit=A=>({imgs:A.filter(a=>a.kind==='img'),txt:A.filter(a=>a.kind!=='img').map(a=>`[File ${a.name}]\n${a.text||''}`).join('\n').slice(0,50000)});
$('#nath').onclick=e=>{const b=e.target.closest('[data-natx]');if(b){NAT.splice(+b.dataset.natx,1);natDraw()}};
function applyIn(res,src){const msg=[],ret=NMODE==='ret';let added=0,rolls=0;const pk=ret?'customer':'supplier';
 if(res.partner&&ret&&isLe(res.partner)){NP='';msg.push('Khách lẻ trả hàng: phiếu trả phải có tên, hãy chọn hoặc thêm khách ở ô khách bên dưới.')}
 else if(res.partner){const pid=findPartner(res.partner,pk);if(pid){if(NP&&NP!==pid&&NB.some(b=>!blkEmpty(b)))msg.push(`Phiếu đang làm dở đã đổi từ <b>${esc(PA[NP]?.name||'')}</b> sang <b>${esc(PA[pid].name)}</b>, kiểm tra lại các mẫu vải có sẵn.`);NP=pid}else msg.push(`Chưa có ${ret?'khách':'nhà cung cấp'} "${esc(res.partner)}" trong danh sách. <button class="btn s mkp" data-mkp="${pk}" data-mkn="${esc(res.partner)}" data-mkt="n">＋ Tạo ${ret?'khách':'NCC'} “${esc(res.partner)}”</button>`)}
 NB=NB.filter(b=>!blkEmpty(b));
 const imgs=NAT.filter(a=>a.kind==='img');
 for(const fx of res.fabrics||[]){const code=String(fx.code||'').trim().toUpperCase();const fab=code?fabByCode(code):fx.name?findFab(fx.name):null;
  if(!fab&&ret){msg.push(`Không có mã vải <b>${esc(code||fx.name||'?')}</b> trong kho.`);continue}
  let b=NB.find(x=>(fab&&x.fab===fab)||(!fab&&code&&codeKey(x.code)===codeKey(code)));
  if(!b){b=newNB(fab);b.ok=false;if(!fab){b.code=code||autoCode();b.name=String(fx.name||'').trim();const u=String(fx.unit||'').toLowerCase();if(['yd','y','yard'].includes(u))b.unit='yd';else if(u==='kg')b.unit='kg';else if(u==='m')b.unit='m';msg.push(`<b>${esc(b.code)}</b> là mã mới, sẽ tạo mẫu vải khi lưu.`)}b.cols=[];NB.push(b);added++}
  if(+fx.cny>0){b.cur='cny';b.cny=String(+fx.cny).replace('.',',')}else if(+fx.price>0){if(!ret)b.cur='vnd';b.price=String(Math.round(+fx.price));b.pa=''}
  if(+fx.rate>0)b.rate=String(Math.round(+fx.rate));if(+fx.kg>0)b.kg=String(+fx.kg).replace('.',',');if(+fx.kgp>0)b.kgp=String(Math.round(+fx.kgp));if(+fx.ship>0)b.ship=String(Math.round(+fx.ship));if(+fx.sale>0&&!b.fab)b.sale=String(Math.round(+fx.sale));if(fx.lot)b.lot=String(fx.lot);
  for(const c of fx.colors||[]){const L=(c.rolls||[]).map(Number).filter(x=>x>0).map(x=>String(r2(x)).replace('.',','));if(!L.length)continue;rolls+=L.length;
   const nm=(b.fab&&findColor(b.fab,c.color||''))||String(c.color||'').trim();let col=b.cols.find(x=>norm(x.color)===norm(nm));if(!col){col={color:nm,rl:[]};b.cols.push(col)}col.rl=[...col.rl.filter(x=>String(x).trim()!==''),...L]}
  if(!b.cols.length)b.cols=[{color:'',rl:['']}];
  for(const k of fx.fabricPhotos||[]){const a=imgs[+k];if(a?.file&&!b.nf.includes(a.file))b.nf.push(a.file)}}
 if(!NB.length)NB=[newNB()];renderNhap();
 for(const u of res.unknown||[])if(u)msg.push('Chưa hiểu: '+esc(u));if(res.message)msg.push('<i>'+esc(res.message)+'</i>');
 const box=$('#nmsg');box.hidden=false;box.className='note'+(rolls?' ok':'');
 box.innerHTML=(rolls?`✓ ${src||'Đã'} điền <b>${rolls}</b> cây vải${added?' ('+added+' mẫu)':''}. Kiểm tra lại rồi mới bấm Tiếp tục.`:'Chưa đọc được cây vải nào.')+(msg.length?'<ul>'+msg.map(m=>'<li>'+m+'</li>').join('')+'</ul>':'');return rolls}
/* Lệnh "khách trả lại", "nhập" quyết định loại phiếu, gõ ở ô nào cũng vậy (CR-038). k: ô đang gõ (k Kho, b Bán, n Nhập). Trả về true khi màn Nhập đã đúng loại */
async function doiNhap(v,k){const box=$('#'+k+'msg'),bao=h=>{box.hidden=false;box.className='note';box.innerHTML=h;return false};
 if(v==='ncc'){if(!R('n_in'))return bao('Bạn chưa được cấp quyền nhập, trả hàng NCC.');rsForm();return bao('Trả vải cho nhà cung cấp thì chọn cây vải ở khung Trả vải lỗi.')}
 if(!R(v==='ret'?'n_ret':'n_in'))return bao('Bạn chưa được cấp quyền '+(v==='ret'?'nhận khách trả':'nhập vải')+'.');
 const doi=v!==NMODE,ten=m=>m==='ret'?'Khách trả lại':'Nhập từ NCC';
 if(editHere('in')&&(doi||k!=='n'))return bao('Màn Nhập vải đang sửa phiếu <b>'+esc(EDITNO)+'</b>. Lưu xong hoặc bấm Làm lại ở đó rồi gõ lại lệnh này.');
 const cho=k!=='n'&&(NAT.length||$('#nq').value.trim()),dang=NB.some(b=>!blkEmpty(b));
 if(cho&&!(doi&&dang)&&!await ask('Ô lệnh ở màn Nhập vải còn '+(NAT.length?NAT.length+' ảnh, file':'câu lệnh')+' chưa điền. Bỏ phần đó để làm lệnh này?','Bỏ, làm lệnh này'))return false;
 const bo=()=>{if(k!=='n'){NAT=[];natDraw()}};
 if(!doi){bo();return true}
 if(dang||mon(NPAY)||NNOTE.trim()){if(!await ask('Màn Nhập vải đang có phiếu <b>'+ten(NMODE)+'</b> làm dở. Bỏ phần đó để lập phiếu <b>'+ten(v)+'</b>?','Bỏ, lập phiếu mới'))return false;
  NB=[newNB()]}
 bo();NNOTE='';NDATE='';NPO='';NMETH=NSMETH='cash';setNMode(v);renderNhap();return true}
/* chuyển lệnh và ảnh, file từ ô Kho, Bán sang màn Nhập rồi điền */
async function sangNhap(v,k){const ta=$('#'+k+'q'),t=ta.value.trim();if(!await doiNhap(v,k))return;
 if(AT[k].length){NAT.push(...AT[k]);natDraw();AT[k]=[];atDraw(k)}
 ta.value='';fit(ta);$('#'+k+'msg').hidden=true;if(k==='k'){KCODES=null;renderKho()}else $('#bsug').innerHTML='';
 show('nhap');const q=$('#nq');q.value=t;fit(q);return runIn()}
async function runIn(){const ta=$('#nq'),text=ta.value.trim(),box=$('#nmsg');if(!text&&!NAT.length)return toast('Gõ, nói hoặc gắn ảnh, file lô vải trước');
 if(banONhap(text))return sangBan('n');
 const v=verbOf(text);if(v&&v!=='out'&&v!==NMODE&&!await doiNhap(v,'n'))return;
 if(!(R('n_in')||R('n_ret')))return;
 if(!NAT.length){const lp=localParse(text,'in'),th=lp?.lines.find(l=>l.thieu);if(th){const f=F[findFab(th.code)];box.hidden=false;box.className='note';box.innerHTML=`<b>${esc(f.code)}</b>: ${th.thieu} cây nhưng ${th.lens.length>th.thieu?'ghi '+th.lens.length+' số '+un(f)+', không khớp':th.lens.length?'mới ghi số '+un(f)+' của '+th.lens.length+' cây':'chưa có số '+un(f)}. Ghi đủ ${un(f)==='kg'?'số kg':un(f)==='yd'?'số yard':'số mét'} từng cây, ví dụ: <b>${esc(f.code)} đen 2 cây 45 48</b>.`;return}if(lp){const G={};for(const l of lp.lines){const k=norm(l.code);(G[k]=G[k]||{code:F[findFab(l.code)].code,colors:[],price:0}).colors.push({color:l.color,rolls:l.lens});if(l.price)G[k].price=l.price}
   if(applyIn({partner:lp.partner,fabrics:Object.values(G)},'Đã')){ta.value='';fit(ta);$('#nsug').innerHTML=''}return}}
 if(!sample){box.hidden=false;box.className='note';box.innerHTML='Chưa hiểu lệnh. Gõ theo mẫu: <b>K01 đen 50 48 52</b>. Máy này chưa dùng được AI để đọc câu tự do, ảnh hay file.';return}
 const go=$('#nago'),m0=NMODE,n0=NAT;go.disabled=true;go.textContent='AI đang đọc…';box.hidden=false;box.className='note';box.textContent='AI đang đọc'+(NAT.length?' '+NAT.length+' file':'')+'…';
 const ret=NMODE==='ret',imgs=NAT.filter(a=>a.kind==='img'),txt=NAT.filter(a=>a.kind!=='img').map(a=>`[File ${a.name}]\n${a.text||''}`).join('\n').slice(0,50000);
 const cat=Object.values(F).filter(f=>ret||!f.off).map(f=>({code:f.code,name:f.name||'',unit:un(f),colors:f.colors||[]})).slice(0,300);
 const pl=Object.values(PA).filter(p=>p.kind===(ret?'customer':'supplier')).map(p=>p.name).slice(0,300);
 const prompt=`Bạn đọc thông tin vải ${ret?'KHÁCH TRẢ LẠI':'NHẬP VỀ'} một cửa hàng bán vải (tiếng Việt hoặc tiếng Trung; từ ảnh tem cây vải, phiếu giao hàng, bảng kê, file Excel/PDF, hoặc lời gõ, lời nói). Trả về đúng JSON:
{"partner":"tên ${ret?'khách':'nhà cung cấp'} nếu có, hoặc rỗng","fabrics":[{"code":"mã vải (dùng đúng mã trong danh mục nếu là vải đã có; nếu vải mới thì lấy mã trên tem/phiếu, không có thì để rỗng)","name":"tên loại vải","unit":"yd hoặc m hoặc kg","price":giá nhập 1 đơn vị bằng đồng hoặc null,"cny":giá nhập 1 đơn vị bằng tệ (nhân dân tệ, ¥, 元) hoặc null,"rate":tỷ giá đồng/tệ nếu có hoặc null,"kg":tổng số kg hàng để tính cước hoặc null,"kgp":giá cước 1 kg bằng đồng hoặc null,"ship":tổng tiền cước bằng đồng hoặc null,"sale":giá bán 1 đơn vị bằng đồng hoặc null,"lot":"số lô nếu có","colors":[{"color":"tên màu tiếng Việt","rolls":[số yard/mét/kg của từng cây]}],"fabricPhotos":[số thứ tự ảnh (từ 0) là ảnh chụp mặt vải thật, không phải tem hay phiếu]}],"unknown":["chỗ không đọc được"],"message":"ghi chú ngắn bằng tiếng Việt về chỗ không chắc"}
Quy tắc: mỗi cây là 1 số trong rolls (tem ghi 45.5Y là 45.5). "3 cây 45 48 50" là [45,48,50]; "10x50" là mười số 50. Nếu chỉ biết tổng và số cây thì chia đều. Yard/码/Y là "yd"; mét/米/M là "m"; mặc định theo danh mục, vải mới thì "m". 85k = 85000; 1tr2 = 1200000. Dịch màu sang tiếng Việt (黑=Đen, 白=Trắng, 米白/米色=Kem, 卡其=Be, 灰=Xám, 藏青=Xanh than, 红=Đỏ, 蓝=Xanh dương, 咖啡=Nâu) và dùng đúng tên màu trong danh mục nếu khớp. Giá ghi ¥, 元, tệ là cny; giá ghi đ, k, vnđ là price. Cước, phí vận chuyển ghi vào kg, kgp hoặc ship của mẫu vải đầu tiên. Không bịa số: không thấy thì để null hoặc rỗng.
Danh mục vải đã có: ${JSON.stringify(cat)}
${ret?'Khách':'Nhà cung cấp'} đã có: ${JSON.stringify(pl)}
Số ảnh gắn kèm: ${imgs.length}.
Lời người dùng: ${text||'(không có, chỉ đọc file)'}${txt?'\n'+txt:''}`;
 let r=null;try{r=await aiJSON(prompt,imgs.length?{modelTier:'default',images:imgs.map(a=>a.blob)}:{modelTier:'default'},()=>{box.textContent='AI chưa phản hồi, đang thử lại…'})}catch(e){box.innerHTML=aiErr(e,'đọc được')+fbLink();FBC={kind:'in',prompt,cmd:text,imgs:imgs.length,files:NAT.length-imgs.length};if(aiBusy(e))aiFallback()}
 go.disabled=false;go.textContent='AI điền';if(!r||typeof r!=='object'||!Array.isArray(r.fabrics))return;
 if(NAT!==n0){box.textContent='Ảnh, file đã chuyển sang phiếu khác trong lúc AI đọc nên chưa điền gì.';return}
 if(NMODE!==m0){box.innerHTML='Loại phiếu đã đổi trong lúc AI đọc nên chưa điền gì. Bấm AI điền lại nếu vẫn cần.';return}
 if(applyIn(r,'AI đã')){ta.value='';fit(ta);NAT=[];natDraw();$('#nsug').innerHTML=''}}
$('#nago').onclick=()=>runIn();
