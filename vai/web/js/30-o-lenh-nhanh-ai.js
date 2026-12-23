/* ================= Ô LỆNH NHANH + AI ================= */
let sample=null,dict=null;
/* mã trùng sẵn từ trước: ưu tiên mẫu đang kinh doanh (CR-017) */
const fabByCode=t=>{const n=codeKey(t);if(!n)return null;const L=Object.keys(F).filter(id=>codeKey(F[id].code)===n);return L.find(id=>!F[id].off)||L[0]||null};
const findFab=t=>{const c=fabByCode(t);if(c||!codeKey(t))return c;const L=Object.keys(F).filter(id=>F[id].name&&norm(F[id].name)===norm(t));return L.find(id=>!F[id].off)||(NMODE==='ret'&&L[0])||null};
function findColor(fab,t,list){const cs=list||[...new Set([...(F[fab]?.colors||[]),...colorsWithStock(fab)])],n=norm(t);if(!n)return null;
 return cs.find(c=>norm(c)===n)||(cs.filter(c=>norm(c).startsWith(n)||n.startsWith(norm(c))).length===1?cs.find(c=>norm(c).startsWith(n)||n.startsWith(norm(c))):null)}
function findPartner(name,kind){const n=norm(name).replace(/^(chi|anh|co|chu|em|ba|ong|xuong|cong ty|cty|shop|tiem)\s+/,'');if(!n)return null;const L=Object.entries(PA).filter(([,p])=>p.kind===kind);
 /* gõ có dấu mà tên đã lưu có dấu khác ("Hưng", "Hùng") thì là người khác; gõ không dấu thì khớp theo chữ, nhiều người cùng khớp thì không tự chọn */
 const low=s=>String(s||'').normalize('NFC').toLowerCase().trim().replace(/\s+/g,' '),bare=s=>low(s)===norm(low(s)),w=low(name).split(' '),nd=w.slice(w.length-n.split(/\s+/).length).join(' ');
 const same=L.find(([,p])=>nameKey(p.name)===nameKey(name));if(same)return same[0];const ok=p=>bare(nd)||bare(p.name)||low(p.name).includes(nd);
 const one=A=>{const T=bare(nd)?[]:A.filter(([,p])=>low(p.name).includes(nd));if(T.length)A=T;return A.length===1?A[0][0]:null},h=L.filter(([,p])=>ok(p)&&(norm(p.name)===norm(name)||norm(p.name)===n));if(h.length)return one(h);return one(L.filter(([,p])=>ok(p)&&norm(p.name).includes(n)))}
const STOP=/^(nhap|ban|xuat|cho|tu|cua|khach|hang|ncc|nha|cung|cap|tra|lai|voi|mua|lay|ve|kho|vai|giup|minh|toi|tao|phieu)$/;
/* gõ có dấu thì phải đúng dấu mới là chữ đệm: Trà, Hằng, Tú, Nhã là tên người (CR-038) */
const STOPD=new Set('nhập bán bạn xuất từ của cửa khách hàng nhà cấp trả lại với lấy về vải giúp mình tôi tạo phiếu'.split(' ')),isStop=(t,dau)=>{const w=t.normalize('NFC').toLowerCase();return w===norm(w)?STOP.test(w)&&!(w==='minh'&&(dau||t==='Minh')):STOPD.has(w)};
const numTok=t=>/\d/.test(t);
function localParse(text,kind){const segs=text.split(/\s*[;\n]\s*|,\s+(?=[^\d\s])/).map(x=>x.trim()).filter(Boolean);if(!segs.length)return null;let partner='';const lines=[];
 for(let si=0;si<segs.length;si++){const toks=segs[si].split(/\s+/);let idx=-1;for(let i=0;i<toks.length;i++)if(findFab(toks[i])){idx=i;break}
  if(idx<0)return null;
  if(idx>0){if(si>0)return null;const pre=toks.slice(0,idx).filter(t=>!isStop(t,norm(text)!==text.normalize('NFC').toLowerCase().trim()));if(pre.length)partner=pre.join(' ');if((kind==='out'||NMODE==='ret')&&pre.length===1){const i=toks.indexOf(pre[0]);if(/^lẻ$/i.test(partner.normalize('NFC'))||(i>0&&isLe(toks[i-1]+' '+toks[i])))partner='Khách lẻ'}}
  let rest=toks.slice(idx+1),price=0;const gi=rest.findIndex(t=>/^(gia|@)$/.test(norm(t)));if(gi>=0){price=mon(rest[gi+1]||'');rest.splice(gi,2)}
  const ci=rest.findIndex(numTok);const color=(ci<0?rest:rest.slice(0,ci)).join(' ');const nums=ci<0?'':rest.slice(ci).join(' ');
  const l={code:toks[idx],color,price};
  if(kind==='in'){/* "2 cây" là số đếm, không phải cây 2 m; "3 cây mỗi cây 50" là ba cây 50 (CR-038) */
   let cay=0;const s=nums.normalize('NFC').replace(/(\d+)\s*(?:cây|cay|cuộn|cuon)\s*(?:mỗi|moi|x|×|\*)\s*(?:cây|cay|cuộn|cuon)?\s*(\d+(?:[.,]\d+)?)/gi,'$1x$2').replace(/(^|\s)(\d+)\s*(?:cây|cay|cuộn|cuon)(?![\p{L}])/giu,(a,b,n)=>{cay+=+n;return ' '});
   l.lens=lens(s.replace(/m\b|kg\b|met\b|mét\b|cây|cay|cuộn|cuon/gi,' '));if(cay&&cay!==l.lens.length)l.thieu=cay;else if(!l.lens.length)return null}
  else{const m=nums.match(/(\d+(?:[.,]\d+)?)/);if(!m)return null;if(/cây|cay|cuộn|cuon|nguyên|nguyen/i.test(nums))l.rolls=Math.round(dec(m[1]));else l.qty=dec(m[1])}
  lines.push(l)}
 return{partner,lines}}
/* Gọi AI có dự phòng: lỗi tạm thời thì tự thử lại 1 lần (chuyển sang model nhanh nếu không có ảnh); AI bận thì báo và gợi ý gõ theo mẫu để máy tự hiểu. */
async function aiJSON(prompt,opt,onRetry){try{return await sample.json(prompt,opt)}catch(e){const c=e?.code;
 if(c==='upstream_error'||c==='invalid_json'){onRetry?.();await new Promise(r=>setTimeout(r,2500));return await sample.json(prompt,{...opt,...(!opt?.images&&c==='upstream_error'?{modelTier:opt?.modelTier==='quick'?'default':'quick'}:{}),cache:false})}throw e}}
const TIPL='Trong lúc chờ, gõ theo mẫu <b>K01 đen 50 48 52</b> (nhập) hoặc <b>K01 đen 12,5</b>, <b>K01 đen 2 cây</b> (bán) thì máy tự hiểu, không cần AI.';
function aiErr(e,what){const c=e?.code;return c==='rate_limited'?(e?.reason==='usage_limit'?'Tài khoản Claude đang dùng đã hết lượt AI tạm thời, sẽ dùng lại được sau ít giờ. ':'AI đang bận, bấm lại sau khoảng 1 phút. ')+TIPL
 :c==='not_granted'||c==='sampling_disabled'?'AI chưa được cho phép trên tài khoản này. '+TIPL:c==='session_expired'?'Phiên đăng nhập Claude đã hết, hãy đăng nhập lại.':c==='image_rejected'?'Ảnh không đọc được, chụp lại hoặc dùng ảnh khác.':c==='prompt_too_large'?'File quá dài, hãy gửi bớt trang.':c==='refused'?'AI từ chối đọc nội dung này, thử diễn đạt khác.':'AI chưa '+(what||'trả lời')+' được (đã tự thử lại). Bấm lại sau ít giây. '+TIPL}
async function aiParse(text,kind,A=[]){const ret=kind==='in'&&NMODE==='ret';const {imgs,txt}=atSplit(A);
 const cat=Object.entries(F).filter(([,f])=>!f.off).map(([id,f])=>({code:f.code,name:f.name||'',unit:un(f),colors:kind==='out'?colorsWithStock(id).filter(Boolean):(f.colors||[])}));
 const pk=kind==='out'||ret?'customer':'supplier';const pl=Object.values(PA).filter(p=>p.kind===pk).map(p=>p.name).slice(0,400);
 const prompt=`Bạn đọc lệnh gõ hoặc nói của nhân viên một cửa hàng bán vải (tiếng Việt, có thể không dấu, viết tắt) và chuyển thành JSON để điền phiếu ${kind==='out'?'BÁN vải cho khách':ret?'KHÁCH TRẢ LẠI vải':'NHẬP vải từ nhà cung cấp'}.
Danh mục mẫu vải (code là mã, colors là các màu ${kind==='out'?'đang còn hàng':'đã có'}): ${JSON.stringify(cat)}
Danh sách ${pk==='customer'?'khách hàng':'nhà cung cấp'}: ${JSON.stringify(pl)}
Trả về đúng JSON: {"partner": tên ${pk==='customer'?'khách':'nhà cung cấp'} trong lệnh (chép đúng tên trong danh sách nếu khớp, null nếu không nói), "lines":[{"code": mã vải đúng như danh mục (nếu người dùng gọi theo tên vải thì đổi sang mã), "color": màu (chép đúng tên màu trong danh mục nếu khớp, "" nếu không nói), ${kind==='out'?'"qty": số mét/kg cần cắt (null nếu bán nguyên cây), "rolls": số cây nguyên (null nếu cắt lẻ)':'"lens": mảng số mét/kg của từng cây (ví dụ "3 cây mỗi cây 50" là [50,50,50])'}, "price": đơn giá mỗi mét/kg bằng đồng (85k = 85000, null nếu không nói)}], "unknown": mảng các mã hoặc ý không hiểu}.
Không bịa mã không có trong danh mục: nếu không chắc, vẫn chép mã người dùng gõ vào code.
Lệnh có thể kèm ảnh hoặc file (đơn đặt hàng của khách, tin nhắn chụp màn hình, bảng kê, ảnh tem cây vải): đọc kỹ để lấy mã vải, màu, số mét hoặc số cây, giá, tên khách. Tiếng Trung thì dịch màu sang tiếng Việt.
Số ảnh gắn kèm: ${imgs.length}.
Lệnh: ${text||'(không gõ, chỉ đọc ảnh, file)'}${txt?'\n'+txt:''}`;
 try{return await aiJSON(prompt,imgs.length?{modelTier:'default',images:imgs.map(a=>a.blob)}:{modelTier:'quick'},()=>{const b=$('#'+(kind==='in'?'n':'b')+'msg');if(b)b.textContent='AI chưa phản hồi, đang thử lại…'})}catch(e){FBC={kind,prompt,cmd:text||'(không có, chỉ đọc file)',imgs:imgs.length,files:A.length-imgs.length};throw e}}
function pickRolls(fab,color,n){return rollsOf(fab,color).sort((a,b)=>((Math.abs(b.left-b.len)<EPS)-(Math.abs(a.left-a.len)<EPS))||b.left-a.left).slice(0,n)}
function applyCmd(kind,res){const msg=[],ret=kind==='in'&&NMODE==='ret';let added=0;
 const pk=kind==='out'||ret?'customer':'supplier';
 /* phiếu bán đang dở mà lệnh ghi khách khác: báo, để không ghi nhầm nợ (CR-039) */
 const cu=kind==='out'&&SL.some(l=>l.fab)?(BLE?'Khách lẻ':PA[BP]?.name||''):'';
 if(kind==='out'&&isLe(res.partner)){BP='';BLE=true}else if(res.partner){const pid=findPartner(res.partner,pk);if(pid){if(kind==='out'){BP=pid;BLE=false}else NP=pid}else msg.push(`Chưa có ${pk==='customer'?'khách':'nhà cung cấp'} "${esc(res.partner)}" trong danh sách. <button class="btn s mkp" data-mkp="${pk}" data-mkn="${esc(res.partner)}" data-mkt="${kind==='out'?'b':'n'}">＋ Tạo ${pk==='customer'?'khách':'NCC'} “${esc(res.partner)}”</button>`)}
 if(cu&&res.partner){const moi=BLE?'Khách lẻ':PA[BP]?.name||'';msg.push(...(moi!==cu?[`Phiếu đang bán dở đã đổi từ <b>${esc(cu)}</b> sang <b>${esc(moi)}</b>, kiểm tra lại các dòng vải có sẵn.`]:!isLe(res.partner)&&!findPartner(res.partner,pk)?[`Phiếu vẫn đang ghi cho <b>${esc(cu)}</b>. Chọn hoặc tạo khách khác thì cả phiếu đổi sang khách đó.`]:[]))}
 if(kind==='in'&&NL.length===1&&!NL[0].fab&&!NL[0].lens.trim())NL=[];if(kind==='out'&&SL.length===1&&!SL[0].fab)SL=[];
 for(const l of res.lines||[]){const fab=findFab(String(l.code||''));if(!fab){msg.push(`Không có mã vải <b>${esc(l.code)}</b>. Kiểm tra lại mã, hoặc tạo mẫu vải mới.`);continue}const f=F[fab];if(f.off){msg.push(esc(offMsg(f.code)));continue}
  if(kind==='in'){const L=(l.lens||[]).map(Number).filter(x=>x>0);if(!L.length){msg.push(`${esc(f.code)}: chưa có số ${un(f)} từng cây.`);continue}
   const c=findColor(fab,l.color||'')||String(l.color||'').trim();
   NL.push({fab,color:c,lot:'',lens:L.map(x=>String(r2(x)).replace('.',',')).join(' '),price:l.price||(ret?retPrice(fab,NP):f.cost)||''});added++;if(c&&!(f.colors||[]).some(x=>norm(x)===norm(c)))msg.push(`${esc(f.code)}: màu <b>${esc(c)}</b> là màu mới, sẽ được thêm khi lưu.`)}
  else{const cs=colorsWithStock(fab);let c=l.color?findColor(fab,l.color,cs):null;if(c==null&&!l.color&&cs.length===1)c=cs[0];
   const line={fab,color:c??'',mode:'roll',qty:'',roll:'',sel:[],price:l.price||''};
   if(c==null)msg.push(cs.length?`${esc(f.code)}: ${l.color?'không có màu <b>'+esc(l.color)+'</b>, ':''}hãy chọn màu (đang còn: ${esc(cs.filter(Boolean).join(', '))}).`:`${esc(f.code)} đã hết hàng.`);
   else if(+l.rolls>0){const rs=pickRolls(fab,c,+l.rolls);line.mode='roll';line.sel=rs.map(r=>r.id);if(rs.length<+l.rolls)msg.push(`${esc(f.code)} ${esc(c)}: chỉ còn ${rs.length} cây.`)}
   else if(+l.qty>0){line.mode='cut';line.qty=String(r2(+l.qty)).replace('.',',')}
   SL.push(line);added++}}
 for(const u of res.unknown||[])if(u)msg.push('Chưa hiểu: '+esc(u));
 if(kind==='in'){if(!NL.length)NL=[newNL()];renderNhap()}else{if(!SL.length)SL=[newSL()];renderBan()}
 const box=$('#'+(kind==='in'?'n':'b')+'msg');box.hidden=false;box.className='note'+(msg.length?'':' ok');
 box.innerHTML=(added?`Đã thêm <b>${added}</b> dòng vải. Kiểm tra lại rồi bấm Tiếp tục.`:'Chưa thêm được dòng nào.')+(msg.length?'<ul>'+msg.map(m=>'<li>'+m+'</li>').join('')+'</ul>':'');return added}
async function runCmd(kind){if(kind==='in')return runIn();const ta=$('#'+(kind==='in'?'n':'b')+'q'),text=ta.value.trim(),box=$('#'+(kind==='in'?'n':'b')+'msg');const v=verbOf(text);if(v&&v!=='out')return sangNhap(v,'b');const A=AT.b;if(!text&&!A.length)return;
 if(kind==='in'?!(R('n_in')||R('n_ret')):!R('b_out'))return;
 const e0=EDITNO,d0=DVM;let res=A.length?null:localParse(text,kind);
 if(!res){if(!sample){box.hidden=false;box.className='note';box.innerHTML='Chưa hiểu lệnh. Gõ theo mẫu: <b>K01 đen 50 48 52</b>'+(kind==='out'?' (bán: <b>K01 đen 12,5</b> hoặc <b>K01 đen 2 cây</b>)':'')+'. Máy này chưa dùng được AI để hiểu câu tự do.';return}
  const go=ta.closest('.bar').querySelector('.go');go.disabled=true;box.hidden=false;box.className='note';box.textContent=A.length?'AI đang đọc '+A.length+' ảnh, file…':'AI đang đọc lệnh…';
  try{res=await aiParse(text,kind,A)}catch(e){go.disabled=false;box.innerHTML=aiErr(e,'đọc được lệnh')+fbLink();if(aiBusy(e))aiFallback();return}go.disabled=false;
  /* trong lúc AI đọc đã có lệnh khác hoặc mở phiếu khác: bỏ câu trả lời này (CR-039) */
  if(ta.value.trim()!==text||AT.b!==A||EDITNO!==e0||DVM!==d0){if(ta.value.trim()===text&&box.textContent.startsWith('AI '))box.textContent='Phiếu bán đã đổi trong lúc AI đọc nên chưa điền gì. Bấm lại nếu vẫn cần.';return}}
 if(!res||!Array.isArray(res.lines)){box.textContent='AI chưa đọc được lệnh, thử gõ lại.';return}
 if(applyCmd(kind,res)){ta.value='';fit(ta);$('#'+(kind==='in'?'n':'b')+'sug').innerHTML='';AT.b=[];atDraw('b')}}
function fit(t){t.style.height='auto';t.style.height=Math.min(180,Math.max(52,t.scrollHeight+4))+'px';t.style.overflowY=t.scrollHeight>180?'auto':'hidden'}
function sugRender(kind){const ta=$('#'+(kind==='in'?'n':'b')+'q'),el=$('#'+(kind==='in'?'n':'b')+'sug'),q=norm(ta.value);
 if(!q||/\d.*\s|\s.*\d/.test(ta.value.trim())&&q.split(/\s+/).length>2){el.innerHTML='';return}
 const ids=(kind==='in'&&NMODE==='ret'?Object.keys(F):fabLive()).filter(id=>norm(F[id].code+' '+(F[id].name||'')+' '+(F[id].colors||[]).join(' ')).includes(q)||q.split(/\s+/).every(w=>norm(F[id].code+' '+(F[id].name||'')+' '+(F[id].colors||[]).join(' ')).includes(w))).slice(0,15);
 if(kind==='in')el.innerHTML=ids.map(id=>`<button class="chip" data-af="${esc(id)}">+ ${esc(fabName(id))}</button>`).join('')||'<span class="hint" style="margin:0">Không có mẫu vải nào khớp. Bấm Enter để nhờ AI đọc lệnh.</span>';
 else{const ch=[];for(const id of ids)for(const c of colorsWithStock(id)){const rs=rollsOf(id,c);ch.push(`<button class="chip" data-af="${esc(id)}" data-ac="${esc(c)}">+ ${esc(F[id].code)} ${esc(c)} · ${rs.length} cây · ${qf(recsOf(id,c).reduce((a,r)=>a+r.left,0))} ${un(F[id])}</button>`)}
  el.innerHTML=ch.slice(0,20).join('')||'<span class="hint" style="margin:0">Không có vải còn hàng khớp. Bấm Enter để nhờ AI đọc lệnh.</span>'}}
$$('.bar.cmd').forEach(b=>{const kind=b.dataset.kind==='n'?'in':b.dataset.kind==='k'?'kho':'out',ta=b.querySelector('textarea');const go=async()=>{const t=ta.value.trim();if(t&&isXp(t)){if(await xpCmd(t,b.querySelector('.go'),$('#'+(b.dataset.kind==='k'?'kmsg':b.dataset.kind+'msg')))){ta.value='';fit(ta)}return}return kind==='kho'?khoGo():runCmd(kind)};
 ta.addEventListener('input',()=>{fit(ta);if(kind!=='kho')sugRender(kind)});
 ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();go()}});
 b.querySelector('.go').onclick=go;
 b.querySelector('.mic').onclick=e=>micGo(e.currentTarget,ta,kind)});