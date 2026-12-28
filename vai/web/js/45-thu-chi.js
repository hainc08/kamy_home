/* ================= THU CHI (CR-018): gom mọi khoản tiền vào, ra về một màn. Chỉ đọc fundLines() nên luôn khớp tồn quỹ; các nút mở lại hộp đã có ================= */
const TCK={cin:'Khách trả',sout:'Trả NCC',svc:'Trả vận chuyển, dịch vụ',rout:'Hoàn tiền khách',sin:'Được hoàn tiền',exp:'Chi phí',inv:'Chi đầu tư',inc:'Thu khác',fund:'Góp, rút quỹ'};
const TCEX=['svc','exp','inv','inc'];
let TCP='month',TCF='',TCA='',TCN=100;
/* chỉ có quyền ghi chi phí: chỉ thấy khoản chi phí, đầu tư, thu khác, không thấy tiền của khách, NCC và tồn quỹ */
const tcAll=()=>R('p_pay');
const tcKind=({k,x})=>k==='fu'?'fund':k==='ex'?(isCost(x)?'exp':x.cat):x.dir==='in'?(isOwe(PA[x.partner]?.kind)?'sin':'cin'):PA[x.partner]?.kind==='supplier'?'sout':PA[x.partner]?.kind==='service'?(payInv(x)?'inv':'svc'):'rout';
/* dòng tiền trong [a,z): {at, v, acc, kind, name, no, note, by, on, ref: dòng gốc của fundLines}, mới nhất trước */
function tcLines(a,z,{kind='',acc='',q=''}={}){const nq=norm(q),all=tcAll();
 return fundLines().filter(l=>l.at>=a&&l.at<z&&(all||l.k==='ex'||l.x.exp)&&(!acc||l.acc===acc)).map(l=>{const x=l.x,kd=tcKind(l),no=(x.move&&MV.find(m=>m.id===x.move)?.no)||'';
  const note=x.note&&!(no&&x.note.includes(no))?x.note:'',name=l.k==='py'?(x.hold?'Cọc · ':'')+pName(x.partner):note||(l.k==='ex'?ECAT[x.cat]||'Khác':TCK.fund);
  return{at:l.at,v:l.v,acc:l.acc,kind:kd,name,no,note:l.k==='py'?note:kd==='exp'&&note?ECAT[x.cat]||'Khác':'',by:x.by||'',on:l.on,ref:l}})
  .filter(l=>(!kind||l.kind===kind)&&(!nq||norm([l.name,l.no,l.note,l.by,TCK[l.kind]].join(' ')).includes(nq)))
  .sort((x,y)=>y.at-x.at||(y.ref.k==='fu')-(x.ref.k==='fu'))}
const tcSum=L=>L.reduce((s,l)=>{if(l.on)s[l.v<0?'out':'in']+=Math.abs(l.v);return s},{in:0,out:0});
const tcNow=()=>tcLines(...rng(TCP),{kind:TCF,acc:TCA,q:$('#tcq').value});
function renderThuChi(){const all=tcAll(),ex=R('e_edit');perSeg($('#tcper'),TCP,p=>{TCP=p;TCN=100;renderThuChi()});
 $('#tch').textContent='Thu chi'+(BRS.length?' · '+brName(BR):'');
 $$('#tcb [data-tc]').forEach(b=>b.hidden=!(['in','out','fund'].includes(b.dataset.tc)?all:ex));
 $('#tcfix').innerHTML=fixNote();
 {const ks=Object.keys(TCK).filter(k=>all||TCEX.includes(k));if(!ks.includes(TCF))TCF='';$('#tck').innerHTML='<option value="">Tất cả các loại</option>'+ks.map(k=>`<option value="${k}"${k===TCF?' selected':''}>${TCK[k]}</option>`).join('')}
 $$('#tca button').forEach(b=>b.classList.toggle('on',b.dataset.a===TCA));
 const L=tcNow(),S=tcSum(L),F0=all?fundBal():null,miss=F0?fundMiss(F0):null;
 $('#tckp').innerHTML=`<div><b>${money(S.in)}</b><span>tiền vào</span></div><div><b>${money(S.out)}</b><span>tiền ra</span></div>${F0?`<div class="${F0.cash<0?'bad':''}"><b>${money(F0.cash)}</b><span>💵 tiền mặt đang có</span></div><div class="${F0.bank<0?'bad':''}"><b>${money(F0.bank)}</b><span>🏦 tài khoản đang có</span></div>`:''}`;
 $('#tcn').innerHTML=`${L.length} khoản. Khoản ghi nợ chưa trả chưa tính ở đây, trả lúc nào mới hiện lúc đó.${miss!=null?` Chưa nhập số dư đầu${miss}: bấm <b>Góp, rút quỹ</b> để nhập.`:''}`;
 $('#tclist').innerHTML=L.slice(0,TCN).map((l,i)=>`<div class="pr" data-tci="${i}"${l.on?'':' style="opacity:.6"'}><div><div class="nm"><span class="tp ${l.v<0?'pout':'pin'}">${TCK[l.kind]}</span>${esc(l.name)}</div><div class="sb">${when(l.at)} · ${FACC[l.acc].toLowerCase()}${l.no?' · '+esc(l.no):''}${l.note?' · '+esc(l.note):''}${l.by?' · '+esc(l.by):''}${l.on?'':' · trước lúc nhập số dư, không cộng vào quỹ'}</div></div><div class="bl ${l.v<0?'':'tcin'}">${l.v<0?'−':'+'} ${money(Math.abs(l.v))}</div></div>`).join('')||'<div class="empty">Không có khoản nào trong khoảng này.</div>';
 if(L.length>TCN)$('#tclist').innerHTML+=`<button class="btn g s" data-tcmore style="margin-top:10px">Xem thêm ${L.length-TCN} khoản cũ hơn</button>`;
 $('#tclist')._L=L}
$('#tck').onchange=e=>{TCF=e.target.value;TCN=100;renderThuChi()};
$('#tca').onclick=e=>{const b=e.target.closest('[data-a]');if(b){TCA=b.dataset.a;TCN=100;renderThuChi()}};
$('#tcq').oninput=()=>{TCN=100;renderThuChi()};
$('#tclist').onclick=e=>{if(e.target.closest('[data-tcmore]')){TCN+=300;return renderThuChi()}const r=e.target.closest('[data-tci]'),l=r&&$('#tclist')._L?.[+r.dataset.tci];if(l)tcOpen(l.ref)};
/* mở phiếu hoặc khoản gốc của một dòng */
function tcOpen({k,x}){if(k==='fu')return fundHist();const m=x.move&&MV.find(y=>y.id===x.move);if(m&&R('d_view'))return slipView(m.id,m);
 if(k==='ex')return R('e_edit')?expForm(x.id):toast('Bạn chưa được cấp quyền sửa chi phí');if(R('e_edit')&&EX.some(e=>e.id===x.exp))return expForm(x.exp);BKTC=1;payView(x.id)}
$('#tcb').onclick=e=>{const t=e.target.closest('[data-tc]')?.dataset.tc;if(!t)return;
 ({in:()=>tcWho('in'),out:()=>tcWho('out'),ex:()=>expForm(),many:tcMulti,inc:()=>expForm(null,{cat:'inc'}),sal:()=>salOpen(),fix:fixForm,fund:()=>fundForm()})[t]()};
/* Thu tiền khách, trả tiền NCC và bên vận chuyển: chọn người (người còn nợ nhiều ở trên) rồi mở hộp thu, trả đã có */
function tcWho(dir){if(!tcAll()||!need())return;const inn=dir==='in',P=Object.entries(PA).filter(([,p])=>inn?p.kind==='customer':isOwe(p.kind)).map(([id,p])=>({id,p,b:balance(id)})).sort((a,b)=>b.b-a.b||String(a.p.name).localeCompare(String(b.p.name),'vi'));
 const draw=()=>{const q=norm($('#tcpq').value),L=P.filter(x=>!q||norm(x.p.name+' '+(x.p.phone||'')).includes(q));
  $('#tcpl').innerHTML=L.slice(0,60).map(x=>`<div class="pr" data-pid="${esc(x.id)}"><div><div class="nm">${esc(x.p.name)}</div><div class="sb">${esc([inn?'':x.p.kind==='supplier'?'Nhà cung cấp':SROLE[x.p.role]||SROLE.other,x.p.phone].filter(Boolean).join(' · '))}</div></div><div class="bl ${x.b>0?'pos':''}">${x.b>0?money(x.b)+`<small>${inn?'khách nợ':'shop nợ'}</small>`:x.b<0?'dư '+money(-x.b):'Hết nợ'}</div></div>`).join('')+(L.length>60?`<div class="hint">Còn ${L.length-60} người nữa, gõ tên để tìm.</div>`:'')||`<div class="empty">${P.length?'Không có ai khớp.':inn?'Chưa có khách hàng nào.':'Chưa có nhà cung cấp hay bên vận chuyển nào.'}</div>`};
 sheet(`<h2>${inn?'Thu tiền của ai?':'Trả tiền cho ai?'}</h2><input id="tcpq" class="in" placeholder="Tìm tên, số điện thoại…" autocomplete="off"><div id="tcpl" style="margin-top:8px"></div><div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 draw();$('#sh').oninput=()=>{sheetDirty=false;draw()};
 $('#sh').onclick=e=>{const r=e.target.closest('[data-pid]');if(r){$('#sh').oninput=null;BKTC=1;return payForm(r.dataset.pid,dir)}if(e.target.closest('[data-x]'))close()}}
/* Ghi nhiều khoản chi một lần, coi như đã trả. Mọi dòng đi chung một gói: được cả hoặc không dòng nào */
function tcMulti(){if(!R('e_edit'))return;const row=()=>({cat:'other',name:'',amount:''});let rows=[row(),row(),row()],meth='cash';
 const tot=()=>{$('#tcmt').innerHTML=`Tổng: <b>${money(rows.reduce((a,r)=>a+Math.max(0,mon(r.amount)),0))}</b>`};
 const draw=()=>{$('#tcmw').innerHTML=rows.map((r,i)=>`<div class="fxr"><input class="in" data-i="${i}" data-k="name" value="${esc(r.name)}" placeholder="Nội dung" aria-label="Nội dung dòng ${i+1}"><select class="in" data-i="${i}" data-k="cat" aria-label="Loại dòng ${i+1}">${Object.entries(ECAT).filter(([k])=>k!=='inc').map(([k,l])=>`<option value="${k}"${k===r.cat?' selected':''}>${l}</option>`).join('')}</select><input class="in" data-i="${i}" data-k="amount" inputmode="numeric" value="${esc(r.amount)}" placeholder="Số tiền" aria-label="Số tiền dòng ${i+1}"><button class="ib sm" data-rm="${i}" aria-label="Bỏ dòng ${i+1}">✕</button></div>`).join('');tot()};
 sheet(`<h2>Ghi nhiều khoản chi</h2><p class="hint">Mỗi dòng một khoản. Dòng để trống thì bỏ qua. Khoản ghi nợ có tên người nhận hoặc có ảnh chứng từ thì dùng <b>+ Ghi chi phí</b>.</p><div id="tcmw"></div><button class="btn g s" data-add>+ Thêm dòng</button>
 <div class="note" id="tcmt" style="margin-top:10px"></div>
 <div class="fbg2"><div><label class="f" for="tcmd">Ngày chi</label><input id="tcmd" class="in" type="date" value="${ymd()}"></div><div><label class="f">Trả bằng</label><div class="seg" id="tcmm" style="margin:0"><button data-m="cash" class="on">Tiền mặt</button><button data-m="transfer">Chuyển khoản</button><button data-m="no">Chưa trả</button></div></div><div id="tcmpw"><label class="f" for="tcmp">Ngày trả</label><input id="tcmp" class="in" type="date" value="${ymd()}" max="${ymd()}"></div></div>
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu tất cả</button><button class="btn back" data-x>Quay lại</button></div>`);draw();
 $('#sh').oninput=$('#sh').onchange=e=>{const d=e.target.dataset;if(e.target.id==='tcmp')d.tay=1;if(e.target.id==='tcmd'&&!$('#tcmp').dataset.tay)$('#tcmp').value=e.target.value>ymd()?ymd():e.target.value;if(d.i==null)return;rows[+d.i][d.k]=e.target.value;tot()};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if('add' in d){rows.push(row());draw();$(`#tcmw [data-i="${rows.length-1}"]`).focus();return}
  if(d.rm!=null){rows.splice(+d.rm,1);if(!rows.length)rows.push(row());return draw()}
  if(d.m){meth=d.m;$$('#tcmm button').forEach(x=>x.classList.toggle('on',x===b));$('#tcmpw').hidden=meth==='no';return}
  if('x' in d){sheetDirty=false;return close()}
  if(!('sv' in d)||!need())return;
  const bad=rows.findIndex(r=>(r.name.trim()||r.amount.trim())&&!(mon(r.amount)>0));if(bad>=0){toast('Dòng '+(bad+1)+' chưa có số tiền');$(`#tcmw [data-i="${bad}"][data-k="amount"]`).focus();return}
  const L=rows.filter(r=>mon(r.amount)>0);if(!L.length)return toast('Nhập ít nhất một khoản');busy(b,true);const di=!L.some(r=>r.cat==='salary')||await stAdvAsk();busy(b,false);if(!di)return;
  const dv=$('#tcmd').value,at=dv&&dv!==ymd()?new Date(dv+'T12:00:00').getTime():Date.now(),no=meth==='no',pv=$('#tcmp').value;if(!no&&pv>ymd())return toast('Ngày trả không sau hôm nay');const pAt=payAt(dv,pv,at);if(!no&&!await clGate(pAt,'chi phí'))return;busy(b,true);
  try{const W=L.map(r=>({ref:db.collection('expenses').doc(),d:{cat:r.cat,amount:mon(r.amount),method:no?'cash':meth,note:r.name.trim(),at,by:myName,partner:'',...(no?{paid:false}:pAt!==at?{paidAt:pAt,paidBy:myName}:{})}}));
   await Promise.all(W.map(w=>w.ref.set(w.d)));for(const w of W)upd1(EX,{...w.d,...(BR?{br:BR}:{}),id:w.ref.id});sheetDirty=false;close();toast('Đã lưu '+L.length+' khoản, tổng '+money(L.reduce((a,r)=>a+mon(r.amount),0)));later(render)}
  catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
$('#tcx').onclick=()=>xpAsk('thu chi',tcSpec);
/* ---- mẫu xuất file: theo đúng bộ lọc đang xem ---- */
function tcSpec(){const L=tcNow().reverse(),on=L.filter(l=>l.on),off=L.filter(l=>!l.on),S=tcSum(L),q=$('#tcq').value.trim(),lab=PERS.find(x=>x[0]===TCP)?.[1]||'';
 const cols=[{t:'Thời gian'},{t:'Loại'},{t:'Người, nội dung'},{t:'Số phiếu'},{t:'Ghi chú'},{t:'Quỹ'},{t:'Tiền vào',ty:'money'},{t:'Tiền ra',ty:'money'},{t:'Người ghi'}];
 const r=l=>[when(l.at),TCK[l.kind],l.name,l.no,l.note,FACC[l.acc],l.v>=0?l.v:'',l.v<0?-l.v:'',l.by],F0=tcAll()?fundBal():null;
 return{file:slug('thu-chi-'+(BRS.length?brName(BR)+'-':'')+(TCF?TCK[TCF]+'-':'')+lab)+'-'+fstamp(),title:'THU CHI',sub:[BRS.length?brName(BR):'',lab,TCF?TCK[TCF]:'',TCA?FACC[TCA]:'',q?'tìm “'+q+'”':'','lập lúc '+when(Date.now())].filter(Boolean).join(' · '),
  sections:[{h:'Các khoản thu chi',cols,rows:on.map(r),foot:['','Cộng','','','','',S.in||'',S.out||'','']},...(off.length?[{h:'Trước lúc nhập số dư, không cộng vào quỹ',cols,rows:off.map(r)}]:[])],
  totals:F0?[['Tồn quỹ tiền mặt hiện tại',F0.cash],['Tồn quỹ tài khoản hiện tại',F0.bank]]:[]}}
