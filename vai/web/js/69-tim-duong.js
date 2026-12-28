/* ===== TÌM ĐƯỜNG TRONG Ô TRÒ CHUYỆN (CR-045) ===== */
/* Gõ hoặc nói tên là ra nút mở đúng chỗ, tìm ngay trong dữ liệu máy đang có, không cần AI, không ghi gì.
   Tin nhắn chỉ nhớ loại và mã của mục (go: [{k,id,br}]); chữ, số nợ trên nút tính lại lúc vẽ, quyền xét lại lúc bấm. */
const TDMAX=8;
const tdW=s=>norm(s).split(/[^a-z0-9]+/).filter(Boolean);
/* chữ đệm trong câu hỏi, không dùng để so tên */
const TDSTOP=new Set('xem mo tim cho toi minh em anh chi co chu voi giup hay hien hien ra vao den toi o tai la cua va thi ma nay kia do nao gi sao the lam cach nhu bao nhieu con het hien tai dang duoc khong nhe nha di a vay muon can hoi noi chuyen thong tin chi tiet trang muc phan man hinh giao dien danh sach tat ca moi cac nhung ten so'.split(' '));
/* cùng dấu, không kể kiểu đặt dấu (hóa, hoá) */
const tdSig=w=>[...w.normalize('NFD')].sort().join('');
const tdKind=k=>()=>{PK=k;$$('#kkind button').forEach(x=>x.classList.toggle('on',x.dataset.k===k));show('khach')};
/* cách gọi, không phải tên */
const TDHO=new Set('anh chi em co chu bac ong ba toi xem mo tim cho khach ncc'.split(' '));
/* việc, màn hình: k là các cụm từ, gõ đúng dấu hoặc không dấu đều nhận; tour, h là mã lối đi từng bước và mục hướng dẫn */
const TDF=[
 {id:'nocong',ic:'📒',t:'Sổ công nợ khách',k:['công nợ','khách nợ','ai nợ','còn nợ','sổ nợ','số nợ'],ok:()=>R('p_view'),go:()=>debtList('customer'),h:'socn'},
 {id:'noncc',ic:'📒',t:'Sổ công nợ nhà cung cấp',k:['công nợ ncc','công nợ nhà cung cấp','nợ ncc','nợ nhà cung cấp'],ok:()=>R('p_view'),go:()=>debtList('supplier'),h:'socn'},
 {id:'nhac',ic:'⏰',t:'Nhắc nợ quá hạn',k:['nhắc nợ','quá hạn','nợ lâu'],ok:()=>R('p_view'),go:tdKind('customer'),tour:'nhac'},
 {id:'ban',ic:'✂️',t:'Bán vải',k:['bán vải','bán hàng','bán lẻ','bán nguyên cây','cắt lẻ','lập phiếu bán','tạo phiếu bán','làm phiếu bán','sale'],ok:()=>R('b_out'),go:()=>show('ban'),tour:'ban'},
 {id:'giu',ic:'📌',t:'Đặt cọc, giữ hàng cho khách',k:['giữ hàng','đặt cọc','đơn giữ','tiền cọc'],ok:()=>R('b_out'),go:()=>{show('ban');later(()=>$('#bholds')?.scrollIntoView({block:'center'}))},tour:'hold'},
 {id:'nhap',ic:'⬇️',t:'Nhập vải',k:['nhập vải','nhập hàng','nhập kho','phiếu nhập'],ok:()=>R('n_in'),go:()=>{show('nhap');if(NMODE!=='in')$('#nmode [data-m=in]')?.click()},tour:'nhap'},
 {id:'dat',ic:'📋',t:'Đơn đặt hàng nhà cung cấp',k:['đặt hàng','đơn đặt','hàng đang về','đang về'],ok:()=>R('n_in'),go:()=>poList(),h:'dathang'},
 {id:'ret',ic:'↩️',t:'Khách trả lại vải',k:['khách trả lại','trả lại vải','khách trả vải','khách trả hàng'],ok:()=>R('n_ret'),go:()=>{show('nhap');$('#nmode [data-m=ret]')?.click()},tour:'ret'},
 {id:'rs',ic:'🔁',t:'Trả vải lỗi cho nhà cung cấp',k:['trả vải lỗi','vải lỗi','trả hàng ncc','trả hàng nhà cung cấp'],ok:()=>R('n_in'),go:()=>$('#hq [data-q=rs]')?.click(),tour:'rs'},
 {id:'kho',ic:'📦',t:'Kho vải',k:['kho vải','tồn kho','xem kho','trang chủ','hàng tồn','kho hàng','còn hàng'],ok:()=>1,go:()=>show('kho'),h:'kho'},
 {id:'mau',ic:'🏷️',t:'Thêm mẫu vải mới',k:['mẫu vải mới','thêm mẫu','thêm mã','tạo mã'],ok:()=>R('k_edit'),go:()=>{show('kho');$('#fnew')?.click()},tour:'mau'},
 {id:'kiem',ic:'📏',t:'Kiểm kê vải',k:['kiểm kê','kiểm kho','đếm hàng'],ok:()=>R('k_edit'),go:()=>{show('kho');$('#fkk')?.click()},tour:'kiem'},
 {id:'quet',ic:'🏷️',t:'Quét tem QR để bán',k:['quét tem','quét mã','quét qr','tem qr','mã qr'],ok:()=>R('b_out'),go:()=>{show('ban');$('#bscan')?.click()},h:'tem'},
 {id:'thu',ic:'💵',t:'Thu chi: thu tiền, trả tiền',k:['thu chi','thu tiền','trả tiền','phiếu thu','phiếu chi','thu nợ','trả nợ'],ok:()=>viewOk('thuchi'),go:()=>show('thuchi'),tour:'thu',h:'tc'},
 {id:'quy',ic:'🏦',t:'Tồn quỹ: tiền mặt, tài khoản',k:['tồn quỹ','tiền mặt','quỹ tiền','sổ quỹ','số dư quỹ','tiền trong két'],ok:canFund,go:()=>fundHist()},
 {id:'chiphi',ic:'💸',t:'Ghi chi phí',k:['chi phí','ghi chi phí','tiền điện','tiền nhà','thuê nhà','tiền thuê'],ok:()=>R('e_edit'),go:()=>expForm(),tour:'cp'},
 {id:'luong',ic:'🧾',t:'Lương nhân viên',k:['lương','bảng lương','trả lương','ứng lương'],ok:()=>R('e_edit'),go:()=>salOpen()},
 {id:'cong',ic:'🗓️',t:'Chấm công nhân viên',k:['chấm công','nghỉ làm','tăng ca','ngày công'],ok:()=>lgOk(),go:()=>window.kpLg?.mo(BR,'cong')},
 {id:'khach',ic:'👥',t:'Khách hàng',k:['khách hàng','danh sách khách','thêm khách'],ok:()=>R('p_view'),go:tdKind('customer'),tour:'kh'},
 {id:'ncc',ic:'🏭',t:'Nhà cung cấp',k:['nhà cung cấp','ncc','danh sách ncc'],ok:()=>R('p_view'),go:tdKind('supplier'),tour:'kh'},
 {id:'don',ic:'🧾',t:'Danh sách phiếu',k:['danh sách phiếu','phiếu','hóa đơn','lịch sử bán','phiếu đã hủy','lịch sử phiếu'],ok:()=>R('d_view'),go:()=>show('don'),h:'phieu'},
 {id:'bc',ic:'📊',t:'Báo cáo lãi lỗ',k:['báo cáo','lãi lỗ','doanh thu','lợi nhuận','doanh số','tiền lãi'],ok:()=>R('r_view'),go:()=>show('baocao'),h:'bc'},
 {id:'chot',ic:'🔐',t:'Chốt sổ cuối ngày',k:['chốt sổ','chốt ngày','cuối ngày'],ok:()=>R('p_pay')||R('r_view'),go:()=>closeDay(),tour:'chot'},
 {id:'giao',ic:'🚚',t:'Bàn giao: giao hàng, việc cắt',k:['bàn giao','giao hàng','đơn giao','việc cắt','chờ giao'],ok:()=>viewOk('bangiao'),go:()=>show('bangiao'),h:'giao'},
 {id:'nv',ic:'🧑‍💼',t:'Tài khoản nhân viên, phân quyền',k:['nhân viên','tài khoản nhân viên','phân quyền','tài khoản','cấp quyền'],ok:()=>viewOk('nhanvien'),go:()=>{TKV='';show('nhanvien')},tour:'nv'},
 {id:'cn',ic:'🏪',t:'Chi nhánh',k:['chi nhánh','cửa hàng chính','đổi nơi'],ok:()=>full||BRS.length>0,go:()=>brView(),h:'cn'},
 {id:'cai',ic:'⚙️',t:'Thông tin cửa hàng, cài đặt',k:['cài đặt','thông tin cửa hàng','mật mã','đổi mật mã','sao lưu'],ok:()=>R('a_shop'),go:()=>$('#gear').click(),h:'set'},
 {id:'nky',ic:'📋',t:'Nhật ký thao tác',k:['nhật ký','ai sửa','ai hủy'],ok:()=>R('d_cancel')||R('r_view'),go:()=>logView(),h:'phieu'},
 {id:'dauky',ic:'📥',t:'Số dư đầu kỳ',k:['đầu kỳ','số dư kỳ trước','nợ cũ'],ok:()=>full,go:()=>obHub(),tour:'dauky'},
 {id:'hd',ic:'📖',t:'Hướng dẫn sử dụng',k:['hướng dẫn','cách dùng'],ok:()=>1,go:()=>helpView()}];
/* người giao, người cắt: chỉ việc của mình */
const TDFW=[
 {id:'w-lap',ic:'➕',t:'Lập đơn giao',k:['lập đơn','tạo đơn','đơn mới'],ok:()=>myRole==='shipper',go:()=>$('#wk-new').click()},
 {id:'w-tim',ic:'🔍',t:'Tìm mã hàng còn bao nhiêu, ở đâu',k:['còn hàng','tồn kho','tìm mã','mã hàng'],ok:()=>myRole==='shipper',go:()=>$('#wk-q').focus()},
 {id:'w-viec',ic:'🚚',t:'Việc của tôi',k:['đơn giao','giao hàng','việc cắt','việc của tôi','đơn của tôi','việc'],ok:()=>1,go:()=>window.scrollTo(0,0)}];
const tdFs=()=>isWorker(myRole)?TDFW:TDF;
const tdJob=()=>myRole==='cutter'?CW:WK;
/* Một mục → {ic,t,s,open}; null khi không còn hoặc người này không có quyền */
function tdInfo(g){const w=isWorker(myRole);
 if(g.k==='f'){const f=tdFs().find(x=>x.id===g.id);return f&&f.ok()?{ic:f.ic,t:f.t,s:'Mở màn này',open:f.go}:null}
 if(w){const j=g.k==='wk'&&tdJob()[g.id];return j?{ic:'🚚',t:j.to||j.no||'Việc cắt',s:(j.lines||[]).map(l=>l.name).join(', '),open:()=>tdCard(g.id)}:null}
 const br=x=>BRS.length?brName(brOf(x)):'';const S=(...a)=>a.filter(Boolean).join(' · ');
 if(g.k==='pa'){const p=RAW.PA[g.id];if(!p||!R('p_view'))return null;const b=atPlace(brOf(p),()=>({v:balance(g.id),c:isCny(p)?cnyBal(g.id):null})),sup=isOwe(p.kind),M=b.c!=null?cnyF(Math.abs(b.c)):money(Math.abs(b.v)),v=b.c??b.v;
  return{ic:sup?'🏭':'👤',t:p.name,br:brOf(p),s:S(DKL[p.kind],v>0?(sup?'shop nợ ':'đang nợ ')+M:v<0?'dư '+M:'không nợ',br(p)),open:()=>partnerView(g.id)}}
 if(g.k==='fab'){const f=F[g.id];if(!f)return null;const s=stockAll()[g.id];return{ic:'📦',t:S(f.code,f.name),s:f.off?'Đã dừng kinh doanh':'còn '+qf(s?.q||0)+' '+un(f)+(BRS.length?' ở mọi nơi':''),open:()=>fabView(g.id)}}
 if(g.k==='mv'){const m=RAW.MV.find(x=>x.id===g.id);if(!m||!R('d_view'))return null;return{ic:'🧾',t:TYP[m.type]+' '+m.no,br:brOf(m),s:S(m.type==='adj'||m.type==='tr'?'':partyOf(m.partner,m.type),fdate(m.at),br(m)),open:()=>slipView(g.id)}}
 if(g.k==='h'){const h=RAW.H[g.id];if(!h||!R('b_out'))return null;return{ic:'📌',t:'Giữ hàng cho '+partyOf(h.partner),br:brOf(h),s:S(fdate(h.at),br(h)),open:()=>holdView(g.id)}}
 if(g.k==='dl'){const d=RAW.DL[g.id];if(!d||!viewOk('bangiao'))return null;return{ic:'🚚',t:'Đơn giao '+d.no,br:brOf(d),s:S(dvTo(d),br(d)),open:()=>dvView(g.id)}}
 if(g.k==='po'){const o=RAW.PO[g.id];if(!o||!R('n_in'))return null;return{ic:'📋',t:'Đơn đặt '+o.no,br:brOf(o),s:S(partyOf(o.partner),poOpen(o)?'đang về':'đã xong',br(o)),open:()=>poView(g.id)}}
 if(g.k==='ex'){const x=RAW.EX.find(e=>e.id===g.id);if(!x||!R('e_edit'))return null;return{ic:'💸',t:x.note||ECAT[x.cat]||'Chi phí',br:brOf(x),s:S(money(Math.abs(+x.amount||0)),fdate(x.at),br(x)),open:()=>expForm(g.id)}}
 if(g.k==='tk'){const a=(TKL||[]).find(x=>x.uid===g.id);if(!a||!viewOk('nhanvien'))return null;return{ic:'🧑‍💼',t:a.name,s:'Tài khoản '+(TKR[a.role]||''),open:()=>{TKV=g.id;show('nhanvien')}}}
 if(g.k==='sal'){if(!R('e_edit'))return null;const e=tdSal().find(x=>x.key===g.id);return e?{ic:'🧾',t:e.name,br:e.br,s:S('Lương nhân viên',BRS.length?brName(e.br):''),open:()=>salOpen(e.br)}:null}
 if(g.k==='br'){const o=LOCS().find(l=>l.id===g.id);return o?{ic:'🏪',t:o.name,s:o.id===BR?'Đang làm ở đây':'Chuyển sang nơi này',br:o.id,open:()=>show('kho')}:null}
 return null}
const partyOf=(id,t)=>RAW.PA[id]?.name||(t==='in'||t==='rs'?'NCC đã xóa':'Khách lẻ');
/* người có tên trong bảng lương của từng nơi */
const tdSal=()=>LGON()?Object.entries(EMPS).map(([id,e])=>({name:e.name,br:e.br||'',key:id})):LOCS().flatMap(l=>atPlace(l.id,()=>stRoster().list).map(x=>({name:x.name,br:l.id,key:l.id+'|'+nameKey(x.name)}))).filter(x=>x.name);
function tdCard(id){const e=[...$$('#wk-l [data-w],#ct-l [data-w]')].find(x=>x.dataset.w===id);if(!e)return;e.scrollIntoView({block:'center'});e.classList.add('tdhit');setTimeout(()=>e.classList.remove('tdhit'),2500)}
/* Tìm: trả {t, go, tours, see}; go rỗng là không khớp gì */
function tdFind(text){const q=' '+tdW(text).join(' ')+' ',raw=String(text).toLowerCase().normalize('NFC'),has=p=>q.includes(' '+p+' ');
 const RW=raw.split(/[^\p{L}\d]+/u).filter(Boolean),RS=RW.map(tdSig),hasV=v=>{const T=v.split(' ');return RW.some((_,i)=>T.every((t,j)=>RS[i+j]===tdSig(t)||RW[i+j]===norm(t)))};
 /* việc: cụm dài thắng cụm ngắn nằm trong nó */
 let fs=tdFs().map(f=>({f,p:norm(f.k.filter(hasV).sort((a,b)=>b.length-a.length)[0])})).filter(x=>x.p);
 fs=fs.filter(x=>!fs.some(y=>y!==x&&y.p.length>x.p.length&&(' '+y.p+' ').includes(' '+x.p+' '))).sort((a,b)=>b.p.length-a.p.length);
 const deny=fs.filter(x=>!x.f.ok()).map(x=>x.f.t);
 /* phần còn lại của câu là tên */
 let rest=q;for(const x of fs)rest=rest.replace(' '+x.p+' ',' ');for(const p of ['khach hang','khach','nha cung cap','ncc','nhan vien','don hang','don','phieu','hoa don','ma vai','vai','chi nhanh','hang'])rest=rest.replace(' '+p+' ',' ');
 const core=[...new Set(rest.trim().split(' ').filter(w=>w&&!TDSTOP.has(w)))];
 /* chữ thường dùng cũng có thể là tên (Minh, Hiền, Bảo, Hằng): tính là tên khi gõ đúng dấu, hoặc gõ không dấu mà câu không còn chữ nào khác */
 const used=new Set(fs.filter(x=>x.p.includes(' ')).flatMap(x=>x.p.split(' '))),soft=RW.map(r=>[r,norm(r)]).filter(([,w])=>w.length>1&&!core.includes(w)&&!used.has(w)&&!TDHO.has(w));
 const hint={pa:has('khach')||has('ncc')||has('nha cung cap')||has('no'),fab:has('vai')||has('ma')||has('ton'),mv:has('phieu')||has('hoa don')||has('don'),tk:has('nhan vien')||has('tai khoan'),sal:has('luong')||has('nhan vien'),br:has('chi nhanh'),h:has('giu')||has('coc'),dl:has('giao'),po:has('dat'),ex:has('chi phi')};
 const code=raw.split(/\s+/).map(w=>norm(w).replace(/[^a-z0-9]/g,'')).filter(w=>w.length>=4&&/\d/.test(w));
 const C=[],nm=(k,id,name,extra,br)=>{const W=tdW(name),X=tdW(extra||'');if(!W.length&&!X.length)return;let s=0,n=0;
   for(const w of core){if(W.includes(w)){s+=10;n++}else if(X.includes(w)){s+=8;n++}else if(w.length>=3&&[...W,...X].some(x=>x.startsWith(w))){s+=5;n++}}
   if(k!=='fab'){const NW=String(name||'').toLowerCase().normalize('NFC').split(/[^\p{L}\d]+/u);for(const [r,w] of soft)if(NW.includes(r)||!core.length&&r===w&&W.includes(w)){s+=9;n++}}
   const all=W.length&&has(W.join(' '))&&W.some(w=>w.length>1||W.length>1);if(all)s+=30+W.length*5;if(!n&&!all)return;
   if(!all&&n<core.length)s-=6*(core.length-n);if(name&&raw.includes(String(name).toLowerCase().normalize('NFC')))s+=6;else if(core.length&&raw.split(/\s+/).some(w=>w.length>1&&String(name).toLowerCase().normalize('NFC').split(/\s+/).includes(w)))s+=3;
   if(hint[k])s+=8;if((br??BR)===BR)s+=2;C.push({k,id,br,s,n:all?99:n})};
 const no=(k,id,x)=>{const c=norm(x.no).replace(/[^a-z0-9]/g,'');if(c&&code.some(w=>c.includes(w)))C.push({k,id,br:brOf(x),s:60,n:99})};
 if(isWorker(myRole)){for(const [id,j] of Object.entries(tdJob())){nm('wk',id,j.to||'',[j.no,j.addr,...(j.lines||[]).map(l=>l.name+' '+(l.color||''))].join(' '));no('wk',id,j)}}
 else{
  if(R('p_view'))for(const [id,p] of Object.entries(RAW.PA))nm('pa',id,p.name,p.phone,brOf(p));
  for(const [id,f] of Object.entries(F))nm('fab',id,f.code,f.name);
  if(R('d_view')&&code.length)for(const m of RAW.MV)no('mv',m.id,m);
  if(R('b_out')&&hint.h)for(const [id,h] of Object.entries(RAW.H))if(h.status==='open')nm('h',id,partyOf(h.partner),'',brOf(h));
  if(viewOk('bangiao'))for(const [id,d] of Object.entries(RAW.DL)){no('dl',id,d);if(hint.dl)nm('dl',id,dvTo(d),'',brOf(d))}
  if(R('n_in'))for(const [id,o] of Object.entries(RAW.PO)){no('po',id,o);if(hint.po)nm('po',id,partyOf(o.partner),'',brOf(o))}
  if(R('e_edit')){for(const x of RAW.EX)if(x.note&&hint.ex)nm('ex',x.id,x.note,'',brOf(x));for(const x of tdSal())nm('sal',x.key,x.name,'',x.br)}
  if(viewOk('nhanvien'))for(const a of TKL||[])nm('tk',a.uid,a.name,a.username);
  for(const l of BRS.length?LOCS():[])nm('br',l.id,l.name,'',l.id);
 }
 const best=Math.max(0,...C.map(c=>c.n)),hit=C.filter(c=>c.n===99||c.n===best&&best>=Math.ceil(core.length/2)).sort((a,b)=>b.s-a.s);
 /* hỏi phiếu, đơn của một người: thêm 3 phiếu mới nhất của người đó */
 const seen=new Set(),L=hit.filter(c=>!seen.has(c.k+c.id)&&seen.add(c.k+c.id)),p0=L.find(c=>c.k==='pa');
 if(p0&&hint.mv&&R('d_view'))L.splice(L.indexOf(p0)+1,0,...RAW.MV.filter(m=>m.partner===p0.id).sort((a,b)=>b.at-a.at).slice(0,3).map(m=>({k:'mv',id:m.id})));
 const F1=fs.filter(x=>x.f.ok()).slice(0,L.length?2:4),go=[...L.slice(0,TDMAX-F1.length),...F1.map(x=>({k:'f',id:x.f.id}))].map(({k,id})=>({k,id})).filter(tdInfo);
 const top=F1[0]?.f,tours=top?.tour&&!L.length&&tourOf(top.tour)?[top.tour]:[],see=top?.h&&!isWorker(myRole)?[top.h]:[];
 const no1=deny.length&&!F1.length?`Bạn chưa được cấp quyền xem **${deny[0]}**. Cần dùng thì báo chủ shop cấp quyền.`:'';
 const t=go.length?(no1?no1+'\n':'')+(L.length>TDMAX-F1.length?`Có ${L.length} mục khớp, đây là ${go.length} mục gần nhất. Gõ rõ tên hơn để lọc bớt.`:go.length>1?'Bấm vào mục cần xem:':'Bấm để mở:'):no1||'Không tìm thấy mục nào khớp trong phần bạn được xem. Thử gõ tên khách, mã vải, số phiếu hoặc tên việc, ví dụ "công nợ khách", "chốt sổ".';
 return{t,go,tours,see}}
/* chỉ vẽ nút của 40 tin gần nhất: mỗi nút tính lại công nợ, tồn kho lúc vẽ */
const tdBtns=(m,i)=>(i<CH.length-40?[]:m.go||[]).map((g,j)=>{const x=tdInfo(g);return x?`<button class="tdgo" data-td="${i}:${j}"><span aria-hidden="true">${x.ic}</span><span><b>${esc(x.t)}</b><small>${esc(x.s||'')}</small></span></button>`:''}).join('');
/* Bấm một mục: đóng ô trò chuyện, đổi nơi nếu cần, rồi mở */
async function tdOpen(g){const x=g&&tdInfo(g);if(!x)return toast('Mục này không còn, hoặc bạn không còn quyền xem');
 if(TSTK.some(s=>s.dirty)&&!await ask('Bỏ phần đang điền dở để mở mục này?','Bỏ, mở'))return;
 if(x.br!==undefined&&x.br!==BR&&dHas()&&!await ask('Đang có phiếu làm dở. Mục này ở <b>'+esc(brName(x.br))+'</b>, chuyển sang đó thì phiếu đang làm bị bỏ. Chuyển không?','Chuyển'))return;
 sheetDirty=false;TSTK=[];TOOL=false;close0();tBk();
 if(x.br!==undefined&&x.br!==BR){brSet(x.br);later(()=>{const y=tdInfo(g);if(y)y.open()});return}
 x.open()}
/* gọi từ chatSend: true là đã trả lời xong, không cần AI */
async function tdAsk(t){if(viewOk('nhanvien')&&!isWorker(myRole)&&!TKL)await tkLoad();const r=tdFind(t);if(!r.go.length&&sample)return false;
 CH.push({r:'user',t,at:Date.now()},{r:'assistant',at:Date.now(),links:[],...r});chSave();chatRender();return true}
