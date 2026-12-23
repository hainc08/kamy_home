/* ================= MÃ DỪNG KINH DOANH (CR-017) ================= */
/* F[id].off = lúc dừng. Server giữ luật: chỉ dừng khi hết hàng mọi nơi, không xóa, không đổi mã đã phát sinh, hàng quay về thì tự bỏ off */
const offMsg=code=>'Mã '+code+' đã dừng kinh doanh. Mở lại ở ⚙ Cài đặt › Mã dừng kinh doanh.';
/* mã đã có cây vải, phiếu, phần giữ hàng ở bất kỳ nơi nào, kể cả phiếu đã hủy: khóa ô mã. Giống fabUsed trong server/quyen.mjs */
function fabUsed(id){const on=x=>(x?.lines||[]).some(l=>l.fab===id);return Object.values(RAW.RL).some(r=>r.fab===id)||RAW.MV.some(on)||Object.values(RAW.H).some(on)||Object.values(RAW.DL).some(on)||VO.some(v=>on(v.m))}
/* còn hàng ở đâu, mỗi nơi một dòng; rỗng = dừng được. Giống fabBusy trong server/quyen.mjs */
function offWhy(id){const u=un(F[id]),A={},G={},add=(o,b,q)=>{o[b]=(o[b]||0)+q},out=[];let go=0;
 for(const r of Object.values(RAW.RL))if(r.fab===id&&r.left>EPS)add(A,brOf(r),r.left);
 for(const m of RAW.MV)if(trGoing(m))for(const l of m.lines||[])if(l.fab===id)go+=(l.cuts||[]).reduce((a,c)=>a+(+c.qty||0),0)||+l.qty||0;
 for(const h of Object.values(RAW.H))if(h.status==='open')for(const l of h.lines||[])if(l.fab===id)add(G,brOf(h),+l.qty||0);
 const D={};for(const d of Object.values(RAW.DL))if(['wait','ask','sent'].includes(d.st))for(const c of dvCuts(d.real||d.lines))if(c.fab===id)add(D,brOf(d),+c.qty||0);
 for(const b in D)out.push(brName(b)+': trong đơn bàn giao chưa xong '+qf(r2(D[b]))+' '+u);for(const b in A)out.push(brName(b)+': còn '+qf(A[b])+' '+u);if(go>0)out.push('Đang chuyển: '+qf(go)+' '+u);for(const b in G)out.push(brName(b)+': đang giữ cho khách'+(G[b]?' '+qf(G[b])+' '+u:''));return out}
/* các mã đã dừng trong danh sách id, ghép thành câu báo trước khi hàng quay về */
const offOf=ids=>[...new Set(ids)].filter(id=>F[id]?.off).map(id=>F[id].code);
const offSoon=L=>L.length?'Mã '+L.join(', ')+' đang dừng kinh doanh, sẽ tự kinh doanh lại vì có hàng trở về.':'';
const offBack=L=>L.length?'. Mã '+L.join(', ')+' đã kinh doanh lại':'';
/* các mã đã dừng sẽ có hàng trở lại khi hủy phiếu m */
const offSlip=m=>m.type==='adj'?offOf(Object.entries(adjBack(m)).filter(([,q])=>q>EPS).map(([r])=>RL[r]?.fab)):['out','rs','tr'].includes(m.type)?offOf((m.lines||[]).map(l=>l.fab)):[];
function offNo(id,L){const f=F[id];sheet(`<h2>Chưa dừng được mã ${esc(f.code)}</h2><div class="note offno">Chỉ dừng kinh doanh khi mã đã hết hàng ở mọi nơi. Hiện còn:<ul style="margin:6px 0 0;padding-left:20px">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div><div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 $('#sh').onclick=e=>{if(e.target.closest('[data-x]'))fabView(id)}}
async function fabStop(id){if(!need()||!F[id])return;let L=offWhy(id);if(L.length)return offNo(id,L);
 if(!await gate(`Dừng kinh doanh mã <b>${esc(F[id].code)} ${esc(F[id].name||'')}</b>? Mã không còn ở Kho và các ô chọn mã. Phiếu cũ, báo cáo, công nợ giữ nguyên. Tìm lại ở <b>⚙ Cài đặt › Mã dừng kinh doanh</b>.`,'Dừng kinh doanh'))return;
 /* trong lúc gõ mật mã máy khác có thể vừa nhập thêm hoặc đã dừng */
 const f=F[id];if(!f)return close();L=offWhy(id);if(L.length)return offNo(id,L);if(f.off)return offView(id);
 const d={...f,off:Date.now(),offBy:myName||''};
 try{await Promise.all([db.doc('fabrics/'+id).set(d),logSet('fabstop','Mã '+f.code+(f.name?' '+f.name:''),id)]);F[id]=d;close();toast('Đã dừng kinh doanh mã '+f.code);later(render)}catch(er){toast('Chưa dừng được: '+wErr(er),5000)}}
/* trả về true khi đã mở */
async function fabOpen(id){if(!need()||!F[id])return false;
 if(!await gate(`Kinh doanh lại mã <b>${esc(F[id].code)} ${esc(F[id].name||'')}</b>? Mã trở lại Kho và các ô chọn mã.`,'Kinh doanh lại'))return false;
 const f=F[id];if(!f)return false;if(!f.off)return true;const {off,offBy,...d}=f;
 try{await Promise.all([db.doc('fabrics/'+id).set(d),logSet('fabopen','Mã '+f.code+(f.name?' '+f.name:''),id)]);F[id]=d;toast('Mã '+f.code+' đã kinh doanh lại');later(render);return true}catch(er){toast('Chưa mở lại được: '+wErr(er),5000);return false}}
function offList(){let q='';
 sheet(`<div class="dbtop"><h2>Mã dừng kinh doanh</h2><button class="btn back s" data-x>Đóng</button></div><div class="dlsrch"><input id="of-q" class="in" type="search" placeholder="🔍 Tìm mã vải, tên vải…" autocomplete="off"></div><div id="of-l" class="dll"></div>`);
 const draw=()=>{const A=Object.entries(F).filter(([,f])=>f.off),qq=norm(q),L=A.filter(([,f])=>!qq||norm([f.code,f.name,f.comp,(f.colors||[]).join(' '),f.note].join(' ')).includes(qq)).sort((a,b)=>b[1].off-a[1].off);
  $('#of-l').innerHTML=L.map(([id,f])=>`<div class="dlr" data-off="${esc(id)}" style="cursor:pointer">${fabImgs(f)[0]?`<img src="${blobUrl(fabImgs(f)[0])}" alt="" loading="lazy" style="width:44px;height:44px;object-fit:cover;border-radius:10px">`:avH(f.code)}<div class="dln"><b>${esc(f.code)} ${esc(f.name||'')}</b><small>Dừng ${when(f.off)}${f.offBy?' · '+esc(f.offBy):''}</small></div></div>`).join('')||`<div class="empty">${A.length?'Không có mã nào khớp.':'Chưa có mã nào dừng kinh doanh. Muốn dừng, mở mã đã hết hàng ở Kho rồi bấm Dừng kinh doanh mã này.'}</div>`};
 draw();$('#sh').oninput=e=>{if(e.target.id==='of-q'){q=e.target.value;sheetDirty=false;draw()}};
 $('#sh').onclick=e=>{const r=e.target.closest('[data-off]');if(r)return offView(r.dataset.off,1);if(e.target.closest('[data-x]'))close()}}
/* thẻ của mã đã dừng: chỉ xem. list = mở từ danh sách trong Cài đặt */
function offView(id,list){const f=F[id];if(!f)return;if(!f.off)return fabView(id);
 const MS=R('d_view')?RAW.MV.filter(m=>(m.lines||[]).some(l=>l.fab===id)).sort((a,b)=>b.at-a.at):[],here=m=>MV.some(x=>x.id===m.id);
 sheet(`<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(f.code)} ${esc(f.name||'')}</h2><div class="hint" style="margin:4px 0">${esc([f.comp,f.width?'khổ '+f.width:'','đơn vị: '+un(f),(f.colors||[]).join(', ')].filter(Boolean).join(' · '))}</div></div><button class="btn back s" data-x>${list?'‹ Quay lại':'Đóng'}</button></div>
 <div class="note">Đã dừng kinh doanh từ <b>${when(f.off)}</b>${f.offBy?' · '+esc(f.offBy):''}</div>
 ${fabImgs(f).length?`<div class="strip">${fabImgs(f).map(x=>`<img src="${blobUrl(x)}" alt="" loading="lazy">`).join('')}</div>`:''}
 <div class="kp"><div><b>${money(f.price||0)}</b><span>giá bán / ${un(f)}</span></div>${R('k_cost')?`<div><b>${money(f.cost||0)}</b><span>giá nhập lần gần nhất</span></div>`:''}</div>
 ${f.note?`<div class="note">${esc(f.note)}</div>`:''}
 ${R('k_edit')?'<div class="row"><button class="btn" data-open>Kinh doanh lại</button></div>':''}
 ${R('d_view')?`<h3>Phiếu cũ của mã này</h3>${MS.slice(0,200).map(m=>`<div class="pr"${here(m)?` data-mid="${esc(m.id)}" style="cursor:pointer"`:''}><div><div class="nm"><span class="tp ${m.liq?'liq':esc(m.type)}">${esc(m.liq?'Thanh lý':TYP[m.type]||'Phiếu')}</span>${esc(m.no||'')}</div><div class="sb">${fdate(m.at)}${BRS.length?' · '+esc(brName(brOf(m))):''}${m.partner&&RAW.PA[m.partner]?' · '+esc(RAW.PA[m.partner].name):''}${here(m)?'':' · chuyển sang nơi đó để mở phiếu'}</div></div><div class="bl">${m.type==='adj'?'':qf(m.lines.filter(l=>l.fab===id).reduce((a,l)=>a+(+l.qty||0),0))+' '+un(f)}</div></div>`).join('')||'<div class="hint">Chưa có phiếu nào.</div>'}${MS.length>200?`<div class="hint">Còn ${MS.length-200} phiếu cũ hơn, tìm ở màn Phiếu.</div>`:''}`:''}`);
 $('#sh').onclick=async e=>{const t=e.target.closest('[data-mid]');if(t){const m=MV.find(x=>x.id===t.dataset.mid);if(m)return slipView(m.id,m)}const b=e.target.closest('button');if(!b)return;
  if('x' in b.dataset)return list?offList():close();if('open' in b.dataset&&await fabOpen(id))fabView(id)}}
