/* ================= PHIẾU ĐÃ HỦY, KHÔI PHỤC (CR-015) ================= */
/* Bảng voids, id = id phiếu: nguyên bản phiếu, khoản tiền, chi phí, cây vải lúc hủy (docs/03 mục 10b). Không công thức nào đọc bảng này.
   Cất cùng gói với lệnh hủy, dựng lại cùng gói với lệnh xóa bản cất; server kiểm cả hai (voidSteps trong server/quyen.mjs). */
let VO=[];
const EDWHY='Đang sửa, chưa lưu';
const voidOf=id=>VO.find(v=>v.id===id);
/* nơi lập phiếu; đơn chuyển hàng thì nơi nhận cũng xem được */
/* phiếu đang có trong danh sách (khôi phục sao lưu dựng lại) thì bản cất cũ không hiện */
const voidsHere=()=>VO.filter(v=>(brOf(v)===BR||(v.type==='tr'&&(v.m?.to||'')===BR))&&!RAW.MV.some(m=>m.id===v.id&&trSt(m)!=='cx'));
const docsOf=(A)=>A.map(x=>({id:x.id,d:stripId(x)}));
/* bản cất của phiếu sắp hủy; gọi trước khi đổi gì. o: {why, edit, rolls: [{id,…}], af, co} */
/* m lấy từ RAW: bản trong MV ngay sau khi lưu có thể chưa gắn mã chi nhánh, server so thấy khác thì không nhận */
function voidRec(id,m0,o){const m=RAW.MV.find(x=>x.id===id)||m0,py=RAW.PY.filter(y=>y.move===id),ex=RAW.EX.filter(x=>x.move===id),ho=Object.entries(RAW.H).filter(([,h])=>h.move===id).map(([k,h])=>({...h,id:k})),nm={};
 for(const p of new Set([m.partner,m.shipTo,...py.map(y=>y.partner),...ex.map(x=>x.partner)]))if(p&&RAW.PA[p])nm[p]=RAW.PA[p].name;
 for(const l of m.lines||[])if(F[l.fab])nm[l.fab]=F[l.fab].code;
 return{no:m.no,type:m.type,br:brOf(m),why:o.why||'',vAt:Date.now(),vBy:myName||'',...(o.edit?{edit:1}:{}),m:stripId(m),nm,py:docsOf(py),ex:docsOf(ex),rl:docsOf(o.rolls||[]),ho:docsOf(ho),...(o.af?{af:o.af}:{}),...(o.co?.length?{co:o.co}:{})}}
const voidPut=(id,m,o)=>db.doc('voids/'+id).set(voidRec(id,m,o));
/* đơn chuyển khôi phục: về bước chờ duyệt với số đã gửi. Giống trFresh trong server/quyen.mjs, server so từng chữ. */
function trFresh(m){const n={...m,st:'wait'};for(const k of ['recvAt','recvBy','recvNote','rejWhy','doneAt','doneBy','was','askAt','askBy','askWhy','noAt','noBy','noNote'])delete n[k];
 n.lines=(m.lines||[]).map(l=>{const cuts=(l.cuts||[]).map(x=>{const {sq,rq,nr,bad,...c}=x;return{...c,qty:sq??x.qty}});return{...l,qty:r2(cuts.reduce((a,x)=>a+(+x.qty||0),0)),cost:Math.round(cuts.reduce((a,x)=>a+(+x.qty||0)*(+x.cost||0),0)),cuts}});
 n.cost=n.lines.reduce((a,l)=>a+l.cost,0);return n}
/* chạy fn như thể phiếu đã được khôi phục (chỉ đọc), rồi trả lại nguyên trạng */
function voidSim(v,nm,fn){const o=[MV,PY,EX],ids=new Set(v.py.map(y=>y.id)),xi=new Set(v.ex.map(x=>x.id));
 try{MV=[{...nm,id:v.id},...MV.filter(m=>m.id!==v.id)];PY=[...PY.filter(y=>!ids.has(y.id)),...v.py.map(y=>({...y.d,id:y.id})).filter(inBr)];EX=[...EX.filter(x=>!xi.has(x.id)),...v.ex.map(x=>({...x.d,id:x.id})).filter(inBr)];return fn()}finally{[MV,PY,EX]=o}}
/* kế hoạch khôi phục theo dữ liệu hiện tại: bad = vì sao chưa khôi phục được, eff = sẽ đổi gì, W = các lệnh ghi [đường dẫn, dữ liệu hoặc null = xóa] */
function voidPlan(v){const m=v.m,T=m.type,id=v.id,nm=T==='tr'?trFresh(m):m,bad=[],eff=[],W=[],Q={},code=f=>F[f]?.code||v.nm?.[f]||'?',lab=(f,c)=>code(f)+(c?' '+c:'');
 if(v.rep)bad.push('Đã thay bằng phiếu '+v.rep+', khôi phục nữa thì tính hai lần.');
 if(brOf(v)!==BR)bad.push('Phiếu lập ở '+brName(brOf(v))+', chỉ khôi phục được khi đang xem '+brName(brOf(v))+'.');
 if(T==='tr'&&m.to&&!BRS.some(b=>b.id===m.to))bad.push('Chi nhánh nhận hàng không còn trong danh sách.');
 const cur=RAW.MV.find(x=>x.id===id);if(cur&&trSt(cur)!=='cx')bad.push('Phiếu này đang có trong danh sách.');
 if(bad.length)return{bad,eff,W,nm};
 for(const p of new Set([m.partner,m.shipTo,...v.py.map(y=>y.d.partner),...v.ex.map(x=>x.d.partner)]))if(p&&!RAW.PA[p])bad.push((v.nm?.[p]||'Một người trong phiếu')+' đã bị xóa khỏi danh sách khách, nhà cung cấp.');
 for(const f of new Set((m.lines||[]).map(l=>l.fab)))if(!F[f])bad.push('Mẫu vải '+code(f)+' đã bị xóa.');
 const addQ=(f,c,q)=>{const k=f+'|'+(c||'');(Q[k]||={f,c,q:0}).q+=q};
 if(T==='out'||T==='rs'||T==='tr'){const take={};for(const l of nm.lines||[])for(const x of l.cuts||[]){const q=T==='tr'?x.qty:x.book??x.qty;(take[x.roll]||={q:0,l}).q+=q;addQ(l.fab,l.color,-q)}
  for(const [rid,{q,l}] of Object.entries(take)){const r=RAW.RL[rid],n=lab(l.fab,l.color),u=un(F[l.fab]);if(!r){bad.push('Cây vải '+n+' của phiếu không còn trong kho.');continue}
   if(r.left-q<-EPS){bad.push(n+' ('+rollLab(r)+') còn '+qf(r.left)+' '+u+', phiếu cần '+qf(q)+' '+u+'.');continue}W.push(['rolls/'+rid,{...stripId(r),left:r2(Math.max(0,r.left-q))}])}}
 else if(T==='adj'){for(const {id:rid,d} of v.rl){const r=RAW.RL[rid],a=(v.af||[]).find(x=>x.id===rid),n=lab(d.fab,d.color);if(!r){bad.push('Cây vải '+n+' của phiếu không còn trong kho.');continue}
   if(!a||Math.abs(r.left-a.left)>EPS||JSON.stringify(r.lost||null)!==JSON.stringify(a.lost||null)){bad.push('Cây vải '+n+' đã thay đổi từ lúc hủy phiếu (lúc hủy '+qf(a?.left||0)+', nay '+qf(r.left)+' '+un(F[d.fab])+').');continue}
   const x={...stripId(r),left:d.left};delete x.lost;delete x.lostOld;if(d.lost)x.lost=d.lost;if(d.lostOld)x.lostOld=d.lostOld;W.push(['rolls/'+rid,x]);addQ(d.fab,d.color,d.left-r.left)}}
 else{for(const {id:rid,d} of v.rl){if(RAW.RL[rid]){bad.push('Cây vải '+lab(d.fab,d.color)+' của phiếu đang có trong kho.');continue}W.push(['rolls/'+rid,d]);addQ(d.fab,d.color,+d.left||0)}
  /* giá vốn mẫu vải: chưa đổi gì từ lúc hủy thì trả đúng giá cũ; không thì theo cây nhập gần nhất sau khi khôi phục. Giá đã sửa tay thì giữ */
  if(T==='in')for(const f of new Set(v.rl.map(x=>x.d.fab))){const g=F[f];if(!g)continue;const last=A=>A.filter(r=>r.fab===f&&!r.ret).sort((a,b)=>b.at-a.at)[0],now=Object.values(RL),a=last(now),b=last([...now,...v.rl.map(x=>x.d)]),c=(v.co||[]).find(x=>x.id===f),cur=+g.cost||0;
   const to=c&&cur===c.to&&(+a?.at||0)===c.nw?c.from:cur===(a?+a.cost||0:c?c.to:cur)?+b?.cost||0:cur;if(to!==cur)W.push(['fabrics/'+f,{...g,cost:to}])}}
 for(const {id:h,d} of v.ho){const x=RAW.H[h];if(!x||x.status!=='open'){bad.push('Phần đặt cọc, giữ hàng của phiếu này không còn đang giữ.');continue}W.push(['holds/'+h,{...x,status:d.status,move:id,...(d.doneAt?{doneAt:d.doneAt}:{})}])}
 for(const {id:y,d} of v.py){const x=RAW.PY.find(z=>z.id===y);if(!d.hold){W.push(['payments/'+y,d]);continue}
  if(!x||x.move){bad.push('Khoản tiền cọc '+money(d.amount)+' của phiếu không còn.');continue}W.push(['payments/'+y,{...stripId(x),move:id}])}
 for(const {id:x,d} of v.ex)W.push(['expenses/'+x,d]);
 W.push(['moves/'+id,nm],['voids/'+id,null]);
 if(!bad.length){const offs=offOf(Object.values(Q).filter(x=>x.q>EPS).map(x=>x.f));if(offs.length)eff.push(offSoon(offs));for(const {f,c,q} of Object.values(Q))if(Math.abs(q)>EPS)eff.push('Kho '+(q<0?'trừ ':'cộng ')+qf(Math.abs(r2(q)))+' '+un(F[f])+' '+lab(f,c));
  const P=[...new Set([m.partner,m.shipTo,...v.py.map(y=>y.d.partner),...v.ex.map(x=>x.d.partner)])].filter(p=>p&&PA[p]),see=()=>({n:P.map(p=>[balance(p),cnyBal(p)]),q:fundBal()}),a=see(),b=voidSim(v,nm,see);
  P.forEach((p,i)=>{const d=Math.round(b.n[i][0]-a.n[i][0]),c=r2((b.n[i][1]||0)-(a.n[i][1]||0)),w=isOwe(PA[p].kind)?'shop nợ':'nợ';if(Math.abs(d)>0||Math.abs(c)>EPS)eff.push(PA[p].name+': '+((d||c)>0?w+' thêm ':'bớt '+w+' ')+money(Math.abs(d))+(Math.abs(c)>EPS?' ('+cnyF(Math.abs(c))+')':''))});
  for(const [k,n] of [['cash','tiền mặt'],['bank','tài khoản']]){const d=Math.round(b.q[k]-a.q[k]);if(d)eff.push('Quỹ '+n+(d>0?' cộng ':' trừ ')+money(Math.abs(d)))}}
 return{bad,eff,W,nm}}
const voidWhy=v=>v.rep?'Đã thay bằng phiếu '+v.rep:v.why||'Không ghi lý do';
const voidTyp=v=>v.m?.liq?'Thanh lý':TYP[v.type]||'Phiếu';
const voidWho=v=>v.type==='adj'||v.type==='open'?'':v.type==='tr'?brName(brOf(v))+' → '+brName(v.m?.to||''):v.m?.partner&&!RAW.PA[v.m.partner]?v.nm?.[v.m.partner]||'':v.m?.partner?RAW.PA[v.m.partner].name:pName('',v.type);
/* danh sách trong màn Phiếu (40-danh-sach-phieu.js): xếp và lọc theo giờ hủy */
function voidList(a,z,q){const L=voidsHere().filter(v=>v.vAt>=a&&v.vAt<z&&(!q||norm([v.no,voidWho(v),voidWhy(v),v.vBy,v.m?.note,(v.m?.lines||[]).map(l=>(v.nm?.[l.fab]||'')+' '+(l.color||'')).join(' ')].join(' ')).includes(q))).sort((x,y)=>y.vAt-x.vAt);
 $('#dsum').textContent=L.length+' phiếu đã hủy, xếp theo giờ hủy';
 $('#dlist').innerHTML=L.slice(0,300).map(v=>`<div class="pr" data-vid="${esc(v.id)}"><div><div class="nm"><span class="tp ${v.m?.liq?'liq':esc(v.type)}">${esc(voidTyp(v))}</span>${esc(v.no)}</div><div class="sb">${voidWho(v)?esc(voidWho(v))+' · ':''}Lý do: ${esc(voidWhy(v))}</div><div class="sb">Hủy ${when(v.vAt)} · ${esc(v.vBy||'?')}</div></div><div class="bl">${['adj','tr'].includes(v.type)?'':money(v.m?.total)}</div></div>`).join('')||'<div class="empty">Không có phiếu nào bị hủy trong khoảng này.</div>'}
function voidView(id){const v=voidOf(id);if(!v)return toast('Phiếu này không còn trong mục Đã hủy');
 const P=voidPlan(v),can=R('d_cancel'),shut=brOf(v)===BR&&CL[dkey(v.m.at)];
 const li=A=>`<ul style="margin:6px 0 0;padding-left:20px">${A.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
 const inv=voidSim(v,v.m,()=>slipInv(id,{...v.m,id},1)).join('');
 sheet(`<div class="note vdh" style="border-color:#dc2626"><b>Phiếu đã hủy</b> · ${when(v.vAt)} · ${esc(v.vBy||'?')}<br>${v.rep?'':'Lý do: '}<b>${esc(voidWhy(v))}</b></div>${inv}
 ${P.bad.length?`<div class="note" style="margin-top:12px"><b>Không khôi phục được</b>${li(P.bad)}</div>`:`<div class="bxr" style="margin-top:12px"><div class="hd2">Khôi phục thì sẽ thay đổi</div>${P.eff.length?li(P.eff):'<div class="rs">Kho, công nợ, quỹ không đổi.</div>'}${v.type==='tr'?`<p class="hint" style="margin:8px 0 0">Đơn quay về bước chờ ${esc(brName(v.m.to||''))} duyệt, hai bên xác nhận lại từ đầu.</p>`:''}</div>${shut?`<div class="note" style="margin-top:10px">Ngày ${fdate(v.m.at)} đã chốt sổ. Khôi phục xong nên chốt lại ngày này.</div>`:''}`}
 <div class="row" style="margin-top:14px">${can&&!P.bad.length?'<button class="btn" data-back>Khôi phục phiếu</button>':''}<button class="btn back" data-x>Đóng</button></div>${!can&&!P.bad.length?'<p class="hint">Cần quyền Hủy phiếu để khôi phục.</p>':''}`);
 $('#sh').onkeydown=null;$('#sh').oninput=null;$('#sh').onchange=null;
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();if('back' in b.dataset)return voidBack(id,b)}}
async function voidBack(id,b){if(!need())return;let v=voidOf(id);if(!v)return voidView(id);
 if(!await gate(`Khôi phục phiếu <b>${esc(v.no)}</b>? Phiếu trở lại đúng số, ngày, khoản tiền và chi phí như trước khi hủy.`,'Khôi phục phiếu'))return;
 /* tính lại theo dữ liệu mới nhất: trong lúc gõ mật mã máy khác có thể đã bán cây đó hoặc khôi phục phiếu này */
 v=voidOf(id);if(!v){close();later(render);return toast('Phiếu này vừa được khôi phục ở máy khác.',5000)}
 const P=voidPlan(v);if(P.bad.length){voidView(id);return toast('Chưa khôi phục được: '+P.bad[0],6000)}
 busy(b,true);const D=dbRaw||db; /* ghi đúng bản cũ, không gắn lại nơi đang xem */
 try{await Promise.all([...P.W.map(([p,d])=>d?D.doc(p).set(d):D.doc(p).delete()),logSet('back',voidTyp(v)+' '+v.no+(voidWho(v)?' · '+voidWho(v):'')+(v.m.total?' · '+money(v.m.total):''),id)]);
  if(EDITID===id)editDrop();
  slipView(id,{...P.nm,id},'Đã khôi phục phiếu '+v.no+(v.type==='tr'?', chờ '+brName(v.m.to||'')+' duyệt':''));later(render)}
 catch(er){busy(b,false);if(voidOf(id))voidView(id);else close();toast('Chưa khôi phục được: '+wErr(er),5000);later(render)}}
/* ----- sửa phiếu: phiếu cũ nằm ở Đã hủy tới khi phiếu mới được lưu ----- */
/* CR-107: phiếu cũ còn nguyên trong sổ tới lúc lưu. EDOLD: nguyên văn phiếu lúc mở sửa (trống = phiếu cũ đã hủy, kiểu cũ hoặc lưu dở).
   EDC (00-nen.js): chỉ riêng màn đang sửa trên máy này tính kho, nợ như thể phiếu cũ đã rút, để sửa số trên đúng số còn bán được. */
let EDOLD='',EDPIN=0;
const edVer=m=>JSON.stringify([m.type,m.partner||'',m.lines,m.total,m.disc||0,m.at,m.shipTo||'']);
const edLive=()=>EDOLD&&EDITID?RAW.MV.find(m=>m.id===EDITID):null;
function edScope(v=cur()){const x=edLive()&&v===(EDITT==='out'?'ban':'nhap')?EDITID:'';if(x!==EDC){EDC=x;scope()}}
/* sửa các bản riêng của nơi đang xem, không đụng RAW */
function edLift(id){const m=MV.find(x=>x.id===id);if(!m)return;
 if(m.type==='out')for(const l of m.lines||[])for(const c of l.cuts||[]){const r=RL[c.roll];if(r)RL[c.roll]={...r,left:r2(r.left+(+(c.book??c.qty)||0))}}
 else for(const r of (m.lines||[]).flatMap(l=>l.rolls||[]))delete RL[r];
 MV=MV.filter(x=>x.id!==id);PY=PY.filter(y=>y.move!==id||y.hold).map(y=>{if(y.move!==id)return y;const z={...y};delete z.move;return z});EX=EX.filter(x=>x.move!==id);for(const k in H)if(H[k].move===id)H[k]={...H[k],status:'open',move:''}}
/* số mét server đang giữ chưa cộng lại phần của phiếu cũ */
const edBack=()=>{const o={},m=edLive();if(m?.type==='out')for(const l of m.lines||[])for(const c of l.cuts||[])o[c.roll]=(o[c.roll]||0)+(+(c.book??c.qty)||0);return o};
/* ngay trước khi ghi phiếu mới: hủy phiếu cũ, đợi bản cất về. Hỏng giữa chừng thì phiếu cũ nằm ở Đang sửa dở như trước */
async function edSwap(){const m=edLive();if(!m)return true;const k=EDOLD,id=EDITID,offs=offSlip(m);EDOLD='';EDC='';scope();
 if(!await cancelSlip(id,MV.find(x=>x.id===id)||m,true)){if(RAW.MV.some(x=>x.id===id)){EDOLD=k;edScope()}return false}
 logIt('edit',(m.liq?'Thanh lý':TYP[m.type])+' '+m.no+' · '+pName(m.partner,m.type)+(m.total?' · '+money(m.total):''),id);
 for(let i=0;i<100&&(!voidOf(id)||RAW.MV.some(x=>x.id===id));i++)await new Promise(r=>setTimeout(r,50));
 if(voidOf(id)&&!RAW.MV.some(x=>x.id===id)){if(offs.length)toast('Đã sửa phiếu '+m.no+offBack(offs)+', bán hết thì dừng lại nếu cần.',7000);return true}toast('Mạng chậm, phiếu chưa lưu xong. Bấm lưu lại lần nữa.',6000);return false}
/* một câu báo mọi thay đổi trước khi lưu; mật mã gõ quá lâu thì hỏi lại. n: { lines, total, paid, partner } */
async function edAsk(n){const m=edLive();if(!m)return true;const fresh=Date.now()-EDPIN<9e4,C=window.kpCau;let s='Lưu bản sửa phiếu <b>'+esc(m.no)+'</b>?';
 if(C){const L=(A,g)=>A.map(l=>({code:F[l.fab]?.code||l.code||'?',color:l.color||' ',size:' ',qty:+l.qty||0,unit:g(l)})),a=L(m.lines||[],l=>+l.price||0),b=L(n.lines,l=>+l.price||0),d=m.type==='out'?-1:1,cu=RAW.PY.filter(y=>y.move===m.id&&!y.exp&&!y.ship&&!y.hold).reduce((x,y)=>x+(+y.amount||0),0);
  const dv={};for(const l of [...(m.lines||[]),...n.lines])dv[F[l.fab]?.code||l.code||'?']=un(F[l.fab]);
  const sg=m.type==='ret'?-1:1,ten=id=>(m.type==='in'?'nhà cung cấp ':'khách ')+(PA[id]?.name||'?'),e0=sg*((+m.total||0)-(m.shipTo?+m.ship||0:0)-cu),e1=sg*(n.total-n.paid);
  const no=(m.partner||'')===(n.partner||'')?(m.partner?[{ten:ten(m.partner),d:e1-e0}]:[]):[m.partner&&{ten:ten(m.partner),d:-e0},n.partner&&{ten:ten(n.partner),d:e1}].filter(Boolean);
  s='<b data-kpcau>'+esc(C.spCau({dong:C.spDong(a,b).map(x=>({...x,phu:x.phu.trim(),dv:dv[x.ma]||'m'})),kho:C.spKho(a,b,d,d).map(x=>({...x,color:x.color.trim(),size:''})),no,tra:[cu,n.paid],chuTra:m.type==='in'?'đã trả nhà cung cấp':m.type==='ret'?'đã hoàn khách':'khách đã trả'}).replace(/ SL tổng/g,''))+'</b>'}
 if(!await gate(s+clNote(m.at),'Lưu bản sửa',{nopin:fresh}))return false;if(!fresh)EDPIN=Date.now();return true}
/* phiếu đang lưu (loại t) là bản sửa của phiếu cũ. Đang sửa phiếu bán mà lưu phiếu nhập khác thì không phải */
/* ngày giờ của phiếu gốc: phiếu sửa giữ nguyên, không nhảy sang hôm nay (CR-022) */
const editAt=t=>editOn(t)&&+(edLive()||voidOf(EDITID)?.m)?.at||0;
/* phiếu của ngày trước: tiền gõ ở đây cũng tính vào ngày đó, tiền phát sinh hôm nay phải ghi riêng */
const editNote=t=>{const a=editAt(t);return a&&ymd(a)!==ymd()?` Phiếu và tiền <b>giữ ngày ${day(a)}</b>. ${t==='in'?'Trả tiền thêm hôm nay thì ghi ở <b>Trả tiền</b>':t==='ret'?'Trả lại tiền thêm hôm nay thì ghi riêng':'Khách trả thêm hôm nay thì ghi ở <b>Thu tiền</b>'} trong trang của người đó.`:''};
const editOn=t=>!!EDITNO&&(!EDITT||EDITT===t);
/* màn đang mở (bán: t='out', nhập: 'in' hoặc 'ret') có giữ phần đang sửa không */
const editHere=t=>!!EDITNO&&(!EDITT||(EDITT==='out')===(t==='out'));
/* bỏ dấu đang sửa khi màn đó được lưu, làm lại hoặc điền việc khác; phiếu cũ vẫn khôi phục được */
function editEnd(t){if(!editHere(t))return;EDOLD='';edScope();EDITNO='';EDITID='';EDITT='';EDITIMG=[];BEDIT=null}
/* phiếu cũ đã được khôi phục hoặc đã thay bằng phiếu khác: lưu nữa là tính hai lần */
function editLost(t){if(!editOn(t)||!EDITID)return '';if(EDOLD){const m=edLive();return !m?'Phiếu '+EDITNO+' vừa bị hủy hoặc sửa ở máy khác, không lưu bản sửa này nữa.':edVer(m)!==EDOLD?'Phiếu '+EDITNO+' vừa được sửa ở máy khác, không lưu bản sửa này nữa.':''}const v=voidOf(EDITID);if(v&&!v.edit)return 'Phiếu '+EDITNO+' đã được khôi phục rồi hủy ở máy khác, không lưu bản sửa này nữa.';if(v?.rep)return 'Phiếu '+EDITNO+' đã được thay bằng phiếu '+v.rep+', không lưu thêm nữa.';return !v&&RAW.MV.some(m=>m.id===EDITID)?'Phiếu '+EDITNO+' đã được khôi phục, không lưu thêm phiếu mới nữa.':''}
/* dùng trước khi lưu: báo, rồi cho bỏ phần đang sửa */
function editStop(t){const s=editLost(t);if(!s)return false;toast(s,6000);ask(esc(s)+' Bỏ phần đang sửa?','Bỏ phần đang sửa').then(y=>{if(y){editDrop();sheetDirty=false;close();later(render)}});return true}
/* đi cùng gói với phiếu mới */
function editDone(W,no,id,t){const v=editOn(t)&&EDITID&&voidOf(EDITID);if(v&&!v.rep)W.push(db.doc('voids/'+EDITID).set({...stripId(v),rep:no,repId:id}))}
function editDrop(){if(EDITT==='out'){BHOLD='';SL=[newSL()];BP='';BLE=false;BCH=BDATE='';BX=newBX();BEDIT=null}else{NB=[newNB()];NP='';NPAY='';NMETH=NSMETH='cash';NNOTE='';NSHIP='';NSPAY='';NDATE='';NPO='';NAT=[]}EDOLD='';edScope();EDITNO='';EDITID='';EDITT='';EDITIMG=[];BEDIT=null}
/* ----- phiếu sửa dở (CR-041): phiếu cũ đã rút khỏi sổ mà bản sửa chưa lưu. Báo đỏ ở trang chủ.
   Của mình thì báo ngay khi máy này không còn mở; của người khác thì sau 15 phút, lúc đó coi như bỏ dở ----- */
const EDW=15*6e4;
const edwL=()=>!R('d_cancel')?[]:VO.filter(v=>v.edit&&!v.rep&&brOf(v)===BR&&v.id!==EDITID&&(v.vBy===myName||Date.now()-v.vAt>EDW)&&!RAW.MV.some(m=>m.id===v.id&&trSt(m)!=='cx')).sort((a,b)=>b.vAt-a.vAt);
const edwCan=v=>R({out:'b_out',in:'n_in',ret:'n_ret'}[v.type]||'-');
function edwDraw(){const w=$('#edw');if(!w)return;const h=(me&&loaded?edwL():[]).map(v=>`<div><b>⚠ ${esc(voidTyp(v))} ${esc(v.no)}</b>${voidWho(v)?' · '+esc(voidWho(v)):''}${v.m.total?' · '+money(v.m.total):''}<small>Đang sửa dở từ ${when(v.vAt)}${v.vBy?' ('+esc(v.vBy)+')':''}, chưa lưu. Kho và công nợ đang thiếu phiếu này.</small><span class="row">${edwCan(v)?`<button class="btn" data-edc="${esc(v.id)}">Sửa tiếp</button>`:''}<button class="btn g" data-edb="${esc(v.id)}">Đưa về như cũ</button></span></div>`).join('');
 if(w.innerHTML!==h)setH(w,h);w.hidden=!h}
setInterval(()=>{if(cur()==='kho')edwDraw()},6e4);
$('#edw').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.edc)editMore(b.dataset.edc);else if(b.dataset.edb)voidBack(b.dataset.edb,b)};
async function editMore(id){if(!need())return;let v=voidOf(id);const con=()=>{v=voidOf(id);if(v&&v.edit&&!v.rep)return true;edwDraw();toast('Phiếu này vừa được lưu hoặc khôi phục ở máy khác.',5000);return false};
 if(!con()||!edwCan(v))return;const T=v.type;
 if(v.vBy!==myName&&!await ask(`<b>${esc(v.vBy||'Người khác')}</b> đang sửa dở phiếu này từ ${when(v.vAt)}. Hỏi lại trước khi làm thay. Bạn sửa tiếp?`,'Sửa tiếp',false))return;
 if((EDITNO||DVM||(T==='out'?SL.some(l=>l.fab):NB.some(b=>b.fab||b.code)))&&!await ask('Bỏ phần đang điền dở để mở phiếu này?','Bỏ, mở phiếu'))return;
 if(!con())return;if(EDITNO)editDrop();
 const L=A=>A.map(x=>({...x.d,id:x.id})),py=L(v.py),pays=py.filter(y=>!y.exp&&!y.ship&&!y.hold);
 editFill(id,v.m,{hold:v.ho.find(h=>H[h.id]?.status==='open')?.id||'',spays:py.filter(y=>y.ship),pays,paid:pays.reduce((a,y)=>a+(+y.amount||0),0),meth:pays[0]?.method||'cash',xs:L(v.ex).map(x=>({...x,paid:py.some(y=>y.exp===x.id)}))});
 toast('Đã mở lại phiếu '+v.no+' như trước khi sửa. Sửa xong bấm lưu.',5000)}
