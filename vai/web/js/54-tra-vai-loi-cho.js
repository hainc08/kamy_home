/* ================= TRẢ VẢI LỖI CHO NHÀ CUNG CẤP ================= */
/* st: phần đang làm dở, dùng khi quay lại từ hộp thêm đơn vị vận chuyển */
function rsForm(pid,fab0,st){if(!R('n_in'))return toast('Bạn chưa được cấp quyền nhập, trả hàng NCC');
 const sups=Object.entries(PA).filter(([,p])=>p.kind==='supplier');let fab=fab0||'',SEL={},P=pid||'',meth='cash';const TX=st?.TX||newTRX();if(st){fab=st.fab;SEL=st.SEL;P=st.P}
 const fabsWith=Object.keys(F).filter(id=>Object.values(RL).some(r=>r.fab===id&&r.left>EPS)).sort((a,b)=>String(F[a].code).localeCompare(String(F[b].code),'vi',{numeric:true}));
 if(!fab&&fabsWith.length)fab=fabsWith[0];
 sheet(`<h2>Trả vải lỗi cho nhà cung cấp</h2><p class="hint">Chọn cây vải lỗi trả lại NCC. Vải được trừ khỏi kho, tiền được trừ vào công nợ NCC (hoặc ghi NCC hoàn tiền).</p>
 <label class="f" for="rs-p">Nhà cung cấp</label><select id="rs-p" class="in"><option value="">— Chọn nhà cung cấp —</option>${sups.map(([id,p])=>`<option value="${esc(id)}"${id===P?' selected':''}>${esc(p.name)}</option>`).join('')}</select>
 <label class="f" for="rs-f">Mẫu vải</label><select id="rs-f" class="in">${fabsWith.map(id=>`<option value="${esc(id)}"${id===fab?' selected':''}>${esc(fabName(id))}</option>`).join('')}</select>
 <div id="rs-l"></div><div id="rs-s" class="note" style="margin-top:10px"></div>
 <label class="f" for="rs-n">Lý do (lỗi gì)</label><input id="rs-n" class="in" placeholder="VD: vải loang màu, thủng, sai khổ">
 <label class="rck" style="margin-top:10px"><input type="checkbox" id="rs-r"> NCC hoàn tiền ngay (không trừ vào nợ)</label>
 <div class="seg" id="rs-m" hidden><button data-m="cash" class="on">Tiền mặt</button><button data-m="transfer">Chuyển khoản</button></div>
 <div id="rs-x" style="margin-top:10px"></div>
 <div class="miss-l" id="rs-miss" role="alert" hidden></div>
 <div class="row" style="margin-top:14px"><button class="btn" data-sv>Lưu phiếu trả NCC</button><button class="btn back" data-x>Quay lại</button></div>`);
 const tot=()=>{let q=0,v=0,n=0;for(const [rid,x] of Object.entries(SEL)){const r=RL[rid];if(!r)continue;n++;q+=x.q;v+=x.q*x.p}return{q:r2(q),v:Math.round(v),n}};
 const dp=r=>fabPrice(r),shipD=()=>$('#rs-x').innerHTML=shipBox(TX,'rs','Cước của lần trả này, vào chi phí của shop. Cước lần nhập trước giữ nguyên cho bên đã ghi.');
 const fromP=r=>{const m=MV.find(x=>x.id===r.src);return !!m&&(m.type==='in'||m.type==='open')&&(!m.partner||m.partner===P)}; /* không cho trả cây của NCC khác hoặc cây khách trả lại */
 const draw=()=>{const rs=rollsOf(fab).filter(r=>!P||fromP(r)).sort((a,b)=>String(a.color).localeCompare(String(b.color),'vi')||a.n-b.n),u=un(F[fab]);
  $('#rs-l').innerHTML=rs.length?`<div class="hint" style="margin:8px 2px 4px">Tích cây trả lại, sửa số ${u} nếu chỉ trả một phần. Giá trừ nợ mặc định là giá vải trên phiếu nhập, không gồm cước.</div>`+rs.map(r=>{const s=SEL[r.id];return `<div class="fkr" data-r="${esc(r.id)}"><label class="fkn"><input type="checkbox" data-on${s?' checked':''}><span><b>${esc(r.color||'Không màu')}</b> · ${esc(rollLab(r))}<br><span class="hint" style="margin:0">còn ${qf(r.left)} ${u} · vốn ${money(r.cost||0)}/${u}</span></span></label><input class="in" data-q inputmode="decimal" placeholder="${qf(r.left)}" value="${s?qf(s.q):''}"${s?'':' disabled'}><input class="in" data-pr inputmode="numeric" placeholder="giá ${dp(r).toLocaleString('vi-VN')}" value="${s&&s.p!==dp(r)?s.p.toLocaleString('vi-VN'):''}"${s?'':' disabled'}></div>`}).join(''):`<div class="hint">${P?'Mẫu này không còn cây nào nhập từ nhà cung cấp này.':'Chọn nhà cung cấp trước để thấy các cây nhập từ họ.'}</div>`;
  const t=tot();$('#rs-s').innerHTML=t.n?`Trả <b>${t.n}</b> cây · <b>${qf(t.q)}</b> · trừ <b>${money(t.v)}</b>`:'Chưa chọn cây nào.';missUI()};
 /* đủ tên, giá mới cho lưu (CR-008); giá để trống thì lấy giá vải trên phiếu nhập, bằng 0 thì phải điền */
 let chk=false;const missUI=()=>{const L=[];if(chk){if(!P)L.push({t:'Chưa chọn nhà cung cấp',s:'#rs-p'});const ids=Object.keys(SEL).filter(id=>RL[id]);if(!ids.length)L.push({t:'Chưa chọn cây vải nào',s:'#rs-f'});for(const id of ids)if(!(SEL[id].p>0)){const r=RL[id];L.push({t:`${F[r.fab]?.code||''} ${r.color||''} · ${rollLab(r)}: chưa có giá`,s:`[data-r="${id}"] [data-pr]`,f:'#rs-f'})}L.push(...missFee('Chi phí vận chuyển',TX.pid,mon(TX.amt),'[data-rsp]','[data-rss]'))}missDraw($('#rs-miss'),L,$('#sh'));return L};
 draw();shipD();if(st){$('#rs-n').value=st.note;$('#rs-r').checked=st.ref;$('#rs-m').hidden=!st.ref;meth=st.meth;$$('#rs-m button').forEach(x=>x.classList.toggle('on',x.dataset.m===meth))}
 $('#sh').onchange=e=>{const el=e.target;if(el.id==='rs-f'){fab=el.value;draw();return}if(el.id==='rs-p'){P=el.value;SEL={};draw();return}if(el.id==='rs-r'){$('#rs-m').hidden=!el.checked;return}if('rsp' in el.dataset){TX.pid=el.value;shipD();missUI();return}
  const row=el.closest('[data-r]');if(!row)return;const r=RL[row.dataset.r];if('on' in el.dataset){if(el.checked)SEL[row.dataset.r]={q:r.left,p:dp(r)};else delete SEL[row.dataset.r];sheetDirty=true;draw()}};
 $('#sh').oninput=e=>{if('rss' in e.target.dataset){TX.amt=e.target.value;missUI();return}const row=e.target.closest('[data-r]');if(!row||!SEL[row.dataset.r])return;const r=RL[row.dataset.r],s=SEL[row.dataset.r];
  if('q' in e.target.dataset){const v=dec(e.target.value);s.q=v>0?Math.min(v,r.left):r.left}if('pr' in e.target.dataset){const v=mon(e.target.value);s.p=v>0?v:dp(r)}const t=tot();$('#rs-s').innerHTML=`Trả <b>${t.n}</b> cây · <b>${qf(t.q)}</b> · trừ <b>${money(t.v)}</b>`;missUI()};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rsm){TX.paid=b.dataset.rsm!=='debt';if(TX.paid)TX.m=b.dataset.rsm;return shipD()}
  if('rsn' in b.dataset){const s={fab,SEL,P,TX,meth,ref:$('#rs-r').checked,note:$('#rs-n').value};return partnerForm('service',null,id=>{TX.pid=id;rsForm(pid,fab0,s)},'ship')}
  if(b.dataset.m){meth=b.dataset.m;$$('#rs-m button').forEach(x=>x.classList.toggle('on',x===b));return}
  if('x' in b.dataset)return pid?partnerView(pid):fab0?fabView(fab0):close();if(!('sv' in b.dataset)||!need())return;
  chk=true;if(missUI().length)return;
  /* máy khác vừa bán bớt: đưa về số còn lại, xem lại rồi mới lưu (LT-012) */
  let mov=false;for(const id of Object.keys(SEL)){const r=RL[id];if(!r||!(r.left>EPS)){delete SEL[id];mov=true}else if(SEL[id].q>r.left+EPS){SEL[id].q=r.left;mov=true}}if(mov){draw();return toast(KMOV,5000)}
  const ids=Object.keys(SEL).filter(id=>RL[id]);
  const G={};for(const rid of ids){const r=RL[rid],s=SEL[rid],k=r.fab+'|'+(r.color||'')+'|'+s.p;const g=(G[k]=G[k]||{fab:r.fab,color:r.color||'',qty:0,price:s.p,cost:0,cuts:[]});g.qty=r2(g.qty+s.q);g.cost+=s.q*(+r.cost||0);g.cuts.push({roll:rid,qty:r2(s.q),...(Math.abs(s.q-r.left)<EPS?{whole:1}:{})})}
  const lines=Object.values(G).map(g=>({...g,cost:Math.round(g.cost),amt:Math.round(g.qty*g.price)})),total=lines.reduce((a,l)=>a+l.amt,0),at=Date.now();
  const mref=db.collection('moves').doc();const mv={type:'rs',no:slipNo('TN',at),partner:P,lines,total,cost:lines.reduce((a,l)=>a+l.cost,0),note:$('#rs-n').value.trim(),at,by:myName};
  busy(b,true);try{const W=[mref.set(mv)];for(const rid of ids){const r=RL[rid],nl=r2(r.left-SEL[rid].q);const d={...stripId(r),left:Math.max(0,nl)};W.push(db.doc('rolls/'+rid).set(d));RL[rid]=d}
   if($('#rs-r').checked){const pr=db.collection('payments').doc();const y={partner:P,dir:'in',amount:total,method:meth,move:mref.id,note:'NCC hoàn tiền vải lỗi',at,by:myName};W.push(pr.set(y));upd1(PY,{...y,id:pr.id})}
   shipWrite(W,TX,mon(TX.amt),'Vận chuyển trả NCC phiếu '+mv.no,mref.id,at);
   await Promise.all(W);upd1(MV,{...mv,id:mref.id},1);sheetDirty=false;slipView(mref.id,mv,'Đã trả NCC '+ids.length+' cây, trừ '+money(total));later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er))}}}
