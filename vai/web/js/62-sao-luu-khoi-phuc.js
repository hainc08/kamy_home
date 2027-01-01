/* ================= SAO LƯU, KHÔI PHỤC, XÓA TOÀN BỘ, QUÊN MẬT MÃ ================= */
const BKC=['fabrics','rolls','moves','partners','payments','expenses','holds','closings','funds','logs','voids','deliv','cutjobs','chat','porders','emps','attend'];
/* đọc đủ 1 bảng từ máy chủ: bỏ qua bản tạm lưu trên máy (fromCache), vì bản tạm có thể thiếu dòng */
function bkOne(c){return new Promise(res=>{let done=false,last=null,un=null,tm=0;const fin=(s,ok)=>{if(done)return;done=true;clearTimeout(tm);const r={};(s?.docs||[]).forEach(d=>r[d.id]=d.data());res({r,ok});setTimeout(()=>{try{typeof un==='function'&&un()}catch{}},0)};
 tm=setTimeout(()=>fin(last,false),15000);
 try{un=db.collection(c).onSnapshot(s=>{last=s;if(!s?.metadata?.fromCache)fin(s,true)},()=>fin(last,false))}catch{fin(null,false)}})}
async function bkData(){const o={},bad=[];for(const c of BKC){const {r,ok}=await bkOne(c);o[c]=r;if(!ok)bad.push(c)}o.settings={};for(const k of ['shop','costs','branches','luong']){try{const d=await db.doc('settings/'+k).get();if(d.exists)o.settings[k]=d.data()}catch{bad.push('settings/'+k)}}o.bad=bad;return o}
/* một ô Excel chứa tối đa 32.767 ký tự, bản ghi dài hơn làm hỏng cả file: cắt ra các cột data, data2… và nối lại khi khôi phục (LT-011) */
function bkRow(id,v){const s=JSON.stringify(v),o=[id];for(let i=0;i<s.length;){let j=Math.min(s.length,i+32000);if(j<s.length&&/[\ud800-\udbff]/.test(s[j-1]))j--;o.push(s.slice(i,j));i=j}return o}
const bkVal=r=>JSON.parse(r.slice(1).map(x=>x??'').join(''));
async function bkSave(btn,tag){if(!DL)return toast('Máy này chưa cho lưu file. Hãy mở app trên claude.ai.',4500),false;busy(btn,true);
 try{await xlsLoad();const X=window.XLSX,wb=X.utils.book_new(),D=await bkData();let n=0;if(D.bad.length){toast('Chưa đọc đủ dữ liệu từ máy chủ, chưa sao lưu. Kiểm tra mạng rồi thử lại.',5000);return false}
  const info=[['SAO LƯU DỮ LIỆU '+(SHOP.name||'Kamy vải')],['Lập lúc',when(Date.now())],['Người lập',myName||''],['Ghi chú','File này dùng để khôi phục trong ⚙ > Khôi phục từ file sao lưu. Không sửa cột id, data.'],[]];
  for(const c of BKC){const rows=Object.entries(D[c]||{});n+=rows.length;info.push([c,rows.length+' dòng']);X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['id','data'],...rows.map(([id,v])=>bkRow(id,v))]),c)}
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['id','data'],...Object.entries(D.settings).map(([id,v])=>bkRow(id,v))]),'settings');
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(info),'thong-tin');wb.SheetNames.unshift(wb.SheetNames.pop());
  const data=new Uint8Array(X.write(wb,{type:'array',bookType:'xlsx'}));const fn='sao-luu-kamy-vai-'+(tag?tag+'-':'')+fstamp()+'.xlsx';
  const r=await DL.save({filename:fn,data});if(r?.status!=='saved'){toast('Chưa lưu được file sao lưu');return false}
  toast('Đã lưu file sao lưu '+fn+' ('+n+' dòng)',4500);logIt('backup',fn+' · '+n+' dòng');return true}
 catch(e){toast(e?.code==='declined'?'Bạn đã hủy lưu file':'Chưa sao lưu được: '+(e?.message||e?.code||'lỗi'),5000);return false}finally{busy(btn,false)}}
/* số dòng nghiệp vụ đang có (không kể nhật ký, tin nhắn); null = chưa đọc đủ */
async function bkLeft(){const D=await bkData();return D.bad.length?null:BKC.filter(c=>c!=='logs'&&c!=='chat').reduce((a,c)=>a+Object.keys(D[c]).length,0)}
/* chỉ khôi phục vào dữ liệu trống: ghi đè lên phiếu mới hơn làm lệch kho, tiền (CR-022) */
async function bkRestore(file){if(!isOwn)return toast('Chỉ admin khôi phục được');
 {const n=await bkLeft();if(n==null)return toast('Chưa đọc đủ dữ liệu từ máy chủ, chưa khôi phục. Kiểm tra mạng rồi thử lại.',5000);
  if(n){sheet(`<h2>Chưa khôi phục được</h2><p>App đang có <b>${n} dòng</b> dữ liệu. Khôi phục đè lên thì phiếu cũ và phiếu mới lẫn vào nhau, sai kho và tiền.</p><p>Làm lần lượt: <b>1.</b> Lưu file sao lưu của dữ liệu hiện tại. <b>2.</b> Xóa toàn bộ dữ liệu. <b>3.</b> Chọn lại file cần khôi phục.</p><div class="row" style="margin-top:12px"><button class="btn" data-bk>💾 Lưu file sao lưu</button><button class="btn r s" data-wp>🗑 Xóa toàn bộ dữ liệu</button><button class="btn back" data-x>Quay lại</button></div>`);
   $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('bk' in b.dataset)return bkSave(b,'truoc-khi-khoi-phuc');if('wp' in b.dataset)return wipeAll(b);if('x' in b.dataset)close()};return}}
 let ghi=false;try{await xlsLoad();const X=window.XLSX;const wb=X.read(new Uint8Array(await file.arrayBuffer()),{type:'array'});const D={};let n=0;
  for(const c of [...BKC,'settings']){const ws=wb.Sheets[c];if(!ws)continue;const rows=X.utils.sheet_to_json(ws,{header:1}).slice(1).filter(r=>r[0]&&r[1]);D[c]=rows.map(r=>[String(r[0]),bkVal(r)]);n+=rows.length}
  if(!n)return toast('File này không phải file sao lưu của app');
  if(!await gate(`Khôi phục <b>${n}</b> dòng dữ liệu từ file <b>${esc(file.name)}</b>? `,'Khôi phục'))return;
  toast('Đang khôi phục…',20000);ghi=true;const W=[];for(const c of Object.keys(D))for(const [id,v] of D[c]){if(c==='settings'&&id==='shop')v.liqh=SHOP.liqh||v.liqh;W.push((dbRaw||db).doc(c+'/'+id).set(v,{raw:1}));if(W.length>=40){await Promise.all(W.splice(0))}}await Promise.all(W);
  /* file ghi mã đã dừng mà kho hiện tại vẫn còn hàng của mã đó: mở lại để hàng không bị ẩn */
  await zz(50);await Promise.all(Object.keys(F).filter(id=>F[id].off&&offWhy(id).length).map(id=>{const {off,offBy,...d}=F[id];return db.doc('fabrics/'+id).set(d,{raw:1})}));
  logIt('restore',file.name+' · '+n+' dòng');toast('Đã khôi phục '+n+' dòng dữ liệu',4500);close();later(render)}catch(e){toast(ghi?'Khôi phục dở dang: '+wErr(e)+'. Xóa toàn bộ dữ liệu rồi khôi phục lại từ đầu.':'Không đọc được file sao lưu: '+(e?.message||'lỗi'),ghi?15000:5000)}}
async function wipeAll(btn){if(!isOwn)return toast('Chỉ admin mới xóa được toàn bộ dữ liệu');
 if(!await gate('Xóa <b>toàn bộ dữ liệu</b>: mẫu vải, cây vải, phiếu, khách, NCC, thu chi, chi phí, tồn quỹ, giữ hàng, chốt sổ, phiếu đã hủy, danh sách nhân viên, chấm công, lương, nhật ký thao tác'+(BRS.length?', ở cửa hàng chính và mọi chi nhánh':'')+'.','Tiếp tục'))return;
 sheet(`<h2 style="color:#dc2626">Xóa toàn bộ dữ liệu</h2><p>Gõ đúng chữ <b>XOA HET</b> rồi bấm <b>Xóa hết</b>.</p>
 <input id="wp-t" class="in" placeholder="Gõ XOA HET" autocomplete="off" style="text-transform:uppercase"><p class="hint">Giữ lại: thông tin cửa hàng, mật mã, tài khoản, danh sách chi nhánh. Muốn giữ bản sao dữ liệu thì bấm <b>Lưu file sao lưu</b> trước (không bắt buộc), sau này khôi phục được từ file đó.</p>
 <div class="row" style="margin-top:12px"><button class="btn r" data-go>🗑 Xóa hết</button><button class="btn g" data-bk>💾 Lưu file sao lưu</button><button class="btn back" data-x>Quay lại</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();if('bk' in b.dataset)return bkSave(b,'truoc-khi-xoa');if(!('go' in b.dataset))return;
  if(norm($('#wp-t').value).replace(/\s+/g,' ').trim()!=='xoa het')return toast('Gõ đúng chữ XOA HET để xác nhận');
  busy(b,true);const lb=b.textContent;try{const r=await wipeRun(k=>{b.textContent='Đang xóa… '+k+' dòng'});b.textContent=lb;wipeLocal();
   if(r.left){busy(b,false);logIt('wipe','Xóa toàn bộ dữ liệu · '+r.n+' dòng, còn '+r.left+' dòng chưa xóa được');toast('Đã xóa '+r.n+' dòng, còn '+r.left+' dòng chưa xóa được. Bấm "Xóa hết" lần nữa để xóa nốt.',7000);later(render);return}
   F={};RL={};MV=[];PA={};PY=[];EX=[];H={};CL={};COSTS={items:[]};LOGS=[];VO=[];FU=[];COSTA={items:[]};Object.assign(RAW,{RL:{},MV:[],PA:{},PY:[],EX:[],H:{},FU:[],DL:{},CJ:{}});DLV={};EMPS={};ATT={};LSET={};
   close();toast('Đã xóa sạch '+r.n+' dòng dữ liệu.',5000);later(render)}catch(er){b.textContent=lb;busy(b,false);toast('Xóa chưa xong: '+wErr(er)+'. Bấm xóa lại để xóa nốt.',6000);later(render)}}}
/* xóa từng dòng, mỗi lúc 3 dòng, gặp giới hạn tốc độ thì chờ rồi thử lại; xóa xong đọc lại máy chủ, còn sót thì xóa tiếp */
const zz=ms=>new Promise(r=>setTimeout(r,ms));
async function delOne(path){for(let k=0;;k++){try{await db.doc(path).delete({raw:1});return}catch(e){const c=e?.code;if(k>=7||c==='invalid_argument'||c==='revoked'||c==='not_granted'||c==='capability_disabled')throw e;await zz(Math.min(8000,400*2**k)+Math.random()*300)}}}
async function wipeIds(){const D=await bkData();const ids=[];for(const c of BKC)for(const id of Object.keys(D[c]||{}))ids.push(c+'/'+id);for(const k of ['costs','luong'])if(D.settings[k])ids.push('settings/'+k);return {ids,bad:D.bad.length}}
async function wipeRun(prog){let n=0;
 for(let pass=0;pass<6;pass++){const {ids,bad}=await wipeIds();if(!ids.length&&!bad)return {n,left:0};if(!ids.length){await zz(2000);continue}
  let i=0;const work=async()=>{while(i<ids.length){const p=ids[i++];await delOne(p);n++;prog(n)}};await Promise.all([work(),work(),work()]);await zz(600)}
 const {ids,bad}=await wipeIds();return {n,left:ids.length||(bad?1:0)}}
/* xóa các phiếu đang soạn dở (nháp) trên máy này */
function wipeLocal(){try{dvOff();NB=[newNB()];SL=[newSL()];BX=newBX();NP='';BP='';BLE=false;BCH=BDATE='';NCHK=BCHK=false;NPAY='';NMETH='cash';NSHIP='';NSPAY='';NSMETH='cash';NDATE='';NNOTE='';NPO='';EDITNO='';EDITID='';EDOLD='';EDC='';BEDIT=null;BHOLD='';OBS=null;OBD=null;PIMG=[]}catch{}
 try{for(const k of Object.keys(localStorage))if(k.startsWith('kv_draft_'))localStorage.removeItem(k)}catch{}DLAST=''}
function pinReset(){if(!isOwn)return toast('Chỉ admin mới đặt lại được mật mã');
 sheet(`<h2>Quên mật mã</h2><p>Bạn đang đăng nhập bằng <b>tài khoản admin</b>, nên được đặt lại mật mã chung mà không cần mật mã cũ.<br>Mật mã này dùng cho thanh lý, sửa, hủy phiếu, xóa và xóa toàn bộ dữ liệu.</p>
 <div class="fbg2"><div><label class="f" for="pr-1">Mật mã mới</label><input id="pr-1" class="in" type="password" inputmode="numeric" autocomplete="new-password"></div><div><label class="f" for="pr-2">Nhập lại</label><input id="pr-2" class="in" type="password" inputmode="numeric" autocomplete="new-password"></div></div>
 <div class="row" style="margin-top:12px"><button class="btn" data-sv>Đặt mật mã mới</button><button class="btn back" data-x>Quay lại</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();if(!('sv' in b.dataset)||!need())return;
  const a=$('#pr-1').value.trim(),c=$('#pr-2').value.trim();if(a.length<4)return toast('Mật mã cần ít nhất 4 ký tự');if(a!==c)return toast('Hai lần nhập không giống nhau');
  busy(b,true);try{const d={...SHOP,liqh:await pinHash(a)};await db.doc('settings/shop').set(d);SHOP=d;logIt('pin','Admin đặt lại mật mã (quên mật mã)');close();toast('Đã đặt mật mã mới')}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
