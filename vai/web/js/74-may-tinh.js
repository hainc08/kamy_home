/* ================= MÁY TÍNH ================= */
let CX='',CHIS=MLS.get('calc',[]);
function cEval(src){const t=String(src).replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s/g,'');let i=0,P=0;
 const num=()=>{const m=t.slice(i).match(/^\d+(?:[.,]\d+)?/);if(!m)throw 0;i+=m[0].length;let v=parseFloat(m[0].replace(',','.'));if(t[i]==='%'){i++;v/=100;P=1}return v};
 const fac=()=>{if(t[i]==='-'){i++;return -fac()}if(t[i]==='+'){i++;return fac()}if(t[i]==='('){i++;const v=add();if(t[i]===')')i++;return v}return num()};
 const mul=()=>{let v=fac();while(t[i]==='*'||t[i]==='/'){const o=t[i++];const r=fac();v=o==='*'?v*r:v/r}return v};
 const add=()=>{let v=mul();while(t[i]==='+'||t[i]==='-'){const o=t[i++];P=0;let r=mul();if(P)r=v*r;v=o==='+'?v+r:v-r}return v};
 const v=add();if(i<t.length||!isFinite(v))throw 0;return Math.round(v*1e6)/1e6}
const cFmt=v=>v.toLocaleString('vi-VN',{maximumFractionDigits:4});
function cDraw(){const e=$('#cx-e'),r=$('#cx-r');if(!e)return;e.textContent=CX||'0';let v=null;try{v=CX?cEval(CX):null}catch{}r.textContent=v==null?'':'= '+cFmt(v);
 $('#cx-h').innerHTML=CHIS.length?CHIS.map((h,i)=>`<button class="cxh" data-ch="${i}"><span>${esc(h.e)}</span><b>= ${esc(cFmt(h.v))}</b></button>`).join(''):'<p class="hint" style="margin:0">Các phép tính bạn làm sẽ hiện ở đây.</p>'}
function calcView(){tPush();const K=['C','(',')','÷','7','8','9','×','4','5','6','−','1','2','3','+','%','0',',','='];
 sheet(`<h2 style="margin:0 0 10px">🧮 Máy tính</h2>
 <div class="cxd"><div id="cx-e" class="cxe"></div><div id="cx-r" class="cxr"></div></div>
 <div class="cxk">${K.map(k=>`<button class="${k==='='?'eq':/[÷×−+()%C]/.test(k)?'op':''}" data-k="${k}">${k}</button>`).join('')}</div>
 <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button class="btn g s" data-k="⌫">⌫ Xóa 1 số</button><button class="btn g s" data-cv="ym">Yard → mét</button><button class="btn g s" data-cv="my">Mét → yard</button><button class="btn s" data-cp>📋 Chép kết quả</button></div>
 <p class="hint" style="margin:6px 0 0">1 yard = 0,9144 mét. Có thể gõ bằng bàn phím máy tính.</p>
 <div class="row" style="justify-content:space-between;align-items:center;margin-top:12px"><b>Đã tính</b><button class="btn g s" data-chc>Xóa lịch sử</button></div><div id="cx-h" class="cxhl"></div>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Đóng</button></div>`);
 const press=window.__cxp=async k=>{if(k==='C'){CX=''}else if(k==='⌫'){CX=CX.slice(0,-1)}else if(k==='='){try{const v=cEval(CX);CHIS=[{e:CX,v},...CHIS].slice(0,20);MLS.set('calc',CHIS);CX=String(v).replace('.',',')}catch{toast('Phép tính chưa đúng')}}else CX+=k;cDraw()};
 $('#sh').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)return close();
  if(b.dataset.k)return press(b.dataset.k);
  if(b.dataset.cv){let v;try{v=cEval(CX||'0')}catch{return toast('Phép tính chưa đúng')}const r=b.dataset.cv==='ym'?v*0.9144:v/0.9144;const o=Math.round(r*100)/100;CHIS=[{e:(CX||'0')+(b.dataset.cv==='ym'?' yard → mét':' mét → yard'),v:o},...CHIS].slice(0,20);MLS.set('calc',CHIS);CX=String(o).replace('.',',');return cDraw()}
  if('cp' in b.dataset){let v;try{v=cEval(CX)}catch{return toast('Chưa có kết quả')}const t=String(v).replace('.',',');try{await navigator.clipboard.writeText(t);toast('Đã chép '+t)}catch{toast('Không chép được')}return}
  if('chc' in b.dataset){CHIS=[];MLS.set('calc',CHIS);return cDraw()}
  if(b.dataset.ch!=null){const h=CHIS[+b.dataset.ch];if(h){CX=String(h.v).replace('.',',');cDraw()}}};
 const kd=e=>{if(!$('#cx-e')||!$('#ov').classList.contains('on')||$('#ov2')?.classList.contains('on'))return;if(e.target.closest('input,textarea'))return;const m={'*':'×','/':'÷','-':'−','Enter':'=','Backspace':'⌫','Escape':'C','.':','};const k=m[e.key]||e.key;if(/^[0-9+()%,×÷−=⌫C]$/.test(k)){e.preventDefault();window.__cxp(k)}};
 if(!window.__cxk){window.__cxk=1;document.addEventListener('keydown',kd)}cDraw()}
