/* ================= PHIẾU LƯU LỖI, MẤT KẾT NỐI, RÀ SOÁT DỮ LIỆU (CR-023) ================= */
/* Mọi lệnh ghi đi qua scopeDb (00-nen.js) báo về wTrack. Các lệnh của một lần bấm Lưu (cùng một nhịp) gom thành một phiếu.
   Lưu không được, vì bất kỳ lý do gì: nhớ phiếu trên máy (localStorage kv_fail_<uid>) kèm ảnh chụp phiếu Nhập, Bán đang điền (dSnap, 76),
   hiện ở dải #warn đầu mọi màn để làm lại. Lưu được phiếu cùng loại sau đó thì tự bỏ. */
const FSKIP=new Set(['logs','chat','work','staff','members','settings']);
const flKey=()=>'kv_fail_'+(me||'x');
let FL=null,FLK='',FTK=null,FREDO='',NETOK=true,AU=[],AUT=0;
const FMINE=new Set(); // phiếu lỗi của lần mở trang này
function flAll(){if(!FL||FLK!==flKey()){FLK=flKey();try{FL=JSON.parse(localStorage.getItem(FLK)||'[]')}catch{FL=null}if(!Array.isArray(FL))FL=[]}return FL}
function flPut(){try{FL.length?localStorage.setItem(flKey(),JSON.stringify(FL)):localStorage.removeItem(flKey())}catch{}renderWarn()}
function wTrack(c,id,d,p){if(FSKIP.has(c)||!loaded||!me)return;let t=FTK;
 if(!t){const v=cur();let snap='';try{if((v==='nhap'||v==='ban')&&dHas())snap=dSnap()}catch{}t=FTK={ops:[],ps:[],v,at:Date.now(),snap};setTimeout(()=>{FTK=null;flDone(t)},0)}
 t.ops.push({c,id,d});t.ps.push(p)}
async function flDone(t){const r=await Promise.allSettled(t.ps),bad=r.find(x=>x.status==='rejected'),D=flDesc(t.ops);if(!D)return;
 const e=bad?.reason;if(!bad||e?.code==='sent-before')return flOk(D);
 const L=flAll(),x={id:Math.random().toString(36).slice(2),at:t.at,v:t.v,...D,why:wErr(e),code:e?.code||'',maybe:e?.code==='unavailable'?1:0,snap:t.snap};
 let i=FREDO?L.findIndex(y=>y.id===FREDO):-1;if(i<0&&L[0]&&FMINE.has(L[0].id)&&L[0].v===t.v&&flSame(L[0],D)&&t.at-L[0].at<3000)i=0;
 if(i>=0){x.id=L[i].id;if(!x.snap)x.snap=L[i].snap;L.splice(i,1)}FREDO='';L.unshift(x);FMINE.add(x.id);FL=L.slice(0,30);flPut()}
/** Lưu được: bỏ phiếu đang làm lại, hoặc phiếu lỗi cùng loại vừa gặp ở lần mở trang này */
/* cùng loại và cùng khách, NCC (review CR-023): lưu được phiếu của người khác không bỏ phiếu lỗi này */
const flSame=(y,D)=>y.k===D.k&&(y.pid||'')===(D.pid||'');
function flOk(D){const L=flAll();let i=FREDO?L.findIndex(y=>y.id===FREDO&&flSame(y,D)):-1;if(i<0)i=L.findIndex(y=>FMINE.has(y.id)&&flSame(y,D));if(i<0)return;if(L[i].id===FREDO)FREDO='';L.splice(i,1);flPut()}
/** Phiếu gì, của ai, bao nhiêu: từ các lệnh ghi; null khi không phải việc của người dùng */
function flDesc(ops){const S=ops.filter(o=>o.d),g=c=>S.find(o=>o.c===c)?.d,nm=id=>id?(RAW.PA[id]?.name||''):'';let m;
 if(m=g('moves'))return{k:'mv:'+m.type,what:(TYP[m.type]||'Phiếu')+(m.no?' '+m.no:''),who:m.type==='tr'?brName(m.to||''):nm(m.partner)||(m.type==='out'?'Khách lẻ':''),amt:+m.total||0,pid:m.partner||''};
 if(ops.some(o=>!o.d&&o.c==='moves')){const v=g('voids');return{k:'del',what:'Hủy phiếu'+(v?.no?' '+v.no:''),who:v?nm(v.partner):'',amt:+v?.total||0,pid:v?.partner||''}}
 if(m=g('deliv'))return{k:'dv',what:'Đơn giao',who:nm(m.partner),amt:+m.total||0,pid:m.partner||''};
 if(m=g('payments'))return{k:'py',what:m.dir==='in'?'Thu tiền':'Trả tiền',who:nm(m.partner)||(m.dir==='in'?'Khách lẻ':''),amt:+m.amount||0,pid:m.partner||'',note:m.note||''};
 if(m=g('expenses'))return{k:'ex',what:m.cat==='inc'?'Thu khác':m.cat==='inv'?'Chi đầu tư':'Chi phí'+(ECAT[m.cat]?' '+ECAT[m.cat].toLowerCase():''),who:nm(m.partner),amt:Math.abs(+m.amount||0),pid:m.partner||'',note:m.note||''};
 if(m=g('funds'))return{k:'fu',what:'Tiền quỹ',who:'',amt:Math.abs(+m.amount||0),note:m.note||''};
 if(m=g('closings'))return{k:'cl',what:'Chốt sổ cuối ngày',who:'',amt:+m.counted||0};
 if(m=g('porders'))return{k:'po',what:'Đơn đặt hàng '+(m.no||''),who:nm(m.partner),amt:0,pid:m.partner||''};
 if(m=g('holds'))return{k:'ho',what:'Giữ hàng',who:nm(m.partner),amt:0,pid:m.partner||''};
 if(m=g('partners'))return{k:'pa',what:'Khách, NCC',who:m.name||'',amt:0};
 if(m=g('fabrics'))return{k:'fa',what:'Mẫu vải '+(m.code||''),who:m.name||'',amt:0};
 if(m=g('rolls'))return{k:'rl',what:'Sửa cây vải',who:fabName(m.fab),amt:0};
 if(m=g('cutjobs'))return{k:'cj',what:'Việc cắt',who:'',amt:0};
 return null}
const flLine=x=>[x.what,x.who,x.amt?money(x.amt):'',when(x.at),x.why].filter(Boolean).join(' · ');
function renderWarn(){const w=$('#warn');if(!w)return;const L=me?flAll():[];let h='';
 if(!NETOK)h+='<button class="red" data-net>📡 Mất kết nối máy chủ, đang thử lại<small>Phần đang làm vẫn giữ trên máy này. Có mạng lại thì tự nối. Phiếu chưa lưu được hiện ở dưới để làm lại.</small></button>';
 if(L.length)h+='<button class="red" data-fl>⚠ Có <b>'+L.length+'</b> phiếu chưa lưu được<small>'+(L.length===1?esc(flLine(L[0]))+'. ':'')+'Bấm để làm lại hoặc bỏ.</small></button>';
 if(w.innerHTML!==h)w.innerHTML=h;w.hidden=!h}
function flView(){const L=flAll();if(!L.length)return close();const box='border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0';
 sheet('<h2>Phiếu chưa lưu được</h2><p class="hint">Nhớ trên máy này. Bấm Làm lại để mở phiếu đã điền sẵn, kiểm tra rồi bấm Lưu. Lưu được thì phiếu tự rời khỏi đây.</p>'
  +L.map((x,i)=>`<div style="${box}"><b>${esc(x.what)}</b>${x.who?' · '+esc(x.who):''}${x.amt?' · '+money(x.amt):''}<small style="display:block">${when(x.at)} · ${esc(x.why)}${x.note?' · '+esc(x.note):''}</small>${x.maybe?'<small style="display:block;color:#b45309">Mất kết nối giữa chừng, chưa rõ đã vào sổ chưa. Xem danh sách trước khi làm lại để không ghi hai lần.</small>':''}<div class="row" style="margin-top:8px"><button class="btn" data-flredo="${i}">${x.snap?'Làm lại':'Mở để làm lại'}</button>${x.maybe?`<button class="btn g" data-flsee="${i}">Xem danh sách</button>`:''}<button class="btn g" data-flx="${i}">Bỏ</button></div></div>`).join('')
  +'<button class="btn g" data-x style="margin-top:6px">Đóng</button>');
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!=null)return close();
  const x=L[+(b.dataset.flredo??b.dataset.flx??b.dataset.flsee)];if(!x)return;
  if(b.dataset.flx!=null){if(!await ask('Bỏ phiếu chưa lưu: '+esc(flLine(x))+'? Phần đã điền sẽ mất.','Bỏ'))return;FL=flAll().filter(y=>y.id!==x.id);flPut();return flView()}
  if(b.dataset.flsee!=null){close();return show(['py','ex','fu'].includes(x.k)?'thuchi':'don')}
  flRedo(x)}}
function flRedo(x){close();FREDO=x.id;
 if(x.snap){try{const o=JSON.parse(x.snap);if(x.v==='ban')delete o.n;else if(x.v==='nhap')delete o.b;dPut(o);toast('Đã mở lại phiếu chưa lưu. Kiểm tra rồi bấm Lưu',4000);return}catch(e){console.warn('fail',e)}}
 if(x.pid&&PA[x.pid]&&(x.k==='py'||x.k==='ho'))return partnerView(x.pid);
 show(['ex','fu','py'].includes(x.k)?'thuchi':x.v&&viewOk(x.v)?x.v:'kho');toast('Làm lại: '+flLine(x),5000)}
$('#warn').onclick=e=>{if(e.target.closest('[data-fl]'))flView();else if(e.target.closest('[data-net]'))toast('Đang thử nối lại máy chủ. Phần đang làm vẫn giữ trên máy này',3000)};
addEventListener('kamy-net',e=>{NETOK=!!e.detail?.on;renderWarn()});

/* ---------- rà soát dữ liệu: dải ở trang chủ cho admin, chủ shop, người có quyền hủy phiếu ---------- */
const auCan=()=>full||R('d_cancel');
function auLater(){clearTimeout(AUT);AUT=setTimeout(auRun,cur()==='kho'?400:2500)}
function auRun(){const w=$('#audit');if(!w)return;let L=[];if(loaded&&db&&auCan())try{L=audit()}catch(e){console.warn(e)}AU=L;
 const h=L.length?`<button class="red" data-au>🔎 Có <b>${L.length}</b> mục cần rà soát<small>${L.length===1?esc(L[0].msg)+'. ':''}Phiếu đã lưu mà kho hoặc công nợ không đổi đúng. Bấm để xem từng mục.</small></button>`:'';
 if(w.innerHTML!==h)w.innerHTML=h;w.hidden=!h}
function auView(){const L=AU;if(!L.length)return;const box='display:flex;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:9px 0';
 sheet('<h2>Mục cần rà soát</h2><p class="hint">Phiếu, khoản tiền đã lưu mà kho hoặc công nợ không đổi đúng. Mở từng mục, đối chiếu sổ sách, sửa hoặc hủy rồi làm lại. Sửa xong thì mục tự hết.</p>'
  +L.map((x,i)=>`<div style="${box}"><span>${esc(x.msg)}</span><button class="btn g" data-auv="${i}" style="flex:none">Xem</button></div>`).join('')+'<button class="btn g" data-x style="margin-top:12px">Đóng</button>');
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!=null)return close();const x=L[+b.dataset.auv];if(x)auSee(x)}}
function auSee(x){if(x.c==='moves')return slipView(x.id);if(x.c==='rolls'&&RL[x.id])return fabView(RL[x.id].fab);if(x.c==='holds'&&H[x.id])return holdView(x.id);
 const r=(x.c==='payments'?PY:EX).find(y=>y.id===x.id);if(r?.partner&&PA[r.partner])return partnerView(r.partner);close();show('thuchi')}
$('#audit').onclick=e=>{if(e.target.closest('[data-au]'))auView()};

/* ---------- tốc độ (CR-023): màn vẽ lại thẳng (gõ tìm, đổi kỳ báo cáo…) cũng dùng chỉ mục của một lượt vẽ (inPass, 10) ---------- */
renderKho=(f=>(...a)=>inPass(()=>f(...a)))(renderKho);renderPartners=(f=>(...a)=>inPass(()=>f(...a)))(renderPartners);renderReport=(f=>(...a)=>inPass(()=>f(...a)))(renderReport);
renderSlips=(f=>(...a)=>inPass(()=>f(...a)))(renderSlips);renderThuChi=(f=>(...a)=>inPass(()=>f(...a)))(renderThuChi);renderBan=(f=>(...a)=>inPass(()=>f(...a)))(renderBan);
