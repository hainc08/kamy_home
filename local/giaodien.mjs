/*
 * Giao diện mới (CR-062). Bật bằng KAMY_GD=moi, trang dev tự bật; không bật thì trang giống từng byte bản cũ.
 * Không sửa index.html: đổi màu gốc bằng GD_FIXES, phần còn lại là CSS (local/giaodien/*.css, nằm thẳng trong trang) và script kamy-khung.js, kamy-trangchu.js.
 * Mọi luật CSS mở đầu bằng .gd (lớp ở thẻ html). Hình và giá trị chuẩn: design/DESIGN.md, design/mockups.
 */
import fs from "node:fs";
import path from "node:path";

// Trang dev trên Hostinger (KAMY_ENV=production kèm KAMY_NOINDEX=1) mặc định bật, KAMY_GD=cu để tắt. Bản chính thức và máy cá nhân chỉ bật khi KAMY_GD=moi.
export const gdOn = (env) => { const v = String(env.KAMY_GD ?? "").trim(); return v ? v === "moi" : env.KAMY_ENV === "production" && env.KAMY_NOINDEX === "1"; };
export const GD_DIR = path.join(import.meta.dirname, "giaodien");
const CSS = ["nen.css", "khung.css", "trangchu.css", "kho.css", "man.css", "phieu.css", "tien.css", "sanxuat.css", "socai.css", "qr.css", "tim.css"].map((f) => path.join(GD_DIR, f));
const NGOAI = path.join(GD_DIR, "ngoai.css");
const VAI = ["nen.css", "khung.css", "man.css", "tien.css", "vai.css"].map((f) => path.join(GD_DIR, f));
export const GD_FILES = [...CSS, NGOAI, VAI.at(-1), path.join(GD_DIR, "icons.json")]; // tệp đổi thì trang dựng lại

const BO = [
  ["vietnamese", "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"],
  ["latin-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"],
  ["latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"],
];
const DAM = [400, 500, 600, 700];
export const GD_FONTS = new Set(DAM.flatMap((w) => BO.map(([b]) => `bvp-${w}-${b}.woff2`)));
const font = () => DAM.flatMap((w) => BO.map(([b, r]) => `@font-face{font-family:"Be Vietnam Pro";font-style:normal;font-weight:${w === 700 ? "700 900" : w};font-display:swap;src:url(/gd/font/bvp-${w}-${b}.woff2) format("woff2");unicode-range:${r}}`)).join("\n");

export const gdCss = () => font() + "\n" + CSS.filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n")).join("\n");

// Icon Lucide, ghép vào đầu script; script chèn sau mọi script khác của trang
export const gdIcon = () => `const ICON = ${fs.readFileSync(path.join(GD_DIR, "icons.json"), "utf8")};\n`;
export const GD_SCRIPT_CAT = '<script src="/kamy-khung.js"></script>\n<script src="/kamy-man.js"></script>\n'; // màn cắt riêng: không có menu, Trang chủ
export const GD_SCRIPT = '<script src="/kamy-khung.js"></script>\n<script src="/kamy-trangchu.js"></script>\n<script src="/kamy-lo.js"></script>\n<script src="/kamy-danhba.js"></script>\n<script src="/kamy-trangcn.js"></script>\n<script src="/kamy-qr.js"></script>\n<script src="/kamy-tim.js"></script>\n<script src="/kamy-socai.js"></script>\n<script src="/kamy-man.js"></script>\n';
// Doanh thu trong khoảng thời gian, đúng cách tính biến rev của renderReport trong app (kể cả bán thanh lý). server.mjs ghép vào đầu kamy-trangchu.js nên không dùng gì bên ngoài.
export function revOf(moves, from, to, mprod = []) {
  let r = 0; const trong = (x) => (x.at || 0) >= from && (x.at || 0) <= to;
  for (const m of moves) {
    const d = m.type === "out" && m.reason !== "other" ? 1 : m.type === "ret" ? -1 : 0; if (!d || !trong(m)) continue;
    for (const l of m.lines || []) r += d * (+l.qty || 0) * (+l.unit || 0);
  }
  for (const d of mprod) if (d.op === "dmg" && trong(d)) r += +d.total || 0;
  return r;
}

// Thay chuỗi trên trang đã qua HTML_FIXES, splitEdit. Mỗi chuỗi phải khớp đúng một lần.
export const GD_FIXES = {
  // Màu gốc của app trỏ sang bộ màu mới; bỏ light-dark() vì iOS 16 không hiểu
  mau_nen: [
    ['<html lang="vi"><head>', '<html lang="vi" class="gd"><head>'],
    ['<meta name="theme-color" content="#ffffff">', '<meta name="theme-color" content="#12233d">'],
    [":root{color-scheme:light;--bg:light-dark(#ffffff,#121212);--ink:light-dark(#161616,#f1f1f1);--mut:light-dark(#6b6b6b,#a5a5a5);--soft:light-dark(#f4f1ef,#1d1d1d);--line:light-dark(#e4dfdb,#2e2e2e);--ac:#d81b60;--acs:light-dark(#fde7ef,#3a1424);--ok:light-dark(#1b7a45,#4cc283);--bad:light-dark(#c62828,#ff6b6b);--warn:light-dark(#fff3cd,#3b3216)}",
      ":root{color-scheme:light;--bg:#ffffff;--ink:#14181f;--mut:#525b68;--soft:#f3f5f8;--line:#dbe0e7;--ac:#1a56b8;--acs:#e9f0fc;--ok:#176637;--bad:#b3261e;--warn:#fdf0d7}"],
    [".ln.err{border-color:var(--bad);background:light-dark(#fdecea,#3a1818)}", ".ln.err{border-color:var(--bad);background:#fce8e6}"],
    [".ct tr.err td{background:light-dark(#fdecea,#3a1818)}", ".ct tr.err td{background:#fce8e6}"],
  ],
  // Font tự phục vụ, không gọi ra ngoài
  phong_chu: [
    ['<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', ""],
    ['<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;700;800&display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'">\n', ""],
  ],
  // Cài đặt, Màu giao diện: đổi màu mặc định; shop đã chọn màu riêng thì giữ
  mau_mac_dinh: [
    ["const THEMES=[['','Hồng (mặc định)','#d81b60'],", "const THEMES=[['','Xanh chàm (mặc định)','#1a56b8'],['#d81b60','Hồng'],"],
    ["setProperty('--ac',d.theme||'#d81b60')", "setProperty('--ac',d.theme||'#1a56b8')"],
  ],
  // Cửa đọc cho kamy-khung.js, kamy-trangchu.js: toàn bộ script app nằm trong một khối { }. Số liệu gọi đúng hàm của app, không tính lại.
  cua_doc: [
    ["window.salAI=salAI;window.KPTN=", `window.KPGD={db:{ok:k=>k==='cong'?!!R('m_pay'):!myBr()&&khOk(k),get me(){return me},get PA(){return PA},get MV(){return MV},get PY(){return PY},get BRS(){return BRS},get BM(){return BM},get BPY(){return BPY},get MSUP(){return MSUP},get MMV(){return MMV},get MSPAY(){return MSPAY},get MU(){return MU},get MP(){return MP},get MPY(){return MPY},get luong(){return SORD},tenCd:k=>STG[k]||'',brLoad:()=>brLoad(),balance:i=>balance(i),brBal:(b,i)=>brBal(b,i),owe:i=>supStat(i).owe,mOwe:i=>mOwe(i),hold:u=>mSum(MH[u]),moMa:c=>openProduct(c),moKhach:i=>openPartner(i),moKhachCn:(b,i)=>brPartner(b,i),moCn:i=>brView(i),moNcc:i=>supView(i),moXuong:i=>mUnitView(i)},lo:{ed:()=>R('m_edit'),done:()=>R('m_done'),when:t=>when(t),units:st=>mUnits(st),hold:u=>Math.max(0,mSum(MH[u])),navMark:(f,a)=>navMark(f,a),sheet:x=>sheet(x),close:()=>close(),toast:(...a)=>toast(...a),trkUnit:u=>trkUnit(u),them:st=>mUnitForm(null,st),
dst:(st,codes)=>{const o={codes:PRD.codes,dst:PRD.dst,all:PRD.kpCdAll};PRD.codes=codes;PRD.dst=[];PRD.kpCdAll=false;try{return mDstOf(st)}finally{PRD.codes=o.codes;PRD.dst=o.dst;PRD.kpCdAll=o.all}},
giao:async o=>{if(!R('m_edit')||o.tab==='ht'&&!R('m_done'))return toast('Bạn chưa được cấp quyền mục này');if(!await leaveOk('Chuyển trang'))return;try{close()}catch{}show('phieu');setType('prod');mReset();PRD.tab=o.tab;PRD.op='out';PRD.src=o.src;PRD.dst=o.dst?[o.dst]:[];PRD.loc=o.codes||null;if(o.dst)for(const k in o.q||{}){const i=k.lastIndexOf('|'),c=k.slice(0,i),m=k.slice(i+1),n=Math.min(o.q[k],Math.max(0,+((MH[o.src]||{})[c]||{})[m]||0));if(n>0)PRD.q[k+'|'+o.dst]=String(n)}renderProd();const h=$('#v-phieu>h2');if(h)h.textContent=mOpLab(o.tab,'out');scrollTo(0,0)}},get MMV(){return MMV},get MATS(){return MATS},get MU(){return MU},get PA(){return PA},get CO(){slLoad();return CO},mCut:()=>mSum(MH.CUT),flow:()=>SFLOW(),cdTen:k=>cstNm(k),cdRieng:k=>cstIs(k),trk:st=>trkView(st),coList:()=>coList(),cutView:()=>cutView(),nhapTP:async()=>{if(!R('m_edit'))return trkView('ht');const us=mUnits('ht').filter(([u])=>mSum(MH[u])>0);if(us.length&&window.kpLo)return us.length===1?kpLo.noi(us[0][0]):kpLo.cd('ht');if(!await leaveOk('Chuyển trang'))return;try{close()}catch{}show('phieu');setType('prod');mReset();PRD.tab='ht';PRD.op='out';renderProd();const h=$('#v-phieu>h2');if(h)h.textContent=mOpLab('ht','out');scrollTo(0,0)},navs:()=>NAVS.length,kf:()=>KF,xoaTim:()=>{KF='';$('#q').value='';renderKho()},boLoc:()=>{KF='';renderKho()},cmd:t=>isCmd(t),get pv(){return pv},get MV(){return MV},get P(){return P},get PK(){return PK},get MP(){return MP},hong:()=>canType('out')||R('m_edit')?Object.values(dmgPool()).reduce((a,q)=>a+Math.max(0,q),0):0,soKhachNo:()=>pv.partners?rcvRows().filter(r=>r.parts.some(x=>x[1]>0)).length:0,fabLow:()=>fabLow(),get loaded(){return loaded},R:k=>R(k),total:p=>total(p),money:v=>money(v),mTot:()=>mTot(),cut:()=>mSum(MH.CUT),fabL:()=>fabL(),fabCan:()=>fabCan(),
quy:()=>R('y_fund')&&R('i_view')&&R('r_profit')&&pv.reports&&pv.partners?tqData(Date.now()).all:null,moQuy:()=>tqView(),
khachNo:()=>!pv.partners?null:Object.values(BRS).some(b=>b.status!=='deleted')?rcvTotal():Object.keys(PA).reduce((a,id)=>a+(PA[id].kind==='customer'?Math.max(0,balance(id)):0),0),moKhachNo:()=>recvAll(),
shopNo:()=>R('m_pay')||INV_FULL&&R('i_view')?debtTotal():null,moShopNo:()=>debtAll()};window.salAI=salAI;window.KPTN=`],
    ["function renderKho(){try{$('#tov').hidden=", "function renderKho(){try{window.kpGd?.veKho()}catch{}try{$('#tov').hidden="],
  ],
  // Sổ công nợ dạng bảng (kamy-socai.js, CR-070): chạy sau khi app vẽ xong màn, đưa đúng dữ liệu app dùng để tính nợ
  so_cai: [
    ["try{uvMore(id)}catch{}return r}}", "try{uvMore(id)}catch{}window.kpSo?.xuong({id,docs:MP,pays:MPY.filter(y=>y.unit===id),paid:mPaid(id),nd:ndOf('mu',id),xn:xnL('mu',id),pay:R('m_pay')});return r}}"],
    ["pdfBtn('Công nợ',()=>partnerPdf(),", "window.kpSo?.khach({id,cust,tab,ms,ys,sgn,amt,loai:TYPES,loc:inR,dau:(cust?1:-1)*paNd(id),dauAt:p.ndAt,xn:xnL('pa',id),ten:y=>PAYLAB[payKind(y)],noi:b=>brName(b),ban:window.kpBv&&cust?kpBv.cua(id):[]});pdfBtn('Công nợ',()=>partnerPdf(),"],
    ["pdfBtn('Cong no NCC '+s.name,", "window.kpSo?.ncc({id,amt:mvAmt,mua:B,tra:MMV.filter(x=>x.xr&&x.xr.kind==='ret'&&x.xr.sup===id),pays:P,mats:MATS,sup:mvSup,paid:bPaid,goc:x=>window.kpTg?kpTg.gross(x):'',dau:ndOf('sup',id),dauAt:s.ndAt,xn:xnL('sup',id)});pdfBtn('Cong no NCC '+s.name,"],
    ["pdfBtn('Cong no '+p.name+' '+brName(id),", "window.kpSo?.chiNhanh({br:id,id:pid,ms:BM.filter(m=>m.br===id&&m.partner===pid&&m.status!=='deleted'),ys:BPY.filter(y=>y.br===id&&y.partner===pid&&y.status!=='deleted'),amt:bAmt,loai:BRSH,loc:x=>(x.at||0)>=f&&(x.at||0)<=t,dau:p.ndBr===id?Math.round(+p.nd||0):0,dauAt:p.ndAt,xn:xnL('pa',pid,id),xoa:R('y_del')});pdfBtn('Cong no '+p.name+' '+brName(id),"],
  ],
  // Sửa ngay trên bảng công nợ khách, NCC (kamy-bangsua.js, CR-082): mỗi phiếu lưu bằng đúng hàm sửa phiếu của app, không viết lại luật tồn, giá vốn.
  // matSaveEdit nhận b.kpIm: không hỏi lại, không đóng khung, trả true khi lưu xong.
  sua_so: [
    ["if(!await ask(`Lưu thay đổi phiếu ${ono(x.id)}?", "if(!b.kpIm&&!await ask(`Lưu thay đổi phiếu ${ono(x.id)}?"],
    ["await matReprice([...(x.lines||[]).map(l=>l.mat),...ls.map(l=>l.mat)],before,MMV,snap);sheetDirty=false;close();", "await matReprice([...(x.lines||[]).map(l=>l.mat),...ls.map(l=>l.mat)],before,MMV,snap);if(b.kpIm){invSoon();return true}sheetDirty=false;close();"],
    ["window.KPGD={db:{", `window.KPSS={set dirty(v){sheetDirty=v},toast:(...a)=>toast(...a),loi:e=>writeErr(e),sua:k=>!!R(k),moKhach:(i,t)=>openPartner(i,t),moNcc:i=>supView(i),moKhachCn:(b,i)=>brPartner(b,i,true),moNvl:x=>matEdit(x),
khoaPy:()=>R('k_pay')&&perm.partners?'':'Bạn chưa có quyền sửa',
moi:(m,L)=>{const x=L.find(y=>y.id===m.id),k=y=>JSON.stringify([y?.status||'',y?.partner||'',y?.lines,y?.paid??null,y?.amount??null]);if(x&&k(x)===k(m))return x;toast('Phiếu này vừa đổi ở máy khác. Mở lại bảng rồi sửa.',6000);return null},
pays:(L,m,k)=>{const Y=L.filter(y=>y[k]===m.id&&y.status!=='deleted'),dir=m.type==='out'||m.type==='rets'?'in':'out';return {Y,ok:Y.every(y=>y.dir===dir&&y.method===Y[0].method&&(y.partner||'')===(m.partner||'')&&!y.cny)}},
khoaMv:m=>{const f=()=>editOrder(m.id);if(m.reason==='prod')return {t:'Hàng từ khu sản xuất'};if(m.toBr)return {t:'Phiếu nhập cho chi nhánh'};if(!['in','out','ret','rets'].includes(m.type)||!canType(m.type)||!R('o_edit')||!(full||m.by===me))return {t:'Bạn chưa có quyền sửa phiếu này'};
 if(m.fx)return {t:'Phiếu bằng tệ',sua:f};if(m.disc)return {t:'Đơn có giảm giá',sua:f};if((m.lines||[]).some(l=>l.tang))return {t:'Phiếu có hàng tặng',sua:f};if(!KPSS.pays(PY,m,'move').ok)return {t:'Trả bằng nhiều cách',sua:f};if((m.lines||[]).some(l=>!(P[l.code]?.colors||[]).includes(l.color)))return {t:'Mã, màu đã đổi',sua:f};return null},
luuMv:async(m0,L,paid,kho)=>{const m=KPSS.moi(m0,MV);if(!m)return false;const Y=KPSS.pays(PY,m,'move').Y,C={edit:m,type:m.type,reason:m.reason||'store',partner:m.partner||'',pname:'',restock:m.restock!==false,note:m.note||'',method:Y[0]?.method||'cash',paid:paid===undefined?Y.reduce((a,y)=>a+(+y.amount||0),0):paid,paidTouched:true,fx:{},kho};
 if(C.type==='out'&&kho!=='a'){const w=validate(C.type,L,m,C.restock).filter(isW);if(w.length&&!await ask('<b>Bán vượt số lượng tồn kho:</b><br>'+w.map(x=>esc(x.slice(2))).join('<br>')+'<br><br>Kho sẽ bị âm. Vẫn lưu?','Vẫn lưu','⚠ Cảnh báo bán âm kho'))return false}return !!await apply(C,L)},
khoaBm:m=>{const f=()=>brDoc(m.id);if(!R('o_edit')||!(canType('out')||canType('in')))return {t:'Bạn chưa có quyền sửa phiếu này'};if(m.disc)return {t:'Đơn có giảm giá',sua:f};if((m.lines||[]).some(l=>l.tang))return {t:'Phiếu có hàng tặng',sua:f};if(!KPSS.pays(BPY,m,'bmove').ok)return {t:'Trả bằng nhiều cách',sua:f};const S=new Set((m.lines||[]).map(l=>l.code+'|'+K(l.color,l.size)));if(S.size!==(m.lines||[]).length||(m.lines||[]).some(l=>!P[l.code]))return {t:'Mã, màu đã đổi',sua:f};return null},
luuBm:async(m0,L0,paid,kho)=>{const m=KPSS.moi(m0,BM);if(!m)return false;const g=BS,Y=KPSS.pays(BPY,m,'bmove').Y,k=l=>l.code+'|'+K(l.color,l.size),gia={};
 BS={br:m.br,type:m.type,partner:m.partner||'',q:{},pr:{},codes:[],paid:'',method:Y[0]?.method||'cash',note:m.note||'',dest:'dmg',unit:'',restock:m.restock!==false,edit:m.id,from:'',sup:'',supName:'',kho};
 for(const l of L0){if(!BS.codes.includes(l.code))BS.codes.push(l.code);(BS.q[l.code]=BS.q[l.code]||{})[K(l.color,l.size)]=l.qty;gia[k(l)]=l.unit}
 try{const L=bsLines().map(l=>({...l,unit:gia[k(l)]??l.unit}));if(!window.kpBsStop||kpBsStop(m.type,L))return false;if(m.type==='out'&&kho!=='a'){const s=zShort(L,brSrcStock(),m);if(s.length&&!await ask('<b>Bán vượt tồn chi nhánh:</b><br>'+s.map(esc).join('<br>')+'<br><br>Tồn sẽ bị âm. Vẫn lưu?','Vẫn lưu','⚠ Cảnh báo bán âm kho'))return false}
  return !!await brCommit(L,paid===undefined?Y.reduce((a,y)=>a+(+y.amount||0),0):paid)}finally{BS=g}},
luuNvl:async(x0,R_,paid,vai)=>{const x=KPSS.moi(x0,MMV);if(!x)return false;const doc={note:x.note||'',at:x.at,supplier:x.supplier||'',...(x.supId?{supId:x.supId}:{}),...(paid===undefined?{}:{paid})};let ls;
 if(vai){const l=x.lines[0],p=R_[0].gia,f=x.fab,vnd=Math.round((f.nk?+l.qty:+f.q)*p),T=vnd+(+f.ship||0);if(!(p>0))return toast('Chưa nhập đơn giá'),false;ls=[{...l,price:T/l.qty,...(l.bq?{bp:T/l.bq}:{})}];doc.fab={...f,cny:p,vnd,total:T}}
 else{if(R_.some(r=>!(r.gia>0)))return toast('Chưa nhập đơn giá'),false;ls=R_.map(r=>{const l=r.goc;if(!r.doi)return l;const per=l.bq?l.qty/l.bq:1;return {...l,qty:Math.round(r.q*per*1e6)/1e6,price:r.gia/per,...(l.bq?{bq:r.q,bp:r.gia}:{})}})}
 const D={},BP={};for(const l of ls){D[l.mat]=(D[l.mat]||0)+l.qty;BP[l.mat]=(BP[l.mat]||0)+l.qty*l.price}return !!await matSaveEdit(x,ls,D,BP,doc,{kpIm:1})},
luuTien:async(c,y0,v)=>{const y=KPSS.moi(y0,{payments:PY,msupay:MSPAY,bpays:BPY}[c]);if(!y)return false;try{await db.doc(c+'/'+y.id).update({amount:v,editedAt:Date.now(),editedBy:me||'',editedByName:myNm()});return true}catch(e){toast(writeErr(e),6000);return false}}};window.KPGD={db:{`],
  ],
  // Dòng đơn hàng: tách từng phần để máy tính xếp thành cột, điện thoại xếp hai dòng (phieu.css). Chữ và số giữ nguyên.
  don_hang: [
    ["$('#dlist').innerHTML=L.slice(0,300)", `$('#dlist').innerHTML=(L.length?'<div class="gddh nopdf" aria-hidden="true"><span>Ngày giờ</span><span>Loại</span><span>Khách / NCC</span><span>Sản phẩm</span><span>'+(money_?'Tiền hàng':'')+'</span><span>'+(money_?'Thanh toán':'')+'</span></div>':'')+L.slice(0,300)`],
    ['return `<div class="pr" data-ord="${esc(m.id)}"><div><div class="nm"><span class="${m.type===\'in\'||m.type===\'ret\'?\'in-t\':m.type===\'adj\'?\'\':\'out-t\'}">${TYPES[m.type]||m.type}</span>${m.partner?\' · \'+esc(PA[m.partner]?.name||\'(đã xóa)\'):m.type===\'out\'?\' · khách lẻ\':\'\'}</div>',
     'return `<div class="pr gddon${m.partner||m.type===\'out\'?\'\':\' kt\'}" data-ord="${esc(m.id)}"><div><div class="nm"><span class="gdl ${m.type===\'in\'||m.type===\'ret\'?\'in-t\':m.type===\'adj\'?\'\':\'out-t\'}">${TYPES[m.type]||m.type}</span>${m.partner||m.type===\'out\'?\'<span class="gdph"> · </span><span class="gdn">\'+(m.partner?esc(PA[m.partner]?.name||\'(đã xóa)\'):\'khách lẻ\')+\'</span>\':\'\'}</div>'],
    ['<div class="sb">${when(m.at)} · ${n} sp</div></div>\n  <div class="bl">${money_&&a?', '<div class="sb"><span class="gdt">${when(m.at)}</span><span class="gdph"> · </span><span class="gds">${n}<i> sp</i></span></div></div>\n  <div class="bl">${money_&&a?'],
    ["${owe>0?'<span class=\"pos\">còn nợ '+money(owe)+'</span>'+(owe<a-pd?' (đã trả thêm sau)':''):(pd||a-pd>0)?'đã trả đủ':''}</small>`:''}</div></div>`}).join('')||'<div class=\"empty\">Không có đơn nào.</div>'",
     "${owe>0?'<span class=\"gdtt no\"><span class=\"pos\">còn nợ '+money(owe)+'</span></span>'+(owe<a-pd?'<span class=\"gdts\"> (đã trả thêm sau)</span>':''):(pd||a-pd>0)?'<span class=\"gdtt\"><span>đã trả đủ</span></span>':''}</small>`:''}</div></div>`}).join('')||'<div class=\"empty\">Không có đơn nào.</div>'"],
  ],
  // Chỉ đường từng bước, lệnh AI: phần đang ở chế độ kia thì chuyển sang trước
  chi_duong: [
    ["if(cur()!==g)return false;await W(250);continue}", "if(cur()!==g)return false;if(g==='kho'&&go.length===1)window.kpGd?.mode('kho');await W(250);continue}"], // bài chỉ về màn Kho: ô gõ mã, danh sách mã
    ["const e=await waitVis(g,4000);if(!e)return false;e.click();", "const e=window.kpGd?.reveal(g)||await waitVis(g,4000);if(!e)return false;e.click();"],
    ["const e=pickAny(s);if(e)return e;await W(120)", "const e=pickAny(s)||window.kpGd?.coc?.(s,1);if(e)return e;await W(120)"],
    ["if(vis(e)&&!covered(e))return e}catch{}return null};", "if(vis(e)&&!covered(e))return e}catch{}const o=window.kpGd?.coc?.(s);return o&&!covered(o)?o:null};"],
    ["SCR.tq.apply(r.filter||{});$('#tonw').scrollIntoView", "SCR.tq.apply(r.filter||{});window.kpGd?.reveal('#tonw');$('#tonw').scrollIntoView"],
    ["SCR.tq.apply(fl);return {el:$('#tonw')", "SCR.tq.apply(fl);window.kpGd?.reveal('#tonw');return {el:$('#tonw')"],
  ],
};
// Màu viết thẳng trong app và script đổi về bảng màu của DESIGN.md: đỏ, vàng, xanh lá là trạng thái, màu khác về xanh chàm, xám về bộ xám.
// Chỉ đổi mã màu #rrggbb và bo góc trên 8px. Giữ dòng THEMES (màu shop chọn), màu hãng khác, và mã màu dùng để so (#d81b60).
const GIU = new Set(["#d81b60", "#ea4335", "#0068ff", "#1877f2", "#107c41", "#0f9d58", "#8e24aa", "#1e88e5", "#43a047", "#6d4c41", "#c0ca33", "#3949ab", "#f4511e", "#00897b"]);
export function mauMoi(hex) {
  const h = hex.toLowerCase(); if (GIU.has(h)) return hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m, l = (M + m) / 2;
  if (h === "#ffffff") return hex;
  const s = c ? c / (1 - Math.abs(2 * l - 1)) : 0, xam = c < 0.02 || (s < 0.5 && c < 0.17);
  if (xam) return l < 0.27 ? "#14181f" : l < 0.6 ? "#525b68" : l < 0.78 ? "#7a8494" : l < 0.93 ? "#dbe0e7" : "#f3f5f8";
  const o = M === r ? ((g - b) / c + 6) % 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4, H = o * 60;
  const [dam, nhat] = H < 14 || H > 344 ? ["#b3261e", "#fce8e6"] : H < 66 ? ["#7f4b00", "#fdf0d7"] : H < 166 ? ["#176637", "#e4f3ea"] : ["#1a56b8", "#e9f0fc"];
  return l > 0.92 ? nhat : l > 0.74 ? "#dbe0e7" : dam;
}
// Màu nhấn trong khai báo CSS đi theo màu shop chọn (--ac, --acs); cửa sổ in riêng không có biến thì lấy màu mặc định.
const NHAN = /((?:color|background|border(?:-[a-z]+)*|fill|stroke|outline|box-shadow|--hc)\s*:[^:;}"'`<>${]*?)(#1a56b8|#e9f0fc)(?![0-9a-z])/g, nhan = (s) => s.replace(NHAN, (m, a, c) => `${a}var(--${c === "#1a56b8" ? "ac" : "acs"},${c})`);
export const gdMau = (s) => s.split("\n").map((d) => (d.startsWith("const THEMES=") ? d : nhan(d.replace(/#[0-9a-f]{6}(?![0-9a-z_-])/gi, mauMoi)).replace(/border-radius:([^;}"'`<$]+)/g, (m, v) => "border-radius:" + v.replace(/\b(\d+(?:\.\d+)?)px/g, (x, n) => (+n > 8 ? "8px" : x))))).join("\n");
// Chỗ nối của kamy-vaikhung.js trong app Bán vải: hỏi trước khi bỏ phần nhập dở, hướng dẫn từng bước chỉ được nút đã gom. Mỗi chuỗi phải khớp đúng một lần.
export const VAI_NOI = [
  ["let sheetDirty=false;", "let sheetDirty=false;window.KVGD={dirty:()=>$('#ov').classList.contains('on')&&(sheetDirty||TSTK.some(x=>x.dirty)),ask,bo:()=>{sheetDirty=false;TSTK=[];TOOL=false},nhap:v=>doiNhap(v,'n'),po:()=>poList()};"],
  ["if(r.width||r.height)return el}}return null}", "if(r.width||r.height)return el}}const o=window.kpGd?.coc?.(sel);return o&&ovOn===!!o.closest('#ov')?o:null}"],
  ["if(el.contains(tg)&&!tg.matches(", "if(el.contains(tg)&&!el.classList.contains('gdvk')&&!tg.matches("],
];
const noi = (s) => { for (const [a, b] of VAI_NOI) { if (s.split(a).length !== 2) throw new Error("Bán vải: không khớp chuỗi " + a); s = s.replace(a, () => b); } return s; };
// Phần Bán vải (/vai/): đổi lúc phục vụ, tệp trong vai/web giữ nguyên. Nhớ kết quả theo nội dung để không dựng lại mỗi lượt mở.
const hong = (s) => gdMau(s.replace(/#d81b60/gi, "#1a56b8")), nho = new Map();
const mot = (k, s, f) => { const x = nho.get(k); if (x?.s === s) return x.r; const r = f(s); nho.set(k, { s, r }); return r; };
export const gdVai = {
  css: (s) => mot("css", s, hong), js: (s) => mot("js", s, (x) => hong(noi(x))),
  html: (s) => hong(s).replace(/<link [^>]*fonts\.g[^>]*>/g, "").replace("<html ", '<html class="gd gdv" ').replace("</head>", () => `<style id="gdcss">\n${font()}\n${VAI.map((f) => fs.readFileSync(f, "utf8")).join("\n")}</style>\n</head>`)
    .replace(/<\/body>(?![\s\S]*<\/body>)/, () => '<script src="/kamy-vaikhung.js"></script>\n<script src="/kamy-man.js"></script>\n</body>'),
};
// Trang ngoài app (đăng nhập, trang việc): thêm lớp gd, phông chữ, ngoai.css; emoji trong trang việc thành icon lúc vẽ.
const BT = { "📞": "phone", "📍": "map-pin", "🏬": "store", "🏪": "store", "👤": "users", "🚚": "truck", "🔍": "search", "📋": "clipboard-list", "✂": "scissors", "📱": "", "＋": "plus" };
const btScript = () => {
  const I = JSON.parse(fs.readFileSync(path.join(GD_DIR, "icons.json"), "utf8")), B = Object.fromEntries(Object.entries(BT).map(([e, n]) => [e, n && I[n] ? I[n] : ""]));
  return `<script>(function(){var B=${JSON.stringify(B).replace(/</g, "\\u003c")},R=new RegExp("("+Object.keys(B).join("|")+")\\uFE0F?\\\\s*","u");
function q(g){var w=document.createTreeWalker(g,NodeFilter.SHOW_TEXT),L=[],n;while(n=w.nextNode())if(R.test(n.data)&&!n.parentElement.closest("script,style,textarea,select"))L.push(n);
L.forEach(function(n){for(var m;m=R.exec(n.data);){var s=n.splitText(m.index+m[0].length);n.data=n.data.slice(0,m.index);if(B[m[1]]){var t=document.createElement("template");t.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+B[m[1]]+"</svg>";s.before(t.content)}n=s}})}
q(document.body);new MutationObserver(function(M){M.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1&&n.isConnected)q(n)})})}).observe(document.body,{childList:true,subtree:true})})()</script>`;
};
export const gdTrang = (html, viec = false) => gdMau(html.replace(/#d81b60|#b3124c/g, "#1a56b8")).replace("<html ", '<html class="gd" ').replace("</head>", () => `<meta name="theme-color" content="#12233d">\n<style>\n${font()}\n${fs.readFileSync(NGOAI, "utf8")}</style>\n</head>`).replace("</body>", () => (viec ? btScript() : "") + "</body>");
export const GD_404 = '<!DOCTYPE html>\n<html lang="vi" data-kp-page="login">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KAMY – không tìm thấy trang</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px;font-size:16px;line-height:1.5}form{display:grid;background:#fff}h1{margin:0}</style></head>\n<body><form class="k404"><h1>kamyhome</h1><p>Đường dẫn sai hoặc trang đã được chuyển đi.</p><a class="nut" href="/">Về Trang chủ</a></form></body></html>';
export function gdFixed(html) {
  for (const [nhom, pairs] of Object.entries(GD_FIXES)) for (const [a, b] of pairs) {
    const n = html.split(a).length - 1;
    if (n !== 1) throw new Error(`Giao diện mới, nhóm ${nhom}: chuỗi "${a.slice(0, 60)}" khớp ${n} lần, cần đúng 1`);
    html = html.replace(a, () => b);
  }
  return gdMau(html);
}
