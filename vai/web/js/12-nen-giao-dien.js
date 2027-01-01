/* ---------- hộp thoại ---------- */
let sheetDirty=false;
const busy=(b,on)=>{if(!b)return;b.disabled=on;b.classList.toggle('busy',on)};
const later=f=>(window.requestAnimationFrame||setTimeout)(()=>setTimeout(f,30));
/* Công cụ (nhạc, máy tính, hướng dẫn, ứng dụng) mở chồng lên việc đang làm, đóng là trở về đúng chỗ cũ */
let TSTK=[],TOOL=false,TPEND=false;
function tPush(){TPEND=Date.now()}
function tStash(){const sh=$('#sh'),on=$('#ov').classList.contains('on');const f=document.createDocumentFragment();if(on)while(sh.firstChild)f.appendChild(sh.firstChild);
 TSTK.push({on,f,tool:TOOL,h:on?(f.querySelector('h2,h3')?.textContent||'').replace(/^[^\p{L}\d]+/u,'').split(' · ')[0].trim():'',onclick:sh.onclick,oninput:sh.oninput,onkeydown:sh.onkeydown,onchange:sh.onchange,st:sh.scrollTop,dirty:sheetDirty,pimg:PIMG,y:window.scrollY})}
function tBk(){const b=$('#shbk');if(!b)return;const t=TOOL&&TSTK.length?TSTK[TSTK.length-1]:null;const h=t&&t.h?(t.h.length>16?t.h.slice(0,15)+'…':t.h):'';b.lastChild.textContent=t?(t.on?'Quay lại'+(h?': '+h:''):'Quay lại việc cũ'):'Quay lại';b.classList.toggle('tbk',!!t)}
function tPop(){const e=TSTK.pop(),sh=$('#sh');if(!e.on){TOOL=false;tBk();close0();window.scrollTo(0,e.y);return}
 sh.innerHTML='';sh.appendChild(e.f);sh.onclick=e.onclick;sh.oninput=e.oninput;sh.onkeydown=e.onkeydown;sh.onchange=e.onchange;sheetDirty=e.dirty;PIMG=e.pimg;TOOL=e.tool;$('#ov').classList.add('on');sh.scrollTop=e.st;window.scrollTo(0,e.y);tBk()}
function sheet(h){if(TPEND&&Date.now()-TPEND<1500){TPEND=0;tStash();TOOL=true}else{TPEND=0;if(TOOL){TOOL=false;TSTK=[]}}sheetDirty=false;PIMG=[];/* khung mới không chạy lệnh của khung cũ (CR-041) */const sh=$('#sh');sh.onclick=sh.oninput=sh.onkeydown=sh.onchange=null;sh.innerHTML=h;$('#ov').classList.add('on');$('#sh').scrollTop=0;tBk()}
function close(){if(TOOL&&TSTK.length)return tPop();TOOL=false;TSTK=[];tBk();close0()}
function close0(){BK=null;BKTC=0;$('#ov').classList.remove('on');$('#sh').innerHTML='';$('#sh').onclick=null;$('#sh').oninput=null;$('#sh').onkeydown=null;$('#sh').onchange=null}
$('#sh').addEventListener('input',()=>sheetDirty=true);
$('#ov').onclick=async e=>{if(e.target.id!=='ov')return;if(sheetDirty&&!await ask('Bạn đang nhập dở, đóng lại thì những gì chưa lưu sẽ mất. Đóng không?','Đóng'))return;close()};
function ask(msg,yes='Đồng ý',danger=true){return new Promise(res=>{$('#sh2').innerHTML=`<h2 style="font-size:20px">Bạn có chắc không?</h2><p>${msg}</p><div class="row" style="margin-top:14px"><button class="btn${danger?' r':''}" data-y>${esc(yes)}</button><button class="btn g" data-n>Không</button></div>`;
 $('#ov2').classList.add('on');$('#sh2 [data-n]').focus();
 const done=v=>{$('#ov2').classList.remove('on');$('#sh2').onclick=null;res(v)};
 $('#sh2').onclick=e=>{if(e.target.closest('[data-y]'))done(true);else if(e.target.closest('[data-n]'))done(false)};
 $('#ov2').onclick=e=>{if(e.target.id==='ov2')done(false)}})}
$('#shbk').onclick=()=>{const x=$('#sh [data-x]');if(x)x.click();else close()};
$('#shhome').onclick=async()=>{if((sheetDirty||TSTK.some(x=>x.dirty))&&!await ask('Bỏ phần đang điền dở và về trang chủ?','Về trang chủ'))return;sheetDirty=false;TSTK=[];TOOL=false;close();show('kho');window.scrollTo(0,0)};
$('header h1').onclick=()=>{if($('#ov').classList.contains('on'))return $('#shhome').click();show('kho');window.scrollTo(0,0)};
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('#ov2').classList.contains('on'))return $('#sh2 [data-n]')?.click();if($('#ov').classList.contains('on')&&!sheetDirty)close()});
const need=()=>{if(!db){toast('Chưa kết nối dữ liệu. Hãy mở phần mềm trên claude.ai và đăng nhập.');return false}return true};
const FABERR={'luong-lock':'khoản trả lương chỉ ghi, hủy ở bảng Lương nhân viên','luong-used':'khoản này đã trừ vào một lần trả lương, hủy lần trả lương đó trước','closed-day':'ngày này đã chốt sổ, bấm Lưu lại rồi nhập mật mã','held-stock':'hàng này đang giữ cho khách khác, bấm Lưu lại rồi nhập mật mã','fab-lock':'mã vải đã có phiếu hoặc cây vải, không đổi được mã','fab-del':'mẫu vải đã có cây hoặc phiếu, không xóa được, chỉ dừng kinh doanh','fab-gone':'mẫu vải trong phiếu vừa bị xóa ở máy khác, chọn lại mẫu vải','fab-stock':'mã này còn hàng, đang chuyển hoặc khách đang giữ','fab-off':'mã vải này đã dừng kinh doanh, mở lại trước khi nhập'};
const wErr=e=>FABERR[e?.code]?FABERR[e.code]:e?.code==='sent-before'?'lần lưu trước đã vào sổ rồi, xem lại danh sách trước khi lưu thêm':e?.code==='conflict'?'máy khác vừa thay đổi dữ liệu này, kiểm tra lại rồi làm lại':e?.code==='dup-name'?'tên này đã có, ghi thêm chữ hoặc số để phân biệt':e?.code==='ship-paid'?'tiền cước mới ít hơn số đã trả đơn vị vận chuyển':e?.code==='partner-owes'?'người này còn nợ đầu kỳ, tất toán xong mới xóa được':e?.code==='dup-code'?'mã vải này đã có, kiểm tra lại mã':e?.code==='incomplete'?'phiếu chưa đủ tên hoặc giá':e?.code==='pin-required'?'mật mã đã hết hạn, bấm lại và nhập mật mã':/perm|denied|forbid/i.test(String(e?.code||e?.message||e))?'bạn chưa có quyền ghi':e?.code==='session_expired'?'phiên đăng nhập đã hết, đăng nhập lại rồi lưu':e?.code==='unavailable'?'mất kết nối máy chủ, phiếu đã giữ ở đầu trang để làm lại':'máy chủ báo lỗi'+(e?.code?' ('+e.code+')':'')+', phiếu đã giữ ở đầu trang để làm lại';

/* ---------- điều hướng ---------- */
const VIEWS=['kho','nhap','ban','khach','don','baocao','nhanvien','thuchi','bangiao'];
const cur=()=>VIEWS.find(v=>$('#v-'+v).classList.contains('on'))||'kho';
function show(v){if(!VIEWS.includes(v))v='kho';if(!viewOk(v)){if(v!=='kho')toast('Bạn chưa được cấp quyền xem mục này');v='kho'}$$('main>section').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
 if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);render(v);scrollTo(0,0)}
function render(v=cur()){try{dvScope(v);edScope(v);inPass(({kho:renderKho,nhap:renderNhap,ban:renderBan,khach:renderPartners,don:renderSlips,baocao:renderReport,nhanvien:renderStaff,thuchi:renderThuChi,bangiao:renderBanGiao})[v])}catch(e){console.error(e)}try{renderWarn();auLater();dvHome();edwDraw()}catch(e){console.warn(e)}}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b){close();show(b.dataset.v)}};
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g&&g.dataset.go){close();show(g.dataset.go)}});
addEventListener('hashchange',()=>show(location.hash.slice(1)));

/* ---------- khoảng thời gian ---------- */
const PERS=[['today','Hôm nay'],['7d','7 ngày'],['month','Tháng này'],['last','Tháng trước'],['year','Năm nay'],['all','Tất cả']];
function rng(k){const n=new Date(),s0=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime();
 if(k==='today')return[s0,Infinity];if(k==='7d')return[s0-6*864e5,Infinity];if(k==='month')return[new Date(n.getFullYear(),n.getMonth(),1).getTime(),Infinity];
 if(k==='year')return[new Date(n.getFullYear(),0,1).getTime(),Infinity];
 if(k==='last')return[new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),new Date(n.getFullYear(),n.getMonth(),1).getTime()];return[0,Infinity]}
const perSeg=(el,val,cb)=>{el.innerHTML=PERS.map(([k,l])=>`<button data-p="${k}" class="${k===val?'on':''}">${l}</button>`).join('');el.onclick=e=>{const b=e.target.closest('[data-p]');if(b)cb(b.dataset.p)}};
