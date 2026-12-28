/* ================= ẢNH CHỨNG TỪ CHUYỂN KHOẢN ================= */
let PIMG=[];
const pimgBox=(show)=>`<div class="pimg"${show?'':' hidden'}><label class="btn g s" style="display:inline-flex;align-items:center;cursor:pointer;margin-top:8px">📎 Gắn ảnh chuyển khoản (chọn nhiều ảnh)<input type="file" accept="image/*" multiple data-pimg hidden></label><div class="thumbs pimgl"></div></div>`;
function pimgDraw(){$$('.pimgl').forEach(el=>el.innerHTML=PIMG.map((f,i)=>`<div class="th"><img src="${f._u||(f._u=URL.createObjectURL(f))}" alt=""><button data-pimgx="${i}" aria-label="Bỏ ảnh">✕</button></div>`).join(''))}
document.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('[data-pimg]')){PIMG.push(...[...t.files]);t.value='';pimgDraw()}
 if(t.matches&&t.matches('[data-dimg]')){const fs=[...t.files];t.value='';dimgAdd(t.dataset.dimg,fs)}});
document.addEventListener('click',e=>{const x=e.target.closest('[data-pimgx]');if(x){e.preventDefault();PIMG.splice(+x.dataset.pimgx,1);pimgDraw();return}
 const sb=e.target.closest('#bp-m button,#py-m button,#ex-m button');if(sb)setTimeout(()=>{const box=sb.closest('.shx')?.querySelector('.pimg');if(box)box.hidden=!(sb.dataset.m==='transfer'||PIMG.length)},0);
 const dx=e.target.closest('[data-dimgx]');if(dx){e.preventDefault();e.stopPropagation();dimgDel(dx.dataset.dimgx,dx.dataset.i)}
 const im=e.target.closest('.th img[data-full]');if(im){e.preventDefault();e.stopPropagation();imgFull(im.dataset.full)}},true);
async function pimgUp(){if(!PIMG.length)return[];const r=await upImgs(PIMG);if(r.length<PIMG.length)toast('Có '+(PIMG.length-r.length)+' ảnh chưa tải lên được',4000);PIMG=[];return r}
function imgFull(id){const ov=document.createElement('div');ov.className='imgfull';ov.innerHTML=`<img src="${blobUrl(id)}" alt=""><button class="btn back">Đóng ảnh</button>`;ov.onclick=()=>ov.remove();document.body.appendChild(ov)}
function dimgList(col,id){const d=col==='payments'?PY.find(x=>x.id===id):col==='moves'?MV.find(x=>x.id===id):EX.find(x=>x.id===id);return{d,imgs:Array.isArray(d?.imgs)?d.imgs:[]}}
function dimgHTML(col,id){const {d,imgs}=dimgList(col,id);if(!d)return '';const can=col==='payments'?R('p_pay')||R('b_out'):col==='moves'?R('d_cancel')||R('b_out')||R('n_in')||R('n_ret'):R('e_edit');
 return `<div class="dimg" data-dimgbox="${col}/${esc(id)}"><div class="hd2" style="margin:10px 0 4px">📷 ${col==='moves'?'Ảnh hóa đơn, chứng từ của phiếu':'Ảnh chứng từ'} (${imgs.length})${d.method==='transfer'&&!imgs.length?' <span style="color:#dc2626;font-weight:600">· chuyển khoản chưa có ảnh</span>':''}</div><div class="thumbs">${imgs.map((x,i)=>`<div class="th"><img src="${blobUrl(x)}" data-full="${esc(x)}" alt="" loading="lazy">${can?`<button data-dimgx="${col}/${esc(id)}" data-i="${i}" aria-label="Xóa ảnh">✕</button>`:''}</div>`).join('')}${can?`<label class="th add">＋<input type="file" accept="image/*" multiple data-dimg="${col}/${esc(id)}" hidden></label>`:''}</div></div>`}
function dimgRefresh(key){const [col,id]=key.split('/');$$(`[data-dimgbox="${key}"]`).forEach(el=>{el.outerHTML=dimgHTML(col,id)})}
async function dimgAdd(key,files){const [col,id]=key.split('/');const {d,imgs}=dimgList(col,id);if(!d||!files.length||!need())return;toast('Đang tải '+files.length+' ảnh…',8000);
 try{const up=await upImgs(files);if(!up.length)return toast('Chưa tải ảnh lên được');const nd={...stripId(d),imgs:[...imgs,...up]};await db.doc(col+'/'+id).set(nd);Object.assign(d,{imgs:nd.imgs});dimgRefresh(key);toast('Đã thêm '+up.length+' ảnh chứng từ')}catch(er){toast('Chưa lưu được: '+wErr(er))}}
async function dimgDel(key,i){const [col,id]=key.split('/');const {d,imgs}=dimgList(col,id);if(!d)return;if(!await gate('Xóa ảnh chứng từ này?','Xóa ảnh'))return;
 try{const nl=imgs.filter((_,k)=>k!==+i);const nd={...stripId(d),imgs:nl};await db.doc(col+'/'+id).set(nd);d.imgs=nl;logIt('del','Ảnh chứng từ · '+(col==='moves'?(d.no||'phiếu')+' · '+money(d.total||0):money(d.amount))+' · '+pName(d.partner,d.type),id);dimgRefresh(key);toast('Đã xóa ảnh')}catch(er){toast('Chưa xóa được: '+wErr(er))}}
/* danh sách chứng từ */
const DCAT={cin:'Khách trả tiền',dep:'Tiền cọc giữ hàng',cout:'Trả lại tiền khách',sout:'Trả tiền NCC',sin:'NCC hoàn tiền',svc:'Trả vận chuyển, dịch vụ',exp:'Chi phí',inv:'Chi đầu tư',inc:'Thu khác'};
function docItems(a,z,cat,onlyT){const L=[];
 for(const y of PY){if(y.at<a||y.at>=z||y.method==='none')continue;const k=PA[y.partner]?.kind;const c=y.hold&&y.dir==='in'?'dep':y.dir==='in'?(k==='supplier'?'sin':'cin'):(k==='supplier'?'sout':k==='service'?(payInv(y)?'inv':'svc'):'cout');
  const m=y.move&&MV.find(x=>x.id===y.move);L.push({col:'payments',id:y.id,at:y.at,cat:c,no:m?.no||'',who:pName(y.partner,k==='supplier'?'in':''),amt:+y.amount||0,sign:y.dir==='in'?1:-1,method:y.method,note:y.note||'',by:y.by||'',imgs:Array.isArray(y.imgs)?y.imgs:[]})}
 for(const e of EX){const t=exAt(e);if(t<a||t>=z||e.partner||e.hold||exOwe(e))continue;L.push({col:'expenses',id:e.id,at:t,cat:isCost(e)?'exp':e.cat,no:'',who:ECAT[e.cat]||'Chi phí',amt:incAmt(e),sign:e.cat==='inc'?1:-1,method:e.method,note:e.note||'',by:e.by||'',imgs:Array.isArray(e.imgs)?e.imgs:[]})}
 return L.filter(x=>(!cat||x.cat===cat)&&(!onlyT||x.method==='transfer'||x.imgs.length)).sort((x,y)=>x.at-y.at)}
let DOCP='month',DOCC='';
function docsView(){if(!(R('r_view')||R('p_pay')))return toast('Bạn chưa được cấp quyền xem chứng từ');
 sheet(`<h2>Chứng từ chuyển khoản</h2><p class="hint">Mọi khoản thu, chi bằng chuyển khoản và ảnh chụp kèm theo. Gom thành một file PDF trình bày sẵn (mỗi ảnh ghi ngày, loại, số phiếu, người, số tiền) để lưu hoặc nộp báo cáo thuế.</p>
 <div class="seg" id="dc-p"></div><select id="dc-c" class="in" style="margin-top:8px"><option value="">Tất cả hạng mục</option>${Object.entries(DCAT).map(([k,l])=>`<option value="${k}"${k===DOCC?' selected':''}>${l}</option>`).join('')}</select>
 <div id="dc-s" class="kp"></div><div class="row"><button class="btn" data-pdf>📄 PDF gom ảnh chứng từ</button><button class="btn g" data-xl>📊 Excel danh sách</button></div><div id="dc-l"></div>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 const draw=()=>{perSeg($('#dc-p'),DOCP,p=>{DOCP=p;draw()});const [a,z]=rng(DOCP),L=docItems(a,z,DOCC,true),ni=L.reduce((s,x)=>s+x.imgs.length,0),miss=L.filter(x=>!x.imgs.length).length;
  $('#dc-s').innerHTML=`<div><b>${L.length}</b><span>khoản chuyển khoản</span></div><div><b>${ni}</b><span>ảnh chứng từ</span></div><div><b>${money(L.filter(x=>x.sign>0).reduce((s,x)=>s+x.amt,0))}</b><span>tiền vào</span></div><div><b>${money(L.filter(x=>x.sign<0).reduce((s,x)=>s+x.amt,0))}</b><span>tiền ra</span></div>${miss?`<div class="bad"><b>${miss}</b><span>khoản chưa có ảnh</span></div>`:''}`;
  $('#dc-l').innerHTML=L.slice().reverse().map(x=>`<div class="pr" data-doc="${x.col}/${esc(x.id)}"><div><div class="nm"><span class="tp ${x.sign>0?'pin':'pout'}">${esc(DCAT[x.cat])}</span>${esc(x.no)}</div><div class="sb">${when(x.at)} · ${esc(x.who)}${x.note?' · '+esc(x.note):''}${x.imgs.length?' · 📷 '+x.imgs.length:' · <b style="color:#dc2626">chưa có ảnh</b>'}</div></div><div class="bl">${x.sign<0?'− ':''}${money(x.amt)}</div></div>`).join('')||'<div class="hint">Không có khoản chuyển khoản nào trong kỳ này.</div>'};
 draw();$('#sh').onchange=e=>{if(e.target.id==='dc-c'){DOCC=e.target.value;draw()}};
 $('#sh').onclick=async e=>{const r=e.target.closest('[data-doc]');if(r){const [col,id]=r.dataset.doc.split('/');return col==='payments'?payView(id,'docs'):expForm(id,{docs:1})}
  const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();const [a,z]=rng(DOCP),L=docItems(a,z,DOCC,true);const lab=(PERS.find(x=>x[0]===DOCP)?.[1]||'')+(DOCC?' · '+DCAT[DOCC]:'');
  if('xl' in b.dataset)return xpRun('xlsx',()=>({file:slug('chung-tu-chuyen-khoan-'+lab)+'-'+fstamp(),title:'DANH SÁCH CHỨNG TỪ CHUYỂN KHOẢN',sub:lab+' · lập lúc '+when(Date.now()),info:[],
   sections:[{cols:[{t:'STT'},{t:'Ngày giờ'},{t:'Hạng mục'},{t:'Số phiếu'},{t:'Người, nội dung'},{t:'Ghi chú'},{t:'Tiền vào',ty:'money'},{t:'Tiền ra',ty:'money'},{t:'Số ảnh'},{t:'Người ghi'}],rows:L.map((x,i)=>[i+1,when(x.at),DCAT[x.cat],x.no,x.who,x.note,x.sign>0?x.amt:'',x.sign<0?x.amt:'',x.imgs.length,x.by]),foot:['','','','','','Cộng',L.filter(x=>x.sign>0).reduce((s,x)=>s+x.amt,0),L.filter(x=>x.sign<0).reduce((s,x)=>s+x.amt,0),L.reduce((s,x)=>s+x.imgs.length,0),'']}],totals:[]}),b);
  if('pdf' in b.dataset){if(!L.length)return toast('Không có khoản nào trong kỳ này');if(!DL)return toast('Máy này chưa cho lưu file. Hãy mở app trên claude.ai.',4500);busy(b,true);
   try{const data=await albumPDF(L,lab,n=>b.textContent='Đang ghép ảnh '+n+'…');const fn=slug('chung-tu-'+lab)+'-'+fstamp()+'.pdf';const r=await DL.save({filename:fn,data});if(r?.status==='saved')toast('Đã lưu '+fn)}catch(er){toast(er?.code==='declined'?'Đã hủy lưu file':'Chưa tạo được PDF: '+(er?.message||'lỗi'),5000)}finally{busy(b,false);b.textContent='📄 PDF gom ảnh chứng từ'}}}}
async function imgBitmap(id){const r=await fetch(blobUrl(id));if(!r.ok)throw new Error('ảnh');return await createImageBitmap(await r.blob())}
async function albumPDF(L,lab,prog){await pdfLibs();const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'pt',format:'a4',compress:true});const PW=pdf.internal.pageSize.getWidth(),PH=pdf.internal.pageSize.getHeight();
 const W=1240,Hh=1754,M=70,sh=SHOP.name||'Kamy vải';let first=true,page=0;
 const newPage=()=>{const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,Hh);page++;
  g.fillStyle='#111';g.font='700 28px system-ui,-apple-system,Segoe UI,Roboto,Arial';g.fillText(sh.toUpperCase(),M,M);g.font='400 22px system-ui,Arial';g.fillStyle='#555';g.fillText('Chứng từ chuyển khoản · '+lab,M,M+34);g.textAlign='right';g.fillText('Trang '+page,W-M,M);g.textAlign='left';
  g.strokeStyle='#ddd';g.lineWidth=2;g.beginPath();g.moveTo(M,M+56);g.lineTo(W-M,M+56);g.stroke();return{c,g}};
 const flush=c=>{if(!first)pdf.addPage();first=false;pdf.addImage(c.toDataURL('image/jpeg',0.82),'JPEG',0,0,PW,PH)};
 const fit=(g,t,maxW)=>{let s=String(t);while(g.measureText(s).width>maxW&&s.length>3)s=s.slice(0,-2);return s===String(t)?s:s+'…'};
 // trang tổng hợp
 const tin=L.filter(x=>x.sign>0).reduce((s,x)=>s+x.amt,0),tout=L.filter(x=>x.sign<0).reduce((s,x)=>s+x.amt,0),ni=L.reduce((s,x)=>s+x.imgs.length,0);
 let P=newPage(),y=M+120;P.g.fillStyle='#111';P.g.font='800 44px system-ui,Arial';P.g.fillText('BẢNG KÊ CHỨNG TỪ CHUYỂN KHOẢN',M,y);y+=50;P.g.font='400 24px system-ui,Arial';P.g.fillStyle='#444';
 for(const t of [lab,[SHOP.phone,SHOP.addr].filter(Boolean).join(' · '),'Lập lúc '+when(Date.now())+(myName?' · '+myName:''),`${L.length} khoản · ${ni} ảnh · tiền vào ${money(tin)} · tiền ra ${money(tout)}`]){if(t){P.g.fillText(t,M,y);y+=34}}
 y+=20;const cols=[[M,'STT'],[M+70,'Ngày'],[M+220,'Hạng mục'],[M+520,'Người, số phiếu'],[W-M-120,'Số tiền'],[W-M,'Ảnh']];
 const head=()=>{P.g.fillStyle='#f1efec';P.g.fillRect(M,y-30,W-2*M,44);P.g.fillStyle='#111';P.g.font='700 20px system-ui,Arial';cols.forEach(([x,t],i)=>{P.g.textAlign=i>=4?'right':'left';P.g.fillText(t,i>=4?x-10:x+8,y)});P.g.textAlign='left';y+=44};
 head();P.g.font='400 20px system-ui,Arial';
 L.forEach((x,i)=>{if(y>Hh-M-20){flush(P.c);P=newPage();y=M+110;head();P.g.font='400 20px system-ui,Arial'}P.g.fillStyle=i%2?'#fff':'#fafafa';P.g.fillRect(M,y-28,W-2*M,40);P.g.fillStyle='#222';
  P.g.fillText(String(i+1),M+8,y);P.g.fillText(fdate(x.at),M+70,y);P.g.fillText(fit(P.g,DCAT[x.cat],290),M+220,y);P.g.fillText(fit(P.g,x.who+(x.no?' · '+x.no:''),W-M-130-(M+520)-10),M+520,y);P.g.textAlign='right';P.g.fillStyle=x.sign>0?'#15803d':'#b91c1c';P.g.fillText((x.sign<0?'−':'')+money(x.amt),W-M-130,y);P.g.fillStyle=x.imgs.length?'#222':'#dc2626';P.g.fillText(x.imgs.length?String(x.imgs.length):'thiếu',W-M-10,y);P.g.textAlign='left';y+=40});
 y+=40;if(y<Hh-M-120){P.g.font='700 22px system-ui,Arial';P.g.fillStyle='#111';P.g.fillText('Người lập',M+80,y);P.g.fillText('Chủ cửa hàng',W-M-260,y)}
 flush(P.c);
 // trang ảnh: 2 ảnh mỗi trang
 const items=L.flatMap(x=>x.imgs.map((id,k)=>({x,id,k})));let slot=0;P=null;let n=0;
 for(const it of items){n++;prog?.(n+'/'+items.length);if(!P||slot===2){if(P)flush(P.c);P=newPage();slot=0}const top=M+90+slot*((Hh-M-90-M)/2),bh=(Hh-M-90-M)/2-20,capH=120;
  const g=P.g,x=it.x;g.fillStyle='#f7f6f4';g.fillRect(M,top,W-2*M,bh);g.strokeStyle='#e5e2dd';g.strokeRect(M,top,W-2*M,bh);
  g.fillStyle='#111';g.font='700 24px system-ui,Arial';g.fillText(fit(g,`${fdate(x.at)} · ${DCAT[x.cat]}${x.no?' · '+x.no:''}`,W-2*M-300),M+20,top+38);g.textAlign='right';g.fillStyle=x.sign>0?'#15803d':'#b91c1c';g.fillText((x.sign<0?'−':'')+money(x.amt),W-M-20,top+38);g.textAlign='left';
  g.fillStyle='#555';g.font='400 20px system-ui,Arial';g.fillText(fit(g,[x.who,x.note,x.by?'ghi bởi '+x.by:'',x.imgs.length>1?'ảnh '+(it.k+1)+'/'+x.imgs.length:''].filter(Boolean).join(' · '),W-2*M-40),M+20,top+72);
  try{const bm=await imgBitmap(it.id);const aw=W-2*M-40,ah=bh-capH;const s=Math.min(aw/bm.width,ah/bm.height);const w=bm.width*s,h=bm.height*s;g.drawImage(bm,M+20+(aw-w)/2,top+capH-20+(ah-h)/2,w,h)}catch{g.fillStyle='#dc2626';g.fillText('(không tải được ảnh)',M+20,top+capH+30)}
  slot++}
 if(P)flush(P.c);return new Uint8Array(pdf.output('arraybuffer'))}
