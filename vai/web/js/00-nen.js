const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
/* mã vải để so trùng: bỏ hoa thường, dấu, khoảng trắng, chấm, gạch (server/quyen.mjs dùng cùng cách, CR-009) */
const codeKey=s=>norm(s).replace(/[\s.\-_]+/g,'');
const money=n=>Math.round(+n||0).toLocaleString('vi-VN')+' đ';
const r2=n=>Math.round((+n||0)*100)/100;
/* số lượng: không có dấu chấm hàng nghìn, vì gõ 1.250 là 1,25 còn 1250 là 1250 (CR-022) */
const qf=n=>r2(n).toLocaleString('vi-VN',{maximumFractionDigits:2,useGrouping:false});
const UN={m:'m',kg:'kg',yd:'yard'};
const un=f=>UN[f?.unit]||'m';
const EPS=1e-6;
/* số thập phân kiểu Việt: 48,5 hoặc 48.5 */
function dec(v){let s=String(v??'').trim().replace(/\s/g,'');if(!s)return 0;
 if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'').replace(',','.');else if(s.includes(','))s=s.replace(',','.');
 const n=parseFloat(s);return isFinite(n)?n:0}
/* tiền: 85000, 85.000, 85k, 1,5tr, 1tr250k, 1,5 tỷ, 1.500.000,00; bỏ qua chữ đ và phần "/m" ở cuối (LT-007) */
function mon(v){let s=norm(v).replace(/\s/g,'').replace(/\/(m|met|kg|yd|yard|cay)$/,'').replace(/(vnd|d)$/,'');if(!s)return 0;let m=1;
 {const q=s.match(/^(-?)(\d+)(ty|ti|tr|trieu|m)(\d{1,3})(k|nghin|ngan|tr|trieu)?$/);if(q){const u=/^t[yi]/.test(q[3])?1e9:1e6,x=q[5]?(/^tr/.test(q[5])?1e6:1e3):u/10**q[4].length;return(q[1]?-1:1)*Math.round(+q[2]*u+ +q[4]*x)}}
 if(/^-?\d{1,3}(\.\d{3})+,\d{1,2}$|^-?\d{4,}[.,]\d{1,2}$/.test(s))return Math.round(dec(s));if(/^-?\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s))return Math.round(+s.replace(/,/g,''));
 if(/t[yi]$/.test(s)){m=1e9;s=s.slice(0,-2)}else if(/(tr|trieu|m)$/.test(s)){m=1e6;s=s.replace(/(trieu|tr|m)$/,'')}else if(/(k|nghin|ngan)$/.test(s)){m=1e3;s=s.replace(/(nghin|ngan|k)$/,'')}
 if(m===1e3&&/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');if(m>1)return Math.round(dec(s)*m);return +s.replace(/[^\d-]/g,'')||0}
/* danh sách cây: "50 48,5 52" hoặc "10x50" */
function lens(t){const out=[];let s=String(t||'').replace(/,\s+/g,' ').replace(/(\d+)\s*[xX×*]\s*(\d+(?:[.,]\d+)?)/g,(a,n,l)=>Array(Math.min(+n,500)).fill(l).join(' '));
 for(const x of s.split(/[\s;+/\n]+/)){if(!x)continue;const n=dec(x);if(n>0)out.push(r2(n))}return out}
const pad=n=>String(n).padStart(2,'0');
const when=t=>{const d=new Date(t||0);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const day=t=>{const d=new Date(t||0);return pad(d.getDate())+'/'+pad(d.getMonth()+1)};
const slipNo=(p,t)=>{const d=new Date(t);const no=p+String(d.getFullYear()).slice(2)+pad(d.getMonth()+1)+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());/* phiếu sửa giữ ngày gốc nên trùng cả số phiếu cũ vừa cất ở voids (CR-022) */const on=k=>(typeof MV!=='undefined'&&MV.some(m=>m.no===k))||(typeof VO!=='undefined'&&VO.some(v=>v.no===k));let k=no,i=1;while(on(k))k=no+'-'+(++i);return k};
const TYP={in:'Nhập vải',out:'Bán vải',ret:'Khách trả',adj:'Kiểm kho',rs:'Trả NCC',open:'Tồn đầu kỳ',tr:'Chuyển kho'};
const METHOD={cash:'Tiền mặt',transfer:'Chuyển khoản'};
const SROLE={ship:'Vận chuyển',comm:'Hoa hồng, cò',other:'Chi phí khác'};
const isOwe=k=>k==='supplier'||k==='service';
const LIQH0='96a03d1c2b876afcc4f1b989a66dfded975555383dd55c2c52be2ee8863fa4fb';
async function pinHash(v){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('kv:'+String(v).trim()));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function pinOk(v){if(!String(v||'').trim())return false;if(typeof window.claude?.pin==='function')return await window.claude.pin(v);try{return (await pinHash(v))===(SHOP.liqh||LIQH0)}catch{return false}}
const toast=(t,ms=2800)=>{const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',ms)};
const status=t=>$('#stat').textContent=t;
const SWC=['#2563eb','#0d9488','#7c3aed','#e11d48','#ea580c','#a16207','#0891b2','#475569','#db2777','#15803d'];
const swc=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return SWC[h%SWC.length]};

let db=null,user=null,me='',myName='',loaded=false;
/* ---------- phân quyền ---------- */
let isOwn=false,editor=false,full=true,myRole='',myUser='',MB={},ME_ST=null;
const RGR=[['Kho vải',[['k_edit','Thêm, sửa mẫu vải, kiểm kho'],['k_cost','Xem giá nhập, vốn, lãi']]],
 ['Nhập vải',[['n_in','Nhập vải từ NCC'],['n_ret','Nhận khách trả vải']]],
 ['Bán vải',[['b_out','Bán vải'],['b_price','Sửa giá bán, cho chiết khấu']]],
 ['Khách, công nợ',[['p_view','Xem khách, công nợ'],['p_edit','Thêm, sửa, xóa khách và NCC'],['p_pay','Thu tiền, trả tiền']]],
 ['Phiếu',[['d_view','Xem danh sách phiếu'],['d_cancel','Hủy phiếu']]],
 ['Chi phí, báo cáo, cài đặt',[['e_edit','Ghi chi phí (thuê, lương, vận chuyển…)'],['r_view','Xem báo cáo'],['r_all','Xem báo cáo tổng hợp mọi nơi'],['l_cong','Chấm công nhân viên'],['a_shop','Sửa thông tin cửa hàng']]]];
const RK=RGR.flatMap(g=>g[1].map(x=>x[0]));
/* quyền mẫu của từng vai nhân viên, giống MEMBER trong server/tai-khoan.mjs */
const ROLES={manager:['Quản lý',[]],accountant:['Kế toán',['k_cost','p_view','p_edit','p_pay','d_view','e_edit','r_view']],sales:['Bán hàng',['b_out','p_view','d_view']],stock:['Thủ kho',['k_edit','n_in','n_ret','d_view']],viewer:['Chỉ xem kho',[]],cutter:['Nhân viên cắt',[]],shipper:['Nhân viên giao',[]]};
/* vai chỉ nhận việc được giao (CR-019): không có quyền nào để tích */
const isWorker=r=>r==='shipper'||r==='cutter';
/* vai có quyền cố định, không có ô tích (CR-034) */
const isFixed=r=>isWorker(r)||r==='manager'||r==='viewer';
/* phần tài khoản: chủ shop, admin; quản lý thì không */
const canAcc=()=>full&&myRole!=='manager';
const TKR={admin:'Admin',owner:'Chủ shop',...Object.fromEntries(Object.entries(ROLES).map(([k,v])=>[k,v[0]]))};
const rOf=l=>Object.fromEntries(RK.map(k=>[k,l.includes(k)]));
let RT=rOf(RK);const R=k=>!!RT[k];
const viewOk=v=>({nhap:R('n_in')||R('n_ret'),ban:R('b_out'),khach:R('p_view')||R('e_edit')||R('r_view'),don:R('d_view'),baocao:R('r_view')||R('e_edit'),thuchi:R('p_pay')||R('e_edit'),nhanvien:canAcc()&&!!db,bangiao:RK.some(R)}[v]??true);
let F={},RL={},MV=[],PA={},PY=[],SHOP={},EX=[],COSTS={items:[]};
/* mã đang kinh doanh; mã đã dừng (off, CR-017) chỉ còn ở ⚙ Cài đặt và phiếu cũ */
const fabLive=()=>Object.keys(F).filter(id=>!F[id].off);
/* ---------- chi nhánh: mỗi nơi (cửa hàng chính, từng chi nhánh) có kho, phiếu, khách, công nợ, chi phí, tồn quỹ riêng; mẫu vải dùng chung.
   Dữ liệu gốc nằm ở RAW, các biến RL, MV, PA, PY, EX, H, FU, COSTS chỉ chứa phần của nơi đang xem (BR, '' = cửa hàng chính).
   Bản ghi mới tự gắn br của nơi đang xem; bản ghi cũ giữ nguyên br khi sửa. ---------- */
let BR='';try{BR=localStorage.getItem('kv_br')||''}catch{}
let BRS=[],dbRaw=null,FU=[];
/* DLV: đơn bàn giao (bảng deliv) của nơi đang xem. DVC: đơn đã giao đang mở để chốt, kho của màn đó hiện như trước khi đơn trừ. */
const RAW={RL:{},MV:[],PA:{},PY:[],EX:[],H:{},FU:[],DL:{},CJ:{},PO:{}};let DLV={},DVC='',EDC='';let COSTA={items:[]};
const brOf=x=>(x&&x.br)||'';
const inBr=x=>brOf(x)===BR;
const brName=id=>!id?'Cửa hàng chính':(BRS.find(b=>b.id===id)?.name||'Chi nhánh đã xóa');
const LOCS=()=>[{id:'',name:'Cửa hàng chính'},...BRS];
function scope(){const f=o=>{const r={};for(const k in o)if(inBr(o[k]))r[k]=o[k];return r};RL=f(RAW.RL);PA=f(RAW.PA);H=f(RAW.H);DLV=f(RAW.DL);
 if(DVC&&DLV[DVC]?.st==='sent'){for(const l of DLV[DVC].real||[])for(const c of l.cuts||[]){const r=RL[c.roll];if(r)RL[c.roll]={...r,left:r2(r.left+(+c.qty||0))}}delete DLV[DVC]}
 MV=RAW.MV.filter(m=>inBr(m)||(m.type==='tr'&&(m.to||'')===BR));PY=RAW.PY.filter(inBr);EX=RAW.EX.filter(inBr);FU=RAW.FU.filter(inBr);
 COSTS={...COSTA,items:(COSTA.items||[]).filter(inBr)};if(EDC)edLift(EDC)}
const SCOPED=new Set(['rolls','moves','partners','payments','expenses','holds','closings','funds','voids','deliv','porders']);
function rawGet(c,id){if(!id)return null;if(c==='rolls')return RAW.RL[id];if(c==='partners')return RAW.PA[id];if(c==='holds')return RAW.H[id];if(c==='closings')return CL[id];if(c==='voids')return voidOf(id);if(c==='deliv')return RAW.DL[id];if(c==='porders')return RAW.PO[id];const A={moves:RAW.MV,payments:RAW.PY,expenses:RAW.EX,funds:RAW.FU}[c];return A?A.find(x=>x.id===id):null}
function stamp(c,id,d){if(!SCOPED.has(c)||!d||typeof d!=='object'||('br' in d))return d;const ex=rawGet(c,id);if(ex)return ex.br?{...d,br:ex.br}:d;return BR?{...d,br:BR}:d}
/* on(c, id, data, promise): báo mỗi lệnh ghi (CR-023, phiếu lưu lỗi); data null khi xóa */
function scopeDb(raw,on){const fw=(t,o)=>new Proxy({},{get(_,k){if(o&&Object.prototype.hasOwnProperty.call(o,k))return o[k];const v=t[k];return typeof v==='function'?v.bind(t):v}});
 const ref=(r,c,id0)=>fw(r,{set:(d,...a)=>{const p=r.set(stamp(c,r.id||id0,d),...a);if(on)try{on(c,r.id||id0,d,p)}catch{}return p},delete:(...a)=>{const p=r.delete(...a);if(on)try{on(c,r.id||id0,null,p)}catch{}return p}});
 return fw(raw,{doc:p=>{const [c,id]=String(p).split('/');return ref(raw.doc(p),c,id)},collection:c=>{const C=raw.collection(c);return fw(C,{doc:(...a)=>ref(C.doc(...a),c,a[0])})}})}
/* thêm vào danh sách tạm sau khi lưu: nếu bản cập nhật từ máy chủ đã có thì thay, không thêm lần nữa (tránh cộng nợ 2 lần) */
const upd1=(A,x,front)=>{if(!x)return;const i=x.id?A.findIndex(z=>z.id===x.id):-1;if(i>=0)A[i]=x;else if(front)A.unshift(x);else A.push(x)};
