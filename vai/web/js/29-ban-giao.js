/* ================= BÀN GIAO (CR-019): báo hàng trở, phiếu giao hàng, chốt thành phiếu bán hoặc phiếu chuyển, lịch sử ================= */
/* Đơn nằm ở bảng deliv (docs/03 mục 7b). Lập, sửa đơn chờ giao thì ghi như bản ghi khác; mọi bước sau gọi claude.deliv, server giữ luật (server/giao.mjs) */
const DVS={wait:'Chờ giao',ask:'Xin hủy',sent:'Chờ xác nhận',done:'Đã xong',cancel:'Đã hủy'};
const DVA={new:'Báo hàng',self:'Tự giao hàng, gửi chủ shop',edit:'Sửa đơn',assign:'Giao cho',sent:'Đã giao hàng',ask:'Xin hủy đơn',keep:'Giữ đơn, giao tiếp',back:'Trả lại người giao',cancel:'Hủy đơn',done:'Chốt đơn',free:'Chuyển về chưa giao cho ai'};
/* DVM: màn Bán vải đang làm việc với đơn bàn giao: {m:'new'|'edit'|'close', id, no, n: số dòng lịch sử lúc mở, x: {phone,addr,note,who}} */
let DVM=null,DVOK=false,DVBUSY=false,DVW='',CREW=[],DVT='open',DVP='month',DVN=100;
const crewL=(s,r)=>s.docs.map(d=>({...d.data(),uid:d.id})).filter(x=>x.role===r&&!x.locked).sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi'));
const dvRep=()=>!!DVM&&DVM.m!=='close',dvCls=()=>DVM?.m==='close';
const dvBr=d=>typeof d.dest==='string',dvTo=d=>dvBr(d)?brName(d.dest):RAW.PA[d.partner]?.name||'Khách đã xóa';
const dvOpenL=()=>Object.entries(RAW.DL).filter(([,d])=>inBr(d)&&['wait','ask','sent'].includes(d.st)).map(([id,d])=>({...d,id}));
const dvNew=()=>({phone:'',addr:'',note:'',who:'',cutTo:'',cutNote:''});
/* kho của màn chốt hiện như trước khi người giao lấy hàng, để sửa số lần cuối */
function dvScope(v=cur()){const x=dvCls()&&v==='ban'?DVM.id:'';if(x!==DVC){DVC=x;scope()}}
function dvOff(){if(!DVM)return;DVM=null;dvScope()}
function dvEnd(){dvOff();SL=[newSL()];BP='';BLE=false;BCH=BDATE='';BX=newBX();TRX=newTRX();BCHK=false}
/* mỗi màu một dòng: a = số báo, b = số giao, c = số trên phiếu */
function dvSum(d,m){const O={},add=(k,L)=>{for(const c of L){const i=c.fab+'|'+c.color;(O[i]=O[i]||{fab:c.fab,color:c.color,a:0,b:0,c:0})[k]=r2(O[i][k]+(+(c.sq??c.qty)||0))}};
 add('a',dvCuts(d.lines));add('b',dvCuts(d.real));if(m)add('c',dvCuts(m.lines));return Object.values(O)}
const dvTxt=(L,k)=>L.filter(x=>x[k]>0).map(x=>(F[x.fab]?.code||'?')+(x.color?' '+x.color:'')+' '+qf(x[k])+' '+un(F[x.fab])).join(', ');
const dvNe=(p,q)=>Math.abs(p-q)>EPS;
/* phiếu của đơn, kể cả khi phiếu đã được sửa thành phiếu mới; ids: mọi phiếu của đơn đó; vo: phiếu nằm ở Đã hủy */
function dvSlip(d,M){let id=d.move;const ids=[];for(let i=0;id&&i<50;i++){ids.push(id);const m=M?M.get(id):RAW.MV.find(x=>x.id===id);if(m)return{m,id,ids,gone:trSt(m)==='cx'};
 const v=voidOf(id);if(!v)break;if(v.repId&&!ids.includes(v.repId)){id=v.repId;continue}return{m:v.m,id,ids,gone:true,vo:1}}return{m:null,ids,gone:!!d.move}}

/* ---------- màn Bán vải ở chế độ báo hàng, chốt đơn ---------- */
const cutN=q=>String(r2(q)).replace('.',',');
function dvLines(lines){let gone=0;const L=[];for(const l of lines||[]){const w=[];
  /* cả cây chỉ khi cây còn đúng số trong đơn; cây vừa đổi số (hủy phiếu khác, kiểm kê) thì giữ số của đơn */
  const nguyen=c=>c.whole&&!c.bulk,het=c=>nguyen(c)&&!(RL[c.roll]?.left>EPS),du=c=>nguyen(c)&&Math.abs((RL[c.roll]?.left||0)-c.qty)<=EPS;
  for(const c of l.cuts||[])if(het(c))gone++;else if(du(c))w.push(c.roll);
  if(w.length)L.push({...newSL(l.fab),color:l.color||'',mode:'roll',sel:w,fold:true});
  for(const c of l.cuts||[])if(!het(c)&&!du(c))L.push({...newSL(l.fab),color:l.color||'',mode:'cut',qty:cutN(c.qty),roll:c.roll})}
 if(gone)toast(gone+' cây trong đơn không còn trong kho, chọn cây khác',6000);return L.length?L:[newSL()]}
async function dvStart(M,fill){if(!need())return;if(SL.some(l=>l.fab)&&!await ask('Màn Bán vải đang có phiếu làm dở. Mở đơn bàn giao thì phần đó bị bỏ.','Bỏ, mở đơn'))return;
 editEnd('out');BHOLD='';dvEnd();DVM=M;dvScope('ban');fill?.();sheetDirty=false;close();show('ban')}
const dvAmt=d=>d.ship?d.ship.toLocaleString('vi-VN'):'';
/* báo hàng mới, hoặc sửa đơn chờ giao */
function dvEdit(id){if(!R('b_out'))return;const d=id&&RAW.DL[id];if(!d)return dvStart({m:'new',id:'',no:'',n:0,x:dvNew()});if(d.st!=='wait')return dvView(id);
 return dvStart({m:'edit',id,no:d.no,n:(d.hist||[]).length,x:{phone:d.phone||'',addr:d.addr||'',note:d.note||'',who:d.who||(d.shop?'@shop':''),cutTo:RAW.CJ[id]?.who||'',cutNote:RAW.CJ[id]?.note||'',cut0:[RAW.CJ[id]?.who||'',RAW.CJ[id]?.note||'']}},()=>{BP=dvBr(d)?'@br:'+(d.dest||'main'):d.partner;DVM.to=BP;const p=(dvBr(d)?BRS.find(b=>b.id===d.dest):RAW.PA[d.partner])||{};DVM.pre={phone:p.phone||'',addr:p.addr||''};BCH=d.chan||'';TRX={...newTRX(),pid:d.shipTo||'',amt:dvAmt(d)};SL=dvLines(d.lines)})}
/* chủ shop chốt: điền sẵn số người giao đã nhập (chưa giao thì số báo), giá theo lần bán trước */
function dvClose(id){const d=RAW.DL[id];if(!full||!d||!['wait','sent'].includes(d.st))return dvView(id);
 return dvStart({m:'close',id,no:d.no,n:(d.hist||[]).length,x:dvNew()},()=>{
  if(dvBr(d)){BP='@br:'+(d.dest||'main');TRX={...newTRX(),pid:d.shipTo||'',amt:dvAmt(d)}}else{BP=d.partner;if(d.ship)BX.ship={on:true,pid:d.shipTo||'',amt:dvAmt(d),paid:false};BCH=d.chan||''}SL=dvLines(d.real||ctReal(id,d.lines))})}
/* nơi khác muốn mở màn Bán vải để bán (ô lệnh ở Kho, trang mã vải, trang khách): đang báo hàng, chốt đơn thì hỏi trước, không lẫn vào đơn */
async function dvFree(){if(!DVM)return true;if(!await ask('Màn Bán vải đang '+(dvCls()?'chốt đơn '+esc(DVM.no):dvRep()&&DVM.id?'sửa đơn '+esc(DVM.no):'báo hàng trở')+' làm dở. Bỏ phần đó để lập phiếu bán?','Bỏ, lập phiếu bán'))return false;dvEnd();return true}
/* đơn vừa được máy khác sửa, chốt hoặc hủy: phần đang mở không còn đúng */
function dvStale(){if(!DVM?.id||!DVOK||DVBUSY)return false;const d=RAW.DL[DVM.id];return !d||brOf(d)!==BR||!(dvCls()?['wait','sent']:['wait']).includes(d.st)||(d.hist||[]).length!==DVM.n}
function dvStop(){if(!dvStale())return false;const no=DVM.no;dvEnd();sheetDirty=false;close();toast('Đơn '+no+' vừa được thay đổi ở máy khác. Mở lại từ Bàn giao để xem.',6000);later(()=>render());return true}
/* đang chốt đơn chưa giao mà người cắt vừa xong: điền số cắt thật vào dòng chưa sửa, mỗi phần một lần (CR-035) */
function dvCut(){const d=dvCls()&&RAW.DL[DVM.id];if(!d||d.real)return;const A=dvCuts(d.lines),B=dvCuts(ctReal(DVM.id,d.lines)),S=DVM.cut=DVM.cut||{};
 A.forEach((x,i)=>{if(S[i]||RAW.CJ[DVM.id]?.st!=='done')return;S[i]=1;if(!dvNe(x.qty,B[i].qty))return;const l=SL.find(l=>l.mode==='cut'&&l.fab===x.fab&&(l.color||'')===x.color&&l.roll===x.roll&&l.qty===cutN(x.qty));if(l)l.qty=cutN(B[i].qty)})}
function dvBan(){dvScope('ban');dvCut();const el=$('#dvx'),v=$('#v-ban');v.classList.toggle('dv',dvRep());v.classList.toggle('dvc',dvCls());
 $('#v-ban h2').textContent=dvRep()?(DVM.m==='edit'?'Sửa đơn '+DVM.no:'Báo hàng trở'):dvCls()?'Chốt đơn '+DVM.no:'Phiếu bán vải';
 el.hidden=!dvRep();$('#dvn').hidden=!DVM;$('#bpart').disabled=dvCls();if(!DVM)return;BLE=false;
 const d=dvCls()?RAW.DL[DVM.id]:null,df=d?.real?dvSum(d).filter(x=>dvNe(x.a,x.b)):[];
 $('#dvn').innerHTML=(dvRep()?'Chỉ báo hàng, <b>không cần giá</b>. Kho chưa trừ tới khi hàng được giao.':d?.st==='sent'?`${esc(d.whoName||'Người giao')} đã giao hàng. Kiểm tra số lượng${dvBr(d)?'':', giá'} rồi lưu là xong đơn.`:'Đơn chưa có số giao thật. Sửa số nếu khác rồi lưu là xong đơn.')
  +(df.length?'<div class="dvd">Lệch so với lúc báo: '+df.map(x=>`${esc(F[x.fab]?.code||'?')} ${esc(x.color)} báo ${qf(x.a)}, giao ${qf(x.b)}`).join('; ')+'</div>':'')+(dvCls()&&ctLech(RAW.CJ[DVM.id])?'<div class="dvd">Người cắt ghi: '+esc(ctRealT(RAW.CJ[DVM.id]))+' (phải cắt '+esc(dvTxt(dvSum(RAW.CJ[DVM.id]),'a'))+')</div>':'')+(ctOpen(RAW.CJ[DVM.id])?dvCls()?'<div class="dvd">Hàng chưa cắt xong. Lưu là việc cắt coi như xong luôn.</div>':RAW.CJ[DVM.id].st==='doing'?'<div class="dvd">Hàng đang cắt. Đổi hàng thì người cắt phải làm lại.</div>':'':'')+'<button class="btn g s" data-dvq>Bỏ, không làm nữa</button>';
 if(!dvRep())return;const x=DVM.x,p=isTr()?BRS.find(b=>b.id===trDest())||{}:PA[BP]||{},o=DVM.pre||{};
 const W=dvWhoL();if(W.length&&!W.some(o=>o[0]===x.who))x.who=CREW.length||DVM.m==='edit'?'':'@shop';if(dvSelf())$('#dvn').firstChild.textContent='Hàng đã đi rồi: ',$('#dvn b').textContent='kho trừ ngay khi gửi',$('#dvn b').nextSibling.textContent=', chủ shop kiểm số, điền giá rồi chốt. Không cần giá.';
 /* điện thoại, địa chỉ lấy theo nơi nhận, trừ khi đã tự sửa */
 if(DVM.to!==BP){for(const k of ['phone','addr'])if(!x[k]||x[k]===o[k])x[k]=p[k]||'';DVM.to=BP;DVM.pre={phone:p.phone||'',addr:p.addr||''}}
 el.innerHTML=`<div class="fbg2"><div><label class="f" for="dv-p">Điện thoại người nhận</label><input id="dv-p" class="in" data-dv="phone" inputmode="tel" maxlength="40" value="${esc(x.phone)}"></div><div><label class="f" for="dv-a">Địa chỉ giao</label><input id="dv-a" class="in" data-dv="addr" maxlength="300" value="${esc(x.addr)}"></div></div>
 ${W.length?`<label class="f" for="dv-w">Người giao</label>${dvSel(W,x.who,'id="dv-w" data-dv="who"')}`:''}<label class="f" for="dv-n">Ghi chú</label><input id="dv-n" class="in" data-dv="note" maxlength="500" value="${esc(x.note)}" placeholder="VD: gọi trước khi tới">${full&&CCREW.length?ctForm('dv',x.cutTo,x.cutNote):''}`}
const dvSel=(L,v,at)=>`<select class="in" ${at}>${L.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
const dvCrewL=()=>[['@shop','Shop tự giao'],...CREW.map(c=>[c.uid,c.name])];
/* ô Người giao lúc lập, sửa đơn (CR-021): ai lập cũng phải chọn; sau đó chỉ chủ shop đổi được. Rỗng: không có ô này */
function dvWhoL(){if(!dvRep())return[];const nw=DVM.m==='new';if(full)return CREW.length?[['',nw?'— Chọn người giao —':'— Chưa giao cho ai —'],...dvCrewL()]:[];
 return nw?[...(CREW.length?[['','— Chọn người giao —']]:[]),...(isTr()?[]:[['@me','Tôi tự giao (đã giao xong)']]),...dvCrewL()]:[]}
const dvSelf=()=>dvRep()&&DVM.m==='new'&&!full&&!isTr()&&DVM.x.who==='@me';
$('#dvx').addEventListener('input',e=>{const k=e.target.dataset.dv;if(k&&DVM)DVM.x[k]=e.target.value;if(k==='who'){dvBan();bSums();bMissUI();$('#dv-w')?.focus()}});
$('#dvn').onclick=async e=>{if(!e.target.closest('[data-dvq]')||!await ask('Bỏ phần đang làm? Đơn đã lưu trước đó không đổi.','Bỏ'))return;dvEnd();show('bangiao')};
/* lần gửi trước đã tới server mà trả lời bị rớt (DVM.sid đã có đơn): không gửi nữa, kẻo thành hai đơn */
const DVSENT=no=>`Đơn ${no} đã gửi từ lần trước. Vừa sửa gì sau đó thì chưa được lưu, nhắn chủ shop chỉnh khi chốt.`;
function dvSent(){const d=DVM?.sid&&RAW.DL[DVM.sid];if(!d||d.byId!==me)return false;dvEnd();toast(DVSENT(d.no),8000);DVT='open';show('bangiao');return true}
async function dvSave(){if(!need()||dvStop()||dvSent()||bMissStop())return;const c=sCalc(),er=c.res.find(o=>o.err);if(er)return toast(er.err,5000);
 const lines=SL.map((l,i)=>({l,o:c.res[i]})).filter(x=>x.l.fab&&x.o.qty>0).map(({l,o})=>({fab:l.fab,color:l.color||'',whole:l.mode==='roll'?1:0,cuts:o.cuts.map(x=>({roll:x.roll,qty:x.book??x.qty,...(x.whole?{whole:1}:{}),...(isBulkCut(x)?{bulk:1}:{})}))}));
 const b=$('#bsave');busy(b,true);const duoc=await bSafe(c);busy(b,false);if(!duoc||!DVM||dvStop())return;if(!sSame(c))return toast(SMOV,5000);
 const old=DVM.id?RAW.DL[DVM.id]:null,x=DVM.x,ref=old?db.doc('deliv/'+DVM.id):db.collection('deliv').doc();
 const d={...(old||{}),lines,shipTo:TRX.pid||'',ship:mon(TRX.amt),phone:x.phone,addr:x.addr,note:x.note,who:x.who,st:'wait',...(ctNeed(c)?{cut:x.cut0?{...(x.cutTo!==x.cut0[0]?{to:x.cutTo}:{}),...(x.cutNote!==x.cut0[1]?{note:x.cutNote}:{})}:{to:x.cutTo,note:x.cutNote}}:{})};delete d.partner;delete d.dest;delete d.chan;if(isTr())d.dest=trDest();else{d.partner=BP;d.chan=bChan()}
 busy(b,true);DVBUSY=true;try{if(dvSelf()){/* gửi lại sau khi rớt mạng vẫn là đơn cũ, không trừ kho hai lần */
   const id=DVM.sid=DVM.sid||ref.id;try{await claude.deliv(id,'self',{br:BR,partner:BP,chan:bChan(),lines,phone:x.phone,addr:x.addr,note:x.note,shipTo:d.shipTo,ship:d.ship})}catch(e){if(e.code==='conflict'&&dvSent())return;throw e}
   dvEnd();toast('Đã gửi chủ shop. Kho đã trừ, đơn chờ chốt',4500);DVT='open';return show('bangiao')}
  await ref.set(d);dvEnd();toast(old?'Đã sửa đơn '+old.no:'Đã báo hàng. Đơn nằm ở Phiếu giao hàng',4500);DVT='open';show('bangiao')}
 catch(e){toast('Chưa lưu được: '+dvErr(e),6000)}finally{busy(b,false);DVBUSY=false}}
const dvErr=e=>/^(giao|cat)-/.test(e?.code||'')?e.message:wErr(e);
/* đi cùng gói với phiếu bán, phiếu chuyển lúc chốt */
const dvOn=()=>dvCls()?{deliv:DVM.id}:{};
const dvDec=()=>{const o={};if(DVC)for(const c of dvCuts(RAW.DL[DVC]?.real))if(RL[c.roll])o[c.roll]=0;return o};
function dvDone(W,mid){if(!dvCls())return;DVBUSY=true;W.push(db.doc('deliv/'+DVM.id).set({...RAW.DL[DVM.id],st:'done',move:mid}))}

/* ---------- một đơn ---------- */
/* bản vừa ghi ở máy này, server chưa trả: who còn là lựa chọn trong ô */
const dvShop=d=>!!d.shop||d.who==='@shop';
const dvWho=d=>d.whoName||CREW.find(c=>c.uid===d.who)?.name||(dvShop(d)?'Shop tự giao':'Chưa giao cho ai');
const dvTag=st=>`<span class="dvt ${st}">${DVS[st]||st}</span>`;
function dvView(id){const d=RAW.DL[id];if(!d)return toast('Không còn đơn này');const s=dvSlip(d),L=dvSum(d,s.m),b=!!d.real,c=!!s.m,pick=d.st==='wait'&&full&&CREW.length>0;
 const cell=(q,r,u)=>`<td class="r${dvNe(q,r)?' dvd':''}">${qf(q)} ${u}</td>`,kv=(k,v)=>v?`<span>${k}</span><b>${v}</b>`:'';
 const bt=(k,l,cl='g')=>`<button class="btn ${cl}" data-dvb="${k}">${l}</button>`,w=d.st==='wait',st=d.st==='sent',ak=d.st==='ask',cg=CREW.some(c=>c.uid===d.who);
 sheet(`<div data-dvw><h2>Đơn ${esc(d.no)} ${dvTag(d.st)}</h2>
 <div class="dvk">${kv(dvBr(d)?'Chi nhánh nhận':'Khách',esc(dvTo(d)))}${kv('Điện thoại',d.phone?`<a href="tel:${esc(d.phone.replace(/[^\d+]/g,''))}">${esc(d.phone)}</a>`:'')}${kv('Địa chỉ',esc(d.addr||''))}${kv('Vận chuyển',d.shipTo||d.ship?esc(RAW.PA[d.shipTo]?.name||'')+(d.ship&&d.st!=='done'?' · '+money(d.ship)+(d.st==='cancel'?'':', ghi nợ khi chốt'):''):'')}${kv('Người giao',pick?'':esc(dvWho(d)))}${kv('Ghi chú',esc(d.note||''))}${kv('Lý do',esc(d.why||''))}</div>
 ${pick?`<label class="f" for="dv-as">Người giao</label>${dvSel([['','— Chưa giao cho ai —'],...dvCrewL()],d.who||(d.shop?'@shop':''),'id="dv-as"')}`:''}
 <table class="dvtb"><thead><tr><th>Vải, màu</th><th class="r">Báo</th>${b?'<th class="r">Đã giao</th>':''}${c?'<th class="r">Trên phiếu</th>':''}</tr></thead><tbody>${L.map(x=>{const u=un(F[x.fab]);return `<tr><td><b>${esc(fabName(x.fab))}</b><small>${esc(x.color)}</small></td><td class="r">${qf(x.a)} ${u}</td>${b?cell(x.b,x.a,u):''}${c?cell(x.c,b?x.b:x.a,u):''}</tr>`}).join('')}</tbody></table>
 ${ctBox(id)}${s.gone&&d.st==='done'?'<div class="note">Phiếu của đơn này đã hủy.</div>':''}
 <h3>Quá trình</h3><div class="dvh">${(d.hist||[]).map(h=>`<div><small>${when(h.at)}</small> <b>${esc(h.by||'?')}</b>: ${DVA[h.act]||esc(h.act)}${h.txt?' · '+esc(h.txt):''}</div>`).join('')}</div>
 <div class="row" style="margin-top:14px">${full&&(w||st)?bt('close','✓ Chốt đơn',''):''}${full&&ak?bt('keep','Giữ đơn, giao tiếp',''):''}${w&&R('b_out')?bt('edit','Sửa đơn'):''}${full&&st?bt('back',cg?'Trả lại người giao':'Trả lại, chưa chốt'):''}${c&&R('d_view')?bt('slip','Xem phiếu'):''}${(full&&(w||st||ak))||(w&&d.byId===me)?bt('cancel','Hủy đơn','r s'):''}<button class="btn back" data-x>Đóng</button></div></div>`);
 DVW=id;$('#sh').onchange=e=>{if(e.target.id==='dv-as')dvAct(id,'assign',{to:e.target.value},e.target)};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();const k=b.dataset.dvb;
  if(k==='close')return dvClose(id);if(k==='edit')return dvEdit(id);if(k==='slip')return s.vo?voidView(s.id):slipView(s.id,s.m);if(k==='keep')return dvAct(id,k,{},b);
  if(k==='back'||k==='cancel'){const why=await gate(k==='back'?`Trả đơn <b>${esc(d.no)}</b> ${cg?'lại cho người giao? Hàng cộng lại vào kho, đơn về Chờ giao.':'về Chưa giao cho ai? Hàng cộng lại vào kho, chọn người giao sau.'}`:`Hủy đơn <b>${esc(d.no)}</b>?${st?' Hàng cộng lại vào kho.':''}${ctWarn(id)}`,k==='back'?'Trả lại':'Hủy đơn',{why:'Lý do',nopin:1});if(why)dvAct(id,k,{why},b)}}}
async function dvAct(id,act,args,b){const d=RAW.DL[id];if(!d||!need())return false;busy(b,true);try{await claude.deliv(id,act,{...args,from:(d.hist||[]).length});sheetDirty=false;dvGot();toast('Đơn '+d.no+': '+DVA[act].toLowerCase());return true}
 catch(er){toast('Chưa làm được: '+dvErr(er),6000);return false}finally{busy(b,false)}}
/* dữ liệu đơn vừa về: hộp đơn đang mở thì vẽ lại */
function dvGot(){DVOK=true;if(DVW&&$('#sh [data-dvw]')&&!sheetDirty)dvView(DVW)}

/* ---------- màn Bàn giao ---------- */
/* đơn đã xong, đã hủy cùng phiếu bán, phiếu chuyển lập thẳng ở nơi đang xem, mới nhất trước */
function dvHist(a=0,z=Infinity,q=''){const M=new Map(RAW.MV.map(m=>[m.id,m])),S=new Set(),nq=norm(q),L=[];
 for(const [id,d] of Object.entries(RAW.DL)){if(!inBr(d))continue;const s=d.move?dvSlip(d,M):{m:null,ids:[]};s.ids.forEach(x=>S.add(x));if(!['done','cancel'].includes(d.st))continue;
  const sum=dvSum(d,s.m);L.push({k:'dv',id,no:d.no,no2:s.m?.no||'',at:d.hist?.at(-1)?.at||d.at,to:dvTo(d),by:d.whoName||d.by||'',st:d.st,gone:!!s.gone&&d.st==='done',a:dvTxt(sum,'a'),c:s.m?dvTxt(sum,'c'):'',diff:!!s.m&&sum.some(x=>dvNe(x.a,x.c)),why:d.why||''})}
 for(const m of RAW.MV){if(!inBr(m)||!['out','tr'].includes(m.type)||S.has(m.id))continue;L.push({k:'mv',id:m.id,no:m.no,no2:'',at:m.at,to:m.type==='tr'?brName(m.to||''):pName(m.partner),by:m.by||'',st:m.type,gone:trSt(m)==='cx',a:dvTxt(dvSum({lines:m.lines}),'a'),c:'',diff:false,why:''})}
 return L.filter(x=>x.at>=a&&x.at<z&&(!nq||norm([x.no,x.no2,x.to,x.a,x.c,x.by].join(' ')).includes(nq))).sort((x,y)=>y.at-x.at)}
const dvRow=d=>`<div class="pr" data-dvo="${esc(d.id)}"><div><div class="nm">${esc(dvTo(d))} ${dvTag(d.st)}${ctOpen(RAW.CJ[d.id])?' '+ctTag(d.id):''}</div><div class="sb">${esc(dvTxt(dvSum(d),d.real?'b':'a'))}</div><div class="sb">${d.no?esc(d.no)+' · '+when(d.at)+' · '+esc(d.by||''):'Đang lưu…'}${d.shipTo?' · '+esc(RAW.PA[d.shipTo]?.name||''):''}${d.why?' · lý do: '+esc(d.why):''}</div></div><div class="bl"><small>${(d.who&&!dvShop(d)?'🚚 ':'')+esc(dvWho(d))}</small></div></div>`;
const dvHRow=x=>`<div class="pr" ${x.k==='dv'?'data-dvo':'data-dvm'}="${esc(x.id)}"><div><div class="nm">${esc(x.to)} ${x.k==='dv'?dvTag(x.st):`<span class="dvt mv">${x.st==='tr'?'Chuyển thẳng':'Bán thẳng'}</span>`}${x.gone?' <span class="dvt cancel">phiếu đã hủy</span>':''}</div>
 <div class="sb">${x.diff?`báo ${esc(x.a)} → <b class="dvd">chốt ${esc(x.c)}</b>`:esc(x.c||x.a)}</div><div class="sb">${esc(x.no)}${x.no2?' → '+esc(x.no2):''} · ${when(x.at)}${x.by?' · '+esc(x.by):''}${x.why?' · lý do: '+esc(x.why):''}</div></div></div>`;
const DVTABS=[['open','Phiếu giao hàng'],['cat','Việc cắt'],['hist','Lịch sử'],['chat','Nhắn tin']];
function renderBanGiao(){const O=dvOpenL().sort((a,b)=>a.at-b.at),rep=R('b_out'),nc=ctList().length,N={open:O.length,cat:nc,chat:ntNew()};$('#dvh').textContent='Bàn giao'+(BRS.length?' · '+brName(BR):'');$('#dvnew').hidden=!rep;
 setH($('#dvtab'),DVTABS.filter(([k])=>k!=='cat'||nc||CCREW.length||DVT==='cat').map(([k,l])=>`<button data-dvt="${k}" class="${k===DVT?'on':''}">${l}${N[k]?' ('+N[k]+')':''}</button>`).join(''));for(const [k] of DVTABS)$('#dv-'+k).hidden=DVT!==k;
 if(DVT==='open'){const G=[['Người giao xin hủy, cần trả lời',O.filter(d=>d.st==='ask')],['Đã giao, chờ chủ shop chốt',O.filter(d=>d.st==='sent')],['Chưa giao cho ai',O.filter(d=>d.st==='wait'&&!d.who&&!d.shop)],['Shop tự giao',O.filter(d=>d.st==='wait'&&dvShop(d))],['Chờ giao',O.filter(d=>d.st==='wait'&&d.who&&!dvShop(d))]];
  setH($('#dv-open'),G.filter(g=>g[1].length).map(([h,L])=>`<h3>${h} (${L.length})</h3>${L.map(dvRow).join('')}`).join('')||`<div class="empty">Không có đơn nào đang chờ.${rep?'<br>Bấm <b>+ Báo hàng trở</b> khi có hàng cần giao cho khách hoặc chi nhánh.':''}</div>`)}
 if(DVT==='cat')ctRender();if(DVT==='chat')ntRender();
 if(DVT==='hist'){perSeg($('#dvper'),DVP,p=>{DVP=p;DVN=100;renderBanGiao()});const L=dvHist(...rng(DVP),$('#dvq').value);
  setH($('#dvlist'),L.slice(0,DVN).map(dvHRow).join('')+(L.length>DVN?`<button class="btn g s" data-dvmore style="margin-top:10px">Xem thêm ${L.length-DVN} đơn cũ hơn</button>`:'')||'<div class="empty">Chưa có đơn nào trong khoảng này.</div>')}}
$('#dvnew').onclick=()=>dvEdit();
$('#dvtab').onclick=e=>{const b=e.target.closest('[data-dvt]');if(b){DVT=b.dataset.dvt;renderBanGiao()}};
$('#dvq').oninput=()=>{DVN=100;renderBanGiao()};
$('#v-bangiao').addEventListener('click',e=>{if(e.target.closest('[data-dvmore]')){DVN+=300;return renderBanGiao()}const r=e.target.closest('[data-dvo],[data-dvm]');if(!r)return;if(r.dataset.dvo)return dvView(r.dataset.dvo);if(R('d_view'))slipView(r.dataset.dvm);else toast('Bạn chưa được cấp quyền xem phiếu')});
/* nút ở trang chủ: số đơn đang chờ */
function dvHome(){const n=dvOpenL().length,t=ntNew(),x=full?ctList().filter(([,j])=>!j.who).length:0;setH($('#hdvb'),(n?`<b class="bdg">${n}</b>`:'')+(x?`<b class="bdg ct">✂${x}</b>`:'')+(t?`<b class="bdg ch">💬${t}</b>`:''))}
