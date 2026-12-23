/* ================= HỎI AI CÁCH DÙNG ================= */
let HCH=[];
function helpKB(){const d=document.createElement('div');return HELP.filter(h=>{try{return h.ok()}catch{return false}}).map(h=>{d.innerHTML=h.b.replace(/<li>/g,'\n- ').replace(/<br\s*\/?>|<\/p>|<\/h4>/g,'\n');return `## [${h.id}] ${h.t} (nhóm: ${h.g})\n${d.textContent.replace(/\n{2,}/g,'\n').trim()}`}).join('\n\n')}
function hcFmt(t){return esc(String(t||'')).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}
function hcDraw(){const L=$('#hc-log');if(!L)return;const ids=new Set(HELP.map(h=>h.id));
 L.innerHTML=HCH.map(m=>m.r==='u'?`<div class="hcm u">${esc(m.t)}</div>`:`<div class="hcm a">${m.wait?'<span class="hcdot">AI đang đọc hướng dẫn…</span>':hcFmt(m.t)}${m.tour?tourBtn(m.tour):''}${(m.see||[]).filter(x=>ids.has(x)).length?`<div class="hcsee">${m.see.filter(x=>ids.has(x)).map(x=>{const h=HELP.find(y=>y.id===x);return `<button class="chip" data-hgo="${x}">📖 ${esc(h.t)}</button>`}).join('')}</div>`:''}${m.err?`<div class="note" style="margin-top:6px">${m.err}</div>`:''}</div>`).join('');
 L.hidden=!HCH.length;L.scrollTop=L.scrollHeight}
function hcPrompt(q){const hist=HCH.filter(m=>!m.wait&&!m.err&&m.t).slice(-8).map(m=>(m.r==='u'?'Người hỏi: ':'Trợ lý: ')+m.t).join('\n');
 return `Bạn là trợ lý hướng dẫn sử dụng phần mềm "Kamy vải" (app quản lý cửa hàng bán vải: nhập vải theo cây, bán cắt lẻ hoặc nguyên cây, kho, kiểm kê, khách và công nợ, chi phí, báo cáo lãi lỗ, xuất PDF/Excel, phân quyền nhân viên) của shop "${SHOP.name||'Kamy vải'}".
Người đang hỏi: ${isOwn?'admin':full?'chủ shop':'nhân viên (chỉ được dùng các phần có trong tài liệu dưới đây)'}.
CHỈ trả lời các câu hỏi về cách dùng phần mềm này và nghiệp vụ bán vải của shop (nhập hàng, giá vốn, bán, công nợ, kiểm kê, chi phí, lãi lỗ...). Câu hỏi ngoài lề (chuyện khác, kiến thức chung không liên quan shop) thì lịch sự từ chối trong 1 câu và gợi ý hỏi về cách dùng app.
Dựa vào TÀI LIỆU HƯỚNG DẪN bên dưới (đây là bản mới nhất, luôn đúng với app hiện tại). Không bịa nút hay tính năng không có trong tài liệu; nếu tài liệu không nói thì nói thật là app chưa có hoặc người hỏi chưa được cấp quyền, và gợi ý hỏi chủ shop.
Cách viết: tiếng Việt, rất dễ hiểu cho người ít học, câu ngắn; làm theo bước thì đánh số 1. 2. 3., ghi đúng tên nút trong **…**. Ngắn gọn, tối đa khoảng 12 dòng. Không chào hỏi dài dòng. Không nhắc đến mật mã cụ thể.
Nếu việc người hỏi muốn làm có trong DANH SÁCH LỐI ĐI TỚI, điền mã đó vào "tour" (app hiện nút "Đi tới làm", mở đúng màn và đánh số đỏ từng bước) và liệt kê các bước ĐÚNG thứ tự, đúng số như danh sách.
DANH SÁCH LỐI ĐI TỚI:
${tourCat()}
Trả về JSON: {"answer": "câu trả lời (xuống dòng bằng \\n)", "see": [mã mục tài liệu liên quan, ví dụ "ban", tối đa 3, [] nếu không có], "tour": "mã lối đi tới hoặc rỗng"}
TÀI LIỆU HƯỚNG DẪN:
${helpKB()}
${hist?'\nĐOẠN TRÒ CHUYỆN TRƯỚC:\n'+hist:''}
CÂU HỎI MỚI: ${q}`}
async function hcAsk(q){q=String(q||'').trim();if(!q)return;const ta=$('#hc-q');if(ta){ta.value='';fit(ta)}
 HCH.push({r:'u',t:q});const m={r:'a',wait:1};HCH.push(m);hcDraw();
 if(!sample){m.wait=0;m.t='Máy này chưa dùng được AI. Hãy dùng ô 🔎 Tìm bên dưới để tìm mục hướng dẫn.';hcDraw();return}
 const prompt=hcPrompt(q);
 try{const r=await aiJSON(prompt,{modelTier:'default'},()=>{m.t='';const d=$('#hc-log .hcdot');if(d)d.textContent='AI chưa phản hồi, đang thử lại…'});m.wait=0;m.t=String(r?.answer||'').trim()||'AI chưa trả lời được, hãy hỏi lại cách khác.';m.see=Array.isArray(r?.see)?r.see.map(String).slice(0,3):[];m.tour=r?.tour&&tourOf(String(r.tour))?String(r.tour):''}
 catch(e){m.wait=0;m.t='';FBC={kind:'h',prompt,cmd:q,imgs:0,files:0};m.err=(aiBusy(e)?'AI của app đang bận.':esc(aiErr(e,'trả lời').replace(/<[^>]+>/g,'')))+fbLink()}
 hcDraw()}
function hcBox(){return `<div class="hcbox"><div class="hch">💬 Hỏi AI cách dùng</div><p class="hint" style="margin:2px 0 8px">Hỏi bằng lời thường, AI đọc đúng hướng dẫn mới nhất của app để chỉ bạn từng bước.</p>
 <div id="hc-log" class="hclog" hidden></div>
 <div class="hcsg">${['Bán cắt lẻ 12 mét làm sao?','Khách trả nợ ghi ở đâu?','Cây vải mất tem thì làm gì?','Cuối ngày cần làm gì?'].map(t=>`<button class="chip" data-hsg>${esc(t)}</button>`).join('')}</div>
 <div class="hcin"><textarea id="hc-q" class="in" rows="1" placeholder="Gõ câu hỏi, ví dụ: nhập vải theo yard thế nào?"></textarea>${dict?'<button class="ib mic" data-hmic title="Nói">🎤</button>':''}<button class="btn s" data-hca>Hỏi</button></div></div>`}
