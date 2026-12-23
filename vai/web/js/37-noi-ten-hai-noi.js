/* ================= NỐI TÊN CỦA CÙNG MỘT NGƯỜI Ở HAI NƠI (CR-016): xem chéo công nợ, không cộng chung ================= */
const canLink=()=>R('p_edit')&&R('p_view');
const lkGrp=(id,p)=>p&&p.same?Object.keys(RAW.PA).filter(k=>RAW.PA[k].same===p.same&&RAW.PA[k].kind===p.kind):[id];
/* Nối bản ghi d (id, có thể chưa lưu) với người oid ở nơi khác. Trả {d, W:[[id, bản ghi cần ghi thêm]]}, hoặc {err}. Mỗi nơi chỉ một tên trong nhóm. */
function linkPlan(id,d,oid){const P=RAW.PA,o=P[oid];if(!o)return{err:'Người này vừa bị xóa'};if(o.kind!==d.kind)return{err:'Chỉ nối được hai người cùng loại'};
 const ids=[...new Set([id,...lkGrp(id,d),...lkGrp(oid,o)])],br=k=>k===id&&!P[id]?BR:brOf(P[k]),seen={};
 for(const k of ids){const b=br(k);if(seen[b]){const x=P[k]||d,y=P[seen[b]]||d;return{err:`${x.name} và ${y.name} đều ở ${brName(b)}. Bỏ nối tên cũ trước`}}seen[b]=k}
 const s=d.same||o.same||db.collection('partners').doc().id;
 return{d:{...d,same:s},W:ids.filter(k=>k!==id&&P[k].same!==s).map(k=>[k,{...P[k],same:s}])}}
const lkWrite=W=>Promise.all(W.map(([k,v])=>db.doc('partners/'+k).set(v)));
function linkBtn(id){const p=PA[id];return p&&canLink()&&BRS.length?'<button class="btn g" data-lkadd>Nối với tên ở nơi khác</button>':''}
/* Khung chỉ xem: công nợ của những tên đã nối, mỗi nơi một khung */
function linkBox(id){if(!R('p_view'))return '';return linkedOf(id).map(k=>{const q=RAW.PA[k];return atPlace(brOf(q),()=>{const B=bookOf(k),{sup,svc,cy}=B;
  const M=(c,v)=>cy?dualH(Math.abs(c),Math.abs(v)):money(Math.abs(v)),debt=cy?B.cb:B.b;
  const st=debt>0?(sup?'shop đang nợ ':'khách đang nợ ')+`<b style="color:var(--bad)">${M(B.cb,B.b)}</b>`:debt<0?(sup?'đang giữ tiền dư ':'shop giữ tiền dư ')+`<b>${M(B.cb,B.b)}</b>`:'không nợ';
  const row=(tp,cls,t,at,c,v)=>`<div class="pr" style="cursor:default"><div><div class="nm"><span class="tp ${cls}">${tp}</span>${esc(t)}</div><div class="sb">${when(at)}</div></div><div class="bl">${M(c,v)}</div></div>`;
  const ev=[...B.L.map(x=>({at:x.at,h:x.k==='ob'?row(svc?'Chi phí đầu kỳ':'Nợ đầu kỳ','adj','',x.at,x.c,x.v):x.k==='ex'?row(ECAT[x.x.cat]||'Chi phí','out',x.x.note||'',x.at,0,x.v):x.k==='sh'?row('Cước vận chuyển','in',x.m.no||'',x.at,0,x.v):row(TYP[x.m.type],x.m.type,x.m.no||'',x.at,x.c,x.v)})),
   ...B.P.map(x=>({at:x.at,h:row(x.neg?(svc?'Hoàn lại':sup?'NCC hoàn':'Trả khách'):(svc?'Đã trả':sup?'Trả NCC':'Thu tiền'),x.neg?'pout':'pin',METHOD[x.y.method]||'',x.at,x.c,x.v)}))].sort((a,b)=>b.at-a.at);
  return `<div class="lkb"><div class="lkh"><b>🏪 ${esc(brName(BR))} · ${esc(q.name)}</b><span>chỉ xem</span></div><p>${st}</p>${ev.map(x=>x.h).join('')||'<div class="hint">Chưa có giao dịch.</div>'}<p class="hint">Nợ của ${esc(brName(BR))}, không cộng vào số ở trên. Muốn thu, trả tiền thì chuyển sang nơi đó.</p>${canLink()?`<button class="btn g s" data-lkdel="${esc(k)}">Bỏ nối</button>`:''}</div>`})}).join('')}
/* Bấm nút nối, bỏ nối trong trang của một người; true = đã xử lý. back: vẽ lại trang đó */
function linkClick(e,id,back){const b=e.target.closest('[data-lkadd],[data-lkdel]');if(!b)return false;
 if('lkadd' in b.dataset)linkForm(id,back);else linkDel(id,b.dataset.lkdel,back);return true}
async function linkDel(id,oid,back){const o=RAW.PA[oid],p=PA[id];if(!o||!p||!canLink()||!need())return;
 if(!await ask(`Bỏ nối <b>${esc(p.name)}</b> với <b>${esc(o.name)}</b> ở ${esc(brName(brOf(o)))}? Công nợ mỗi nơi giữ nguyên, chỉ không xem chéo nữa.`,'Bỏ nối',false))return;
 const g=lkGrp(oid,RAW.PA[oid]).filter(k=>k!==oid),out=[oid,...(g.length<2?g:[])];
 try{await lkWrite(out.map(k=>{const d={...RAW.PA[k]};delete d.same;return[k,d]}));logIt('link','Bỏ nối '+p.name+' với '+o.name+' ('+brName(brOf(o))+')',id);toast('Đã bỏ nối');back()}catch(er){toast('Chưa lưu được: '+wErr(er))}}
function linkForm(id,back){const p=PA[id];if(!p||!canLink()||!need())return;const mine=new Set(lkGrp(id,p));
 const L=Object.entries(RAW.PA).filter(([k,q])=>q.kind===p.kind&&brOf(q)!==brOf(p)&&!mine.has(k)).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'vi'));
 sheet(`<h2>Nối ${esc(p.name)}</h2><p class="hint">Chọn tên của <b>cùng người này</b> ở nơi khác. Nối xong, hai nơi xem được công nợ, phiếu và các lần trả tiền của nhau; số nợ mỗi nơi vẫn tính riêng.</p>
 <input id="lk-q" class="in" type="search" placeholder="Tìm tên…" autocomplete="off"><div id="lk-l"></div><div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 const draw=()=>{const q=norm($('#lk-q').value);$('#lk-l').innerHTML=L.filter(([,x])=>norm(x.name).includes(q)).slice(0,100).map(([k,x])=>`<div class="pr" data-lk="${esc(k)}"><div><div class="nm">${esc(x.name)}</div><div class="sb">${esc(brName(brOf(x)))}</div></div><div class="bl">Chọn ›</div></div>`).join('')||'<div class="empty">Không có tên nào ở nơi khác.</div>'};
 draw();$('#sh').oninput=draw;
 $('#sh').onclick=async e=>{if(e.target.closest('[data-x]'))return back();const r=e.target.closest('[data-lk]');if(!r)return;const oid=r.dataset.lk,o=RAW.PA[oid];if(!o||!PA[id])return;
  const pl=linkPlan(id,PA[id],oid);if(pl.err)return toast(pl.err,4500);
  if(!await ask(`<b>${esc(p.name)}</b> và <b>${esc(o.name)}</b> ở ${esc(brName(brOf(o)))} là cùng một người?`,'Đúng, nối lại',false))return;
  try{await lkWrite([[id,pl.d],...pl.W]);logIt('link','Nối '+p.name+' với '+o.name+' ('+brName(brOf(o))+')',id);toast('Đã nối hai tên');back()}catch(er){toast('Chưa lưu được: '+wErr(er))}}}
