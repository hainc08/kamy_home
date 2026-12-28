/* ================= XUẤT FILE PDF, EXCEL ================= */
let DL=null;
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'file';
const fdate=t=>{const d=new Date(t||Date.now());return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()};
const fstamp=()=>{const d=new Date();return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())};
let pdfP=null;const pdfLibs=()=>pdfP||(pdfP=Promise.all([loadJs('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]).catch(e=>{pdfP=null;throw e}));
/* spec: {file,title,sub,info:[[k,v]],sections:[{h,cols:[{t,ty:'money'|'qty'|'int'|'',w}],rows:[[...]],foot:[...]}],totals:[[k,v,big]],note,sign:[a,b],foot} */
const cellTxt=(v,ty)=>v==null||v===''?'':ty==='money'?(typeof v==='number'?Math.round(v).toLocaleString('vi-VN'):v):ty==='qty'?(typeof v==='number'?qf(v):v):String(v);
function specHTML(S){const sh=SHOP.name||'Kamy vải',_=tl(S.lang);
 return `<div class="pd"${S.fs&&S.fs!==1?` style="width:${Math.round(794/S.fs)}px"`:''}><div class="pd-h"><div><div class="pd-shop">${esc(sh)}</div><div class="pd-c">${esc([SHOP.addr,SHOP.phone?_('ĐT')+': '+SHOP.phone:''].filter(Boolean).join(' · '))}</div></div><div class="pd-r"><div class="pd-t">${esc(S.title)}</div>${S.sub?`<div class="pd-c">${esc(S.sub)}</div>`:''}</div></div>
 ${S.info&&S.info.length?`<table class="pd-i">${S.info.map(([k,v])=>`<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>`:''}
 ${(S.sections||[]).map(sc=>`${sc.h?`<div class="pd-sh">${esc(sc.h)}</div>`:''}<table class="pd-tb"><thead><tr>${sc.cols.map(c=>`<th class="${c.ty?'r':''}">${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${sc.rows.map(r=>`<tr>${r.map((v,i)=>`<td class="${sc.cols[i].ty?'r':''}">${esc(cellTxt(v,sc.cols[i].ty))}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${sc.cols.length}" class="pd-e">Không có dữ liệu</td></tr>`}</tbody>${sc.foot?`<tfoot><tr>${sc.foot.map((v,i)=>`<td class="${sc.cols[i].ty?'r':''}">${esc(cellTxt(v,sc.cols[i].ty))}</td>`).join('')}</tr></tfoot>`:''}</table>`).join('')}
 ${S.totals&&S.totals.length?`<table class="pd-s">${S.totals.map(([k,v,big])=>`<tr class="${big?'big':''}"><td>${esc(k)}</td><td>${esc(typeof v==='number'?mL(S.lang,v):v)}</td></tr>`).join('')}</table>`:''}
 ${S.note?`<div class="pd-n">Ghi chú: ${esc(S.note)}</div>`:''}
 ${S.sign?`<div class="pd-g">${S.sign.map(x=>`<div><b>${esc(x)}</b><span>${_('(ký, ghi rõ họ tên)')}</span></div>`).join('')}</div>`:''}
 ${S.foot?`<div class="pd-f">${esc(S.foot)}</div>`:''}
 <div class="pd-z">${_('Xuất từ Kamy vải lúc')} ${esc(when(Date.now()))}${myName?' · '+esc(myName):''}</div></div>`}
async function toPDF(S){await pdfLibs();const W=794;const host=document.createElement('div');host.className='pdhost';host.innerHTML=specHTML(S);document.body.appendChild(host);
 try{try{await document.fonts?.ready}catch{}
  const el=host.firstElementChild,sc=2*(S.fs||1);const cv=await window.html2canvas(el,{scale:sc,backgroundColor:'#ffffff',useCORS:true,logging:false,windowWidth:W});
  const top=el.getBoundingClientRect().top;const brk=[...el.querySelectorAll('tr,.pd-sh,.pd-s,.pd-g,.pd-n,.pd-i,.pd-h,.pd-f,.pd-z')].map(x=>Math.round((x.getBoundingClientRect().bottom-top)*sc)).sort((a,b)=>a-b);
  const pageH=Math.floor(cv.width*297/210)-60*sc,H=cv.height;const cuts=[0];let y=0;
  while(H-y>pageH){let c=0;for(const b of brk)if(b>y+40&&b<=y+pageH)c=b;if(!c)c=y+pageH;cuts.push(c);y=c}cuts.push(H);
  const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'pt',format:'a4',compress:true});const pw=pdf.internal.pageSize.getWidth(),k=pw/cv.width,N=cuts.length-1;
  for(let i=0;i<N;i++){const y0=cuts[i],h=cuts[i+1]-y0;const pc=document.createElement('canvas');pc.width=cv.width;pc.height=h;const cx=pc.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,pc.width,h);cx.drawImage(cv,0,y0,cv.width,h,0,0,cv.width,h);
   if(i)pdf.addPage();pdf.addImage(pc.toDataURL('image/jpeg',.9),'JPEG',0,i?24:0,pw,h*k);if(N>1){pdf.setFontSize(8);pdf.setTextColor(140);pdf.text((S.lang==='zh'?'':tl(S.lang)('Trang')+' ')+(i+1)+'/'+N+(S.lang==='zh'?' '+tl(S.lang)('Trang'):''),pw-60,pdf.internal.pageSize.getHeight()-14)}}
  return pdf.output('blob')}finally{host.remove()}}
async function toXLSX(S){await xlsLoad();const X=window.XLSX;const wb=X.utils.book_new();const sh=SHOP.name||'Kamy vải';
 const add=(name,rows,merge)=>{const ws=X.utils.aoa_to_sheet(rows);const w=[];rows.forEach(r=>r.forEach((v,i)=>{const l=String(v??'').length;w[i]=Math.min(48,Math.max(w[i]||8,l+2))}));ws['!cols']=w.map(x=>({wch:x}));
  for(const a in ws){if(a[0]==='!')continue;const c=ws[a];if(c.t==='n'&&Math.abs(c.v)>=1000)c.z='#,##0';else if(c.t==='n')c.z='#,##0.##'}X.utils.book_append_sheet(wb,ws,name.slice(0,31).replace(/[\\/?*[\]:]/g,' '))};
 const head=[[sh],[S.title],...(S.sub?[[S.sub]]:[]),...(S.info||[]).map(([k,v])=>[k,v]),[]];
 const secs=S.sections||[];const val=(v,ty)=>ty&&typeof v==='number'?v:v??'';
 if(secs.length<=1||S.oneSheet){const rows=[...head];for(const sc of secs){if(sc.h)rows.push([sc.h]);rows.push(sc.cols.map(c=>c.t));for(const r of sc.rows)rows.push(r.map((v,i)=>val(v,sc.cols[i].ty)));if(sc.foot)rows.push(sc.foot.map((v,i)=>val(v,sc.cols[i].ty)));rows.push([])}
  for(const [k,v] of S.totals||[])rows.push([k,typeof v==='number'?v:String(v)]);if(S.note)rows.push([],['Ghi chú',S.note]);add(S.sheet||'Trang 1',rows)}
 else{const sum=[...head];for(const [k,v] of S.totals||[])sum.push([k,typeof v==='number'?v:String(v)]);if(S.totals?.length)add('Tổng quan',sum);
  secs.forEach((sc,j)=>{const rows=[[sh],[sc.h||S.title],[],sc.cols.map(c=>c.t),...sc.rows.map(r=>r.map((v,i)=>val(v,sc.cols[i].ty))),...(sc.foot?[sc.foot.map((v,i)=>val(v,sc.cols[i].ty))]:[])];add(sc.h||('Trang '+(j+1)),rows)})}
 return new Blob([X.write(wb,{bookType:'xlsx',type:'array'})])}
async function xpRun(kind,specFn,btn){if(!DL)return toast('Máy này chưa cho lưu file. Hãy mở app trên claude.ai.',4500);busy(btn,true);
 try{const S=specFn();const data=kind==='pdf'?await toPDF(S):await toXLSX(S);const r=await DL.save({filename:S.file+'.'+(kind==='pdf'?'pdf':'xlsx'),data});if(r?.status==='saved')toast('Đã lưu '+S.file+(kind==='pdf'?'.pdf':'.xlsx'))}
 catch(e){const c=e?.code;toast(c==='declined'?'Đã hủy lưu file':c==='rate_limited'?'Đang có một file chờ lưu, thử lại sau':c==='host_unavailable'?'App trên máy này chưa lưu được file, hãy mở trên trình duyệt hoặc máy tính':c==='unavailable'?'Không lưu được file ở đây':'Chưa tạo được file: '+(e?.message||'lỗi tải thư viện, kiểm tra mạng'),5000)}
 finally{busy(btn,false)}}
function xpAsk(title,specFn){$('#sh2').innerHTML=`<h2 style="font-size:20px">Xuất ${esc(title)}</h2><p class="hint">PDF đẹp để in hoặc gửi Zalo. Excel để tính toán, lọc, lưu trữ.</p><div class="row" style="margin-top:12px"><button class="btn" data-k="pdf">📄 PDF</button><button class="btn g" data-k="xlsx">📊 Excel</button><button class="btn g" data-n>Đóng</button></div>`;$('#ov2').classList.add('on');
 $('#sh2').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('n' in b.dataset){$('#ov2').classList.remove('on');return}if(b.dataset.k)xpRun(b.dataset.k,specFn,b)}}

/* ---- Lệnh xuất file bằng lời: "xuất excel tồn kho", "gửi pdf công nợ chị Lan", "xuất phiếu bán hôm nay" ---- */
const XPF=/\b(pdf|excel|exel|ecxel|xls|xlsx|file|tep)\b/;
function isXp(t){const n=norm(t);return /\b(xuat|gui|tai|luu|in|chia se|share)\b/.test(n)&&(XPF.test(n)||/^(in|xuat|gui) (phieu|hoa don|bao cao|ton kho|sao ke|cong no|danh sach)\b/.test(n))}
function xpPer(n){return /hom nay|today/.test(n)?'today':/7 ngay|tuan/.test(n)?'7d':/thang truoc/.test(n)?'last':/nam nay|ca nam|\bnam\b/.test(n)?'year':/tat ca|toan bo/.test(n)?'all':/thang/.test(n)?'month':''}
const HON=/^(chi|anh|co|chu|em|ba|ong|bac|di|cau)\s+/;
const reEsc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function xpPartner(n){let best=null,bl=0;for(const [id,p] of Object.entries(PA)){const a=norm(p.name||''),b=a.replace(HON,'');for(const k of [a,b])if(k.length>=2&&k.length>bl&&new RegExp('(^|\\s)'+reEsc(k)+'(\\s|$)').test(n)){best=id;bl=k.length}}return best}
function xpTypeOf(n){return /thanh ly/.test(n)?'liq':/tra lai|khach tra/.test(n)?'ret':/kiem/.test(n)?'adj':/\bnhap\b/.test(n)?'in':/\bban\b|hoa don/.test(n)?'out':''}
const noKey=m=>norm(m.no||'').replace(/[^a-z0-9]/g,'');
function xpLocal(t){const n=norm(t),fmt=/excel|exel|ecxel|xls/.test(n)?'xlsx':/pdf/.test(n)?'pdf':'';
 const no=n.replace(/[^a-z0-9 ]/g,' ').split(/\s+/).find(w=>/^[a-z]{1,3}\d{2,}$/.test(w)&&MV.some(m=>noKey(m)===w));
 if(no){const m=MV.find(x=>noKey(x)===no);return{fmt,target:'slip',id:m.id}}
 if(/(phieu|hoa don|don)\b.*(gan nhat|vua roi|vua xong|moi nhat|cuoi cung|vua lam)/.test(n)){const ty=xpTypeOf(n);const m=MV.filter(x=>!ty||(ty==='liq'?x.liq:x.type===ty)).sort((a,b)=>b.at-a.at)[0];return m?{fmt,target:'slip',id:m.id}:{fmt,target:'none',why:'Chưa có phiếu nào.'}}
 if(/bao cao|lai lo|doanh thu|loi nhuan|kinh doanh/.test(n))return{fmt,target:'report',per:xpPer(n)};
 if(/ton kho|\bkho\b|hang ton/.test(n))return{fmt,target:'kho'};
 const pid=xpPartner(n);
 if(/cong no|sao ke|\bno\b|doi chieu/.test(n)||pid&&!/phieu|hoa don/.test(n)){if(pid)return{fmt,target:'partner',id:pid};return{fmt,target:'partners',kind:/ncc|nha cung cap|xuong|nha may/.test(n)?'supplier':/chi phi|van chuyen|hoa hong|\bco\b/.test(n)?'service':'customer'}}
 if(/phieu|hoa don|danh sach|giao dich|thu chi/.test(n))return{fmt,target:'slips',type:/thu chi/.test(n)?'pay':xpTypeOf(n),per:xpPer(n),q:pid?PA[pid].name:''};
 return null}
async function xpCmd(t,btn,box){const say=(h,ok)=>{if(!box)return toast(h.replace(/<[^>]+>/g,''));box.hidden=false;box.className='note'+(ok?' ok':'');box.innerHTML=h};
 let r=xpLocal(t);
 if(!r&&sample){say('AI đang hiểu lệnh xuất file…');try{const cust=Object.values(PA).map(p=>p.name).slice(0,300);
   const a=await aiJSON(`Nhân viên cửa hàng vải muốn xuất hoặc gửi file. Lệnh: "${t}". Danh sách khách, NCC, đối tác: ${JSON.stringify(cust)}.
Trả về JSON {"fmt":"pdf"|"xlsx"|"", "target":"kho"(tồn kho)|"partners"(danh sách công nợ)|"partner"(sao kê công nợ 1 người)|"report"(báo cáo kinh doanh, lãi lỗ)|"slips"(danh sách phiếu)|"slip"(1 phiếu, hóa đơn)|"none", "name": tên người đúng như danh sách nếu có, "no": số phiếu nếu có, "type":"out"|"in"|"ret"|"adj"|"liq"|"pay"|"", "per":"today"|"7d"|"month"|"last"|"year"|"all"|""}`,{modelTier:'quick'});
   if(a&&a.target&&a.target!=='none'){r={fmt:a.fmt||'',target:a.target,per:a.per||'',type:a.type||''};
    if(a.name){const E=Object.entries(PA),id=(E.find(([,p])=>nameKey(p.name)===nameKey(a.name))||E.find(([,p])=>norm(p.name)===norm(a.name)))?.[0];if(id){r.id=id;r.q=PA[id].name}}
    if(r.target==='partner'&&!r.id)r.target='partners';
    if(r.target==='slip'){const m=a.no?MV.find(x=>noKey(x)===norm(a.no).replace(/[^a-z0-9]/g,'')):MV.filter(x=>!r.type||x.type===r.type).sort((x,y)=>y.at-x.at)[0];if(m)r.id=m.id;else r={target:'none',why:'Không tìm thấy phiếu đó.'}}}}
  catch(e){say(aiErr(e,'hiểu lệnh'));return false}}
 if(!r||r.target==='none'){say(r?.why||'Chưa rõ cần xuất gì. Ví dụ: <b>xuất excel tồn kho</b>, <b>gửi pdf công nợ chị Lan</b>, <b>xuất pdf phiếu bán hôm nay</b>, <b>xuất báo cáo tháng này excel</b>, <b>in phiếu B0012</b>.');return false}
 const no=k=>{say('Bạn chưa được cấp quyền '+k+'.');return false};let title,spec;
 if(r.target==='kho'){title='báo cáo tồn kho';spec=khoSpec}
 else if(r.target==='partners'){if(!R('p_view'))return no('xem công nợ');PK=r.kind||'customer';$$('#kkind button').forEach(x=>x.classList.toggle('on',x.dataset.k===PK));title='danh sách công nợ';spec=partnersSpec}
 else if(r.target==='partner'){if(!R('p_view'))return no('xem công nợ');const id=r.id;title='sao kê công nợ '+PA[id].name;spec=()=>partnerSpec(id)}
 else if(r.target==='report'){if(!R('r_view'))return no('xem báo cáo');if(r.per)RP=r.per;title='báo cáo kinh doanh '+(PERS.find(x=>x[0]===RP)?.[1]||'').toLowerCase();spec=reportSpec}
 else if(r.target==='slips'){if(!R('d_view'))return no('xem phiếu');DT=r.type||'';DP=r.per||DP;$('#dq').value=r.q||'';$$('#dtype button').forEach(x=>x.classList.toggle('on',x.dataset.t===DT));renderSlips();
  if(!LASTEV.length){say('Không có phiếu nào khớp ('+(PERS.find(x=>x[0]===DP)?.[1]||'')+').');return false}title='danh sách phiếu ('+LASTEV.length+' mục)';spec=slipsSpec}
 else if(r.target==='slip'){if(!(R('d_view')||R('b_out')))return no('xem phiếu');const m=MV.find(x=>x.id===r.id);title='phiếu '+(m.no||'');spec=()=>slipSpec(m.id,m)}
 else{say('Chưa rõ cần xuất gì.');return false}
 if(box)box.hidden=true;
 if(r.fmt){say(`Đang tạo ${r.fmt==='pdf'?'PDF':'Excel'} ${esc(title)}…`,true);await xpRun(r.fmt,spec,btn);if(box)box.hidden=true}else xpAsk(title,spec);
 return true}

/* ---- mẫu: phiếu ---- */
function slipSpec(id,m){const lg=slipLang(m),t=tl(lg),U=f=>unL(lg,f);const T=m.type,paid=paidOf(id),p=m.partner&&PA[m.partner];
 const title=T==='tr'?'PHIẾU CHUYỂN HÀNG NỘI BỘ':T==='out'?saleTitle(m,m.id,lg).toUpperCase():m.liq?'PHIẾU THANH LÝ VẢI':T==='in'?'PHIẾU NHẬP VẢI':T==='ret'?'PHIẾU KHÁCH TRẢ VẢI':T==='rs'?'PHIẾU TRẢ VẢI CHO NCC':T==='open'?'PHIẾU TỒN KHO ĐẦU KỲ':'PHIẾU KIỂM KHO';
 const info=[];if(T==='tr')info.push(['Từ',brName(brOf(m))],['Sang',brName(m.to||'')]);if(T!=='adj'&&T!=='open'&&T!=='tr'){info.push([T==='in'||T==='rs'?'Nhà cung cấp':t('Khách hàng'),p?p.name:T==='in'?'Không ghi':t('Khách lẻ')]);if(p?.phone)info.push([t('Điện thoại'),p.phone]);if(p?.addr)info.push([t('Địa chỉ'),p.addr])}
 info.push([t('Người lập'),m.by||'']);if(m.edited)info.push([t('Sửa từ phiếu'),m.edited]);
 let sec;if(T==='adj')sec={cols:[{t:'STT'},{t:'Vải'},{t:'Màu'},{t:'Cây'},{t:'Trước',ty:'qty'},{t:'Sau',ty:'qty'},{t:'Chênh lệch',ty:'qty'},{t:'ĐVT'}],rows:(m.lines||[]).map((l,i)=>[i+1,fabName(l.fab),l.color||'',RL[l.roll]?rollLab(RL[l.roll]):'',l.from,l.to,r2(l.to-l.from),un(F[l.fab])])};
 else sec={cols:[{t:t('STT')},{t:t('Mã, tên vải')},{t:t('Màu')},{t:t('Chi tiết')},{t:t('Số lượng'),ty:'qty'},{t:t('ĐVT')},{t:t('Đơn giá'),ty:'money'},{t:t('Thành tiền'),ty:'money'}],
  rows:(m.lines||[]).map((l,i)=>{const det=lineDet(l,', ',lg);return[i+1,fabName(l.fab),l.color||'',det,l.qty,U(F[l.fab]),l.price,Math.round(l.qty*l.price)]}),
  foot:['',t('Cộng'),'','',new Set((m.lines||[]).map(l=>un(F[l.fab]))).size===1?r2((m.lines||[]).reduce((a,l)=>a+(+l.qty||0),0)):'','','',(m.lines||[]).reduce((a,l)=>a+Math.round(l.qty*l.price),0)]};
 const tot=[];if(T==='tr')tot.push(['Tiền hàng (chuyển nội bộ)',0,1],['Chi phí chuyển đi',trShip(m)]);if(T!=='adj'&&T!=='tr'){if(m.disc){tot.push([t('Tiền hàng'),m.sub],[t('Chiết khấu'),-m.disc])}if(T==='open')tot.push(['Tổng giá trị tồn (giá vốn)',m.total,1]);else{tot.push([T==='rs'?'Tổng trừ nợ NCC':t('Tổng cộng'),m.total,1]);if(T==='in'&&bCny(m))tot.push(['Tiền vải theo tệ',cnyF(bCny(m))]);if(shipOf(m))tot.push(['Trong đó cước của '+pName(m.shipTo),shipOf(m)],...shipPay(m,id).map(([a,v])=>[a,v]));else tot.push([T==='rs'?'NCC đã hoàn tiền':t('Đã thanh toán'),paid]);}if(T!=='open'&&!shipOf(m)&&m.total-paid>0&&T!=='rs')tot.push([t('Còn nợ phiếu này'),m.total-paid]);if(p)tot.push([t('Tổng công nợ hiện tại'),balance(m.partner)])}
 return{file:slug((T==='tr'?'chuyen-hang':m.liq?'thanh-ly':T==='out'?'hoa-don':T==='in'?'phieu-nhap':T==='ret'?'khach-tra':T==='rs'?'tra-ncc':'kiem-kho')+'-'+m.no),title,sub:t('Số')+' '+m.no+' · '+when(m.at),info,sections:[sec],totals:tot,note:m.note||'',sign:T==='out'?[t('Người bán'),t('Khách hàng')]:T==='in'?['Người nhận hàng','Nhà cung cấp']:['Người lập phiếu','Người kiểm'],foot:T==='out'?SHOP.foot||'':'',lang:lg,fs:T==='out'?saleFs():1}}
/* ---- mẫu: tồn kho ---- */
function khoSpec(){const C=R('k_cost');const ids=fabLive().sort((a,b)=>String(F[a].code).localeCompare(String(F[b].code),'vi',{numeric:true}));const rows=[],det=[];let tn=0,tv=0,tb=0;
 for(const id of ids){const f=F[id],u=un(f),s=stockOf(id),ci=costInfo(id);
  for(const [c,x] of Object.entries(s.by)){const rs=recsOf(id,c==='—'?'':c),v=rs.reduce((a,r)=>a+r.left*(+r.cost||0),0);tn+=x.n;tv+=v;tb+=x.bq||0;rows.push([f.code,f.name||'',c,x.n,r2(x.bq||0),r2(x.q),u,...(C?[x.q?Math.round(v/x.q):0,Math.round(v)]:[]),+f.price||0])}
  if(!Object.keys(s.by).length)rows.push([f.code,f.name||'','',0,0,0,u,...(C?[0,0]:[]),+f.price||0]);
  for(const r of recsOf(id).sort((a,b)=>String(a.color).localeCompare(String(b.color),'vi')||(a.n||0)-(b.n||0)))det.push([f.code,r.color||'',r.lot||'',r.bulk?'kỳ trước':r.n||'',r.len,r.left,u,...(C?[+r.cost||0]:[]),fdate(r.at)])}
 return{file:'ton-kho-'+fstamp(),title:'BÁO CÁO TỒN KHO VẢI',sub:'Tính đến '+when(Date.now()),sections:[{h:'Tồn theo mẫu vải, màu',cols:[{t:'Mã'},{t:'Tên vải'},{t:'Màu'},{t:'Số cây',ty:'int'},{t:'Tồn kỳ trước',ty:'qty'},{t:'Tồn',ty:'qty'},{t:'ĐVT'},...(C?[{t:'Vốn TB/ĐV',ty:'money'},{t:'Giá trị tồn',ty:'money'}]:[]),{t:'Giá bán',ty:'money'}],rows,foot:['Tổng','','',tn,r2(tb),'','',...(C?['',Math.round(tv)]:[]),'']},
  {h:'Chi tiết từng cây (và tồn kỳ trước)',cols:[{t:'Mã'},{t:'Màu'},{t:'Lô'},{t:'Cây số'},{t:'Dài ban đầu',ty:'qty'},{t:'Còn',ty:'qty'},{t:'ĐVT'},...(C?[{t:'Vốn/ĐV',ty:'money'}]:[]),{t:'Ngày nhập'}],rows:det}],totals:C?[['Tổng số cây',String(tn)],['Tổng vốn trong kho',Math.round(tv),1]]:[['Tổng số cây',String(tn)]]}}
/* ---- mẫu: danh sách khách, NCC, chi phí ---- */
function partnersSpec(){const k=PK,lab=k==='supplier'?'NHÀ CUNG CẤP':k==='service'?'CHI PHÍ (VẬN CHUYỂN, HOA HỒNG…)':'KHÁCH HÀNG';
 const L=Object.entries(PA).filter(([,p])=>p.kind===k).map(([id,p])=>({id,p,b:balance(id)})).sort((a,b)=>b.b-a.b||String(a.p.name).localeCompare(String(b.p.name),'vi'));
 return{file:slug('cong-no-'+(k==='supplier'?'nha-cung-cap':k==='service'?'chi-phi':'khach-hang'))+'-'+fstamp(),title:'CÔNG NỢ '+lab,sub:'Tính đến '+when(Date.now()),
  sections:[{cols:[{t:'STT'},{t:'Tên'},{t:'Điện thoại'},{t:'Địa chỉ'},...(k==='service'?[{t:'Loại'}]:[]),...(k==='supplier'?[{t:'Nợ theo tệ (¥)',ty:'qty'}]:[]),{t:k==='customer'?'Khách đang nợ':'Shop đang nợ',ty:'money'}],rows:L.map((x,i)=>[i+1,x.p.name,x.p.phone||'',x.p.addr||'',...(k==='service'?[(SROLE[x.p.role]||SROLE.other)]:[]),...(k==='supplier'?[isCny(x.p)?cnyBal(x.id):'']:[]),x.b]),foot:['','Tổng','','',...(k==='service'?['']:[]),...(k==='supplier'?[r2c(L.filter(x=>isCny(x.p)).reduce((a,x)=>a+Math.max(0,cnyBal(x.id)),0))]:[]),L.reduce((a,x)=>a+Math.max(0,x.b),0)]}]}}
function ledger(id){const p=PA[id],k=p.kind,E=[];if(+p.ob)E.push([p.obAt||p.at||0,k==='service'?'Chi phí còn nợ đầu kỳ':'Nợ đầu kỳ',p.obNote||'',+p.ob>0?+p.ob:0,+p.ob<0?-p.ob:0]);
 for(const m of MV){if(m.shipTo===id&&m.type==='in')E.push([m.at,'Cước vận chuyển',m.no,shipOf(m),0]);if(m.partner!==id)continue;if(k==='customer'){if(m.type==='out')E.push([m.at,m.liq?'Thanh lý':'Bán vải',m.no,m.total,0]);if(m.type==='ret')E.push([m.at,'Khách trả vải',m.no,0,m.total])}else if(m.type==='in')E.push([m.at,'Nhập vải',m.no+(shipOf(m)?' (cước ghi cho '+pName(m.shipTo)+')':''),(+m.total||0)-shipOf(m),0]);else if(m.type==='rs')E.push([m.at,'Trả vải lỗi',m.no,0,m.total])}
 if(k==='service')for(const x of EX)if(x.partner===id)E.push([x.at,ECAT[x.cat]||'Chi phí',x.note||'',x.amount,0]);
 for(const y of PY){if(y.partner!==id)continue;const a=+y.amount||0,mv=y.move&&MV.find(m=>m.id===y.move);const lab=(y.dir==='in'?(k==='customer'?'Thu tiền':'Được hoàn'):(k==='customer'?'Trả lại khách':'Trả tiền'))+(y.method==='transfer'?' (CK)':'');
  if(k==='customer')E.push([y.at,lab,mv?mv.no:(y.note||''),y.dir==='out'?a:0,y.dir==='in'?a:0]);else E.push([y.at,lab,mv?mv.no:(y.note||''),y.dir==='in'?a:0,y.dir==='out'?a:0])}
 E.sort((a,b)=>a[0]-b[0]);let bal=0;return E.map(e=>{bal+=e[3]-e[4];return[fdate(e[0]),e[1],e[2],e[3]||'',e[4]||'',bal]})}
function ledgerDual(id){const p=PA[id],r=pRate(id),E=[];const o=obCnyOf(p,r);if(+p.ob||o)E.push([p.obAt||p.at||0,'Nợ đầu kỳ',p.obNote||'',o,+p.ob||0,0,0]);
 for(const m of MV){if(m.shipTo===id&&m.type==='in')E.push([m.at,'Cước vận chuyển',m.no,r>0?shipOf(m)/r:0,shipOf(m),0,0]);if(m.partner!==id)continue;if(m.type==='in')E.push([m.at,'Nhập vải',m.no+(shipOf(m)?' (cước ghi cho '+pName(m.shipTo)+')':''),mvCny(m,r),(+m.total||0)-shipOf(m),0,0]);else if(m.type==='rs')E.push([m.at,'Trả vải lỗi',m.no,0,0,mvCny(m,r),+m.total||0])}
 for(const y of PY){if(y.partner!==id)continue;const c=yCny(y,r),a=+y.amount||0,mv=y.move&&MV.find(m=>m.id===y.move);const lab=(y.dir==='in'?'Được hoàn':'Trả tiền')+(y.rate?' (tỷ giá '+(+y.rate).toLocaleString('vi-VN')+')':'');E.push([y.at,lab,mv?mv.no:(y.note||''),y.dir==='in'?c:0,y.dir==='in'?a:0,y.dir==='out'?c:0,y.dir==='out'?a:0])}
 E.sort((a,b)=>a[0]-b[0]);let bc=0,bv=0;return E.map(e=>{bc+=e[3]-e[5];bv+=e[4]-e[6];return[fdate(e[0]),e[1],e[2],e[3]?r2c(e[3]):'',e[4]||'',e[5]?r2c(e[5]):'',e[6]||'',r2c(bc),bv]})}
function ledgerCny(id){const p=PA[id],r=pRate(id),E=[];const o=obCnyOf(p,r);if(o)E.push([p.obAt||p.at||0,'Nợ đầu kỳ',p.obNote||'',o,0]);
 for(const m of MV){if(m.partner!==id)continue;if(m.type==='in')E.push([m.at,'Nhập vải',m.no,mvCny(m,r),0]);else if(m.type==='rs')E.push([m.at,'Trả vải lỗi',m.no,0,mvCny(m,r)])}
 for(const y of PY){if(y.partner!==id)continue;const c=yCny(y,r),mv=y.move&&MV.find(m=>m.id===y.move);const lab=(y.dir==='in'?'Được hoàn':'Trả tiền')+(y.rate?' (tỷ giá '+(+y.rate).toLocaleString('vi-VN')+')':'');E.push([y.at,lab,mv?mv.no:(y.note||''),y.dir==='in'?c:0,y.dir==='out'?c:0])}
 E.sort((a,b)=>a[0]-b[0]);let bal=0;return E.map(e=>{bal+=e[3]-e[4];return[fdate(e[0]),e[1],e[2],e[3]?r2c(e[3]):'',e[4]?r2c(e[4]):'',r2c(bal)]})}
function partnerSpec(id){const p=PA[id],k=p.kind,rows=ledger(id),inc=rows.reduce((a,r)=>a+(+r[3]||0),0),dec_=rows.reduce((a,r)=>a+(+r[4]||0),0);
 return{file:slug('sao-ke-'+p.name)+'-'+fstamp(),title:'SAO KÊ CÔNG NỢ',sub:'Tính đến '+when(Date.now()),info:[[k==='customer'?'Khách hàng':k==='supplier'?'Nhà cung cấp':'Người nhận',p.name],...(p.phone?[['Điện thoại',p.phone]]:[]),...(p.addr?[['Địa chỉ',p.addr]]:[])],
  sections:isCny(p)?[(()=>{const R2=ledgerDual(id),S=k=>R2.reduce((x,r)=>x+(+r[k]||0),0);return{cols:[{t:'Ngày'},{t:'Nội dung'},{t:'Số phiếu, ghi chú'},{t:'Tăng nợ (¥)',ty:'qty'},{t:'Tăng nợ (đ)',ty:'money'},{t:'Giảm nợ (¥)',ty:'qty'},{t:'Giảm nợ (đ)',ty:'money'},{t:'Còn nợ (¥)',ty:'qty'},{t:'Còn nợ (đ)',ty:'money'}],rows:R2,foot:['','Cộng','',r2c(S(3)),S(4),r2c(S(5)),S(6),r2c(S(3)-S(5)),S(4)-S(6)]}})()]:[{cols:[{t:'Ngày'},{t:'Nội dung'},{t:'Số phiếu, ghi chú'},{t:'Tăng nợ',ty:'money'},{t:'Giảm nợ',ty:'money'},{t:'Còn nợ',ty:'money'}],rows,foot:['','Cộng','',inc,dec_,inc-dec_]}],
  totals:isCny(p)?[['Shop còn nợ (tệ)',cnyF(cnyBal(id)),1],['Tương ứng tiền Việt',balance(id)]]:[[k==='customer'?'Khách còn nợ shop':'Shop còn nợ',balance(id),1]],sign:k==='customer'?['Cửa hàng','Khách hàng xác nhận']:['Cửa hàng','Bên nhận xác nhận']}}
/* ---- mẫu: danh sách phiếu ---- */
let LASTEV=[];
function slipsSpec(){const lab=PERS.find(x=>x[0]===DP)?.[1]||'';const tl=DT==='liq'?'Thanh lý':DT==='pay'?'Thu chi':DT?TYP[DT]:'Tất cả';
 const rows=LASTEV.map(x=>x.m?[when(x.at),x.m.liq?'Thanh lý':TYP[x.m.type],x.m.no,x.m.type==='adj'?'':pName(x.m.partner,x.m.type),(x.m.lines||[]).map(l=>(F[l.fab]?.code||'?')+(l.color?' '+l.color:'')+' '+(x.m.type==='adj'?qf(l.from)+'→'+qf(l.to):qf(l.qty))+un(F[l.fab])).join('; '),x.m.type==='adj'?'':+x.m.total||0,x.m.type==='adj'?'':paidOf(x.m.id),paidShip(x.m.id)||'']
  :[when(x.at),x.y.dir==='in'?'Thu tiền':'Chi tiền','',pName(x.y.partner),(METHOD[x.y.method]||'')+(x.y.note?' · '+x.y.note:''),+x.y.amount||0,'','']);
 return{file:slug('danh-sach-phieu-'+tl+'-'+lab)+'-'+fstamp(),title:'DANH SÁCH PHIẾU',sub:tl+' · '+lab,sections:[{cols:[{t:'Thời gian'},{t:'Loại'},{t:'Số phiếu'},{t:'Khách, NCC'},{t:'Nội dung'},{t:'Tổng tiền',ty:'money'},{t:'Đã trả',ty:'money'},{t:'Đã trả cước',ty:'money'}],rows}],oneSheet:1}}
/* ---- mẫu: báo cáo ---- */
function reportSpec(){const [a,z]=rng(RP),all=repAll(),P=repAt(()=>pnlR(a,z)),C=R('k_cost'),lab=PERS.find(x=>x[0]===RP)?.[1]||'';
 const pl=C?[['Tiền bán vải ('+P.nOut+' phiếu)',P.sales],...(P.disc?[['Trừ chiết khấu',-P.disc]]:[]),...(P.retv?[['Trừ hàng khách trả',-P.retv]]:[]),['Doanh thu thuần',P.rev],['Giá vốn vải đã bán',-P.cogs],['Lãi gộp',P.gp],...(P.sLoss?[['Hao hụt khi bán (đo thiếu so với sổ)',-P.sLoss]]:[]),...(P.sGain?[['Dư vải khi bán (đo dư so với sổ)',P.sGain]]:[]),...(Math.abs(P.loss)>=1?[['Hao hụt kiểm kê',-Math.round(P.loss)]]:[]),...Object.entries(ECAT).filter(([k])=>P.ex[k]).map(([k,l])=>[l,-P.ex[k]]),...(P.oi?[['Thu khác',P.oi]]:[]),['LỢI NHUẬN RÒNG',Math.round(P.np)],...(P.inv?[['Chi đầu tư (không trừ vào lợi nhuận)',-P.inv]]:[])]:[['Doanh thu thuần',P.rev]];
 const exl0=repAt(()=>EX.filter(e=>e.at>=a&&e.at<z)),exR=L=>L.sort((x,y)=>x.at-y.at).map(e=>[fdate(e.at),...(all?[brName(brOf(e))]:[]),ECAT[e.cat]||'Khác',(e.note||'')+(exOwe(e)?' (chưa trả)':''),e.partner&&RAW.PA[e.partner]?RAW.PA[e.partner].name:'',+e.amount||0]),exl=exR(exl0.filter(isCost)),oth=exR(exl0.filter(e=>!isCost(e))).map(r=>[...r.slice(0,-1),-r.at(-1)]);
 const tf=Object.entries(P.byF).sort((x,y)=>y[1].amt-x[1].amt).map(([id,x])=>[fabName(id),r2(x.q),un(F[id]),Math.round(x.amt),...(C?[Math.round(x.amt-x.cost)]:[])]);
 const {kd,sd,xd}=repAt(debtSum);
 return{file:slug('bao-cao-'+(BRS.length?repName()+'-':'')+lab)+'-'+fstamp(),title:'BÁO CÁO KINH DOANH',sub:(BRS.length?repName()+' · ':'')+lab+' · lập lúc '+when(Date.now()),
  sections:[...(canAll()?[allSection(a,z)]:[]),{h:'Kết quả kinh doanh',cols:[{t:'Khoản mục'},{t:'Số tiền',ty:'money'}],rows:pl},
   {h:'Vải bán ra',cols:[{t:'Vải'},{t:'Số lượng',ty:'qty'},{t:'ĐVT'},{t:'Doanh thu',ty:'money'},...(C?[{t:'Lãi gộp',ty:'money'}]:[])],rows:tf},
   {h:'Chi phí cửa hàng',cols:[{t:'Ngày'},...(all?[{t:'Nơi'}]:[]),{t:'Loại'},{t:'Nội dung'},{t:'Trả cho'},{t:'Số tiền',ty:'money'}],rows:exl,foot:[...(all?['']:[]),'','Tổng','','',P.exT]},
   ...(oth.length?[{h:'Thu khác, chi đầu tư',cols:[{t:'Ngày'},...(all?[{t:'Nơi'}]:[]),{t:'Loại'},{t:'Nội dung'},{t:'Trả cho'},{t:'Thu (+), chi (−)',ty:'money'}],rows:oth}]:[]),
   {h:'Công nợ hiện tại',cols:[{t:'Khoản'},{t:'Số tiền',ty:'money'}],rows:[['Khách đang nợ shop',kd],['Shop đang nợ nhà cung cấp',sd],['Shop đang nợ phí vận chuyển, hoa hồng',xd]]}]}}
