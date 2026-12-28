/* ================= CHI NHÁNH ================= */
/* Bấm mã vải: số lượng, màu ở mọi nơi (cửa hàng chính và các chi nhánh) */
/* dòng ngắn dưới mỗi mã ở danh sách Kho: nơi nào còn hàng thì ghi, cộng hàng đang chuyển */
const allLocLine=(s,u)=>s&&s.q>EPS?`<div class="alq">🏪 ${LOCS().filter(l=>s.at[l.id]).map(l=>esc(l.name)+' '+qf(s.at[l.id].q)+' '+u+' · ').join('')}${s.go>EPS?'Đang chuyển '+qf(s.go)+' '+u+' · ':''}<b>Tổng ${qf(s.q)} ${u}</b></div>`:'';
function allLocHTML(fab){if(!BRS.length)return '';const f=F[fab]||{},u=un(f),L=LOCS(),T={},cols=new Set(f.colors||[]);
 for(const r of Object.values(RAW.RL)){if(r.fab!==fab||!(r.left>EPS))continue;const l=brOf(r),c=r.color||'—';cols.add(c);const k=l+'|'+c;T[k]=T[k]||{q:0,n:0};T[k].q+=r.left;if(!r.bulk)T[k].n++}
 /* hàng đang chuyển (CR-010) là một cột như một nơi */
 const go=stockAll()[fab]?.goBy||{};if(Object.keys(go).length){L.push({id:'\u0000go',name:'Đang chuyển'});for(const c in go){cols.add(c);T['\u0000go|'+c]={q:go[c],n:0}}}
 const C=[...cols].filter(c=>L.some(l=>T[l.id+'|'+c]));if(!C.length)return `<h3 style="margin-top:14px">Hàng ở các nơi</h3><div class="hint">Mã này đang hết hàng ở mọi nơi.</div>`;
 const cell=x=>x?`${qf(r2(x.q))} ${u}${x.n?`<small style="display:block;color:var(--mut)">${x.n} cây</small>`:''}`:'<span style="color:var(--mut)">–</span>';
 const tot=(fn)=>{let q=0,n=0;for(const x of fn)if(x){q+=x.q;n+=x.n}return q||n?{q,n}:null};
 return `<h3 style="margin-top:14px">🏪 Hàng ở các nơi</h3><div style="overflow-x:auto"><table class="alc"><thead><tr><th>Màu</th>${L.map(l=>`<th class="${l.id===BR?'cur':''}">${esc(l.name)}</th>`).join('')}<th>Tổng</th></tr></thead><tbody>
 ${C.map(c=>`<tr><td>${esc(c)}</td>${L.map(l=>`<td class="${l.id===BR?'cur':''}">${cell(T[l.id+'|'+c])}</td>`).join('')}<td><b>${cell(tot(L.map(l=>T[l.id+'|'+c])))}</b></td></tr>`).join('')}</tbody>
 <tfoot><tr><td>Tổng</td>${L.map(l=>`<td class="${l.id===BR?'cur':''}">${cell(tot(C.map(c=>T[l.id+'|'+c])))}</td>`).join('')}<td>${cell(tot(Object.values(T)))}</td></tr></tfoot></table></div>`}
function brBar(){const b=$('#brbar');if(!b)return;b.hidden=!BRS.length;b.classList.toggle('br',!!BR);$('#brsw').textContent=(BR?'🏪 ':'🏬 ')+brName(BR)+' ▾';$('#brh').textContent=BR?'Kho, khách, công nợ, phiếu của chi nhánh này':'Đang làm ở cửa hàng chính'}
function brSet(id){if(id===BR){close();return}BR=id||'';try{localStorage.setItem('kv_br',BR)}catch{}try{wipeLocal()}catch{}scope();brBar();sheetDirty=false;close();toast('Đang làm ở: '+brName(BR));later(()=>{render();try{applyPerm()}catch{}})}
function brHas(id){const m=x=>brOf(x)===id;return Object.values(RAW.RL).some(r=>m(r)&&r.left>EPS)||RAW.MV.some(x=>m(x)||(x.type==='tr'&&(x.to||'')===id))||Object.values(RAW.PA).some(m)||RAW.PY.some(m)||RAW.EX.some(m)||RAW.FU.some(m)||Object.values(EMPS).some(m)||Object.values(RAW.DL).some(d=>m(d)||d.dest===id)}
async function brSave(list){await db.doc('settings/branches').set({list,at:Date.now()});BRS=list;scope();brBar()}
function locStock(id){const q={};let n=0;for(const r of Object.values(RAW.RL)){if(brOf(r)!==id||!(r.left>EPS))continue;const u=un(r.unit?{unit:r.unit}:F[r.fab]);q[u]=(q[u]||0)+r.left;if(!r.bulk)n++}const t=Object.entries(q).map(([u,v])=>qf(r2(v))+' '+u).join(' · ');
 const w=RAW.MV.filter(m=>trSt(m)==='wait'&&(m.to||'')===id).length;return(t?'Tồn: '+t+(n?' · '+n+' cây':''):'Chưa có hàng')+(w?' · '+w+' đơn chờ duyệt':'')}
function brView(){const L=LOCS();
 sheet(`<h2>🏪 Chi nhánh</h2><p class="hint">Mỗi chi nhánh có kho, nhập, bán, khách, công nợ, phiếu, tồn quỹ riêng, giao diện như cửa hàng chính. Bấm tên để chuyển sang làm ở nơi đó. Phiếu đang làm dở chưa lưu sẽ bị bỏ khi đổi nơi.</p>
 ${L.map(l=>`<div class="brl"><button class="btn ${l.id===BR?'':'g'}" data-go="${esc(l.id)}" style="text-align:left">${l.id?'🏪':'🏬'} ${esc(l.name)}${l.id===BR?' · đang làm ở đây':''}${l.addr?`<small style="display:block;font-weight:500">${esc(l.addr)}</small>`:''}<small style="display:block;font-weight:500">${esc(locStock(l.id))}</small></button>${l.id&&full?`<button class="btn g s" data-ed="${esc(l.id)}">Sửa</button>`:'<span></span>'}</div>`).join('')}
 ${full?'<div class="row" style="margin-top:12px"><button class="btn" data-add>+ Thêm chi nhánh</button></div>':''}
 <div class="note" style="margin-top:12px"><b>Chuyển hàng sang chi nhánh, trả hàng về cửa hàng:</b> vào <b>Bán vải</b>, bấm <b>🚚 Chuyển hàng đi chi nhánh</b> (ở chi nhánh: <b>↩ Trả hàng, chuyển hàng</b>), chọn nơi nhận, chỉ điền số lượng. Nơi nhận duyệt ở đầu trang chủ (khung đỏ), nơi gửi xác nhận lần cuối ở trang chủ (khung cam) thì tồn kho mới cập nhật. Bấm mã vải để xem tồn từng màu ở mọi nơi. <b>Tồn kho, nợ đầu kỳ của chi nhánh:</b> chuyển sang chi nhánh rồi vào ⚙ → 📥 Số dư đầu kỳ, hoặc Kho → Tồn kỳ trước, hoặc Khách, công nợ → 📥 Nhập … đầu kỳ.</div>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x' in d)return close();if('go' in d)return brSet(d.go);if('add' in d)return brForm();if(d.ed)return brForm(d.ed)}}
function brForm(id){if(!full)return toast('Chỉ chủ shop thêm, sửa chi nhánh');const o=BRS.find(b=>b.id===id)||{};
 sheet(`<h2>${id?'Sửa chi nhánh':'Thêm chi nhánh'}</h2><label class="f" for="br-n">Tên chi nhánh</label><input id="br-n" class="in big" value="${esc(o.name||'')}" placeholder="VD: Chi nhánh Hà Đông">
 <label class="f" for="br-a">Địa chỉ (in trên phiếu)</label><input id="br-a" class="in" value="${esc(o.addr||'')}"><label class="f" for="br-p">Số điện thoại</label><input id="br-p" class="in" inputmode="tel" value="${esc(o.phone||'')}">
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu</button>${id?'<button class="btn g" data-del>Xóa chi nhánh</button>':''}<button class="btn back" data-x>Quay lại</button></div>`);setTimeout(()=>$('#br-n')?.focus(),50);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x' in d){sheetDirty=false;return brView()}if(!need())return;
  if('del' in d){if(brHas(id))return toast('Chi nhánh còn hàng, phiếu, khách hoặc quỹ. Chuyển hết hàng về, hủy phiếu rồi mới xóa được.');if(!await gate('Xóa chi nhánh <b>'+esc(o.name||'')+'</b>?','Xóa'))return;
   try{await brSave(BRS.filter(x=>x.id!==id));if(BR===id)return brSet('');logIt('branch','Xóa chi nhánh '+(o.name||''),id);sheetDirty=false;brView()}catch(er){toast('Chưa xóa được: '+wErr(er))}return}
  if(!('sv' in d))return;const name=$('#br-n').value.trim();if(!name)return toast('Gõ tên chi nhánh');if(BRS.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase())||name.toLowerCase()==='cửa hàng chính')return toast('Tên này đã có');
  const rec={...o,id:id||'b'+Date.now().toString(36),name,addr:$('#br-a').value.trim(),phone:$('#br-p').value.trim()};busy(b,true);
  try{await brSave(id?BRS.map(x=>x.id===id?rec:x):[...BRS,rec]);logIt('branch',(id?'Sửa':'Thêm')+' chi nhánh '+name,rec.id);sheetDirty=false;toast('Đã lưu chi nhánh '+name);brView()}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
$('#brsw').onclick=()=>brView();
$('#hbr').onclick=()=>brView();
