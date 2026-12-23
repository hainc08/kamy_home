/* ================= TEM QR CÂY VẢI: IN TEM, QUÉT KHI BÁN, KIỂM KÊ (CR-043) ================= */
/* Mã QR chỉ chứa KV:<mã số cây>. Không ghi giá. Tồn kỳ trước không chia cây nên không có tem. */
const lbCode=id=>'KV:'+id,lbId=s=>String(s||'').trim().replace(/^kv\s*[:;]\s*/i,'');
const LBMAX=30,LBQ={};
function lbImg(id){if(LBQ[id])return LBQ[id];const M=qrMake(lbCode(id));if(!M)return '';const n=M.length+4,k=6,c=document.createElement('canvas');c.width=c.height=n*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n*k,n*k);g.fillStyle='#000';
 M.forEach((r,y)=>r.forEach((b,x)=>{if(b)g.fillRect((x+2)*k,(y+2)*k,k,k)}));return LBQ[id]=c.toDataURL('image/png')}
const lbOne=(id,r)=>{const f=F[r.fab]||{},u=un(f);return `<div class="lb"><img src="${lbImg(id)}" alt=""><div><b class="lbc">${esc(f.code||'?')}</b>${f.name?`<div>${esc(f.name)}</div>`:''}<div class="lbm">${esc(r.color||'')}</div><div><b>${qf(r.left)} ${esc(u)}</b> · cây ${esc(r.n||'?')}</div>${r.lot?`<div>Lô ${esc(r.lot)}</div>`:''}</div></div>`};
const lbHTML=(ids,sz)=>`<div class="thx th${sz}">${ids.filter(id=>RL[id]).map(id=>lbOne(id,RL[id])).join('')}</div>`;
const lbHas=ids=>(ids||[]).filter(id=>RL[id]&&!RL[id].bulk&&RL[id].left>EPS);
/* cây do một phiếu nhập, khách trả tạo ra */
const lbOf=mid=>Object.keys(RL).filter(k=>RL[k].src===mid);
/* chọn cây rồi in; mở chồng lên khung đang xem như In nhiệt */
function lbOpen(ids,ten){ids=lbHas(ids);if(!ids.length)return toast('Không có cây vải nào còn hàng để in tem');
 const on=new Set(ids.length<=LBMAX?ids:[]),o=$('#ov2'),s=$('#sh2');let sz=thSize(),dang=false;ids.sort((a,b)=>String(RL[a].color||'').localeCompare(String(RL[b].color||''),'vi')||(RL[a].at-RL[b].at)||(RL[a].n||0)-(RL[b].n||0));
 const pick=()=>ids.filter(id=>on.has(id)&&RL[id]);
 const draw=()=>{const y=s.querySelector('.lbl')?.scrollTop||0,P=pick();s.innerHTML=`<h2 style="font-size:20px">In tem QR ${esc(ten||'')}</h2><p class="hint">Mỗi cây một tem, dán lên cây. Lúc bán và kiểm kê thì quét tem thay cho tích tay. Tem không ghi giá.</p>
 <div class="row"><div class="seg">${['80','58'].map(k=>`<button type="button" data-ts="${k}" class="${k===sz?'on':''}">K${k}</button>`).join('')}</div><button class="btn g s" data-la>${P.length===ids.length?'Bỏ chọn hết':'Chọn hết '+ids.length+' cây'}</button></div>
 <div class="lbl">${ids.filter(id=>RL[id]).map(id=>{const r=RL[id];return `<label class="fsck"><input type="checkbox" data-li="${esc(id)}"${on.has(id)?' checked':''}> ${esc((F[r.fab]?.code||'')+' '+(r.color||''))} · ${esc(rollLab(r))} · <b>${qf(r.left)} ${un(F[r.fab])}</b></label>`}).join('')}</div>
 ${P.length?`<div class="th-v">${lbHTML(P.slice(0,1),sz)}</div>`:''}
 <div class="row" style="margin-top:12px"><button class="btn" data-tp${P.length?'':' disabled'}>🖨 In ${P.length} tem</button><button class="btn g" data-tf="png"${P.length?'':' disabled'}>Lưu ảnh</button><button class="btn g" data-tf="pdf"${P.length?'':' disabled'}>Lưu PDF</button><button class="btn g" data-n>Đóng</button></div>
 <p class="hint">Trong hộp in: lề <b>Không</b>, tỉ lệ <b>100%</b>. In thành dải, cắt theo đường kẻ.</p>`;s.querySelector('.lbl').scrollTop=y};
 const dong=()=>{if(dang)return;thOff();o.classList.remove('on');o.onclick=null;s.onclick=s.onchange=null};
 draw();o.classList.add('on');o.onclick=e=>{if(e.target===o)dong()};
 s.onchange=e=>{const k=e.target.dataset.li;if(!k)return;e.target.checked?on.add(k):on.delete(k);draw()};
 s.onclick=async e=>{const b=e.target.closest('button');if(!b||dang)return;const D=b.dataset;if('n' in D)return dong();
  if(D.ts){sz=D.ts;LSS('innhiet',sz);return draw()}if('la' in D){if(pick().length===ids.length)on.clear();else ids.forEach(x=>on.add(x));return draw()}
  const P=pick();if('tp' in D){const h=lbHTML(P,sz);await Promise.all(P.map(id=>{const i=new Image();i.src=lbImg(id);return i.decode?.().catch(()=>{})}));return thPrint(h,sz)}
  if(D.tf){if(!DL)return toast('Máy này chưa cho lưu file.',4500);if(P.length>LBMAX)return toast('Lưu ảnh, PDF tối đa '+LBMAX+' tem mỗi lần. Bỏ bớt cây hoặc bấm In.',5000);const f='tem-cay-'+slug(ten||'vai')+'-k'+sz+'.'+D.tf;busy(b,true);dang=true;
   try{const r=await DL.save({filename:f,data:await thFile(D.tf,lbHTML(P,sz),sz)});if(r?.status==='saved')toast('Đã lưu '+f)}
   catch(er){toast(er?.code==='declined'?'Đã hủy lưu file':'Chưa tạo được file: '+(er?.message||'lỗi tải thư viện, kiểm tra mạng'),5000)}finally{dang=false;busy(b,false)}}}}

/* ---------- quét: máy ảnh của máy, máy quét cầm tay (gõ như bàn phím) hoặc gõ mã ---------- */
const scBox=()=>`<div class="scv" data-scv><video playsinline muted hidden></video><button class="btn g" data-scc>📷 Mở máy ảnh</button></div><input class="in" data-sci autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Máy quét cầm tay: bấm vào đây rồi quét"><div class="note" data-scm role="status" hidden></div>`;
/* bộ đọc QR: có sẵn trong trình duyệt, không có thì tải jsQR */
async function scReader(){try{if('BarcodeDetector' in window&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code')){const d=new BarcodeDetector({formats:['qr_code']});return async v=>(await d.detect(v))[0]?.rawValue}}catch{}
 if(!window.jsQR)await loadJs('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js');const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 return async v=>{const k=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*k;c.height=v.videoHeight*k;g.drawImage(v,0,0,c.width,c.height);const i=g.getImageData(0,0,c.width,c.height);return window.jsQR(i.data,i.width,i.height)?.data}}
/* on(mã) → {ok, t}: câu báo. Trả về hàm tắt máy ảnh */
function scRun(host,on){let st=null,off=false,last='',lt=0;const q=k=>host.querySelector('['+k+']'),vid=host.querySelector('video');
 const got=t=>{const id=lbId(t);if(!id)return;const r=on(id),m=q('data-scm');if(!r||!m)return;m.hidden=false;m.className='note'+(r.ok?' ok':' scx');m.textContent=(r.ok?'✓ ':'✕ ')+r.t;try{navigator.vibrate?.(r.ok?60:[80,60,80])}catch{}};
 const stop=()=>{off=true;st?.getTracks().forEach(t=>t.stop());st=null};
 const cam=async b=>{busy(b,true);try{if(!navigator.mediaDevices?.getUserMedia)throw Error('trình duyệt này không mở được máy ảnh');st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});const read=await scReader();
   if(off||!vid.isConnected)return stop();vid.srcObject=st;vid.hidden=false;b.hidden=true;await vid.play();
   while(!off&&vid.isConnected){let t='';try{if(vid.readyState>1)t=await read(vid)}catch{}/* tem còn trong khung hình thì không tính lần nữa */if(t){if(t!==last||Date.now()-lt>2500)got(t);last=t;lt=Date.now()}await new Promise(r=>setTimeout(r,150))}stop()}
  catch(e){st?.getTracks().forEach(t=>t.stop());st=null;const m=q('data-scm');if(m){m.hidden=false;m.className='note scx';m.textContent='Chưa mở được máy ảnh: '+(e?.name==='NotAllowedError'?'chưa cho phép dùng máy ảnh, bật lại trong cài đặt trình duyệt':e?.name==='NotFoundError'?'máy này không có máy ảnh':e?.message||'lỗi tải bộ đọc, kiểm tra mạng')+'. Vẫn dùng được máy quét cầm tay.'}busy(b,false)}};
 q('data-scc').onclick=e=>{e.stopPropagation();cam(e.currentTarget)};
 q('data-sci').onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();e.stopPropagation();const v=e.target.value;e.target.value='';got(v)};
 q('data-sci').oninput=e=>e.stopPropagation();return stop}
/* vì sao cây này không dùng được ở nơi đang xem; rỗng = được */
function scBad(id){const r=RAW.RL[id];if(!r)return 'Không có cây này trong dữ liệu. Tem của phiếu đã hủy hoặc của shop khác.';const t=fabName(r.fab)+(r.color?' '+r.color:'')+' '+rollLab(r);
 if((r.br||'')!==BR)return t+' đang ở '+brName(r.br||'')+', không ở '+brName(BR)+'.';if(!(RL[id]?.left>EPS))return t+': sổ ghi đã hết.';return ''}

/* ---------- quét ở Bán vải: mỗi lần quét thêm nguyên cây ---------- */
function scSale(id){const bad=scBad(id);if(bad)return{t:bad};const r=RL[id],f=F[r.fab],c=r.color||'';if(!f||f.off)return{t:(f?.code||'Mã này')+' đã dừng kinh doanh, không bán được.'};
 if(SL.some(l=>l.fab===r.fab&&(l.mode==='roll'?l.sel.includes(id):l.roll===id)))return{t:f.code+' '+c+' '+rollLab(r)+' đã có trong phiếu.'};
 let l=SL.find(x=>x.fab===r.fab&&(x.color||'')===c&&x.mode==='roll');
 if(!l){const same=SL.find(x=>x.fab===r.fab&&x.pman&&x.price);l={...newSL(r.fab),color:c,mode:'roll',sel:[],...(same?{price:same.price,pman:true}:{})};const i=SL.findIndex(x=>!x.fab);if(i>=0)SL[i]=l;else SL.push(l)}
 l.sel=[...l.sel,id];renderBan();const n=SL.reduce((a,x)=>a+(x.fab&&x.mode==='roll'?x.sel.length:0),0);
 return{ok:1,t:f.code+' '+c+' '+rollLab(r)+', '+qf(r.left)+' '+un(f)+'. Phiếu có '+n+' cây.'}}
function scOpen(){const o=$('#ov2'),s=$('#sh2');s.innerHTML=`<h2 style="font-size:20px">Quét tem cây vải</h2><p class="hint">Mỗi lần quét thêm nguyên một cây vào phiếu. Bán lẻ thì quét xong đổi dòng đó sang <b>Cắt lẻ</b>.</p>${scBox()}<div class="row" style="margin-top:12px"><button class="btn" data-n>Xong</button></div>`;
 o.classList.add('on');const stop=scRun(s,scSale),dong=()=>{stop();o.classList.remove('on');o.onclick=null;s.onclick=null;s.innerHTML=''};
 o.onclick=e=>{if(e.target===o)dong()};s.onclick=e=>{if(e.target.closest('[data-n]'))dong()};if(matchMedia('(pointer:fine)').matches)s.querySelector('[data-sci]').focus()}
$('#bscan').onclick=()=>scOpen();

/* ---------- kiểm kê bằng tem: chỉ đánh dấu cây đã thấy, không tự đổi tồn ---------- */
const kqKey=()=>'kv_kktem_'+(me||'')+'_'+BR;
const kqGet=()=>{try{const o=JSON.parse(localStorage.getItem(kqKey())||'null');if(o&&o.seen)return o}catch{}return{at:Date.now(),seen:{},all:false}};
const kqPut=o=>{try{localStorage.setItem(kqKey(),JSON.stringify(o))}catch{}};
/* miss: cây sổ còn mà chưa quét; odd: quét thấy mà sổ ghi hết hoặc ở nơi khác */
function kqSum(o){const L=Object.entries(RL).filter(([,r])=>!r.bulk&&r.left>EPS&&F[r.fab]),fabs=new Set(Object.keys(o.seen).map(id=>RAW.RL[id]?.fab).filter(Boolean)),S=o.all?L:L.filter(([,r])=>fabs.has(r.fab));
 return{n:S.filter(([id])=>o.seen[id]).length,miss:S.filter(([id])=>!o.seen[id]),odd:Object.keys(o.seen).map(id=>[id,scBad(id)]).filter(x=>x[1])}}
function kqView(){if(!R('k_edit'))return toast('Bạn chưa được cấp quyền kiểm kê');const o=kqGet();let lim=100;
 sheet(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Kiểm kê bằng tem${BRS.length?' · '+esc(brName(BR)):''}</h2><button class="btn back s" data-x>Đóng</button></div>
 <p class="hint">Quét từng cây đang có trong kho. Máy chỉ ra cây nào sổ ghi còn mà chưa thấy. Tồn kho <b>chưa đổi gì</b> cho tới khi bạn bấm vào cây thiếu và lưu số mới. Đóng lại rồi mở ra vẫn kiểm tiếp được trên máy này.</p>
 <div data-kqh>${scBox()}</div><div data-kql></div>`);
 const sh=$('#sh'),box=sh.querySelector('[data-kql]');
 const draw=()=>{const k=kqSum(o),G={};k.miss.sort((a,b)=>String(F[a[1].fab].code).localeCompare(String(F[b[1].fab].code),'vi',{numeric:true})||String(a[1].color||'').localeCompare(String(b[1].color||''),'vi')||(a[1].n||0)-(b[1].n||0));
  box.innerHTML=`<div class="kp"><div><b data-kqn>${k.n}</b><span>cây đã thấy</span></div><div class="${k.miss.length?'bad':''}"><b data-kqt>${k.miss.length}</b><span>cây chưa thấy</span></div>${k.odd.length?`<div class="bad"><b>${k.odd.length}</b><span>cây thấy mà sổ không có ở đây</span></div>`:''}</div>
  <div class="seg"><button data-kqa="" class="${o.all?'':'on'}">Các mã đã quét</button><button data-kqa="1" class="${o.all?'on':''}">Cả kho</button></div>
  ${k.odd.map(([id,t])=>`<div class="note scx">${esc(t)} <button class="btn g s" data-kqb="${esc(id)}">Bỏ</button></div>`).join('')}
  ${k.miss.slice(0,lim).map(([id,r])=>`<div class="pr" data-kqr="${esc(id)}"><div><div class="nm">${esc(F[r.fab].code)} ${esc(r.color||'')}</div><div class="sb">${esc(rollLab(r))}${fabLoc(F[r.fab])?' · 📍 '+esc(fabLoc(F[r.fab])):''}</div></div><div class="bl">${qf(r.left)} ${un(F[r.fab])}<small>chưa thấy</small></div></div>`).join('')}
  ${k.miss.length>lim?`<button class="btn g" data-kqm>Xem thêm ${Math.min(100,k.miss.length-lim)} cây (còn ${k.miss.length-lim})</button>`:''}
  ${!k.miss.length&&k.n?'<div class="note ok">Đủ cây, khớp sổ.</div>':''}${Object.keys(o.seen).length?`<div class="row" style="margin-top:14px"><button class="btn r s" data-kqz>Kiểm lại từ đầu</button><span class="hint">Bắt đầu ${when(o.at)}</span></div>`:''}`};
 draw();const stop=scRun(sh.querySelector('[data-kqh]'),id=>{const r=RAW.RL[id];if(!r)return{t:scBad(id)};const had=o.seen[id];o.seen[id]=Date.now();kqPut(o);draw();const bad=scBad(id);return bad?{t:bad}:{ok:1,t:fabName(r.fab)+' '+(r.color||'')+' '+rollLab(r)+(had?' đã quét rồi.':', sổ ghi '+qf(r.left)+' '+un(F[r.fab])+'.')}});
 sh.onclick=async e=>{const p=e.target.closest('[data-kqr]');if(p){stop();return rollAdj(p.dataset.kqr)}const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('x' in d){stop();return close()}if(d.kqa!=null){o.all=!!d.kqa;kqPut(o);return draw()}if('kqm' in d){lim+=100;return draw()}if(d.kqb){delete o.seen[d.kqb];kqPut(o);return draw()}
  if('kqz' in d&&await ask('Bỏ kết quả đã quét, kiểm lại từ đầu? Tồn kho không đổi.','Kiểm lại từ đầu',false)){for(const k of Object.keys(o.seen))delete o.seen[k];o.at=Date.now();kqPut(o);draw()}}}
$('#fkq').onclick=()=>kqView();
