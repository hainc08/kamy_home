/* ================= ỨNG DỤNG NHANH ================= */
const QAPPS=[
 ['Công cụ',[['Máy tính','Tính tiền, đổi yard ↔ mét','#calc','=','#475569']]],
 ['Liên lạc',[['Gmail','Thư điện tử','https://mail.google.com/','M','#ea4335','googlegmail://'],['Zalo','Nhắn khách, NCC','https://chat.zalo.me/','Z','#0068ff','zalo://'],['Facebook','Trang, bài đăng','https://www.facebook.com/','f','#1877f2','fb://'],['Messenger','Tin nhắn Facebook','https://www.messenger.com/','m','#a334fa','fb-messenger://']]],
 ['Bảng tính, tài liệu',[['Google Sheets','Bảng tính, trang tính','https://docs.google.com/spreadsheets/','▦','#0f9d58','googlesheets://'],['Excel','Excel trực tuyến','https://www.office.com/launch/excel','X','#107c41','ms-excel://'],['Google Drive','Lưu file, ảnh','https://drive.google.com/','▲','#f4b400','googledrive://'],['Google Docs','Văn bản','https://docs.google.com/document/','≡','#4285f4','googledocs://']]]];
const isMob=()=>/iphone|ipad|ipod|android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function openNative(sc,web){dSave();let gone=false;const h=()=>{if(document.visibilityState==='hidden')gone=true};document.addEventListener('visibilitychange',h);
 const a=document.createElement('a');a.href=sc;a.target='_blank';a.rel='noopener';document.body.appendChild(a);try{a.click()}catch{}a.remove();
 setTimeout(()=>{document.removeEventListener('visibilitychange',h);if(!gone&&document.visibilityState==='visible'){toast('Chưa mở được app, đang mở trang web…');window.open(web,'_blank','noopener')}},1600)}
function appsView(){tPush();sheet(`<h2 style="margin:0">🧩 Ứng dụng nhanh</h2><p class="hint" style="margin:4px 0 12px">Bấm để mở. Trên điện thoại, app đã cài sẽ mở thẳng; chưa cài thì tự mở trang web.</p>
 ${QAPPS.map(([g,L])=>`<h3 class="hpg">${esc(g)}</h3><div class="qapps">${L.map(([n,d,u,ic,c,sc])=>`<a class="qapp" href="${u}" ${u[0]==='#'?'data-calc':`target="_blank" rel="noopener"${sc&&isMob()?` data-sc="${sc}"`:''}`}><span class="qi" style="background:${c}">${ic}</span><b>${esc(n)}</b><small>${esc(d)}</small></a>`).join('')}</div>`).join('')}
 <p class="note" style="margin-top:12px">Mở app khác không làm mất việc đang làm: phiếu đang điền dở được tự lưu nháp trên máy này. Quay lại là thấy y như cũ, kể cả khi trang bị tải lại.</p><p class="hint" style="margin-top:8px">Mẹo: muốn gửi phiếu, công nợ cho khách qua Zalo hay Gmail, bấm <b>📄 PDF</b> hoặc <b>📊 Excel</b> ở phiếu đó để lưu file, rồi mở app ở đây và gửi file vừa lưu.</p>
 <div class="row" style="margin-top:14px"><button class="btn back" data-x>Đóng</button></div>`);
 $('#sh').onclick=e=>{if(e.target.closest('[data-calc]')){e.preventDefault();return calcView()}const sa=e.target.closest('[data-sc]');if(sa){e.preventDefault();openNative(sa.dataset.sc,sa.href);return}const b=e.target.closest('button');if(b&&'x' in b.dataset)close()}}
$('#apps').onclick=appsView;
