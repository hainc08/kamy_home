/* ================= CHẤM CÔNG, LƯƠNG THEO THÁNG; THANH TOÁN TỪNG KHOẢN CHI PHÍ (CR-079) ================= */
/* Bảng lương, bảng chấm công dùng chung với Kamyhome: file /vai/kamy-luong.js (window.kpLg) chỉ có khi app gắn vào Kamyhome, trang khi đó khai window.VAI_LUONG.
   File này là cầu nối: đưa dữ liệu bên vải cho màn đó đọc (lvDB, local/luongvai.mjs). Chạy riêng thì vẫn dùng bảng lương cũ ở 48-luong-nhan-vien.js. */
let EMPS={},ATT={},LSET={};
const LGON=()=>!!window.VAI_LUONG,lgOk=()=>LGON()&&(R('l_cong')||R('e_edit')||R('r_view'));
/* mở bảng lương ở nơi đang xem */
const salOpen=(br=BR)=>window.kpLg?window.kpLg.mo(br,'luong'):expForm(null,{cat:'salary'});
if(LGON()){
 const kr={i_edit:()=>R('e_edit'),i_view:()=>R('r_view')||R('e_edit'),l_cong:()=>R('l_cong')};
 let nho=[],kq=null;const db1=()=>{const k=[RAW.EX,RAW.EX.length,EMPS,ATT,LSET,BRS];if(!kq||k.some((x,i)=>x!==nho[i])){nho=k;kq=window.lvDB({emps:EMPS,attend:ATT,expenses:Object.fromEntries(RAW.EX.map(e=>[e.id,e])),settings:{luong:LSET,branches:{list:BRS}}})}return kq};
 window.kpRaw=c=>db1()[c]||{};
 window.kpPinGate=t=>gate(esc(t)+'.','Lưu');
 window.KPAPP={R:k=>kr[k]?kr[k]():false,myBr:()=>'',noiXem:()=>BR,get isOwn(){return lgOk()},toast,sheet,close,ask:(m,yes)=>ask(m,yes),get me(){return me},
  /* các khoản chi phí của một nơi trong tháng, cho file Excel */
  chiPhi:(br,m)=>RAW.EX.filter(e=>brOf(e)===br&&isCost(e)&&ym(e.at)===m).sort((x,y)=>x.at-y.at).map(e=>{const no=e.partner?!RAW.PY.some(y=>y.exp===e.id):e.paid===false;return[e.id,{at:e.at,cat:ECAT[e.cat]||'Khác',amount:+e.amount||0,method:e.method,paid:!no,paidAt:exAt(e),note:[e.note,e.partner?(no?'ghi nợ ':'')+(RAW.PA[e.partner]?.name||''):''].filter(Boolean).join(' · ')}]})};
 window.KPLG={invDoc:id=>expForm(String(id).split('#')[0])};
 window.KPXE={exXlsx:async(title,sheets)=>{if(!DL)return toast('Máy này chưa cho lưu file.',4500);try{await xlsLoad();const X=window.XLSX,wb=X.utils.book_new();
  for(const s of sheets){const ws=X.utils.aoa_to_sheet(s.rows),w=[];for(const r of s.rows)r.forEach((v,i)=>{w[i]=Math.min(46,Math.max(w[i]||6,String(v??'').length+2))});ws['!cols']=w.map(wch=>({wch}));for(const a in ws)if(a[0]!=='!'&&ws[a].t==='n'&&Math.abs(ws[a].v)>=1000)ws[a].z='#,##0';X.utils.book_append_sheet(wb,ws,s.name)}
  const r=await DL.save({filename:slug(title)+'.xlsx',data:new Uint8Array(X.write(wb,{type:'array',bookType:'xlsx'}))});if(r?.status==='saved')toast('Đã lưu '+title)}catch(e){toast(e?.code==='declined'?'Bạn đã hủy lưu file':'Chưa lưu được file: '+(e?.message||e?.code||'lỗi'),5000)}}};
}
/* tên trong danh sách nhân viên của một nơi, người cũ và người đang làm */
const lgTen=br=>Object.values(EMPS).filter(e=>(e.br||'')===br).map(e=>e.name);
/* ghi lương ngoài bảng lương (chi phí cố định, ghi nhiều khoản, ghi chi phí): hỏi trước để không tính hai lần */
const lgHoi=async()=>!lgTen(BR).length||ask('Lương nhân viên nay trả ở <b>Lương nhân viên</b>, máy tự tính và tự trừ tiền ứng. Khoản ghi ở đây không nằm trong bảng lương, chỉ dùng cho thưởng hay khoản khác.<br>Vẫn ghi?','Vẫn ghi',false);
const lgNut=()=>`<div class="note" id="ex-lg">Lương tháng, ứng lương, tăng ca ghi ở bảng lương từng người. Ghi ở đây chỉ dùng cho thưởng hay khoản khác.<br><button type="button" class="btn s" data-lgopen style="margin-top:8px">Mở Lương nhân viên</button></div>`;
/* khoản trả lương: chỉ xem, thêm ảnh; hủy ở bảng lương */
function lgPhieu(e){sheet(`<h2>Trả lương ${esc(e.emp||'')}</h2><table class="pl"><tbody><tr><td>Lương tháng</td><td class="r">${esc(String(e.salm||'').split('-').reverse().join('/'))}</td></tr><tr><td>Số tiền đã trả</td><td class="r"><b>${money(e.amount)}</b></td></tr><tr><td>Ngày trả</td><td class="r">${fdate(exAt(e))} · ${METHOD[e.method]||''}</td></tr><tr><td>Người ghi</td><td class="r">${esc(e.by||'')}</td></tr></tbody></table><p class="hint">${esc(e.note||'')}</p><p class="hint">Muốn hủy hoặc sửa thì mở bảng lương của tháng đó.</p>${dimgHTML('expenses',e.id)}
 <div class="row" style="margin-top:14px"><button class="btn" data-go>Mở Lương nhân viên</button><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if('go' in b.dataset)return window.kpLg.mo(brOf(e),'luong',e.salm);if('x' in b.dataset)close()}}

/* ---------- thanh toán từng khoản ---------- */
let EXF='';/* '' theo ngày ghi | 'due' chưa trả | 'paid' lịch sử trả */
/* giờ trả tiền theo ô Ngày chi (dv), Ngày trả (pv): cùng ngày thì cùng giờ với khoản chi */
const payAt=(dv,pv,at)=>!pv||pv===dv?at:pv===ymd()?Date.now():new Date(pv+'T12:00:00').getTime();
/* khoản có tên người nhận: nợ nằm ở sổ của người đó. trả ngay thì có khoản trả đi kèm */
const exNo=e=>!!e.partner&&!PY.some(y=>y.exp===e.id)&&balance(e.partner)>0;
const exTien=e=>e.cat!=='inc'&&+e.amount>0;
const exLoc=(a,z)=>EXF==='due'?EX.filter(e=>exTien(e)&&(exOwe(e)||exNo(e))).sort((x,y)=>y.at-x.at):EXF==='paid'?EX.filter(e=>exTien(e)&&!e.hold&&!exOwe(e)&&(!e.partner||PY.some(y=>y.exp===e.id))&&exAt(e)>=a&&exAt(e)<z).sort((x,y)=>exAt(y)-exAt(x)):EX.filter(e=>e.at>=a&&e.at<z&&e.cat!=='inc').sort((x,y)=>y.at-x.at);
const exChu=e=>{const m=e.method==='transfer'?'chuyển khoản':'tiền mặt';if(e.hold)return m;if(exOwe(e))return '<b class="exno">Chưa trả</b>';if(e.partner){const n=esc(pName(e.partner));return PY.some(y=>y.exp===e.id)?`<span class="exda">Đã trả</span> ${n} · ${m}`:'ghi nợ '+n}return `<span class="exda">Đã trả ${fdate(exAt(e))}</span> · ${m}${e.paidBy&&e.paidBy!==e.by?' · '+esc(e.paidBy)+' trả':''}`};
const exBtn=e=>!R('e_edit')||!exTien(e)?'':exOwe(e)?`<button type="button" class="btn s" data-exp="${esc(e.id)}">Thanh toán</button>`:exNo(e)&&R('p_pay')?`<button type="button" class="btn g s" data-exn="${esc(e.partner)}">Trả nợ</button>`:'';
const exRow=e=>{const b=exBtn(e),t=`<b>${money(e.amount)}</b>`;return `<div class="exr" data-ex="${esc(e.id)}"><span><b>${esc(e.note||ECAT[e.cat]||'Chi phí')}</b><br><small>${esc(ECAT[e.cat]||'Khác')} · ${fdate(e.at)} · ${exChu(e)}${e.by?' · '+esc(e.by):''}</small></span>${b?`<span class="exv">${t}${b}</span>`:t}</div>`};
const exLocH=()=>{const n=EX.filter(e=>exTien(e)&&(exOwe(e)||exNo(e))).length;return [['','Tất cả'],['due','Chưa trả'+(n?' ('+n+')':'')],['paid','Lịch sử trả']].map(([k,l])=>`<button type="button" data-exf="${k}" class="${EXF===k?'on':''}" aria-pressed="${EXF===k}">${l}</button>`).join('')};
const EXRONG={'':'Chưa ghi chi phí nào trong khoảng này. Bấm “+ Ghi chi phí” để ghi tiền thuê, lương, vận chuyển…',due:'Không có khoản nào chưa trả.',paid:'Chưa trả khoản nào trong khoảng này.'};
/* mở danh sách khoản chưa trả ở Chi phí cửa hàng */
function exDueGo(){EXF='due';close();tdKind('cost')();setTimeout(()=>$('#exf')?.scrollIntoView({block:'center'}),60)}
function payExp(id){const e=EX.find(x=>x.id===id);if(!e||!R('e_edit'))return;if(!exOwe(e))return toast('Khoản này đã trả rồi');let m='cash';const ten=e.note||ECAT[e.cat]||'Chi phí';
 sheet(`<h2>Thanh toán</h2><p><b>${esc(ten)}</b> · ${esc(ECAT[e.cat]||'')} · khoản ngày ${fdate(e.at)}</p><div class="kp"><div><b>${money(e.amount)}</b><span>số tiền trả</span></div></div>
 <div class="fbg2"><div><label class="f" for="pe-d">Ngày trả</label><input id="pe-d" class="in" type="date" value="${ymd()}" max="${ymd()}"></div><div><label class="f">Trả bằng</label><div class="seg" id="pe-m" style="margin:0"><button type="button" data-m="cash" class="on">Tiền mặt</button><button type="button" data-m="transfer">Chuyển khoản</button></div></div></div>${pimgBox(false)}
 <p class="hint">Tồn quỹ trừ vào ngày trả. Báo cáo lãi lỗ vẫn tính vào ngày của khoản chi.</p>
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Đã trả ${money(e.amount)}</button><button class="btn back" data-x>Quay lại</button></div>`);
 $('#sh').onclick=async ev=>{const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.m){m=d.m;$$('#pe-m button').forEach(x=>x.classList.toggle('on',x===b));const p=$('#sh .pimg');if(p)p.hidden=m!=='transfer';return}
  if('x' in d){sheetDirty=false;return close()}if(!('sv' in d)||!need())return;const v=$('#pe-d').value;if(!v||v>ymd())return toast('Ngày trả không sau hôm nay');const at=payAt('',v,Date.now());if(!await clGate(at,'khoản trả này'))return;busy(b,true);
  let nim;try{nim=await pimgUp()}catch(er){busy(b,false);return toast('Chưa tải ảnh lên được: '+wErr(er))}const e1=EX.find(x=>x.id===id);if(!e1||!exOwe(e1)){busy(b,false);return toast(e1?'Khoản này vừa được trả ở máy khác':'Khoản này vừa bị máy khác xóa')}
  const doc={...stripId(e1),paid:true,paidAt:at,paidBy:myName,method:m,...(nim.length?{imgs:[...(Array.isArray(e1.imgs)?e1.imgs:[]),...nim]}:{})};
  try{await db.doc('expenses/'+id).set(doc);upd1(EX,{...doc,id});logIt('editexp','Thanh toán '+ten+' '+money(e.amount)+', '+METHOD[m].toLowerCase(),id);sheetDirty=false;close();toast('Đã trả '+money(e.amount));later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
/* chỉ hủy lần trả của khoản không ghi tên người nhận; lương, ứng lương hủy ở bảng lương */
const exHuyOk=e=>!!e&&exTien(e)&&!e.partner&&!e.hold&&e.paid!==false&&!e.adv&&!e.eid&&!(e.staff&&stUsed(e.id));
async function unpayExp(id){const e=EX.find(x=>x.id===id);if(!exHuyOk(e))return;const ten=e.note||ECAT[e.cat]||'Chi phí';
 if(!await gate(`Hủy lần trả <b>${esc(ten)} ${money(e.amount)}</b> ngày ${fdate(exAt(e))}? Khoản này trở lại chưa trả, tiền cộng lại vào quỹ.${clNote(exAt(e))}`,'Hủy lần trả'))return;
 const {paidAt,paidBy,...x}=stripId(e),doc={...x,paid:false};try{await db.doc('expenses/'+id).set(doc);upd1(EX,{...doc,id});logIt('editexp','Hủy lần trả '+ten+' '+money(e.amount)+' ngày '+fdate(exAt(e)),id);sheetDirty=false;close();toast('Đã hủy lần trả');later(render)}catch(er){toast('Chưa lưu được: '+wErr(er))}}
