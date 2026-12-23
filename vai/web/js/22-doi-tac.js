/* ================= ĐỐI TÁC (chọn, thêm nhanh) ================= */
/* Danh sách điểm còn thiếu của phiếu (CR-008): L=[{t: câu báo, s: ô cần điền, f: chỗ gần nhất khi ô đang thu gọn}], bấm dòng nào tới ô đó */
function missDraw(box,L,root){root.querySelectorAll('.miss').forEach(x=>x.classList.remove('miss'));box.hidden=!L.length;
 box.innerHTML=L.length?`<b>Còn thiếu ${L.length} điểm, điền đủ mới lưu được:</b>${L.map((x,i)=>`<button type="button" data-ms="${i}">${esc(x.t)}</button>`).join('')}`:'';
 const el=x=>root.querySelector(x.s)||(x.f&&root.querySelector(x.f));L.forEach(x=>el(x)?.classList.add('miss'));
 box.onclick=e=>{const b=e.target.closest('[data-ms]');if(!b)return;const x=el(L[+b.dataset.ms]);if(!x)return;x.scrollIntoView({block:'center'});x.focus?.({preventScroll:true})}}
/* chi phí phát sinh: trống cả tên và tiền thì thôi, có một thì phải đủ hai */
function missFee(nm,pid,amt,sP,sA){if(amt>0&&!pid)return[{t:`${nm} ${money(amt)}: chưa chọn ${/hoa hồng/i.test(nm)?'người nhận':'đơn vị vận chuyển'}`,s:sP}];if(pid&&!(amt>0))return[{t:`${nm.replace(/^(Phí|Chi phí) vận chuyển/,'Vận chuyển')} của ${pName(pid)}: chưa có số tiền`,s:sA}];return[]}
function partOpts(sel,kind,val,blank){const L=Object.entries(PA).filter(([,p])=>p.kind===kind).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'vi'));
 sel.innerHTML=`<option value="">${esc(blank)}</option>`+L.map(([id,p])=>`<option value="${esc(id)}">${esc(p.name)}${p.phone?' · '+esc(p.phone):''}</option>`).join('');sel.value=PA[val]?val:''}
/* câu báo trùng tên: chỉ nêu tên và nơi, không lộ số điện thoại hay công nợ của nơi kia */
const clashMsg=(name,c,kind)=>c.le?'Tên "Khách lẻ" dành cho khách không ghi tên, đặt tên khác.':`Tên ${c.p.name} đã có ở ${brName(brOf(c.p))}${c.p.kind!==kind?' ('+DKL[c.p.kind]+')':''}. Ghi thêm chữ hoặc số để phân biệt, ví dụ ${freeName(name)}.`;
/* nhóm giá của khách (CR-033) */
const TIERS={'':'Chưa chọn',le:'Khách lẻ',si:'Khách sỉ'};
function partnerForm(kind,id,after,role0,back){const p=id?PA[id]:{kind,role:role0||'ship'};let role=p.role||'ship',tier=TIERS[p.tier]?p.tier:'';let cur=(p.kind||kind)==='supplier'&&isCny(p)?'cny':'vnd';const rt0=id?pRate(id):mon(LSG('rate'));
 sheet(`<h2>${id?'Sửa thông tin':kind==='supplier'?'Thêm nhà cung cấp':kind==='service'?'Thêm người nhận chi phí':'Thêm khách hàng'}</h2>
 ${kind==='service'?`<label class="f">Loại</label><div class="seg" id="pf-r" style="margin:0">${Object.entries(SROLE).map(([k,l])=>`<button data-r="${k}" class="${k===role?'on':''}">${l}</button>`).join('')}</div>`:''}
 <label class="f" for="pf-n">Tên</label><input id="pf-n" class="in" value="${esc(p.name||'')}" placeholder="${kind==='supplier'?'VD: Xưởng dệt Minh Phát':kind==='service'?'VD: Xe Phương Trang, anh Tuấn xe ôm, cò chợ Soái Kình Lâm':'VD: Chị Lan chợ Tân Bình'}"><div id="pf-dup" class="fbdup" hidden></div>
 <label class="f" for="pf-p">Số điện thoại</label><input id="pf-p" class="in" inputmode="tel" value="${esc(p.phone||'')}">
 <label class="f" for="pf-a">Địa chỉ</label><input id="pf-a" class="in" value="${esc(p.addr||'')}">
 ${(p.kind||kind)==='customer'&&(R('p_edit')||R('b_price'))?`<label class="f">Nhóm giá</label><div class="seg" id="pf-t" style="margin:0">${Object.entries(TIERS).map(([k,l])=>`<button type="button" data-tier="${k}" class="${k===tier?'on':''}">${l}</button>`).join('')}</div><div class="hint" style="margin:4px 2px">Khách sỉ tự điền giá sỉ, khách lẻ tự điền giá lẻ. Đã từng mua thì điền giá lần trước.</div>`:''}
 <label class="f" for="pf-o">Ghi chú</label><input id="pf-o" class="in" value="${esc(p.note||'')}" placeholder="VD: khách sỉ, giá riêng…">
 ${kind==='supplier'?`<label class="f">Công nợ với NCC này tính theo</label><div class="seg" id="pf-cur" style="margin:0"><button data-cur="vnd" class="${cur==='vnd'?'on':''}">Tiền Việt (đ)</button><button data-cur="cny" class="${cur==='cny'?'on':''}">Tệ (¥)</button></div><div id="pf-rw"${cur==='cny'?'':' hidden'}><label class="f" for="pf-rt">Tỷ giá (đ/tệ)</label><input id="pf-rt" class="in" inputmode="numeric" value="${rt0?rt0.toLocaleString('vi-VN'):''}" placeholder="VD: 3.650" style="max-width:200px"></div>`:''}
 ${(full||R('p_pay'))?`<label class="f" for="pf-ob">${kind==='service'?'Chi phí còn nợ đầu kỳ':'Nợ đầu kỳ'} <span id="pf-obu">${cur==='cny'?'(¥ tệ)':'(đ)'}</span> <span class="hint" style="margin:0;font-weight:500">${kind==='supplier'?'shop còn nợ NCC này':kind==='service'?'shop còn nợ người này':'khách còn nợ shop'} từ trước khi dùng app</span></label><div class="row" style="flex-wrap:nowrap"><input id="pf-ob" class="in" inputmode="numeric" value="${cur==='cny'?(obCnyOf(p,rt0)?r2c(obCnyOf(p,rt0)).toLocaleString('vi-VN',{maximumFractionDigits:2}):''):+p.ob?(+p.ob).toLocaleString('vi-VN'):''}" placeholder="VD: 12.500.000 hoặc 12tr5" style="flex:2"><input id="pf-od" class="in" type="date" value="${(()=>{const t=new Date(p.obAt||Date.now());return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())})()}" style="flex:1.3"></div>`:''}
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu</button><button class="btn g" data-x>Hủy</button></div>`);
 /* trùng tên: báo ngay dưới ô tên; lk = người cùng là một người ở nơi khác, sẽ nối khi lưu */
 let lk='',lkNo='';const chk=()=>{const nm=$('#pf-n').value,c=nameClash(nm,id,p.kind||kind),o=lk&&RAW.PA[lk],box=$('#pf-dup');box.hidden=!c&&!o;
  const hoi=c&&!c.le&&!lk&&lkNo!==c.id&&canLink()&&c.p.kind===(p.kind||kind)&&!inBr(c.p)&&!linkedOf(id).includes(c.id);
  box.innerHTML=`<div>${c?`<b>${esc(clashMsg(nm,c,p.kind||kind))}</b>`:''}${hoi?`<br>Đây là cùng một người với ${esc(c.p.name)} ở ${esc(brName(brOf(c.p)))}?`:''}${o?`${c?'<br>':''}Sẽ nối với ${esc(o.name)} ở ${esc(brName(brOf(o)))}: hai nơi xem được công nợ của nhau, không cộng chung.`:''}</div>${hoi?`<div class="row"><button class="btn s" data-lky="${esc(c.id)}">Đúng, cùng một người</button><button class="btn g s" data-lkn="${esc(c.id)}">Không phải</button></div>`:o?'<div class="row"><button class="btn g s" data-lkn="">Không nối</button></div>':''}`;return c};
 $('#pf-n').oninput=chk;if(id)chk();
 setTimeout(()=>$('#pf-n')?.focus(),50);
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('lky' in b.dataset||'lkn' in b.dataset){lk=b.dataset.lky||'';lkNo=b.dataset.lkn||'';chk();$('#pf-n').focus();return}if('tier' in b.dataset){tier=b.dataset.tier;$$('#pf-t button').forEach(x=>x.classList.toggle('on',x===b));sheetDirty=true;return}if(b.dataset.r){role=b.dataset.r;$$('#pf-r button').forEach(x=>x.classList.toggle('on',x===b));return}
  if(b.dataset.cur){const nc=b.dataset.cur;if(nc===cur)return;const r=mon($('#pf-rt')?.value),ob=$('#pf-ob');
   if(ob&&ob.value.trim()&&r>0)ob.value=nc==='cny'?r2c(mon(ob.value)/r).toLocaleString('vi-VN',{maximumFractionDigits:2}):Math.round(decV(ob.value)*r).toLocaleString('vi-VN');
   cur=nc;$$('#pf-cur button').forEach(x=>x.classList.toggle('on',x===b));$('#pf-rw').hidden=cur!=='cny';if($('#pf-obu'))$('#pf-obu').textContent=cur==='cny'?'(¥ tệ)':'(đ)';sheetDirty=true;return}if('x' in b.dataset)return id?partnerView(id):back?back():close();if(!('sv' in b.dataset)||!need())return;
  const name=$('#pf-n').value.trim();if(!nameKey(name))return toast('Cần có tên');if(chk()){$('#pf-n').focus();$('#pf-dup').scrollIntoView({block:'center'});return}
  const d={...(id?p:{}),kind:p.kind||kind,name,phone:$('#pf-p').value.trim(),addr:$('#pf-a').value.trim(),note:$('#pf-o').value.trim(),at:p.at||Date.now(),...((p.kind||kind)==='service'?{role}:{})};
  if(d.kind==='customer'&&tier)d.tier=tier;else delete d.tier;
  const rt=mon($('#pf-rt')?.value);if(d.kind==='supplier'){if(cur==='cny'){if(!(rt>0))return toast('Gõ tỷ giá (đ/tệ) cho NCC tính theo tệ');d.cur='cny';d.rate=rt}else if(isCny(p)||p.cur==='vnd')d.cur='vnd';else delete d.cur}
  if($('#pf-ob')){const cyo=cur==='cny'&&d.kind==='supplier',oc=cyo?r2c(decV($('#pf-ob').value)):0,ob=cyo?Math.round(oc*rt):(mon($('#pf-ob').value)||0);
   const same=cyo?(isCny(p)&&oc===r2c(obCnyOf(p,rt0))):ob===(+p.ob||0)&&!+p.obCny;
   if(!same&&id&&+p.ob&&!await gate('Đổi nợ đầu kỳ của '+name+' cần mật mã'))return;
   if(!same){if(ob){d.ob=ob;if(cyo)d.obCny=oc;else delete d.obCny;const v=$('#pf-od').value;d.obAt=v?new Date(v+'T07:00').getTime():Date.now()}else{delete d.ob;delete d.obAt;delete d.obNote;delete d.obCny}
    logIt('open','Nợ đầu kỳ '+name+': '+money(+p.ob||0)+' → '+money(ob)+(cyo?' ('+cnyF(oc)+')':''),id||'')}}
  b.disabled=true;try{const ref=id?db.doc('partners/'+id):db.collection('partners').doc();const pl=lk?linkPlan(ref.id,d,lk):{d,W:[]};if(pl.err){b.disabled=false;return toast(pl.err,4500)}await lkWrite([[ref.id,pl.d],...pl.W]);PA[ref.id]=pl.d;sheetDirty=false;toast('Đã lưu '+name);if(after){close();after(ref.id)}else partnerView(ref.id);render()}catch(er){b.disabled=false;toast('Chưa lưu được: '+wErr(er))}}}
