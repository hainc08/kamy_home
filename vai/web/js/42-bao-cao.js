/* ================= BÁO CÁO ================= */
const ym=t=>{const d=new Date(t||Date.now());return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const fixTot=()=>(COSTS.items||[]).reduce((a,x)=>a+(+x.amount||0),0);
const fixMissing=()=>{const m=ym();return (COSTS.items||[]).filter(x=>+x.amount>0&&!EX.some(e=>e.fixed===x.key&&e.month===m))};
let RP='month';
/* ----- Tồn quỹ: tiền mặt, tài khoản. Số dư = các lần nhập, bổ sung, rút, đặt lại (bảng funds) + tiền thu, chi từ lúc nhập số dư lần đầu ----- */
const FACC={cash:'Tiền mặt',bank:'Tài khoản'};
const canFund=()=>!!db&&(full||R('p_pay'));