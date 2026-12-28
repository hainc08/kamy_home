/* ================= NHÂN VIÊN, PHÂN QUYỀN ================= */
function computePerm(){full=!db||isOwn||editor;RT=full?rOf(RK):{...rOf([]),...(ME_ST?.rights||{})};applyPerm()}
function applyPerm(){for(const v of ['thuchi','bangiao','khach','don','baocao','nhanvien'])$(`#nav [data-v=${v}]`).hidden=!viewOk(v);
 for(const v of ['nhap','ban'])$(`.go2 [data-go=${v}]`).hidden=!viewOk(v);$('#hq [data-q=ret]').hidden=!R('n_ret');$('#hq [data-q=rs]').hidden=!R('n_in');$('#hq [data-q=close]').hidden=!R('p_pay')&&!R('r_view');$('#glg').hidden=!lgOk();$('#hq').hidden=[...$('#hq').children].every(b=>b.hidden);$('#hbr').hidden=!R('b_out')&&!R('n_in')&&!R('n_ret')&&!viewOk('thuchi');$('.go2').hidden=[...$('.go2').children].every(b=>b.hidden);
 /* Chỉ xem kho: không có số bán để tính Nên nhập, không ra lệnh bán, nhập được */
 {const v=myRole==='viewer';$('#kf [data-f=re]').hidden=v;$('#khint').hidden=v;if($('#pin-k'))$('#pin-k').hidden=v}
 $('#fnew').hidden=!R('k_edit');$('#fkk').hidden=$('#fkq').hidden=!R('k_edit');$('#gear').hidden=!R('a_shop');$('#kadd').hidden=!R('p_edit');
 $('#nmode [data-m=in]').hidden=!R('n_in');$('#nmode [data-m=ret]').hidden=!R('n_ret');
 if(NMODE==='in'&&!R('n_in')&&R('n_ret'))setNMode('ret');else if(NMODE==='ret'&&!R('n_ret')&&R('n_in'))setNMode('in');
 $('#npartn').hidden=!(R('p_edit')||R('n_in')||R('n_ret'));$('#bpartn').hidden=!(R('p_edit')||R('b_out'));
 $('#pend').hidden=full||!db||!ME_ST||myRole==='viewer'||RK.some(R);
 $('#pend').innerHTML='Bạn chưa được cấp quyền nên mới chỉ xem được kho. Báo chủ shop vào mục <b>Tài khoản</b> để cấp quyền cho <b>'+esc(myName||'bạn')+'</b>.';
 if(db)$('#who').innerHTML='<span class="wn">'+esc((myName||'Bạn')+' · '+(TKR[myRole]||'').toLowerCase())+'</span>'+WHOI;
 if(!viewOk(cur()))show('kho');else soon()}
/* Gắn vào Kamyhome (CR-037): tài khoản tạo, khóa, đổi vai ở phần Sản xuất quần áo / bán hàng; bên này chỉ đổi quyền chi tiết. */
const TKN=!!window.VAI_BASE;
const gdGo=async()=>{if(sheetDirty&&!await ask('Bỏ phần đang sửa chưa lưu?','Chuyển giao diện'))return;dSave();document.cookie='kp_gd=home; Path=/; Max-Age=31536000; SameSite=Lax';location.href='/'};
const gdRow=()=>window.VAI_ME?.home?`<h3>Giao diện (máy này)</h3><div class="row" style="flex-wrap:wrap"><button type="button" class="btn g" data-gd>Sản xuất quần áo / bán hàng</button><button type="button" class="btn" aria-pressed="true">Bán vải</button></div><p class="hint">Hai phần tách riêng: kho, khách, thu chi, báo cáo không dùng chung.</p>`:'';
const WHOI='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
$('#who').onclick=()=>{if(!db)return;tPush();sheet(`<h2>${esc(myName)}</h2><p class="hint">${myUser?'Tài khoản <b>'+esc(myUser)+'</b> · ':''}${esc(TKR[myRole]||'')}</p>
 ${isOwn?'':'<p>Muốn đổi mật khẩu thì báo '+(canAcc()?'admin':'chủ shop')+' đặt lại giúp.</p>'}${gdRow()}<div class="row" style="margin-top:14px"><button class="btn r" data-out>Đăng xuất</button><button class="btn back" data-x>Quay lại</button></div>`);
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('gd' in b.dataset)gdGo();else if('out' in b.dataset){dSave();location.href='/logout'}else if('x' in b.dataset)close()}};

/* Màn Tài khoản (trình bày như app kamy-home): danh sách nhóm theo vai trò → bấm một người → chi tiết. Chỉ admin và chủ shop.
   Chi tiết là 4 khối, mỗi khối một <form> lưu riêng; khối đang sửa dở thì không vẽ lại. TKV: uid đang xem, '' là danh sách. */
let TKL=null,TKV='',TKQ='';
const TKH={owner:'Làm mọi việc của cửa hàng, tạo tài khoản nhân viên. Không đổi mật mã chung, không khôi phục, xóa toàn bộ dữ liệu.',manager:'Làm mọi việc như chủ shop, xem cả giá vốn, lãi, vốn. Không thấy phần Tài khoản. Vẫn cần mật mã chung khi sửa, hủy, xóa.',accountant:'Thu tiền, trả tiền, ghi chi phí, sửa khách và NCC, xem phiếu, báo cáo, giá vốn. Không bán, nhập, hủy phiếu.',viewer:'Chỉ xem màn Kho: tồn từng cây, giá lẻ. Không thấy giá vốn, giá sỉ, khách, phiếu, tiền.',sales:'Bán vải, xem khách và phiếu.',stock:'Nhập vải, nhận khách trả, sửa mẫu vải, kiểm kho.',cutter:'Chỉ thấy việc cắt của mình, không thấy giá, khách hàng, công nợ, tin nhắn nhóm.',shipper:'Chỉ thấy đơn giao của mình, không thấy giá, công nợ, tin nhắn nhóm.'};
const tkAll=['admin','owner','manager','accountant','stock','sales','viewer','cutter','shipper'];
const tkApi=()=>window.claude.accounts;
const tkRoles=()=>[...(isOwn?['owner']:[]),...Object.keys(ROLES)];
const tkGet=()=>(TKL||[]).find(a=>a.uid===TKV);
const tkVals=f=>JSON.stringify([...f.querySelectorAll('input,select')].map(i=>i.type==='checkbox'?i.checked:i.value));
const tkDirty=()=>!!TKV&&[...$$('#tkb form')].some(f=>tkVals(f)!==f.tkBase);
async function tkLoad(){try{TKL=await tkApi().list();if(cur()==='nhanvien')tkDraw()}catch(e){if(!TKL)$('#tkb').innerHTML='<div class="empty">Chưa tải được danh sách tài khoản: '+esc(e.message)+'</div>'}}
/* app gọi lại mỗi khi dữ liệu đổi */
function renderStaff(){tkDraw();tkLoad()}
$('#nav [data-v=nhanvien]').addEventListener('click',()=>{if(!tkDirty())TKV=''});
function tkDraw(){if(TKV&&TKL&&!tkGet()){TKV='';toast('Tài khoản này không còn trong danh sách của bạn',4000)}
 TKV?tkDetail():tkDrawList()}
function tkRow(a){return `<button class="tkr" data-tk="${esc(a.uid)}"><span class="tkm"><b>${esc(a.name)}${a.uid===me?' <i>(bạn)</i>':''}</b><small>${esc(a.username)} · ${esc(TKR[a.role]||a.role)}${MB[a.uid]?.seenAt?' · mở app '+when(MB[a.uid].seenAt):''}</small></span>${a.locked?'<span class="tktag bad">🔒 Đã khóa</span>':''}<span class="tkc" aria-hidden="true">›</span></button>`}
function tkList(){if(!TKL)return '<div class="empty">Đang tải…</div>';const q=norm(TKQ),hit=TKL.filter(a=>!q||norm(a.name+' '+a.username).includes(q)).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
 return tkAll.map(r=>{const A=hit.filter(a=>a.role===r);return A.length?`<h3 class="tkh">${esc(TKR[r])} (${A.length})</h3><div class="tkl">${A.map(tkRow).join('')}</div>`:''}).join('')||`<div class="empty">${TKL.length?'Không có ai khớp.':'Chưa có tài khoản nào. Bấm <b>+ Tạo tài khoản</b> để thêm nhân viên.'}</div>`}
function tkDrawList(){const many=(TKL||[]).length>8;if(!many)TKQ='';
 if(many&&$('#tk-q')){$('#tk-n').textContent=TKL.length+' tài khoản';$('#tk-l').innerHTML=tkList();return} // giữ ô tìm đang gõ
 $('#tkb').innerHTML=`<h2 style="margin:6px 0">Tài khoản và phân quyền</h2><div class="tkhd"><div><b id="tk-n">${TKL?TKL.length+' tài khoản':''}</b><div class="hint">${TKN?'Bấm vào một người để sửa quyền. Tạo, khóa tài khoản, đổi vai trò: Admin làm ở phần Sản xuất quần áo / bán hàng, mục Nhân viên.':'Bấm vào một người để xem và sửa quyền, mật khẩu, khóa tài khoản.'}</div></div>${TKN?'':'<button class="btn" data-new>+ Tạo tài khoản</button>'}</div>
 ${many?`<input id="tk-q" class="in" type="search" placeholder="Tìm theo tên…" aria-label="Tìm tài khoản" value="${esc(TKQ)}" style="margin-top:10px">`:''}<div id="tk-l">${tkList()}</div>`}
const tkErr='<p class="tke" role="alert"></p>';
const tkOk=(t,o='')=>`${tkErr}<button class="btn" data-ok${o}>${t}</button>`;
const tkPw='<div class="tkp"><input id="tk-pw" class="in" type="password" autocomplete="new-password" maxlength="200"><button class="btn g" type="button" data-eye aria-pressed="false">Hiện</button></div>';
const tkUserH='<div class="hint">Chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.</div>';
const tkMailL=r=>ROLES[r]?'Email (không bắt buộc)':'Email (bắt buộc)';
const tkOpts=r=>tkRoles().map(x=>`<option value="${x}"${x===r?' selected':''}>${esc(TKR[x])}</option>`).join('');
const tkRights=(role,rights)=>ROLES[role]&&!isFixed(role)?RGR.map(([g,L])=>`<div class="tkq"><div><span>${esc(g)}</span><span data-n>${L.filter(([k])=>rights[k]).length}/${L.length}</span></div><div>${L.map(([k,l])=>`<label><input type="checkbox" data-rk="${k}"${rights[k]?' checked':''}>${esc(l)}</label>`).join('')}</div></div>`).join(''):'';
function tkBlocks(a){const self=a.uid===me,B={};
 if(TKN){const q=tkRights(a.role,a.rights||{});B.quyen=`<h3>Vai trò và quyền</h3><p><b>${esc(TKR[a.role]||a.role)}</b>. ${esc(TKH[a.role]||'')}</p>${q&&!self?`<div data-rts>${q}</div>${tkOk('Lưu quyền')}`:''}`;return B}
 B.info=`<h3>Thông tin</h3><label class="f" for="tk-user">Tài khoản (dùng để đăng nhập)</label><input id="tk-user" class="in" value="${esc(a.username)}" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="30">${tkUserH}
  <label class="f" for="tk-name">Tên hiển thị</label><input id="tk-name" class="in" value="${esc(a.name)}" maxlength="80" autocomplete="off">
  <label class="f" for="tk-email">${tkMailL(a.role)}</label><input id="tk-email" class="in" type="email" value="${esc(a.email)}" autocomplete="off">${tkOk('Lưu thông tin')}`;
 B.quyen='<h3>Vai trò và quyền</h3>'+(self?'<p><b>Admin</b>. Có mọi quyền trong app.</p>':`<label class="f" for="tk-role">Vai trò</label><select id="tk-role" class="in">${tkOpts(a.role)}</select><div class="hint" data-rh>${esc(TKH[a.role]||'')}</div><div data-rts>${tkRights(a.role,a.rights||{})}</div>${tkOk('Lưu quyền')}`);
 B.mk=`<h3>Mật khẩu</h3>${self?'<label class="f" for="tk-old">Mật khẩu đang dùng</label><input id="tk-old" class="in" type="password" autocomplete="off">':''}<label class="f" for="tk-pw">Mật khẩu mới (ít nhất 6 ký tự)</label>${tkPw}
  <div class="hint">${self?'Các máy khác đang mở tài khoản này sẽ bị đăng xuất.':'Mật khẩu cũ hết dùng, mọi máy đang đăng nhập bị đăng xuất. Ghi lại để đưa cho nhân viên: lưu xong không xem lại được.'}</div>${tkOk(self?'Đổi mật khẩu':'Đặt lại mật khẩu')}`;
 if(!self)B.khoa=`<h3>Khóa và xóa</h3><div class="hint">${a.locked?'Tài khoản đang khóa, người này không đăng nhập được. Mở khóa thì dùng lại mật khẩu cũ.':'Khóa thì người này bị đăng xuất khỏi mọi máy, mở khóa lại lúc nào cũng được.'} Xóa thì không khôi phục được. Phiếu cũ của họ vẫn giữ.</div>${tkErr}<div class="row"><button class="btn g" type="button" ${a.locked?'data-unlock>Mở khóa':'data-lock>Khóa'}</button><button class="btn r" type="button" data-del>Xóa tài khoản</button></div>`;
 return B}
function tkDetail(){const a=tkGet();if(!a)return;
 if(!$('#tkb .tkg'))$('#tkb').innerHTML='<button class="btn back s" data-back>Danh sách</button><div class="tkt"></div><div class="tkg"></div>';
 $('#tkb .tkt').innerHTML=`<h2>${esc(a.name)}</h2><div class="row"><span class="tku">${esc(a.username)}</span><span class="tktag">${esc(TKR[a.role]||a.role)}</span><span class="tktag${a.locked?' bad':''}">${a.locked?'🔒 Đã khóa':'Đang hoạt động'}</span></div><div class="hint">Mở app gần nhất: ${MB[a.uid]?.seenAt?when(MB[a.uid].seenAt):'chưa lần nào'}</div>`;
 const g=$('#tkb .tkg'),B=tkBlocks(a);
 for(const k of ['info','quyen','mk','khoa']){let f=g.querySelector(`[data-blk=${k}]`);if(!B[k]){f?.remove();continue}
  if(!f){f=document.createElement('form');f.className='card';f.dataset.blk=k;f.noValidate=true;f.autocomplete='off';g.append(f)}
  else if(f.tkHtml===B[k]||tkVals(f)!==f.tkBase)continue;
  f.innerHTML=f.tkHtml=B[k];f.tkBase=tkVals(f)}}
async function tkBack(){if(tkDirty()&&!await ask('Bỏ phần vừa sửa mà chưa lưu?','Bỏ, về danh sách'))return;TKV='';tkDraw();scrollTo(0,0);tkLoad()}
const tkEye=b=>{const i=$('#tk-pw'),on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'Ẩn':'Hiện';b.setAttribute('aria-pressed',on)};
/* chạy một thao tác của khối: lỗi hiện ngay trong khối, xong thì tải lại danh sách */
async function tkRun(box,b,fn,msg){const er=box.querySelector('.tke');er.textContent='';busy(b,true);try{await fn();toast(msg,4000);return true}catch(e){er.textContent=e.message;er.scrollIntoView({block:'nearest'});return false}finally{busy(b,false)}}
async function tkSave(f){const a=tkGet(),k=f.dataset.blk,b=f.querySelector('[data-ok]');if(!a||!b||b.disabled)return;const self=a.uid===me,sent=tkVals(f);let fn,msg;
 if(k==='info'){const u=$('#tk-user'),ten=u.value.trim().toLowerCase(),o={...(u.value!==u.defaultValue?{username:ten}:{}),name:$('#tk-name').value,email:$('#tk-email').value};fn=async()=>{await tkApi().update(a.uid,o);if(self)myUser=ten};msg='Đã lưu thông tin '+$('#tk-name').value.trim()}
 else if(k==='quyen'){const role=TKN?a.role:$('#tk-role').value,rights=Object.fromEntries([...f.querySelectorAll('[data-rk]')].map(i=>[i.dataset.rk,i.checked]));fn=()=>tkApi().update(a.uid,{...(TKN?{}:{role}),...(ROLES[role]?{rights}:{})});msg='Đã lưu quyền cho '+a.name}
 else{const password=$('#tk-pw').value,old=$('#tk-old')?.value;if(password.length<6){f.querySelector('.tke').textContent='Mật khẩu cần ít nhất 6 ký tự';return}
  if(!await ask(self?'Đổi mật khẩu của bạn? Các máy khác đang mở tài khoản này sẽ bị đăng xuất.':`Đặt lại mật khẩu của <b>${esc(a.name)}</b>? Các máy người này đang mở sẽ bị đăng xuất.`,self?'Đổi mật khẩu':'Đặt lại'))return;
  fn=()=>tkApi().password(a.uid,{password,...(self?{old}:{})});msg=self?'Đã đổi mật khẩu':'Đã đặt lại mật khẩu cho '+a.name}
 if(!await tkRun(f,b,fn,msg))return;
 if(tkVals(f)===sent||k==='mk'){f.tkBase=tkVals(f);f.tkHtml=''} // đã lưu: lần vẽ tới lấy số mới, trừ khi vừa sửa thêm
 await tkLoad()}
$('#tkb').addEventListener('submit',e=>{e.preventDefault();tkSave(e.target)});
$('#tkb').addEventListener('input',e=>{if(e.target.id==='tk-q'){TKQ=e.target.value;$('#tk-l').innerHTML=tkList()}});
$('#tkb').addEventListener('change',e=>{const t=e.target,f=t.closest('form'),a=tkGet();if(!f||!a)return;
 if(t.id==='tk-role'){const r=t.value,doi=r!==a.role;f.querySelector('[data-rts]').innerHTML=tkRights(r,doi?rOf(ROLES[r]?.[1]||[]):a.rights||{});f.querySelector('[data-rh]').textContent=(TKH[r]||'')+(doi&&ROLES[r]&&!isFixed(r)?' Quyền dưới đây là quyền mẫu của vai trò mới, tích thêm hoặc bớt rồi lưu.':'');return}
 const q=t.closest('.tkq');if(q)q.querySelector('[data-n]').textContent=q.querySelectorAll('input:checked').length+'/'+q.querySelectorAll('input').length});
$('#tkb').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,a=tkGet();
 if(d.tk){TKV=d.tk;tkDraw();scrollTo(0,0);return}
 if('new' in d)return tkNew();
 if('eye' in d)return tkEye(b);
 if('back' in d)return tkBack();
 if(a&&('lock' in d||'unlock' in d)){const lk='lock' in d;if(lk&&!await ask(`Khóa tài khoản <b>${esc(a.name)}</b>? Các máy người này đang mở sẽ bị đăng xuất ngay.`,'Khóa'))return;
  if(await tkRun(b.closest('form'),b,()=>tkApi().update(a.uid,{locked:lk}),(lk?'Đã khóa ':'Đã mở khóa ')+a.name))await tkLoad();return}
 if(a&&'del' in d){if(!await gate(`Xóa hẳn tài khoản <b>${esc(a.name)}</b> (${esc(a.username)})? Người này bị đăng xuất khỏi mọi máy và không vào lại được. Phiếu và nhật ký cũ vẫn giữ. Xóa rồi không khôi phục được, nghỉ tạm thì nên khóa.`,'Xóa tài khoản'))return;
  if(await tkRun(b.closest('form'),b,async()=>{await tkApi().remove(a.uid);TKV=''},'Đã xóa tài khoản '+a.username)){TKL=TKL.filter(x=>x.uid!==a.uid);tkDraw();scrollTo(0,0)}await tkLoad()}});
/* Hộp tạo tài khoản: lỗi hiện trong hộp, không mất chữ đã gõ. Quyền theo mẫu của vai trò, chỉnh ở màn chi tiết. */
function tkNew(){tPush();sheet(`<form id="tk-new" autocomplete="off" novalidate><h2 style="margin:0">Tạo tài khoản</h2>
 <label class="f" for="tk-user">Tài khoản (dùng để đăng nhập)</label><input id="tk-user" class="in" placeholder="VD: banhang1" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="30">${tkUserH}
 <label class="f" for="tk-name">Tên hiển thị</label><input id="tk-name" class="in" maxlength="80" autocomplete="off">
 <label class="f" for="tk-role">Vai trò</label><select id="tk-role" class="in">${tkOpts('sales')}</select><div class="hint" data-rh>${esc(TKH.sales)}</div>
 <label class="f" for="tk-email">${tkMailL('sales')}</label><input id="tk-email" class="in" type="email" autocomplete="off"><div class="hint">Chỉ để liên hệ và nhận báo cáo, không dùng để đăng nhập.</div>
 <label class="f" for="tk-pw">Mật khẩu ban đầu (ít nhất 6 ký tự)</label>${tkPw}${tkErr}
 <div class="row"><button class="btn" data-create>Tạo tài khoản</button><button class="btn g" type="button" data-x>Đóng</button></div></form>`);
 const f=$('#tk-new');f.oninput=()=>{sheetDirty=true};$('#tk-role').onchange=e=>{f.querySelector('[data-rh]').textContent=TKH[e.target.value]||'';f.querySelector('[for=tk-email]').textContent=tkMailL(e.target.value)};
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('eye' in b.dataset)tkEye(b);else if('x' in b.dataset){sheetDirty=false;close()}};
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[data-create]'),username=$('#tk-user').value.trim().toLowerCase();if(b.disabled)return;
  if(await tkRun(f,b,()=>tkApi().create({username,name:$('#tk-name').value,role:$('#tk-role').value,email:$('#tk-email').value,password:$('#tk-pw').value}),'Đã tạo '+username+'. Đưa tài khoản và mật khẩu cho nhân viên.')){if(f.isConnected){sheetDirty=false;close()}await tkLoad()}}}
