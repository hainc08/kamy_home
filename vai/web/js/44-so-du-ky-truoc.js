/* ================= SỐ DƯ KỲ TRƯỚC, VỐN BAN ĐẦU ================= */
function cash0Form(back){if(!canFund())return toast('Bạn chưa được cấp quyền thu chi');const C0=cash0(),F0=fundBal(),wh=BRS.length?' · '+esc(brName(BR)):'';const today=ymd(Date.now()),noT=['cash','bank'].filter(a=>F0.t0[a]==null),first=Math.min(Date.now(),...fundLines().filter(l=>noT.includes(l.acc)).map(l=>l.at));
 /* mốc không được rơi sau tiền dư đã nhập trước đó (bản cũ, chưa có cờ moc): phần chênh phải cộng vào số cũ */
 const open0=a=>Math.min(...FU.filter(x=>fAcc(x)===a&&isOpenFU(x)).map(x=>+x.at||0));
 sheet(`<h2>💵 Tiền dư kỳ trước${wh}</h2><p class="hint" style="margin:4px 0 10px">Số tiền mặt và tiền trong tài khoản còn lại từ kỳ trước, lúc bắt đầu dùng app. Số này được cộng vào <b>Vốn ban đầu</b> và làm số dư đầu của tồn quỹ.</p>
 <label class="f" for="c0-c">💵 Tiền mặt kỳ trước (đ)</label><input id="c0-c" class="in big" inputmode="numeric" value="${C0.cash?C0.cash.toLocaleString('vi-VN'):''}" placeholder="VD: 15tr">
 <label class="f" for="c0-b">🏦 Tiền tài khoản kỳ trước (đ)</label><input id="c0-b" class="in big" inputmode="numeric" value="${C0.bank?C0.bank.toLocaleString('vi-VN'):''}" placeholder="VD: 120tr">
 ${!noT.length?'':`<label class="f" for="c0-d">Ngày chốt số dư</label><input id="c0-d" class="in" type="date" value="${ymd(first)}" max="${today}"><p class="hint" style="margin:4px 0 0">Tiền khách trả, tiền chi từ ngày này trở đi được tự cộng, trừ vào quỹ.</p>`}
 ${C0.cash||C0.bank?'<p class="hint">Sửa số đã có cần mật mã. Quỹ hiện tại được cộng, trừ đúng phần chênh lệch.</p>':''}
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu</button><button class="btn back" data-x>Quay lại</button></div>`);setTimeout(()=>$('#c0-c')?.focus(),50);
 $('#sh').oninput=()=>{sheetDirty=true};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x' in d){sheetDirty=false;return back?back():(close(),later(render))}
  if(!('sv' in d)||!need())return;const rc=$('#c0-c').value.trim(),rb=$('#c0-b').value.trim(),vc=rc?mon(rc):0,vb=rb?mon(rb):0;if(vc<0||vb<0)return toast('Số tiền không hợp lệ');
  const dc=vc-C0.cash,db2=vb-C0.bank;if(Math.abs(dc)<1&&Math.abs(db2)<1){sheetDirty=false;return back?back():close()}
  if(((Math.abs(dc)>=1&&C0.cash)||(Math.abs(db2)>=1&&C0.bank))&&!await gate('Sửa tiền dư kỳ trước đã nhập? Vốn ban đầu và tồn quỹ đổi theo.','Sửa'))return;
  const dv=$('#c0-d')?.value,at0=dv?Math.min(Date.now(),new Date(dv+'T00:00').getTime()):0;
  const cu=noT.map(a=>Math.min(at0||Date.now(),open0(a))).find(clOld);if(cu!=null&&!await clGate(cu,'tiền dư'))return;
  busy(b,true);try{const W=[],R0=[];for(const [acc,dd,v] of [['cash',dc,vc],['bank',db2,vb]]){if(Math.abs(dd)<1)continue;const ref=db.collection('funds').doc(),rec={acc,amount:Math.round(dd),kind:'open',open:1,note:'Tiền dư kỳ trước',at:noT.includes(acc)&&at0?Math.min(at0,open0(acc)):Date.now(),by:myName,to:v,...(noT.includes(acc)?{moc:1}:{})};W.push(ref.set(rec));R0.push({...rec,br:BR,id:ref.id})}
   await Promise.all(W);for(const x of R0)upd1(FU,x);logIt('fund','Tiền dư kỳ trước: tiền mặt '+money(vc)+', tài khoản '+money(vb),'');sheetDirty=false;toast('Đã lưu tiền dư kỳ trước');back?back():close();later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
/* Màn gom mọi số dư kỳ trước: tiền mặt, tài khoản, hàng tồn, nợ khách, nợ NCC, chi phí còn nợ → Vốn ban đầu */
function obHub(){if(!(full||canFund()||canBulk()||R('p_pay')))return toast('Bạn chưa được cấp quyền nhập số dư kỳ trước');const C=capInfo(),wh=BRS.length?' · '+esc(brName(BR)):'',seeC=R('k_cost');
 const row=(ic,t,s,v,act,neg)=>`<button class="obr" ${act}><span class="obi">${ic}</span><span class="obt"><b>${t}</b><small>${s}</small></span><span class="obv${neg?' neg':''}">${seeC||!/st/.test(act)?(neg&&v?'−':'')+money(Math.abs(v)):''}</span><i>›</i></button>`;
 sheet(`<div class="dbtop"><h2>📥 Số dư kỳ trước${wh}</h2><button class="btn back s" data-x>Đóng</button></div>
 <p class="hint" style="margin:0 0 10px">Nhập những gì còn lại từ kỳ trước. Tất cả cộng lại thành <b>Vốn ban đầu</b>, số này giữ nguyên, chỉ đổi khi bạn sửa hoặc bổ sung ở đây. Bấm từng dòng để nhập, sửa, bổ sung.</p>
 <div class="obl">
 ${row('💵','Tiền mặt kỳ trước',C.cash?'đã nhập':'chưa nhập',C.cash,'data-oc',C.cash<0)}
 ${row('🏦','Tiền tài khoản kỳ trước',C.bank?'đã nhập':'chưa nhập',C.bank,'data-oc',C.bank<0)}
 ${row('📦','Hàng tồn kho kỳ trước',`${C.n} phiếu DK, theo giá vốn${C.adj?' (đã gồm phần điều chỉnh đầu kỳ)':''}`,C.st,'data-ost')}
 ${row('👥','Khách nợ kỳ trước',C.nk+' khách',C.kc,'data-oq="customer"')}
 ${row('🏭','Nợ nhà cung cấp kỳ trước',C.ns+' NCC',C.sc,'data-oq="supplier"',1)}
 ${row('🚚','Chi phí còn nợ kỳ trước',C.nx+' người',C.xc,'data-oq="service"',1)}
 </div>
 ${seeC?`<div class="obtot"><span>Vốn ban đầu${wh}</span><b class="${C.tot<0?'neg':''}">${money(C.tot)}</b><small>= tiền mặt + tài khoản + hàng tồn + khách nợ − nợ NCC − chi phí còn nợ</small></div>`:''}
 ${full?'<button class="btn g" data-oxl style="width:100%;margin-top:12px">📄 Nhập cả bảng bằng Excel</button>':''}`);
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,back=()=>obHub();if('x' in d)return close();
  if('oc' in d)return cash0Form(back);if(d.oq){if(!(full||R('p_pay')))return toast('Bạn chưa được cấp quyền nhập nợ đầu kỳ');return obQuick(d.oq,back)}if('oxl' in d)return obView();
  if('ost' in d)return obFabPick()}}
function obFabPick(){if(!canBulk())return toast('Bạn chưa có quyền nhập tồn kho');let q='';
 sheet(`<div class="dbtop"><h2>📦 Hàng tồn kỳ trước</h2><button class="btn back s" data-x>‹ Quay lại</button></div><p class="hint" style="margin:0 0 8px">Chọn mã vải để nhập tổng số mét/yard còn tồn từ kỳ trước của từng màu. Chưa có mã thì bấm <b>+ Mã vải mới</b>.</p>
 <div class="dlsrch"><input id="ofp-q" class="in" type="search" placeholder="🔍 Tìm mã vải, tên vải…" autocomplete="off"></div>${R('k_edit')||R('n_in')?'<button class="btn g s" data-fnew style="margin:8px 0">+ Mã vải mới</button>':''}<div id="ofp-l" class="dll"></div>`);
 const draw=()=>{const qq=norm(q);const L=Object.entries(F).filter(([,f])=>!f.off&&(!qq||norm((f.code||'')+' '+(f.name||'')).includes(qq))).sort((a,b)=>String(a[1].code).localeCompare(String(b[1].code),'vi',{numeric:true}));
  $('#ofp-l').innerHTML=L.slice(0,200).map(([id,f])=>{const bq=r2(recsOf(id).filter(r=>r.bulk).reduce((a,r)=>a+r.left,0)),u=un(f);return `<div class="dlr" data-fid="${esc(id)}">${avH(f.code)}<div class="dln"><b>${esc(f.code)} ${esc(f.name||'')}</b><small>${bq>EPS?'đang có tồn kỳ trước '+qf(bq)+' '+u:'chưa có tồn kỳ trước'}</small></div><span></span><i class="dlx">›</i></div>`}).join('')||'<div class="empty">Không có mã nào khớp.</div>'};draw();
 $('#sh').oninput=e=>{if(e.target.id==='ofp-q'){q=e.target.value;draw()}};
 $('#sh').onclick=e=>{const r=e.target.closest('[data-fid]');if(r)return bulkForm(r.dataset.fid,null,()=>obHub());const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return obHub();if('fnew' in b.dataset)return fabForm(null,id=>bulkForm(id,null,()=>obHub()))}}