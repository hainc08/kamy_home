/* ================= KHO ================= */
let KF='',KCODES=null,KN=50,KNK='',KHIT=0;/* KN: số thẻ đang hiện (CR-040); KNK: bộ lọc của lần vẽ trước, đổi thì về 50 */
/* CR-028: cách xếp bảng kho, nhớ trên máy */
let KSORT=(()=>{try{return localStorage.getItem('kv_ksort')||'code'}catch{return 'code'}})();const setH=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h}};
$('#ksort').onchange=e=>{KSORT=e.target.value;try{localStorage.setItem('kv_ksort',KSORT)}catch{}renderKho()};
/* CR-031: vị trí để hàng của mẫu ở nơi đang xem */
const fabLoc=(f,br=BR)=>String(f?.locs?.[br||'']||'').trim();
/* CR-030: mẫu chưa từng dùng (fabUsed ở 51-…) thì xóa được */
$('#kf').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;KF=b.dataset.f;$$('#kf button').forEach(x=>x.classList.toggle('on',x===b));renderKho()};
$('#kq').addEventListener('input',()=>{KCODES=null;$('#kmsg').hidden=true;renderKho()});
$('#kkp').addEventListener('click',e=>{if(e.target.closest('[data-od]')){PK='customer';$$('#kkind button').forEach(x=>x.classList.toggle('on',x.dataset.k==='customer'));$('#pdebt').checked=true;show('khach')}if(e.target.closest('[data-hd]'))show('ban')});
function renderKho(){try{trBanners();dvHome()}catch(e){console.warn(e)}const HB=new Set(),AL=BRS.length?stockAll():null;for(const r of Object.values(RL))if(r.bulk)HB.add(r.fab);$('#fob').hidden=!(full||canFund()||canBulk());
 const byCode=(a,b)=>String(F[a].code).localeCompare(String(F[b].code),'vi',{numeric:true}),ids=fabLive().sort(byCode),RS=restock();
 {const n=Object.keys(RS).filter(id=>F[id]&&!F[id].off).length,b=$('#kf [data-f="re"]');if(b)b.textContent='Nên nhập'+(n?` (${n})`:'');if($('#ksort').value!==KSORT)$('#ksort').value=KSORT}
 let tn=0,tv=0,low=0,out=0;const tq={};
 const S={};let lsn=0;for(const id of ids){const s=S[id]=stockOf(id);tn+=s.n;tv+=s.v;lsn+=s.ln;tq[un(F[id])]=(tq[un(F[id])]||0)+s.q;if(s.q<=EPS)out++;else if(isLow(F[id],s))low++}
 setH($('#kkp'),`<div><b>${ids.length}</b><span>mẫu vải</span></div><div><b>${tn}</b><span>cây, cuộn đang còn</span></div><div><b>${Object.entries(tq).filter(([,q])=>q>EPS).map(([u,q])=>qf(q)+' '+u).join(' · ')||'0'}</b><span>tổng số đang tồn</span></div>${R('k_cost')?`<div><b>${money(tv)}</b><span>tiền vốn nằm trong kho</span></div>`:''}${lsn?`<div class="bad"><b>${lsn}</b><span>cây mất số mét, cần đo lại</span></div>`:''}${R('p_view')?(()=>{const n=Object.keys(PA).filter(id=>dueInfo(id)?.over).length;return n?`<div class="bad" data-od style="cursor:pointer"><b>${n}</b><span>khách nợ quá hạn, bấm để xem</span></div>`:''})():''}${(()=>{const n=holdsOpen().length;return n&&R('b_out')?`<div data-hd style="cursor:pointer"><b>${n}</b><span>đơn đang giữ hàng</span></div>`:''})()}${low?`<div class="bad"><b>${low}</b><span>mẫu sắp hết</span></div>`:''}${out?`<div class="bad"><b>${out}</b><span>mẫu đã hết</span></div>`:''}`);
 const q=KCODES?'':norm($('#kq').value);
 const list=ids.filter(id=>{const f=F[id],s=S[id];if(KCODES)return KCODES.has(norm(f.code));
  if(KF==='in'&&s.q<=EPS)return false;if(KF==='out'&&s.q>EPS)return false;if(KF==='low'&&!isLow(f,s))return false;if(KF==='re'&&!RS[id])return false;
  if(!q)return true;return norm([f.code,f.name,f.comp,f.width,(f.colors||[]).join(' '),f.note].join(' ')).includes(q)});
 if(!loaded&&db){setH($('#klist'),'<div class="empty">Đang tải dữ liệu…</div>');return}
 if(!ids.length){setH($('#klist'),`<div class="empty">Chưa có mẫu vải nào.<br>Bấm <b>+ Thêm mẫu vải</b> để tạo, rồi vào <b>Nhập vải</b> để nhập cây vải về kho.</div>`);return}
 if(KSORT!=='code'){const g=KSORT==='asc'?1:-1;list.sort((a,b)=>g*(S[a].q-S[b].q)||byCode(a,b))}
 {const k=[KF,q,KSORT,BR,KCODES?[...KCODES].join():''].join('|');if(k!==KNK){KNK=k;KN=50}}
 const PO=R('n_in')||R('b_out')||R('k_edit')?poMap():{};
 KHIT=list.length;setH($('#klist'),list.slice(0,KN).map(id=>{const f=F[id],s=S[id],u=un(f);const cs=Object.entries(s.by).sort((a,b)=>b[1].q-a[1].q);
  return `<div class="tag" data-fab="${esc(id)}"><div class="hd">${fabImgs(f).length?`<img class="sw" src="${blobUrl(fabImgs(f)[0])}" alt="" loading="lazy">`:`<div class="sw" style="--swc:${swc(f.code)}">${esc(String(f.code).slice(0,6))}</div>`}<div style="flex:1">
  <div class="cd">${esc(f.code)} <span style="font-weight:500">${esc(f.name||'')}</span></div>
  <div class="nm">${esc([f.comp,f.width?'khổ '+f.width:'',f.price?money(f.price)+'/'+u:'',f.priceSi?'sỉ '+money(f.priceSi)+'/'+u:''].filter(Boolean).join(' · '))}</div>${fabLoc(f)?`<div class="loc">📍 ${esc(fabLoc(f))}</div>`:''}${PO[id]?`<div class="poc">🚚 Đang về ${qf(PO[id].q)} ${u}${PO[id].eta?' · hẹn '+poD(PO[id].eta):''}</div>`:''}${RS[id]?`<div class="rst">🛒 Nên nhập: bán 30 ngày ${qf(RS[id].b30)} ${u} · còn đủ khoảng ${RS[id].days} ngày · gợi ý nhập thêm ${qf(RS[id].add)} ${u}</div>`:''}${s.ln?`<div class="lostt">⚠ ${s.ln} cây mất số (${qf(s.lq)} ${u} theo sổ), cần đo lại</div>`:''}${(()=>{const hq=heldQ(id);return hq?`<div class="lostt" style="color:#b45309">📌 Đang giữ cho khách ${qf(hq)} ${u}</div>`:''})()}${(()=>{const dq=dueQ(id);return dq?`<div class="lostt" style="color:#0f766e">🚚 Đang chờ giao ${qf(dq)} ${u}</div>`:''})()}
  <div class="tt"><b>${s.n}</b> cây · <b>${qf(r2(s.q-(s.bq||0)))}</b> ${u}${s.bq>EPS?`<span class="bkh">📦 Tồn kỳ trước <b>${qf(s.bq)}</b> ${u}</span><span class="tsum">Tổng còn <b>${qf(s.q)}</b> ${u}</span>`:''}</div>${s.q<=EPS?'<div class="lowt">Hết hàng</div>':isLow(f,s)?'<div class="lowt">Sắp hết</div>':''}</div>${R('k_cost')?(()=>{const ci=costInfo(id),a=ci.avg||+f.cost||0;return a?`<div class="vc"><span>giá vốn TB</span><b>${money(a)}</b><span>/${u}${ci.live.length>1?' · '+ci.live.length+' đợt nhập':''}</span></div>`:''})():''}</div>${allLocLine(AL?.[id],u)}
  ${cs.length?`<table class="mx"><thead><tr><th>Màu</th><th>Theo cây</th>${s.bq>EPS||!HB.has(id)?'<th class="bkth">📦 Tồn kỳ trước</th>':''}<th>Tổng còn (${u})</th></tr></thead><tbody>${cs.map(([c,x])=>`<tr><td>${esc(c)}</td><td class="rc${x.n?'':' z'}"><b>${x.n}</b> cây<small>${qf(r2(x.q-(x.bq||0)))} ${u}</small></td>${s.bq>EPS||!HB.has(id)?`<td class="bkc${x.bq>EPS?' on':''}"${canBulk()?` data-bkf="${esc(id)}" data-bkc="${esc(c==='—'?'':c)}" title="Bấm để nhập hoặc sửa tồn kỳ trước"`:''}>${x.bq>EPS?qf(x.bq)+' '+u+'<small>'+estR(x.bq,f)+'</small>':canBulk()?'＋':'·'}</td>`:''}<td class="${x.q>EPS?'':'z'}">${qf(x.q)}</td></tr>`).join('')}</tbody></table>`:''}</div>`}).join('')+(list.length>KN?`<button class="btn g kmore" data-kmore>Xem thêm ${Math.min(50,list.length-KN)} mẫu (còn ${list.length-KN})</button>`:'')||'<div class="empty">Không có mẫu nào khớp.</div>')}
$('#klist').onclick=e=>{if(e.target.closest('[data-kmore]')){KN+=50;return renderKho()}const k=e.target.closest('[data-bkf]');if(k){e.stopPropagation();return bulkForm(k.dataset.bkf,k.dataset.bkc,null)}const t=e.target.closest('[data-fab]');if(t)fabView(t.dataset.fab)};
$('#fnew').onclick=()=>fabForm();
$('#fkk').onclick=()=>fabCount();$('#fob').onclick=()=>obHub();
$('#kxp').onclick=()=>xpAsk('báo cáo tồn kho',khoSpec);

function fabView(id){const f=F[id];if(!f)return;if(f.off)return offView(id);const s=stockOf(id),u=un(f);
 const cs=Object.keys(s.by).sort((a,b)=>s.by[b].q-s.by[a].q);
 sheet(`<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(f.code)} ${esc(f.name||'')}</h2><div class="hint" style="margin:4px 0">${esc([f.comp,f.width?'khổ '+f.width:'','đơn vị: '+u].filter(Boolean).join(' · '))}</div></div><button class="btn back s" data-x>Đóng</button></div>
 ${fabImgs(f).length?`<div class="strip">${fabImgs(f).map(x=>`<img src="${blobUrl(x)}" alt="" loading="lazy">`).join('')}</div>`:''}
 <div class="kp"><div><b>${s.n}</b><span>cây đang còn</span></div><div><b>${qf(s.q)} ${u}</b><span>${BRS.length?'tồn ở '+esc(brName(BR)):'tổng tồn'}${s.ln?' (chắc chắn '+qf(r2(s.q-s.lq))+' '+u+')':''}</span></div>${BRS.length?(x=>`<div><b>${qf(x?.q||0)} ${u}</b><span>tổng mọi nơi · ${x?.n||0} cây${x?.go?', gồm '+qf(x.go)+' '+u+' đang chuyển':''}</span></div>`)(stockAll()[id]):''}${s.ln?`<div class="bad"><b>${s.ln} cây · ${qf(s.lq)} ${u}</b><span>mất số mét, số theo sổ chưa chắc</span></div>`:''}${R('k_cost')?(()=>{const rs=Object.values(RL).filter(r=>r.fab===id&&r.left>EPS),q=rs.reduce((a,r)=>a+r.left,0),v=rs.reduce((a,r)=>a+r.left*(+r.cost||0),0),cs=[...new Set(rs.map(r=>Math.round(+r.cost||0)))];return `<div><b>${money(q?Math.round(v/q):(f.cost||0))}</b><span>vốn bình quân / ${u}${cs.length>1?' ('+cs.length+' mức giá: '+money(Math.min(...cs))+' đến '+money(Math.max(...cs))+')':''}</span></div><div><b>${money(f.cost||0)}</b><span>giá nhập lần gần nhất</span></div>`})():''}<div><b>${money(f.price||0)}</b><span>${f.priceSi?'giá lẻ':'giá bán'} / ${u}</span></div>${f.priceSi?`<div><b>${money(f.priceSi)}</b><span>giá sỉ / ${u}</span></div>`:''}</div>
 ${allLocHTML(id)}
 ${R('k_cost')?(()=>{const ci=costInfo(id);if(!ci.B.length)return '';
  const bi=g=>{const m=MV.find(x=>x.id===g.src);const b=m?.buy?.find(x=>norm(x.code)===norm(f.code));return{m,b}};
  return `<h3 style="margin-bottom:0">Giá vốn từng đợt nhập</h3><div class="hint" style="margin:2px 0 0">Giá vốn trung bình của vải còn trong kho: <b>${money(ci.avg)}/${u}</b> (tính theo số ${u} còn lại của mỗi đợt). Khi bán, máy lấy đúng giá vốn của cây được cắt.</div>
  <table class="bt"><thead><tr><th>Đợt nhập</th><th class="r">Giá vốn/${u}</th><th class="r">Còn</th></tr></thead><tbody>${ci.B.slice(0,20).map(g=>{const {m,b}=bi(g);
   const det=b?(b.cur==='cny'&&b.cny?`${String(b.cny).replace('.',',')} tệ × ${(+b.rate||0).toLocaleString('vi-VN')}${b.ship?' + cước '+money(b.ship):''}`:(b.ship?'gồm cước '+money(b.ship):'')):g.ret?'khách trả lại':'';
   return `<tr${m?` data-mid="${esc(m.id)}"`:''}><td><b>${new Date(g.at).toLocaleDateString('vi-VN')}</b>${m?' · '+esc(m.no||''):''}<small>${esc([m&&m.partner&&PA[m.partner]?PA[m.partner].name:'',g.lot?'lô '+g.lot:'',det].filter(Boolean).join(' · '))}</small></td><td class="r"><b>${money(g.uc)}</b></td><td class="r">${g.ln}/${g.n} cây<small>${qf(r2(g.left))} ${u}</small></td></tr>`}).join('')}</tbody></table>`})():''}
 ${f.note?`<div class="note">${esc(f.note)}</div>`:''}
 <div class="row">${R('b_out')?'<button class="btn" data-sell>Bán mẫu này</button>':''}${R('n_in')?'<button class="btn g" data-buy>Nhập thêm</button><button class="btn g" data-rs>Trả NCC</button>':''}${R('k_edit')?'<button class="btn g" data-edit>Sửa thông tin</button><button class="btn g" data-kk>Kiểm kê</button>':''}${lbHas(Object.keys(RL).filter(k=>RL[k].fab===id)).length&&myRole!=='viewer'?'<button class="btn g" data-lb>🏷 In tem QR</button>':''}${canBulk()?'<button class="btn g" data-bulkt>📦 Nhập tồn kỳ trước nhiều màu</button>':''}${R('k_edit')||canBulk()?'<button class="btn g" data-qadj>✏️ Sửa số lượng tồn kho</button>':''}</div>
 ${cs.map(c=>{const cc=c==='—'?'':c,list=rollsOf(id,cc),bq=bulkQ(id,cc);
  return `<h3>${esc(c)} <span style="font-weight:500;font-size:14px;color:var(--mut)">· ${s.by[c].n} cây · ${qf(r2(s.by[c].q-bq))} ${u}${bq>EPS?` · <b style="color:#b45309">📦 kỳ trước ${qf(bq)} ${u}</b> · tổng ${qf(s.by[c].q)} ${u}`:''}</span></h3>${bq>EPS?`<div class="rl bk"><div>📦 <b>Tồn kỳ trước</b> (không chia cây)<br><small>bán dần theo số ${u}${R('k_cost')?' · vốn '+money(Math.round(bulksOf(id,cc).reduce((a,r)=>a+r.left*(+r.cost||0),0)/bq))+'/'+u:''}</small></div><div class="q">${qf(bq)} ${u}<small style="display:block;font-weight:500;color:#92400e">${estR(bq,f)}</small></div>${canBulk()?`<button class="btn g s" data-bulk="${esc(cc)}">Sửa</button>`:'<span></span>'}</div>`:''}${list.map(r=>`<div class="rl${r.lost?' lost':''}"><div>${esc(rollLab(r))}<br><small>nhập ${day(r.at)}${r.ret?' · khách trả':''} · dài ban đầu ${qf(r.len)} ${u}${R('k_cost')&&r.cost?' · vốn '+money(r.cost)+'/'+u:''}${r.lostOld?' · đã ướm lại từ số cũ '+qf(r.lostOld.left)+' '+u:''}</small>${r.lost?`<div class="lostn">⚠ Mất số mét${r.lost.note?': '+esc(r.lost.note):''}. ${R('k_edit')?'Đo lại rồi bấm "Ghi số đo".':'Chưa có số đo mới.'}</div>`:''}</div><div class="q">${r.lost?'~':''}${qf(r.left)} ${u}</div>${R('k_edit')?(r.lost?`<button class="btn s" data-meas="${esc(r.id)}">Ghi số đo</button>`:`<button class="btn g s" data-adj="${esc(r.id)}">Kiểm</button>`):'<span></span>'}</div>`).join('')||(bq>EPS?'':'<div class="hint">Hết hàng màu này.</div>')}`}).join('')}
 ${R('k_edit')||R('n_in')?`<div class="row" style="margin-top:14px"><button class="btn g s" data-loc>📍 Vị trí${fabLoc(f)?': '+esc(fabLoc(f)):''}</button></div>`:''}${R('k_edit')?`<div class="row" style="margin-top:18px"><button class="btn r s" data-stop>Dừng kinh doanh mã này</button>${fabUsed(id)?'':'<button class="btn r s" data-fdel>🗑 Xóa mẫu này</button>'}</div>`:''}`);
 $('#sh').onclick=async e=>{const tr=e.target.closest('tr[data-mid]');if(tr){const m=MV.find(x=>x.id===tr.dataset.mid);if(m)return slipView(m.id,m)}const b=e.target.closest('button');if(!b)return;
  if('x' in b.dataset)return close();
  if('sell' in b.dataset){if(!await dvFree())return;close();show('ban');if(!SL.some(l=>l.fab===id)){if(SL.length===1&&!SL[0].fab)SL=[];SL.push(newSL(id))}renderBan();return}
  if('buy' in b.dataset){close();setNMode('in');show('nhap');NB=NB.filter(x=>!blkEmpty(x));if(!NB.some(x=>x.fab===id))NB.push(newNB(id));renderNhap();return}
  if('edit' in b.dataset)return fabForm(id);if('lb' in b.dataset)return lbOpen(Object.keys(RL).filter(k=>RL[k].fab===id),f.code);
  if('bulkt' in b.dataset)return bulkForm(id,null,()=>fabView(id));if('qadj' in b.dataset)return qtyAdj(id);
  if(b.dataset.bulk!=null)return bulkForm(id,b.dataset.bulk,()=>fabView(id));
  if(b.dataset.adj)return rollAdj(b.dataset.adj);
  if(b.dataset.meas)return rollMeasure(b.dataset.meas);
  if('rs' in b.dataset)return rsForm('',id);
  if('kk' in b.dataset)return fabCount(id);
  if('stop' in b.dataset)return fabStop(id);if('fdel' in b.dataset)return fabDel(id);if('loc' in b.dataset)return locForm(id)}}

function fabForm(id,after){const f=id?F[id]:{unit:'m',colors:[]};let unit=f.unit||'m';const lock=!!id&&fabUsed(id);
 sheet(`<h2>${id?'Sửa mẫu vải':'Thêm mẫu vải mới'}</h2>
 <div class="row"><div style="flex:1;min-width:140px"><label class="f" for="ff-code">Mã vải</label><input id="ff-code" class="in" style="text-transform:uppercase" value="${esc(f.code||'')}" placeholder="VD: K01"${lock?' readonly':''}>${lock?'<div class="hint" style="margin:4px 2px">Mã đã có phiếu hoặc cây vải nên không đổi được.</div>':''}</div>
 <div style="flex:2;min-width:180px"><label class="f" for="ff-name">Tên vải</label><input id="ff-name" class="in" value="${esc(f.name||'')}" placeholder="VD: Kate Ý, Lụa satin, Kaki thun"></div></div>
 <div class="row"><div style="flex:1;min-width:140px"><label class="f" for="ff-comp">Chất liệu</label><input id="ff-comp" class="in" value="${esc(f.comp||'')}" placeholder="VD: 65% cotton"></div>
 <div style="flex:1;min-width:140px"><label class="f" for="ff-width">Khổ vải</label><input id="ff-width" class="in" value="${esc(f.width||'')}" placeholder="VD: 1m6"></div></div>
 <label class="f">Bán theo đơn vị</label><div class="seg" id="ff-unit">${Object.entries(UN).map(([k,l])=>`<button type="button" data-u="${k}" class="${k===unit?'on':''}">${l}</button>`).join('')}</div>
 <div class="row"><div style="flex:1;min-width:140px"><label class="f" for="ff-cost">Giá nhập / đơn vị (đ)</label><input id="ff-cost" class="in" inputmode="numeric" value="${f.cost||''}" placeholder="VD: 45k"></div>
 <div style="flex:1;min-width:140px"><label class="f" for="ff-price">Giá lẻ / đơn vị (đ)</label><input id="ff-price" class="in" inputmode="numeric" value="${f.price||''}" placeholder="VD: 65k"></div>
 <div style="flex:1;min-width:140px"><label class="f" for="ff-si">Giá sỉ / đơn vị (đ)</label><input id="ff-si" class="in" inputmode="numeric" value="${f.priceSi||''}" placeholder="Có thể để trống"></div></div>
 <label class="f" for="ff-colors">Các màu (cách nhau dấu phẩy)</label><input id="ff-colors" class="in" value="${esc((f.colors||[]).join(', '))}" placeholder="VD: Đen, Trắng, Đỏ đô, Xanh than">
 <div class="hint" style="margin:4px 2px">Màu mới khi nhập vải sẽ tự thêm vào đây.</div>
 <label class="f" for="ff-min">Báo sắp hết khi tổng tồn còn ≤ (để trống nếu không cần)</label><input id="ff-min" class="in" inputmode="decimal" value="${f.min||''}" placeholder="VD: 100">
 <label class="f" for="ff-note">Ghi chú</label><textarea id="ff-note" class="in">${esc(f.note||'')}</textarea>
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu mẫu vải</button><button class="btn g" data-x>Hủy</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.u){unit=b.dataset.u;$$('#ff-unit button').forEach(x=>x.classList.toggle('on',x===b));sheetDirty=true;return}
  if('x' in b.dataset)return id?fabView(id):close();
  if(!('sv' in b.dataset)||!need())return;
  const code=$('#ff-code').value.trim().toUpperCase();if(!code)return toast('Cần có mã vải');
  if(id&&F[id]?.off)return toast(offMsg(f.code),5000);if(id&&code!==String(f.code).toUpperCase()&&fabUsed(id))return toast('Mã '+f.code+' đã có phiếu hoặc cây vải, không đổi được mã',4500);
  if((!id||codeKey(f.code)!==codeKey(code))&&Object.entries(F).some(([k,x])=>k!==id&&codeKey(x.code)===codeKey(code)))return toast(F[fabByCode(code)]?.off?offMsg(F[fabByCode(code)].code):'Mã '+code+' đã có rồi',5000);
  const colors=[...new Set($('#ff-colors').value.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean))];
  const d={code:lock?f.code:code,name:$('#ff-name').value.trim(),comp:$('#ff-comp').value.trim(),width:$('#ff-width').value.trim(),unit,cost:mon($('#ff-cost').value),price:mon($('#ff-price').value),colors,min:dec($('#ff-min').value)||0,note:$('#ff-note').value.trim(),imgs:fabImgs(f),at:id?(f.at||Date.now()):Date.now()};{const si=mon($('#ff-si').value);if(si>0)d.priceSi=si}if(id&&F[id]?.locs)d.locs=F[id].locs;/* CR-031: lấy bản mới nhất, máy khác có thể vừa ghi */
  b.disabled=true;try{const ref=id?db.doc('fabrics/'+id):db.collection('fabrics').doc();await ref.set(d);F[ref.id]=d;sheetDirty=false;toast('Đã lưu mẫu '+code);if(after){close();after(ref.id)}else fabView(ref.id);render()}catch(er){b.disabled=false;toast('Chưa lưu được: '+wErr(er))}}}

/* màn kiểm kho mở sẵn mà máy khác vừa bán, nhập: không ghi đè bằng số cũ (LT-012) */
const KMOV='Số tồn vừa thay đổi vì có người bán hoặc nhập. Xem lại số mới rồi ghi lại';
function rollAdj(rid){const r=RL[rid];if(!r)return;const f=F[r.fab],u=un(f);
 sheet(`<h2>Kiểm cây vải</h2><p><b>${esc(fabName(r.fab))}</b> · ${esc(r.color||'')} · ${esc(rollLab(r))}<br>Trên máy đang ghi còn <b>${qf(r.left)} ${u}</b> (dài ban đầu ${qf(r.len)} ${u}).</p>
 <label class="f" for="ra-v">Đo thực tế còn bao nhiêu ${u}?</label><input id="ra-v" class="in" inputmode="decimal" value="${qf(r.left)}">
 <label class="f" for="ra-n">Lý do (không bắt buộc)</label><input id="ra-n" class="in" placeholder="VD: đo lại, vải lỗi, hao hụt">
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu số mới</button><button class="btn g" data-z>Cây này đã hết</button><button class="btn back" data-x>Quay lại</button></div>
 <div class="note" style="margin-top:16px"><b style="color:#dc2626">Cây bị mất tem, không biết còn bao nhiêu?</b><br>Đánh dấu "mất số": cây vẫn giữ trong kho, hiện đỏ để nhắc đo lại. Khi đo được, ghi số vào, máy tự ướm vào cây mất số có số cũ gần nhất.
 <input id="ra-ln" class="in" style="margin-top:8px" placeholder="Ghi chú (VD: rơi tem khi chuyển kho)"><button class="btn r s" data-lost style="margin-top:8px">⚠ Đánh dấu mất số mét</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return fabView(r.fab);
  if(RL[rid]?.left!==r.left){toast(KMOV,5000);return RL[rid]?rollAdj(rid):fabView(r.fab)}
  if('lost' in b.dataset){if(!need())return;busy(b,true);const d={...stripId(r),lost:{at:Date.now(),by:myName,old:r.left,note:$('#ra-ln').value.trim()}};try{await db.doc('rolls/'+rid).set(d);RL[rid]=d;toast('Đã đánh dấu mất số mét');fabView(r.fab);later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}return}
  if(!('sv' in b.dataset)&&!('z' in b.dataset)||!need())return;const to='z' in b.dataset?0:r2(dec($('#ra-v').value));if(to<0)return toast('Số không hợp lệ');
  if(Math.abs(to-r.left)<EPS)return fabView(r.fab);const at=Date.now();
  busy(b,true);try{const ref=db.collection('moves').doc();const mv={type:'adj',no:slipNo('K',at),lines:[{fab:r.fab,color:r.color||'',roll:rid,from:r.left,to,cost:+r.cost||0}],note:$('#ra-n').value.trim(),total:0,at,by:myName};
   await Promise.all([ref.set(mv),db.doc('rolls/'+rid).set({...stripId(r),left:to})]);RL[rid]={...r,left:to};upd1(MV,{...mv,id:ref.id},1);toast('Đã cập nhật cây vải');fabView(r.fab);later(render)}catch(er){toast('Chưa lưu được: '+wErr(er))}}}
const stripId=o=>{const x={...o};delete x.id;return x};
/* ----- Tồn kỳ trước: nhập tổng số mét tồn của một mã + màu (không chia cây), bán dần từ đó ----- */
const canBulk=()=>!!db&&(R('k_edit')||R('n_in'));
const estR=(q,f)=>{if(!(q>EPS)||f?.unit==='kg')return '';const per=f?.unit==='yd'?95:95*(dec(defK())||0.9144);return '≈ '+Math.max(1,Math.round(q/per))+' cây'};
function bulkForm(fab,color0,back){const f=F[fab];if(!f)return;if(!canBulk())return toast('Bạn chưa có quyền nhập tồn kho');const u=un(f);
 const cols=[...new Set([...(f.colors||[]),...recsOf(fab).map(r=>r.color||'')])].filter(c=>c!=null);
 let color=color0!=null?color0:(cols.length===1?cols[0]:'');const done=()=>{close();later(render);if(back)back()};
 const avgC=()=>{const ci=costInfo(fab);return ci.avg||+f.cost||0};
 const addRecs=async(items,cost,at)=>{const mref=db.collection('moves').doc(),W=[],lines=[],nr={};
  for(const it of items){const rr=db.collection('rolls').doc(),rd={fab,color:it.color,lot:'Tồn kỳ trước',n:0,len:it.q,left:it.q,cost,unit:f.unit||'m',src:mref.id,at,open:1,bulk:1};W.push(rr.set(rd));nr[rr.id]=rd;lines.push({fab,color:it.color,lot:'Tồn kỳ trước',lens:[it.q],qty:it.q,price:cost,cost,rolls:[rr.id],bulk:1})}
  const mv={type:'open',no:slipNo('DK',at),partner:'',lines,total:lines.reduce((a,l)=>a+Math.round(l.qty*cost),0),note:'Tồn kỳ trước theo tổng số '+u+', không chia cây (không tính vào chi phí, lãi lỗ, dòng tiền)',at,by:myName};W.push(mref.set(mv));
  const f1=F[fab]||f,nc=[...new Set(items.map(x=>x.color).filter(c=>c&&!(f1.colors||[]).some(k=>norm(k)===norm(c))))];let nf=null;if(nc.length){nf={...f1,colors:[...(f1.colors||[]),...nc]};W.push(db.doc('fabrics/'+fab).set(nf))}
  await Promise.all(W);Object.assign(RL,nr);if(nf)F[fab]=nf;upd1(MV,{...mv,id:mref.id},1);logIt('open','Tồn kỳ trước '+f.code+' · '+items.map(x=>(x.color||'không màu')+' '+qf(x.q)).join(', ')+' '+u+' · '+money(mv.total),mref.id);return mv};
 const multi=pre=>{const st={},cs=[...cols];if(pre!=null){if(!cs.some(c=>c===pre))cs.push(pre);st[pre]={on:true,q:''}}
  sheet(`<h2 style="margin:0">📦 Nhập tồn kỳ trước nhiều màu</h2>
  <p class="hint" style="margin:6px 0 10px"><b>${esc(fabName(fab))}</b>. Tích các màu có hàng tồn cũ, gõ tổng số ${u} của từng màu (không cần kiểm từng cây). Màu đã có tồn kỳ trước thì số gõ vào được <b>cộng thêm</b>.</p>
  <div id="bk-m"></div>
  <div class="row" style="gap:6px;margin-top:6px;flex-wrap:nowrap"><input id="bk-nc" class="in" placeholder="Màu khác chưa có trong danh sách" style="flex:1;min-width:0"><button class="btn g s" data-mcadd>+ Thêm màu</button></div>
  <label class="f" for="bk-mp">Giá vốn / ${u} (đ), dùng chung cho các màu</label><input id="bk-mp" class="in" inputmode="numeric" value="${avgC()||''}" placeholder="VD: 45k">
  <div id="bk-ms" class="note" style="margin:10px 0 8px"></div>
  <button class="btn" data-msave style="width:100%">✓ Lưu tồn kỳ trước các màu đã tích</button>
  <div class="hint" style="margin:6px 2px">Ghi vào kho như tồn đầu kỳ (một phiếu DK…), không tính vào chi phí, lãi lỗ, dòng tiền.</div>
  <div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
  const picked=()=>cs.filter(c=>st[c]?.on).map(c=>({color:c,q:r2(dec(st[c].q||'')||0)}));
  const sum=()=>{const it=picked().filter(x=>x.q>0),t=r2(it.reduce((a,x)=>a+x.q,0));$('#bk-ms').innerHTML=it.length?`Đã tích <b>${it.length}</b> màu · tổng <b>${qf(t)}</b> ${u} <span class="bke">${estR(t,f)}</span>`:'Chưa tích màu nào. Bấm ô ☐ hoặc gõ số vào màu cần nhập.'};
  const draw=()=>{$('#bk-m').innerHTML=cs.map((c,i)=>{const s=st[c]||{},bq=bulkQ(fab,c);return `<div class="bkr${s.on?' on':''}"><button class="bkck" data-mt="${i}" aria-label="Tích màu">${s.on?'☑':'☐'}</button><div class="bkn"><b>${esc(c||'(không màu)')}</b><small>${bq>EPS?'đang có '+qf(bq)+' '+u+' '+estR(bq,f):'chưa có tồn kỳ trước'}</small></div><input class="in" data-mq="${i}" inputmode="decimal" value="${esc(s.q||'')}" placeholder="Số ${u}"></div>`}).join('')||'<div class="hint">Mẫu này chưa có màu. Gõ tên màu bên dưới rồi bấm + Thêm màu.</div>';sum()};
  draw();if(pre!=null)setTimeout(()=>$(`#bk-m [data-mq="${cs.indexOf(pre)}"]`)?.focus(),30);
  $('#sh').oninput=e=>{const t=e.target;if(t.dataset.mq!=null){const c=cs[+t.dataset.mq];st[c]={...st[c],q:t.value,on:t.value.trim()!==''||!!st[c]?.on};const row=t.closest('.bkr');row.classList.toggle('on',st[c].on);row.querySelector('.bkck').textContent=st[c].on?'☑':'☐';sum()}sheetDirty=true};
  $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
   if('x' in b.dataset){sheetDirty=false;return back?back():close()}
   if(b.dataset.mt!=null){const i=+b.dataset.mt,c=cs[i];st[c]={...st[c],on:!st[c]?.on};draw();if(st[c].on)setTimeout(()=>$(`#bk-m [data-mq="${i}"]`)?.focus(),30);return}
   if('mcadd' in b.dataset){const v=$('#bk-nc').value.trim();if(!v)return toast('Gõ tên màu trước');const ex=cs.find(c=>norm(c)===norm(v)),c=ex??v;if(ex==null)cs.push(v);st[c]={...st[c],on:true};$('#bk-nc').value='';draw();setTimeout(()=>$(`#bk-m [data-mq="${cs.indexOf(c)}"]`)?.focus(),30);return}
   if('msave' in b.dataset){if(!need())return;const p=picked();if(!p.length)return toast('Tích ít nhất một màu và gõ số '+u);const bad=p.find(x=>!(x.q>0));if(bad)return toast('Màu '+(bad.color||'(không màu)')+' chưa có số '+u);
    const cost=mon($('#bk-mp').value);if(cost<0)return toast('Giá vốn không hợp lệ');if(!cost&&!await ask('Chưa có giá vốn. Lãi khi bán phần này sẽ bằng cả tiền bán. Vẫn lưu?','Vẫn lưu',false))return;
    busy(b,true);try{const mv=await addRecs(p,cost,Date.now());sheetDirty=false;toast('Đã nhập tồn kỳ trước '+p.length+' màu · '+qf(r2(p.reduce((a,x)=>a+x.q,0)))+' '+u+' · '+mv.no,3500);done()}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}};
 if(color0==null||bulkQ(fab,color0)<=EPS)return multi(color0==null?null:color0);
 sheet(`<h2 style="margin:0">📦 Tồn kỳ trước theo tổng số ${u}</h2>
 <p class="hint" style="margin:6px 0 10px"><b>${esc(fabName(fab))}</b>. Dùng cho hàng tồn cũ không kiểm từng cây: ghi tổng số ${u} còn của màu này. Khi bán, bấm ô <b>📦 Tồn kỳ trước</b> rồi gõ số ${u}, máy trừ dần và tính giá vốn, lãi, công nợ như bán theo cây.</p>
 <label class="f" for="bk-c">Màu</label><input id="bk-c" class="in" list="bk-cl" value="${esc(color)}" placeholder="Chọn hoặc gõ màu (để trống nếu không có màu)"><datalist id="bk-cl">${cols.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
 <div id="bk-b"></div>
 <button class="btn g" data-multi style="width:100%;margin-top:12px">📦 Nhập tồn kỳ trước nhiều màu một lần</button>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 const body=()=>{const bs=bulksOf(fab,color),bq=r2(bs.reduce((a,r)=>a+r.left,0));
  if(bq<=EPS)return `<div class="bkin"><label for="bk-q">Tổng số ${u} tồn của màu này<input id="bk-q" class="in" inputmode="decimal" placeholder="VD: 1250,5"></label>
   <label for="bk-p" style="margin-top:8px">Giá vốn / ${u} (đ)<input id="bk-p" class="in" inputmode="numeric" value="${avgC()||''}" placeholder="VD: 45k"></label></div>
   <button class="btn" data-new style="width:100%;margin-top:10px">✓ Lưu tồn kỳ trước vào kho</button>
   <div class="hint" style="margin:6px 2px">Ghi vào kho như tồn đầu kỳ (phiếu DK…), không tính vào chi phí, lãi lỗ, dòng tiền.</div>`;
  const one=bs.length===1?bs[0]:null,fresh=one&&Math.abs(one.left-one.len)<EPS&&MV.some(m=>m.id===one.src&&m.type==='open'),vc=Math.round(bs.reduce((a,r)=>a+r.left*(+r.cost||0),0)/bq);
  return `<div class="note">Đang có tồn kỳ trước <b>${qf(bq)} ${u}</b> <span class="bke">${estR(bq,f)}</span>${R('k_cost')?' · vốn '+money(vc)+'/'+u:''}${fresh?' · chưa bán lần nào':''}.</div>
   <div class="bkin"><label for="bk-q">${fresh?'Sửa tổng số '+u+' (nhập nhầm, gõ 0 để bỏ hết)':'Số '+u+' còn thực tế (kiểm lại, hết hàng thì gõ 0)'}<input id="bk-q" class="in" inputmode="decimal" value="${qf(bq)}"></label>
   ${fresh?`<label for="bk-p" style="margin-top:8px">Giá vốn / ${u} (đ)<input id="bk-p" class="in" inputmode="numeric" value="${+one.cost||''}"></label>`:`<div class="hint" style="margin:6px 0 0">Chênh lệch ghi vào phiếu kiểm kho (hao hụt hoặc dư khi kiểm kê).</div>`}
   <button class="btn" data-fix style="width:100%;margin-top:10px">Lưu số mới</button></div>
   <div class="bkin" style="background:#fff"><label for="bk-a">Nhập thêm vào tồn kỳ trước (số ${u} cộng thêm)<input id="bk-a" class="in" inputmode="decimal" placeholder="VD: 200"></label>
   <label for="bk-ap" style="margin-top:8px">Giá vốn / ${u} phần thêm (đ)<input id="bk-ap" class="in" inputmode="numeric" value="${vc||avgC()||''}"></label>
   <button class="btn g" data-add style="width:100%;margin-top:10px">+ Cộng thêm</button></div>`};
 let seen=0;const bkSum=()=>r2(bulksOf(fab,color).reduce((a,r)=>a+r.left,0)),draw=()=>{seen=bkSum();$('#bk-b').innerHTML=body()};draw();
 $('#sh').oninput=e=>{if(e.target.id==='bk-c'){const v=e.target.value.trim();if(v!==color){color=cols.find(c=>norm(c)===norm(v))??v;draw()}}else sheetDirty=true};
 const addRec0=async(q,cost,W,at)=>{const mref=db.collection('moves').doc(),rr=db.collection('rolls').doc();
  const rd={fab,color,lot:'Tồn kỳ trước',n:0,len:q,left:q,cost,unit:f.unit||'m',src:mref.id,at,open:1,bulk:1};
  const mv={type:'open',no:slipNo('DK',at),partner:'',lines:[{fab,color,lot:'Tồn kỳ trước',lens:[q],qty:q,price:cost,cost,rolls:[rr.id],bulk:1}],total:Math.round(q*cost),note:'Tồn kỳ trước theo tổng số '+u+', không chia cây (không tính vào chi phí, lãi lỗ, dòng tiền)',at,by:myName};
  W.push(mref.set(mv),rr.set(rd));let nf=null;if(color&&!(f.colors||[]).some(c=>norm(c)===norm(color))){nf={...f,colors:[...(f.colors||[]),color]};W.push(db.doc('fabrics/'+fab).set(nf))}
  await Promise.all(W);RL[rr.id]=rd;if(nf)F[fab]=nf;upd1(MV,{...mv,id:mref.id},1);logIt('open','Tồn kỳ trước '+f.code+(color?' '+color:'')+' · '+qf(q)+' '+u+' · '+money(mv.total),mref.id);return mv};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset){sheetDirty=false;return back?back():close()}
  if('multi' in b.dataset)return multi(null);
  if(!need())return;const at=Date.now();
  if('new' in b.dataset||'add' in b.dataset){const isA='add' in b.dataset,q=r2(dec($(isA?'#bk-a':'#bk-q').value)),cost=mon($(isA?'#bk-ap':'#bk-p').value);
   if(!(q>0))return toast('Gõ tổng số '+u+' tồn trước');if(cost<0)return toast('Giá vốn không hợp lệ');
   if(!cost&&!await ask('Chưa có giá vốn. Lãi khi bán phần này sẽ bằng cả tiền bán. Vẫn lưu?','Vẫn lưu',false))return;
   busy(b,true);try{const mv=await addRecs([{color,q}],cost,at);sheetDirty=false;toast((isA?'Đã cộng thêm ':'Đã nhập tồn kỳ trước ')+qf(q)+' '+u+' · '+mv.no,3500);done()}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}return}
  if('fix' in b.dataset){const bs=bulksOf(fab,color),bq=r2(bs.reduce((a,r)=>a+r.left,0)),to=r2(dec($('#bk-q').value));if(!bs.length)return draw();if(bq!==seen){draw();return toast(KMOV,5000)}if(to<0||$('#bk-q').value.trim()==='')return toast('Số không hợp lệ');
   const one=bs.length===1?bs[0]:null,src=one&&MV.find(m=>m.id===one.src&&m.type==='open'),fresh=src&&Math.abs(one.left-one.len)<EPS;
   busy(b,true);try{
    if(fresh){const cost=mon($('#bk-p').value);if(!(to>0)){const lines=(src.lines||[]).filter(l=>!(l.rolls||[]).includes(one.id)),W=[db.doc('rolls/'+one.id).delete()];
      if(lines.length){const nm={...stripId(src),lines,total:lines.reduce((a,l)=>a+Math.round((+l.qty||0)*(+l.cost||0)),0)};W.push(db.doc('moves/'+src.id).set(nm));upd1(MV,{...nm,id:src.id})}else{W.push(db.doc('moves/'+src.id).delete());MV=MV.filter(x=>x.id!==src.id)}
      await Promise.all(W);delete RL[one.id];logIt('edit','Sửa tồn kỳ trước '+f.code+(color?' '+color:'')+': '+qf(one.len)+' → 0 '+u,src.id);toast('Đã đưa tồn kỳ trước về 0. Muốn nhập lại thì bấm ＋ ở cột Tồn kỳ trước.',4000);sheetDirty=false;return done()}
     if(Math.abs(to-one.len)<EPS&&cost===(+one.cost||0)){busy(b,false);return done()}
     const lines=(src.lines||[]).map(l=>(l.rolls||[]).includes(one.id)?{...l,lens:[to],qty:to,price:cost,cost}:l),total=lines.reduce((a,l)=>a+Math.round((+l.qty||0)*(+l.cost||0)),0),nm={...stripId(src),lines,total},nr={...stripId(one),len:to,left:to,cost};
     await Promise.all([db.doc('moves/'+src.id).set(nm),db.doc('rolls/'+one.id).set(nr)]);RL[one.id]=nr;upd1(MV,{...nm,id:src.id});logIt('edit','Sửa tồn kỳ trước '+f.code+(color?' '+color:'')+': '+qf(one.len)+' → '+qf(to)+' '+u,src.id);toast('Đã sửa tồn kỳ trước thành '+qf(to)+' '+u);sheetDirty=false;return done()}
    let d=r2(to-bq);if(Math.abs(d)<EPS){busy(b,false);return done()}const L=[];
    if(d>0){const r=bs[bs.length-1];L.push({r,to:r2(r.left+d)})}else{let rest=-d;for(const r of bs){if(rest<=EPS)break;const t=Math.min(rest,r.left);L.push({r,to:r2(r.left-t)});rest-=t}}
    const ref=db.collection('moves').doc(),amt=Math.round(L.reduce((a,x)=>a+(x.to-x.r.left)*(+x.r.cost||0),0));
    const mv={type:'adj',no:slipNo('K',at),lines:L.map(x=>({fab,color,roll:x.r.id,from:x.r.left,to:x.to,cost:+x.r.cost||0})),kk:{reason:'Kiểm lại tồn kỳ trước',diff:d,amt},note:'Kiểm lại tồn kỳ trước: '+qf(bq)+' → '+qf(to)+' '+u,total:0,at,by:myName};
    const W=[ref.set(mv)],upd={};for(const x of L){const r=RL[x.r.id];upd[x.r.id]={...r,left:x.to};W.push(db.doc('rolls/'+x.r.id).set({...stripId(r),left:x.to}))}
    await Promise.all(W);Object.assign(RL,upd);upd1(MV,{...mv,id:ref.id},1);toast('Đã cập nhật tồn kỳ trước: '+qf(to)+' '+u+' ('+(d>0?'dư +':'thiếu ')+qf(Math.abs(d))+')',3500);sheetDirty=false;done()}
   catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}}
/* Cây mất số mét: đo lại, máy ướm số đo vào cây mất số có số theo sổ gần nhất (cùng mẫu, ưu tiên cùng màu) */
function rollMeasure(rid){const r0=RL[rid];if(!r0)return;const f=F[r0.fab],u=un(f);let pick=rid,man=false;
 const pool=()=>Object.entries(RL).filter(([,r])=>r.fab===r0.fab&&r.lost&&r.left>EPS).map(([id,r])=>({...r,id}));
 sheet(`<h2>Ghi số đo cây mất số</h2><p><b>${esc(fabName(r0.fab))}</b>${r0.color?' · '+esc(r0.color):''}. Đo cây vải bị mất tem rồi ghi số vào. Máy tự ướm vào cây mất số có số cũ trong sổ gần nhất; bạn đổi được nếu thấy không đúng.</p>
 <label class="f" for="rm-v">Đo thực tế được bao nhiêu ${u}?</label><input id="rm-v" class="in" inputmode="decimal" placeholder="VD: 47,5">
 <label class="f">Ướm vào cây</label><div id="rm-l"></div><div id="rm-d" class="hint"></div>
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu, bỏ dấu mất số</button><button class="btn back" data-x>Quay lại</button></div>`);
 const draw=()=>{const v=dec($('#rm-v').value),ps=pool();const sc=x=>(v>0?Math.abs(x.left-v):0)+((x.color||'')===(r0.color||'')?0:1e6);
  ps.sort((a,b)=>sc(a)-sc(b)||(a.id===rid?-1:b.id===rid?1:0));if(!man&&v>0&&ps.length)pick=ps[0].id;if(!ps.some(x=>x.id===pick))pick=ps[0]?.id;
  $('#rm-l').innerHTML=ps.map(x=>`<div class="mm${x.id===pick?' on':''}" data-p="${esc(x.id)}"><span>${x.id===pick?'◉':'○'}</span><div style="flex:1"><b>${esc(x.color||'(không màu)')} · ${esc(rollLab(x).replace(' ⚠ mất số',''))}</b><br><small>số cũ trong sổ: ${qf(x.left)} ${u}${v>0?' · lệch '+(v-x.left>=0?'+':'')+qf(r2(v-x.left))+' '+u:''}</small></div>${v>0&&x.id===ps[0].id?'<span class="tg" style="color:#15803d;font-weight:700;font-size:12px">khớp nhất</span>':''}</div>`).join('')||'<div class="hint">Không còn cây mất số.</div>';
  const p=RL[pick];$('#rm-d').innerHTML=p&&v>0?(Math.abs(v-p.left)<EPS?'Khớp đúng số cũ, chỉ bỏ dấu mất số.':`Sổ sẽ đổi từ ${qf(p.left)} thành <b>${qf(v)} ${u}</b> (${v-p.left>0?'dư':'hụt'} ${qf(r2(Math.abs(v-p.left)))} ${u}, ghi vào phiếu kiểm kho). Số cũ vẫn được nhớ.`):''};
 draw();$('#sh').oninput=e=>{if(e.target.id==='rm-v'){man=false;draw()}};
 $('#sh').onclick=async e=>{const m=e.target.closest('[data-p]');if(m){pick=m.dataset.p;man=true;draw();return}const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return fabView(r0.fab);
  if(!('sv' in b.dataset)||!need())return;const v=r2(dec($('#rm-v').value));if(!(v>0))return toast('Ghi số đo trước');const r=RL[pick];if(!r)return;const at=Date.now();
  const d={...stripId(r),left:v,lostOld:{left:r.left,at,lostAt:r.lost?.at||0}};delete d.lost;
  busy(b,true);try{const ps=[db.doc('rolls/'+pick).set(d)];let mv=null,ref=null;
   if(Math.abs(v-r.left)>=EPS){ref=db.collection('moves').doc();mv={type:'adj',no:slipNo('K',at),lines:[{fab:r.fab,color:r.color||'',roll:pick,from:r.left,to:v,cost:+r.cost||0}],note:'Đo lại cây mất số (số cũ '+qf(r.left)+' '+u+')',kk:{reason:'Đo lại cây mất số',diff:r2(v-r.left),amt:Math.round((v-r.left)*(+r.cost||0))},total:0,at,by:myName};ps.push(ref.set(mv))}
   await Promise.all(ps);RL[pick]=d;if(mv)upd1(MV,{...mv,id:ref.id},1);toast('Đã ghi số đo '+qf(v)+' '+u+' cho '+rollLab(d));fabView(r.fab);later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}

/* ----- Kiểm kê vải (như KamyHome): bỏ tích cây không còn, đo cây còn, xem chênh lệch số lượng và tiền, lý do, lưu phiếu kiểm kho ----- */
function fabCount(f0){if(!R('k_edit'))return toast('Bạn chưa có quyền kiểm kê');
 const L=fabLive().sort((a,b)=>String(F[a].code).localeCompare(String(F[b].code),'vi',{numeric:true}));if(!L.length)return toast('Chưa có mẫu vải nào');
 let f=f0&&F[f0]?f0:(L.find(id=>recsOf(id).length)||L[0]),fc='';const V={};const tol0=LSG('ktol')||'2';
 const RSall=()=>recsOf(f).sort((a,b)=>String(a.color).localeCompare(String(b.color),'vi')||String(a.lot||'').localeCompare(String(b.lot||''))||(a.n||0)-(b.n||0));
 const body=()=>{const u=un(F[f]),all=RSall(),cols=[...new Set(all.map(r=>r.color||''))],RS=all.filter(r=>fc===''||r.color===fc);
  return `<div class="row" style="gap:6px;flex-wrap:nowrap;align-items:center"><select class="in" id="fkf" style="flex:1;min-width:0">${L.map(id=>`<option value="${esc(id)}"${id===f?' selected':''}>${esc(fabName(id))} · ${rollsOf(id).length} cây</option>`).join('')}</select>${cols.length>1?`<select class="in" id="fkc" style="flex:1;min-width:0"><option value="">Mọi màu</option>${cols.map(c=>`<option value="${esc(c)}"${c===fc?' selected':''}>${esc(c||'Không màu')}</option>`).join('')}</select>`:''}</div>
  <div class="hint" style="margin:6px 0">Bỏ tích cây không còn trong kho. Cây còn thì đo (${u}) và ghi; để trống là đúng như sổ.</div>
  ${RS.length?`<div id="fkl">${RS.map(r=>{const v=V[r.id]?.b===r.left?V[r.id]:{on:true,v:''};return `<div class="fkr" data-fkr="${esc(r.id)}" data-bk="${r.left}"><label class="fkn"><input type="checkbox" data-fkon${v.on?' checked':''}><span><b>${esc(r.color||'Không màu')}</b> · ${esc(rollLab(r))}<br><span class="hint" style="margin:0">sổ còn ${qf(r.left)} ${u}</span></span></label><input class="in" data-fkm inputmode="decimal" placeholder="${qf(r.left)}" value="${esc(v.v)}"${v.on?'':' disabled'}><span class="fkd" data-fkd></span></div>`}).join('')}</div>`:'<div class="hint">Mẫu vải này không còn cây nào theo sổ.</div>'}`};
 sheet(`<div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0 0 6px">Kiểm kê vải</h2><button class="btn back s" data-x>Đóng</button></div><div id="fkb"></div>
 <div class="fkbox"><div id="fks"></div>
 <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap;margin-top:6px"><span class="hint" style="margin:0;flex:none">Báo đỏ khi lệch quá</span><input class="in" id="fktol" inputmode="decimal" value="${esc(tol0)}" style="width:64px;flex:none;padding:0 8px"><span>%</span></div>
 <label class="f" for="fkr">Lý do chênh lệch</label><select class="in" id="fkr"><option>Hao hụt</option><option>Đo sai lúc nhập</option><option>Mất</option><option>Vải vụn</option><option>Khác</option></select>
 <label class="f" for="fkn">Ghi chú</label><input class="in" id="fkn" placeholder="Không bắt buộc"></div>
 <div class="row" style="margin-top:12px"><button class="btn" data-fkok>Lưu kiểm kê</button><button class="btn g" data-x>Hủy</button></div>
 <div id="fkh" style="margin-top:12px"></div>`);
 const rows=()=>{const all=RSall();return $$('#fkl [data-fkr]').map(el=>{const r=all.find(x=>x.id===el.dataset.fkr);if(!r)return null;const on=el.querySelector('[data-fkon]').checked,v=el.querySelector('[data-fkm]').value.trim();V[r.id]={on,v,b:+el.dataset.bk};
   const act=on?(v===''?r.left:r2(dec(v))):0;return{r,el,on,act,diff:r2(act-r.left)}}).filter(Boolean)};
 const calc=()=>{const u=un(F[f]),tol=dec($('#fktol').value)||0;let bk=0,ac=0,vd=0,nr=0,nd=0;
  for(const x of rows()){bk+=x.r.left;ac+=x.act;vd+=x.diff*(+x.r.cost||+F[f].cost||0);const big=Math.abs(x.diff)>EPS&&(x.r.left<=0||Math.abs(x.diff)/x.r.left*100>tol);if(Math.abs(x.diff)>EPS)nd++;if(big)nr++;
   x.el.querySelector('[data-fkd]').innerHTML=Math.abs(x.diff)>EPS?`<b style="color:${big?'#dc2626':'var(--mut)'}">${x.diff>0?'+':''}${qf(x.diff)}</b>`:'';x.el.querySelector('[data-fkm]').disabled=!x.on;x.el.classList.toggle('off',!x.on)}
  const df=r2(ac-bk);$('#fks').innerHTML=`Sổ <b>${qf(r2(bk))} ${u}</b> · thực tế <b>${qf(r2(ac))} ${u}</b> · chênh <b style="color:${nr?'#dc2626':'inherit'}">${df>0?'+':''}${qf(df)} ${u}</b>${R('k_cost')?` ≈ <b>${money(Math.round(vd))}</b>`:''}${nd?` · ${nd} cây lệch`:''}${nr?` · <span style="color:#dc2626">${nr} cây lệch quá mức</span>`:''}`};
 const hist=()=>{const H=MV.filter(m=>m.type==='adj'&&(m.lines||[]).some(l=>l.fab===f)).sort((a,b)=>b.at-a.at).slice(0,10),u=un(F[f]);
  $('#fkh').innerHTML=H.length?`<div style="font-weight:700;margin-bottom:4px">Các lần kiểm của ${esc(F[f].code)}</div>${H.map(m=>{const q=r2((m.lines||[]).filter(l=>l.fab===f).reduce((a,l)=>a+(l.to-l.from),0));return `<div class="hint" data-mid="${esc(m.id||'')}" style="margin:0;padding:6px 0;border-top:1px solid var(--line);cursor:pointer">${new Date(m.at).toLocaleString('vi-VN')} · ${esc(m.no||'')} · ${q<0?'thiếu':'dư'} <b>${qf(Math.abs(q))} ${u}</b>${m.kk?.reason?' · '+esc(m.kk.reason):''} · ${esc(m.by||'')}</div>`}).join('')}`:''};
 const draw=()=>{$('#fkb').innerHTML=body();calc();hist()};draw();
 $('#sh').onchange=e=>{if(e.target.id==='fkf'){f=e.target.value;fc='';return draw()}if(e.target.id==='fkc'){fc=e.target.value;return draw()}calc()};
 $('#sh').oninput=e=>{if(e.target.id!=='fkn')calc();sheetDirty=true};
 $('#sh').onclick=async e=>{const h=e.target.closest('[data-mid]');if(h&&h.dataset.mid){const m=MV.find(x=>x.id===h.dataset.mid);if(m)return slipView(m.id,m)}
  const b=e.target.closest('button');if(!b)return;if('x' in b.dataset){sheetDirty=false;return close()}if(!('fkok' in b.dataset)||!need())return;
  const moved=()=>{if($$('#fkl [data-fkr]').every(el=>RL[el.dataset.fkr]?.left===+el.dataset.bk))return false;rows();draw();toast(KMOV,5000);return true};if(moved())return;
  const D=rows().filter(x=>Math.abs(x.diff)>EPS);if(!D.length)return toast('Không có chênh lệch nào để lưu');
  if(D.some(x=>x.act<0))return toast('Số đo không được âm');LSS('ktol',$('#fktol').value.trim());
  const u=un(F[f]),t=r2(D.reduce((a,x)=>a+x.diff,0)),amt=Math.round(D.reduce((a,x)=>a+x.diff*(+x.r.cost||+F[f].cost||0),0)),reason=$('#fkr').value,note=$('#fkn').value.trim();
  if(!await ask(`Điều chỉnh tồn <b>${esc(F[f].code)}</b>: ${D.length} cây, ${t<0?'giảm':'tăng'} <b>${qf(Math.abs(t))} ${u}</b>${R('k_cost')?' ≈ '+money(Math.abs(amt)):''}. Lý do: ${esc(reason)}.`,'Lưu kiểm kê')||moved())return;
  busy(b,true);const at=Date.now();
  try{const ref=db.collection('moves').doc();const mv={type:'adj',no:slipNo('K',at),lines:D.map(x=>({fab:f,color:x.r.color||'',roll:x.r.id,from:x.r.left,to:x.act,cost:+x.r.cost||0,...(x.on?{}:{gone:1})})),kk:{reason,tol:dec($('#fktol').value)||0,diff:t,amt},note:'Kiểm kê: '+reason+(note?' · '+note:''),total:0,at,by:myName};
   const W=[ref.set(mv)],upd={};for(const x of D){const r=RL[x.r.id];upd[x.r.id]={...r,left:x.act};W.push(db.doc('rolls/'+x.r.id).set({...stripId(r),left:x.act}))}
   await Promise.all(W);Object.assign(RL,upd);for(const x of D)delete V[x.r.id];upd1(MV,{...mv,id:ref.id},1);sheetDirty=false;
   slipView(ref.id,mv,'Đã lưu kiểm kê '+F[f].code+': '+(t<0?'giảm ':'tăng ')+qf(Math.abs(t))+' '+u);later(render)}
  catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
/* CR-030: xóa mẫu tạo nhầm, cần mật mã chung; server cũng chặn mẫu đã dùng */
async function fabDel(id){const f=F[id];if(!f||!need())return;if(fabUsed(id))return toast('Mẫu này đã có cây vải hoặc phiếu, không xóa được. Dùng Dừng kinh doanh.',5000);
 if(!await gate(`Xóa hẳn mẫu <b>${esc(f.code)} ${esc(f.name||'')}</b>? Mẫu chưa từng có cây vải, phiếu nào.`,'Xóa mẫu'))return;
 try{await db.doc('fabrics/'+id).delete();delete F[id];logIt('fab','Xóa mẫu tạo nhầm '+f.code,id);close();toast('Đã xóa mẫu '+f.code);later(render)}catch(er){toast(er?.code==='fab-del'?'Mẫu này vừa có cây vải hoặc phiếu ở máy khác, không xóa được.':'Chưa xóa được: '+wErr(er),6000)}}
/* CR-031: vị trí để hàng ở nơi đang xem, ghi tự do, không hỏi mật mã */
function locForm(id){const f=F[id];if(!f)return;sheet(`<h2>📍 Vị trí để hàng</h2><p class="hint">${esc(f.code)} ${esc(f.name||'')} · ${esc(brName(BR))}. Ghi theo cách gọi của shop, VD: Kệ A2, kho sau.</p>
 <input id="loc-i" class="in" maxlength="60" autocomplete="off" value="${esc(fabLoc(f))}"><div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu</button><button class="btn back" data-x>Quay lại</button></div>`);setTimeout(()=>$('#loc-i')?.focus(),50);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return fabView(id);if(!('sv' in b.dataset)||!need())return;
  const v=$('#loc-i').value.trim().slice(0,60),cur=F[id];if(!cur)return close();const locs={...(cur.locs||{})};if(v)locs[BR||'']=v;else delete locs[BR||''];const d={...cur};if(Object.keys(locs).length)d.locs=locs;else delete d.locs;
  busy(b,true);try{await db.doc('fabrics/'+id).set(d);F[id]=d;sheetDirty=false;toast(v?'Đã ghi vị trí '+v:'Đã bỏ vị trí');fabView(id);later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
