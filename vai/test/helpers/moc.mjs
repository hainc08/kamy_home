// Móc window.__kamy cho test: gọi được hàm nghiệp vụ của app từ ngoài. Không cần trình duyệt, test giao diện của Kamyhome cũng dùng.
export const HOOK_NAMES = [
  'loaded', 'verbOf', 'banONhap',  'F', 'MV', 'PA', 'RL', 'EX', 'PY', 'BR', 'BP', 'SL', 'BCH', 'dSnap', 'dPut', 'go', 'expForm',
  'scope', 'balance', 'cnyBal', 'stockOf', 'pnl', 'fundBal', 'realCap', 'capInfo', 'daySum', 'dkey', 'stNet', 'lastSale', 'autoPrice',
  'db', 'RAW', 'SHOP', 'brSet', 'renderBan', 'slipText', 'slipView', 'slipSpec', 'paidShip', 'specHTML', 'payView', 'OBD', 'OBS', 'obView', 'obDPrev', 'obSPrev', 'applyIn', 'partnerForm', 'partnerView', 'obQuick', 'findPartner', 'localParse', 'applyCmd', 'bookOf', 'holdView', 'LOGS', 'fabView', 'reportSpec', 'VO', 'voidView', 'editSlip', 'EDITNO', 'tcLines', 'tcSpec', 'dvEdit', 'dvClose', 'dvView', 'dvHist', 'DVM', 'dueQ', 'bkData', 'bkRow', 'bkVal', 'rsForm', 'poForm', 'poView', 'poList', 'tdFind', 'sCalc', 'fabCount', 'closeDay', 'rollAdj', 'bulkForm', 'bkRestore', 'obStockFromRows', 'obDebtFromRows', 'audit', 'flDesc', 'NB', 'newNB', 'renderNhap', 'fundLines', 'cashFlow', 'debtSum',
];

// Biến bị gán lại (MV=…, F=… khi đổi chi nhánh) nên phải là getter.
const HOOK = ';window.__kamy={get loaded(){return loaded},verbOf,banONhap,set sample(v){sample=v},expForm,get F(){return F},get MV(){return MV},get PA(){return PA},get RL(){return RL},get EX(){return EX},get PY(){return PY},'
  + 'get BR(){return BR},get BP(){return BP},set BP(v){BP=v},get SL(){return SL},set SL(v){SL=v},get BCH(){return BCH},set BCH(v){BCH=v},dSnap,dPut,edSwap,go(v){close();show(v)},get db(){return db},get RAW(){return RAW},get SHOP(){return SHOP},get OBD(){return OBD},set OBD(v){OBD=v},get OBS(){return OBS},set OBS(v){OBS=v},'
  + 'scope,balance,cnyBal,stockOf,pnl,fundBal,realCap,capInfo,daySum,dkey,stNet,lastSale,autoPrice,brSet,renderBan,slipText,slipView,slipSpec,paidShip,specHTML,payView,obView,obDPrev,obSPrev,applyIn,partnerForm,partnerView,obQuick,findPartner,localParse,applyCmd,bookOf,holdView,fabView,reportSpec,voidView,editSlip,tcLines,tcSpec,dvEdit,dvClose,dvView,dvHist,dueQ,bkData,bkRow,bkVal,rsForm,poForm,poView,poList,tdFind,sCalc,fabCount,closeDay,rollAdj,bulkForm,bkRestore,obStockFromRows,obDebtFromRows,audit,flDesc,newNB,renderNhap,fundLines,cashFlow,debtSum,get NB(){return NB},set NB(v){NB=v},get DVM(){return DVM},get VO(){return VO},get EDITNO(){return EDITNO},get LOGS(){return LOGS}};\n';

// /app.js là một khối { … } (server ghép web/js/*.js); móc chèn ngay trước dấu } cuối.
const END = /\}(\s*)$/;

export function injectHook(js) {
  if (!js.startsWith('{') || !END.test(js)) throw new Error('Không chèn được móc test: /app.js không còn dạng khối "{ … }"');
  return js.replace(END, HOOK + '}$1');
}
