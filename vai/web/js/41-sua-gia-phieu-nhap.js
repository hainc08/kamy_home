/* ================= SỬA GIÁ PHIẾU NHẬP ĐÃ CÓ CÂY BÁN (CR-117) ================= */
/* Cây đã bán, chuyển hoặc kiểm kho thì không lập lại phiếu được: chỉ sửa giá, số cây và số mét giữ nguyên.
   Server tính lại giá vốn mọi phiếu đã dùng cây trong một lần ghi (server/gia-nhap.mjs). */
const gnUsed=m=>(m?.lines||[]).flatMap(l=>l.rolls||[]).some(r=>!RL[r]||Math.abs(RL[r].left-RL[r].len)>EPS);
/* từng mã trong phiếu: q là số lúc nhập (yard nếu ghi yard), Q là số trong kho */
function gnRows(m){return[...new Set((m.lines||[]).map(l=>l.fab))].filter(f=>F[f]).map(fab=>{const L=m.lines.filter(l=>l.fab===fab),yd=L.some(l=>l.yd),bu=(m.buy||[]).find(x=>codeKey(x.code)===codeKey(F[fab].code)),Q=r2(L.reduce((a,l)=>a+(+l.qty||0),0)),q=r2(L.reduce((a,l)=>a+(l.yd?l.yd.reduce((x,y)=>x+y,0):+l.qty||0),0));
 return{fab,q,Q,u:yd?'y':un(F[fab]),cu:+L[0].cost||0,cur:bu?.cur==='cny'?'cny':'vnd',price:bu&&bu.cur!=='cny'?Math.round((+bu.vnd||0)/Math.max(EPS,q)):bu?0:+L[0].price||0,cny:+bu?.cny||0,rate:+bu?.rate||0,ship:+bu?.ship||0}})}
function gnOpen(id){if(!need()||!R('n_in')||!R('d_cancel'))return;const m=MV.find(x=>x.id===id);if(!m)return toast('Phiếu này vừa được máy khác thay đổi hoặc hủy. Mở lại để xem.',5000);
 const A=gnRows(m),X=A.map(a=>({...a})),T0=+m.total||0,vn=v=>v?Math.round(v).toLocaleString('vi-VN'):'',dv=v=>v?String(v).replace('.',','):'';
 const tinh=x=>{const v=Math.round(x.q*(x.cur==='cny'?x.cny*x.rate:x.price)),t=v+x.ship;return{t,uc:x.Q>0?Math.round(t/x.Q):0,ok:x.cur==='cny'?x.cny>0&&x.rate>0:x.price>0}};
 const sua=i=>['cur','price','cny','rate','ship'].some(k=>X[i][k]!==A[i][k]&&!(k==='price'&&X[i].cur==='cny')&&!((k==='cny'||k==='rate')&&X[i].cur==='vnd'));
 const o=(i,k,t,v,mode)=>`<label class="f" style="flex:1;min-width:120px;margin-top:8px">${t}<input class="in" data-gn="${k}" data-i="${i}" inputmode="${mode}" value="${v}" style="margin-top:4px"></label>`;
 const khoi=i=>{const x=X[i],f=F[x.fab];return `<div data-gnb="${i}" style="border-top:1px solid var(--line);padding:12px 0"><b>${esc(f.code)}</b> ${esc(f.name||'')} <span class="hint" style="margin:0">· ${qf(x.q)} ${x.u}</span>
  <div class="seg" style="margin-top:8px"><button type="button" data-gc="vnd" data-i="${i}" class="${x.cur==='vnd'?'on':''}">Giá đồng</button><button type="button" data-gc="cny" data-i="${i}" class="${x.cur==='cny'?'on':''}">Giá tệ</button></div>
  <div class="row" style="align-items:flex-end">${x.cur==='cny'?o(i,'cny','Giá tệ / '+x.u,dv(x.cny),'decimal')+o(i,'rate','Tỷ giá (đ)',vn(x.rate),'numeric'):o(i,'price','Giá 1 '+x.u+' (đ)',vn(x.price),'numeric')}${o(i,'ship','Cước (đ)',vn(x.ship),'numeric')}</div><div data-gk="${i}" style="margin-top:8px"></div></div>`};
 const ve=()=>{let t=T0;X.forEach((x,i)=>{const r=tinh(x),c=tinh(A[i]);if(sua(i))t+=r.t-c.t;const e=$(`#sh [data-gk="${i}"]`);if(e)e.innerHTML=!r.ok?'<span class="hint" style="margin:0;color:#dc2626">Chưa đủ giá</span>':sua(i)?`Giá vốn 1 ${un(F[x.fab])}: ${money(x.cu)} → <b>${money(r.uc)}</b>`:`<span class="hint" style="margin:0">Giá vốn 1 ${un(F[x.fab])}: ${money(x.cu)}</span>`});
  $('#gn-t').innerHTML=`<span>Tổng tiền phiếu</span><b class="big">${money(t)}</b>${t!==T0?`<span>Trước khi sửa</span><b>${money(T0)}</b>`:''}`;$('#sh [data-gs]').disabled=!X.some((x,i)=>sua(i))||X.some((x,i)=>sua(i)&&!tinh(x).ok)};
 sheet(`<h2>Sửa giá phiếu nhập ${esc(m.no)}</h2><p>Phiếu này có cây đã bán, chuyển hoặc kiểm kho nên chỉ sửa được giá. Số cây và số lượng giữ nguyên; lệch số lượng thì dùng Kiểm kho.</p>${X.map((x,i)=>khoi(i)).join('')}<div class="sum" id="gn-t"></div>
 <div class="row" style="margin-top:14px"><button class="btn" data-gs>Lưu giá mới</button><button class="btn back" data-x>Quay lại phiếu</button></div>`);ve();
 $('#sh').oninput=e=>{const d=e.target.dataset;if(!d.gn)return;sheetDirty=true;X[+d.i][d.gn]=d.gn==='cny'?dec(e.target.value)||0:mon(e.target.value)||0;ve()};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset){sheetDirty=false;return slipView(id)}
  if(b.dataset.gc){const i=+b.dataset.i;if(X[i].cur===b.dataset.gc)return;X[i].cur=b.dataset.gc;sheetDirty=true;$(`#sh [data-gnb="${i}"]`).outerHTML=khoi(i);return ve()}
  if(!('gs' in b.dataset))return;const g={id,total:T0,items:X.filter((x,i)=>sua(i)).map(({fab,cu,cur,price,cny,rate,ship})=>({fab,cu,cur,price,cny,rate,ship}))};
  busy(b,true);try{const t=await claude.giaNhap({...g,thu:1}),d=(v,a,c)=>v>0?a+' '+money(v):v<0?c+' '+money(-v):'';
   const no=m.partner&&PA[m.partner]?'nhà cung cấp '+PA[m.partner].name:'tiền phiếu';
   const s=[t.gia.map(x=>`${F[x.fab]?.code||'?'} giá vốn ${money(x.cu)} → ${money(x.moi)}`).join(', '),t.no&&(m.partner?'Nợ '+no+(m.shipTo?' và đơn vị vận chuyển':'')+d(t.no,' tăng',' giảm'):'Tiền phiếu'+d(t.no,' tăng',' giảm')),t.phieu&&`Tính lại giá vốn ${t.phieu} phiếu bán`,t.lai&&'Lãi'+d(t.lai,' tăng',' giảm'),t.ton&&'Vốn hàng còn'+d(t.ton,' tăng',' giảm')].filter(Boolean).join('. ')+'.';
   if(!await gate('<b data-gncau>'+esc(s)+'</b>'+clNote(m.at),'Lưu giá mới')){busy(b,false);return}
   await claude.giaNhap(g);sheetDirty=false;
   for(let i=0;i<60&&RAW.MV.find(x=>x.id===id)?.total===T0&&t.no;i++)await new Promise(r=>setTimeout(r,50)); /* chờ bản mới về qua luồng trực tiếp */
   slipView(id,null,'Đã sửa giá phiếu '+m.no);later(render)}catch(er){busy(b,false);toast('Chưa lưu được: '+wErr(er),5000)}}}
