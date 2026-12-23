/* ===== SỐ TIỀN LUÔN HIỆN ĐỦ (CR-006) ===== */
// Ô tổng hợp có số quá dài thì thu nhỏ chữ cho vừa ô, thay vì cắt bằng dấu ba chấm. Số vừa ô giữ nguyên cỡ.
const FITQ='.kp b,.rcd b,.dbf b';let FITRAF=0;
const fitSo=()=>{FITRAF=0;const L=[...document.querySelectorAll(FITQ)].filter(e=>e.clientWidth);
 L.forEach(e=>{if(e.style.fontSize)e.style.fontSize=''});
 L.map(e=>[e,e.clientWidth,e.scrollWidth]).filter(([,c,w])=>w>c).map(([e,c,w])=>[e,parseFloat(getComputedStyle(e).fontSize)*c/w])
  .forEach(([e,z])=>{e.style.fontSize=Math.max(11,Math.floor(z*2-.5)/2)+'px'})};
const fitSoon=()=>{if(!FITRAF)FITRAF=requestAnimationFrame(fitSo)};
new MutationObserver(fitSoon).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden']});
addEventListener('resize',fitSoon,{passive:true});document.fonts?.ready.then(fitSoon);
