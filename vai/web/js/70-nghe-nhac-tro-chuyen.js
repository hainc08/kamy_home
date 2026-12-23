/* ================= NGHE NHẠC + TRÒ CHUYỆN AI (như KamyHome) ================= */
const MLS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('kv_'+k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem('kv_'+k,JSON.stringify(v))}catch{}}};
const ytUrl=q=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
let MI=0,MCUR='',SONGS=[],MTAB='chat',MIDB=null;
const mRecent=()=>MLS.get('mrec',[]);function mSave(q){MLS.set('mrec',[q,...mRecent().filter(x=>x!==q)].slice(0,8));recRender()}
function recRender(){const b=$('#mrec');if(b)b.innerHTML=mRecent().map(x=>`<a class="chip" target="_blank" rel="noopener" data-q="${esc(x)}" href="${esc(ytUrl(x))}">${esc(x)}</a>`).join('')}
const midb=()=>MIDB||(MIDB=new Promise((ok,no)=>{try{const r=indexedDB.open('kamyvai-nhac',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}}).catch(e=>{MIDB=null;throw e}));
const mtx=(m,fn)=>midb().then(d=>new Promise((ok,no)=>{const t=d.transaction('songs',m),st=t.objectStore('songs');const r=fn(st);t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error)}));
async function loadSongs(){try{SONGS=((await mtx('readonly',st=>st.getAll()))||[]).sort((a,b)=>a.at-b.at)}catch{SONGS=[]}renderLib()}
function renderLib(){const L=$('#mlist');if(!L)return;L.innerHTML=SONGS.length?SONGS.map((x,i)=>`<div class="mrow${MCUR===x.id?' on':''}"><button data-play="${i}" aria-label="Phát">${MCUR===x.id&&!$('#mpa').paused?'❚❚':'▶'}</button><b>${esc(x.name)}</b><span class="hint" style="margin:0">${(x.size/1048576).toFixed(1)} MB</span><button data-mdel="${esc(x.id)}" aria-label="Xóa bài">✕</button></div>`).join(''):'<p class="hint">Chưa có bài nào. Bấm "+ Thêm bài hát" để chọn file nhạc trong máy.</p>'}
function mPlay(i){if(!SONGS.length)return;MI=(i+SONGS.length)%SONGS.length;const x=SONGS[MI],a=$('#mpa');if(a.dataset.u)URL.revokeObjectURL(a.dataset.u);const u=URL.createObjectURL(x.blob);a.dataset.u=u;a.src=u;MCUR=x.id;$('#mpt').textContent=x.name;$('#mp').hidden=false;document.body.classList.add('mpon');a.play().catch(()=>{});renderLib()}
function mStop(){const a=$('#mpa');a.pause();if(a.dataset.u)URL.revokeObjectURL(a.dataset.u);a.removeAttribute('src');a.dataset.u='';MCUR='';$('#mp').hidden=true;document.body.classList.remove('mpon');renderLib()}
$('#mpa').onended=()=>mPlay(MI+1);$('#mpn').onclick=()=>mPlay(MI+1);$('#mpa').onplay=$('#mpa').onpause=renderLib;$('#mpx').onclick=mStop;
/* trò chuyện AI: hỏi cách dùng app, nghiệp vụ shop, gợi ý nhạc */
let CH=MLS.get('mchat',[]),chBusy=false;const chSave=()=>MLS.set('mchat',CH.slice(-200));
function chatRender(){const box=$('#mchat');if(!box)return;const ids=new Set(HELP.map(h=>h.id));
 box.innerHTML=CH.length?CH.map((m,i)=>`<div class="msg ${m.r==='user'?'u':'a'}">${m.err&&!m.t?'':`<span class="pv">${m.r==='user'?esc(m.t||'…'):hcFmt(m.t||'…')}</span>`}${tdBtns(m,i)}${(m.tours||[]).map(tourBtn).join('')}${(m.files||[]).length?`<div class="mfl">📎 ${m.files.map(esc).join(', ')}</div>`:''}${(m.links||[]).map(q=>`<a class="chip" target="_blank" rel="noopener" href="${esc(ytUrl(q))}">▶ YouTube: ${esc(q)}</a>`).join('')}${(m.see||[]).filter(x=>ids.has(x)).map(x=>`<button class="chip" data-mhelp="${x}">📖 ${esc(HELP.find(h=>h.id===x).t)}</button>`).join('')}${m.err?`<div class="note" style="margin-top:6px">${m.err}</div>`:''}<button class="md" data-cdel="${i}">Xóa</button></div>`).join('')
 :'<p class="hint">'+(isWorker(myRole)?'Gõ hoặc nói tên khách, mã vải, số đơn của bạn là hiện nút để bấm vào.':'Gõ hoặc nói tên khách, nhà cung cấp, mã vải, số phiếu, tên nhân viên hay tên việc là hiện nút để bấm vào. Ví dụ: "công nợ khách Lan", "A01", "chốt sổ", "bán nguyên cây làm sao".')+'</p>';
 box.scrollTop=box.scrollHeight}
async function chatSend(t0){const ta=$('#mci');const A=AT.m.slice();const t=String(t0??ta?.value??'').trim()||(A.length?'Đọc giúp tôi file này.':'');if(!t||chBusy)return;
 /* chỉ đường trước, không cần AI (CR-045) */if(!A.length){chBusy=true;try{if(await tdAsk(t)){if(ta)ta.value='';return}}finally{chBusy=false}}if(!sample)return toast('AI chưa sẵn sàng trên máy này nên chưa đọc được file. Gõ tên khách, mã vải, tên việc thì vẫn tìm được.',5000);
 chBusy=true;if(ta)ta.value='';const {imgs,txt}=atSplit(A);AT.m=[];atDraw('m');CH.push({r:'user',t,at:Date.now(),files:A.map(a=>a.name).slice(0,10)});const me_={r:'assistant',t:'',at:Date.now(),links:[],see:[],tours:[]};CH.push(me_);chatRender();
 const hist=CH.slice(-21,-1).filter(m=>m.t).map(m=>({role:m.r,content:m.t}));while(hist.length&&hist[0].role!=='user')hist.shift();
 const guide=`(Hướng dẫn cho trợ lý: Bạn là trợ lý thân thiện trong phần mềm "Kamy vải", app quản lý cửa hàng bán vải "${SHOP.name||'Kamy vải'}". Người đang dùng: ${isOwn?'admin':full?'chủ shop':'nhân viên'}. Trả lời tiếng Việt, ngắn gọn, dễ hiểu cho người ít học, tự nhiên như trò chuyện. Được in đậm tên nút bằng **…**, không dùng Markdown khác.
Việc chính: chỉ cách dùng app và nghiệp vụ bán vải của shop, dựa ĐÚNG vào TÀI LIỆU HƯỚNG DẪN dưới đây (bản mới nhất của app). Làm theo bước thì đánh số 1. 2. 3. Không bịa nút, tính năng không có trong tài liệu. Khi trả lời dựa vào mục nào thì gọi công cụ open_help với mã mục đó để hiện nút mở mục hướng dẫn. Không nhắc mật mã cụ thể.
CHỈ ĐƯỜNG LÀM VIỆC: khi người hỏi muốn biết cách làm một việc có trong DANH SÁCH LỐI ĐI TỚI dưới đây, BẮT BUỘC gọi công cụ start_tour với đúng mã đó (app sẽ hiện nút "Đi tới làm", mở đúng màn hình và đánh số đỏ 1, 2, 3 vào từng ô, từng nút). Khi đó liệt kê các bước ĐÚNG thứ tự và đúng số như trong danh sách, ngắn gọn, để khớp với số đỏ trên màn hình. Việc gồm nhiều phần thì có thể gọi start_tour nhiều lần (tối đa 2).
DANH SÁCH LỐI ĐI TỚI:
${tourCat()}
Được trò chuyện vui vẻ, gợi ý nhạc để mở trong shop: khi gợi ý một bài cụ thể, gọi youtube_link; muốn phát bài trong thư viện của người dùng thì gọi play_song. Câu hỏi không liên quan shop, app hay âm nhạc thì lịch sự từ chối ngắn gọn. Hôm nay là ${fdate(Date.now())}.
TÀI LIỆU HƯỚNG DẪN:
${helpKB()})\n\n`;
 hist[0]={role:'user',content:guide+hist[0].content};
 if(A.length){const L=hist[hist.length-1];L.content+=`\n\n(Người hỏi gắn kèm ${A.length} file: ${A.map(a=>a.name).join(', ')}. ${imgs.length?'Ảnh được gửi kèm, hãy xem kỹ. ':''}Đọc nội dung file để trả lời; nếu là tem, đơn hàng, bảng kê vải thì nói rõ mã, màu, số mét/cây, giá và gợi ý làm gì trong app.)${txt?'\n'+txt:''}`}
 const tools=[{name:'start_tour',description:'Hiện nút "Đi tới làm" để app mở đúng màn hình và đánh số đỏ từng bước. Dùng mã trong DANH SÁCH LỐI ĐI TỚI.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},execute:({id})=>{if(!tourOf(id))return'Không có mã này hoặc người hỏi chưa có quyền';me_.tours=me_.tours||[];if(!me_.tours.includes(id)&&me_.tours.length<2)me_.tours.push(id);return'Đã hiện nút Đi tới làm'}},
  {name:'open_help',description:'Hiện nút mở một mục trong trang Hướng dẫn sử dụng',inputSchema:{type:'object',properties:{id:{type:'string',description:'mã mục, trong ngoặc vuông ở tài liệu'}},required:['id']},execute:({id})=>{if(HELP.some(h=>h.id===id)&&!me_.see.includes(id)&&me_.see.length<3)me_.see.push(id);return'Đã hiện nút'}},
  {name:'list_songs',description:'Danh sách bài hát trong thư viện nhạc trên máy người dùng',execute:()=>SONGS.map(x=>x.name)},
  {name:'play_song',description:'Phát một bài trong thư viện theo tên (gần đúng). Bỏ trống name để phát tất cả.',inputSchema:{type:'object',properties:{name:{type:'string'}}},execute:({name}={})=>{if(!SONGS.length)return'Thư viện trống';const n=norm(name||'');const i=n?SONGS.findIndex(x=>norm(x.name).includes(n)):0;if(i<0)return'Không thấy bài này';mPlay(i);return'Đang phát '+SONGS[i].name}},
  {name:'youtube_link',description:'Hiện nút mở tìm kiếm YouTube cho một bài hát hoặc ca sĩ',inputSchema:{type:'object',properties:{query:{type:'string'}},required:['query']},execute:({query})=>{const q=String(query||'').trim().slice(0,80);if(q&&!me_.links.includes(q))me_.links.push(q);return'Đã hiện nút'}}];
 const run=()=>sample(hist,{cache:false,tools,...(imgs.length?{images:imgs.map(a=>a.blob),modelTier:'default'}:{}),onText:({text})=>{me_.t=text;const el=$$('#mchat .msg.a .pv').pop();if(el)el.innerHTML=hcFmt(text)}});
 try{let r;try{r=await run()}catch(e){if(e?.code!=='upstream_error'||me_.t)throw e;await new Promise(z=>setTimeout(z,2500));r=await run()}me_.t=r?.text||me_.t||'…'}
 catch(e){if(!me_.t){me_.err=(aiBusy(e)?'AI của app đang bận.':esc(aiErr(e,'trả lời').replace(/<[^>]+>/g,'')))+fbLink();
   FBC={kind:'m',prompt:`${guide}Trả về JSON: {"answer": "câu trả lời, xuống dòng bằng \\n", "see": [mã mục hướng dẫn liên quan, tối đa 3], "tour": "mã lối đi tới phù hợp hoặc rỗng"}\n\nĐOẠN TRÒ CHUYỆN:\n${hist.map(m=>(m.role==='user'?'Người hỏi: ':'Trợ lý: ')+(m.content.startsWith('(Hướng dẫn cho trợ lý')?t:m.content)).join('\n')}`,cmd:t,imgs:imgs.length,files:A.length-imgs.length}}
  if(['not_granted','sampling_disabled'].includes(e?.code))sample=null}
 chBusy=false;chSave();chatRender()}
function mTab(t){MTAB=t;$$('#mtab button').forEach(b=>b.classList.toggle('on',b.dataset.m===t));['yt','lib','chat'].forEach(k=>$('#m-'+k).hidden=k!==t);if(t==='chat')chatRender();if(t==='lib')loadSongs();if(t==='yt')recRender()}
const MIC='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>';
function openMusic(tab,q){tPush();sheet(`<div class="mus"><h2 style="margin:0 0 10px">🎵 Nghe nhạc · Trò chuyện AI</h2>
 <div class="seg" id="mtab"><button data-m="chat">Trò chuyện AI</button><button data-m="lib">Thư viện nhạc</button><button data-m="yt">Tìm YouTube</button></div>
 <div id="m-chat" hidden>
  <div class="row" style="justify-content:space-between;align-items:center"><span class="hint" style="margin:0;flex:1">Gõ hoặc nói thứ cần xem, bấm vào nút hiện ra là tới đúng chỗ.</span><button class="btn g s" id="mclr">Xóa hết</button></div>
  <div id="mchat"></div>
  <div class="attl" id="math"></div><div class="bar" style="margin-top:8px"><label class="ib att" aria-label="Gắn ảnh hoặc file cho AI" title="Gắn ảnh, PDF, Excel">📎<input type="file" id="maif" accept="image/*,.pdf,.xlsx,.xls,.xlsm,.ods,.csv,.txt" multiple hidden></label><textarea id="mci" rows="1" class="grow" placeholder="Nhắn cho AI…" autocomplete="off" enterkeyhint="send"></textarea>${dict?`<button class="ib mic" data-mmic aria-label="Nói">${MIC}</button>`:''}<button class="ib" id="mcgo" aria-label="Gửi" style="background:#1d4ed8;border-color:#1d4ed8;color:#fff"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
 </div>
 <div id="m-lib" hidden>
  <div class="row"><label class="btn" style="cursor:pointer">+ Thêm bài hát<input type="file" id="mfile" accept="audio/*,.mp3,.m4a,.aac,.wav" multiple hidden></label><button class="btn g" id="mall">Phát tất cả</button></div>
  <p class="hint">Chọn file nhạc (MP3…) đã tải về điện thoại. Bài hát được lưu trong thư viện trên máy này, lần sau mở lại vẫn còn. Nhạc vẫn phát khi đóng bảng này, khi nhập, bán vải.</p>
  <div id="mlist"></div>
 </div>
 <div id="m-yt" hidden>
  <div class="bar"><textarea id="mq" rows="1" class="grow" placeholder="Tên bài hát, ca sĩ…" autocomplete="off" enterkeyhint="search"></textarea>${dict?`<button class="ib mic" data-mmic2 aria-label="Nói">${MIC}</button>`:''}</div>
  <div class="row" style="margin-top:10px"><a class="btn" id="myt" target="_blank" rel="noopener" href="https://www.youtube.com/">Mở YouTube</a><a class="btn g" target="_blank" rel="noopener" href="https://music.youtube.com/">YouTube Music</a></div>
  <div class="row" id="mrec" style="margin-top:10px"></div>
  <p class="hint">YouTube không cho phát ngay bên trong phần mềm này, nên bài hát sẽ mở ở ứng dụng hoặc trang YouTube. Trên iPhone, nhạc YouTube thường tắt khi chuyển sang ứng dụng khác (trừ khi có YouTube Premium). Muốn nghe ngay trong phần mềm, hãy thêm file nhạc vào Thư viện nhạc.</p>
 </div>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Đóng</button></div></div>`);
 const mUpd=()=>{const v=$('#mq').value.trim();$('#myt').href=v?ytUrl(v):'https://www.youtube.com/';$('#myt').textContent=v?'Mở trên YouTube':'Mở YouTube'};
 if(q){$('#mq').value=q}mUpd();
 $('#sh').oninput=e=>{if(e.target.id==='mq')mUpd();if(e.target.id==='mci'||e.target.id==='mq')fit(e.target)};
 $('#mq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const v=$('#mq').value.trim();if(v)mSave(v);$('#myt').click()}};
 $('#mci').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();chatSend()}};
 $('#maif').onchange=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){try{AT.m.push(...await attRead(f))}catch{toast('Không đọc được file '+(f.name||''))}}atDraw('m')};
 $('#math').onclick=e=>{const b=e.target.closest('[data-atx]');if(b){e.stopPropagation();AT.m.splice(+b.dataset.atx,1);atDraw('m')}};atDraw('m');
 $('#mfile').onchange=async e=>{const fs=[...e.target.files].filter(f=>f.type.startsWith('audio')||/\.(mp3|m4a|aac|wav|ogg)$/i.test(f.name));e.target.value='';if(!fs.length)return toast('Chưa chọn được file nhạc');
  try{for(const f of fs){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await mtx('readwrite',st=>st.put({id,name:f.name.replace(/\.[^.]+$/,''),blob:f,size:f.size,at:Date.now()}))}await loadSongs();toast('Đã thêm '+fs.length+' bài vào thư viện')}catch{toast('Máy này chưa cho lưu nhạc, thử trình duyệt khác')}};
 $('#sh').onclick=async e=>{const b=e.target.closest('button,a');if(!b)return;
  if('x' in b.dataset)return close();
  if(b.dataset.m)return mTab(b.dataset.m);
  if(b.id==='mcgo')return chatSend();
  if(b.dataset.td){const [i,j]=b.dataset.td.split(':');return tdOpen(CH[+i]?.go?.[+j])}
  if('mmic' in b.dataset)return micGo(b,$('#mci'),'m');if('mmic2' in b.dataset)return micGo(b,$('#mq'),'m');
  if(b.dataset.mhelp){helpView();setTimeout(()=>{const d=$('#hp-'+b.dataset.mhelp);if(d){d.open=true;d.scrollIntoView({block:'start'})}},60);return}
  if(b.id==='mclr'){if(!CH.length)return;if(!await ask('Xóa toàn bộ cuộc trò chuyện với AI?','Xóa hết'))return;CH=[];chSave();return chatRender()}
  if(b.dataset.cdel!=null){const i=+b.dataset.cdel;if(!CH[i]||!await ask('Xóa tin nhắn này?','Xóa'))return;CH.splice(i,1);chSave();return chatRender()}
  if(b.id==='mall')return SONGS.length?mPlay(0):toast('Thư viện chưa có bài nào');
  if(b.dataset.play!=null){const i=+b.dataset.play;if(SONGS[i]?.id===MCUR){const a=$('#mpa');a.paused?a.play().catch(()=>{}):a.pause()}else mPlay(i);return}
  if(b.dataset.mdel){const x=SONGS.find(s=>s.id===b.dataset.mdel);if(!x||!await ask(`Xóa bài <b>${esc(x.name)}</b> khỏi thư viện?`,'Xóa'))return;if(x.id===MCUR)mStop();await mtx('readwrite',st=>st.delete(x.id)).catch(()=>{});await loadSongs();return toast('Đã xóa '+x.name)}
  if(b.id==='myt'){const v=$('#mq').value.trim();if(v)mSave(v);return}
  if(b.dataset.q)mSave(b.dataset.q)};
 mTab(tab||MTAB);loadSongs()}
$('#mus').onclick=()=>openMusic();
