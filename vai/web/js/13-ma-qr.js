/* Tạo mã QR (CR-043), hàm thuần, không cần mạng. Chữ dạng byte, phiên bản 2 đến 5 (một khối sửa lỗi), tối đa 106 byte: đủ cho mã số cây vải.
   qrMake(chữ) → bảng [hàng][cột] true = ô đen, hoặc null khi quá dài. Theo ISO/IEC 18004. */
const QRV={2:[28,16,0],3:[44,26,0],4:[80,20,1],5:[108,26,1]}; /* phiên bản: [số byte dữ liệu, số byte sửa lỗi, mức: 0 = M, 1 = L] */
const QRG=(()=>{const e=[],l=[];for(let i=0,x=1;i<255;i++){e[i]=x;l[x]=i;x<<=1;if(x&256)x^=285}return{e,l,mul:(a,b)=>a&&b?e[(l[a]+l[b])%255]:0}})();
function qrEcc(D,n){let g=[1];for(let i=0;i<n;i++){const h=[...g,0];g.forEach((c,j)=>h[j+1]^=QRG.mul(c,QRG.e[i]));g=h}
 const r=Array(n).fill(0);for(const d of D){const f=d^r.shift();r.push(0);for(let i=0;i<n;i++)r[i]^=QRG.mul(g[i+1],f)}return r}
const QRM=[(x,y)=>(x+y)%2,(x,y)=>y%2,(x,y)=>x%3,(x,y)=>(x+y)%3,(x,y)=>((x/3|0)+(y/2|0))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
function qrMake(s){const B=[...new TextEncoder().encode(s)],v=[2,3,4,5].find(k=>B.length<=QRV[k][0]-2);if(!v)return null;
 const [nd,ne,lv]=QRV[v],N=17+4*v,bit=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bit.push(x>>i&1)};
 put(4,4);put(B.length,8);for(const b of B)put(b,8);put(0,4);const D=[];for(let i=0;i<bit.length;i+=8)D.push(parseInt(bit.slice(i,i+8).join(''),2));for(let p=0;D.length<nd;p^=1)D.push(p?17:236);
 const all=[...D,...qrEcc(D,ne)],M=Array.from({length:N},()=>Array(N).fill(false)),U=Array.from({length:N},()=>Array(N).fill(false));
 const set=(x,y,b)=>{if(x>=0&&y>=0&&x<N&&y<N){M[y][x]=!!b;U[y][x]=true}};
 for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [cx,cy] of [[3,3],[N-4,3],[3,N-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4)}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(N-7+x,N-7+y,Math.max(Math.abs(x),Math.abs(y))!==1);
 const fmt=k=>{const d=lv<<3|k;let r=d;for(let i=0;i<10;i++)r=r<<1^(r>>9)*1335;const f=(d<<10|r)^21522,b=i=>f>>i&1;
  for(let i=0;i<6;i++)set(8,i,b(i));set(8,7,b(6));set(8,8,b(7));set(7,8,b(8));for(let i=9;i<15;i++)set(14-i,8,b(i));
  for(let i=0;i<8;i++)set(N-1-i,8,b(i));for(let i=8;i<15;i++)set(8,N-15+i,b(i));set(8,N-8,1)};
 fmt(0);let i=0;for(let r=N-1;r>=1;r-=2){if(r===6)r=5;for(let t=0;t<N;t++)for(let j=0;j<2;j++){const x=r-j,y=(r+1)&2?t:N-1-t;if(!U[y][x]){M[y][x]=i<all.length*8&&!!(all[i>>3]>>(7-(i&7))&1);i++}}}
 const flip=k=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!U[y][x]&&!QRM[k](x,y))M[y][x]=!M[y][x]};
 /* chọn mặt nạ ít vệt dài, ít mảng đặc nhất để máy quét dễ đọc */
 const bad=()=>{let p=0,dark=0;for(const g of [(a,b)=>M[a][b],(a,b)=>M[b][a]])for(let a=0;a<N;a++){let run=1,s='';for(let b=0;b<N;b++){s+=g(a,b)?1:0;if(b&&g(a,b)===g(a,b-1)){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}
   for(const w of ['10111010000','00001011101'])for(let at=s.indexOf(w);at>=0;at=s.indexOf(w,at+1))p+=40}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(M[y][x])dark++;if(x&&y&&M[y][x]===M[y-1][x]&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x-1])p+=3}return p+10*Math.floor(Math.abs(dark*20/(N*N)-10))};
 let best=0,low=1/0;for(let k=0;k<8;k++){flip(k);fmt(k);const p=bad();if(p<low){low=p;best=k}flip(k)}flip(best);fmt(best);return M}
