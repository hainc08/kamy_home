/* ================= LÀM CÙNG HƯỚNG DẪN: mở đúng màn, đánh số đỏ 1, 2, 3 từng ô cần điền, nút cần bấm ================= */
const vw=v=>()=>show(v),kind=k=>()=>{show('khach');$(`#kkind [data-k=${k}]`)?.click()};
const TOURS=[
 {id:'ban',h:'ban',t:'Bán vải cho khách',ok:()=>R('b_out'),go:vw('ban'),s:[
  ['#bpart','Chọn khách hàng (hoặc bấm tên khách ở dòng "Khách mua gần đây"). Khách không ghi tên thì chọn Khách lẻ.',1],
  ['#bx','Có phí vận chuyển hay hoa hồng (cò) thì tích vào đây, chọn tên và gõ tiền (hoa hồng app tự nhân theo số mét).',1],
  ['#blines [data-k=fab]','Chọn mẫu vải (hoặc bấm mã ở dòng mã gợi ý).'],
  ['#blines [data-k=color]','Chọn màu vải.'],
  ['#blines .ln .seg','Chọn "Cắt lẻ" hoặc "Bán nguyên cây".'],
  ['#blines [data-k=qty], #blines .rolls','Cắt lẻ: gõ số mét cần cắt. Nguyên cây: tích các cây khách lấy.'],
  ['#blines [data-k=price]','Khách cũ: giá tự điền theo lần bán gần nhất, đổi thì gõ đè. Khách mới hoặc khách lẻ: gõ giá bán 1 mét.'],
  ['#bsave','Bấm "Tiếp tục: tính tiền".'],
  ['#bp-pay','Mặc định khách chưa trả (ghi nợ). Khách trả bao nhiêu thì gõ số đó, hoặc bấm "Khách trả đủ". Khách lẻ thì tự điền đủ.'],
  ['#bp-m','Chọn Tiền mặt hoặc Chuyển khoản. Chuyển khoản thì gắn ảnh chứng từ.'],
  ['#sh [data-sv]','Bấm "Lưu phiếu bán". Xong, app hiện hóa đơn để gửi PDF, Excel.']]},
 {id:'nhap',h:'nhap',t:'Nhập vải về kho',ok:()=>R('n_in'),go:()=>{show('nhap');if(NMODE!=='in')$('#nmode [data-m=in]')?.click()},s:[
  ['#bc-0','Gõ mã vải (mã có sẵn thì chọn trong gợi ý, mã mới thì gõ mới).'],
  ['#bn-0','Mã mới thì gõ tên vải.',1],
  ['#nblocks [data-b="0"] [data-bu]','Chọn đơn vị trên tem: Yard, Mét hoặc Kg.'],
  ['[data-fc="0|0"]','Gõ tên màu (hoặc bấm màu gợi ý).'],
  ['[data-fr="0|0|0"]','Gõ số mét (yard) của từng cây. Bấm "+ Cây" để thêm cây. Màu khác thì bấm "+ Thêm màu".'],
  ['[data-bcur="0|cny"]','Chọn giá theo tệ hay tiền Việt.'],
  ['#by-0, #bp-0','Gõ giá nhập 1 yard (1 mét).'],
  ['#br-0','Giá theo tệ thì gõ tỷ giá (đ/tệ).',1],
  ['#nblocks [data-b="0"] [data-bk=kg]','Có cước thì gõ số kg và giá 1 kg. App tự tính giá vốn 1 mét.',1],
  ['#npart','Chọn nhà cung cấp.'],
  ['#npay','Gõ số tiền đã trả ngay (để trống nếu nợ).',1],
  ['#nsave','Bấm "Tiếp tục: kiểm tra, lưu".'],
  ['#sh [data-sv]','Kiểm tra lại rồi bấm "Lưu phiếu".']]},
 {id:'ret',h:'ret',t:'Khách trả lại vải',ok:()=>R('n_ret'),go:()=>{show('nhap');$('#nmode [data-m=ret]')?.click()},s:[
  ['#bc-0','Gõ hoặc chọn mã vải khách trả.'],
  ['[data-fc="0|0"]','Gõ màu.'],
  ['[data-fr="0|0|0"]','Gõ số mét của từng cây trả lại.'],
  ['#bp-0','Gõ giá trả lại 1 mét.'],
  ['#npart','Chọn khách trả hàng.'],
  ['#nsave','Bấm "Tiếp tục: kiểm tra, lưu".'],
  ['#sh [data-sv]','Bấm "Lưu phiếu".']]},
 {id:'hold',h:'hold',t:'Đặt cọc, giữ hàng cho khách',ok:()=>R('b_out'),go:vw('ban'),s:[
  ['#bpart','Chọn khách đặt cọc.'],
  ['#blines [data-k=fab]','Chọn mẫu vải khách giữ.'],
  ['#blines [data-k=color]','Chọn màu.'],
  ['#blines [data-k=qty], #blines .rolls','Gõ số mét (hoặc tích cây) muốn giữ.'],
  ['#bhold','Bấm "📌 Đặt cọc, giữ hàng".'],
  ['#hd-d','Gõ tiền cọc.'],
  ['#hd-m','Chọn Tiền mặt hoặc Chuyển khoản.'],
  ['#sh [data-sv]','Bấm "Lưu giữ hàng".']]},
 {id:'thu',h:'thu',t:'Thu tiền khách nợ',ok:()=>R('p_pay'),go:kind('customer'),s:[
  ['#plist [data-pid]','Bấm vào tên khách cần thu tiền.'],
  ['#sh [data-pay="in"]','Bấm "Thu tiền khách".'],
  ['#py-a','Gõ số tiền khách trả (hoặc bấm "Trả hết nợ").'],
  ['#py-m','Chọn Tiền mặt hoặc Chuyển khoản.'],
  ['#sh .pimg:not([hidden])','Chuyển khoản thì bấm "📎 Gắn ảnh chuyển khoản".',1],
  ['#sh [data-sv]','Bấm "Lưu".']]},
 {id:'tra',h:'thu',t:'Trả tiền nhà cung cấp',ok:()=>R('p_pay'),go:kind('supplier'),s:[
  ['#plist [data-pid]','Bấm vào tên nhà cung cấp.'],
  ['#sh [data-pay="out"]','Bấm "Trả tiền NCC".'],
  ['#py-a','Gõ số tiền trả.'],
  ['#py-m','Chọn Tiền mặt hoặc Chuyển khoản.'],
  ['#sh .pimg:not([hidden])','Chuyển khoản thì gắn ảnh chứng từ.',1],
  ['#sh [data-sv]','Bấm "Lưu".']]},
 {id:'nhac',h:'no',t:'Nhắc khách trả nợ',ok:()=>R('p_view'),go:kind('customer'),s:[
  ['#plist [data-pid]','Bấm vào tên khách đang nợ.'],
  ['#sh [data-rmd]','Bấm "Nhắc nợ".'],
  ['#sh [data-cp], #sh textarea','Sửa lời nhắc nếu cần, rồi chép gửi Zalo hoặc tin nhắn.']]},
 {id:'kh',h:'kh',t:'Thêm khách hàng, nhà cung cấp',ok:()=>R('p_view'),go:vw('khach'),s:[
  ['#kkind','Chọn nhóm: Khách hàng, Nhà cung cấp, Chi phí hoặc Chi phí cửa hàng.'],
  ['#kadd','Bấm "+ Thêm mới".'],
  ['#pf-n','Gõ tên.'],
  ['#pf-p','Gõ số điện thoại.',1],
  ['#sh [data-sv]','Bấm "Lưu".']]},
 {id:'rs',h:'rs',t:'Trả vải lỗi cho nhà cung cấp',ok:()=>R('n_in'),go:kind('supplier'),s:[
  ['#plist [data-pid]','Bấm vào tên nhà cung cấp.'],
  ['#sh [data-rs]','Bấm "Trả vải lỗi".'],
  ['#rs-f','Chọn mẫu vải lỗi.'],
  ['#rs-l input','Tích cây trả lại, sửa số mét nếu trả một phần.'],
  ['#rs-n','Gõ lý do (lỗi gì).'],
  ['#sh [data-sv]','Bấm "Lưu phiếu trả NCC".']]},
 {id:'cp',h:'cp',t:'Ghi chi phí (thuê, lương, cước…)',ok:()=>R('e_edit'),go:kind('cost'),s:[
  ['#eadd','Bấm "+ Ghi chi phí".'],
  ['#ex-c','Chọn loại chi phí.'],
  ['#ex-a','Gõ số tiền.'],
  ['#ex-n','Gõ nội dung, ví dụ "Lương tháng 12 chị Hoa".'],
  ['#ex-m, #sh [data-m]','Chọn trả bằng Tiền mặt hay Chuyển khoản. Chuyển khoản thì gắn ảnh.'],
  ['#sh [data-sv]','Bấm "Lưu chi phí".']]},
 {id:'kiem',h:'kiem',t:'Kiểm kê vải',ok:()=>R('k_edit'),go:vw('kho'),s:[
  ['#fkk','Bấm "Kiểm kê".'],
  ['#fkf','Chọn mẫu vải cần kiểm.'],
  ['#fkl [data-fkon]','Bỏ tích cây không còn trong kho.'],
  ['#fkl [data-fkm]','Cây còn thì đo và gõ số mét thực tế (để trống là đúng sổ).'],
  ['#fkr','Chọn lý do chênh lệch.'],
  ['#sh [data-fkok]','Bấm "Lưu kiểm kê".']]},
 {id:'mau',h:'mau',t:'Thêm mẫu vải mới',ok:()=>R('k_edit'),go:vw('kho'),s:[
  ['#fnew','Bấm nút thêm mẫu vải mới.'],
  ['#ff-code','Gõ mã vải.'],
  ['#ff-name','Gõ tên vải.'],
  ['#ff-price','Gõ giá bán niêm yết.',1],
  ['#ff-colors','Gõ các màu, cách nhau dấu phẩy.',1],
  ['#sh [data-sv]','Bấm "Lưu mẫu vải".']]},
 {id:'docs',h:'docs',t:'Xuất ảnh chứng từ chuyển khoản',ok:()=>R('r_view')||R('p_pay'),go:vw('baocao'),s:[
  ['#rdocs','Bấm "📷 Chứng từ CK". Đang xem báo cáo Tất cả thì chọn nơi.'],
  ['#dc-p','Chọn kỳ (tháng này, tháng trước…).'],
  ['#dc-c','Chọn hạng mục (hoặc để tất cả).'],
  ['#sh [data-pdf]','Bấm "📄 PDF gom ảnh chứng từ" để lưu file nộp thuế.'],
  ['#sh [data-xl]','Cần danh sách thì bấm "📊 Excel danh sách".',1]]},
 {id:'chot',h:'chot',t:'Chốt sổ cuối ngày',ok:()=>R('p_pay')||R('r_view'),go:vw('baocao'),s:[
  ['#rclose','Bấm "Chốt sổ cuối ngày". Đang xem báo cáo Tất cả thì chọn nơi cần chốt.'],
  ['#cd-o','Kiểm tra tiền mặt đầu ngày.'],
  ['#cd-c','Đếm tiền mặt trong két, gõ số thực tế.'],
  ['#cd-n','Ghi chú nếu có (ví dụ đã nộp cho chủ).',1],
  ['#sh [data-sv]','Bấm "Chốt sổ".']]},
 {id:'xuat',h:'slip',t:'Gửi phiếu cho khách (PDF, Excel)',ok:()=>R('d_view'),go:vw('don'),s:[
  ['#dlist [data-mid]','Bấm vào phiếu cần gửi.'],
  ['#sh [data-xpf="pdf"]','Bấm "📄 PDF" (hoặc "📊 Excel") để lưu file, rồi gửi qua Zalo.']]},
 {id:'sao',h:'set',t:'Sao lưu toàn bộ dữ liệu',ok:()=>full,go:()=>{},s:[
  ['#gear','Bấm nút ⚙ ở góc trên.'],
  ['#sh [data-bk]','Bấm "💾 Sao lưu toàn bộ dữ liệu". File Excel lưu về máy.']]},
 {id:'dauky',h:'dauky',t:'Nhập số dư đầu kỳ (tồn kho, nợ cũ)',ok:()=>full,go:()=>{},s:[
  ['#gear','Bấm nút ⚙ ở góc trên.'],
  ['#sh [data-ob]','Bấm "📥 Số dư đầu kỳ".'],
  ['#ob-d','Chọn ngày chốt số dư (thường là hôm nay).',1],
  ['#ob-tpl','Mục 1 Tồn kho: bấm tải file Excel mẫu, điền mã, màu, số mét từng cây, giá vốn.'],
  ['#ob-sf','Chọn file đã điền (hoặc ảnh sổ cũ để AI đọc).'],
  ['#ob-ss','Xem bảng kiểm tra rồi bấm lưu tồn đầu kỳ.',1],
  ['#ob-dtpl','Mục 2 Công nợ: tải file mẫu, điền khách nợ shop và nợ nhà cung cấp.'],
  ['#ob-df','Chọn file đã điền (hoặc ảnh sổ nợ).'],
  ['#ob-ds','Xem lại rồi bấm lưu công nợ đầu kỳ.',1]]},
 {id:'nv',h:'nv',t:'Tạo tài khoản nhân viên, phân quyền',ok:canAcc,go:vw('nhanvien'),s:[
  ['#tkb [data-new]','Bấm "+ Tạo tài khoản".'],
  ['#tk-user','Gõ tên tài khoản để nhân viên đăng nhập, VD: banhang1.'],
  ['#tk-name','Gõ tên hiển thị.'],
  ['#tk-email','Gõ email của nhân viên.'],
  ['#tk-pw','Đặt mật khẩu ban đầu, ít nhất 6 ký tự.'],
  ['#sh #tk-role','Chọn vai trò. Muốn thêm bớt từng quyền thì tạo xong bấm vào tên người đó.',1],
  ['#sh [data-create]','Bấm "Tạo tài khoản", rồi báo tên và mật khẩu cho nhân viên.']]}];
const tourOf=id=>TOURS.find(t=>t.id===id&&(()=>{try{return t.ok()}catch{return false}})());
function tourCat(){return TOURS.filter(t=>{try{return t.ok()}catch{return false}}).map(t=>`- ${t.id}: ${t.t}. Các bước app sẽ đánh số: ${t.s.map((x,i)=>(i+1)+'. '+x[1]+(x[2]?' (nếu cần)':'')).join(' ')}`).join('\n')}
const tourBtn=id=>{const t=tourOf(id);return t?`<button class="tourgo" data-tour="${t.id}">▶ Đi tới làm: ${esc(t.t)}<small>App mở đúng màn hình và đánh số đỏ 1, 2, 3 từng chỗ cần làm</small></button>`:''};
let TR=null;
function tEl(sel){const ovOn=$('#ov').classList.contains('on');for(const s of sel.split(/,\s*(?![^\[]*\])/)){for(const el of document.querySelectorAll(s)){if(el.closest('#tour'))continue;const inOv=!!el.closest('#ov');if(ovOn!==inOv)continue;const r=el.getBoundingClientRect();if(r.width||r.height)return el}}return null}
function tourStart(id){const t=tourOf(id);if(!t)return toast('Bạn chưa được cấp quyền làm việc này');
 if(TR)tourEnd(true);
 while(TOOL&&TSTK.length)tPop();let park=null;if($('#ov').classList.contains('on')){tStash();park=TSTK.pop();TOOL=false;tBk();close0()}
 TR={t,i:0,o:{v:cur(),y:scrollY,park},done:false};
 try{t.go()}catch(e){console.warn(e)}
 document.body.classList.add('touron');
 let c=$('#tour');if(!c){c=document.createElement('div');c.id='tour';document.body.appendChild(c);const b=document.createElement('div');b.id='tourb';document.body.appendChild(b)}
 c.hidden=false;$('#tourb').hidden=false;tDraw();setTimeout(()=>tFocus(),250);
 clearInterval(TR.iv);TR.iv=setInterval(tPos,400)}
function tDraw(){if(!TR)return;const {t,i}=TR,c=$('#tour'),n=t.s.length,st=t.s[Math.min(i,n-1)];
 c.innerHTML=`<div class="trh"><b>▶ ${esc(t.t)}</b><button data-tx aria-label="Tắt hướng dẫn">✕</button></div>
 ${TR.done?`<div class="trs ok"><span class="trn">✓</span><span>Xong! Bạn đã làm đủ các bước.</span></div>`:`<div class="trs"><span class="trn">${i+1}</span><span>${esc(st[1])}${st[2]?' <i>(nếu cần)</i>':''}${tEl(st[0])?'':'<em>Làm xong bước trước, chỗ này sẽ hiện ra.</em>'}</span></div>`}
 <div class="trbar"><button data-tp${i?'':' disabled'}>‹ Trước</button><button data-tl>☰ ${i+1}/${n}</button><button data-tn class="nx">${TR.done?'Xong':i>=n-1?'Xong ✓':'Tiếp ›'}</button><button data-tb>↩ Về chỗ cũ</button></div>
 <ol class="trl"${TR.list?'':' hidden'}>${t.s.map((x,k)=>`<li class="${k===i?'on':''}${k<i?' pa':''}" data-tj="${k}"><span class="trn">${k+1}</span>${esc(x[1])}</li>`).join('')}</ol>`;
 tPos()}
function tFocus(){if(!TR||TR.done)return;if(Date.now()-(window.__usc||0)<900)return;const el=tEl(TR.t.s[TR.i][0]);if(!el)return;const r=el.getBoundingClientRect(),cb=$('#tour').getBoundingClientRect().top;if(r.top<70||r.bottom>cb-10)el.scrollIntoView({block:'center',behavior:'smooth'})}
function tGo(k){if(!TR)return;const n=TR.t.s.length;if(k>=n){TR.done=true;TR.i=n-1;tDraw();setTimeout(()=>{if(TR&&TR.done)tourEnd()},3500);return}TR.done=false;TR.i=Math.max(0,k);tDraw();tFocus()}
function tPos(){const B=$('#tourb');if(!TR||!B)return;if(!document.body.contains(B))return;
 const blocked=$('#ov2')?.classList.contains('on')||$('#ov3')?.classList.contains('on');
 const ovOn=$('#ov').classList.contains('on'),top0=ovOn?($('#sh').getBoundingClientRect().top):($('header').getBoundingClientRect().bottom),bot0=($('#tour')?.getBoundingClientRect().top||innerHeight);
 /* giữ nguyên các số đỏ, chỉ dời chỗ bằng transform cho mượt khi cuộn (không vẽ lại) */
 if(!B._m){B._m={};B.innerHTML='<span class="tbox" hidden></span>';B._box=B.firstChild}
 const seen={};let boxOn=false;
 if(!blocked)TR.t.s.forEach((x,k)=>{const el=tEl(x[0]);if(!el)return;const r=el.getBoundingClientRect();if(r.bottom<top0+12||r.top-12>bot0-16)return;
  const cur=k===TR.i&&!TR.done,cls='tbg'+(cur?' cur':'')+(k<TR.i||TR.done?' pa':'');let e=B._m[k];
  if(!e){e=document.createElement('span');e.textContent=k+1;B.appendChild(e);B._m[k]=e}
  if(e.className!==cls)e.className=cls;if(e.hidden)e.hidden=false;seen[k]=1;
  const tx=Math.round(Math.max(2,r.left-10)),ty=Math.round(Math.max(top0+2,r.top-12)),tf=`translate3d(${tx}px,${ty}px,0)`;if(e._t!==tf){e.style.transform=tf;e._t=tf}
  if(cur){boxOn=true;const bx=B._box,tf2=`translate3d(${Math.round(r.left-4)}px,${Math.round(r.top-4)}px,0)`,w=Math.round(r.width+8)+'px',hh=Math.round(r.height+8)+'px';if(bx._t!==tf2){bx.style.transform=tf2;bx._t=tf2}if(bx.style.width!==w)bx.style.width=w;if(bx.style.height!==hh)bx.style.height=hh}});
 for(const k in B._m)if(!seen[k]&&!B._m[k].hidden)B._m[k].hidden=true;
 if(B._box.hidden===boxOn)B._box.hidden=!boxOn;
 const c=$('#tour');if(c&&!TR.done){const em=c.querySelector('.trs em'),has=!!tEl(TR.t.s[TR.i][0]);if(!!em===has)tDraw()}}
['touchmove','wheel'].forEach(ev=>addEventListener(ev,()=>{window.__usc=Date.now()},{capture:true,passive:true}));
const setHH=()=>{const h=document.querySelector('header');if(h)document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')};addEventListener('resize',setHH,{passive:true});setTimeout(setHH,300);
let TPRAF=0;const tPosSoon=()=>{if(!TR||TPRAF)return;TPRAF=requestAnimationFrame(()=>{TPRAF=0;tPos()})};
addEventListener('scroll',tPosSoon,{capture:true,passive:true});addEventListener('resize',tPosSoon,{passive:true});window.visualViewport?.addEventListener('scroll',tPosSoon,{passive:true});window.visualViewport?.addEventListener('resize',tPosSoon,{passive:true});
function tourEnd(silent){if(!TR)return;clearInterval(TR.iv);const o=TR.o;TR=null;document.body.classList.remove('touron');const c=$('#tour'),b=$('#tourb');if(c){c.hidden=true;c.innerHTML=''}if(b){b.hidden=true;b.innerHTML='';b._h='';b._m=null}return o}
function tourBack(){const o=tourEnd();if(!o)return;if($('#ov').classList.contains('on')){TOOL=false;TSTK=[];close0();tBk()}
 if(o.v!==cur())show(o.v);setTimeout(()=>window.scrollTo(0,o.y),60);if(o.park){TSTK=[o.park];TOOL=true;tPop()}toast('Đã về chỗ cũ')}
document.addEventListener('click',e=>{const g=e.target.closest('[data-tour]');if(g){e.preventDefault();e.stopPropagation();tourStart(g.dataset.tour);return}
 const c=e.target.closest('#tour');if(c){const b=e.target.closest('button,li');if(!b||!TR)return;
  if('tx' in b.dataset)return tourEnd();if('tb' in b.dataset)return tourBack();if('tp' in b.dataset)return tGo(TR.i-1);if('tn' in b.dataset)return TR.done?tourEnd():tGo(TR.i+1);
  if('tl' in b.dataset){TR.list=!TR.list;return tDraw()}if(b.dataset.tj!=null){TR.list=false;return tGo(+b.dataset.tj)}return}
 if(!TR||TR.done)return;const st=TR.t.s[TR.i],el=tEl(st[0]);if(!el)return;const tg=e.target;
 if(el.contains(tg)&&!tg.matches('input:not([type=checkbox]):not([type=radio]),select,textarea')){const i=TR.i;setTimeout(()=>{if(TR&&TR.i===i)tGo(i+1)},350)}},true);
document.addEventListener('change',e=>{if(!TR||TR.done)return;const st=TR.t.s[TR.i],el=tEl(st[0]);const tg=e.target;
 if((el&&el.contains(tg))||(!el&&tg.closest&&document.querySelector(st[0])?.contains(tg))){if(tg.matches('input[type=checkbox]'))return;const i=TR.i;setTimeout(()=>{if(TR&&TR.i===i)tGo(i+1)},350)}},true);
addEventListener('resize',()=>TR&&tPos());
window.__kvt={TOURS,tourStart,tourEnd,tDraw,tEl,tGo,get TR(){return TR},reset(){if(TR)tourEnd();while(TOOL&&TSTK.length)tPop();if($('#ov').classList.contains('on'))close0();TOOL=false;TSTK=[];show('kho')},cur,ovh:()=>$('#ov').classList.contains('on')?($('#sh h2')?.textContent||'sheet'):'-'};document.addEventListener('scroll',()=>TR&&tPos(),true);
