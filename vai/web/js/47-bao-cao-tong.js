/* ================= BÁO CÁO TOÀN HỆ THỐNG (CR-014) ================= */
/* Chỉ ở cửa hàng chính, có chi nhánh và có quyền r_all. RSC: '' = xem Tất cả các nơi, 'one' = chỉ cửa hàng chính; nhớ theo máy.
   Xem Tất cả thì chỉ xem: thao tác nào cũng hỏi chọn nơi (atOne). */
let RSC=LSG('rscope');
const canAll=()=>!BR&&BRS.length>0&&R('r_view')&&R('r_all');
const repAll=()=>canAll()&&RSC!=='one';
/* chạy công thức theo phạm vi đang xem */
const repAt=fn=>repAll()?sumPlaces(fn):fn();
const repName=()=>repAll()?'Tất cả các nơi':brName(BR);
function setScope(v){RSC=v;LSS('rscope',v);renderReport()}
function renderAll(a,z){const on=canAll(),w=$('#rall');w.hidden=!on;$$('#v-baocao .rsec:not(#rall) .rsh>span').forEach(s=>{if(on)s.dataset.sc=repName();else delete s.dataset.sc});if(!on)return;
 const S=repPlaces(a,z),C=R('k_cost'),all=repAll();perSeg($('#raper'),RP,p=>{RP=p;renderReport()});
 const cell=(l,v)=>`<span style="--n:${money(v).length}"><small>${l}</small><b class="${v<0?'neg':''}">${money(v)}</b></span>`;
 const row=(x,btn)=>`<div class="rar${btn?'':' tot'}">${btn?`<button type="button" data-rp="${esc(x.id)}">${x.id?'🏪':'🏬'} ${esc(x.name)} ›</button>`:'<strong>Tổng</strong>'}${cell('Doanh thu',x.rev)}${C?cell('Lợi nhuận ròng',x.np):''}${cell('Tồn quỹ',x.fund)}${C?cell('Vốn hàng',x.sv):''}</div>`;
 $('#rallb').innerHTML=`<div class="rag">${cell('Doanh thu thuần',S.T.rev)}${C?cell('Lợi nhuận ròng',S.T.np):''}${cell('Tồn quỹ hiện tại',S.T.fund)}${C?cell('Vốn hàng hiện tại',S.T.sv):''}</div>
 <div class="ral">${S.L.map(x=>row(x,1)).join('')}${C&&S.go?`<div class="rar go"><em>🚚 Hàng đang chuyển</em>${cell('Vốn hàng',S.go)}</div>`:''}${row(S.T)}</div>
 <p class="hint">Bấm tên nơi nào để mở báo cáo đầy đủ của nơi đó. Chuyển hàng giữa các nơi không tính là doanh thu.</p>`;
 $('#rscope').innerHTML=`<button data-s="" class="${all?'on':''}">Tất cả</button><button data-s="one" class="${all?'':'on'}">Chỉ cửa hàng chính</button>`;
 $('#rscn').innerHTML=`Các khung bên dưới đang xem: <b>${all?'Tất cả các nơi':'Chỉ cửa hàng chính'}</b>${all?'. Muốn nhập quỹ, chốt sổ, xem sổ công nợ thì app hỏi chọn nơi.':''}`}
$('#rscope').onclick=e=>{const b=e.target.closest('[data-s]');if(b)setScope(b.dataset.s)};
/* đổi sang làm ở nơi khác; phiếu đang làm dở sẽ mất nên hỏi trước */
async function goPlace(id){if(dHas()&&!await ask('Đang có phiếu làm dở ở cửa hàng chính. Chuyển sang <b>'+esc(brName(id))+'</b> thì phiếu đó bị bỏ. Chuyển không?','Chuyển'))return false;brSet(id);return true}
$('#rallb').onclick=e=>{const b=e.target.closest('[data-rp]');if(!b)return;if(b.dataset.rp)return goPlace(b.dataset.rp);setScope('one');$('#rscope').scrollIntoView?.({behavior:'smooth',block:'start'})};
function atOne(fn){if(!repAll())return fn();
 sheet(`<h2>Làm ở nơi nào?</h2><p class="hint">Đang xem tổng mọi nơi. Chọn nơi để làm tiếp.</p>${LOCS().map(l=>`<button class="btn g" data-at="${esc(l.id)}" style="display:block;width:100%;text-align:left;margin:0 0 8px">${l.id?'🏪':'🏬'} ${esc(l.name)}</button>`).join('')}<div class="row" style="margin-top:6px"><button class="btn back" data-x>Quay lại</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();const id=b.dataset.at;if(id==null)return;if(!id){close();return fn()}if(await goPlace(id))later(()=>later(fn))}}
/* phần tổng hợp trong file PDF, Excel */
function allSection(a,z){const S=repPlaces(a,z),C=R('k_cost'),m=t=>({t,ty:'money'}),r=x=>[x.name,x.rev,...(C?[x.np]:[]),x.fund,...(C?[x.sv]:[])];
 return{h:'Toàn hệ thống',cols:[{t:'Nơi'},m('Doanh thu thuần'),...(C?[m('Lợi nhuận ròng')]:[]),m('Tồn quỹ'),...(C?[m('Vốn hàng')]:[])],rows:[...S.L.map(r),...(C&&S.go?[['Hàng đang chuyển','','','',S.go]]:[])],foot:r({...S.T,name:'Tổng'})}}
