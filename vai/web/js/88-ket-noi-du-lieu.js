/* ================= KẾT NỐI DỮ LIỆU ================= */
let rT=0;const soon=()=>{clearTimeout(rT);rT=setTimeout(()=>{const v=cur();if(['nhap','ban'].includes(v)&&($('#ov').classList.contains('on')||document.activeElement?.closest?.('#v-'+v)))return;render()},80)};
/* micro: nói xong ở ô trò chuyện thì gửi luôn (CR-045) */
function micOn(){claude.use('dictation').then(d=>{if(!d)return;dict=d;$$('.bar.cmd .mic').forEach(m=>m.hidden=false);
  d.onPartial(({text})=>{if(vt){vt.ta.value=vt.base+vt.fin+text;fit(vt.ta)}});
  d.onFinal(({text})=>{if(vt){vt.fin+=text+' ';vt.ta.value=vt.base+vt.fin;fit(vt.ta)}});
  d.onState(({state})=>{if(state==='idle'&&vt){const v=vt;vt=null;v.btn.classList.remove('rec');v.ta.value=v.ta.value.trim();fit(v.ta);if(v.ta.value){v.ta.dispatchEvent(new Event('input'));v.kind==='kho'?khoGo():v.kind!=='m'?runCmd(v.kind):v.ta.id==='mci'&&chatSend()}}})}).catch(()=>{});}
show(location.hash.slice(1)||'kho');
(async()=>{
 if(!window.claude){status('Hãy mở phần mềm này trên claude.ai để lưu và dùng chung dữ liệu.');$('#who').textContent='';return}
 const tm=setTimeout(()=>status('Chưa kết nối được dữ liệu, kiểm tra mạng…'),10000);
 [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(db){dbRaw=db;db=scopeDb(db,wTrack)}
 if(!db){clearTimeout(tm);status('Cần đăng nhập claude.ai để dùng kho chung.');$('#who').textContent='';return}
 try{if(user){me=await user.id();const mv=await user.me();myName=mv?.name||'';myUser=mv?.username||'';myRole=mv?.role||'';isOwn=!!(await user.isOwner());editor=!!(await user.canEdit());}}catch{}
 computePerm();if(isWorker(myRole)){clearTimeout(tm);status('');let vai='';db.doc('staff/'+me).onSnapshot(d=>{const v=d.exists?d.data().role||'':'';if(vai&&v&&v!==vai)location.reload();vai=v||vai},()=>{});micOn();return wkStart()}
 brBar();
 /* Chỉ xem kho: bỏ nháp phiếu của vai cũ, ẩn app thì nhả kết nối (Hostinger giới hạn số kết nối) */
 if(myRole==='viewer'){try{localStorage.removeItem(dKey())}catch{}document.addEventListener('visibilitychange',()=>claude.live(document.visibilityState!=='hidden'))}
 const rs=()=>{const was=JSON.stringify(RT);computePerm();return was!==JSON.stringify(RT)};
 if(!full)db.collection('staff').onSnapshot(s=>{CREW=crewL(s,'shipper');if(dvRep()&&cur()==='ban')soon()},()=>{});
 if(full){const tk=()=>{if(cur()==='nhanvien')renderStaff()};db.collection('staff').onSnapshot(s=>{CREW=crewL(s,'shipper');CCREW=crewL(s,'cutter');tk()},()=>{});db.collection('members').onSnapshot(s=>{MB={};s.docs.forEach(d=>MB[d.id]=d.data());tk()},()=>{})}
 /* vai của mình vừa bị đổi: tải lại app theo vai mới (lần nhận đầu chỉ ghi nhớ) */
 if(me){let vai='';db.doc('staff/'+me).onSnapshot(d=>{const v=d.exists?d.data().role||'':'';if(vai&&v&&v!==vai){dSave();location.reload()}vai=v||vai},()=>{})}
 if(!full){let first=true;const chg=()=>{if(rs()&&!first)toast('Chủ shop vừa thay đổi quyền của bạn. Phần mềm đã cập nhật theo.',4500)};
  if(me)db.doc('staff/'+me).onSnapshot(d=>{ME_ST=d.exists?d.data():null;chg();first=false},()=>{});
  if(me&&myRole!=='viewer'){const r=db.doc('members/'+me);r.get().then(g=>{const o=g&&g.exists?g.data():{};if(!(o.seenAt>Date.now()-36e5)||o.name!==myName)return r.set({name:myName||'Nhân viên',seenAt:Date.now()})}).catch(()=>{})}}
 const ok=()=>{clearTimeout(tm);status('')};
 db.collection('fabrics').onSnapshot(s=>{if(!s.metadata?.fromCache){ok();loaded=true;if(!DRS&&myRole!=='viewer')setTimeout(dRestore,250)}F={};s.docs.forEach(d=>F[d.id]=d.data());soon()},e=>{clearTimeout(tm);status('Lỗi tải dữ liệu, thử mở lại trang.')});
 db.collection('rolls').onSnapshot(s=>{RAW.RL={};s.docs.forEach(d=>{const r=d.data();if(r&&r.lot==='Tồn gộp')r.lot='Tồn kỳ trước';RAW.RL[d.id]=r});scope();soon()},()=>{});
 db.collection('moves').orderBy('at','desc').onSnapshot(s=>{RAW.MV=s.docs.map(d=>{const m={...d.data(),id:d.id};if(Array.isArray(m.lines))m.lines=m.lines.map(l=>l&&l.lot==='Tồn gộp'?{...l,lot:'Tồn kỳ trước'}:l);if(typeof m.note==='string')m.note=m.note.replace(/Tồn gộp/g,'Tồn kỳ trước');return m});scope();soon()},()=>{});
 db.doc('settings/chat').onSnapshot(d=>{NTK=+(d.exists?d.data().keep:0)||0;soon()},()=>{});
 db.collection('partners').onSnapshot(s=>{RAW.PA={};s.docs.forEach(d=>RAW.PA[d.id]=d.data());scope();soon()},()=>{});
 db.collection('payments').onSnapshot(s=>{RAW.PY=s.docs.map(d=>({...d.data(),id:d.id}));scope();soon()},()=>{});
 db.doc('settings/shop').onSnapshot(d=>{SHOP=d.exists?d.data():{};saleFsApply();soGon()},()=>{});
 db.collection('expenses').onSnapshot(s=>{RAW.EX=s.docs.map(d=>({...d.data(),id:d.id}));scope();soon()},()=>{});
 if(LGON()){db.collection('emps').onSnapshot(s=>{EMPS={};s.docs.forEach(d=>EMPS[d.id]=d.data());soon()},()=>{});db.collection('attend').onSnapshot(s=>{ATT={};s.docs.forEach(d=>ATT[d.id]=d.data())},()=>{});db.doc('settings/luong').onSnapshot(d=>{LSET=d.exists?d.data():{}},()=>{})}
 db.collection('funds').onSnapshot(s=>{RAW.FU=s.docs.map(d=>({...d.data(),id:d.id}));scope();soon()},()=>{});
 db.doc('settings/branches').onSnapshot(d=>{const o=d.exists?d.data():null;BRS=o&&Array.isArray(o.list)?o.list.filter(b=>b&&b.id):[];if(BR&&!BRS.some(b=>b.id===BR)){BR='';try{localStorage.setItem('kv_br','')}catch{}}scope();brBar();soon()},()=>{});
 db.collection('holds').onSnapshot(s=>{RAW.H={};s.docs.forEach(d=>RAW.H[d.id]=d.data());scope();soon()},()=>{});
 db.collection('deliv').onSnapshot(s=>{RAW.DL={};s.docs.forEach(d=>RAW.DL[d.id]=d.data());scope();dvGot();soon()},()=>{});
 db.collection('porders').onSnapshot(s=>{RAW.PO={};s.docs.forEach(d=>RAW.PO[d.id]=d.data());soon()},()=>{});
 db.collection('cutjobs').onSnapshot(s=>{RAW.CJ={};s.docs.forEach(d=>RAW.CJ[d.id]=d.data());ctDraw();soon()},()=>{});
 db.collection('chat').onSnapshot(s=>{ntGot(s.docs.map(d=>({...d.data(),id:d.id})));soon()},()=>{});
 db.collection('voids').onSnapshot(s=>{VO=s.docs.map(d=>({...d.data(),id:d.id}));if(cur()==='don')soon();edwDraw()},()=>{});
 db.collection('closings').onSnapshot(s=>{CL={};s.docs.forEach(d=>CL[d.id]=d.data())},()=>{});
 db.collection('logs').orderBy('at','desc').onSnapshot(s=>{LOGS=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.at-a.at)},()=>{});
 db.doc('settings/costs').onSnapshot(d=>{COSTA=d.exists?d.data():{items:[]};if(!Array.isArray(COSTA.items))COSTA.items=[];scope();soon()},()=>{});
 claude.use('sample').then(x=>{sample=x}).catch(()=>{});
 claude.use('assets').then(a=>{assets=a}).catch(()=>{});
 claude.use('downloads').then(x=>{DL=x;document.body.classList.toggle('dl',!!x)}).catch(()=>{});
 micOn();
})();