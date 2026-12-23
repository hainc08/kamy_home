/* ================= SỐ DƯ ĐẦU KỲ: tồn kho và công nợ khi bắt đầu dùng app ================= */
let OBS=null,OBD=null;
const obNum=v=>typeof v==='number'?v:mon(v);
function obDate(v,def){if(v==null||v==='')return def;if(typeof v==='number'&&v>20000&&v<80000)return Math.round((v-25569)*864e5)+new Date().getTimezoneOffset()*6e4+7*36e5;
 const m=String(v).trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);if(m){const y=+m[3]<100?2000+ +m[3]:+m[3];return new Date(y,+m[2]-1,+m[1],7).getTime()}
 const t=Date.parse(v);return isFinite(t)?t:def}
const obHead=r=>r.map(x=>norm(String(x??'')).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim());
function obUnit(v){const s=norm(String(v||'')).replace(/[^a-z]/g,'');return /^y|yard|ya/.test(s)?'yd':/^k|kg|ky|can/.test(s)?'kg':'m'}
function obKind(v){const s=norm(String(v||''));return /ncc|nha cung|cung cap|xuong|supplier/.test(s)?'supplier':/chi phi|van chuyen|hoa hong|dich vu|giao hang|nha xe|service/.test(s)?'service':'customer'}
const obKL=k=>k==='supplier'?'NCC':k==='service'?'Chi phí':'Khách';
/* đọc file mẫu (Excel, CSV) ngay trên máy, không cần AI */
async function obReadSheet(f){await xlsLoad();const X=window.XLSX;const wb=X.read(new Uint8Array(await f.arrayBuffer()),{type:'array'});const out=[];
 for(const n of wb.SheetNames){const rows=X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,blankrows:false});out.push(rows)}return out}
/* Tìm cột theo cả chữ (CR-023): "mau" không khớp "ma", "noi dung" không khớp "no". Lượt 1 tiêu đề trùng hẳn, lượt 2 tiêu đề chứa đủ các chữ liền nhau; mỗi cột chỉ cho một ô. */
const obHas=(x,w)=>(' '+x+' ').includes(' '+w+' ');
function obFindCols(rows,want){for(let i=0;i<Math.min(rows.length,12);i++){const h=obHead(rows[i]||[]);const c={},used=new Set();
 for(const fit of [(x,w)=>x===w,obHas])for(const [k,keys] of Object.entries(want)){if(c[k]!=null)continue;for(const w of keys){const j=h.findIndex((x,j)=>!used.has(j)&&fit(x,w));if(j>=0){c[k]=j;used.add(j);break}}}
 if(c.name!=null||c.code!=null)return{i,c}}return null}
function obStockFromRows(rows){const f=obFindCols(rows,{code:['ma vai','ma hang','ma'],name:['ten vai','ten hang','ten'],unit:['don vi','dvt'],color:['mau'],lens:['tung cay','so met','so yard','so luong cay','cay'],bulk:['ton ky truoc','ton gop'],cost:['gia von','gia nhap','von'],price:['gia ban']});if(f&&f.c.lens!=null&&f.c.lens===f.c.bulk)delete f.c.lens;if(!f||f.c.code==null||(f.c.lens==null&&f.c.bulk==null))return null;
 const o=[];for(const r of rows.slice(f.i+1)){const g=k=>f.c[k]!=null?r[f.c[k]]:'';const code=String(g('code')??'').trim().toUpperCase();if(!code)continue;
  const L=f.c.lens==null?[]:typeof g('lens')==='number'?[g('lens')]:lens(g('lens')),bv=g('bulk'),B=r2(typeof bv==='number'?bv:dec(bv));o.push({code,name:String(g('name')??'').trim(),unit:obUnit(g('unit')),color:String(g('color')??'').trim(),lens:L,bulk:B>0?B:0,cost:obNum(g('cost')),price:obNum(g('price'))})}return o}
function obDebtFromRows(rows){const f=obFindCols(rows,{kind:['loai'],name:['ten'],phone:['sdt','dien thoai','so dt'],cny:['theo te','so te','nhan dan te'],rate:['ty gia'],amount:['so no','no','so tien'],date:['ngay'],note:['ghi chu']});if(!f||f.c.name==null||f.c.amount==null)return null;
 const o=[];for(const r of rows.slice(f.i+1)){const g=k=>f.c[k]!=null?r[f.c[k]]:'';const name=String(g('name')??'').trim();if(!name)continue;const kd=obKind(g('kind')),cny=kd==='supplier'?r2c(typeof g('cny')==='number'?g('cny'):decV(g('cny'))):0,rate=cny?obNum(g('rate')):0;let amount=obNum(g('amount'));if(cny&&rate)amount=Math.round(cny*rate);o.push({kind:kd,name,phone:String(g('phone')??'').trim(),amount,...(cny?{cny,rate}:{}),date:g('date'),note:String(g('note')??'').trim()})}return o}
async function obTpl(which){if(!DL)return toast('Máy này chưa cho lưu file');await xlsLoad();const X=window.XLSX;const wb=X.utils.book_new();
 const S=which==='s'?[['Mã vải','Tên vải','Đơn vị (m / yd / kg)','Màu','Số mét từng cây (cách nhau dấu cách, VD: 50 48,5 52 hoặc 10x50)','Tồn kỳ trước: tổng, không kiểm từng cuộn (VD: 1250,5)','Giá vốn 1 đơn vị (đ)','Giá bán 1 đơn vị (đ)'],['K01','Kate Ý','m','Đen','50 48,5 52','','45000','70000'],['K01','Kate Ý','m','Trắng','10x50','','45000','70000'],['L02','Lụa satin','yd','Kem','60 58','','38000','65000'],['K02','Kaki thun','m','Xám','','1250,5','40000','65000']]
  :[['Loại (Khách / NCC / Chi phí)','Tên','Số điện thoại','Số nợ (đ)','Ngày phát sinh (dd/mm/yyyy)','Ghi chú','Nợ theo tệ (¥, chỉ NCC tính theo tệ)','Tỷ giá (đ/tệ)'],['Khách','Chị Lan chợ Tân Bình','0909123456','12500000','01/12/2026','Nợ cũ sổ tay','',''],['NCC','Xưởng dệt Minh Phát','0918000111','30000000','25/11/2026','Còn nợ tiền hàng','',''],['NCC','Xưởng Quảng Châu','','','25/11/2026','Nợ bằng tệ','8500,5','3650'],['Chi phí','Xe Phương Trang','0907000222','1200000','30/11/2026','Còn nợ phí chở hàng','','']];
 const ws=X.utils.aoa_to_sheet(S);ws['!cols']=S[0].map((h,i)=>({wch:(i===4||i===5)&&which==='s'?40:Math.max(14,String(h).length+2)}));X.utils.book_append_sheet(wb,ws,which==='s'?'Ton kho':'Cong no');
 const fn=(which==='s'?'mau-ton-kho-dau-ky':'mau-cong-no-dau-ky')+'.xlsx';const r=await DL.save({filename:fn,data:new Uint8Array(X.write(wb,{type:'array',bookType:'xlsx'}))});toast(r?.status==='saved'?'Đã lưu '+fn+'. Điền xong thì chọn lại file đó ở đây.':'Chưa lưu được file',4500)}
async function obAI(which,A){if(!sample)throw{code:'not_granted'};const {imgs,txt}=atSplit(A);
 const prompt=which==='s'?`Đọc ảnh, file sổ sách tồn kho vải của một cửa hàng (tiếng Việt, có thể viết tay) và chuyển thành JSON để nhập TỒN KHO ĐẦU KỲ.
Trả về đúng JSON: {"items":[{"code":"mã vải (viết hoa)","name":"tên vải","unit":"m" hoặc "yd" hoặc "kg","color":"màu","lens":[số mét (yard, kg) của TỪNG cây, mỗi cây một số],"bulk":tổng số mét (yard, kg) khi sổ chỉ ghi tổng, không chia từng cây (0 nếu đã có lens),"cost":giá vốn 1 đơn vị (số đ, 0 nếu không có),"price":giá bán 1 đơn vị (số đ, 0 nếu không có)}]}
Mỗi mã + màu là một dòng. Ghi "10 cây x 50m" thì lens là mười số 50. Chỉ ghi tổng số mét không rõ từng cây thì lens là [] và bulk là tổng đó. "65k" = 65000. Không bịa dòng không có.${txt?'\n'+txt:''}`
 :`Đọc ảnh, file sổ ghi nợ của một cửa hàng vải (tiếng Việt, có thể viết tay) và chuyển thành JSON để nhập CÔNG NỢ ĐẦU KỲ.
Trả về đúng JSON: {"items":[{"kind":"customer" nếu là khách nợ shop, "supplier" nếu là nhà cung cấp shop đang nợ, "service" nếu là phí shop còn nợ (xe chở hàng, giao hàng, hoa hồng, cò),"name":"tên","phone":"số điện thoại hoặc rỗng","amount":số tiền nợ (số đ, 0 nếu sổ ghi bằng tệ),"cny":số nợ bằng tệ (nhân dân tệ, ¥, 元) nếu sổ ghi tệ, không có thì 0,"rate":tỷ giá đ/tệ nếu có, không có thì 0,"date":"dd/mm/yyyy hoặc rỗng","note":"ghi chú ngắn"}]}
"12tr5" = 12500000, "800k" = 800000. Không bịa dòng không có.${txt?'\n'+txt:''}`;
 const r=await aiJSON(prompt,imgs.length?{modelTier:'default',images:imgs.map(a=>a.blob)}:{modelTier:'default'});return Array.isArray(r?.items)?r.items:[]}
function obFabOf(code){return fabByCode(code)}
function obPartOf(name,kind){const n=nameKey(name);return Object.keys(PA).find(id=>PA[id].kind===kind&&nameKey(PA[id].name)===n)}
/* lỗi tên của từng dòng {name,kind} trước khi ghi (CR-016): tên của người ở nơi khác hay loại khác, hai dòng cùng tên. '' = ghi được */
function obNameErr(L){const seen={};return L.map(x=>{const n=nameKey(x.name),ex=obPartOf(x.name,x.kind)||'',s=seen[n];if(s!=null&&!(ex&&s&&ex!==s))return 'hai dòng cùng tên '+x.name;seen[n]=ex;if(ex)return '';const c=nameClash(x.name,'',x.kind);return c?clashMsg(x.name,c,x.kind):''})}
function obSPrev(){const box=$('#ob-sp');if(!box)return;if(!OBS){box.innerHTML='';$('#ob-ss').hidden=true;return}
 const L=OBS.filter(x=>x.code&&(x.lens.length||x.bulk>0));const nR=L.reduce((a,x)=>a+x.lens.length,0),nB=L.filter(x=>x.bulk>0).length,val=L.reduce((a,x)=>a+(x.lens.reduce((b,y)=>b+y,0)+(x.bulk||0))*(x.cost||0),0);
 box.innerHTML=`<div class="note ok" style="margin-top:8px">Đọc được <b>${L.length}</b> dòng · <b>${nR}</b> cây${nB?' · <b>'+nB+'</b> dòng tồn kỳ trước':''} · giá trị vốn khoảng <b>${money(Math.round(val))}</b>${OBS.length>L.length?` · bỏ qua ${OBS.length-L.length} dòng thiếu mã hoặc số mét`:''}</div>
 <div class="obt"><table class="it"><thead><tr><th>Mã, màu</th><th class="r">Cây</th><th class="r">Tổng</th><th class="r">Giá vốn</th></tr></thead><tbody>${L.map(x=>{const ex=obFabOf(x.code);return `<tr><td><b>${esc(x.code)}</b> ${esc(x.name||(ex?F[ex].name:''))}<small>${esc(x.color||'không màu')} · ${ex?'mã có sẵn':'<b style="color:#b45309">mã mới, sẽ tạo</b>'}${!x.cost?' · <b style="color:#dc2626">chưa có giá vốn</b>':''}</small></td><td class="r">${x.lens.length}${x.bulk>0?'<small>+ kỳ trước '+qf(x.bulk)+'</small>':''}</td><td class="r">${qf(r2(x.lens.reduce((a,b)=>a+b,0)+(x.bulk||0)))} ${x.unit}</td><td class="r">${x.cost?money(x.cost):'—'}</td></tr>`}).join('')}</tbody></table></div>`;
 $('#ob-ss').hidden=!L.length}
function obDPrev(){const box=$('#ob-dp');if(!box)return;if(!OBD){box.innerHTML='';$('#ob-ds').hidden=true;return}
 const L=OBD.filter(x=>x.name&&x.amount),ER=obNameErr(L);const tc=L.filter(x=>x.kind==='customer').reduce((a,x)=>a+x.amount,0),ts=L.filter(x=>x.kind==='supplier').reduce((a,x)=>a+x.amount,0),tv=L.filter(x=>x.kind==='service').reduce((a,x)=>a+x.amount,0);
 box.innerHTML=`<div class="note ok" style="margin-top:8px">Đọc được <b>${L.length}</b> dòng · khách nợ shop <b>${money(tc)}</b> · shop nợ NCC <b>${money(ts)}</b>${tv?` · chi phí còn nợ <b>${money(tv)}</b>`:''}</div>
 <div class="obt"><table class="it"><thead><tr><th>Tên</th><th>Loại</th><th class="r">Số nợ</th></tr></thead><tbody>${L.map((x,i)=>{const ex=obPartOf(x.name,x.kind),old=ex?+PA[ex].ob||0:0;return `<tr><td><b>${esc(x.name)}</b><small>${esc(x.phone||'')}${x.date?' · '+esc(fdate(obDate(x.date,Date.now()))):''} · ${ER[i]?`<b style="color:#dc2626">${esc(ER[i])}</b>`:ex?(old?`<b style="color:#b45309">đã có nợ đầu kỳ ${money(old)}, sẽ thay</b>`:'đã có trong danh sách'):'<b style="color:#b45309">mới, sẽ tạo</b>'}</small></td><td>${obKL(x.kind)}</td><td class="r">${x.cny?cnyF(x.cny)+'<small>'+(x.rate?'× '+(+x.rate).toLocaleString('vi-VN')+' = '+money(x.amount):'<b style="color:#dc2626">thiếu tỷ giá</b>')+'</small>':money(x.amount)}</td></tr>`}).join('')}</tbody></table></div>`;
 $('#ob-ds').hidden=!L.length}
async function obLoad(which,fs){const msg=$('#ob-'+which+'m');msg.hidden=false;msg.className='hint';msg.textContent='Đang đọc file…';
 try{const A=[];let rows=null;
  for(const f of fs){const ext=(f.name.split('.').pop()||'').toLowerCase();
   if(['xlsx','xls','xlsm','ods','csv'].includes(ext)){const sheets=await obReadSheet(f);for(const sh of sheets){const r=which==='s'?obStockFromRows(sh):obDebtFromRows(sh);if(r){rows=(rows||[]).concat(r)}}if(!rows)A.push(...await attRead(f))}
   else A.push(...await attRead(f))}
  if(A.length){msg.textContent='AI đang đọc ảnh, file…';const it=await obAI(which,A);
   const add=which==='s'?it.map(x=>({code:String(x.code||'').trim().toUpperCase(),name:String(x.name||'').trim(),unit:obUnit(x.unit),color:String(x.color||'').trim(),lens:(Array.isArray(x.lens)?x.lens:lens(x.lens)).map(dec).filter(v=>v>0).map(r2),bulk:r2(dec(x.bulk))>0?r2(dec(x.bulk)):0,cost:obNum(x.cost),price:obNum(x.price)}))
    :it.map(x=>({kind:x.kind==='supplier'?'supplier':'customer',name:String(x.name||'').trim(),phone:String(x.phone||'').trim(),amount:obNum(x.amount),date:x.date||'',note:String(x.note||'').trim()}));rows=(rows||[]).concat(add)}
  if(!rows||!rows.length){msg.className='note';msg.textContent='Không đọc được dòng nào. Hãy dùng file Excel mẫu, giữ nguyên dòng tiêu đề.';return}
  if(which==='s')OBS=rows;else OBD=rows;msg.hidden=true;which==='s'?obSPrev():obDPrev()}
 catch(e){msg.className='note';msg.innerHTML=e?.code?esc(aiErr(e,'đọc file').replace(/<[^>]+>/g,'')):'Không đọc được file: '+esc(e?.message||'lỗi')}}
async function obSaveStock(btn){if(!need())return;const L=(OBS||[]).filter(x=>x.code&&(x.lens.length||x.bulk>0));if(!L.length)return;
 {const offs=offOf(L.map(x=>obFabOf(x.code)));if(offs.length)return toast('Mã '+offs.join(', ')+' đã dừng kinh doanh. Mở lại ở ⚙ Cài đặt › Mã dừng kinh doanh rồi nhập.',6000)}
 const at=obDate($('#ob-d').value?$('#ob-d').value.split('-').reverse().join('/'):'',Date.now());const old=MV.filter(m=>m.type==='open');
 if(old.length&&!await ask(`Đã có ${old.length} phiếu tồn đầu kỳ (${old.map(m=>m.no).join(', ')}). Nhập thêm phiếu nữa?`,'Nhập thêm',false))return;if(!await clGate(at,'tồn đầu kỳ'))return;
 busy(btn,true);try{const W=[],mref=db.collection('moves').doc(),lines=[],K=dec(defK())||0.9144;let total=0,nR=0,nF=0,nB=0;
  for(const x of L){let fab=obFabOf(x.code);const conv=x.unit==='yd',u=conv?'m':x.unit,cpu=conv?Math.round((x.cost||0)/K):(x.cost||0),ppu=conv?Math.round((x.price||0)/K):(x.price||0);
   if(!fab){const ref=db.collection('fabrics').doc();const d={code:x.code,name:x.name||x.code,comp:'',width:'',unit:u,cost:cpu,price:ppu,colors:x.color?[x.color]:[],min:0,note:'',imgs:[],at};W.push(ref.set(d));F[ref.id]=d;fab=ref.id;nF++}
   else{const f=F[fab];const nf={...f};let ch=false;if(x.color&&!(f.colors||[]).some(c=>norm(c)===norm(x.color))){nf.colors=[...(f.colors||[]),x.color];ch=true}if(!+f.cost&&cpu){nf.cost=cpu;ch=true}if(!+f.price&&ppu){nf.price=ppu;ch=true}if(ch){W.push(db.doc('fabrics/'+fab).set(nf));F[fab]=nf}}
   const f=F[fab],ids=[],Ls=[];let k=0;for(const raw of x.lens){k++;const len=conv?Math.round(raw*K*100)/100:raw;Ls.push(len);const rr=db.collection('rolls').doc();const rd={fab,color:x.color,lot:'Đầu kỳ',n:k,len,left:len,cost:cpu,unit:f.unit||u,src:mref.id,at,open:1,...(conv?{yd:raw}:{})};W.push(rr.set(rd));RL[rr.id]=rd;ids.push(rr.id);nR++}
   const q=r2(Ls.reduce((a,b)=>a+b,0));if(Ls.length){total+=Math.round(q*cpu);lines.push({fab,color:x.color,lot:'Đầu kỳ',lens:Ls,qty:q,price:cpu,cost:cpu,rolls:ids,...(conv?{yd:x.lens,k:K}:{})})}
   if(x.bulk>0){const len=conv?Math.round(x.bulk*K*100)/100:x.bulk,rr=db.collection('rolls').doc();const rd={fab,color:x.color,lot:'Tồn kỳ trước',n:0,len,left:len,cost:cpu,unit:f.unit||u,src:mref.id,at,open:1,bulk:1,...(conv?{yd:x.bulk}:{})};W.push(rr.set(rd));RL[rr.id]=rd;nB++;total+=Math.round(len*cpu);lines.push({fab,color:x.color,lot:'Tồn kỳ trước',lens:[len],qty:len,price:cpu,cost:cpu,rolls:[rr.id],bulk:1,...(conv?{yd:[x.bulk],k:K}:{})})}}
  const mv={type:'open',no:slipNo('DK',at),partner:'',lines,total,note:'Tồn kho đầu kỳ (không tính vào chi phí, lãi lỗ, dòng tiền)',at,by:myName};W.push(mref.set(mv));
  for(let i=0;i<W.length;i+=40)await Promise.all(W.slice(i,i+40));upd1(MV,{...mv,id:mref.id},1);OBS=null;logIt('open','Tồn đầu kỳ '+mv.no+' · '+nR+' cây'+(nB?' · '+nB+' tồn kỳ trước':'')+' · '+money(total),mref.id);
  busy(btn,false);obSPrev();toast(`Đã nhập ${nR} cây${nB?' và '+nB+' dòng tồn kỳ trước':''} vào kho${nF?', tạo '+nF+' mã mới':''}`,4500);later(render);obList()}catch(er){busy(btn,false);toast('Chưa lưu được: '+wErr(er),5000)}}
async function obSaveDebt(btn){if(!need())return;const L=(OBD||[]).filter(x=>x.name&&x.amount);if(!L.length)return;const er=obNameErr(L).filter(Boolean);if(er.length)return toast(er.length+' dòng trùng tên, xem chữ đỏ trong bảng. Sửa tên trong file rồi chọn lại.',5000);const def=obDate($('#ob-d').value?$('#ob-d').value.split('-').reverse().join('/'):'',Date.now());
 const doi=L.filter(x=>{const p=PA[obPartOf(x.name,x.kind)];return p&&(+p.ob||+p.obCny)&&((+p.ob||0)!==x.amount||(+p.obCny||0)!==(x.kind==='supplier'&&+x.cny||0))});
 if(doi.length&&!await gate(`Đổi nợ đầu kỳ đã có của ${doi.length===1?'<b>'+esc(doi[0].name)+'</b>':doi.length+' người'} cần mật mã`))return;
 busy(btn,true);try{const W=[];let nN=0,nU=0;
  for(const x of L){const at=obDate(x.date,def);const id=obPartOf(x.name,x.kind);
   const cx=x.cny&&x.kind==='supplier'?{cur:'cny',rate:x.rate,obCny:x.cny}:{};
   if(id){const p=PA[id];const np={...p,ob:x.amount,obAt:at,...cx,...(x.note?{obNote:x.note}:{}),...(!p.phone&&x.phone?{phone:x.phone}:{})};if(!x.cny)delete np.obCny;W.push(db.doc('partners/'+id).set(np));PA[id]=np;nU++}
   else{const ref=db.collection('partners').doc();const d={kind:x.kind,name:x.name,phone:x.phone,addr:'',note:'',at,ob:x.amount,obAt:at,...cx,...(x.kind==='service'?{role:'other'}:{}),...(x.note?{obNote:x.note}:{})};W.push(ref.set(d));PA[ref.id]=d;nN++}}
  for(let i=0;i<W.length;i+=40)await Promise.all(W.slice(i,i+40));const tot=L.reduce((a,x)=>a+x.amount,0);logIt('open','Nợ đầu kỳ '+L.length+' người · '+money(tot),'');OBD=null;busy(btn,false);obDPrev();toast(`Đã ghi nợ đầu kỳ cho ${L.length} người${nN?' (tạo mới '+nN+')':''}`,4500);later(render);obList()}catch(er){busy(btn,false);toast('Chưa lưu được: '+wErr(er),5000)}}
function obList(){const b=$('#ob-l');if(!b)return;const ms=MV.filter(m=>m.type==='open'),ps=Object.entries(PA).filter(([,p])=>+p.ob);
 b.innerHTML=ms.length||ps.length?`<h3 style="margin:18px 0 6px">Đã nhập</h3>${ms.map(m=>`<button class="obr" data-obm="${esc(m.id)}"><b>📦 ${esc(m.no)}</b> · ${fdate(m.at)} · ${(()=>{const n=(m.lines||[]).filter(l=>!l.bulk).reduce((a,l)=>a+(l.rolls||[]).length,0),g=r2((m.lines||[]).filter(l=>l.bulk).reduce((a,l)=>a+(+l.qty||0),0));return (n?n+' cây':'')+(n&&g?' + ':'')+(g?'tồn kỳ trước '+qf(g):'')||'0 cây'})()} · ${money(m.total)}<small>Bấm để xem, hủy phiếu (cần mật mã)</small></button>`).join('')}
 ${ps.length?`<div class="obr" style="cursor:default"><b>💰 Nợ đầu kỳ: ${ps.length} người</b> · khách nợ ${money(ps.filter(([,p])=>p.kind==='customer').reduce((a,[,p])=>a+(+p.ob||0),0))} · nợ NCC ${money(ps.filter(([,p])=>p.kind==='supplier').reduce((a,[,p])=>a+(+p.ob||0),0))}${ps.some(([,p])=>p.kind==='service')?' · chi phí còn nợ '+money(ps.filter(([,p])=>p.kind==='service').reduce((a,[,p])=>a+(+p.ob||0),0)):''}<small>Sửa: Khách, công nợ → tab Khách hàng, Nhà cung cấp hoặc Chi phí → 📥 Nhập … đầu kỳ</small></div>`:''}`:''}
function obQuick(kind,back){if(!(full||R('p_pay')))return toast('Bạn chưa được cấp quyền nhập nợ đầu kỳ');if(!need())return;
 const svc=kind==='service',sup=isOwe(kind),canNew=full||R('p_edit');
 const lab=svc?'Chi phí còn nợ đầu kỳ':sup?'Nợ nhà cung cấp đầu kỳ':'Nợ khách hàng đầu kỳ',who=svc?'người nhận chi phí':sup?'nhà cung cấp':'khách';
 const L=Object.entries(PA).filter(([,p])=>p.kind===kind).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'vi'));
 const fmt=v=>+v?(+v).toLocaleString('vi-VN'):'',fmtC=v=>+v?r2c(v).toLocaleString('vi-VN',{maximumFractionDigits:2}):'';const CY={};for(const [id,p] of L)CY[id]=isCny(p);
 const V={};for(const [id,p] of L)V[id]=CY[id]?fmtC(obCnyOf(p,pRate(id))):fmt(p.ob);let NW=[];const anyC=Object.values(CY).some(Boolean);
 let RT=(()=>{for(const [id] of L)if(CY[id]){const r=pRate(id);if(r)return r}return mon(LSG('rate'))})();
 const ats=L.map(([,p])=>+p.ob?p.obAt:0).filter(Boolean),t0=new Date(ats.length?Math.min(...ats):Date.now()),dv=t0.getFullYear()+'-'+pad(t0.getMonth()+1)+'-'+pad(t0.getDate());
 sheet(`<div class="row" style="justify-content:space-between;align-items:flex-start"><h2 style="margin:0">📥 ${lab}</h2><button class="btn back s" data-x>Đóng</button></div>
 <p class="hint" style="margin:6px 0 10px">Gõ số ${svc?'shop còn nợ phí (xe chở hàng, giao hàng, hoa hồng…)':sup?'shop còn nợ nhà cung cấp':'khách còn nợ shop'} từ trước khi dùng app, cạnh từng tên. Để trống là không có nợ cũ. Số này <b>không tính vào chi phí, lãi lỗ, dòng tiền</b>; nó cộng vào công nợ, sau đó ${sup?'trả':'thu'} tiền như bình thường.</p>
 <label class="f" for="oq-d">Ngày chốt số dư</label><input id="oq-d" class="in" type="date" value="${dv}" style="max-width:200px">
 ${kind==='supplier'?`<div id="oq-rw"${anyC?'':' hidden'}><label class="f" for="oq-r">Tỷ giá cho NCC tính theo tệ (đ/tệ)</label><input id="oq-r" class="in" inputmode="numeric" value="${RT?RT.toLocaleString('vi-VN'):''}" placeholder="VD: 3.650" style="max-width:200px"></div>`:''}
 ${L.length>6?`<div class="bar" style="margin-top:10px"><input id="oq-q" placeholder="Tìm tên…" autocomplete="off"></div>`:''}
 <div id="oq-l" style="margin-top:6px">${L.map(([id,p])=>{const b=balance(id);const cb=CY[id]?cnyBal(id):0;return `<div class="oqr" data-oqr="${esc(id)}" data-nm="${esc(norm(p.name+' '+(p.phone||'')))}"><div><b>${esc(p.name)}</b><small>${esc(p.phone||'')}${p.phone?' · ':''}${CY[id]?'tính theo tệ · '+(cb>0?'đang nợ '+cnyF(cb)+' · '+money(b):'không nợ'):b>0?(sup?'shop đang nợ ':'đang nợ ')+money(b):b<0?'dư '+money(-b):'không nợ'}</small></div><input class="in" data-oq="${esc(id)}" inputmode="${CY[id]?'decimal':'numeric'}" value="${V[id]}" placeholder="${CY[id]?'¥ tệ':'0'}"></div>`}).join('')||`<div class="hint">Chưa có ${who} nào${canNew?'. Bấm nút dưới để thêm.':'.'}</div>`}</div>
 <div id="oq-n"></div>${canNew?`<button class="btn g s" data-oqadd style="margin-top:8px">＋ Thêm ${who} mới</button>`:''}
 <div id="oq-t" class="note" style="margin-top:12px"></div>
 <div class="row" style="margin-top:10px"><button class="btn" data-oqsv>✓ Lưu ${svc?'chi phí':'nợ'} đầu kỳ</button><button class="btn g" data-x>Hủy</button></div>
 ${full?`<p class="hint" style="margin-top:10px">Có sẵn file Excel hoặc ảnh sổ nợ? <button class="btn g s" data-oqxl>📄 Nhập từ Excel, ảnh sổ</button></p>`:''}`);
 const vOf=id=>CY[id]?r2c(decV(V[id])):mon(V[id]);const chg=id=>CY[id]?vOf(id)!==r2c(obCnyOf(PA[id],pRate(id))):vOf(id)!==(+PA[id]?.ob||0)||(!!+PA[id]?.obCny&&!vOf(id));
 const drawN=()=>{const b=$('#oq-n');if(!b)return;b.innerHTML=NW.map((n,i)=>`<div class="oqn"><div class="row" style="margin:0"><input class="in" data-nw="${i}" data-k="name" value="${esc(n.name)}" placeholder="Tên ${who}" style="flex:2"><button class="btn g s" data-nwdel="${i}">✕</button></div><div class="row"><input class="in" data-nw="${i}" data-k="phone" value="${esc(n.phone)}" inputmode="tel" placeholder="Số điện thoại" style="flex:1">${kind==='supplier'?`<select class="in" data-nw="${i}" data-k="cur" style="flex:none;width:86px"><option value="vnd"${n.cur!=='cny'?' selected':''}>đ</option><option value="cny"${n.cur==='cny'?' selected':''}>¥ tệ</option></select>`:''}<input class="in" data-nw="${i}" data-k="amt" value="${esc(n.amt)}" inputmode="${n.cur==='cny'?'decimal':'numeric'}" placeholder="${n.cur==='cny'?'Số tệ':'Số nợ, VD: 12tr5'}" style="flex:1;text-align:right"></div>${svc?`<div class="row"><select class="in" data-nw="${i}" data-k="role" style="flex:1">${Object.entries(SROLE).map(([k,l])=>`<option value="${k}"${k===n.role?' selected':''}>${l}</option>`).join('')}</select></div>`:''}</div>`).join('');sum()};
 const nwV=x=>x.cur==='cny'?r2c(decV(x.amt)):mon(x.amt);
 const sum=()=>{let t=0,tc=0,n=0;for(const [id] of L){const v=vOf(id);if(v){CY[id]?tc+=v:t+=v;n++}}for(const x of NW){const v=nwV(x);if(x.name.trim()&&v){x.cur==='cny'?tc+=v:t+=v;n++}}
  const c=L.filter(([id])=>chg(id)).length+NW.filter(x=>x.name.trim()&&nwV(x)).length;const r=mon($('#oq-r')?.value);
  const rw=$('#oq-rw');if(rw)rw.hidden=!(anyC||NW.some(x=>x.cur==='cny'));
  const e=$('#oq-t');if(e)e.innerHTML=`Tổng ${svc?'chi phí còn nợ':sup?'shop nợ NCC':'khách nợ shop'} đầu kỳ: <b>${money(t)}</b>${tc?` + <b>${cnyF(tc)}</b>${r?' (≈ '+money(Math.round(tc*r))+')':''}`:''} · ${n} ${who}${c?` · <b style="color:#b45309">${c} chỗ chưa lưu</b>`:''}`;
  $$('#oq-l [data-oqr]').forEach(r=>r.classList.toggle('chg',chg(r.dataset.oqr)))};
 sum();
 $('#sh').oninput=e=>{const t=e.target;if(t.id==='oq-q'){const q=norm(t.value);$$('#oq-l [data-oqr]').forEach(r=>r.hidden=!!q&&!r.dataset.nm.includes(q));return}
  if(t.dataset.oq){V[t.dataset.oq]=t.value;sheetDirty=true;return sum()}
  if(t.id==='oq-r')return sum();
  if(t.dataset.nw!=null){NW[+t.dataset.nw][t.dataset.k]=t.value;sheetDirty=true;return sum()}};
 $('#sh').onchange=e=>{const t=e.target;if(t.dataset.nw!=null&&t.dataset.k==='role')NW[+t.dataset.nw].role=t.value;if(t.dataset.nw!=null&&t.dataset.k==='cur'){NW[+t.dataset.nw].cur=t.value;drawN()}};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('x' in d){if(sheetDirty&&!await ask('Bạn đang nhập dở, đóng lại thì những gì chưa lưu sẽ mất. Đóng không?','Đóng'))return;sheetDirty=false;return back?back():close()}
  if('oqxl' in d){if(sheetDirty&&!await ask('Bỏ phần đang gõ dở để chuyển sang nhập bằng Excel?','Chuyển'))return;sheetDirty=false;return obView()}
  if('oqadd' in d){NW.push({name:'',phone:'',amt:'',role:'other',cur:'vnd'});drawN();setTimeout(()=>$(`#oq-n [data-nw="${NW.length-1}"][data-k="name"]`)?.focus(),30);return}
  if(d.nwdel!=null){NW.splice(+d.nwdel,1);return drawN()}
  if(!('oqsv' in d)||!need())return;
  const dv2=$('#oq-d').value,at=dv2?new Date(dv2+'T07:00').getTime():Date.now();
  const RTn=mon($('#oq-r')?.value);
  const up=L.filter(([id])=>chg(id)).map(([id,p])=>({id,p,v:vOf(id),c:CY[id]}));
  const bad=NW.find(x=>!x.name.trim()&&nwV(x));if(bad)return toast('Dòng mới có số nợ nhưng chưa có tên');
  const add=[];for(const x of NW){const name=x.name.trim(),v=nwV(x),c=kind==='supplier'&&x.cur==='cny';if(!name)continue;const ex=obPartOf(name,kind);
   if(ex){const o=up.find(u=>u.id===ex);if(o){o.v=v;o.c=c}else up.push({id:ex,p:PA[ex],v,c});continue}add.push({name,phone:x.phone.trim(),v,c,role:x.role||'other'})}
  const ne=obNameErr(add.map(a=>({name:a.name,kind}))).find(Boolean);if(ne)return toast(ne,5000);
  if([...up,...add].some(u=>u.c&&u.v)&&!(RTn>0))return toast('Gõ tỷ giá (đ/tệ) cho NCC tính theo tệ');
  if(!up.length&&!add.length)return toast('Chưa có gì thay đổi');
  const old=up.filter(u=>+u.p.ob);if(old.length&&!await gate(`Đổi nợ đầu kỳ đã có của ${old.length===1?'<b>'+esc(old[0].p.name)+'</b>':old.length+' '+who} cần mật mã`))return;
  busy(b,true);try{const W=[];
   for(const u of up){const np={...u.p};if(u.c){np.cur='cny';if(!mon(np.rate))np.rate=RTn}if(u.v){np.ob=u.c?Math.round(u.v*RTn):u.v;if(u.c)np.obCny=u.v;else delete np.obCny;np.obAt=at}else{delete np.ob;delete np.obAt;delete np.obNote;delete np.obCny}W.push(()=>db.doc('partners/'+u.id).set(np).then(()=>{PA[u.id]=np}))}
   for(const a of add){const ref=db.collection('partners').doc();const nd={kind,name:a.name,phone:a.phone,addr:'',note:'',at,...(svc?{role:a.role}:{}),...(a.c?{cur:'cny',rate:RTn}:{}),...(a.v?{ob:a.c?Math.round(a.v*RTn):a.v,obAt:at,...(a.c?{obCny:a.v}:{})}:{})};W.push(()=>ref.set(nd).then(()=>{PA[ref.id]=nd}))}
   await Promise.all(W.map(f=>f())); // một gói: ghi hết hoặc không ghi gì
   const tot=up.reduce((a,u)=>a+u.v,0)+add.reduce((a,x)=>a+x.v,0);
   const fv=u=>u.c?cnyF(u.v):money(u.v);logIt('open',lab+': '+[...up.map(u=>u.p.name+' '+(isCny(u.p)?cnyF(obCnyOf(u.p,RTn)):money(+u.p.ob||0))+' → '+fv(u)),...add.map(x=>x.name+' (mới) '+fv(x))].join('; ').slice(0,900),'');
   sheetDirty=false;back?back():close();toast(`Đã lưu ${svc?'chi phí':'nợ'} đầu kỳ cho ${up.length+add.length} ${who}${add.length?' (thêm mới '+add.length+')':''}`,4000);render()}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er),5000)}}}
function obView(){if(!full)return toast('Chỉ chủ shop hoặc quản lý mới nhập số dư đầu kỳ');tPush();
 const td=new Date();sheet(`<h2 style="margin:0">📥 Số dư đầu kỳ</h2>
 <p class="hint" style="margin:4px 0 10px">Dùng khi bắt đầu dùng app ở cửa hàng đang bán: đưa hàng còn trong kho và nợ cũ vào app. Phần này <b>không tính vào chi phí, lãi lỗ, dòng tiền</b>, chỉ làm số dư ban đầu.</p>
 <label class="f" for="ob-d">Ngày chốt số dư</label><input id="ob-d" class="in" type="date" value="${td.getFullYear()}-${pad(td.getMonth()+1)}-${pad(td.getDate())}" style="max-width:200px">
 <div class="obsec"><div class="obh"><span>1</span>Tồn kho đầu kỳ</div>
  <p class="hint" style="margin:4px 0 8px">Mỗi dòng: mã vải, màu, số mét từng cây, giá vốn. Không muốn kiểm từng cây thì để trống cột từng cây, ghi tổng vào cột <b>Tồn kỳ trước</b>: app bán dần từ tổng đó. Nhập theo yard thì app tự đổi ra mét như phiếu nhập.</p>
  <div class="row"><button class="btn g s" id="ob-tpl">📄 Tải file Excel mẫu</button><label class="btn s" id="ob-sf" style="display:inline-flex;align-items:center;cursor:pointer">📂 Chọn file đã điền, ảnh sổ<input type="file" id="ob-si" accept=".xlsx,.xls,.xlsm,.ods,.csv,image/*,.pdf" multiple hidden></label></div>
  <div id="ob-sm" class="hint" hidden></div><div id="ob-sp"></div><button class="btn" id="ob-ss" hidden style="width:100%;margin-top:8px">✓ Lưu tồn đầu kỳ vào kho</button></div>
 <div class="obsec"><div class="obh"><span>2</span>Công nợ đầu kỳ</div>
  <p class="hint" style="margin:4px 0 8px">Khách đang nợ shop, shop đang nợ nhà cung cấp, và chi phí shop còn nợ (xe chở hàng, hoa hồng…). Nhập tay từng người thì vào <b>Khách, công nợ</b> → nút <b>📥 Nhập … đầu kỳ</b> ở mỗi tab. Tên trùng thì cập nhật, tên mới thì app tạo luôn. Sau đó thu nợ, nhắc nợ, sao kê như bình thường.</p>
  <div class="row"><button class="btn g s" id="ob-dtpl">📄 Tải file Excel mẫu</button><label class="btn s" id="ob-df" style="display:inline-flex;align-items:center;cursor:pointer">📂 Chọn file đã điền, ảnh sổ<input type="file" id="ob-di" accept=".xlsx,.xls,.xlsm,.ods,.csv,image/*,.pdf" multiple hidden></label></div>
  <div id="ob-dm" class="hint" hidden></div><div id="ob-dp"></div><button class="btn" id="ob-ds" hidden style="width:100%;margin-top:8px">✓ Lưu công nợ đầu kỳ</button></div>
 <div id="ob-l"></div>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Quay lại</button></div>`);
 OBS=null;OBD=null;obList();
 $('#ob-si').onchange=e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)obLoad('s',fs)};$('#ob-di').onchange=e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)obLoad('d',fs)};
 $('#sh').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();
  if(b.id==='ob-tpl')return obTpl('s');if(b.id==='ob-dtpl')return obTpl('d');if(b.id==='ob-ss')return obSaveStock(b);if(b.id==='ob-ds')return obSaveDebt(b);
  if(b.dataset.obm){const m=MV.find(x=>x.id===b.dataset.obm);if(m){tPush();slipView(m.id,m)}}}}
