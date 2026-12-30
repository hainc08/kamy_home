/* ================= SỬA SỐ LƯỢNG TỒN KHO (trang mã vải): tăng hoặc giảm, hỏi lý do: tồn kho đầu kỳ (vào vốn ban đầu) hay phát sinh bình thường (vào lãi lỗ) ================= */
function qtyAdj(fab){const f=F[fab];if(!f)return;if(!(R('k_edit')||canBulk()))return toast('Bạn chưa có quyền sửa tồn kho');const u=un(f),s=stockOf(fab);
 const cols=[...new Set([...(f.colors||[]),...Object.keys(s.by).map(c=>c==='—'?'':c)])];let dir='+',V={},step=1,why='',cost0=(costInfo(fab).avg||+f.cost||0);
 const haveOf=c=>r2(recsOf(fab,c).reduce((a,r)=>a+r.left,0));
 const items=()=>cols.map(c=>({color:c,q:r2(dec(V[c]||'')||0)})).filter(x=>x.q>0);
 const draw1=()=>{sheet(`<div class="dbtop"><h2>✏️ Sửa số lượng tồn kho</h2><button class="btn back s" data-x>Quay lại</button></div>
  <p class="hint" style="margin:0 0 10px"><b>${esc(fabName(fab))}</b> · đang còn <b>${qf(s.q)} ${u}</b>. Chọn tăng hay giảm, gõ số ${u} cần tăng hoặc giảm của từng màu.</p>
  <div class="seg" id="qa-d"><button data-dir="+" class="${dir==='+'?'on':''}">＋ Tăng tồn kho</button><button data-dir="-" class="${dir==='-'?'on':''}">− Giảm tồn kho</button></div>
  <div id="qa-l" style="margin-top:8px">${cols.map((c,i)=>{const h=haveOf(c);return `<div class="bkr${(dec(V[c]||'')||0)>0?' on':''}"><span class="qas">${dir==='+'?'＋':'−'}</span><div class="bkn"><b>${esc(c||'(không màu)')}</b><small>đang còn ${qf(h)} ${u}</small></div><input class="in" data-qi="${i}" inputmode="decimal" value="${esc(V[c]||'')}" placeholder="Số ${u}"></div>`}).join('')||'<div class="hint">Mẫu này chưa có màu.</div>'}</div>
  ${dir==='+'?`<div class="row" style="gap:6px;margin-top:6px;flex-wrap:nowrap"><input id="qa-nc" class="in" placeholder="Màu khác chưa có" style="flex:1;min-width:0"><button class="btn g s" data-qnc>+ Thêm màu</button></div>
  <label class="f" for="qa-p">Giá vốn / ${u} phần tăng thêm (đ)</label><input id="qa-p" class="in" inputmode="numeric" value="${cost0||''}" placeholder="VD: 45k">`:''}
  <div id="qa-s" class="note" style="margin:10px 0 8px"></div>
  <button class="btn" data-qnext style="width:100%">Tiếp tục</button>`);sum1()};
 const sum1=()=>{const it=items(),t=r2(it.reduce((a,x)=>a+x.q,0));const el=$('#qa-s');if(el)el.innerHTML=it.length?`${dir==='+'?'Tăng':'Giảm'} <b>${qf(t)} ${u}</b> ở ${it.length} màu`:'Gõ số '+u+' vào màu cần '+(dir==='+'?'tăng':'giảm')+'.'};
 const draw2=()=>{const it=items(),t=r2(it.reduce((a,x)=>a+x.q,0)),cst=dir==='+'?cost0:0;
  sheet(`<div class="dbtop"><h2>Lý do ${dir==='+'?'tăng':'giảm'} tồn kho?</h2><button class="btn back s" data-qb>‹ Sửa lại số</button></div>
  <div class="note" style="margin:0 0 10px"><b>${esc(fabName(fab))}</b>: ${dir==='+'?'tăng':'giảm'} <b>${qf(t)} ${u}</b> (${it.map(x=>esc(x.color||'không màu')+' '+qf(x.q)).join(', ')})${dir==='+'&&R('k_cost')?' · vốn '+money(cst)+'/'+u:''}</div>
  <button class="qwy${why==='ob'?' on':''}" data-why="ob"><b>📥 Phát sinh thêm hàng tồn kho đầu kỳ</b><small>Hàng tồn từ kỳ trước nhập thiếu hoặc nhập thừa. ${dir==='+'?'Cộng':'Trừ'} vào <b>Vốn ban đầu</b>, không tính vào lãi lỗ.</small></button>
  <button class="qwy${why==='n'?' on':''}" data-why="n"><b>🔄 Phát sinh bình thường</b><small>${dir==='+'?'Kiểm kho thấy dư hàng':'Hao hụt, mất, hỏng, kiểm kho thấy thiếu'}. Tính vào lãi lỗ (${dir==='+'?'dư':'hao hụt'} khi kiểm kê), vốn thực tế ${dir==='+'?'tăng':'giảm'} theo thực tế.</small></button>
  <label class="f" for="qa-n">Ghi chú</label><input id="qa-n" class="in" placeholder="Không bắt buộc">
  <button class="btn" data-qok style="width:100%;margin-top:12px"${why?'':' disabled'}>✓ Xác nhận</button>`)};
 const go=()=>{step===1?draw1():draw2()};go();
 $('#sh').oninput=e=>{const t=e.target;if(t.dataset.qi!=null){V[cols[+t.dataset.qi]]=t.value;t.closest('.bkr').classList.toggle('on',(dec(t.value)||0)>0);sum1()}if(t.id==='qa-p')cost0=mon(t.value);sheetDirty=true};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('x' in d){sheetDirty=false;return fabView(fab)}if(d.dir){dir=d.dir;return draw1()}
  if('qnc' in d){const v=$('#qa-nc').value.trim();if(!v)return toast('Gõ tên màu trước');if(!cols.some(c=>norm(c)===norm(v)))cols.push(v);return draw1()}
  if('qnext' in d){const it=items();if(!it.length)return toast('Gõ số '+u+' vào ít nhất một màu');if(dir==='-'){const over=it.find(x=>x.q>haveOf(x.color)+EPS);if(over)return toast('Màu '+(over.color||'(không màu)')+' chỉ còn '+qf(haveOf(over.color))+' '+u)}else{cost0=mon($('#qa-p')?.value);if(cost0<0)return toast('Giá vốn không hợp lệ')}step=2;why='';return draw2()}
  if('qb' in d){step=1;return draw1()}
  if(d.why){why=d.why;$$('#sh .qwy').forEach(x=>x.classList.toggle('on',x===b));$('#sh [data-qok]').disabled=false;return}
  if('qok' in d){if(!why||!need())return;const it=items(),note=$('#qa-n').value.trim(),ob=why==='ob',t=r2(it.reduce((a,x)=>a+x.q,0));
   if(dir==='+'&&!cost0&&!await ask('Chưa có giá vốn cho phần tăng thêm. Vẫn lưu?','Vẫn lưu',false))return;
   if(ob&&!await gate(`${dir==='+'?'Tăng':'Giảm'} ${qf(t)} ${u} tồn kho đầu kỳ của <b>${esc(f.code)}</b>? Vốn ban đầu ${dir==='+'?'tăng':'giảm'} theo.`,'Xác nhận'))return;
   busy(b,true);try{const r=await qtyAdjSave(fab,dir,it,cost0,ob,note);sheetDirty=false;toast(r,4000);fabView(fab);later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er),5000)}}}}
async function qtyAdjSave(fab,dir,it,cost,ob,note){const f=F[fab],u=un(f),at=Date.now(),W=[],t=r2(it.reduce((a,x)=>a+x.q,0)),lab=(ob?'Phát sinh tồn kho đầu kỳ':'Phát sinh bình thường')+(note?': '+note:'');
 const newCols=it.map(x=>x.color).filter(c=>c&&!(f.colors||[]).some(k=>norm(k)===norm(c)));let nf=null;if(newCols.length){nf={...f,colors:[...(f.colors||[]),...new Set(newCols)]};W.push(db.doc('fabrics/'+fab).set(nf))}
 if(dir==='+'&&ob){/* tồn đầu kỳ: phiếu DK, ghi thành tồn kỳ trước (không chia cây), cộng vào vốn ban đầu */
  const mref=db.collection('moves').doc(),nr={},lines=[];for(const x of it){const rr=db.collection('rolls').doc(),rd={fab,color:x.color,lot:'Tồn kỳ trước',n:0,len:x.q,left:x.q,cost,unit:f.unit||'m',src:mref.id,at,open:1,bulk:1};W.push(rr.set(rd));nr[rr.id]=rd;lines.push({fab,color:x.color,lot:'Tồn kỳ trước',lens:[x.q],qty:x.q,price:cost,cost,rolls:[rr.id],bulk:1})}
  const mv={type:'open',no:slipNo('DK',at),partner:'',lines,total:lines.reduce((a,l)=>a+Math.round(l.qty*cost),0),note:'Sửa số lượng tồn kho: '+lab+' (cộng vào vốn ban đầu, không tính lãi lỗ)',at,by:myName,qa:1};W.push(mref.set(mv));
  await Promise.all(W);Object.assign(RL,nr);if(nf)F[fab]=nf;upd1(MV,{...mv,id:mref.id},1);logIt('open','Tăng tồn kho đầu kỳ '+f.code+' · '+it.map(x=>(x.color||'không màu')+' '+qf(x.q)).join(', ')+' '+u+' · '+money(mv.total),mref.id);return 'Đã tăng '+qf(t)+' '+u+' tồn kho đầu kỳ, vốn ban đầu +'+money(mv.total)}
 const ref=db.collection('moves').doc(),L=[],upd={};
 if(dir==='+'){for(const x of it){const rr=db.collection('rolls').doc(),rd={fab,color:x.color,lot:'Phát sinh',n:1,len:x.q,left:0,cost,unit:f.unit||'m',src:ref.id,at};upd[rr.id]={...rd,left:x.q};W.push(rr.set({...rd,left:x.q}));L.push({fab,color:x.color,roll:rr.id,from:0,to:x.q,cost})}}
 else{for(const x of it){let rest=x.q;const rs=[...bulksOf(fab,x.color),...rollsOf(fab,x.color)];for(const r of rs){if(rest<=EPS)break;const tk=Math.min(rest,r.left),to=r2(r.left-tk);L.push({fab,color:x.color,roll:r.id,from:r.left,to,cost:+r.cost||0});const r0=RL[r.id];upd[r.id]={...r0,left:to};W.push(db.doc('rolls/'+r.id).set({...stripId(r0),left:to}));rest=r2(rest-tk)}}}
 const amt=Math.round(L.reduce((a,l)=>a+(l.to-l.from)*l.cost,0)),diff=dir==='+'?t:-t;
 const mv={type:'adj',no:slipNo('K',at),lines:L,kk:{reason:lab,diff,amt},note:'Sửa số lượng tồn kho '+(dir==='+'?'tăng ':'giảm ')+qf(t)+' '+u+' · '+lab,total:0,at,by:myName,qa:1,...(ob?{ob:1}:{})};W.push(ref.set(mv));
 await Promise.all(W);Object.assign(RL,upd);if(nf)F[fab]=nf;upd1(MV,{...mv,id:ref.id},1);logIt('adj',(dir==='+'?'Tăng ':'Giảm ')+'tồn kho '+f.code+' · '+it.map(x=>(x.color||'không màu')+' '+qf(x.q)).join(', ')+' '+u+' · '+lab,ref.id);
 return (dir==='+'?'Đã tăng ':'Đã giảm ')+qf(t)+' '+u+(ob?', vốn ban đầu '+(amt<0?'−':'+')+money(Math.abs(amt)):(dir==='+'?', ghi dư khi kiểm kê ':', ghi hao hụt ')+money(Math.abs(amt)))}
function renderFund(){const w=$('#rcapw');if(!w)return;w.hidden=!R('r_view');if(w.hidden)return;const seeC=R('k_cost'),all=repAll(),F0=repAt(()=>{const f=fundBal();return{cash:f.cash,bank:f.bank}}),V=repAt(realCap),C=repAt(capInfo),G=repAt(capGap),go=all?goVal():0,cf=canFund(),wh=BRS.length?' · '+repName():'';V.gross+=go;V.net+=go;
 const noF=all?LOCS().filter(l=>atPlace(l.id,()=>fundMiss(fundBal()))!=null).map(l=>esc(l.name)):[],miss=all?(noF.length?' ở '+noF.join(', '):null):fundMiss(fundBal());
 $('#rfund').innerHTML=`<div class="rcd rtq" data-fq><span class="cdh">💰 TỒN QUỸ · tiền đang có${esc(wh)}</span><b class="${F0.cash+F0.bank<0?'neg':''}">${money(F0.cash+F0.bank)}</b><span class="cds"><span data-fac="cash"><small>💵 Tiền mặt</small><b>${money(F0.cash)}</b></span><span data-fac="bank"><small>🏦 Tài khoản</small><b>${money(F0.bank)}</b></span></span>${miss!=null?`<small class="cdn" data-fmiss>⚠ Chưa nhập số dư đầu${miss}: số này chỉ gồm tiền thu, chi trong app.${cf?' Bấm ô để nhập số tiền đang có ›':''}</small>`:cf?'<small class="cdn">Bấm ô tiền mặt hoặc tài khoản để bổ sung, rút ›</small>':''}</div>`;
 {const dd=G.d,k0=C.cash+C.bank+C.st,n0=C.kc-C.sc-C.xc,pc=C.tot>0?' ('+(dd<0?'−':'+')+Math.abs(Math.round(dd/C.tot*1000)/10).toLocaleString('vi-VN')+'%)':'';$('#rhero').hidden=!seeC;$('#rhero').innerHTML=seeC?`<div class="rcd rvo" data-obh><span class="cdh">🏁 VỐN BAN ĐẦU${esc(wh)} · chốt từ kỳ trước</span><b class="${C.tot<0?'neg':''}">${money(C.tot)}</b><span class="cds"><span><small>Tiền + hàng kỳ trước</small><b>${money(k0)}</b></span><span><small>Công nợ kỳ trước</small><b class="${n0<0?'neg':''}">${n0<0?'−':''}${money(Math.abs(n0))}</b></span></span><small class="cdn">${full||canFund()||canBulk()?'Bấm để xem chi tiết, nhập, bổ sung ›':'Bấm để xem chi tiết ›'}</small></div>
 <div class="rcd rvt" data-vtd><span class="cdh">📊 VỐN THỰC TẾ${esc(wh)} · tiền, hàng, khách nợ đang có</span><b>${money(V.gross)}</b><span class="cds"><span><small>Shop còn nợ NCC, chi phí${V.cp?', khách trả trước':''}</small><b class="neg">${money(V.sd+V.xd+V.cp)}</b></span><span><small>Sau khi trừ công nợ</small><b class="${V.net<0?'neg':''}">${money(V.net)}</b></span></span><small class="cdn">So với vốn ban đầu: <b class="${dd<0?'neg':'up'}">${dd<0?'📉 −':'📈 +'}${money(Math.abs(dd))}${pc}</b>${G.in||G.out?' (không tính hàng chuyển giữa các nơi)':''} · bấm để xem cách tính ›</small></div>`:''}
 $('#rvtd').hidden=!seeC;$('#rvt').innerHTML=seeC?`<table class="pl"><tbody>
  <tr><td>Hàng trong kho, theo giá vốn</td><td class="r">${money(V.sv)}</td></tr>
  ${go?`<tr><td>Cộng hàng đang chuyển giữa các nơi, theo giá vốn</td><td class="r">+${money(go)}</td></tr>`:''}
  <tr><td>Cộng khách đang nợ shop</td><td class="r">+${money(V.kd)}</td></tr>
  ${V.ap?`<tr><td>Cộng tiền shop trả trước NCC, chi phí (hàng, dịch vụ chưa về)</td><td class="r">+${money(V.ap)}</td></tr>`:''}
  <tr><td>Cộng tiền mặt đang có</td><td class="r">+${money(V.cash)}</td></tr>
  <tr><td>Cộng tiền tài khoản</td><td class="r">+${money(V.bank)}</td></tr>
  <tr class="t"><td>Vốn thực tế chưa trừ công nợ</td><td class="r">${money(V.gross)}</td></tr>
  <tr class="sub"><td>Trừ shop đang nợ nhà cung cấp</td><td class="r">−${money(V.sd)}</td></tr>
  <tr class="sub"><td>Trừ shop đang nợ chi phí (vận chuyển, hoa hồng, khác)</td><td class="r">−${money(V.xd)}</td></tr>
  ${V.cp?`<tr class="sub"><td>Trừ tiền khách trả trước, đặt cọc</td><td class="r">−${money(V.cp)}</td></tr>`:''}
  <tr class="t big"><td>Vốn thực tế sau khi trừ công nợ</td><td class="r ${V.net<0?'neg':'pos'}">${money(V.net)}</td></tr>
  ${!all&&(G.in||G.out)?`<tr class="sub"><td>Trừ vốn ban đầu</td><td class="r">−${money(C.tot)}</td></tr>${G.in?`<tr class="sub"><td>Trừ hàng nhận từ nơi khác, theo giá vốn</td><td class="r">−${money(G.in)}</td></tr>`:''}${G.out?`<tr class="sub"><td>Cộng lại hàng chuyển đi nơi khác, theo giá vốn</td><td class="r">+${money(G.out)}</td></tr>`:''}<tr class="t big"><td>${G.d<0?'Giảm':'Tăng'} so với vốn ban đầu</td><td class="r ${G.d<0?'neg':'pos'}">${money(G.d)}</td></tr>`:''}${(D=>D.tot?`<tr class="sub"><td>Để biết: Chủ đã rút khỏi shop từ trước đến nay (${dwList(D).map(([k,v])=>dwName(k)+' '+money(v)).join(', ')}). Đã nằm trong số ở trên, không trừ thêm</td><td class="r">${money(D.tot)}</td></tr>`:'')(repAt(drawSum))}</tbody></table>
  <div class="hint" style="margin:4px 2px 8px">Tính theo số liệu hiện tại, không theo thời gian chọn bên dưới. NCC tính theo tệ thì trừ theo sổ tiền Việt.${miss!=null?` Chưa nhập số dư đầu${miss} nên quỹ chỉ gồm tiền thu, chi trong app: bấm ô 💵 hoặc 🏦 ở trên để nhập.`:''}</div>`:'';
 $('#rfundb').innerHTML=cf?`<button class="btn g s" data-fadd>💵 Bổ sung, rút, đặt lại quỹ</button><button class="btn g s" data-fhist>Lịch sử quỹ</button>`:'';
 $('#rcapd').hidden=!seeC;
 $('#rcaps').innerHTML=seeC?` · <b class="${C.tot<0?'neg':''}">${money(C.tot)}</b>`:'';
 $('#rcap').innerHTML=seeC?`<table class="pl"><tbody>
  <tr><td>Tiền mặt kỳ trước${C.cash?'':' (chưa nhập)'}</td><td class="r">${money(C.cash)}</td></tr>
  <tr><td>Cộng tiền tài khoản kỳ trước${C.bank?'':' (chưa nhập)'}</td><td class="r">+${money(C.bank)}</td></tr>
  <tr><td>Cộng hàng tồn kho kỳ trước, theo giá vốn (${C.n} phiếu DK${C.adj?', gồm điều chỉnh '+(C.adj<0?'−':'+')+money(Math.abs(C.adj)):''})</td><td class="r">+${money(C.st)}</td></tr>
  <tr><td>Cộng khách nợ đầu kỳ (${C.nk} khách)</td><td class="r">+${money(C.kc)}</td></tr>
  <tr class="sub"><td>Trừ nợ nhà cung cấp đầu kỳ (${C.ns} NCC)</td><td class="r">−${money(C.sc)}</td></tr>
  <tr class="sub"><td>Trừ chi phí còn nợ đầu kỳ (${C.nx} người)</td><td class="r">−${money(C.xc)}</td></tr>
  <tr class="t big"><td>Vốn ban đầu${wh}</td><td class="r ${C.tot<0?'neg':'pos'}">${money(C.tot)}</td></tr></tbody></table>
  <div class="hint" style="margin:4px 2px 8px">Số này giữ nguyên, chỉ đổi khi bạn sửa hoặc bổ sung số dư kỳ trước (tiền mặt, tài khoản, hàng tồn kỳ trước, nợ kỳ trước), hoặc sửa số lượng tồn kho và chọn lý do “tồn kho đầu kỳ”. Không theo thời gian chọn bên dưới.</div><button class="btn g s" data-obh>📥 Nhập, bổ sung số dư kỳ trước</button>`:''}
/* CR-026: lý do rút tiền khỏi quỹ */
const DWHY={self:'Chi tiêu cá nhân',profit:'Chủ lấy lãi',ext:'Việc chung ngoài shop',debt:'Trả nợ riêng',lend:'Cho mượn',other:'Khác'},dwName=k=>DWHY[k]||'Chưa ghi lý do',dwList=D=>Object.entries(D.by).sort((a,b)=>b[1]-a[1]);
function fundForm(acc0,mode0){if(!canFund())return toast('Bạn chưa được cấp quyền thu chi');const F0=fundBal();let acc=acc0||'cash',mode=mode0||(F0.t0[acc]!=null?'add':'set');
 const draw=()=>{const cur=F0[acc];$('#fu-b').innerHTML=`<div class="seg" style="margin:0 0 8px">${Object.entries(FACC).map(([k,l])=>`<button data-acc="${k}" class="${k===acc?'on':''}">${k==='cash'?'💵 ':'🏦 '}${l}</button>`).join('')}</div>
  <div class="note" style="margin:0 0 8px">${FACC[acc]} theo app đang có <b>${money(cur)}</b>${F0.t0[acc]!=null?'':'. Chưa nhập số dư đầu: chọn <b>Đặt lại theo số thực tế</b>, gõ số tiền đang có. Từ lúc này app tự cộng tiền thu, trừ tiền chi.'}</div>
  <div class="seg" style="margin:0 0 8px"><button data-md="add" class="${mode==='add'?'on':''}">+ Bổ sung vào quỹ</button><button data-md="out" class="${mode==='out'?'on':''}">− Rút ra</button><button data-md="set" class="${mode==='set'?'on':''}">Đặt lại theo số thực tế</button></div>
  <label class="f" for="fu-a">${mode==='set'?'Số tiền '+FACC[acc].toLowerCase()+' thực tế đang có (đ)':mode==='add'?'Số tiền bổ sung (đ)':'Số tiền rút ra (đ)'}</label><input id="fu-a" class="in big" inputmode="numeric" placeholder="VD: 25tr hoặc 25.000.000">
  ${mode==='out'?`<label class="f" for="fu-why">Lý do rút</label><select id="fu-why" class="in"><option value="">— Chọn lý do —</option>${Object.entries(DWHY).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>`:''}
  <label class="f" for="fu-n">Ghi chú</label><input id="fu-n" class="in" placeholder="${mode==='add'?'VD: chủ shop góp thêm vốn':mode==='out'?'VD: đóng học phí cho con':'VD: đếm két cuối ngày'}">`};
 sheet(`<h2>Tồn quỹ${BRS.length?' · '+esc(brName(BR)):''}</h2><div id="fu-b"></div><div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu</button><button class="btn back" data-x>Quay lại</button></div>`);draw();setTimeout(()=>$('#fu-a')?.focus(),50);
 $('#sh').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();$('#sh [data-sv]')?.click()}};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.acc){acc=d.acc;return draw()}if(d.md){mode=d.md;return draw()}if('x' in d){sheetDirty=false;close();return later(render)}
  if(!('sv' in d)||!need())return;const raw=$('#fu-a').value.trim(),v=mon(raw);if(!raw||(mode!=='set'&&!(v>0))||v<0)return toast('Gõ số tiền');const why=mode==='out'?$('#fu-why').value:'';if(mode==='out'&&!why)return toast('Chọn lý do rút tiền');if(why==='other'&&!$('#fu-n').value.trim())return toast('Lý do Khác thì gõ ghi chú rút để làm gì');
  const cur=fundBal(),had=cur.t0[acc]!=null;const amt=mode==='set'?v-cur[acc]:mode==='add'?v:-v;if(mode==='set'&&had&&Math.abs(amt)<1){close();return toast('Số thực tế khớp với sổ, không cần sửa')}
  const at=Date.now(),rec={acc,amount:Math.round(amt),kind:mode,note:$('#fu-n').value.trim()||(mode==='set'?(had?'Đặt lại theo số thực tế '+money(v):'Số dư ban đầu'):mode==='add'?'Bổ sung quỹ':'Rút quỹ'),at,by:myName,...(mode==='set'?{to:v}:{}),...(why?{why}:{})};
  busy(b,true);try{const ref=db.collection('funds').doc();await ref.set(rec);upd1(FU,{...rec,br:BR,id:ref.id});logIt('fund',FACC[acc]+': '+(why?dwName(why)+' · ':'')+rec.note+' · '+(amt>=0?'+':'−')+money(Math.abs(amt)),ref.id);sheetDirty=false;close();toast(FACC[acc]+' còn '+money(fundBal()[acc]));later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
/* quỹ nào còn thiếu số dư đầu: cả hai → '', một bên đang có tiền → tên bên đó, không thiếu → null */
function fundMiss(F0){const L=['cash','bank'].filter(a=>F0.t0[a]==null);return L.length===2?'':L.length&&F0[L[0]]?' '+FACC[L[0]].toLowerCase():null}
function fundName({k,x}){const no=MV.find(m=>m.id===x.move)?.no,nt=x.note&&!(no&&x.note.includes(no))?' · '+x.note:'';if(k==='fu')return x.kind==='out'&&x.why?dwName(x.why)+(x.note&&x.note!=='Rút quỹ'?' · '+x.note:''):x.note||'';if(k==='ex')return (isCost(x)?'Chi phí: '+(ECAT[x.cat]||'khác'):ECAT[x.cat])+nt;
 return (x.hold?(x.dir==='in'?'Tiền cọc ':'Trả cọc '):x.dir==='in'?'Thu ':'Trả ')+pName(x.partner)+(no?' · phiếu '+no:'')+nt}
function fundHist(n=100){const A=fundLines().sort((a,b)=>b.at-a.at||(b.k==='fu')-(a.k==='fu')),L=A.slice(0,n),F0=fundBal(),miss=fundMiss(F0);
 sheet(`<h2>Lịch sử quỹ${BRS.length?' · '+esc(brName(BR)):''}</h2><p class="hint">Tiền mặt <b>${money(F0.cash)}</b> · tài khoản <b>${money(F0.bank)}</b>. Gồm tiền thu, chi từ phiếu và các lần nhập, bổ sung, rút quỹ.${miss!=null?` Chưa nhập số dư đầu${miss}.`:''}</p>
 ${(D=>D.tot?`<div class="note"><b>Đã rút theo lý do</b> (từ trước đến nay)${dwList(D).map(([k,v])=>`<div class="row" style="justify-content:space-between;margin:2px 0"><span>${dwName(k)}</span><b>${money(v)}</b></div>`).join('')}<div class="row" style="justify-content:space-between;margin:4px 0 0"><span>Tổng</span><b>${money(D.tot)}</b></div></div>`:'')(drawSum())}
 ${L.map(l=>{const x=l.x;return `<div class="fur"${l.on?'':' style="opacity:.6"'}><div><b>${esc(fundName(l))}</b><small style="display:block;color:var(--mut)">${FACC[l.acc]} · ${when(l.at)}${x.by?' · '+esc(x.by):''}${l.on?'':' · trước lúc nhập số dư, không cộng vào quỹ'}</small></div><b style="color:${l.v<0?'#dc2626':'#15803d'}">${l.v<0?'−':'+'}${money(Math.abs(l.v))}</b>${full&&l.k==='fu'?`<button class="ib sm" data-fdel="${esc(x.id)}" aria-label="Xóa dòng">✕</button>`:'<span></span>'}</div>`}).join('')||'<div class="hint">Chưa có.</div>'}
 ${A.length>n?`<button class="btn g s" data-fmore style="margin-top:10px">Xem thêm ${A.length-n} dòng cũ hơn</button>`:''}
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset){close();return later(render)}if('fmore' in b.dataset)return fundHist(n+300);const id=b.dataset.fdel;if(!id)return;const x=FU.find(y=>y.id===id);if(!x)return;
  if(!await gate('Xóa dòng quỹ <b>'+esc(x.note||'')+'</b> ('+money(x.amount)+')?'+clNote(x.at),'Xóa'))return;try{await db.doc('funds/'+id).delete();FU=FU.filter(y=>y.id!==id);RAW.FU=RAW.FU.filter(y=>y.id!==id);logIt('fund','Xóa dòng quỹ: '+(x.note||'')+' · '+money(x.amount),id);fundHist()}catch(er){toast('Chưa xóa được: '+wErr(er))}}}
$('#rcapw').onclick=e=>{if(e.target.closest('[data-vtd]')){const d=$('#rvtd');d.open=true;return d.scrollIntoView&&d.scrollIntoView({behavior:'smooth',block:'start'})}
 if(e.target.closest('[data-ob]'))e.preventDefault();else if(!e.target.closest('[data-obh],[data-fadd],[data-fhist]')&&!(canFund()&&e.target.closest('[data-fq]')))return;atOne(()=>rcapGo(e))};
function rcapGo(e){if(e.target.closest('[data-obh]'))return obHub();if(e.target.closest('[data-fq]')&&!e.target.closest('[data-fac]')){if(!canFund())return;return fundLines().length?fundHist():fundForm()}if(e.target.closest('[data-ob]'))return obView();const t=e.target.closest('[data-fac]');if(t)return canFund()?fundForm(t.dataset.fac):null;if(e.target.closest('[data-fadd]'))return fundForm();if(e.target.closest('[data-fhist]'))return fundHist()}
let EP='month',FIXB=false;/* đang ghi chi phí cố định: màn vẽ lại giữa chừng nút vẫn khóa */
/* nhắc ghi chi phí cố định của tháng, hiện ở Chi phí cửa hàng và Thu chi */
function fixNote(){const miss=fixMissing();return R('e_edit')&&miss.length?`<div class="note">Tháng ${new Date().getMonth()+1} chưa ghi chi phí cố định: ${miss.map(x=>esc(x.name||ECAT[x.cat])+' '+money(x.amount)).join(', ')}. <button class="btn s" data-fixgo style="margin-top:6px"${FIXB?' disabled':''}>Ghi ${miss.length} khoản, tổng ${money(miss.reduce((a,x)=>a+(+x.amount||0),0))}</button> <button class="btn g s" data-fixgo="no" style="margin-top:6px"${FIXB?' disabled':''}>Ghi, chưa trả</button></div>`:''}
function renderCost(){perSeg($('#eper'),EP,p=>{EP=p;renderCost()});const [a,z]=rng(EP);const inR=t=>t>=a&&t<z;const P=pnl(a,z);
 const ft=fixTot(),nL=EX.filter(e=>inR(e.at)&&isCost(e)).length;
 $('#ekp').innerHTML=`<div class="${P.exT?'bad':''}"><b>${money(P.exT)}</b><span>tổng chi phí (${nL} khoản)</span></div><div><b>${money(ft)}</b><span>chi phí cố định mỗi tháng</span></div>${P.inv?`<div><b>${money(P.inv)}</b><span>chi đầu tư (không tính vào chi phí)</span></div>`:''}${exDue()>0?`<div class="bad"><b>${money(exDue())}</b><span>chi phí chưa trả</span></div>`:''}`;
 $('#eadd').hidden=$('#efix').hidden=$('#esal').hidden=!R('e_edit');
 $('#efixn').innerHTML=fixNote();
 const ce=Object.entries(P.ex).sort((x,y)=>y[1]-x[1]),me=ce[0]?.[1]||1;
 $('#ecat').innerHTML=ce.map(([k,v])=>`<div class="b"><span>${esc(ECAT[k]||k)}</span><b>${money(v)}</b><i style="width:${Math.max(2,v/me*100)}%"></i></div>`).join('')+(ce.length?`<div class="b"><span><b>Tổng chi phí</b></span><b>${money(P.exT)}</b></div>`:'');
 const L=exLoc(a,z);$('#exf').innerHTML=exLocH();
 $('#elist').innerHTML=L.length?L.slice(0,60).map(exRow).join('')+(L.length>60?`<div class="hint">… và ${L.length-60} khoản nữa</div>`:''):`<div class="hint">${EXRONG[EXF]}</div>`;
}
function renderReport(){perSeg($('#rper'),RP,p=>{RP=p;renderReport()});try{renderFund()}catch(er){console.error(er)}const [a,z]=rng(RP);try{renderAll(a,z)}catch(er){console.error(er)}const P=repAt(()=>pnlR(a,z)),seeC=R('k_cost')&&R('r_view');
 const pc=(v,b)=>b>0&&Math.abs(v/b)<=1?` <small>${Math.round(v/b*100)}%</small>`:'';const cl=v=>v>=0?'pos':'neg';
 $('#rpl').innerHTML=!R('r_view')?'':seeC?`${window.kpLg?.nhac?window.kpLg.nhac(a,z-1,[BR]):''}<table class="pl"><tbody>
  <tr><td>Tiền bán vải (${P.nOut} phiếu)</td><td class="r">${money(P.sales)}</td></tr>
  ${P.disc?`<tr class="sub"><td>Trừ chiết khấu, bớt cho khách</td><td class="r">−${money(P.disc)}</td></tr>`:''}
  ${P.retv?`<tr class="sub"><td>Trừ hàng khách trả lại</td><td class="r">−${money(P.retv)}</td></tr>`:''}
  <tr class="t"><td>Doanh thu thuần</td><td class="r">${money(P.rev)}</td></tr>
  <tr class="sub"><td>Giá vốn vải đã bán (theo đúng giá từng lô nhập, gồm cước)</td><td class="r">−${money(P.cogs)}</td></tr>
  ${P.lq.n?`<tr class="sub"><td>Trong đó thanh lý (${P.lq.n} phiếu): thu ${money(P.lq.rev)}, vốn ${money(P.lq.cost)}</td><td class="r neg">${money(P.lq.rev-P.lq.cost)}</td></tr>`:''}
  <tr class="t"><td>Lãi gộp</td><td class="r ${cl(P.gp)}">${money(P.gp)}${pc(P.gp,P.rev)}</td></tr>
  ${P.sLoss?`<tr class="sub"><td>Hao hụt khi bán (cây đo thiếu so với sổ)</td><td class="r">−${money(P.sLoss)}</td></tr>`:''}${P.sGain?`<tr class="sub"><td>Lợi nhuận phát sinh do dư vải (cây đo dư so với sổ)</td><td class="r pos">+${money(P.sGain)}</td></tr>`:''}
  ${Math.abs(P.loss)>=1?`<tr class="sub"><td>${P.loss>0?'Hao hụt':'Dư'} khi kiểm kê</td><td class="r">${P.loss>0?'−':'+'}${money(Math.abs(Math.round(P.loss)))}</td></tr>`:''}
  ${Object.entries(ECAT).filter(([k])=>P.ex[k]).map(([k,l])=>`<tr class="sub"><td>${l}</td><td class="r">−${money(P.ex[k])}</td></tr>`).join('')}
  ${P.exT?'':'<tr class="sub"><td>Chưa ghi chi phí nào trong khoảng này</td><td class="r">0 đ</td></tr>'}
  ${P.oi?`<tr class="sub"><td>Thu khác (không phải tiền bán vải)</td><td class="r pos">+${money(P.oi)}</td></tr>`:''}
  <tr class="t big"><td>Lợi nhuận ròng</td><td class="r ${cl(P.np)}">${money(Math.round(P.np))}${pc(P.np,P.rev)}</td></tr>
  ${P.inv?`<tr class="sub"><td>Chi đầu tư trong kỳ: đã trừ vào quỹ và vốn thực tế, không trừ vào lợi nhuận</td><td class="r">${money(P.inv)}</td></tr>`:''}</tbody></table>
  ${P.sd.length?`<details class="sdb"><summary>📏 Chênh lệch số mét khi bán: ${P.sd.length} cây · thiếu ${money(P.sLoss)} · dư ${money(P.sGain)}</summary><p class="hint">Cây bán nguyên cây nhưng đo thực tế khác số ghi trong sổ lúc nhập. Tiền chênh = số mét chênh × giá vốn của cây.</p><table class="it"><thead><tr><th>Ngày, phiếu</th><th>Vải, cây</th><th class="r">Sổ → thực tế</th><th class="r">Tiền</th></tr></thead><tbody>${P.sd.sort((x,y)=>y.at-x.at).map(x=>{const r=RAW.RL[x.roll],u=un(F[x.fab]);return `<tr><td>${fdate(x.at)}<small>${esc(x.no)}${repAll()?' · '+esc(brName(x.br)):''}</small></td><td><b>${esc(F[x.fab]?.code||'')}</b> ${esc(x.color||'')}<small>${r?esc(rollLab(r)):''}</small></td><td class="r">${qf(x.book)} → ${qf(x.act)} ${u}<small style="color:${x.act<x.book?'#dc2626':'#15803d'}">${x.act<x.book?'thiếu ':'dư +'}${qf(r2(Math.abs(x.act-x.book)))} ${u}</small></td><td class="r ${x.v<0?'neg':'pos'}">${x.v<0?'−':'+'}${money(Math.abs(x.v))}</td></tr>`}).join('')}</tbody></table></details>`:''}`
  :`<div class="kp"><div><b>${money(P.rev)}</b><span>doanh thu thuần (${P.nOut} phiếu bán)</span></div></div>`;
 // hòa vốn
 const ft=repAt(fixTot),M=repAt(()=>pnl(...rng('month'))),L0=repAt(()=>pnl(0,Infinity));const mr=M.rev>0?M.gp/M.rev:L0.rev>0?L0.gp/L0.rev:0;
 $('#rbe').innerHTML=!seeC?'<div class="hint">Cần quyền xem giá vốn.</div>':!ft?`<div class="hint">Vào <b>Khách, công nợ</b> → <b>🧾 Chi phí cửa hàng</b> → <b>Chi phí cố định</b> để khai báo tiền thuê, lương nhân viên… máy sẽ tính mỗi tháng cần bán bao nhiêu để hòa vốn.</div>`
  :mr<=0?`<div class="hint">Chi phí cố định ${money(ft)}/tháng. Cần có bán hàng để tính tỷ lệ lãi gộp.</div>`
  :(()=>{const need=Math.round(ft/mr),pct=Math.min(100,M.rev/need*100),dim=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();
   return `<div class="kp"><div><b>${money(ft)}</b><span>chi phí cố định mỗi tháng</span></div><div><b>${Math.round(mr*100)}%</b><span>tỷ lệ lãi gộp ${M.rev>0?'tháng này':'từ trước tới nay'}</span></div><div><b>${money(need)}</b><span>doanh thu cần mỗi tháng để hòa vốn (≈ ${money(Math.round(need/dim))}/ngày)</span></div></div>
   <div class="hint" style="margin:0">Tháng này đã bán <b>${money(M.rev)}</b>, đạt <b>${Math.round(M.rev/need*100)}%</b> mức hòa vốn${M.rev>=need?' 🎉 đã có lãi sau chi phí cố định':''}.</div><div class="bebar"><i style="width:${pct}%"></i></div>`})();
 // dòng tiền
 const {cin,sout,rout,cash,tr,exPaid,oi,inv}=repAt(()=>cashFlow(a,z));
 const net=cin+oi-sout-rout-exPaid-inv;
 $('#rkp').innerHTML=`<div><b>${money(cin)}</b><span>tiền khách trả (mặt ${money(cash)}, CK ${money(tr)})</span></div><div><b>${money(sout)}</b><span>trả nhà cung cấp</span></div>${rout?`<div><b>${money(rout)}</b><span>hoàn tiền khách</span></div>`:''}<div><b>${money(exPaid)}</b><span>chi phí đã trả${P.exT!==exPaid?' (phát sinh '+money(P.exT)+')':''}</span></div>${inv?`<div><b>${money(inv)}</b><span>chi đầu tư đã trả</span></div>`:''}${oi?`<div><b>${money(oi)}</b><span>thu khác</span></div>`:''}<div class="${net<0?'bad':''}"><b>${money(net)}</b><span>tiền ròng thu về trong kỳ</span></div><div><b>${money(P.buy)}</b><span>tiền hàng nhập vào (cả phần còn nợ)</span></div><div><b>${Object.entries(P.q).filter(([,v])=>Math.abs(v)>EPS).map(([u,v])=>qf(v)+' '+u).join(' · ')||0}</b><span>số vải đã bán</span></div>`;
 const tf=Object.entries(P.byF).sort((x,y)=>y[1].amt-x[1].amt).slice(0,10),mx=tf[0]?.[1].amt||1;
 $('#rtop').innerHTML=tf.map(([id,x])=>`<div class="b"><span><b>${esc(fabName(id))}</b> · ${qf(x.q)} ${un(F[id])}${seeC?` · lãi <b>${money(Math.round(x.amt-x.cost))}</b>${x.amt?' ('+Math.round((x.amt-x.cost)/x.amt*100)+'%)':''}`:''}</span><b>${money(x.amt)}</b><i style="width:${Math.max(2,x.amt/mx*100)}%"></i></div>`).join('')||'<div class="hint">Chưa bán gì trong khoảng này.</div>';
 const tc=Object.entries(P.byC).sort((x,y)=>y[1]-x[1]).slice(0,10),mc=tc[0]?.[1]||1;
 $('#rcus').innerHTML=tc.map(([id,v])=>`<div class="b"><span>${esc(RAW.PA[id]?.name||'Khách lẻ')}${id&&repAll()&&RAW.PA[id]?' · '+esc(brName(brOf(RAW.PA[id]))):''}</span><b>${money(v)}</b><i style="width:${Math.max(2,v/mc*100)}%"></i></div>`).join('')||'<div class="hint">Chưa có.</div>';
 const {kd,nk,sd,xd,cny,cnyV}=repAt(debtSum),sv=repAt(()=>realCap().sv)+(repAll()?goVal():0);
 $('#rdebt').innerHTML=`<div data-dk="customer" class="${kd?'bad':''}"><b>${money(kd)}</b><span>khách đang nợ shop (${nk} khách)</span></div><div data-dk="supplier"><b>${money(sd)}</b><span>shop đang nợ nhà cung cấp</span>${cny>0?`<span class="cyl">trong đó NCC tính theo tệ: ${cnyF(cny)} · ${money(cnyV)}</span>`:''}</div>${xd?`<div data-dk="service"><b>${money(xd)}</b><span>shop đang nợ phí vận chuyển, hoa hồng${repAt(exDue)>0?', chi phí chưa trả':''}</span></div>`:''}${seeC?`<div><b>${money(Math.round(sv))}</b><span>vốn đang nằm trong kho${repAll()?', gồm hàng đang chuyển':''}</span></div>`:''}`;
 $('#rxp').hidden=!R('r_view');for(const id of ['rtop','rcus','rdebt','rbe','rkp'])$('#'+id).closest('.rsec').hidden=!R('r_view');$('#rpl').closest('.rsec').hidden=!R('r_view');
 $('#rpk').hidden=!seeC;$('#rpk').innerHTML=seeC?`<div><b>${money(P.rev)}</b><span>Doanh thu thuần · ${P.nOut} phiếu bán</span></div><div class="${P.gp<0?'bad':''}"><b>${money(P.gp)}</b><span>Lãi gộp${P.rev>0?' · '+Math.round(P.gp/P.rev*100)+'%':''}</span></div><div><b>${money(P.exT)}</b><span>Chi phí trong kỳ</span></div><div class="${P.np<0?'bad':'ok'}"><b>${money(Math.round(P.np))}</b><span>Lợi nhuận ròng${P.rev>0?' · '+Math.round(P.np/P.rev*100)+'%':''}</span></div>`:''}
$('#rdebt').onclick=e=>{const t=e.target.closest('[data-dk]');if(t)atOne(()=>debtList(t.dataset.dk,false,''))};
$('#eadd').onclick=()=>expForm();$('#esal').onclick=()=>salOpen();
$('#exf').onclick=e=>{const b=e.target.closest('[data-exf]');if(b){EXF=b.dataset.exf;renderCost()}};
$('#rxp').onclick=()=>xpAsk('báo cáo kinh doanh',reportSpec);
$('#rdocs').onclick=()=>atOne(docsView);
$('#rclose').onclick=()=>R('p_pay')||R('r_view')?atOne(()=>closeDay()):toast('Bạn chưa được cấp quyền chốt sổ');
/* CR-027: nút nhanh ở trang chủ */
$('#hq').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;const q=b.dataset.q;if(q==='close')return R('p_pay')||R('r_view')?closeDay():toast('Bạn chưa được cấp quyền chốt sổ');if(q==='rs')return rsForm('');if(q==='ret'){show('nhap');$('#nmode [data-m="ret"]')?.click()}};
$('#dlog').onclick=()=>R('d_cancel')||R('r_view')?logView():toast('Bạn chưa được cấp quyền xem nhật ký');
$('#efix').onclick=()=>fixForm();
$('#elist').onclick=e=>{const p=e.target.closest('[data-exp]'),n=e.target.closest('[data-exn]');if(p)return payExp(p.dataset.exp);if(n)return payForm(n.dataset.exn,'out');const r=e.target.closest('[data-ex]');if(r&&R('e_edit'))expForm(r.dataset.ex)};
$('#efixn').onclick=$('#tcfix').onclick=async e=>{const b=e.target.closest('[data-fixgo]');if(!b||FIXB||!need())return;const miss=fixMissing();if(!miss.length)return;if(miss.some(x=>x.cat==='salary')&&!await stAdvAsk())return;if(FIXB)return;FIXB=b.disabled=true;const at=Date.now(),m=ym(at),br=BR,no=b.dataset.fixgo==='no';
 try{const W=miss.map(x=>({/* mã cố định theo tháng, khoản, nơi: hai máy cùng bấm chỉ ghi một lần (LT-012) */ref:(k=>RAW.EX.some(e=>e.id===k)?db.collection('expenses').doc():db.doc('expenses/'+k))('cd-'+m+'-'+String(x.key).replace(/[^\w-]/g,'_')+(br?'-'+br:'')),d:{cat:x.cat||'other',amount:+x.amount||0,method:'cash',note:x.name||ECAT[x.cat]||'',fixed:x.key,month:m,at,by:myName,...(no?{paid:false}:{})}}));
  await Promise.all(W.map(w=>w.ref.set(w.d)));FIXB=false;if(BR===br)for(const w of W)upd1(EX,{...w.d,...(br?{br}:{}),id:w.ref.id});
  toast('Đã ghi '+miss.length+' khoản chi phí tháng '+(new Date().getMonth()+1)+(no?', chưa trả':''));render()}catch(er){FIXB=false;render();toast('Chưa lưu được: '+wErr(er))}};