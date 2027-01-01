/* ================= BÁN VẢI ================= */
const newTRX=()=>({amt:'',m:'cash',pid:'',paid:false,why:''});/* BLE: người bán đã tự chọn Khách lẻ (BP vẫn rỗng); chưa chọn gì thì không cho lưu */let BP='',BLE=false,BCHK=false,TRX=newTRX();
/* CR-024: kênh bán của phiếu đang làm (rỗng là kênh đầu danh sách); danh sách do chủ shop sửa ở Cài đặt */
let BCH='',BDATE='';/* ngày bán, rỗng = hôm nay (CR-042) */
const CHANS0=['Tại shop','Zalo','Facebook','TikTok','Shopee','Khác'];
const chans=()=>{const L=Array.isArray(SHOP.chans)?SHOP.chans.map(x=>String(x).trim()).filter(Boolean):[];return L.length?L:CHANS0};
const bChan=()=>BCH||chans()[0];
function bchR(){const w=$('#bchw');if(!w)return;w.hidden=isTr();$('#bdatew').hidden=isTr()||!!DVM;$('#bdate').max=ymd();$('#bdate').value=bDay();const v=bChan();$('#bchan').innerHTML=[...new Set([...chans(),v])].map(k=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(k)}</option>`).join('')}
const TRW=[['','— Chọn lý do —'],['loi','Hàng lỗi'],['hong','Hàng hỏng'],['eban','Không bán được'],['khac','Khác']],TRWL=Object.fromEntries(TRW.slice(1));
const isTr=()=>String(BP||'').startsWith('@br:');
const trDest=()=>{const v=String(BP||'').slice(4);return v==='main'?'':v};
const newSL=(fab,i=-1)=>{const f=F[fab];const cs=fab?(i>=0?freeColors(fab,i):colorsWithStock(fab)):[];return{fab:fab||'',color:cs.length===1?cs[0]:'',mode:'roll',qty:'',roll:'',sel:[],price:''}};
const kf=v=>(v/1000).toLocaleString('vi-VN')+'k';
let SL=[newSL()];
const newBX=()=>({ship:{on:false,pid:'',amt:'',paid:false},comm:{on:false,pid:'',rate:'',paid:false}});let BX=newBX();
const bQty=c=>Object.values(c.q).reduce((a,v)=>a+v,0);
function bxCalc(c){c=c||sCalc();const sh=BX.ship.on?mon(BX.ship.amt):0,mq=r2(bQty(c)),cm=BX.comm.on?Math.round(mon(BX.comm.rate)*mq):0;return{sh,cm,mq,tot:sh+cm}}
function bxRender(){bxDraw();bMissUI()}
function bxDraw(){const el=$('#bx');if(!el)return;
 if(dvRep()){el.innerHTML=shipBox(TRX,'tr','Cước do shop chịu, ghi nợ cho bên vận chuyển một lần khi chốt đơn.',1);return}if(isTr()){const ret=!!BR&&trDest()==='';el.innerHTML=`${ret?`<div class="bxr"><label class="f" for="trw" style="margin-top:0">↩ Lý do trả hàng về cửa hàng chính</label><select class="in" id="trw" data-trw>${TRW.map(([k,l])=>`<option value="${k}"${TRX.why===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`:''}${shipBox(TRX,'tr','Ghi vào chi phí vận chuyển của '+brName(BR)+' (nơi gửi hàng).')}`;return}const c=bxCalc(),sOpt=r=>{const L=Object.entries(PA).filter(([,p])=>p.kind==='service').sort((a,b)=>((a[1].role===r?0:1)-(b[1].role===r?0:1))||String(a[1].name).localeCompare(String(b[1].name),'vi'));return L};
 const sel=(k,r)=>`<select class="in" data-bxp="${k}"><option value="">${k==='ship'?'— Đơn vị vận chuyển —':'— Người nhận hoa hồng —'}</option>${sOpt(r).map(([id,p])=>`<option value="${esc(id)}"${BX[k].pid===id?' selected':''}>${esc(p.name)}${p.role&&p.role!==r?' ('+(SROLE[p.role]||SROLE.other)+')':''}</option>`).join('')}</select><button class="btn g s" data-bxn="${k}">+ Mới</button>`;
 const pd=k=>`<div class="seg"><button data-bxpd="${k}|1" class="${BX[k].paid?'on':''}">Trả ngay</button><button data-bxpd="${k}|0" class="${BX[k].paid?'':'on'}">Ghi nợ</button></div>${!BX[k].pid?'<div class="rs" style="color:var(--bad)">Có tiền thì phải chọn tên.</div>':''}`;
 el.innerHTML=`<div class="bxr"><label class="hd2"><span>🚚 Phí vận chuyển</span><input type="checkbox" data-bxon="ship"${BX.ship.on?' checked':''} style="width:22px;height:22px"></label>${BX.ship.on?`<div class="row">${sel('ship','ship')}</div><div class="row"><input class="in" data-bxa="ship" inputmode="numeric" placeholder="Tiền vận chuyển, VD: 50k" value="${esc(BX.ship.amt)}"></div>${pd('ship')}`:''}</div>
 <div class="bxr"><label class="hd2"><span>🤝 Hoa hồng (cò) theo mét</span><input type="checkbox" data-bxon="comm"${BX.comm.on?' checked':''} style="width:22px;height:22px"></label>${BX.comm.on?`<div class="row">${sel('comm','comm')}</div><div class="row" style="align-items:center"><input class="in" data-bxa="comm" inputmode="numeric" placeholder="Số tiền mỗi mét, VD: 2k" value="${esc(BX.comm.rate)}"><span style="flex:none">đ/m</span></div><div class="rs" data-bxr>${c.mq?`${qf(c.mq)} m × ${money(mon(BX.comm.rate))} = <b>${money(c.cm)}</b>`:'Chọn vải bán trước, máy tự nhân theo số mét.'}</div>${pd('comm')}`:''}</div>`}
/* khối chi phí vận chuyển dùng chung cho phiếu chuyển (nơi gửi) và lúc duyệt nhận (nơi nhận): o={amt,m,pid,paid}, p = tiền tố data- */
function shipBox(o,p,hint,nopay){const sv=Object.entries(PA).filter(([,x])=>x.kind==='service').sort((a,b)=>((a[1].role==='ship'?0:1)-(b[1].role==='ship'?0:1))||String(a[1].name).localeCompare(String(b[1].name),'vi'));
 return `<div class="bxr"><label class="f" style="margin-top:0">🚚 Chi phí vận chuyển</label><div class="row"><select class="in" style="flex:1" data-${p}p><option value="">— Đơn vị vận chuyển —</option>${sv.map(([id,x])=>`<option value="${esc(id)}"${o.pid===id?' selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn g s" data-${p}n>+ Mới</button></div><div class="row" style="margin-top:6px"><input class="in" data-${p}s inputmode="numeric" placeholder="Tiền vận chuyển, VD: 150k. Không có thì để trống" value="${esc(o.amt)}"></div><div class="seg" style="margin-top:6px"${nopay?' hidden':''}><button data-${p}m="cash" class="${o.paid&&o.m==='cash'?'on':''}">Trả tiền mặt</button><button data-${p}m="transfer" class="${o.paid&&o.m==='transfer'?'on':''}">Chuyển khoản</button><button data-${p}m="debt" class="${o.paid?'':'on'}">Ghi nợ</button></div>${mon(o.amt)>0&&!o.pid?'<div class="rs" style="color:var(--bad)">Chọn đơn vị vận chuyển.</div>':''}<div class="hint" style="margin:4px 0 0">${esc(hint)}</div></div>`}
/* ghi chi phí vận chuyển (và khoản trả nếu trả ngay cho đơn vị có tên) */
function shipWrite(W,o,amt,note,move,at){if(!(amt>0))return;const er=db.collection('expenses').doc();const xd={cat:'ship',amount:amt,method:o.paid?o.m:'cash',note,partner:o.pid||'',move,at,by:myName};W.push(er.set(xd));upd1(EX,{...xd,br:BR,id:er.id});
 if(o.pid&&o.paid){const pr=db.collection('payments').doc();const yy={partner:o.pid,dir:'out',amount:amt,method:o.m,move,exp:er.id,note:'Trả '+note,at,by:myName,id:pr.id};W.push(pr.set(stripId(yy)));upd1(PY,yy)}}
function bxSum(){const c=bxCalc(),r=$('#bx [data-bxr]');if(r)r.innerHTML=c.mq?`${qf(c.mq)} m × ${money(mon(BX.comm.rate))} = <b>${money(c.cm)}</b>`:'Chọn vải bán trước, máy tự nhân theo số mét.'}
$('#bx').addEventListener('input',e=>{const t=e.target,k=t.dataset.bxa;if(t.dataset.trs!=null){TRX.amt=t.value;bSums();return}if(k){if(k==='ship')BX.ship.amt=t.value;else BX.comm.rate=t.value;bxSum();bSums()}});
$('#bx').addEventListener('change',e=>{const t=e.target;if(t.dataset.trp!=null){TRX.pid=t.value;bxRender();return}if(t.dataset.trw!=null){TRX.why=t.value;return}if(t.dataset.bxon){BX[t.dataset.bxon].on=t.checked;bxRender();bSums();if(t.checked)$(`#bx [data-bxa="${t.dataset.bxon}"]`)?.focus();return}if(t.dataset.bxp){BX[t.dataset.bxp].pid=t.value;bxRender()}});
$('#bx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.trm){const v=b.dataset.trm;if(v==='debt')TRX.paid=false;else{TRX.paid=true;TRX.m=v}bxRender();return}if('trn' in b.dataset){partnerForm('service',null,id=>{TRX.pid=id;bxRender()},'ship');return}if(b.dataset.bxpd){const [k,v]=b.dataset.bxpd.split('|');BX[k].paid=v==='1';bxRender();return}if(b.dataset.bxn){const k=b.dataset.bxn;partnerForm('service',null,id=>{BX[k].pid=id;bxRender()},k)}});
/* màu còn hàng mà các dòng khác của phiếu bán chưa chọn */
function freeColors(fab,i){return colorsWithStock(fab).filter(c=>!SL.some((o,j)=>j!==i&&o.fab===fab&&o.color===c))}
function colorsWithStock(fab){return [...new Set(recsOf(fab).map(r=>r.color||''))]}
/* tự điền giá lần bán gần nhất cho đúng khách, rồi giá theo nhóm khách (CR-033); không có thì để trống, riêng người không có quyền sửa giá thì điền giá niêm yết (LT-002).
   Giá máy tự điền thì tính lại mỗi lần vẽ (đổi khách, nhóm, giá mẫu vải); người bán sửa tay thì giữ số đã sửa */
function autoPrice(){SL.forEach(l=>{if(!l.fab)return;if(l.pauto){if(String(l.price)===String(l.pautoV))l.price='';delete l.pauto;delete l.pautoV}if(l.pman||String(l.price||'').trim()||isTr())return;const v=(BP&&lastSale(l.fab,l.color)?.price)||tierPrice(l.fab)||(!R('b_price')&&listPrice(l.fab))||0;if(v>0){l.price=String(v);l.pauto=1;l.pautoV=l.price}})}
function lastPrice(fab,color){return lastSale(fab,color)?.price||0}
/* số mét đo thực tế khi bán nguyên cây (sửa tay nếu sổ ghi nhầm) */
const actOf=(l,rid)=>{const v=l.act&&l.act[rid];return v!=null&&String(v).trim()!==''?r2(dec(v)):0};
/* giu: cây khách khác đang giữ, tự chọn thì lấy sau cùng */
function sCalc(){const left={},giu=new Set(holdsOpen().filter(h=>h.id!==BHOLD).flatMap(h=>(h.lines||[]).flatMap(l=>l.sel||[])));for(const [id,r] of Object.entries(RL))left[id]=+r.left||0;let sub=0,cost=0;const q={};
 const res=SL.map(l=>{const o={cuts:[],qty:0,amt:0,cost:0,err:''};if(!l.fab)return o;const f=F[l.fab],pr=mon(l.price);
  if(l.mode==='roll'){for(const rid of l.sel){if(!RL[rid])continue;if(left[rid]<=EPS){o.err='Có cây đã chọn ở dòng khác';continue}const bk=r2(left[rid]),av=actOf(l,rid);o.cuts.push({roll:rid,qty:av>0?av:bk,whole:1,...(av>0&&Math.abs(av-bk)>EPS?{book:bk}:{})});left[rid]=0}
   if(l.bon){const need=r2(dec(l.bq));if(need>0){const bs=Object.keys(left).filter(id=>RL[id].bulk&&RL[id].fab===l.fab&&(RL[id].color||'')===(l.color||'')&&left[id]>EPS).sort((a,b)=>(RL[a].at||0)-(RL[b].at||0)),tot=r2(bs.reduce((a,id)=>a+left[id],0));
    if(tot+EPS<need)o.err='Tồn kỳ trước chỉ còn '+qf(tot)+' '+un(f)+', không bán '+qf(need)+' được. Sửa số, hoặc vào Kho bấm ô Tồn kỳ trước để kiểm lại.';else{let rest=need;for(const id of bs){if(rest<=EPS)break;const t=Math.min(rest,left[id]);o.cuts.push({roll:id,qty:r2(t),bulk:1});left[id]-=t;rest-=t}}}}}
  else{const need=r2(dec(l.qty));if(need>0){
   if(l.roll){if(!RL[l.roll]||left[l.roll]+EPS<need)o.err='Cây đã chọn chỉ còn '+qf(left[l.roll]||0)+' '+un(f);else{o.cuts.push({roll:l.roll,qty:need});left[l.roll]-=need}}
   else{const c=Object.keys(left).filter(id=>RL[id].fab===l.fab&&(RL[id].color||'')===l.color&&left[id]>EPS).sort((a,b)=>(giu.has(a)-giu.has(b))||(!!RL[a].bulk-!!RL[b].bulk)||(!!RL[a].lost-!!RL[b].lost)||left[a]-left[b]);
    const one=c.find(id=>left[id]+EPS>=need);
    if(one){o.cuts.push({roll:one,qty:need});left[one]-=need}
    else{const tot=c.reduce((a,id)=>a+left[id],0);if(tot+EPS<need)o.err='Không đủ hàng: màu này chỉ còn '+qf(tot)+' '+un(f);else{let rest=need;for(const id of c){if(rest<=EPS)break;const t=Math.min(rest,left[id]);o.cuts.push({roll:id,qty:r2(t)});left[id]-=t;rest-=t}}}}}}
  o.qty=r2(o.cuts.reduce((a,c)=>a+c.qty,0));o.amt=Math.round(o.qty*pr);o.cost=Math.round(o.cuts.reduce((a,c)=>a+c.qty*(+RL[c.roll].cost||0),0));
  sub+=o.amt;cost+=o.cost;q[un(f)]=(q[un(f)]||0)+o.qty;return o});
 return{res,sub,cost,q}}
/* tồn kho còn đúng như lúc mở hộp xác nhận */
const sSame=c=>{const n=sCalc();return !n.res.some(o=>o.err)&&JSON.stringify(n.res)===JSON.stringify(c.res)};
const SMOV='Tồn kho vừa thay đổi. Đóng lại, kiểm tra các dòng rồi lưu lại';
function renderBan(){if(dvStop())return;if(isTr()&&(!BRS.length||trDest()===BR||(trDest()&&!BRS.some(b=>b.id===trDest()))))BP='';if(BP)BLE=false;partOpts($('#bpart'),'customer',BP,'— Chọn khách hàng —');bchR();if(!DVM){const o=new Option('Khách lẻ (không ghi tên)','@le');$('#bpart').insertBefore(o,$('#bpart').options[1]||null);if(BLE)$('#bpart').value='@le'}
 {const trO=LOCS().filter(l=>l.id!==BR);if(BRS.length&&trO.length){const g=document.createElement('optgroup');g.label='Chuyển hàng nội bộ (giá 0)';g.innerHTML=trO.map(l=>`<option value="@br:${esc(l.id||'main')}">🏪 Chuyển sang ${esc(l.name)}</option>`).join('');$('#bpart').appendChild(g);if(isTr())$('#bpart').value=BP}}
 bmodeR();dvBan();try{trBanners()}catch(e){console.warn(e)}
 $('#v-ban').classList.toggle('tr',isTr());bxRender();const be=$('#bedit');be.hidden=!editHere('out');be.innerHTML=editHere('out')?`Đang sửa phiếu <b>${esc(EDITNO)}</b>. ${EDOLD?'Phiếu cũ giữ nguyên tới khi bấm lưu. Bỏ dở thì bấm Làm lại.':'Bấm lưu để tạo phiếu mới thay thế. Bỏ dở thì khôi phục phiếu cũ ở Phiếu › Đã hủy.'}${editNote('out')}`:'';
 const b=BP?balance(BP):0;$('#bdebt').innerHTML=BP?(b>0?`Khách đang nợ <b class="pos">${money(b)}</b>`:b<0?`Shop đang giữ tiền dư của khách <b class="neg">${money(-b)}</b>`:'Khách không còn nợ.'):BLE?'Khách lẻ phải trả đủ tiền. Muốn ghi nợ thì chọn hoặc thêm khách.':dvRep()?'Chọn khách nhận hàng. Khách mới thì bấm + Mới.':'Chọn khách hàng. Khách không ghi tên thì chọn <b>Khách lẻ</b> (phải trả đủ tiền).';
 if(isTr())$('#bdebt').innerHTML=`<div class="trn">🚚 <b>Chuyển hàng từ ${esc(brName(BR))} sang ${esc(brName(trDest()))}</b>. Giá trị bằng 0: chỉ điền số lượng, không tính tiền hàng, không ghi nợ. Lưu phiếu thì hàng rời kho ở đây; ${esc(brName(trDest()))} duyệt nhận (sửa số nhận, trả về kho cây lỗi/hỏng), rồi ${esc(brName(BR))} xác nhận lần cuối thì kho ${esc(brName(trDest()))} mới cộng đúng số cây, số mét, giá vốn.</div>`;
 autoPrice();$('#blines').innerHTML=SL.map((l,i)=>{const f=F[l.fab],u=un(f);const cs=l.fab?freeColors(l.fab,i):[];if(l.fab&&l.color&&!cs.includes(l.color))cs.push(l.color);const more=l.fab&&l.color&&!SL.some((o,j)=>j>i&&o.fab===l.fab)?freeColors(l.fab,i).filter(c=>c!==l.color):[];
  const rs=l.fab?rollsOf(l.fab,l.color):[],bq=l.fab?bulkQ(l.fab,l.color):0;const tq=r2(rs.reduce((a,r)=>a+r.left,0)+bq);if(l.fab&&l.mode==='roll'&&l.bon==null&&!rs.length&&bq>EPS)l.bon=true;const bqv=l.bon&&bq>EPS?r2(dec(l.bq)):0;
  return `<div class="ln" data-i="${i}">
  <div class="lnh"><i>${i+1}</i><span>${l.fab?esc(F[l.fab]?.code||'')+' '+esc(F[l.fab]?.name||''):'Chọn mẫu vải'}${l.color?' · <span style="color:#f9a8d4">'+esc(l.color)+'</span>':''}${l.fab&&fabLoc(F[l.fab])?' · <span class="lloc">📍 '+esc(fabLoc(F[l.fab]))+'</span>':''}</span></div>
  <div class="ln1"><label>Mẫu vải<button type="button" class="fpb" data-k="fab">${l.fab&&F[l.fab]?esc(fabName(l.fab)):'— Chọn mẫu vải —'}</button></label>
  <label>Màu<select data-k="color"${l.fab?'':' disabled'}>${l.fab?(cs.length?`<option value="">— Chọn màu —</option>`+cs.map(c=>`<option value="${esc(c)}"${c===l.color?' selected':''}>${esc(c||'(không màu)')}</option>`).join(''):(colorsWithStock(l.fab).length?'<option value="">Các màu đã có trong phiếu</option>':'<option value="">Hết hàng</option>')):'<option>—</option>'}</select></label>
  ${SL.length>1?`<button class="x" data-del aria-label="Xóa dòng">✕</button>`:''}</div>
  ${l.fab&&!l.color&&cs.filter(Boolean).length>1?`<div class="mcol"><div class="mch">Chọn <b>một hoặc nhiều màu</b> của ${esc(F[l.fab]?.code||'')} để bán cùng lúc:</div><div class="rolls">${cs.filter(Boolean).map(c=>{const rr=rollsOf(l.fab,c),on=(l.pick||[]).includes(c),gb=bulkQ(l.fab,c);return `<button class="chip${on?' on':''}" data-pc="${esc(c)}">${on?'☑':'☐'} <b>${esc(c)}</b> · ${rr.length} cây${gb>EPS?' + kỳ trước':''} · ${qf(r2(rr.reduce((a,r)=>a+r.left,0)+gb))} ${u}</button>`}).join('')}<button class="chip" data-pca>${cs.filter(Boolean).every(c=>(l.pick||[]).includes(c))?'Bỏ chọn hết':'Chọn tất cả màu'}</button></div>${(l.pick||[]).length?`<button class="btn s" data-pcok style="margin-top:8px;width:100%">✓ Thêm ${l.pick.length} màu vào phiếu</button>`:''}</div>`:''}
  ${l.fab&&(l.color||cs.includes(''))?`<div class="hint" style="margin:6px 2px 0">Còn <b>${rs.length}</b> cây${bq>EPS?' + <b>'+qf(bq)+'</b> '+u+' tồn kỳ trước':''} · tổng <b>${qf(tq)}</b> ${u}${(()=>{const hq=heldQ(l.fab,l.color,BHOLD);return hq?` · <b style="color:#b45309">đang giữ cho khách ${qf(hq)} ${u}</b>`:''})()}${(()=>{const dq=dueQ(l.fab,l.color,DVM?.id);return dq?` · <b style="color:#0f766e">đang chờ giao ${qf(dq)} ${u}</b>`:''})()}</div>
  <div class="seg"><button data-mode="cut" class="${l.mode==='cut'?'on':''}">Cắt lẻ theo ${u}</button><button data-mode="roll" class="${l.mode==='roll'?'on':''}">Bán nguyên cây</button></div>
  ${l.mode==='cut'?`<div class="ln2"><label>Số ${u} cần cắt<input data-k="qty" inputmode="decimal" value="${esc(l.qty)}" placeholder="VD: 12,5"></label><label style="flex:2 1 200px">Cắt từ cây<select data-k="roll"><option value="">Tự chọn (ưu tiên cây ngắn nhất)</option>${rs.concat(l.fab?bulksOf(l.fab,l.color):[]).map(r=>`<option value="${esc(r.id)}"${r.id===l.roll?' selected':''}>${esc(rollLab(r))} · còn ${qf(r.left)} ${u}</option>`).join('')}</select></label></div>`
  :(()=>{const ss=rs.filter(r=>l.sel.includes(r.id)),sq=qf(r2(ss.reduce((a,r)=>a+r.left,0)));
   const aq=qf(r2(ss.reduce((a,r)=>a+(actOf(l,r.id)||r.left),0)));
   const actB=ss.length?`<div class="actb"><div class="hint" style="margin:0 0 4px">Số ${u} thực tế từng cây <i>(đo lại khác sổ thì sửa, thiếu vào hao hụt, dư vào lợi nhuận)</i>:</div><div class="actl">${ss.map(r=>{const av=actOf(l,r.id),d=av?r2(av-r.left):0;return `<label class="act${d<-EPS?' neg':d>EPS?' pos':''}"><span>Cây ${esc(String(r.n||''))} · sổ ${qf(r.left)}</span><input class="in" data-act="${esc(r.id)}" inputmode="decimal" placeholder="${qf(r.left)}" value="${esc(l.act?.[r.id]??'')}"><em data-actd="${esc(r.id)}">${d?(d>0?'dư +':'thiếu ')+qf(Math.abs(d))+' '+u:''}</em></label>`}).join('')}</div></div>`:'';
   const bkC=bq>EPS?`<button class="bkbox${l.bon?' on':''}" data-bon><span class="bkck">${l.bon?'☑':'☐'}</span><span class="bkt">📦 TỒN KỲ TRƯỚC<small>xuất theo số ${u}, trừ dần đến hết</small></span><span class="bkv"><b>${qf(bq)} ${u}</b><small>${estR(bq,F[l.fab])}</small></span></button>`:'',bkI=l.bon&&bq>EPS?`<div class="bkin"><label>Số ${u} bán từ tồn kỳ trước<input class="in" data-k="bq" inputmode="decimal" value="${esc(l.bq||'')}" placeholder="VD: 35,5 (còn ${qf(bq)})"></label></div>`:'',bTx=bqv>0?'📦 '+qf(bqv)+' '+u+' tồn kỳ trước':'';
   if(l.fold&&(ss.length||bqv>0))return `<div class="rsum"><div><b>${ss.length?'☑ '+ss.length+' cây · '+aq+' '+u:''}${ss.length&&bTx?' + ':''}${bTx}</b><small>${ss.map(r=>qf(actOf(l,r.id)||r.left)).join(' · ')}</small></div><button class="btn g s" data-unfold>✎ Sửa</button></div>${actB}`;
   return `<div class="rdone"><span>${ss.length||bqv>0?`Đã chọn <b>${ss.length?ss.length+' cây · '+sq+' '+u:''}${ss.length&&bTx?' + ':''}${bTx}</b>`:bq>EPS&&!rs.length?'Bấm ô Tồn kỳ trước, gõ số '+u+' bán':'Tích các cây bán'}</span><button class="btn s" data-fold${ss.length||bqv>0?'':' disabled'}>✓ Xong, thu gọn</button></div>${bkC}${bkI}<div class="rolls">${rs.map(r=>`<button class="chip${l.sel.includes(r.id)?' on':''}${r.lost?' lost':''}" data-roll="${esc(r.id)}">${l.sel.includes(r.id)?'☑':'☐'} ${esc(rollLab(r))} · ${qf(r.left)} ${u}</button>`).join('')}${rs.length>1?`<button class="chip" data-all>${rs.every(r=>l.sel.includes(r.id))?'Bỏ chọn hết':'Chọn tất cả'}</button>`:''}</div>${actB}`})()}
  <div class="ln2 lpr"><label>Giá bán / ${u}<input data-k="price" inputmode="numeric" value="${esc(l.price)}" placeholder="${(()=>{const ls=lastSale(l.fab,l.color);return ls?'lần trước '+kf(ls.price):PA[BP]?.tier==='si'?(tierPrice(l.fab)?'giá sỉ '+kf(tierPrice(l.fab)):'Mẫu này chưa có giá sỉ'):+F[l.fab]?.price?'giá niêm yết '+kf(+F[l.fab].price):'Tự điền, VD: 65k'})()}"${R('b_price')?'':' readonly title="Bạn chưa được quyền sửa giá"'}></label><div class="sm" data-sm style="flex:2 1 200px"></div></div>
  ${(()=>{const ls=lastSale(l.fab,l.color);if(!ls||!R('b_price'))return '';const d=new Date(ls.at);return `<button class="lps${+l.price===ls.price?' on':''}" data-lp="${ls.price}">↺ Lần trước bán ${esc(pName(BP))}${ls.same?'':' (màu khác)'}: <b>${money(ls.price)}</b>/${u} · ${pad(d.getDate())}/${pad(d.getMonth()+1)} · bấm để điền</button>`})()}
  <div class="em" data-em></div>${more.length?`<button class="lmore" data-more>+ Thêm màu khác của ${esc(F[l.fab]?.code||'')} <small>(còn ${more.length} màu: ${esc(more.slice(0,4).map(c=>c||'không màu').join(', '))}${more.length>4?'…':''})</small></button>`:''}`:''}</div>`}).join('');
 bSums();bMissUI();renderHolds();try{qkBan()}catch{}}
function bSums(){const c=sCalc();c.res.forEach((o,i)=>{const ln=$(`#blines [data-i="${i}"]`);if(!ln)return;const u=un(F[SL[i].fab]);
  const sm=ln.querySelector('[data-sm]');if(sm&&isTr()){sm.innerHTML=o.qty?`<b>${qf(o.qty)}</b> ${u}${cutsLab(o.cuts,1)} · chuyển, giá 0${R('k_cost')?' · vốn '+money(o.cost):''}`:''}else if(sm)sm.innerHTML=o.qty?`<b>${qf(o.qty)}</b> ${u}${cutsLab(o.cuts,1)} = ${o.amt>0?`<b>${money(o.amt)}</b>`:'<span class="hint" style="margin:0">chưa điền giá</span>'}${R('k_cost')&&o.qty&&o.amt>0?` <span class="hint" style="margin:0">· vốn ${money(o.cost)} · lãi <b style="color:${o.amt-o.cost>=0?'#15803d':'#dc2626'}">${money(o.amt-o.cost)}</b></span>`:''}`:'';
  let wn='';if(!o.err&&o.qty&&SL[i].fab){const l=SL[i],tq=recsOf(l.fab,l.color).reduce((a,r)=>a+r.left,0),hq=heldQ(l.fab,l.color,BHOLD),dq=dueQ(l.fab,l.color,DVM?.id);if(hq&&o.qty>tq-hq+EPS)wn='⚠ Lấy vào phần đang giữ cho khách khác ('+qf(hq)+' '+u+')';else if(dq&&o.qty>tq-hq-dq+EPS)wn='⚠ Lấy vào phần đang chờ giao của đơn khác ('+qf(dq)+' '+u+')'}const em=ln.querySelector('[data-em]');if(em)em.textContent=o.err||wn;ln.classList.toggle('err',!!o.err)});
 if(dvRep()){const cf=$('#dvx [data-ctf]');if(cf)cf.hidden=!ctNeed(c);const sh=mon(TRX.amt);$('#btot').innerHTML=`<span>Tổng số lượng</span><b>${Object.entries(c.q).filter(([,v])=>v>0).map(([u,v])=>qf(v)+' '+u).join(' · ')||0}</b>${sh?`<span>Cước vận chuyển</span><b>${money(sh)}</b>`:''}`;$('#bsave').textContent=DVM.m==='edit'?'Lưu đơn':dvSelf()?'Đã giao, gửi chủ shop':'Xác nhận báo hàng';return c}
 if(isTr()){const sq=Object.entries(c.q).filter(([,v])=>v>0).map(([u,v])=>qf(v)+' '+u).join(' · ')||0,sh=mon(TRX.amt);$('#btot').innerHTML=`<span>Tổng số lượng chuyển</span><b>${sq}</b><span>Tiền hàng</span><b>0 đ (chuyển nội bộ)</b>${R('k_cost')&&c.cost?`<span>Giá vốn hàng chuyển</span><b>${money(c.cost)}</b>`:''}${sh?`<span>Chi phí chuyển đi</span><b>${money(sh)}</b>`:''}`;$('#bsave').textContent='Tiếp tục: chuyển hàng';return c}$('#bsave').textContent='Tiếp tục: tính tiền';
 $('#btot').innerHTML=`<span>Tổng số lượng</span><b>${Object.entries(c.q).filter(([,v])=>v>0).map(([u,v])=>qf(v)+' '+u).join(' · ')||0}</b><span>Tiền hàng</span><b>${money(c.sub)}</b>${(()=>{const x=bxCalc(c);return (x.sh?`<span>Phí vận chuyển</span><b>${money(x.sh)}</b>`:'')+(x.cm?`<span>Hoa hồng</span><b>${money(x.cm)}</b>`:'')+(R('k_cost')&&c.sub?`<span>${x.tot?'Lãi sau phí':'Lãi gộp dự kiến'}</span><b>${money(c.sub-c.cost-x.tot)}</b>`:'')})()}`;return c}
$('#bpart').onchange=e=>{const w=isTr();BLE=e.target.value==='@le';BP=BLE?'':e.target.value;if(isTr()){BX=newBX();BHOLD=''}if(w!==isTr())TRX=newTRX();renderBan()};
function bmodeR(){const m=$('#bmode');if(!m)return;m.hidden=!BRS.length||dvCls();m.querySelector('[data-bm="sale"]').textContent=dvRep()?'Giao cho khách':'Bán cho khách';m.querySelector('[data-bm="tr"]').textContent=BR?'↩ Trả hàng, chuyển hàng':'🚚 Chuyển hàng đi chi nhánh';$$('#bmode button').forEach(b=>b.classList.toggle('on',(b.dataset.bm==='tr')===isTr()));const l=$('label[for="bpart"]');if(l)l.textContent=isTr()?'Nơi nhận hàng':'Khách hàng';$('#bpartn').hidden=isTr()||dvCls()}
$('#bmode').onclick=e=>{const b=e.target.closest('[data-bm]');if(!b)return;BCHK=false;if(b.dataset.bm==='tr'){if(isTr())return;const o=LOCS().filter(l=>l.id!==BR);if(!o.length)return toast('Chưa có chi nhánh. Thêm ở 🏪 Chi nhánh cửa hàng');BP='@br:'+(BR?'main':o[0].id);BX=newBX();BHOLD=''}else{if(!isTr())return;BP='';BLE=false}TRX=newTRX();renderBan()};
const bDay=()=>BDATE||ymd(editAt('out')||Date.now());
/* giờ ghi vào phiếu: như phiếu nhập. Sửa phiếu mà không đổi ngày thì giữ đúng giờ gốc */
const bAt=()=>{const a0=DVM?0:editAt('out'),d=DVM?'':BDATE;return a0&&(d||ymd(a0))===ymd(a0)?a0:d&&d!==ymd()?new Date(d+'T12:00:00').getTime():Date.now()};
$('#bdate').onchange=e=>{const v=e.target.value;if(v>ymd()||v&&v<'2000-01-01'){e.target.value=bDay();return toast(v>ymd()?'Ngày bán không được sau hôm nay':'Ngày không hợp lệ')}BDATE=v===ymd()&&!editAt('out')?'':v;e.target.value=bDay()};
/* ----- trước khi lưu phiếu bán, phiếu chuyển, báo hàng (CR-041) ----- */
const bLines=c=>SL.map((l,i)=>({l,o:c.res[i]})).filter(x=>x.l.fab&&x.o.qty>0).map(({l,o})=>({fab:l.fab,color:l.color||'',qty:o.cuts.reduce((a,x)=>a+(x.book??x.qty),0),sel:o.cuts.map(x=>x.roll),cuts:o.cuts}));
/* hỏi server số mét mới nhất; trả về lời báo nếu không đủ. Mạng lỗi hay chậm thì bỏ qua: server vẫn kiểm lần cuối khi ghi */
async function leftLack(c){if(dvCls()||typeof window.claude?.left!=='function')return '';const G={};
 for(const l of bLines(c)){const g=G[l.fab+'|'+l.color]||={...l,qty:0,need:{},ids:Object.entries(RL).filter(([,r])=>r.fab===l.fab&&(r.color||'')===l.color).map(([id])=>id)};g.qty+=l.qty;for(const x of l.cuts)g.need[x.roll]=(g.need[x.roll]||0)+(x.book??x.qty)}
 let N;try{N=await Promise.race([claude.left(Object.values(G).flatMap(g=>g.ids)),new Promise((_,no)=>setTimeout(no,4000))])}catch{return ''}
 if(EDC){const a=edBack();N={...N};for(const r in a)if(r in N)N[r]=r2((+N[r]||0)+a[r])}
 const out=[];for(const g of Object.values(G)){if(!Object.entries(g.need).some(([r,q])=>q>(N[r]||0)+EPS))continue;const have=r2(g.ids.reduce((a,r)=>a+(+N[r]||0),0)),u=un(F[g.fab]),ten=F[g.fab].code+(g.color?' '+g.color:'');
  out.push(have+EPS<g.qty?`${ten} chỉ còn ${qf(have)} ${u}, phiếu cần ${qf(g.qty)} ${u}`:`${ten}: cây đang chọn vừa bị lấy bớt, chọn cây khác`)}
 return out.join('. ')}
/* true = được lưu. pinned: vừa nhập mật mã xong, chỉ hỏi lại */
async function bSafe(c,at,pinned){const lack=await leftLack(c);if(lack){claude.sync?.();sheetDirty=false;close();toast('Chưa lưu. '+lack+'. Máy khác vừa bán hoặc chuyển đi.',8000);return false}
 const M=heldHit(bLines(c),BHOLD),a0=editAt('out');if(M.length)M.push('Vẫn bán thì khách đã đặt có thể thiếu hàng.');if(at&&clOld(at)&&!(a0&&ymd(a0)===ymd(at)))M.push('Ghi phiếu vào ngày cũ.'+clNote(at));
 return !M.length||!!await gate(M.join('<br>'),'Vẫn lưu',{nopin:!!pinned})}
$('#bchan').onchange=e=>{BCH=e.target.value};
$('#bpartn').onclick=()=>partnerForm('customer',null,id=>{BP=id;renderBan()});
$('#badd').onclick=()=>{SL.push(newSL());renderBan()};
$('#bclear').onclick=async()=>{if(SL.some(l=>l.fab)&&!await ask('Xóa hết các dòng đang bán?','Làm lại'))return;editEnd('out');dvOff();SL=[newSL()];BP='';BLE=false;BCHK=false;BHOLD='';BCH=BDATE='';renderBan()};
$('#bhold').onclick=()=>holdForm();
$('#bholds').onclick=e=>{const r=e.target.closest('[data-hid]');if(r)holdView(r.dataset.hid)};
$('#blines').addEventListener('input',e=>{const ln=e.target.closest('[data-i]'),k=e.target.dataset.k;
 if(ln&&e.target.dataset.act){const l=SL[+ln.dataset.i],id=e.target.dataset.act;l.act=l.act||{};l.act[id]=e.target.value;const r=RL[id],av=actOf(l,id),d=av&&r?r2(av-r.left):0,em=ln.querySelector(`[data-actd="${id}"]`),u=un(F[l.fab]);if(em)em.textContent=d?(d>0?'dư +':'thiếu ')+qf(Math.abs(d))+' '+u:'';e.target.closest('.act')?.classList.toggle('neg',d<-EPS);e.target.closest('.act')?.classList.toggle('pos',d>EPS);bSums();return}
 if(!ln||!['qty','price','bq'].includes(k))return;if(k==='price'){const l0=SL[+ln.dataset.i];l0.pman=!!e.target.value.trim();delete l0.pauto;delete l0.pautoV}SL[+ln.dataset.i][k]=e.target.value;bSums()});
$('#blines').addEventListener('change',e=>{const ln=e.target.closest('[data-i]'),k=e.target.dataset.k;if(!ln||!['color','roll'].includes(k))return;const i=+ln.dataset.i,l=SL[i];
 if(k==='color'){l.color=e.target.value;l.sel=[];l.roll='';delete l.bon;l.bq=''}else{l.roll=e.target.value;return bSums()}renderBan()});
$('#blines').addEventListener('click',e=>{const ln=e.target.closest('[data-i]');if(!ln)return;const i=+ln.dataset.i,l=SL[i],b=e.target.closest('button');if(!b)return;
 if(b.dataset.k==='fab')return fabPick(l.fab,id=>{const j=SL.indexOf(l);if(j<0||id===l.fab)return;SL[j]=newSL(id,j);renderBan()});
 if('del' in b.dataset){SL.splice(i,1);return renderBan()}
 if('fold' in b.dataset){l.fold=true;renderBan();setTimeout(()=>{const x=$(`#blines [data-i="${i}"]`);x?.scrollIntoView({block:'start',behavior:'smooth'});setTimeout(()=>x?.querySelector('[data-k=price]')?.focus({preventScroll:true}),350)},30);return}
 if('unfold' in b.dataset){l.fold=false;return renderBan()}
 if(b.dataset.mode){l.mode=b.dataset.mode;return renderBan()}
 if('bon' in b.dataset){l.bon=!l.bon;renderBan();if(l.bon)setTimeout(()=>$(`#blines [data-i="${i}"] [data-k=bq]`)?.focus(),30);return}
 if(b.dataset.pc!=null){const c=b.dataset.pc;l.pick=(l.pick||[]).includes(c)?l.pick.filter(x=>x!==c):[...(l.pick||[]),c];return renderBan()}
 if('pca' in b.dataset){const cs=freeColors(l.fab,i).filter(Boolean);l.pick=cs.every(c=>(l.pick||[]).includes(c))?[]:cs;return renderBan()}
 if('pcok' in b.dataset){const ps=(l.pick||[]).slice();if(!ps.length)return;l.pick=[];l.color=ps[0];l.sel=[];l.roll='';const add=ps.slice(1).map(c=>({...newSL(l.fab),color:c,mode:l.mode}));SL.splice(i+1,0,...add);renderBan();toast('Đã thêm '+ps.length+' màu. Điền số mét hoặc chọn cây cho từng màu.',3500);return}
 if('more' in b.dataset){const n={...newSL(l.fab,-1),color:'',mode:l.mode};SL.splice(i+1,0,n);const fr=freeColors(l.fab,i+1);if(fr.length===1)n.color=fr[0];renderBan();setTimeout(()=>{const x=$(`#blines [data-i="${i+1}"]`);x?.scrollIntoView({block:'center',behavior:'smooth'})},50);return}
 if(b.dataset.roll){const r=b.dataset.roll;l.sel=l.sel.includes(r)?l.sel.filter(x=>x!==r):[...l.sel,r];return renderBan()}
 if('all' in b.dataset){const rs=rollsOf(l.fab,l.color).map(r=>r.id);l.sel=rs.every(r=>l.sel.includes(r))?[]:rs;return renderBan()}});
/* các điểm còn thiếu của phiếu bán, phiếu chuyển hàng (CR-008) */
function bMiss(){const M=[],tr=isTr(),c=sCalc(),rows=SL.map((l,i)=>({l,i,o:c.res[i]})).filter(x=>x.l.fab&&x.o.qty>0);
 if(!tr&&!BP&&!BLE)M.push({t:'Chưa chọn khách hàng'+(DVM?'':' (khách không ghi tên thì chọn Khách lẻ)'),s:'#bpart'});
 if(!rows.length&&!c.res.some(o=>o.err))M.push({t:dvRep()?'Chưa có vải nào để giao':tr?'Chưa có vải nào để chuyển':'Chưa có vải nào để bán',s:SL[0]?.fab?'#blines .ln':'#blines [data-k="fab"]'});
 if(dvRep()&&DVM.m==='new'&&!DVM.x.who&&dvWhoL().length)M.push({t:'Chưa chọn người giao',s:'#dv-w'});
 if(tr||dvRep())return[...M,...missFee('Chi phí vận chuyển',TRX.pid,mon(TRX.amt),'#bx [data-trp]','#bx [data-trs]')];
 for(const {l,i} of rows)if(!(mon(l.price)>0))M.push({t:`${F[l.fab].code}${l.color?' '+l.color:''}: chưa có giá bán${R('b_price')?'':', báo chủ shop đặt giá'}`,s:`#blines [data-i="${i}"] [data-k="price"]`});
 if(BX.ship.on)M.push(...missFee('Phí vận chuyển',BX.ship.pid,mon(BX.ship.amt),'#bx [data-bxp="ship"]','#bx [data-bxa="ship"]'));
 if(BX.comm.on){const r=mon(BX.comm.rate);M.push(...missFee('Hoa hồng',BX.comm.pid,r>0?bxCalc(c).cm||r:0,'#bx [data-bxp="comm"]','#bx [data-bxa="comm"]'))}return M}
function bMissUI(){const box=$('#bmiss');if(!box)return[];const L=BCHK?bMiss():[];if(!L.length)BCHK=false;missDraw(box,L,$('#v-ban'));return L}
function bMissStop(){BCHK=true;if(!bMissUI().length)return false;$('#bmiss').scrollIntoView({block:'center'});return true}
$('#v-ban').addEventListener('input',()=>{if(BCHK)bMissUI()});$('#v-ban').addEventListener('change',()=>{if(BCHK)bMissUI()});
$('#bsave').onclick=()=>{if(dvRep())return dvSave();if(dvStop())return;if(isTr())return trSave();if(!need()||bMissStop())return;const c=sCalc();const rows=SL.map((l,i)=>({l,o:c.res[i]})).filter(x=>x.l.fab&&x.o.qty>0);
 const er=c.res.find(o=>o.err);if(er)return toast(er.err);
 const bx=bxCalc(c);
 const old=BP?balance(BP):0;
 const low=rows.filter(({l,o})=>o.amt+0.5<o.cost);const fx=bxCalc(c),noFee=[!fx.sh&&'phí vận chuyển',!fx.cm&&'hoa hồng (cò)'].filter(Boolean);
 sheet(`<h2>Tính tiền</h2><p>Khách: <b>${esc(pName(BP))}</b>${DVM?'':` · Ngày bán <b>${fdate(bAt())}</b>`}</p>
 ${noFee.length?`<div class="warn">⚠ Phiếu này chưa có ${noFee.join(' và ')}. Nếu có thì bấm <b>Quay lại sửa</b> để tích vào, nếu không thì cứ lưu.</div>`:''}
 <div id="bp-low"></div>
 <table class="it"><thead><tr><th>Vải, màu</th><th class="r">Số lượng</th><th class="r">Đơn giá</th><th class="r">Tiền</th></tr></thead><tbody>${rows.map(({l,o})=>`<tr><td><b>${esc(F[l.fab].code)}</b> ${esc(F[l.fab].name||'')}<small>${esc(l.color||'')}${cutsLab(o.cuts)}</small></td><td class="r">${qf(o.qty)} ${un(F[l.fab])}</td><td class="r">${money(mon(l.price))}</td><td class="r">${money(o.amt)}</td></tr>`).join('')}</tbody></table>
 <div class="tot"><span>Tiền hàng</span><b>${money(c.sub)}</b><span>Chiết khấu, bớt</span><input id="bp-disc" inputmode="numeric" value="${BEDIT?.disc?BEDIT.disc.toLocaleString('vi-VN'):'0'}"${R('b_price')?'':' readonly'}><span>Khách phải trả</span><b id="bp-need"></b>${BP?`<span>Nợ cũ</span><b>${money(old)}</b>`:''}<span>Khách đưa</span><div><input id="bp-pay" inputmode="numeric" placeholder="${BP?'0 · chưa trả, ghi nợ':'khách lẻ trả đủ'}">${BP?'<button class="lps" data-payall style="margin-top:6px">Khách trả đủ, bấm để điền</button>':''}</div><span id="bp-rl">Còn nợ</span><b id="bp-rest"></b></div>
 <div class="seg" id="bp-m" style="margin-top:10px"><button data-m="cash" class="on">Tiền mặt</button><button data-m="transfer">Chuyển khoản</button></div>
 ${pimgBox(false)}
 ${ctAsk(c)}<label class="f" for="bp-note">Ghi chú phiếu</label><input id="bp-note" class="in" placeholder="VD: giao tận nơi, hẹn trả nợ…">
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu phiếu bán</button><button class="btn back" data-x>Quay lại sửa</button></div>`);
 const lowCheck=()=>{const disc=mon($('#bp-disc').value),tot=c.sub-disc;const L=low.map(({l,o})=>`${esc(F[l.fab].code)} ${esc(l.color||'')}: bán ${money(mon(l.price))}/${un(F[l.fab])}, vốn ${R('k_cost')?money(Math.round(o.cost/o.qty))+'/'+un(F[l.fab]):'cao hơn'}`);
  if(!L.length&&tot+0.5<c.cost)L.push(`Sau chiết khấu, tổng ${money(tot)} thấp hơn tiền vốn ${R('k_cost')?money(c.cost):''}`);
  const el=$('#bp-low');const had=el.dataset.n;el.dataset.n=L.length;if(!L.length){el.innerHTML='';return 0}
  if(had!=String(L.length))el.innerHTML=`<div class="warn">⛔ Giá bán thấp hơn giá vốn, không lưu được:<ul>${L.map(x=>'<li>'+x+'</li>').join('')}</ul><div style="margin-top:8px">Nếu đây là hàng <b>thanh lý</b>, nhập mật mã để cho phép. Phiếu sẽ được lưu vào mục Thanh lý.</div><input id="bp-pin" class="in" type="password" inputmode="numeric" autocomplete="off" placeholder="Mật mã"></div>`;return L.length};
 lowCheck();
 let meth='cash';const upd=()=>{const need=c.sub-mon($('#bp-disc').value),pay=mon($('#bp-pay').value),rest=need-pay;$('#bp-need').textContent=money(need);
  $('#bp-rl').textContent=rest>=0?'Đơn này còn nợ':'Trả lại khách';$('#bp-rest').textContent=money(Math.abs(rest));$('#bp-rest').className=rest>0?'pos':''};
 const hdep=BHOLD&&H[BHOLD]?holdDep({id:BHOLD}):0;{const pv=BEDIT?Math.max(0,Math.min(BEDIT.pay,c.sub-(BEDIT.disc||0)-hdep)):BP?0:Math.max(0,c.sub-hdep);$('#bp-pay').value=pv?pv.toLocaleString('vi-VN'):''}if(hdep)toast('Khách đã cọc '+money(hdep)+(BP?'. Khách trả thêm thì ghi vào ô Khách đưa':', chỉ thu thêm phần còn lại'),4000);if(BEDIT){$('#bp-note').value=BEDIT.note||'';if(BEDIT.meth==='transfer'){meth='transfer';$$('#bp-m button').forEach(x=>x.classList.toggle('on',x.dataset.m==='transfer'))}}upd();
 $('#sh').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();$('#sh [data-sv]')?.click()}};
 $('#sh').oninput=e=>{if(e.target.id==='bp-pin')return;if(e.target.id==='bp-disc'){if(!BP)$('#bp-pay').value=Math.max(0,c.sub-mon($('#bp-disc').value)-(BHOLD&&H[BHOLD]?holdDep({id:BHOLD}):0)).toLocaleString('vi-VN');lowCheck()}upd()};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if('payall' in b.dataset){$('#bp-pay').value=Math.max(0,c.sub-mon($('#bp-disc').value)-(BHOLD&&H[BHOLD]?holdDep({id:BHOLD}):0)).toLocaleString('vi-VN');upd();return}
  if(b.dataset.m){meth=b.dataset.m;$$('#bp-m button').forEach(x=>x.classList.toggle('on',x===b));return}
  if('x' in b.dataset)return close();if(!('sv' in b.dataset))return;if(editStop('out')||dvStop())return;if(holdGone(BHOLD)){BHOLD='';close();renderBan();return}
  const disc=mon($('#bp-disc').value),total=c.sub-disc;let pay=mon($('#bp-pay').value);if(total<0)return toast('Chiết khấu lớn hơn tiền hàng');
  const liq=lowCheck()>0;if(liq){const pv=$('#bp-pin')?.value||'';if(!await pinOk(pv)){toast(pv?'Sai mật mã thanh lý':'Bán dưới giá vốn: nhập mật mã thanh lý để lưu',4000);$('#bp-pin')?.focus();return}}
  if(pay>total)pay=total;
  if(!BP&&pay<total)return toast('Khách lẻ phải trả đủ '+money(total)+'. Thiếu '+money(total-pay)+': muốn ghi nợ thì chọn tên khách, muốn bớt tiền thì ghi vào ô Chiết khấu.',6000);
  if(editOn('out')&&!await edAsk({lines:rows.map(({l,o})=>({fab:l.fab,color:l.color||'',qty:o.qty,price:mon(l.price)})),total,paid:pay,partner:BP}))return;if(editStop('out'))return;
  if(!sSame(c))return toast(SMOV,5000);const at=bAt(),mo=x=>{busy(b,!x);$$('#sh [data-x]').forEach(y=>y.disabled=!x)};
  mo(false);if(!await bSafe(c,at,liq))return mo(true);if(!sSame(c)){mo(true);return toast(SMOV,5000)}
  try{const nim=pay>0?[...(BEDIT?.imgs||[]),...await pimgUp()]:[];if(!sSame(c)){busy(b,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);return toast(SMOV,5000)}if(dvStop())return;
   if(editLost('out')){busy(b,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);return editStop('out')}
   if(editOn('out')&&(!await edSwap()||!sSame(c)&&(toast(SMOV,5000),true)))return mo(true);
   const mref=db.collection('moves').doc();const W=[];
   const lines=rows.map(({l,o})=>({fab:l.fab,color:l.color||'',qty:o.qty,price:mon(l.price),amt:o.amt,cost:o.cost,whole:l.mode==='roll'?1:0,cuts:o.cuts.map(x=>({roll:x.roll,qty:x.qty,cost:+RL[x.roll].cost||0,...(x.whole?{whole:1}:{}),...(isBulkCut(x)?{bulk:1}:{}),...(x.book!=null?{book:x.book}:{})}))}));
   const mv={type:'out',no:slipNo(liq?'TL':'B',at),partner:BP||'',lines,sub:c.sub,disc,total,cost:lines.reduce((a,l)=>a+l.cost,0),note:$('#bp-note').value.trim(),chan:bChan(),at,by:myName,...(liq?{liq:1}:{}),...(editOn('out')?{edited:EDITNO,edAt:Date.now(),...(EDITIMG.length?{imgs:EDITIMG}:{})}:{}),...dvOn()};
   W.push(mref.set({...mv,...ctPick()}));editDone(W,mv.no,mref.id,'out');dvDone(W,mref.id);
   const dec2=dvDec();for(const l of lines)for(const x of l.cuts)dec2[x.roll]=(dec2[x.roll]||0)+(x.book??x.qty);const upd={};
   for(const [rid,q] of Object.entries(dec2)){const r=RL[rid];const nl=r2(Math.max(0,r.left-q));upd[rid]={...r,left:nl};W.push(db.doc('rolls/'+rid).set({...stripId(r),left:nl}))}
   let y=null;if(pay>0){const pr=db.collection('payments').doc();y={partner:BP||'',dir:'in',amount:pay,method:meth,move:mref.id,note:'Thu tiền phiếu '+mv.no,at,by:myName,id:pr.id,...(nim.length?{imgs:nim}:{})};W.push(pr.set(stripId(y)))}
   const nx=[],ny=[];for(const [k,amt,note] of [['ship',bx.sh,'Vận chuyển phiếu '+mv.no],['comm',bx.cm,'Hoa hồng '+qf(bx.mq)+' m × '+money(mon(BX.comm.rate))+' phiếu '+mv.no]]){if(!BX[k].on||!amt)continue;const pid=BX[k].pid||'';
    const er2=db.collection('expenses').doc();const xd={cat:k,amount:amt,method:'cash',note,partner:pid,move:mref.id,at,by:myName,...(k==='comm'?{rate:mon(BX.comm.rate),qty:bx.mq}:{})};W.push(er2.set(xd));nx.push({...xd,id:er2.id});
    if(pid&&BX[k].paid){const pr=db.collection('payments').doc();const yy={partner:pid,dir:'out',amount:amt,method:'cash',move:mref.id,exp:er2.id,note:'Trả '+note,at,by:myName,id:pr.id};W.push(pr.set(stripId(yy)));ny.push(yy)}}
   const hid=BHOLD&&H[BHOLD]?BHOLD:'',hh=hid?{...H[hid],status:'done',move:mref.id,doneAt:at}:null,hy=hid?PY.filter(z=>z.hold===hid&&z.dir==='in'):[];if(hid)W.push(db.doc('holds/'+hid).set(hh));for(const z of hy)W.push(db.doc('payments/'+z.id).set({...stripId(z),move:mref.id}));
   await Promise.all(W);Object.assign(RL,upd);upd1(MV,{...mv,id:mref.id},1);if(y)upd1(PY,y);nx.forEach(z=>upd1(EX,z));ny.forEach(z=>upd1(PY,z));
   if(hid){H[hid]=hh;for(const z of hy)z.move=mref.id}BHOLD='';
   dvEnd();editEnd('out');sheetDirty=false;slipView(mref.id,mv,(liq?'Đã lưu phiếu thanh lý ':'Đã lưu phiếu bán ')+mv.no);later(()=>{renderBan();window.scrollTo(0,0)})}
  catch(er){busy(b,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);toast('Chưa lưu được: '+dvErr(er),5000)}finally{DVBUSY=false}}};

/* ----- Chuyển hàng nội bộ: từ nơi đang xem sang cửa hàng chính hoặc chi nhánh khác. Giá 0, không doanh thu, không công nợ.
   Cây ở nơi gửi bị trừ, nơi nhận có cây mới cùng mã, màu, số mét, giá vốn. Chi phí chuyển đi ghi vào chi phí vận chuyển của nơi gửi. ----- */
const trQ=o=>r2(o.cuts.reduce((a,x)=>a+(x.book??x.qty),0));
function trSave(){if(!need())return;const dest=trDest();if(dest===BR||(dest&&!BRS.some(b=>b.id===dest)))return toast('Chọn nơi nhận hàng');if(bMissStop())return;
 const c=sCalc();const rows=SL.map((l,i)=>({l,o:c.res[i]})).filter(x=>x.l.fab&&x.o.qty>0);const er=c.res.find(o=>o.err);if(er)return toast(er.err);
 const sh=mon(TRX.amt),dn=brName(dest),sn=brName(BR),cv=o=>Math.round(o.cuts.reduce((a,x)=>a+(x.book??x.qty)*(+RL[x.roll]?.cost||0),0));
 sheet(`<h2>Chuyển hàng sang ${esc(dn)}</h2><p class="hint" style="margin:4px 0 10px">Từ <b>${esc(sn)}</b> sang <b>${esc(dn)}</b>. Giá trị bằng 0: không tính doanh thu, không ghi nợ. Hàng rời kho ${esc(sn)} ngay; ${esc(dn)} duyệt nhận, ${esc(sn)} xác nhận lần cuối thì hàng mới vào kho ${esc(dn)} (giữ giá vốn từng cây).</p>${TRX.why&&BR&&!dest?`<p class="hint" style="margin:0 0 10px">Lý do trả: <b>${esc(TRWL[TRX.why]||'')}</b></p>`:''}
 <table class="it"><thead><tr><th>Vải, màu</th><th class="r">Số lượng</th>${R('k_cost')?'<th class="r">Giá vốn</th>':''}</tr></thead><tbody>${rows.map(({l,o})=>`<tr><td><b>${esc(F[l.fab].code)}</b> ${esc(F[l.fab].name||'')}<small>${esc(l.color||'')}${cutsLab(o.cuts)}</small></td><td class="r">${qf(trQ(o))} ${un(F[l.fab])}</td>${R('k_cost')?`<td class="r">${money(cv(o))}</td>`:''}</tr>`).join('')}</tbody></table>
 <div class="tot"><span>Tiền hàng</span><b>0 đ</b><span>Chi phí chuyển đi</span><b>${money(sh)}${sh?' · '+(TRX.pid&&PA[TRX.pid]?esc(PA[TRX.pid].name)+' · ':'')+(TRX.paid?(TRX.m==='transfer'?'chuyển khoản':'tiền mặt'):'ghi nợ'):''}</b></div>
 ${ctAsk(c)}<label class="f" for="tr-note">Ghi chú</label><input id="tr-note" class="in" placeholder="VD: xe anh Tuấn chở, người nhận chị Hoa">
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu phiếu chuyển hàng</button><button class="btn back" data-x>Quay lại sửa</button></div>`);
 $('#sh').onkeydown=null;$('#sh').oninput=null;
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();if(!('sv' in b.dataset))return;
  if(dvStop())return;if(!sSame(c))return toast(SMOV,5000);
  busy(b,true);if(!await bSafe(c))return busy(b,false);if(!sSame(c)){busy(b,false);return toast(SMOV,5000)}
  $$('#sh [data-x]').forEach(x=>x.disabled=true);const at=Date.now();
  try{const mref=db.collection('moves').doc(),W=[],dec2=dvDec();
   const lines=rows.map(({l,o})=>{const f=F[l.fab];const cuts=o.cuts.map(x=>{const r=RL[x.roll],q=r2(x.book??x.qty),bulk=isBulkCut(x);dec2[x.roll]=(dec2[x.roll]||0)+q;return{roll:x.roll,qty:q,cost:+r.cost||0,...(x.whole?{whole:1}:{}),...(bulk?{bulk:1}:{})}});
    const q=r2(cuts.reduce((a,x)=>a+x.qty,0));return{fab:l.fab,color:l.color||'',qty:q,price:0,amt:0,cost:Math.round(cuts.reduce((a,x)=>a+x.qty*x.cost,0)),whole:l.mode==='roll'?1:0,cuts}});
   const mv={type:'tr',no:slipNo('CK',at),partner:'',br:BR,to:dest,lines,sub:0,disc:0,total:0,cost:lines.reduce((a,l)=>a+l.cost,0),ship:sh,shipM:TRX.paid?TRX.m:'debt',...(TRX.pid?{shipTo:TRX.pid}:{}),shipPaid:TRX.paid?1:0,st:'wait',...(TRX.why&&BR&&!dest?{why:TRX.why}:{}),note:$('#tr-note').value.trim(),at,by:myName,...dvOn()};
   W.push(mref.set({...mv,...ctPick()}));dvDone(W,mref.id);
   for(const [rid,q] of Object.entries(dec2)){const r=RL[rid];const nl=r2(Math.max(0,r.left-q));W.push(db.doc('rolls/'+rid).set({...stripId(r),left:nl}));RL[rid]=RAW.RL[rid]={...r,left:nl}}
   shipWrite(W,TRX,sh,'Chi phí chuyển hàng sang '+dn+' phiếu '+mv.no,mref.id,at);
   await Promise.all(W);upd1(MV,{...mv,id:mref.id},1);
   logIt('tr','Chuyển hàng '+mv.no+' · '+sn+' → '+dn+' · '+lines.map(l=>(F[l.fab]?.code||'')+(l.color?' '+l.color:'')+' '+qf(l.qty)).join(', ')+(sh?' · chi phí '+money(sh):''),mref.id);
   editEnd('out');dvEnd();sheetDirty=false;slipView(mref.id,{...mv,id:mref.id},'Đã lưu phiếu chuyển hàng '+mv.no+', chờ '+dn+' duyệt');later(()=>{renderBan();window.scrollTo(0,0)})}
  catch(er){busy(b,false);$$('#sh [data-x]').forEach(x=>x.disabled=false);toast('Chưa lưu được: '+dvErr(er),5000)}finally{DVBUSY=false}}}
