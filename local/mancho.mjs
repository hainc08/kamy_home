/*
 * Màn chờ lúc mở app (CR-059). server.mjs chèn ngay sau <body> nên hiện trước khi các script tải xong.
 * Tự chứa đủ CSS và script, không phụ thuộc file nào: script của app không tải được thì vẫn báo mạng chậm sau 8 giây.
 * kamy-shim.js gọi kpTai.xong() khi app đã có dữ liệu, kpTai.loi() khi không gọi được server. Mất mạng lúc đang dùng: dải #kpnet của shim.
 */
export const CHO_MS = 8000;
export const MAN_CHO = `
<div id="kptai" role="status"><style>
#kptai{position:fixed;inset:0;z-index:99990;background:#fff;color:#161616;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font:500 16px/1.5 "Be Vietnam Pro",Roboto,Arial,sans-serif}
#kptai b{font-size:34px;font-weight:800;line-height:1.1}#kptai b i{font-style:normal;color:#d81b60}
#kptai span{width:32px;height:32px;border:3px solid #fde7ef;border-top-color:#d81b60;border-radius:50%;animation:kptai 1s linear infinite}
#kptai p{margin:0;max-width:320px}#kptai button{min-height:48px;padding:0 28px;border:0;border-radius:12px;background:#d81b60;color:#fff;font:inherit;font-weight:700;cursor:pointer}
#kptai [hidden],#kptai.loi span{display:none}@keyframes kptai{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){#kptai span{animation-duration:4s}}
</style><b>kamy<i>home</i></b><span></span><p>Đang tải dữ liệu…</p><button type="button" hidden>Tải lại</button></div>
<script data-kptai>(function(){
var e=document.getElementById("kptai"),p=e.querySelector("p"),b=e.querySelector("button"),hong=false;
function bao(t){p.textContent=t;b.hidden=false}
var h=setTimeout(function(){bao("Mạng đang chậm. App vẫn đang tải, chờ thêm chút hoặc bấm Tải lại.")},${CHO_MS});
b.onclick=function(){location.reload()};
function online(){if(hong)location.reload()}
addEventListener("online",online);
window.kpTai={xong:function(){clearTimeout(h);removeEventListener("online",online);e.remove()},
loi:function(){hong=true;clearTimeout(h);e.className="loi";bao("Không kết nối được. Kiểm tra mạng rồi bấm Tải lại.")}};
})()</script>
`;
