/* ================= LỆNH GHIM: chip lệnh hay dùng dưới ô lệnh AI (Kho, Nhập, Bán); lưu trên máy này ================= */
const PIN0={k:['vải nào sắp hết hàng?','còn bao nhiêu mét mã ','bán cho '],n:['nhập từ ','khách trả lại '],b:['bán cho ','bán lẻ ','khách trả lại ']};
const pinGet=k=>{try{const v=JSON.parse(LSG('pin_'+k)||'null');return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()):PIN0[k].slice()}catch{return PIN0[k].slice()}};
const pinSet=(k,a)=>LSS('pin_'+k,JSON.stringify(a.slice(0,12)));
const PINE={};
function pinDraw(k){const w=$('#pin-'+k);if(!w)return;w.hidden=myRole==='viewer';const L=pinGet(k),ed=PINE[k];
 w.innerHTML=`<span class="pinl">📌</span>${L.map((t,i)=>`<button class="chip pinc${ed?' ed':''}" data-pi="${i}" title="${esc(t)}">${esc(t.trim().length>28?t.trim().slice(0,27)+'…':t.trim())}${ed?' <b aria-label="Bỏ ghim">✕</b>':''}</button>`).join('')}${ed?'<button class="chip pinx" data-pdone>Xong</button>':`<button class="chip pinx" data-padd>＋ Ghim lệnh</button>${L.length?'<button class="chip pinx" data-ped aria-label="Bỏ bớt lệnh ghim">✎</button>':''}`}`}
function pinWire(k,ta){const b=ta.closest('.bar.cmd');if(!b||$('#pin-'+k))return;const w=document.createElement('div');w.className='pinr';w.id='pin-'+k;b.after(w);pinDraw(k);
 w.onclick=e=>{const bt=e.target.closest('button');if(!bt)return;const d=bt.dataset,L=pinGet(k);
  if('ped' in d){PINE[k]=1;return pinDraw(k)}if('pdone' in d){PINE[k]=0;return pinDraw(k)}
  if('padd' in d){const t=ta.value.replace(/\s+$/,'');if(!t.trim()){toast('Gõ lệnh vào ô trước, rồi bấm Ghim lệnh');return ta.focus()}const v=t.trim()+(/[?.!]$/.test(t.trim())?'':' ');if(L.some(x=>x.trim()===v.trim()))return toast('Lệnh này đã được ghim');if(L.length>=12)return toast('Đã ghim đủ 12 lệnh, bấm ✎ bỏ bớt trước');pinSet(k,[...L,v]);toast('Đã ghim: '+v.trim());return pinDraw(k)}
  if(d.pi!=null){const i=+d.pi;if(PINE[k]){L.splice(i,1);pinSet(k,L);return pinDraw(k)}const t=L[i]||'';ta.value=t;fit(ta);ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus();try{ta.setSelectionRange(t.length,t.length)}catch{}}}}
[['k','#kq'],['n','#nq'],['b','#bq']].forEach(([k,s])=>{const ta=$(s);if(ta)pinWire(k,ta)});
/* Tạo khách, NCC ngay tại chỗ: AI gặp tên chưa có → nút tạo luôn, điền sẵn tên, tạo xong chọn vào phiếu */
document.addEventListener('click',e=>{const b=e.target.closest('[data-mkp]');if(!b)return;e.preventDefault();const kind=b.dataset.mkp,nm=b.dataset.mkn||'',t=b.dataset.mkt;
 const ex=findPartner(nm,kind);const pick=id=>{if(t==='b'){if(!dvCls())BP=id;renderBan()}else{NP=id;renderNhap()}[...(b.closest('.note')||b.parentNode||document).querySelectorAll('[data-mkn]')].filter(x=>x.dataset.mkn===nm).forEach(x=>x.replaceWith(Object.assign(document.createElement('b'),{textContent:'✓ đã chọn '+(PA[id]?.name||nm)})))};
 if(ex)return pick(ex);partnerForm(kind,null,pick);const n=$('#pf-n');if(n&&!n.value){n.value=nm;n.oninput()}});
['nsug','bsug'].forEach(id=>$('#'+id).onclick=e=>{const b=e.target.closest('[data-af]');if(!b)return;const fab=b.dataset.af;
 if(id==='nsug'){NB=NB.filter(x=>!blkEmpty(x));if(!NB.some(x=>x.fab===fab))NB.push(newNB(fab));renderNhap();$(`#nblocks [data-b="${NB.findIndex(x=>x.fab===fab)}"] [data-fc]`)?.focus()}
 else{if(SL.length===1&&!SL[0].fab)SL=[];const l=newSL(fab);l.color=b.dataset.ac;SL.push(l);renderBan();$(`#blines [data-i="${SL.length-1}"] input[data-k=qty]`)?.focus()}
 toast('Đã thêm '+F[fab].code+(b.dataset.ac?' '+b.dataset.ac:''))});
let vt=null;
/* ô tìm ở Kho: lọc, hỏi AI, hoặc chuyển lệnh sang Nhập/Bán */
/* ret khách trả, ncc trả cho nhà cung cấp, in nhập, out bán. "Trà" là tên người, "bạn" không phải "bán", trả tiền, trả nợ không phải trả vải */
function verbOf(t){const n=norm(String(t||'').normalize('NFC').replace(/(^|\s)(trà|bạn)(?=\s|$)/gi,'$1_'));if(/^ban\b/.test(n))return 'out';
 const m=/^nhap\b/.test(n)?n.split(/\d/)[0]:n;
 if(/\btra (lai|hang)\b(?! (tien|no)\b)|\bkhach\b[^\d]*\btra\b(?! (lai )?(tien|no)\b)(?! *\d+ ?(k|tr|trieu|nghin)\b)/.test(m))return /^xuat\b/.test(n)||/\bncc\b|\bnha cung cap\b/.test(n)&&!/^khach\b/.test(n)?'ncc':'ret';
 if(/^(nhap|nhan hang)\b/.test(n))return 'in';if(/^(ban|xuat|lay|cat)\b|\bban cho\b|\bxuat cho\b/.test(n))return 'out';return ''}
/* Ô lệnh màn Nhập: câu nào thật sự là bán (CR-039).
   Mở đầu "bán, xuất, cắt" có dấu là bán; không dấu thì trừ khi là tên NCC đã có (Ban Mai, cat tuong). "… bán cho", "lấy cho" ở giữa câu chỉ tính khi sau đó là khách đã có, để không nhầm "để bán cho khách", "bán cho mình" */
function banONhap(t){const s=String(t||'').normalize('NFC').toLowerCase().trim(),n=norm(s).replace(/[^\p{L}\d]+/gu,' ').trim();if(!n||/^nhap\b/.test(n)||isXp(t)||['ret','ncc'].includes(verbOf(t)))return false;
 if(/^(bán|xuất|cắt)(?![\p{L}\d])/u.test(s))return !/^xuat (xu|tu|xuong)\b/.test(n);
 if(/^(ban|xuat|cat)(?![\p{L}\d])/u.test(s)&&!/^xuat (xu|tu|xuong)\b/.test(n)){const w=n.split(' '),w2=w.slice(0,2).join(' ');
  if(!Object.values(PA).some(p=>{if(p.kind!=='supplier')return false;const x=norm(p.name);return (' '+x+' ').includes(' '+w2+' ')||x===w[0]}))return true}
 const m=s.match(/^(.*?)(?:^|\s)(?:bán|ban|xuất|xuat|lấy|lay)(?:\s+(?:vải|vai|hàng|hang))?\s+cho\s+(.+)$/);if(!m||/(^|\s)(gia|de)$/.test(norm(m[1])))return false;
 const w=[];for(const x of m[2].split(/[\s,;:]+/)){if(/\d/.test(x)||fabByCode(x))break;w.push(x)}
 const ten=w.join(' ');if(isLe(ten)||ten==='lẻ')return !/\d/.test(m[1]);const kh=w.filter(x=>!isStop(x,true)).join(' ');return !!kh&&!!findPartner(kh,'customer')}
/* chuyển lệnh bán và ảnh, file từ ô Kho (k), Nhập (n) sang màn Bán rồi điền; phần đang nhập dở không đụng tới (CR-039) */
async function sangBan(k){const ta=$('#'+k+'q'),t=ta.value.trim(),bao=h=>{const b=$('#'+k+'msg');b.hidden=false;b.className='note';b.innerHTML=h};
 if(!R('b_out'))return bao('Bạn chưa được cấp quyền bán vải.');
 if(editHere('out'))return bao('Màn Bán vải đang sửa phiếu <b>'+esc(EDITNO)+'</b>. Lưu xong hoặc bấm Làm lại ở đó rồi gõ lại lệnh này.');
 if((AT.b.length||$('#bq').value.trim())&&!await ask('Ô lệnh ở màn Bán vải còn '+(AT.b.length?AT.b.length+' ảnh, file':'câu lệnh')+' chưa điền. Bỏ phần đó để làm lệnh này?','Bỏ, làm lệnh này'))return;
 if(!await dvFree())return;
 if(isTr()||BHOLD){if(SL.some(l=>l.fab)&&!await ask('Màn Bán vải đang có phiếu <b>'+(BHOLD?'lấy hàng khách giữ':'chuyển hàng')+'</b> làm dở. Bỏ phần đó để lập phiếu bán?','Bỏ, lập phiếu bán'))return;
  SL=[newSL()];BP='';BLE=false;BHOLD='';BCH=BDATE='';BX=newBX();TRX=newTRX()}
 AT.b=k==='n'?NAT:AT[k];atDraw('b');if(k==='n'){NAT=[];natDraw();$('#nsug').innerHTML=''}else{AT[k]=[];atDraw(k);KCODES=null}
 ta.value='';fit(ta);$('#'+k+'msg').hidden=true;if(k==='k')renderKho();
 show('ban');const q=$('#bq');q.value=t;fit(q);return runCmd('out')}
function kMsg(h,ok){const b=$('#kmsg');b.hidden=!h;b.className='note'+(ok?' ok':'');b.innerHTML=h}
async function khoGo(){const ta=$('#kq'),t=ta.value.trim(),A=AT.k;if(!t&&!A.length)return;const v=t?verbOf(t):null;if(v==='out')return sangBan('k');if(v)return sangNhap(v,'k');
 const n=norm(t),hits=$('#klist [data-fab]')?KHIT:0,question=/\?|bao nhieu|\bnao\b|con khong|het chua|sap het|con lai|tong|\bmay\b|nhieu nhat|it nhat/.test(n);
 if(!A.length&&hits&&!question&&n.split(/\s+/).length<=3)return kMsg(`Đang lọc theo "<b>${esc(t)}</b>": ${hits} mẫu khớp. Muốn hỏi AI thì gõ thành câu hỏi, ví dụ: "${esc(t)} còn bao nhiêu mét?"`,true);
 if(!sample)return kMsg(hits?'':'Không có mẫu nào khớp. Máy này chưa dùng được AI để hỏi câu tự do.');
 const go=ta.closest('.bar').querySelector('.go');go.disabled=true;kMsg(A.length?'AI đang đọc '+A.length+' ảnh, file và xem kho…':'AI đang xem kho…');const {imgs,txt}=atSplit(A);
 const inv=Object.entries(F).filter(([,f])=>!f.off).map(([id,f])=>{const s=stockOf(id);return{code:f.code,name:f.name||'',comp:f.comp||'',width:f.width||'',unit:un(f),price:f.price||0,...(+f.priceSi>0?{wholesalePrice:+f.priceSi}:{}),...(R('k_cost')?{cost:f.cost||0}:{}),warnAt:+f.min||0,colors:Object.fromEntries(Object.entries(s.by).map(([c,x])=>[c,{rolls:x.n,left:r2(x.q)}]))}});
 const kp=`Bạn là trợ lý kho của một cửa hàng bán vải. Tồn kho hiện tại (rolls = số cây còn, left = tổng mét/kg còn, warnAt = mức báo sắp hết, 0 là không đặt): ${JSON.stringify(inv)}
Người dùng hỏi hoặc tìm: "${t||'(không gõ, chỉ gửi ảnh, file)'}"
${A.length?`Người dùng gửi kèm ${imgs.length} ảnh${txt?' và file':''} (ảnh tem cây vải, mẫu vải, đơn hàng của khách, bảng kê...). Đọc mã, tên, màu, số mét trong đó rồi đối chiếu với tồn kho: còn hay hết, đủ hay thiếu bao nhiêu, mã nào gần giống nhất. Nếu là đơn khách đặt, nói rõ từng dòng đủ hay thiếu hàng.${txt?'\n'+txt:''}\n`:''}Trả về JSON {"answer": câu trả lời ngắn gọn bằng tiếng Việt, dùng đúng số liệu ở trên, không bịa, "codes": [các mã vải liên quan để lọc danh sách, [] nếu không có]}.`;
 try{const r=await aiJSON(kp,imgs.length?{modelTier:'default',images:imgs.map(a=>a.blob)}:{modelTier:'quick'},()=>kMsg('AI chưa phản hồi, đang thử lại…'));khoAns(r);AT.k=[];atDraw('k')}catch(e){go.disabled=false;kMsg(aiErr(e,'trả lời')+fbLink());FBC={kind:'k',prompt:kp,cmd:t||'(không gõ, chỉ gửi ảnh, file)',imgs:imgs.length,files:A.length-imgs.length};if(aiBusy(e))aiFallback()}}
function khoAns(r){const ta=$('#kq'),go=ta.closest('.bar').querySelector('.go');
  go.disabled=false;const codes=(r?.codes||[]).map(c=>norm(c)).filter(c=>Object.values(F).some(f=>norm(f.code)===c));
  KCODES=codes.length?new Set(codes):null;
  const box=$('#kmsg');box.hidden=false;box.className='note ok';box.textContent=String(r?.answer||'AI chưa trả lời được.');
  if(KCODES){const b=document.createElement('button');b.className='btn g s';b.style.marginTop='8px';b.textContent='Bỏ lọc, xem tất cả';b.onclick=()=>{KCODES=null;ta.value='';fit(ta);kMsg('');renderKho()};box.append(document.createElement('br'),b)}
  renderKho()}

/* ===== Nhờ AI khác khi AI của app bận ===== */
let FBC=null;
const AIFB_APPS=[['ChatGPT','https://chatgpt.com/?q='],['Gemini','https://gemini.google.com/app'],['Copilot','https://copilot.microsoft.com/?q='],['Perplexity','https://www.perplexity.ai/search?q='],['Grok','https://grok.com/?q='],['DeepSeek','https://chat.deepseek.com/']];
const AIFB_EXT='\n\nYÊU CẦU TRẢ LỜI: chỉ trả lời đúng MỘT khối ```json ... ``` chứa JSON theo đúng mẫu ở trên, không giải thích gì thêm.';
function aiBusy(e){const c=e?.code;return c==='rate_limited'||c==='upstream_error'||/limit|quota|overload|busy|unavailable|capacity|exhaust|429|503|529/i.test(String(e?.message||''))}
function fbLink(){return ' <a href="#" class="fbopen" style="font-weight:700">Nhờ AI khác (ChatGPT, Gemini…)</a>'}
document.addEventListener('click',e=>{const a=e.target.closest('.fbopen');if(a){e.preventDefault();aiFallback()}});
function fbFull(){return FBC.prompt+AIFB_EXT}
function fbParse(t){t=String(t||'').trim();if(!t)return null;const m=t.match(/```(?:json)?\s*([\s\S]*?)```/i);if(m)t=m[1];const a=t.indexOf('{'),z=t.lastIndexOf('}');if(a<0||z<a)return null;t=t.slice(a,z+1);
 const tries=[t,t.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/,\s*([}\]])/g,'$1')];for(const x of tries){try{const r=JSON.parse(x);if(r&&typeof r==='object')return r}catch{}}return null}
function fbKindOf(r){return Array.isArray(r?.fabrics)?'in':Array.isArray(r?.lines)?(FBC?.kind==='in'?'in':'out'):r&&'answer' in r?(FBC?.kind==='h'||FBC?.kind==='m'?FBC.kind:'k'):null}
function fbPrev(r,k){if(k==='k'||k==='h'||k==='m')return esc(String(r.answer||''));
 if(k==='in'&&r.fabrics){const n=r.fabrics.reduce((a,f)=>a+(f.colors||[]).reduce((b,c)=>b+((c.rolls||[]).length),0),0);return `${r.fabrics.length} mẫu vải, ${n} cây${r.partner?', '+esc(r.partner):''}: `+r.fabrics.map(f=>esc(f.code||f.name||'?')).join(', ')}
 return `${r.lines.length} dòng${r.partner?', khách '+esc(r.partner):''}: `+r.lines.map(l=>esc([l.code,l.color,l.qty??(l.rolls?l.rolls+' cây':''),...(l.lens||[])].filter(x=>x!=null&&x!=='').join(' '))).join('; ')}
function fbApply(r,k){if(k==='m'){const m=[...CH].reverse().find(x=>x.r==='assistant');const v={t:String(r.answer||''),err:'',see:Array.isArray(r.see)?r.see.map(String).slice(0,3):[],links:[],tours:r.tour&&tourOf(String(r.tour))?[String(r.tour)]:[]};if(m)Object.assign(m,v);else CH.push({r:'assistant',at:Date.now(),...v});chSave();if($('#mchat'))chatRender();else openMusic('chat');return true}
 if(k==='h'){const m=[...HCH].reverse().find(x=>x.r==='a');if(m){m.t=String(r.answer||'');m.err='';m.see=Array.isArray(r.see)?r.see.map(String).slice(0,3):[];m.tour=r.tour&&tourOf(String(r.tour))?String(r.tour):''}else HCH.push({r:'a',t:String(r.answer||'')});if($('#hc-log'))hcDraw();else helpView();return true}
 if(k==='k'){if(!FBC||FBC.kind!=='k'){show('kho')}khoAns(r);return true}
 if(k==='in'&&r.fabrics){if(!(R('n_in')||R('n_ret')))return false;show('nhap');if(applyIn(r,'AI khác đã')){const ta=$('#nq');ta.value='';fit(ta);NAT=[];natDraw();$('#nsug').innerHTML=''}return true}
 const kind=k==='in'?'in':'out';if(kind==='out'?!R('b_out'):!(R('n_in')||R('n_ret')))return false;show(kind==='out'?'ban':'nhap');
 if(applyCmd(kind,r)){const ta=$('#'+(kind==='in'?'n':'b')+'q');ta.value='';fit(ta);$('#'+(kind==='in'?'n':'b')+'sug').innerHTML=''}return true}
function fbClose(){$('#ov3').classList.remove('on');$('#sh3').innerHTML=''}
function aiFallback(){if(!FBC)return toast('Gõ lệnh trước rồi mới nhờ AI khác được');const C=FBC,sh=$('#sh3');
 const what=C.kind==='h'||C.kind==='m'?'trò chuyện':C.kind==='k'?'hỏi kho':C.kind==='out'?'phiếu bán':'phiếu nhập';
 sh.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">⚠ AI của app đang bận</h2><button class="btn back s" data-x>Đóng</button></div>
 <p class="muted" style="margin:4px 0 0">Nhờ một AI khác đọc lệnh ${what} này, rồi dán kết quả lại đây. App chỉ điền sẵn, bạn vẫn kiểm tra và bấm lưu như thường.</p>
 <div class="fbstep">1. Lệnh của bạn</div><textarea class="fbta" id="fbcmd" rows="2">${esc(C.cmd||'')}</textarea>
 ${C.imgs||C.files?`<p class="note" style="margin:6px 0 0">Lệnh có ${C.imgs?C.imgs+' ảnh':''}${C.imgs&&C.files?' và ':''}${C.files?C.files+' file (chữ trong file đã chép kèm)':''}. ${C.imgs?'Nhớ gắn lại ảnh đó vào AI kia.':''}</p>`:''}
 <div class="fbstep">2. Chép lệnh rồi mở một AI, dán vào ô chat</div>
 <button class="btn s" data-cp style="width:100%">📋 Chép lệnh đầy đủ</button>
 <div class="fbapps">${AIFB_APPS.map(([n,u],i)=>`<a href="${u}" target="_blank" rel="noopener" data-app="${i}">${n}</a>`).join('')}</div>
 <div class="fbstep">3. Chép câu trả lời của AI kia, dán vào đây</div>
 <textarea class="fbta" id="fbres" placeholder="Dán nguyên câu trả lời (có khối json) vào đây"></textarea>
 <div style="display:flex;gap:8px;margin-top:8px"><button class="btn g s" data-paste>Dán từ bộ nhớ</button><button class="btn s" data-pv style="flex:1">Xem trước</button></div>
 <div id="fbpv"></div>`;
 $('#ov3').classList.add('on');sh.scrollTop=0;
 const sync=()=>{const c=$('#fbcmd').value.trim();if(c&&c!==C.cmd){C.prompt=C.prompt.replace(C.cmd?C.cmd:'(không có, chỉ đọc file)',c);C.cmd=c}};
 const copy=async()=>{sync();const t=fbFull();try{await navigator.clipboard.writeText(t);return true}catch{const x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();let ok=false;try{ok=document.execCommand('copy')}catch{}x.remove();return ok}};
 sh.onclick=async e=>{const b=e.target.closest('button,a');if(!b)return;
  if('x' in b.dataset)return fbClose();
  if('cp' in b.dataset){toast(await copy()?'Đã chép lệnh. Mở một AI bên dưới rồi dán vào ô chat.':'Không chép được, hãy thử lại.');return}
  if('app' in b.dataset){const [n,u]=AIFB_APPS[+b.dataset.app];const ok=await copy();const t=fbFull();if(u.endsWith('q=')&&t.length<6000)b.href=u+encodeURIComponent(t);else b.href=u;toast(ok?`Đã chép lệnh, dán vào ${n} nếu ô chat còn trống.`:`Mở ${n}`);return}
  if('paste' in b.dataset){try{$('#fbres').value=await navigator.clipboard.readText();b.nextElementSibling.click()}catch{toast('Không đọc được bộ nhớ, hãy nhấn giữ vào ô rồi chọn Dán.')}return}
  if('pv' in b.dataset){const r=fbParse($('#fbres').value),k=r&&fbKindOf(r),pv=$('#fbpv');
   if(!k){pv.innerHTML='<p class="note" style="margin-top:8px;color:var(--bad,#c0392b)">Chưa thấy kết quả JSON hợp lệ. Hãy chép nguyên câu trả lời có khối <b>json</b>. Nếu AI kia trả lời bằng chữ, bảo nó: "chỉ trả lời một khối json".</p>';return}
   pv.innerHTML=`<div class="note ok" style="margin-top:8px"><b>AI khác đọc được:</b> ${fbPrev(r,k)}</div><button class="btn" data-go style="width:100%;margin-top:8px">${k==='k'||k==='h'||k==='m'?'Xem câu trả lời':'Làm theo, điền vào phiếu'}</button>`;pv._r=r;pv._k=k;return}
  if('go' in b.dataset){const pv=$('#fbpv');if(fbApply(pv._r,pv._k)){fbClose();toast(['k','h','m'].includes(pv._k)?'Đã hiện câu trả lời':'Đã điền, kiểm tra rồi bấm lưu')}else toast('Bạn chưa được cấp quyền làm phiếu này.')}}}
// Dán thẳng kết quả JSON vào ô lệnh
['#nq','#bq','#kq'].forEach(id=>{const ta=$(id);ta&&ta.addEventListener('paste',e=>{const t=e.clipboardData?.getData('text')||'';if(!/[{]/.test(t)||!/"(fabrics|lines|answer)"/.test(t))return;const r=fbParse(t),k=r&&fbKindOf(r);if(!k)return;e.preventDefault();
 FBC=FBC||{kind:id==='#bq'?'out':id==='#kq'?'k':'in',prompt:'',cmd:''};aiFallback();$('#fbres').value=t;$('#sh3 [data-pv]').click()})});

function micGo(btn,ta,kind){if(!dict)return;if(vt){dict.stop().catch(()=>{});return}
 vt={btn,ta,kind,base:ta.value?ta.value.trim()+' ':'',fin:''};btn.classList.add('rec');
 dict.start().catch(e=>{btn.classList.remove('rec');vt=null;if(e?.code==='not_granted'){toast('Bạn chưa cho phép dùng micro');$$('.bar.cmd .mic').forEach(m=>m.hidden=true)}})}
