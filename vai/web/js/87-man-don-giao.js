/* ================= ĐƠN GIAO CỦA TÔI (CR-019): màn duy nhất của nhân viên giao ================= */
/* Máy này chỉ nhận bảng `work` (workView trong server/giao.mjs): không giá, không nợ, không cước, không đơn người khác */
let WK={};const WKE={}; /* WKE: số đang gõ theo đơn, {n: số dòng lịch sử lúc gõ, v: ['10',…]}; đơn đổi thì bỏ */
const wkCuts=d=>d.lines.flatMap((l,i)=>l.cuts.map((x,j)=>({...x,i,j,unit:l.unit})));
const wkU=u=>UN[u]||'m';
/* tổng theo đơn vị: "38,5 m · 10 yard" */
const wkSum=(d,k)=>{const o={};for(const x of wkCuts(d)){const u=wkU(x.unit);o[u]=(o[u]||0)+(+x[k]||0)}return Object.entries(o).map(([u,q])=>qf(q)+' '+u).join(' · ')};
/* số người cắt ghi (cr) điền sẵn; cắt xong sau khi màn đã mở thì điền vào ô chưa sửa (d: số máy đã điền) */
const wkVal=id=>{const d=WK[id],C=wkCuts(d),V=C.map(x=>cutN(x.cr??x.qty)),E=WKE[id];if(E?.n!==d.n)return WKE[id]={n:d.n,v:V,d:V.slice(),e:''};V.forEach((v,i)=>{if(v!==E.d[i]){if(E.v[i]===E.d[i])E.v[i]=v;E.d[i]=v}});return E};
function wkCard(id,d){const w=d.st==='wait',gone=d.st==='sent'||d.st==='done',E=w?wkVal(id):null;let k=0;const kv=(a,b)=>b?`<span>${a}</span><b>${b}</b>`:'';
 return `<div class="wk${gone?' ok':''}" data-w="${esc(id)}"><h3>${esc(d.to||'?')}</h3><div class="sb">${esc(d.no)} · lấy hàng ở ${esc(d.from)}</div>
 <div class="dvk">${kv('Điện thoại',d.phone?`<a class="wktel" href="tel:${esc(d.phone.replace(/[^\d+]/g,''))}">${esc(d.phone)}</a>`:'')}${kv('Địa chỉ',esc(d.addr))}${kv('Vận chuyển',esc(d.ship))}${kv('Ghi chú',esc(d.note))}</div>
 ${w&&d.why?`<div class="note">Chủ shop trả lại: ${esc(d.why)}</div>`:''}
 ${d.lines.map(l=>`<div class="wkl"><b>${esc(l.name)}${l.color?' · '+esc(l.color):''}</b>${l.cuts.map(x=>{const i=k++,u=wkU(l.unit);return `<div class="wkr"><span>${esc(x.roll)}<small>báo ${qf(x.qty)} ${u}${x.cr!==undefined?` · cắt thật ${qf(x.cr)} ${u}`:''}${w&&x.left<x.qty-EPS?`, <b class="dvd">còn ${qf(x.left)} ${u}</b>`:''}</small></span>${w?`<label><input class="in" data-q="${i}" inputmode="decimal" aria-label="Số giao thật ${esc(x.roll)}" value="${esc(E.v[i])}"> ${u}</label>`:gone?`<b class="${x.real!==undefined&&Math.abs(x.real-x.qty)>EPS?'dvd':''}">${qf(x.real??x.qty)} ${u}</b>`:''}</div>`}).join('')}</div>`).join('')}
 ${w?`${d.cut?`<div class="note"><b>Chờ cắt.</b> ${d.cut==='doing'?'Vải đang được cắt':'Vải chưa cắt'}, cắt xong thì bấm Hoàn thành được.</div>`:''}<div class="wke" role="alert"${E.e?'':' hidden'}>${esc(E.e)}</div><button class="btn wkb" data-wd${d.cut?' disabled':''}>✓ Hoàn thành</button><button class="btn g wkb" data-wn>Không giao được</button>`:d.st==='ask'?`<div class="note">Đã báo không giao được: ${esc(d.why)}. Đang chờ chủ shop trả lời.</div>`:`<div class="sb">Xong lúc ${when(d.end)}</div>`}</div>`}
function wkRender(){const L=Object.entries(WK).sort((a,b)=>a[1].at-b[1].at),o=L.filter(([,d])=>d.st==='wait'||d.st==='ask'),z=L.filter(([,d])=>d.st==='sent'||d.st==='done').sort((a,b)=>b[1].end-a[1].end);
 for(const id in WKE)if(!WK[id])delete WKE[id];
 const a=document.activeElement,at=a?.dataset?.q!==undefined?[a.closest('[data-w]')?.dataset.w,a.dataset.q,a.selectionStart]:null;
 $('#wk-n').innerHTML=[['Tổng số đơn',L.length],['Chưa giao',o.length],['Đã giao hôm nay',z.length]].map(([t,n])=>`<div><b>${n}</b><span>${t}</span></div>`).join('');
 $('#wk-l').innerHTML=(o.map(([id,d])=>wkCard(id,d)).join('')||'<div class="empty">Chưa có đơn nào cần giao. Có đơn mới thì hiện ngay ở đây.</div>')+(z.length?`<h3 class="wkh">Đã giao hôm nay</h3>${z.map(([id,d])=>wkCard(id,d)).join('')}`:'');
 /* đang gõ mà dữ liệu về: giữ con trỏ */
 if(at){const i=[...$$('#wk-l [data-w]')].find(x=>x.dataset.w===at[0])?.querySelector(`[data-q="${at[1]}"]`);if(i){i.focus();try{i.setSelectionRange(at[2],at[2])}catch{}}}}
$('#wk-l').addEventListener('input',e=>{const q=e.target.dataset.q,id=e.target.closest('[data-w]')?.dataset.w;if(q!==undefined&&WKE[id])WKE[id].v[q]=e.target.value});
$('#wk-l').onclick=async e=>{const b=e.target.closest('button'),id=b?.closest('[data-w]')?.dataset.w,d=WK[id];if(!d)return;
 const say=t=>{if(WKE[id])WKE[id].e=t;wkRender()},E=wkVal(id),n=d.n;
 if('wn' in b.dataset){const why=await gate(`Không giao được đơn cho <b>${esc(d.to)}</b>? Chủ shop sẽ xem lý do rồi quyết định hủy hay giao tiếp.`,'Báo chủ shop',{why:'Lý do',nopin:1});if(why)wkDo(id,'ask',{why},n,say);return}
 const C=wkCuts(d),q=C.map((x,i)=>r2(dec(E.v[i]))),bad=C.findIndex((x,i)=>String(E.v[i]).trim()&&!(q[i]>=0));
 if(bad>=0)return say('Số ở '+C[bad].roll+' chưa đúng.');if(!q.some(x=>x>0))return say('Chưa nhập số đã giao. Không giao được cây nào thì bấm "Không giao được".');
 const real=d.lines.map(l=>l.cuts.map(()=>0));C.forEach((x,i)=>real[x.i][x.j]=q[i]);const t=wkSum({lines:d.lines.map((l,i)=>({...l,cuts:l.cuts.map((x,j)=>({...x,g:real[i][j]}))}))},'g');
 if(await ask(`Đã giao <b>${t}</b> cho <b>${esc(d.to)}</b>?${t!==wkSum(d,'qty')?`<br>Số này khác lúc báo (báo ${wkSum(d,'qty')}).`:''}`,'Đã giao xong',false))wkDo(id,'sent',{real},n,say)};
let WKB=false;
async function wkDo(id,act,args,n,say){if(WKB)return;WKB=true;const d=WK[id];$$('#wk-l button').forEach(b=>b.disabled=true);
 try{await claude.deliv(id,act,{...args,from:n});toast(act==='sent'?'Đã giao xong. Cảm ơn bạn!':'Đã báo chủ shop')}
 catch(er){const C=d?wkCuts(d):[];say(er?.lack?.length?er.lack.map(x=>{const c=C.find(y=>y.i===x.i&&y.j===x.j);return (c?.roll||'Cây vải')+' chỉ còn '+qf(x.left)+' '+wkU(c?.unit)}).join('; ')+'. Sửa lại số.':er?.code==='conflict'?'Đơn này vừa được sửa. Xem lại rồi làm lại.':dvErr(er))}
 finally{WKB=false;wkRender()}}
/* mở màn: chỉ nghe bảng work; ẩn trang thì ngắt kết nối cho đỡ tốn chỗ của server, mở lại thì nhận bản mới */
function wkStart(){let nhap=false;const cat=myRole==='cutter';document.body.classList.add('work',cat?'cat':'giao');dbRaw.collection('work').onSnapshot(s=>{const o={};s.docs.forEach(d=>o[d.id]=d.data());loaded=true;if(cat){CW=o;cwRender()}else{WK=o;wkRender();if(!nhap){nhap=true;const n=wfDraft();if(n&&WK[n.id]){wfDrop();toast(DVSENT(WK[n.id].no),8000)}else if(n)wfOpen().catch(()=>{})}}});
 document.addEventListener('visibilitychange',()=>claude.live(document.visibilityState!=='hidden'))}
/* ---------- tự lập đơn, bỏ qua bước báo hàng (CR-021) ---------- */
/* WF: {id: mã đơn giữ nguyên khi gửi lại, D: danh sách của server, br, cust, name, L: [{fab,color,roll,qty}], phone, addr, note, e: câu báo} */
let WF=null;
/* nháp ở máy này, giữ 48 giờ: chỉ phần tự gõ và mã đơn; danh sách khách, tồn thì tải lại */
const wfKey=()=>'kv_lapdon_'+(me||'');
const wfDrop=()=>{WF=null;SRD=null;try{localStorage.removeItem(wfKey())}catch{}};
function wfSave(){if(!WF)return;const{D,e,...o}=WF;try{if(o.name||o.note||o.phone||o.addr||o.L.some(l=>l.fab))localStorage.setItem(wfKey(),JSON.stringify({at:Date.now(),o}));else localStorage.removeItem(wfKey())}catch{}}
function wfDraft(){try{const r=JSON.parse(localStorage.getItem(wfKey())||'null');return r&&Date.now()-r.at<48*3600e3&&r.o?.id&&Array.isArray(r.o.L)&&r.o.L.length?r.o:null}catch{return null}}
/* mở màn lập đơn, có nháp thì mở lại nháp; hàng, khách trong nháp không còn thì bỏ chọn */
async function wfOpen(){const D=await claude.delivForm(),o=wfDraft();if(WF)return;WF={id:dbRaw.collection('deliv').doc().id,br:'',cust:'',name:'',chan:(D.chans||[])[0]||'',L:[wfL()],phone:'',addr:'',note:'',...o,D,e:''};
 if(!D.places.some(x=>x.id===WF.br))WF.br='';if(!WF.chan)WF.chan=(D.chans||[])[0]||'';WF.cust=wfFind(WF.name)?.id||'';const R=wfR();WF.L=WF.L.map(l=>{const A=R.filter(r=>r.fab===l.fab),C=A.filter(r=>r.color===l.color);return{...wfL(),...l,...(A.length?C.length?C.some(r=>r.id===l.roll)?{}:{roll:''}:{color:'',roll:''}:{fab:'',color:'',roll:''})}});
 wfDraw();if(o)toast('Đã mở lại đơn đang lập dở',4500)}
/* nhắc khi lấy vào phần đang giữ, đang chờ giao (như màn Bán vải), không chặn */
function wfWarn(){WF.L.forEach((l,i)=>{const el=$(`#wk-f [data-i="${i}"] [data-wn]`),same=x=>x.fab===l.fab&&x.color===l.color,b=WF.D.busy.find(x=>x.br===WF.br&&same(x))?.q||0,C=wfR().filter(same),q=WF.L.filter(same).reduce((a,x)=>a+(r2(dec(x.qty))||0),0);
 el.textContent=l.fab&&b>0&&r2(dec(l.qty))>0&&q>C.reduce((a,r)=>a+r.left,0)-b+EPS?`⚠ Lấy vào phần đang giữ hoặc chờ giao của khách khác (${qf(b)} ${wkU(C[0]?.unit)}). Báo chủ shop biết.`:''})}
const wfL=()=>({fab:'',color:'',roll:'',qty:''}),wfR=()=>WF.D.rolls.filter(r=>r.br===WF.br);
const wfUniq=(L,k)=>[...new Map(L.map(r=>[r[k],r])).values()];
/* chia số mét vào cây: cây đã chọn, hoặc như màn Bán vải (một cây vừa đủ, không có thì gộp từ cây ít nhất) */
function wfCalc(){const left={};for(const r of wfR())left[r.id]=r.left;let err='';const lines=[];
 WF.L.forEach((l,i)=>{const n=WF.L.length>1?`Dòng ${i+1}: `:'',q=r2(dec(l.qty));if(err)return;if(!l.fab)return void(err=n+'Chưa chọn vải.');
  const all=wfR().filter(r=>r.fab===l.fab&&r.color===l.color),c=all.filter(r=>(l.roll?r.id===l.roll:true)&&left[r.id]>EPS).sort((a,b)=>(!!a.bulk-!!b.bulk)||(!!a.lost-!!b.lost)||left[a.id]-left[b.id]),u=wkU(wfR().find(r=>r.fab===l.fab)?.unit);
  if(!all.length)return void(err=n+(l.color||!wfR().some(r=>r.fab===l.fab)?'Vải này vừa hết hàng, chọn lại.':'Chưa chọn màu.'));if(!(q>0))return void(err=n+'Chưa nhập số lượng đã giao.');
  const tot=r2(c.reduce((a,r)=>a+left[r.id],0));if(tot+EPS<q)return void(err=`${n}${l.roll?'Cây này':'Màu này'} chỉ còn ${qf(tot)} ${u}.`);
  const one=c.find(r=>left[r.id]+EPS>=q),cuts=[];let rest=q;for(const r of one?[one]:c){if(rest<=EPS)break;const t=r2(Math.min(rest,left[r.id]));cuts.push({roll:r.id,qty:t,unit:u});left[r.id]=r2(left[r.id]-t);rest=r2(rest-t)}
  lines.push({fab:l.fab,unit:u,qty:q,cuts})});return{err,lines}}
const wfFind=t=>{const k=nameKey(t);return k?WF.D.customers.find(c=>c.br===WF.br&&nameKey(c.name)===k):null};
/* cùng tên ở nơi khác: server không nhận tên trùng (CR-016), nói trước */
const wfFar=()=>{const k=nameKey(WF.name),c=k&&!WF.cust?WF.D.customers.find(c=>c.br!==WF.br&&nameKey(c.name)===k):null;return c?`${c.name} là khách thuộc ${WF.D.places.find(x=>x.id===c.br)?.name||'nơi khác'}. Đổi ô Lấy hàng ở, hoặc hỏi chủ shop.`:''};
function wfCust(){const q=norm(WF.name),L=WF.cust||!q?[]:WF.D.customers.filter(c=>c.br===WF.br&&norm(c.name).includes(q)).slice(0,8);
 $('#wk-f [data-cl]').innerHTML=L.map(c=>`<button class="chip" data-c="${esc(c.id)}">${esc(c.name)}</button>`).join('')+(wfFar()?`<div class="hint dvd">${esc(wfFar())}</div>`:q&&!WF.cust&&!wfFind(WF.name)?`<div class="hint">${L.length?'Bấm chọn khách, hoặc để nguyên':'Chưa có khách này. Để nguyên'} thì "${esc(WF.name.trim())}" được thêm làm khách mới.</div>`:'')}
function wfDraw(){const B=$('#wk-f');B.hidden=!WF;$('#wk-new').hidden=!!WF;$('#wk-n').hidden=$('#wk-l').hidden=!!WF;if(!WF){B.innerHTML='';return}
 const R0=wfR(),op=(L,v,t)=>`<option value="">${t}</option>`+L.map(([k,n])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(n)}</option>`).join(''),sum=L=>{const u=wkU(L[0]?.unit);return qf(L.reduce((a,r)=>a+r.left,0))+' '+u};
 B.innerHTML=`<h3>Đơn đã giao</h3><div class="note">Điền hàng <b>đã giao</b> cho khách. Gửi là kho trừ ngay; chủ shop kiểm lại và điền giá.</div>
 ${WF.D.places.length>1?`<label class="f" for="wf-b">Lấy hàng ở</label><select id="wf-b" class="in" data-f="br">${WF.D.places.map(x=>`<option value="${esc(x.id)}"${x.id===WF.br?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''}
 <label class="f" for="wf-c">Khách hàng</label><input id="wf-c" class="in" data-f="cust" maxlength="120" autocomplete="off" placeholder="Gõ tên khách để tìm" value="${esc(WF.name)}"><div data-cl></div>
 <label class="f" for="wf-k">Kênh bán</label><select id="wf-k" class="in" data-f="chan">${[...new Set([...(WF.D.chans||[]),...(WF.chan?[WF.chan]:[])])].map(k=>`<option value="${esc(k)}"${k===WF.chan?' selected':''}>${esc(k)}</option>`).join('')}</select>
 ${WF.L.map((l,i)=>{const A=R0.filter(r=>r.fab===l.fab),C=A.filter(r=>r.color===l.color),cs=wfUniq(A,'color');
  return `<div class="wk" data-i="${i}"><label class="f" for="wf-f${i}">Vải</label><select id="wf-f${i}" class="in" data-l="fab">${op(wfUniq(R0,'fab').sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(r=>[r.fab,r.name]),l.fab,'— Chọn vải —')}</select>
  ${l.fab?`<label class="f" for="wf-m${i}">Màu</label><select id="wf-m${i}" class="in" data-l="color">${cs.some(r=>!r.color)?'':'<option value="">— Chọn màu —</option>'}${cs.map(r=>`<option value="${esc(r.color)}"${r.color===l.color?' selected':''}>${esc((r.color||'Không màu')+' · còn '+sum(A.filter(x=>x.color===r.color)))}</option>`).join('')}</select>`:''}
  ${C.length?`<label class="f" for="wf-r${i}">Cây</label><select id="wf-r${i}" class="in" data-l="roll">${op(C.map(r=>[r.id,r.roll+' · còn '+sum([r])]),l.roll,'Máy tự chọn cây')}</select>`:''}
  <label class="f" for="wf-q${i}">Số lượng đã giao${l.fab?' ('+wkU(A[0]?.unit)+')':''}</label><input id="wf-q${i}" class="in" data-l="qty" inputmode="decimal" autocomplete="off" value="${esc(l.qty)}"><div class="hint dvd" data-wn role="status"></div>${WF.L.length>1?'<button class="btn g s" data-wfd style="margin-top:8px">Bỏ dòng này</button>':''}</div>`}).join('')}
 <button class="btn g wkb" data-wfa>+ Thêm vải</button>
 <label class="f" for="wf-p">Điện thoại (để trống thì lấy theo khách)</label><input id="wf-p" class="in" data-f="phone" inputmode="tel" maxlength="40" value="${esc(WF.phone)}">
 <label class="f" for="wf-a">Địa chỉ (để trống thì lấy theo khách)</label><input id="wf-a" class="in" data-f="addr" maxlength="300" value="${esc(WF.addr)}">
 <label class="f" for="wf-n">Ghi chú</label><input id="wf-n" class="in" data-f="note" maxlength="500" value="${esc(WF.note)}">
 <div class="wke" role="alert"${WF.e?'':' hidden'}>${esc(WF.e)}</div><button class="btn wkb" data-wfs>✓ Đã giao, gửi chủ shop</button><button class="btn g wkb" data-wfx>Bỏ, không lập nữa</button>`;wfCust();wfWarn();wfSave()}
const wfSay=t=>{WF.e=t;const a=$('#wk-f .wke');a.textContent=t;a.hidden=!t};
/* như dvSent: lần gửi trước đã tới server */
function wfSent(){const d=WK[WF.id];if(!d)return false;wfDrop();wfDraw();toast(DVSENT(d.no),8000);return true}
$('#wk-new').onclick=async e=>{const b=e.target;busy(b,true);try{await wfOpen();$('#wk-f').scrollIntoView({block:'start'})}catch(er){toast(er.message,5000)}finally{busy(b,false)}};
$('#wk-f').addEventListener('input',e=>{const k=e.target.dataset.f,i=e.target.closest('[data-i]')?.dataset.i;if(e.target.tagName==='SELECT'||!WF)return;if(k==='cust'){WF.name=e.target.value;WF.cust=wfFind(WF.name)?.id||'';wfCust()}else if(k)WF[k]=e.target.value;else if(i!==undefined){WF.L[i].qty=e.target.value;wfWarn()}wfSave()});
$('#wk-f').addEventListener('change',e=>{if(e.target.tagName!=='SELECT'||!WF)return;const v=e.target.value,k=e.target.dataset.l,id=e.target.id;
 if(e.target.dataset.f==='br'){WF.br=v;WF.L=[wfL()];WF.cust=wfFind(WF.name)?.id||''}
 else if(e.target.dataset.f==='chan')WF.chan=v
 else{const l=WF.L[e.target.closest('[data-i]').dataset.i];if(k==='fab'){Object.assign(l,wfL(),{fab:v});const cs=wfUniq(wfR().filter(r=>r.fab===v),'color');if(cs.length===1)l.color=cs[0].color}else if(k==='color'){l.color=v;l.roll=''}else{l.roll=v;const r=wfR().find(r=>r.id===v);if(r)l.qty=cutN(r.left)}}
 WF.e='';wfDraw();$('#'+id)?.focus()});
$('#wk-f').onclick=async e=>{const b=e.target.closest('button');if(!b||!WF)return;
 if(b.dataset.c){const c=WF.D.customers.find(x=>x.id===b.dataset.c);WF.cust=c.id;WF.name=c.name;$('#wf-c').value=c.name;wfSave();return wfCust()}
 if('wfa' in b.dataset){WF.L.push(wfL());return wfDraw()}if('wfd' in b.dataset){WF.L.splice(+b.closest('[data-i]').dataset.i,1);return wfDraw()}
 if('wfx' in b.dataset){if((WF.name||WF.L.some(l=>l.fab))&&!await ask('Bỏ đơn đang lập?','Bỏ'))return;wfDrop();return wfDraw()}
 if(!('wfs' in b.dataset)||wfSent())return;if(!nameKey(WF.name))return wfSay('Chưa có khách hàng.');if(wfFar())return wfSay(wfFar());const c=wfCalc();if(c.err)return wfSay(c.err);wfSay('');
 const o={};for(const l of c.lines)o[l.unit]=(o[l.unit]||0)+l.qty;
 if(!await ask(`Đã giao <b>${Object.entries(o).map(([u,q])=>qf(q)+' '+u).join(' · ')}</b> cho <b>${esc(WF.name.trim())}</b>${WF.cust?'':' (khách mới)'}?`,'Đã giao, gửi',false))return;
 $$('#wk-f button').forEach(x=>x.disabled=true);
 try{try{await claude.deliv(WF.id,'self',{br:WF.br,...(WF.cust?{partner:WF.cust}:{newName:WF.name}),chan:WF.chan,phone:WF.phone,addr:WF.addr,note:WF.note,lines:c.lines.map(l=>({fab:l.fab,cuts:l.cuts.map(x=>({roll:x.roll,qty:x.qty}))}))})}catch(er){if(er.code!=='conflict')throw er;/* mã đơn đã có: chính là lần gửi trước */if(!wfSent()){wfDrop();wfDraw();toast(DVSENT('này'),8000)}return}
  wfDrop();wfDraw();toast('Đã gửi chủ shop. Cảm ơn bạn!')}
 catch(er){const t=er?.code==='dup-name'?'Tên này đã có trong sổ của shop. Hỏi chủ shop, hoặc ghi tên khác.':er?.code==='giao-stock'?'Kho vừa đổi, hàng không còn đủ. Đã tải lại số còn, xem lại rồi gửi.':dvErr(er);if(er?.code==='giao-stock')try{WF.D=await claude.delivForm()}catch{}WF.e=t;wfDraw()}};
/* CR-024: người giao tìm mã hàng, xem còn bao nhiêu, ở nơi nào, lô, cây (chỉ xem, không giá). Số tải từ /api/deliv-form, giữ 60 giây */
let SRD=null,SRT=0,SRQ=0;
async function srData(){if(!SRD||Date.now()-SRT>60e3){SRD=await claude.delivForm();SRT=Date.now()}return SRD}
async function srRender(){const n=++SRQ,q=norm($('#wk-q').value.trim()),B=$('#wk-sr');if(!q){B.innerHTML='';return}
 let D;try{D=await srData()}catch(er){if(n===SRQ)B.innerHTML=`<div class="hint dvd">Chưa tải được số tồn: ${esc(er.message||'')}</div>`;return}if(n!==SRQ)return;
 const F=new Map();for(const r of D.rolls)if(norm(r.name).includes(q)){if(!F.has(r.fab))F.set(r.fab,[]);F.get(r.fab).push(r)}
 if(!F.size){B.innerHTML='<div class="hint">Không có mã nào khớp, hoặc mã đó đã hết hàng.</div>';return}
 const pl=id=>D.places.find(x=>x.id===id)?.name||'Nơi khác',tot=L=>qf(L.reduce((a,r)=>a+r.left,0));
 B.innerHTML=[...F.values()].sort((a,b)=>a[0].name.localeCompare(b[0].name,'vi')).slice(0,20).map(L=>{const u=wkU(L[0].unit);
  return `<div class="wk srf"><b>${esc(L[0].name)}</b>${wfUniq(L,'color').map(c=>{const C=L.filter(r=>r.color===c.color),b=D.busy.filter(x=>x.fab===c.fab&&x.color===c.color).reduce((a,x)=>a+x.q,0);
   return `<div class="srm"><div><b>${esc(c.color||'Không màu')}</b> · còn ${tot(C)} ${u}</div>${b>0?`<div class="hint dvd">đang giữ, chờ giao ${qf(b)} ${u}</div>`:''}${wfUniq(C,'br').map(p=>{const P=C.filter(r=>r.br===p.br);
    return `<div class="hint">${esc(pl(p.br))}: ${tot(P)} ${u}${p.loc?` · 📍 ${esc(p.loc)}`:''}</div>${P.sort((a,b)=>a.roll.localeCompare(b.roll,'vi',{numeric:true})).map(r=>`<div class="hint">· ${esc(r.roll)}: ${qf(r.left)} ${u}</div>`).join('')}`}).join('')}</div>`}).join('')}</div>`}).join('')+(F.size>20?'<div class="hint">Còn nhiều mã khác, gõ thêm chữ để lọc.</div>':'')}
$('#wk-q').addEventListener('input',()=>{clearTimeout(srRender.t);srRender.t=setTimeout(srRender,250)});
