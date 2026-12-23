/* ================= NHẮC NỢ QUÁ HẠN ================= */
const dueDays=()=>+SHOP.dueDays||30;
function dueInfo(pid){const p=PA[pid];if(!p||p.kind!=='customer')return null;const b=balance(pid);if(b<=0)return null;
 const outs=mvOf(pid).filter(m=>m.partner===pid&&m.type==='out').sort((x,y)=>y.at-x.at);let acc=0,since=0;const un2=[];for(const m of outs){acc+=+m.total||0;since=m.at;un2.push(m);if(acc>=b)break}if(acc<b&&+p.ob>0){since=p.obAt||p.at||since;un2.push({at:since,no:'Nợ đầu kỳ',total:+p.ob})}
 const days=since?Math.floor((Date.now()-since)/864e5):0;return{b,since,days,over:days>dueDays(),slips:un2.reverse()}}
function remindText(pid){const p=PA[pid],d=dueInfo(pid);if(!d)return '';const sh=SHOP.name||'Kamy vải';
 return [`Chào ${p.name}, ${sh} xin gửi thông báo công nợ:`,`Tổng còn nợ: ${money(d.b)}`,d.since?`(tính từ đơn ngày ${fdate(d.since)}, đã ${d.days} ngày)`:'',...d.slips.slice(-8).map(m=>`- ${fdate(m.at)} ${m.no}: ${money(m.total)}`),`Mong anh/chị sắp xếp thanh toán giúp shop. ${SHOP.bank?'\nChuyển khoản: '+SHOP.bank:''}`,`Cảm ơn anh/chị!${SHOP.phone?' - '+sh+' '+SHOP.phone:''}`].filter(Boolean).join('\n')}
function remindForm(pid){const p=PA[pid],d=dueInfo(pid);if(!d)return toast('Khách này không còn nợ');const last=LOGS.find(x=>x.act==='remind'&&x.ref===pid);const ph=String(p.phone||'').replace(/[^\d+]/g,'');
 sheet(`<h2>Nhắc nợ ${esc(p.name)}</h2><div class="kp"><div class="bad"><b>${money(d.b)}</b><span>đang nợ</span></div><div class="${d.over?'bad':''}"><b>${d.days} ngày</b><span>${d.over?'quá hạn '+(d.days-dueDays())+' ngày (hạn '+dueDays()+' ngày)':'hạn nợ '+dueDays()+' ngày'}</span></div></div>
 ${last?`<p class="hint">Đã nhắc lần cuối ${when(last.at)} bởi ${esc(last.by||'')}.</p>`:''}
 <label class="f" for="rm-t">Tin nhắn (sửa được)</label><textarea id="rm-t" class="in" rows="9">${esc(remindText(pid))}</textarea>
 <div class="row" style="margin-top:12px"><button class="btn" data-cp>Copy, mở Zalo</button>${ph?`<a class="btn g" data-sms href="sms:${esc(ph)}?&body=" style="display:inline-flex;align-items:center;text-decoration:none">Gửi SMS</a>`:''}${navigator.share?'<button class="btn g" data-share>Chia sẻ…</button>':''}<button class="btn back" data-x>Quay lại</button></div>${ph?'':'<p class="hint">Khách chưa có số điện thoại, thêm ở nút Sửa để gửi SMS, Zalo nhanh hơn.</p>'}`);
 $('#sh').onclick=async e=>{const b=e.target.closest('button,a');if(!b)return;const t=$('#rm-t').value;if('x' in b.dataset)return partnerView(pid);
  if('sms' in b.dataset){b.href='sms:'+ph+'?&body='+encodeURIComponent(t);logIt('remind',p.name+' · '+money(d.b)+' · SMS',pid);return}
  if('share' in b.dataset){try{await navigator.share({text:t});logIt('remind',p.name+' · '+money(d.b),pid)}catch{}return}
  if('cp' in b.dataset){try{await navigator.clipboard.writeText(t);toast('Đã copy tin nhắn, dán vào Zalo')}catch{toast('Máy không cho copy tự động')}logIt('remind',p.name+' · '+money(d.b)+' · Zalo',pid);if(ph){const a=document.createElement('a');a.href='https://zalo.me/'+ph.replace(/^\+?84/,'0');a.target='_blank';a.rel='noopener';a.click()}}}}
