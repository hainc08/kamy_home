/* ================= KHUNG CHỌN MẪU VẢI (CR-040): 50 mã đầu, gõ để tìm ================= */
const PGN=50;
/* cur: mẫu đang chọn (mã đã dừng vẫn hiện nếu đang chọn); cb(id) chạy khi chọn */
function fabPick(cur,cb){const o=$('#ov2'),s=$('#sh2'),Q={},C={};for(const r of Object.values(RL))if(r.left>EPS){Q[r.fab]=(Q[r.fab]||0)+r.left;if(!r.bulk)C[r.fab]=(C[r.fab]||0)+1}
 const all=Object.keys(F).filter(id=>!F[id].off||id===cur).map(id=>{const f=F[id];return{id,f,q:r2(Q[id]||0),c:C[id]||0,ck:codeKey(f.code),k:norm([f.code,f.name,(f.colors||[]).join(' ')].join(' '))}})
  .sort((a,b)=>(b.q>EPS)-(a.q>EPS)||String(a.f.code).localeCompare(String(b.f.code),'vi',{numeric:true}));
 let n=PGN,L=all;
 const find=v=>{const w=norm(v).split(/\s+/).filter(Boolean),ck=codeKey(v);if(!w.length)return all;const rk=x=>x.ck===ck?0:x.ck.startsWith(ck)?1:2;return all.filter(x=>(ck&&x.ck.includes(ck))||w.every(t=>x.k.includes(t))).sort((a,b)=>rk(a)-rk(b))};
 const draw=()=>{s.querySelector('[data-pl]').innerHTML=L.slice(0,n).map(x=>`<button type="button" class="fpi${x.id===cur?' on':''}" data-pf="${esc(x.id)}"><span><b>${esc(x.f.code)}</b> ${esc(x.f.name||'')}</span><small${x.q>EPS?'':' class="z"'}>${x.q>EPS?'còn '+qf(x.q)+' '+un(x.f)+(x.c?' · '+x.c+' cây':''):'hết hàng'}</small></button>`).join('')+(L.length>n?`<button type="button" class="btn g" data-pm>Xem thêm ${Math.min(PGN,L.length-n)} mã (còn ${L.length-n})</button>`:'')||'<div class="empty">Không có mã nào khớp.</div>'};
 s.innerHTML=`<h2 style="font-size:20px">Chọn mẫu vải</h2><input class="in" type="search" aria-label="Gõ mã hoặc tên vải để tìm" placeholder="Gõ mã hoặc tên vải để tìm" autocomplete="off" enterkeyhint="done"><div class="fpl" data-pl></div><div class="row" style="margin-top:12px"><button type="button" class="btn g" data-n>Đóng</button></div>`;draw();
 const inp=s.querySelector('input'),done=id=>{o.classList.remove('on');s.onclick=null;o.onclick=null;s.innerHTML='';if(id)cb(id)};
 inp.oninput=()=>{n=PGN;L=find(inp.value);draw();s.querySelector('[data-pl]').scrollTop=0};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(inp.value.trim()&&L[0])done(L[0].id)}};
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('n' in b.dataset)return done();if('pm' in b.dataset){n+=PGN;return draw()}if(b.dataset.pf)done(b.dataset.pf)};
 o.onclick=e=>{if(e.target===o)done()};o.classList.add('on');inp.focus()}
