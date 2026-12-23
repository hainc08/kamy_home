/* ================= CHUYỂN HÀNG GIỮA CÁC NƠI ================= */
/* ----- Chuyển hàng duyệt hai bước (CR-002): wait (chờ nơi nhận duyệt) → recv | rej (chờ nơi gửi xác nhận) → done | cx.
   Hàng rời kho nơi gửi khi lưu phiếu; chỉ khi nơi gửi xác nhận cuối mới vào kho nơi nhận; phần thiếu, cây lỗi/hỏng, đơn hủy về lại kho nơi gửi. ----- */
const trSt=m=>m&&m.type==='tr'?(m.st||'done'):'';
const trIn=()=>MV.filter(m=>trSt(m)==='wait'&&(m.to||'')===BR);
const trBack=()=>MV.filter(m=>(trSt(m)==='recv'||trSt(m)==='rej')&&brOf(m)===BR);
const trTag=m=>({wait:' · chờ nơi nhận duyệt',recv:' · chờ nơi gửi xác nhận',rej:' · bị hủy, chờ nơi gửi xác nhận',ask:' · chờ nơi nhận đồng ý hủy',cx:' · đã hủy'})[trSt(m)]||'';
/* đơn đang làm dở (CR-011): nơi gửi bấm Hủy thì thành yêu cầu (ask, nhớ bước cũ ở was), nơi nhận đồng ý mới hủy */
const trDoing=m=>trSt(m)==='wait'||trSt(m)==='recv';
const trCanCancel=m=>m.type!=='tr'||trSt(m)==='done'||(trDoing(m)&&brOf(m)===BR);
const trAsks=()=>MV.filter(m=>trSt(m)==='ask'&&(m.to||'')===BR);
const trNays=()=>MV.filter(m=>m.noAt&&trDoing(m)&&brOf(m)===BR);
/* phí vận chuyển của đơn đã hủy đã bị bỏ (đơn hủy trước CR-011 thì vẫn còn) */
const trShip=m=>trSt(m)==='cx'&&!RAW.EX.some(x=>x.move===m.id)?0:+m.ship||0;
const trShipGone=xs=>xs.length?'. Đã bỏ phí vận chuyển '+money(xs.reduce((a,x)=>a+(+x.amount||0),0))+'; xe đã chạy thì tự ghi lại ở Chi phí cửa hàng':'';
const trQty=m=>{const q={};for(const l of m.lines||[]){const u=un(F[l.fab]);q[u]=(q[u]||0)+(+l.qty||0)}return Object.entries(q).map(([u,v])=>qf(r2(v))+' '+u).join(' · ')};
/* duyệt, chốt đơn: người bán hàng hoặc nhập hàng (server kiểm cùng luật ở quyen.mjs) */
const trCan=()=>R('b_out')||R('n_in');
function trBanners(){const can=trCan(),a=can?trIn():[],b=can?trBack():[],c=can?trAsks():[],n=can||R('d_cancel')?trNays():[];const set=(id,h)=>{const e=document.getElementById(id);if(!e)return;e.hidden=!h;e.innerHTML=h||''};
 const red=a.length?'<button class="red" data-trlist="in">🔴 Có <b>'+a.length+'</b> đơn chuyển hàng mới cần duyệt<small>'+(a.length===1?esc(a[0].no)+' · từ '+esc(brName(brOf(a[0])))+' · '+trQty(a[0])+' · '+when(a[0].at)+'. ':'')+'Bấm để xác nhận hoặc chỉnh sửa đơn.</small></button>':'';
 const ask=c.length?'<button class="red" data-trlist="ask">✋ '+(c.length===1?esc(brName(brOf(c[0])))+' yêu cầu hủy đơn '+esc(c[0].no)+'<small>Lý do: '+esc(c[0].askWhy||'')+' · '+trQty(c[0])+'. Bấm để trả lời.</small>':'Có <b>'+c.length+'</b> đơn chuyển hàng bị yêu cầu hủy<small>Bấm để trả lời từng đơn.</small>')+'</button>':'';
 const nay=n.map(m=>'<button class="nay" data-trv="'+esc(m.id)+'">'+esc(brName(m.to||''))+' không đồng ý hủy đơn '+esc(m.no)+'<small>'+(m.noNote?'Ghi chú: '+esc(m.noNote)+'. ':'')+'Đơn vẫn tiếp tục. Bấm để xem phiếu.</small></button>').join('');
 const hot=b.length?'<button class="hot" data-trlist="back">🔔 Có <b>'+b.length+'</b> đơn hàng từ chi nhánh chờ xác nhận. Bấm để xác nhận, hoàn tất đơn.</button>':'';
 set('trn-kho',ask+red+hot+nay);set('trn-ban',hot)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-trlist],[data-trv]');if(b)b.dataset.trv?slipView(b.dataset.trv):trList(b.dataset.trlist)});
const trLinesTxt=m=>(m.lines||[]).map(l=>(F[l.fab]?.code||'')+(l.color?' '+l.color:'')+' '+qf(l.qty)+' '+un(F[l.fab])).join(', ');
function trList(k){const L=k==='in'?trIn():k==='ask'?trAsks():trBack(),open=k==='in'?trRecv:k==='ask'?trAnswer:trFinal;if(!L.length)return toast('Không còn đơn nào');if(L.length===1)return open(L[0].id);
 sheet(`<h2>${k==='in'?'Đơn chuyển hàng cần duyệt':k==='ask'?'Đơn bị yêu cầu hủy':'Đơn hàng chờ xác nhận'}</h2>${L.map(m=>`<button class="btn g" style="display:block;width:100%;text-align:left;margin-bottom:8px" data-tro="${esc(m.id)}"><b>${esc(m.no)}</b> · ${esc(k!=='back'?'từ '+brName(brOf(m)):brName(m.to||'')+(m.st==='rej'?' đã hủy đơn':' đã nhận'))}<small style="display:block;font-weight:500">${when(m.at)} · ${esc(trLinesTxt(m))}</small></button>`).join('')}<div class="row" style="margin-top:12px"><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();if(b.dataset.tro)return open(b.dataset.tro)}}
const trCutLab=x=>{const r=RAW.RL[x.roll];return r?rollLab(r):x.bulk?'Tồn kỳ trước':'cây'};
function trStatHTML(m){const s=trSt(m);if(!s)return '';const fr=brName(brOf(m)),to=brName(m.to||'');
 const T={wait:['⏳','Chờ '+to+' duyệt nhận hàng','#b45309'],recv:['📬',to+' đã nhận hàng, chờ '+fr+' xác nhận','#c2410c'],rej:['✕',to+' đã hủy đơn, chờ '+fr+' xác nhận','#b91c1c'],ask:['✋',fr+' yêu cầu hủy, chờ '+to+' đồng ý','#b91c1c'],done:['✓','Đã xong','#15803d'],cx:['✕','Đã hủy, hàng đã về lại '+fr,'#6b7280']}[s];
 const sub=t=>'<div class="hint" style="margin:2px 0 0">'+t+'</div>';let h='<div style="margin-top:6px;font-weight:700;color:'+T[2]+'">'+T[0]+' '+esc(T[1])+'</div>';
 const ry=m.rejWhy||((s==='ask'||s==='cx')&&m.askWhy);if(ry)h+=sub('Lý do hủy: <b>'+esc(ry)+'</b>'+(m.rejWhy?'':' · '+esc(m.askBy||'')+' · '+when(m.askAt)));if(m.noAt)h+=sub('Đã yêu cầu hủy ('+esc(m.askWhy||'')+'), '+esc(to)+' không đồng ý'+(m.noNote?': '+esc(m.noNote):'')+' · '+esc(m.noBy||'')+' · '+when(m.noAt));
 if(m.why)h+=sub('Lý do trả: '+esc(TRWL[m.why]||m.why));if(m.recvAt)h+=sub((s==='rej'||(s==='cx'&&!m.was)?'Hủy':'Nhận')+' bởi '+esc(m.recvBy||'')+' · '+when(m.recvAt));if(m.recvNote)h+=sub('Ghi chú nơi nhận: '+esc(m.recvNote));
 const bad=[],short=[];for(const l of m.lines||[])for(const x of l.cuts||[]){const sq=x.sq??x.qty,nm=fabName(l.fab)+(l.color?' '+l.color:'');if(x.bad)bad.push(nm+' '+qf(sq));else if(x.rq!=null&&x.rq<sq-EPS)short.push(nm+': gửi '+qf(sq)+', nhận '+qf(x.rq))}
 if(bad.length)h+=sub('↩ Trả về kho (lỗi/hỏng): '+esc(bad.join('; ')));if(short.length)h+=sub('Nhận thiếu: '+esc(short.join('; ')));return h}
function trActBtn(m){const s=trSt(m);if(s==='ask'&&brOf(m)===BR)return trCan()||R('d_cancel')?'<button class="btn" data-trw>Rút lại yêu cầu hủy</button>':'';if(!trCan())return '';if(s==='ask'&&(m.to||'')===BR)return '<button class="btn" data-tra>Trả lời yêu cầu hủy</button>';if(s==='wait'&&(m.to||'')===BR)return '<button class="btn" data-trr>Duyệt đơn</button>';if((s==='recv'||s==='rej')&&brOf(m)===BR)return '<button class="btn" data-trf>Xác nhận, hoàn tất đơn</button>';return ''}
/* hộp thoại mở sẵn mà máy khác vừa duyệt, chốt hoặc hủy phiếu: đóng hộp, không ghi số cũ */
/* m: bản phiếu lúc mở hộp. So cả phiếu, không chỉ trạng thái: máy khác thêm ảnh, hay rút lại rồi yêu cầu lại, thì hộp đang mở cũng là bản cũ */
const trKey=m=>JSON.stringify(Object.entries(m).filter(([,v])=>v!==undefined).sort(([a],[b])=>a<b?-1:1));
function trMoved(id,s,m){const n=MV.find(x=>x.id===id);if(n&&trSt(n)===s&&trKey(n)===trKey(m))return false;sheetDirty=false;close();toast('Phiếu này vừa được máy khác xử lý. Mở lại để xem.',5000);later(()=>render());return true}
async function trPut(id,nm,W){W.push(db.doc('moves/'+id).set(nm));await Promise.all(W);const x={...nm,id};upd1(MV,x);upd1(RAW.MV,x)}
/* nơi nhận duyệt: số nhận từng cây, trả về kho cây lỗi/hỏng. Chi phí vận chuyển chỉ do nơi gửi điền lúc lập phiếu (chốt 18/12/2026) */
function trRecv(id){const m=MV.find(x=>x.id===id);if(!m)return;if(trSt(m)!=='wait'||(m.to||'')!==BR)return slipView(id);if(!need())return;
 const RQ={},BAD={};let note='';(m.lines||[]).forEach((l,i)=>(l.cuts||[]).forEach((x,j)=>{RQ[i+'|'+j]=qf(x.qty)}));const fr=brName(brOf(m));
 const draw=()=>{sheet(`<h2>Duyệt đơn chuyển hàng ${esc(m.no)}</h2><p class="hint" style="margin:4px 0 10px">Từ <b>${esc(fr)}</b> · ${when(m.at)}${m.by?' · '+esc(m.by):''}. Sửa số nhận thực tế nếu thiếu; cây lỗi, hỏng bấm <b>↩ Trả về kho</b>. ${esc(fr)} xác nhận lần cuối thì hàng mới vào kho ${esc(brName(BR))}.</p>${m.why?`<p class="hint" style="margin:0 0 10px">Lý do trả: <b>${esc(TRWL[m.why]||m.why)}</b></p>`:''}${m.note?`<p class="hint" style="margin:0 0 10px">Ghi chú nơi gửi: ${esc(m.note)}</p>`:''}
  ${(m.lines||[]).map((l,i)=>`<div class="bxr"><div class="hd2"><span><b>${esc(fabName(l.fab))}</b> ${esc(l.color||'')}</span><span>gửi ${qf(l.qty)} ${un(F[l.fab])}</span></div>${(l.cuts||[]).map((x,j)=>{const k=i+'|'+j;return `<div class="row trc"><span class="grow" style="min-width:120px">${esc(trCutLab(x))}<small style="display:block;color:var(--mut)">gửi ${qf(x.qty)} ${un(F[l.fab])}</small></span>${BAD[k]?'<b style="color:#b91c1c">Không nhận</b>':`<input class="in" data-rq="${k}" inputmode="decimal" value="${esc(RQ[k])}" aria-label="Số nhận">`}<button class="btn g s${BAD[k]?' on':''}" data-bad="${k}">${BAD[k]?'✓ Trả về kho (bỏ chọn)':'↩ Trả về kho (lỗi/hỏng)'}</button></div>`}).join('')}</div>`).join('')}
  <label class="f" for="rv-note">Ghi chú</label><input id="rv-note" class="in" value="${esc(note)}" placeholder="VD: thiếu 2 m, 1 cây bị ố">
  <div class="row" style="margin-top:14px"><button class="btn" data-ok>✓ Xác nhận đã nhận</button><button class="btn r s" data-rej>✕ Hủy đơn</button><button class="btn back" data-x>Đóng</button></div>`);
  $('#sh').onkeydown=null;$('#sh').onchange=null;
  $('#sh').oninput=e=>{const t=e.target;if(t.dataset.rq)RQ[t.dataset.rq]=t.value;else if(t.id==='rv-note')note=t.value};
  $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x' in d)return close();
   if(d.bad){if(BAD[d.bad])delete BAD[d.bad];else BAD[d.bad]=1;return draw()}
   const ok='ok' in d;if(!ok&&!('rej' in d))return;
   let lines;try{lines=(m.lines||[]).map((l,i)=>({...l,cuts:(l.cuts||[]).map((x,j)=>{const k=i+'|'+j,c={...x};delete c.rq;delete c.bad;if(!ok)return c;if(BAD[k])return{...c,rq:0,bad:1};const raw=String(RQ[k]??'').trim(),v=r2(dec(raw));
     if(!raw||!(v>=0))throw new Error('Gõ số nhận cho '+fabName(l.fab)+' '+(l.color||''));if(v>x.qty+EPS)throw new Error('Số nhận '+qf(v)+' lớn hơn số gửi '+qf(x.qty)+' ('+fabName(l.fab)+' '+(l.color||'')+')');return{...c,rq:v}})}))}catch(er){return toast(er.message,4000)}
   const why=ok||await gate('Hủy đơn chuyển hàng <b>'+esc(m.no)+'</b>? '+esc(fr)+' xác nhận thì toàn bộ hàng về lại kho '+esc(fr)+'.','Hủy đơn',{why:'Lý do hủy đơn',nopin:1});if(!why)return;
   if(trMoved(id,'wait',m))return;busy(b,true);const at=Date.now();try{const W=[];
    const nm={...stripId(m),lines,st:ok?'recv':'rej',recvAt:at,recvBy:myName,recvNote:note.trim(),...(ok?{}:{rejWhy:why})};await trPut(id,nm,W);
    logIt('tr',(ok?'Nhận hàng ':'Hủy đơn chuyển ')+m.no+' từ '+fr+(ok?' · '+lines.map(l=>(F[l.fab]?.code||'')+(l.color?' '+l.color:'')+' '+qf(l.cuts.reduce((a,x)=>a+(x.rq||0),0))).join(', '):' · lý do: '+why),id);
    sheetDirty=false;close();toast(ok?'Đã xác nhận nhận hàng, chờ '+fr+' xác nhận lần cuối':'Đã hủy đơn, chờ '+fr+' xác nhận');later(()=>render())}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er),5000)}}};
 draw()}
/* nơi gửi xác nhận cuối: lúc này mới cập nhật tồn hai nơi */
function trFinal(id){const m=MV.find(x=>x.id===id);if(!m)return;const s=trSt(m);if(!(s==='recv'||s==='rej')||brOf(m)!==BR)return slipView(id);if(!need())return;
 const ok=s==='recv',dn=brName(m.to||''),sn=brName(BR);let sq=0,gq=0;const U=new Set();
 const rows=(m.lines||[]).map(l=>{U.add(un(F[l.fab]));return(l.cuts||[]).map(x=>{const g=ok&&!x.bad?Math.min(x.qty,+x.rq||0):0;sq+=x.qty;gq+=g;const diff=g<x.qty-EPS;
  return `<tr><td><b>${esc(fabName(l.fab))}</b> ${esc(l.color||'')}<small>${esc(trCutLab(x))}</small></td><td class="r">${qf(x.qty)}</td><td class="r" style="${diff?'color:#b91c1c;font-weight:700':''}">${x.bad?'↩ trả về kho':ok?qf(g):'—'}</td></tr>`}).join('')}).join('');const u=U.size===1?' '+[...U][0]:'';
 sheet(`<h2>Xác nhận đơn chuyển ${esc(m.no)}</h2><div class="${ok?'okb':'note'}" style="${ok?'':'border-color:#dc2626;color:#991b1b'}">${ok?'<i>✓</i>':''}<span>${esc(dn)} ${ok?'đã nhận hàng':'đã hủy đơn'}${m.recvBy?' · '+esc(m.recvBy):''} · ${when(m.recvAt)}</span></div>
  <table class="it"><thead><tr><th>Vải, cây</th><th class="r">Gửi</th><th class="r">Nhận</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="sum"><span>Tổng gửi</span><b>${qf(sq)}${u}</b><span>Vào kho ${esc(dn)}</span><b>${qf(gq)}${u}</b><span>Về lại kho ${esc(sn)}</span><b>${qf(r2(sq-gq))}${u}</b>${m.rship?`<span>Chi phí vận chuyển ${esc(dn)} ghi thêm</span><b>${money(m.rship)}</b>`:''}</div>
  ${m.rejWhy?`<div class="hint">Lý do hủy: <b>${esc(m.rejWhy)}</b></div>`:''}${m.recvNote?`<div class="hint">Ghi chú ${esc(dn)}: ${esc(m.recvNote)}</div>`:''}<p class="hint">${ok?'Xác nhận thì hàng nhận vào kho '+esc(dn)+', phần thiếu và cây trả về cộng lại kho '+esc(sn)+'. Đơn hoàn tất.':'Xác nhận thì toàn bộ hàng về lại kho '+esc(sn)+', phiếu ghi Đã hủy.'+(m.ship?' Phí vận chuyển ghi kèm cũng bị bỏ.':'')}</p>
  <div class="row" style="margin-top:14px"><button class="btn" data-fin>✓ Xác nhận, hoàn tất đơn</button><button class="btn g" data-sv0>Xem phiếu</button><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x' in d)return close();if('sv0' in d)return slipView(id);if(!('fin' in d))return;
  if(trMoved(id,s,m))return;busy(b,true);try{const xs=await trEnd(m,id,ok);
   sheetDirty=false;close();toast(ok?'Đơn '+m.no+' đã xong':'Đơn '+m.no+' đã hủy, hàng đã về kho'+trShipGone(xs),xs.length?7000:undefined);later(()=>render())}catch(er){busy(b,false);toast('Chưa lưu được: '+(er.code?wErr(er):er.message),5000)}}}
/* ghi bước cuối của đơn chuyển: ok = nhập kho nơi nhận theo số đã nhận, phần thiếu về nơi gửi; không ok = hủy, hàng về hết nơi gửi, bỏ phí vận chuyển ghi kèm (trả về các khoản phí đã bỏ) */
async function trEnd(m,id,ok){const at=Date.now(),dn=brName(m.to||''),W=[],back={};
   let sq=0,gq=0;const lines=(m.lines||[]).map(l=>{const f=F[l.fab]||{};const cuts=(l.cuts||[]).map(x=>{const r=RAW.RL[x.roll],sent=x.qty,got=ok&&!x.bad?r2(Math.max(0,Math.min(sent,+x.rq||0))):0,rb=r2(sent-got);sq+=sent;gq+=got;
     if(rb>EPS)back[x.roll]=r2((back[x.roll]||0)+rb);const c={...x,sq:sent,qty:got};delete c.nr;
     if(got>EPS){if(!r)throw new Error('Không tìm thấy cây gốc của '+fabName(l.fab));const rr=db.collection('rolls').doc();const bulk=!!x.bulk;
      W.push(rr.set({fab:l.fab,color:r.color||'',lot:bulk?'Tồn kỳ trước':(r.lot||''),n:bulk?0:(r.n||0),len:got,left:got,cost:+r.cost||0,unit:r.unit||f.unit||'m',src:id,at,br:m.to||'',tr:1,from:brOf(m),...(bulk?{bulk:1}:{}),...(r.lost?{lost:r.lost}:{})}));c.nr=rr.id}
     return c});return{...l,qty:r2(cuts.reduce((a,x)=>a+x.qty,0)),cost:Math.round(cuts.reduce((a,x)=>a+x.qty*(+x.cost||0),0)),cuts}});
   for(const [rid,q] of Object.entries(back)){const r=RAW.RL[rid];if(!r)continue;const nr={...stripId(r),left:r2(r.left+q)};W.push(db.doc('rolls/'+rid).set(nr));RAW.RL[rid]={...r,left:nr.left};if(RL[rid])RL[rid]=RAW.RL[rid]}
   const nm={...stripId(m),lines,cost:lines.reduce((a,l)=>a+l.cost,0),st:ok?'done':'cx',doneAt:at,doneBy:myName};
   const xs=ok?[]:RAW.EX.filter(x=>x.move===id),ps=ok?[]:RAW.PY.filter(y=>y.move===id&&y.exp);
   for(const x of xs)W.push(db.doc('expenses/'+x.id).delete());for(const y of ps)W.push(db.doc('payments/'+y.id).delete());
   const what=(ok?'Hoàn tất chuyển hàng ':'Chuyển kho ')+m.no+' · '+brName(brOf(m))+' → '+dn+(ok?' · nhận '+qf(gq):'')+(sq-gq>EPS?' · về kho '+qf(r2(sq-gq)):'')+(m.st==='ask'?' · '+(m.askBy||'?')+' yêu cầu':'');
   W.push(ok?logSet('tr',what,id):logSet('cancel',what,id,m.rejWhy||m.askWhy||m.recvNote||''));
   if(!ok)W.push(voidPut(id,m,{why:m.rejWhy||m.askWhy||m.recvNote}));
   await trPut(id,nm,W);if(!ok){EX=EX.filter(x=>x.move!==id);PY=PY.filter(y=>!ps.some(p=>p.id===y.id))}return xs}
/* nơi gửi yêu cầu hủy đơn chưa xong (CR-011): chưa đổi kho, tiền; đơn bị khóa tới khi nơi nhận trả lời hoặc nơi gửi rút lại */
async function trAskCancel(id,m){const to=brName(m.to||''),s=trSt(m);
 const why=await gate(`Yêu cầu hủy đơn chuyển hàng <b>${esc(m.no)}</b>? ${esc(to)} đồng ý thì hàng mới về lại kho ${esc(brName(brOf(m)))}${m.ship?', phí vận chuyển ghi kèm bị bỏ':''}. Trong lúc chờ, đơn bị khóa; bấm nhầm thì mở phiếu rút lại được.`,'Yêu cầu hủy',{why:'Lý do hủy đơn'});if(!why||trMoved(id,s,m))return false;
 m=MV.find(x=>x.id===id);const b=$('#sh [data-cancel]');busy(b,true);try{const nm={...stripId(m),st:'ask',was:s,askAt:Date.now(),askBy:myName,askWhy:why};delete nm.noAt;delete nm.noBy;delete nm.noNote;
  await trPut(id,nm,[logSet('tr','Yêu cầu hủy đơn chuyển '+m.no+' → '+to,id,why)]);close();toast('Đã gửi yêu cầu hủy '+m.no+', chờ '+to+' xác nhận',5000);later(()=>render());return true}catch(er){busy(b,false);toast('Chưa gửi được: '+wErr(er),5000);return false}}
const trRevert=m=>{const nm={...stripId(m),st:m.was};for(const k of ['was','askAt','askBy','askWhy','noAt','noBy','noNote'])delete nm[k];return nm};
async function trWithdraw(id,b){const m=MV.find(x=>x.id===id);if(!m||trMoved(id,'ask',m)||!need())return;busy(b,true);try{await trPut(id,trRevert(m),[logSet('tr','Rút lại yêu cầu hủy đơn chuyển '+m.no,id)]);close();toast('Đã rút lại yêu cầu hủy, đơn '+m.no+' tiếp tục');later(()=>render())}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er),5000)}}
/* nơi nhận trả lời yêu cầu hủy */
function trAnswer(id){const m=MV.find(x=>x.id===id);if(!m)return;if(trSt(m)!=='ask'||(m.to||'')!==BR||!trCan())return slipView(id);if(!need())return;const fr=brName(brOf(m));
 sheet(`<h2>${esc(fr)} yêu cầu hủy đơn ${esc(m.no)}</h2><div class="note" style="border-color:#dc2626;color:#991b1b">Lý do: <b>${esc(m.askWhy||'')}</b><br>${esc(m.askBy||'')} · ${when(m.askAt)}</div>
  <table class="it"><thead><tr><th>Vải, màu</th><th class="r">Số lượng</th></tr></thead><tbody>${(m.lines||[]).map(l=>`<tr><td><b>${esc(fabName(l.fab))}</b> ${esc(l.color||'')}</td><td class="r">${qf(l.qty)} ${un(F[l.fab])}</td></tr>`).join('')}</tbody></table>
  <p class="hint">Đồng ý: toàn bộ hàng về lại kho ${esc(fr)}, phiếu ghi Đã hủy. Không hủy: đơn tiếp tục ở bước đang làm dở.</p>
  <label class="f" for="ak-note">Ghi chú cho ${esc(fr)} (không bắt buộc)</label><input id="ak-note" class="in" maxlength="200" placeholder="VD: hàng đã tới, giữ đơn">
  <div class="row" style="margin-top:14px"><button class="btn r" data-dy>Đồng ý hủy</button><button class="btn" data-kdy>Không hủy, giữ đơn</button><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x' in d)return close();const ok='dy' in d;if(!ok&&!('kdy' in d))return;if(trMoved(id,'ask',m))return;const note=$('#ak-note').value.trim();busy(b,true);
  try{let xs=[];if(ok)xs=await trEnd(m,id,false);else{const nm={...trRevert(m),askAt:m.askAt,askBy:m.askBy,askWhy:m.askWhy,noAt:Date.now(),noBy:myName,noNote:note};await trPut(id,nm,[logSet('tr','Không đồng ý hủy đơn chuyển '+m.no+(note?' · '+note:''),id)])}
   sheetDirty=false;close();toast(ok?'Đơn '+m.no+' đã hủy, hàng đã về kho '+fr+trShipGone(xs):'Đã giữ đơn '+m.no,xs.length?7000:undefined);later(()=>render())}catch(er){busy(b,false);toast('Chưa lưu được: '+(er.code?wErr(er):er.message),5000)}}}
