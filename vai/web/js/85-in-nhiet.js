/* ================= IN NHIỆT: HÓA ĐƠN, TEM GÓI (CR-032) ================= */
/* w: khổ giấy, p: bề rộng in được (mm), d: số chấm đầu in của máy 203 dpi */
const THS={80:{w:80,p:72,d:576},58:{w:58,p:48,d:384}};
const thSize=()=>THS[LSG('innhiet')]?LSG('innhiet'):'80';
const thN=n=>Math.round(+n||0).toLocaleString('vi-VN');
/* đếm riêng cây nguyên, khúc cắt lẻ và số lượng tồn kỳ trước không chia cây */
function thCnt(l,o={w:0,c:0,b:{}}){const u=un(F[l.fab]),b=q=>{o.b[u]=r2((o.b[u]||0)+(+q||0))};if(l.lens)o.w+=l.lens.length;else if(l.bulk)b(l.qty);
 else{const L=l.cuts||[],n=L.filter(x=>!isBulkCut(x));for(const x of L)if(isBulkCut(x))b(x.qty);for(const x of n)x.whole||(l.whole&&n.length>1)?o.w++:o.c++}return o}
const thCntT=o=>[o.w&&o.w+' cây',o.c&&o.c+' khúc cắt',...Object.entries(o.b).map(([u,q])=>q>0&&qf(q)+' '+u+' không chia cây')].filter(Boolean).join(' + ');
/* đơn bàn giao của phiếu, kể cả khi phiếu đã sửa thành phiếu mới; đổi sang khách khác thì địa chỉ của đơn không còn đúng */
const thDl=(id,m)=>{const d=RAW.DL[m.deliv]||Object.values(RAW.DL).find(x=>x.move&&dvSlip(x).ids.includes(id));return d&&(d.partner||'')===(m.partner||'')?d:{}};
const thRow=(k,v,c='')=>`<div class="th-r${c}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
function thHead(m){const S=shopOf(m);return `<div class="th-c"><div class="th-n">${esc(S.name)}</div>${[S.br,S.phone,S.addr].filter(Boolean).map(x=>`<div>${esc(x)}</div>`).join('')}</div>`}
/* hóa đơn: cùng số, cùng ngôn ngữ với phiếu trên màn hình; không có giá vốn, không có tổng công nợ */
function thBill(id,m){const lg=slipLang(m),t=tl(lg),p=PA[m.partner],paid=paidOf(id),due=(+m.total||0)-paid;
 return `${thHead(m)}<div class="th-c th-t">${esc(m.type==='ret'?'Phiếu khách trả vải':saleTitle(m,id,lg))}</div><div class="th-c">${esc(t('Số')+' '+m.no)} · ${esc(when(m.at))}</div>
 <div class="th-l"></div><div>${esc(t('Khách'))}: <b>${esc(p?p.name:t('Khách lẻ'))}</b>${p?.phone?' · '+esc(p.phone):''}</div><div class="th-l"></div>
 ${(m.lines||[]).map(l=>{const d=lineDet(l,' · ',lg);return `<div class="th-i"><b>${esc(fabName(l.fab))}${l.color?' · '+esc(l.color):''}</b>${thRow(qf(l.qty)+' '+unL(lg,F[l.fab])+' × '+thN(l.price),thN(l.qty*l.price))}${d?`<small>${esc(d)}</small>`:''}</div>`}).join('')}<div class="th-l"></div>
 ${m.disc?thRow(t('Tiền hàng'),mL(lg,m.sub))+thRow(t('Chiết khấu'),'− '+mL(lg,m.disc)):''}${thRow(t('Tổng cộng'),mL(lg,m.total),' th-b')}${thRow(t('Đã trả'),mL(lg,paid))}${due>0?thRow(t('Còn nợ đơn này'),mL(lg,due)):''}
 ${m.note?`<div class="th-l"></div><div>${esc(t('Ghi chú'))}: ${esc(m.note)}</div>`:''}${m.type==='out'&&SHOP.foot?`<div class="th-c th-f">${esc(SHOP.foot)}</div>`:''}`}
/* tem dán gói: không giá, không tiền, không ghi chú (ghi chú có thể nhắc giá). Phiếu lập từ đơn bàn giao lấy điện thoại, địa chỉ giao của đơn */
function thTag(id,m){const p=PA[m.partner],d=thDl(id,m),ph=d.phone||p?.phone,ad=d.addr||p?.addr,all={w:0,c:0,b:{}};(m.lines||[]).forEach(l=>thCnt(l,all));const n=thCntT(all);
 return `${thHead(m)}<div class="th-l"></div><div class="th-to">${esc(p?p.name:'Khách lẻ')}</div>${ph?`<div class="th-p">${esc(ph)}</div>`:''}${ad?`<div>${esc(ad)}</div>`:''}<div class="th-l"></div><div>Số ${esc(m.no)} · ${esc(fdate(m.at))}</div>
 ${(m.lines||[]).map(l=>{const c=thCntT(thCnt(l));return `<div class="th-i"><b>${esc(fabName(l.fab))}${l.color?' · '+esc(l.color):''}</b><div>${qf(l.qty)} ${esc(un(F[l.fab]))}${c?' · '+esc(c):''}</div></div>`}).join('')}${n?`<div class="th-l"></div>${thRow('Tổng',n)}`:''}`}
const thHTML=(id,m,kind,sz)=>`<div class="thx th${sz}">${kind==='tem'?thTag(id,m):thBill(id,m)}</div>`;
/* dựng ngoài màn hình để đo và chụp; mm dài của giấy luôn lớn hơn khổ ngang để máy in không xoay trang */
function thHost(html,sz){$('#thp')?.remove();const h=document.createElement('div');h.id='thp';h.innerHTML=html;document.body.appendChild(h);
 return{h,el:h.firstElementChild,mm:Math.max(THS[sz].w+1,Math.ceil(h.firstElementChild.offsetHeight*25.4/96)+6)}}
/* không dọn theo afterprint: Android báo in xong ngay khi mới mở bản xem trước, đổi máy in là vẽ lại trang */
function thOff(){$('#thp')?.remove();$('#thcss')?.remove();document.body.classList.remove('thon')}
function thPrint(html,sz){const {mm}=thHost(html,sz),c=$('#thcss')||document.createElement('style');c.id='thcss';c.textContent=`@page{size:${THS[sz].w}mm ${mm}mm;margin:0}`;document.head.appendChild(c);
 document.body.classList.add('thon');window.print()}
async function thFile(kind,html,sz){await pdfLibs();const S=THS[sz],{h,el,mm}=thHost(html,sz);
 try{try{await document.fonts?.ready}catch{}
  /* gấp đôi số chấm đầu in cho nét; phiếu quá dài thì giảm để vừa giới hạn ảnh của điện thoại */
  const w=el.offsetWidth,H=el.offsetHeight,sc=Math.min(S.d*2/w,16000/H,Math.sqrt(16e6/(w*H)));
  const cv=await window.html2canvas(el,{scale:sc,backgroundColor:'#ffffff',logging:false});
  if(kind==='png')return await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('không tạo được ảnh')),'image/png'));
  const pdf=new window.jspdf.jsPDF({unit:'mm',format:[S.w,mm],orientation:'portrait',compress:true});pdf.addImage(cv.toDataURL('image/png'),'PNG',(S.w-S.p)/2,2,S.p,S.p*cv.height/cv.width);return pdf.output('blob')}finally{h.remove()}}
function thOpen(id,m){let kind='bill',sz=thSize(),dang=false,co=false;const o=$('#ov2'),s=$('#sh2'),seg=(k,v,l)=>`<button type="button" data-${k}="${v}" class="${v===(k==='tk'?kind:sz)?'on':''}">${l}</button>`;
 const draw=()=>{s.innerHTML=`<h2 style="font-size:20px">In nhiệt ${esc(m.no)}</h2><div class="row"><div class="seg">${seg('tk','bill','Hóa đơn')}${seg('tk','tem','Tem gói')}</div><div class="seg">${seg('ts','80','K80')}${seg('ts','58','K58')}</div></div>
 <div class="th-v">${thHTML(id,m,kind,sz)}</div>${kind==='tem'?'<p class="hint">Tem không ghi giá, tiền.</p>':''}
 <div class="row" style="margin-top:12px"><button class="btn" data-tp>🖨 In</button><button class="btn g" data-tf="png">Lưu ảnh</button><button class="btn g" data-tf="pdf">Lưu PDF</button><button class="btn g" data-n>Đóng</button></div>
 <p class="hint">Trong hộp in: chọn máy in nhiệt, lề <b>Không</b>, tỉ lệ <b>100%</b>. Điện thoại không gắn máy in: lưu ảnh rồi mở bằng app của máy in.</p>`};
 const dong=()=>{if(dang)return;thOff();o.classList.remove('on');o.onclick=null;s.onclick=null};
 /* máy khác vừa sửa, hủy phiếu: in theo bản mới, hoặc không in; phiếu mới lưu có thể chưa về danh sách */
 const con=()=>{const x=MV.find(y=>y.id===id);if(x){co=true;m=x;return true}if(!co)return true;dong();toast('Phiếu này vừa được máy khác thay đổi hoặc hủy. Mở lại để xem.',5000);return false};
 con();draw();o.classList.add('on');o.onclick=e=>{if(e.target===o)dong()};
 s.onclick=async e=>{const b=e.target.closest('button');if(!b||dang)return;const D=b.dataset;
  if('n' in D)return dong();if(!con())return;
  if(D.tk){kind=D.tk;return draw()}if(D.ts){sz=D.ts;LSS('innhiet',sz);return draw()}
  if('tp' in D)return thPrint(thHTML(id,m,kind,sz),sz);
  if(D.tf){if(!DL)return toast('Máy này chưa cho lưu file.',4500);const f=(kind==='tem'?'tem-':'hoa-don-')+slug(m.no)+'-k'+sz+'.'+D.tf;busy(b,true);dang=true;
   try{const r=await DL.save({filename:f,data:await thFile(D.tf,thHTML(id,m,kind,sz),sz)});if(r?.status==='saved')toast('Đã lưu '+f)}
   catch(er){toast(er?.code==='declined'?'Đã hủy lưu file':'Chưa tạo được file: '+(er?.message||'lỗi tải thư viện, kiểm tra mạng'),5000)}finally{dang=false;busy(b,false)}}}}
