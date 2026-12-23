/* ================= CHỌN NHANH 1 CHẠM ================= */
function qkParts(type,kind){const o=[];for(const m of MV){if(m.type!==type||!m.partner||!PA[m.partner]||PA[m.partner].kind!==kind||o.includes(m.partner))continue;o.push(m.partner);if(o.length>=6)break}return o}
function qkFabs(type,pid,inStock){const o=[],add=f=>{if(f&&F[f]&&!(type==='in'&&F[f].off)&&!o.includes(f)&&(!inStock||recsOf(f).length))o.push(f)};
 if(pid)for(const m of MV)if(m.type===type&&m.partner===pid)(m.lines||[]).forEach(l=>add(l.fab));
 for(const m of MV){if(o.length>=8)break;if(m.type===type)(m.lines||[]).forEach(l=>add(l.fab))}
 if(o.length<4)fabLive().sort((a,b)=>(F[a].code||'').localeCompare(F[b].code||'')).forEach(add);return o.slice(0,8)}
function qkHTML(lab,items){return items.length?`<span class="qkl">${lab}</span>${items.join('')}`:''}
function qkBan(){const ps=qkParts('out','customer').filter(x=>x!==BP);$('#bqp').innerHTML=qkHTML('Khách mua gần đây:',ps.map(x=>`<button class="chip" data-qp="${esc(x)}">👤 ${esc(PA[x].name)}</button>`));
 const fs=qkFabs('out',BP,true),on=new Set(SL.map(l=>l.fab));$('#bquick').innerHTML=qkHTML(BP?'Mã khách này hay mua:':'Mã bán nhiều gần đây:',fs.map(f=>`<button class="chip${on.has(f)?' on':''}" data-qf="${esc(f)}"><b>${esc(F[f].code)}</b> ${esc((F[f].name||'').slice(0,14))}</button>`))}
function qkNhap(){const ret=NMODE==='ret',kind=ret?'customer':'supplier',type=ret?'ret':'in';const ps=qkParts(type,kind).filter(x=>x!==NP);
 $('#nqp').innerHTML=qkHTML(ret?'Khách trả gần đây:':'NCC nhập gần đây:',ps.map(x=>`<button class="chip" data-qp="${esc(x)}">${ret?'👤':'🏭'} ${esc(PA[x].name)}</button>`));
 const fs=qkFabs(ret?'out':'in',NP,false),on=new Set(NB.map(b=>b.fab));$('#nquick').innerHTML=qkHTML(ret?'Mã khách này đã mua:':NP?'Mã hay nhập của NCC này:':'Mã nhập gần đây:',fs.map(f=>`<button class="chip${on.has(f)?' on':''}" data-qf="${esc(f)}"><b>${esc(F[f].code)}</b> ${esc((F[f].name||'').slice(0,14))}</button>`))}
$('#bqp').onclick=e=>{const b=e.target.closest('[data-qp]');if(!b)return;BP=b.dataset.qp;renderBan();toast('Đã chọn khách '+PA[BP].name)};
$('#bquick').onclick=e=>{const b=e.target.closest('[data-qf]');if(!b)return;const f=b.dataset.qf;let i=SL.findIndex(l=>l.fab===f&&!l.color);
 if(i<0&&SL.some(l=>l.fab===f)&&!freeColors(f,-1).length)return toast('Đã chọn hết các màu còn hàng của '+F[f].code);
 if(i<0){i=SL.findIndex(l=>!l.fab);if(i<0){SL.push(newSL(f,SL.length));i=SL.length-1}else SL[i]=newSL(f,i)}renderBan();
 setTimeout(()=>{const ln=$(`#blines [data-i="${i}"]`);if(!ln)return;ln.scrollIntoView({block:'center',behavior:'smooth'});const q=ln.querySelector(SL[i].color?'[data-k=qty]':'[data-k=color]');q?.focus()},60)};
$('#nqp').onclick=e=>{const b=e.target.closest('[data-qp]');if(!b)return;NP=b.dataset.qp;renderNhap();toast('Đã chọn '+PA[NP].name)};
$('#nquick').onclick=e=>{const b=e.target.closest('[data-qf]');if(!b)return;const f=b.dataset.qf;let i=NB.findIndex(x=>x.fab===f);if(i>=0)toast(F[f].code+' đã có trong phiếu, thêm màu ở khối này');
 else{i=NB.findIndex(x=>!x.fab&&!String(x.code||'').trim());if(i<0){NB.push(newNB(f));i=NB.length-1}else NB[i]=newNB(f);renderNhap()}
 setTimeout(()=>{const el=$(`#bc-${i}`);el?.closest('.nbk,[data-b]')?.scrollIntoView({block:'start',behavior:'smooth'})},60)};
$('#blines').addEventListener('click',e=>{const b=e.target.closest('[data-lp]');if(!b)return;e.preventDefault();const ln=b.closest('[data-i]'),i=+ln.dataset.i;SL[i].price=String(b.dataset.lp);const inp=ln.querySelector('[data-k=price]');if(inp)inp.value=SL[i].price;b.classList.add('on');bSums()});
