/* ================= VIỆC CẮT CỦA TÔI (CR-004): màn duy nhất của nhân viên cắt ================= */
/* Máy này chỉ nhận bảng `work` (cutView trong server/cat.mjs): không giá, không khách, không việc của người khác */
let CW={};const CWN={},CWR={}; /* CWN: ghi chú đang gõ theo việc; CWR: số cắt thật đang gõ, {n: các phần phải cắt lúc gõ (chỉ đổi lời dặn thì giữ số đang gõ), v: ['10',…], e: câu báo} */
const cwVal=id=>{const j=CW[id],n=JSON.stringify(j.lines);if(CWR[id]?.n!==n)CWR[id]={n,v:wkCuts(j).map(x=>cutN(x.qty)),e:''};return CWR[id]};
let CWB=false;
function cwCard(id,j){const u=l=>wkU(l.unit),go=j.st==='doing',E=go?cwVal(id):null;let k=0;
 return `<div class="wk${go?' go':''}" data-w="${esc(id)}"><h3>${esc(j.no)}</h3><div class="sb">${when(j.at)} · ${esc(j.from)}</div>${j.note?`<div class="note">${esc(j.note)}</div>`:''}
 ${j.lines.map(l=>`<div class="wkl"><b>${esc(l.name)}${l.color?' · '+esc(l.color):''}</b>${l.cuts.map(x=>`<div class="wkr"><span>${esc(x.roll)}${x.real!==undefined?`<small>cắt thật ${qf(x.real)} ${u(l)}</small>`:''}</span><b class="cwq">${qf(x.qty)} ${u(l)}</b></div>${go?`<div class="wkr"><span>Số cắt thật</span><label><input class="in" data-cq="${k}" inputmode="decimal" aria-label="Số cắt thật ${esc(x.roll)}" value="${esc(E.v[k++])}"> ${u(l)}</label></div>`:''}`).join('')}</div>`).join('')}
 ${j.st==='wait'?'<button class="btn wkb" data-cs>Bắt đầu cắt</button>':go?`<label class="f">Ghi chú (nếu có)<input class="in" data-cn maxlength="200" value="${esc(CWN[id]||'')}" placeholder="VD: thiếu 0,5 m"></label><div class="wke" role="alert"${E.e?'':' hidden'}>${esc(E.e)}</div><button class="btn wkb" data-cd>✓ Đã cắt xong</button>`:`<div class="sb">Xong lúc ${when(j.end)}${j.say?' · '+esc(j.say):''}</div>`}</div>`}
function cwRender(){const L=Object.entries(CW).sort((a,b)=>a[1].at-b[1].at),of=s=>L.filter(([,j])=>j.st===s),d=of('doing'),w=of('wait'),z=of('done').sort((a,b)=>b[1].end-a[1].end),card=([id,j])=>cwCard(id,j);
 for(const O of [CWN,CWR])for(const id in O)if(CW[id]?.st!=='doing')delete O[id];
 const a=document.activeElement,ak=a?.dataset?.cn!==undefined?'[data-cn]':a?.dataset?.cq!==undefined?`[data-cq="${a.dataset.cq}"]`:'',at=ak?[a.closest('[data-w]')?.dataset.w,a.selectionStart]:null,mo=$('#ct-l details')?.open;
 $('#ct-n').innerHTML=[['Tổng cần làm',d.length+w.length],['Đang làm',d.length],['Chưa làm',w.length]].map(([t,n])=>`<div><b>${n}</b><span>${t}</span></div>`).join('');
 $('#ct-l').innerHTML=([...d,...w].map(card).join('')||'<div class="empty">Chưa có việc cắt nào. Có việc mới thì hiện ngay ở đây.</div>')+(z.length?`<details class="wkh"${mo?' open':''}><summary>Đã cắt hôm nay (${z.length})</summary><div class="cwz">${z.map(card).join('')}</div></details>`:'');
 if(at){const i=[...$$('#ct-l [data-w]')].find(x=>x.dataset.w===at[0])?.querySelector(ak);if(i){i.focus();try{i.setSelectionRange(at[1],at[1])}catch{}}}}
$('#ct-l').addEventListener('input',e=>{const id=e.target.closest('[data-w]')?.dataset.w,q=e.target.dataset.cq;if(e.target.dataset.cn!==undefined)CWN[id]=e.target.value;else if(q!==undefined&&CWR[id])CWR[id].v[q]=e.target.value});
$('#ct-l').onclick=async e=>{const b=e.target.closest('button'),id=b?.closest('[data-w]')?.dataset.w,j=CW[id];if(!j||CWB)return;const done='cd' in b.dataset,n=j.n;
 let real,say=()=>{};if(done){const E=cwVal(id),q=E.v.map(v=>r2(dec(v)));say=t=>{E.e=t;cwRender()};if(q.some(x=>!(x>0)))return say('Số cắt thật phải lớn hơn 0.');let i=0;real=j.lines.map(l=>l.cuts.map(()=>q[i++]));
  const t=wkSum({lines:j.lines.map((l,a)=>({...l,cuts:l.cuts.map((x,b)=>({...x,g:real[a][b]}))}))},'g'),lech=q.some((x,a)=>Math.abs(x-wkCuts(j)[a].qty)>EPS);E.e='';
  if(!await ask(`Đã cắt xong <b>${esc(j.no)}</b>: ${esc(t)}?${lech?`<br>Khác số phải cắt (${esc(wkSum(j,'qty'))}).`:''}`,'Đã cắt xong',false))return}
 if(CWB)return;CWB=true;$$('#ct-l button').forEach(x=>x.disabled=true);
 try{await claude.cut(id,done?'done':'start',{from:n,...(done?{say:CWN[id]||'',real}:{})});if(done)toast('Đã cắt xong. Cảm ơn bạn!')}
 catch(er){if(/^cat-(real|stock)$/.test(er?.code||''))say(er.message);else toast(er?.code==='conflict'?'Việc này vừa được sửa. Xem lại rồi làm lại.':'Chưa làm được: '+dvErr(er),6000)}
 finally{CWB=false;cwRender()}};
