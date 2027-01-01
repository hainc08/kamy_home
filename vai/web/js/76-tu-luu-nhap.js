/* ================= TỰ LƯU NHÁP (phòng khi rời app, trang bị tải lại) ================= */
let DRS=0,DLAST='';
const dKey=()=>'kv_draft_'+(me||'x');
function dHas(){const nq=$('#nq')?.value.trim(),bq=$('#bq')?.value.trim();
 const nOn=NB.some(l=>l.code||l.fab||(l.cols||[]).some(c=>c.color||(c.rl||[]).some(x=>String(x).trim())))||!!NP||!!NPAY||!!NNOTE;
 const bOn=SL.some(l=>l.fab||l.qty||l.price)||!!BP||!!BHOLD||!!EDITNO||BX.ship.on||BX.comm.on||!!DVM;return nOn||bOn||!!nq||!!bq}
/* Ảnh chụp phiếu Nhập, Bán đang làm (chuỗi JSON); dùng cho nháp và cho phiếu lưu lỗi (77) */
function dSnap(){const rp=(k,v)=>v instanceof Blob||k==='nf'||k==='url'?undefined:v;
 const o={v:cur(),y:Math.round(scrollY),n:{NMODE,NP,NB,NPAY,NMETH,NDATE,NNOTE,NSHIP,NSPAY,NSMETH,NPO},b:{BP,BLE,BCH,BDATE,SL,BX,EDITNO,EDITID,EDITT,EDOLD,BEDIT,BHOLD,EDITIMG,...(DVM?{DVM,TRX}:{})},q:{nq:$('#nq')?.value||'',bq:$('#bq')?.value||''}};
 return JSON.stringify(o,rp)}
function dSave(){if(!DRS)return;try{if(!dHas()){if(DLAST!==''){localStorage.removeItem(dKey());DLAST=''}return}
 const j=dSnap();if(j===DLAST)return;DLAST=j;localStorage.setItem(dKey(),JSON.stringify({at:Date.now(),d:j}))}catch{}}
function dRestore(){DRS=1;let r=null;try{r=JSON.parse(localStorage.getItem(dKey())||'null')}catch{}if(!r||Date.now()-r.at>48*3600e3)return;
 let o;try{o=JSON.parse(r.d)}catch{return}
 try{dPut(o);DLAST=r.d;
  const t=new Date(r.at);toast(`Đã mở lại phần đang làm dở lúc ${pad(t.getHours())}:${pad(t.getMinutes())}${EDITNO?' (đang sửa phiếu '+EDITNO+')':''}`,4500)}catch(e){console.warn('draft',e)}}
/** Đặt lại phiếu Nhập, Bán theo ảnh chụp của dSnap rồi mở đúng màn */
function dPut(o){const n=o.n||{},b=o.b||{};
  if(Array.isArray(n.NB)&&n.NB.length){NMODE=n.NMODE||'in';NP=n.NP||'';NB=n.NB.map(l=>({...newNB(),...l,nf:[]}));NPAY=n.NPAY||'';NMETH=n.NMETH||'cash';NDATE=n.NDATE||'';NPO=n.NPO||'';NNOTE=n.NNOTE||'';NSHIP=n.NSHIP||'';NSPAY=n.NSPAY||'';NSMETH=n.NSMETH||'cash'}
  if(Array.isArray(b.SL)&&b.SL.length){BP=b.BP||'';BLE=!!b.BLE&&!BP;BCH=typeof b.BCH==='string'?b.BCH:'';BDATE=typeof b.BDATE==='string'?b.BDATE:'';SL=b.SL.map(l=>({...newSL(),...l}));BX=b.BX||newBX();EDITNO=b.EDITNO||'';EDITID=b.EDITID||'';EDITT=b.EDITT||'';EDOLD=b.EDOLD||'';EDITIMG=Array.isArray(b.EDITIMG)?b.EDITIMG:[];BEDIT=b.BEDIT||null;BHOLD=b.BHOLD||'';if(b.DVM){DVM=b.DVM;TRX=b.TRX||newTRX()}}
  const q=o.q||{};if($('#nq')&&q.nq){$('#nq').value=q.nq;fit($('#nq'))}if($('#bq')&&q.bq){$('#bq').value=q.bq;fit($('#bq'))}
  if(o.v&&o.v!==cur()&&viewOk(o.v))show(o.v);else render();
  setTimeout(()=>window.scrollTo(0,o.y||0),120)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')dSave()});
addEventListener('pagehide',dSave);setInterval(dSave,4000);
document.addEventListener('click',e=>{if(e.target.closest('a[target=_blank]'))dSave()},true);
