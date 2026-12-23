/* ================= MẬT MÃ, NHẬT KÝ ================= */
let LOGS=[];
/* logSet trả promise để đi chung một gói ghi với thao tác (hủy phiếu: có lý do thì mới mất phiếu); logIt thì ghi rời */
const logSet=(act,what,ref,why)=>db.collection('logs').doc().set({act,what:String(what||''),ref:ref||'',at:Date.now(),by:myName||'',...(why?{why}:{})});
function logIt(act,what,ref){try{if(db)logSet(act,what,ref)}catch{}}
const LOGA={po:'Đơn đặt hàng',tr:'Chuyển hàng',branch:'Chi nhánh',fund:'Tồn quỹ',open:'Số dư đầu kỳ',cancel:'Hủy phiếu',back:'Khôi phục phiếu',fabstop:'Dừng kinh doanh',fabopen:'Kinh doanh lại',chat:'Nhắn tin',edit:'Sửa phiếu',del:'Xóa',editpay:'Sửa khoản tiền',editexp:'Sửa chi phí',hold:'Giữ hàng',unhold:'Hủy giữ hàng',close:'Chốt sổ',remind:'Nhắc nợ',lost:'Mất số cây',perm:'Phân quyền',account:'Tài khoản',backup:'Sao lưu',restore:'Khôi phục',wipe:'Xóa toàn bộ',link:'Nối tên',pin:'Đổi mật mã'};
/* o.why = nhãn ô lý do (bắt buộc, CR-012): trả về lý do thay cho true. o.nopin: chỉ hỏi lý do */
const WHYS=['Nhập sai','Khách đổi ý','Hàng lỗi','Trùng phiếu'];
function gate(msg,yes='Xác nhận',o={}){return new Promise(res=>{const sh=$('#sh2');
 sh.innerHTML=`<h2 style="font-size:20px">${o.nopin?'Bạn có chắc không?':'🔒 Cần mật mã'}</h2><p>${msg}</p>${o.why?`<label class="f" for="gt-w">${esc(o.why)}</label><div class="gtw">${WHYS.map(w=>`<button class="btn g s" data-gw>${w}</button>`).join('')}</div><input id="gt-w" class="in" maxlength="200" autocomplete="off" placeholder="Chọn ở trên hoặc gõ lý do">`:''}${o.nopin?'':'<label class="f" for="gt-p">Nhập mật mã chung</label><input id="gt-p" class="in" type="password" inputmode="numeric" autocomplete="off">'}<div class="hint" id="gt-e" style="color:#dc2626;min-height:18px"></div>${isOwn&&!o.nopin?'<a href="#" data-forgot style="font-size:14px;font-weight:700">Quên mật mã?</a>':''}<div class="row" style="margin-top:10px"><button class="btn r" data-y>${esc(yes)}</button><button class="btn g" data-n>Thôi</button></div>`;
 $('#ov2').classList.add('on');if(!o.why)setTimeout(()=>$('#gt-p')?.focus(),60);
 const done=v=>{$('#ov2').classList.remove('on');sh.onclick=null;sh.onkeydown=null;res(v)};
 const go=async()=>{const why=o.why?$('#gt-w').value.trim():true;if(!why){$('#gt-e').textContent='Chưa ghi lý do hủy.';$('#gt-w').focus();return}if(o.nopin||await pinOk($('#gt-p').value))return done(why);$('#gt-e').textContent='Mật mã chưa đúng, thử lại.';$('#gt-p').value='';$('#gt-p').focus()};
 sh.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();go()}};
 sh.onclick=e=>{if(e.target.closest('[data-forgot]')){e.preventDefault();done(false);return pinReset()}const b=e.target.closest('button');if(!b)return;if('gw' in b.dataset){$('#gt-w').value=b.textContent;$('#gt-e').textContent='';$('#gt-p')?.focus();return}if('n' in b.dataset)return done(false);if('y' in b.dataset)go()}})}
function logView(){const q0='';let f='';
 const draw=()=>{const q=norm($('#lg-q')?.value||'');const L=LOGS.filter(x=>(!f||x.act===f)&&(!q||norm([x.by,x.what,x.why,LOGA[x.act]].join(' ')).includes(q))).slice(0,400);
  $('#lg-l').innerHTML=L.map(x=>`<div class="pr"><div><div class="nm"><span class="tp ${x.act==='cancel'||x.act==='del'||x.act==='unhold'?'out':x.act==='edit'||x.act==='editpay'||x.act==='editexp'?'ret':'in'}">${esc(LOGA[x.act]||x.act)}</span>${esc(x.what)}</div>${x.why?`<div class="sb">Lý do: ${esc(x.why)}</div>`:''}<div class="sb">${when(x.at)} · ${esc(x.by||'?')}</div></div></div>`).join('')||'<div class="hint">Chưa có thao tác nào.</div>'};
 sheet(`<h2>Nhật ký thao tác</h2><p class="hint">Ghi lại ai đã hủy, sửa, xóa, giữ hàng, chốt sổ, nhắc nợ và lúc nào. Chỉ mất khi admin xóa toàn bộ dữ liệu.</p>
 <input id="lg-q" class="in" placeholder="Tìm theo tên người, số phiếu…"><div class="seg" id="lg-f" style="margin:8px 0"><button data-f="" class="on">Tất cả</button><button data-f="cancel">Hủy</button><button data-f="edit">Sửa</button><button data-f="del">Xóa</button><button data-f="close">Chốt sổ</button></div><div id="lg-l"></div>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 draw();$('#sh').oninput=draw;$('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();if(b.dataset.f!=null){f=b.dataset.f;$$('#lg-f button').forEach(x=>x.classList.toggle('on',x===b));draw()}}}
