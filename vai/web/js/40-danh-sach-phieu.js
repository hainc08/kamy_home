/* ================= DANH SÁCH PHIẾU ================= */
let DT='',DP='month';
$('#dtype').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;DT=b.dataset.t;$$('#dtype button').forEach(x=>x.classList.toggle('on',x===b));renderSlips()};
$('#dq').oninput=()=>renderSlips();
function renderSlips(){perSeg($('#dper'),DP,p=>{DP=p;renderSlips()});const [a,z]=rng(DP),q=norm($('#dq').value);
 $('#dxp').hidden=DT==='void';if(DT==='void'){LASTEV=[];return voidList(a,z,q)}
 let ev=DT==='pay'?[]:MV.filter(m=>(!DT||(DT==='liq'?m.liq:m.type===DT))&&m.at>=a&&m.at<z).map(m=>({at:m.at,m}));
 if(!DT||DT==='pay')ev=ev.concat(PY.filter(y=>!y.move&&y.at>=a&&y.at<z).map(y=>({at:y.at,y})));
 if(q)ev=ev.filter(x=>norm(x.m?[x.m.no,pName(x.m.partner),x.m.note,(x.m.lines||[]).map(l=>fabName(l.fab)+' '+l.color).join(' ')].join(' '):[pName(x.y.partner),x.y.note].join(' ')).includes(q));
 ev.sort((x,y)=>y.at-x.at);LASTEV=ev;
 const s={};for(const x of ev)if(x.m)s[x.m.type]=(s[x.m.type]||0)+(+x.m.total||0);
 $('#dsum').textContent=ev.length+' mục'+(s.out?' · bán '+money(s.out):'')+(s.in?' · nhập '+money(s.in):'')+(s.ret?' · khách trả '+money(s.ret):'');
 $('#dlist').innerHTML=ev.slice(0,300).map(x=>x.m?`<div class="pr" data-mid="${esc(x.m.id)}"><div><div class="nm"><span class="tp ${x.m.liq?'liq':x.m.type}">${x.m.liq?'Thanh lý':TYP[x.m.type]}</span>${esc(x.m.no)}</div><div class="sb">${when(x.at)} · ${esc(x.m.type==='adj'?'':x.m.type==='tr'?brName(brOf(x.m))+' → '+brName(x.m.to||'')+trTag(x.m):pName(x.m.partner,x.m.type))}${x.m.type==='adj'?'':' · '}${esc((x.m.lines||[]).map(l=>(F[l.fab]?.code||'?')+(l.color?' '+l.color:'')+(x.m.type==='adj'?' '+qf(l.from)+'→'+qf(l.to):' '+qf(l.qty))+un(F[l.fab])).join(', '))}</div></div><div class="bl">${x.m.type==='adj'?'':x.m.type==='tr'?(trShip(x.m)?'<small>chi phí '+money(x.m.ship)+'</small>':''):money(x.m.total)}${x.m.type!=='adj'&&(x.m.partner||x.m.type==='out')&&x.m.total-shipOf(x.m)-paidOf(x.m.id)>0?`<small class="pos">nợ ${money(x.m.total-shipOf(x.m)-paidOf(x.m.id))}</small>`:''}${shipOf(x.m)-paidShip(x.m.id)>0?`<small class="pos">nợ cước ${money(shipOf(x.m)-paidShip(x.m.id))}</small>`:''}</div></div>`
  :`<div class="pr" data-yid="${esc(x.y.id)}"><div><div class="nm"><span class="tp ${x.y.dir==='in'?'pin':'pout'}">${x.y.dir==='in'?'Thu tiền':'Chi tiền'}</span>${esc(pName(x.y.partner))}</div><div class="sb">${when(x.at)} · ${esc(METHOD[x.y.method]||'')}${x.y.note?' · '+esc(x.y.note):''}</div></div><div class="bl">${money(x.y.amount)}</div></div>`).join('')||'<div class="empty">Không có phiếu nào trong khoảng này.</div>'}
$('#dxp').onclick=()=>xpAsk('danh sách phiếu',slipsSpec);
$('#dlist').onclick=e=>{const v=e.target.closest('[data-vid]');if(v)return voidView(v.dataset.vid);const r=e.target.closest('[data-mid]');if(r){const m=MV.find(x=>x.id===r.dataset.mid);return m&&slipView(m.id,m)}const y=e.target.closest('[data-yid]');if(y)payView(y.dataset.yid)};
