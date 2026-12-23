/* ================= VIỆC CẮT (CR-004): chọn người cắt lúc lập đơn, phiếu; theo dõi ở Bàn giao và trên phiếu ================= */
/* Việc nằm ở bảng cutjobs (RAW.CJ), id = id đơn bàn giao hoặc id phiếu lập thẳng. Server lập và đổi (server/cat.mjs), máy này chỉ gửi lựa chọn và gọi claude.cut */
const CTS={wait:'Chờ cắt',doing:'Đang cắt',done:'Đã cắt'};
let CCREW=[]; /* tài khoản nhân viên cắt đang dùng, chỉ chủ shop và admin có */
const ctOpen=j=>j?.st==='wait'||j?.st==='doing';
const ctTag=id=>{const s=RAW.CJ[id]?.st;return CTS[s]?`<span class="dvt ct ${s}">✂ ${CTS[s]}</span>`:''};
/* phiếu đang lập (kết quả sCalc) có phần nào phải cắt không */
const ctNeed=c=>full&&CCREW.length>0&&!dvCls()&&c.res.some(o=>(o.cuts||[]).some(x=>!x.whole));
const ctSel=(v,at)=>`<select class="in" ${at}><option value="">— Chưa giao cho ai —</option>${CCREW.map(c=>`<option value="${esc(c.uid)}"${c.uid===v?' selected':''}>${esc(c.name)}</option>`).join('')}</select>`;
const ctForm=(p,who,note)=>`<div data-ctf><label class="f" for="${p}-cw">Người cắt</label>${ctSel(who,`id="${p}-cw" data-ctw data-dv="cutTo"`)}<label class="f" for="${p}-cn">Dặn người cắt</label><input id="${p}-cn" class="in" data-ctn data-dv="cutNote" maxlength="200" value="${esc(note)}" placeholder="VD: cắt thẳng canh, gấp đôi"></div>`;
/* hộp Tính tiền, Chuyển hàng; phiếu đang sửa thì chọn sẵn người cũ */
/* phiếu chốt từ đơn bàn giao: hàng đã cắt, đã giao theo đơn, không hỏi nữa */
const ctAsk=c=>{if(!ctNeed(c)||(EDITID&&Object.values(RAW.DL).some(d=>d.move&&dvSlip(d).ids.includes(EDITID))))return '';const j=(EDITID&&RAW.CJ[EDITID])||{};return ctForm('bp',j.who||'',j.note||'')};
const ctPick=()=>{const w=$('#sh [data-ctw]');return w?{cut:{to:w.value,note:$('#sh [data-ctn]').value}}:{}};
/* nhắc trước khi hủy, sửa phiếu hoặc đơn */
const ctWarn=id=>{const s=RAW.CJ[id]?.st;return s==='doing'?' <b>Vải đang cắt dở.</b>':s==='done'?' <b>Vải đã cắt xong.</b>':''};
/* khung việc cắt trong trang đơn, trang phiếu: tự vẽ lại khi dữ liệu về */
/* số cắt thật (CR-035): điền vào các dòng hàng của đơn, đúng phần cắt; chưa cắt xong thì giữ số báo */
function ctReal(id,lines){const j=RAW.CJ[id],P=j?.st==='done'?dvCuts(j.lines):[];return (lines||[]).map(l=>({...l,cuts:(l.cuts||[]).map(x=>{const i=x.whole?-1:P.findIndex(y=>y.fab===l.fab&&y.color===(l.color||'')&&y.roll===x.roll&&y.qty===x.qty),r=i<0?undefined:P.splice(i,1)[0].real;return r===undefined?x:{...x,qty:r}})}))}
const ctRealT=j=>dvCuts(j.lines).some(x=>x.real!==undefined)?dvTxt(dvSum({lines:j.lines.map(l=>({...l,cuts:l.cuts.map(x=>({...x,qty:x.real??x.qty}))}))}),'a'):'';
const ctLech=j=>!!j&&j.st==='done'&&dvCuts(j.lines).some(x=>x.real!==undefined&&dvNe(x.real,x.qty));
const ctBox=id=>`<div data-ctb="${esc(id)}">${ctIn(id)}</div>`;
function ctIn(id){const j=RAW.CJ[id];if(!j||!CTS[j.st])return '';const o=ctOpen(j),d=RAW.DL[id],m=d?null:RAW.MV.find(x=>x.id===id),gone=d?!['wait','ask'].includes(d.st):!m||(m.type==='tr'&&trSt(m)!=='wait'),kv=(k,v)=>v?`<span>${k}</span><b>${v}</b>`:'';
 return `<h3>Cắt vải ${ctTag(id)}</h3><div class="dvk">${kv('Phải cắt',esc(dvTxt(dvSum(j),'a')))}${kv('Cắt thật',esc(ctRealT(j)))}${full&&o?'':kv('Người cắt',esc(j.whoName||(o?'Chưa giao cho ai':'')))}${kv('Dặn người cắt',esc(j.note))}${kv('Người cắt ghi',esc(j.say||''))}${j.startAt?kv('Bắt đầu',when(j.startAt)):''}${j.endAt?kv('Xong',when(j.endAt)):''}</div>
 ${full&&o?`<label class="f">Người cắt${ctSel(j.who,'data-cts')}</label><button class="btn g s" data-cta="done">✓ Đã cắt xong</button>`:''}${full&&j.st==='done'&&!gone?'<button class="btn g s" data-cta="reopen">Mở lại việc cắt</button>':''}`}
async function ctAct(id,act,args,el){const j=RAW.CJ[id];if(!j||!need())return;busy(el,true);
 try{await claude.cut(id,act,{...args,from:(j.hist||[]).length});sheetDirty=false;dvGot();toast(act==='assign'?'Đã đổi người cắt':act==='done'?'Đã ghi là cắt xong':'Đã mở lại việc cắt')}
 catch(er){toast('Chưa làm được: '+dvErr(er),6000)}finally{if(act==='assign')sheetDirty=false;busy(el,false);ctDraw()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cta]');if(b)ctAct(b.closest('[data-ctb]').dataset.ctb,b.dataset.cta,{},b)});
document.addEventListener('change',e=>{if(e.target.matches?.('[data-cts]'))ctAct(e.target.closest('[data-ctb]').dataset.ctb,'assign',{to:e.target.value},e.target)});
const ctDraw=()=>$$('[data-ctb]').forEach(x=>{x.innerHTML=ctIn(x.dataset.ctb)});
/* thẻ "Việc cắt" ở Bàn giao: việc chưa xong của nơi đang xem */
const ctList=()=>Object.entries(RAW.CJ).filter(([,j])=>inBr(j)&&ctOpen(j)).sort((a,b)=>a[1].at-b[1].at);
function ctRender(){const L=ctList(),row=([id,j])=>{const d=RAW.DL[id],m=RAW.MV.find(x=>x.id===id);return `<div class="pr" ${d?'data-dvo':'data-dvm'}="${esc(id)}"><div><div class="nm">${esc(dvTxt(dvSum(j),'a'))} ${ctTag(id)}</div><div class="sb">${esc(j.no)} · ${esc(d?dvTo(d):m?.type==='tr'?brName(m.to||''):pName(m?.partner))} · ${when(j.at)}</div>${j.note?`<div class="sb">${esc(j.note)}</div>`:''}</div><div class="bl"><small>${j.who?'✂ '+esc(j.whoName):'Chưa giao cho ai'}</small></div></div>`};
 setH($('#dv-cat'),[['Chưa giao cho ai',L.filter(x=>!x[1].who)],['Đang cắt',L.filter(x=>x[1].who&&x[1].st==='doing')],['Chờ cắt',L.filter(x=>x[1].who&&x[1].st==='wait')]].filter(g=>g[1].length).map(([h,G])=>`<h3>${h} (${G.length})</h3>${G.map(row).join('')}`).join('')||'<div class="empty">Không có việc cắt nào đang chờ.</div>')}
