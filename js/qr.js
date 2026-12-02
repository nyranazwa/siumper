// QR stiker DBR: membuat (dashboard) dan membaca (chatbot /lacak).
// Isi QR = kode stiker DBR apa adanya (mis. DBR-2026-1001), sama dengan kolom "Kode Stiker" di dashboard.
// Butuh vendor/qrcode.js. Fungsi qrDecode butuh vendor/jsQR.min.js (hanya dimuat di chatbot).
const DBR_RE=/DBR-\d{4}-\d{4}/i;
const parseDbr=t=>{const m=String(t==null?'':t).match(DBR_RE);return m?m[0].toUpperCase():null};
function qrModel(text){const q=qrcode(0,'Q');q.addData(String(text));q.make();return q} // koreksi galat Q: tahan stiker kotor/tergores
// SVG vektor (tajam di layar dan saat dicetak). Zona tenang 4 modul sesuai standar.
function qrSvg(text,o){o=o||{};const q=qrModel(text),n=q.getModuleCount(),m=4,N=n+m*2;let d='';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+m)+' '+(r+m)+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+N+' '+N+'"'+(o.px?' width="'+o.px+'" height="'+o.px+'"':'')+' shape-rendering="crispEdges" role="img" aria-label="QR '+String(text).replace(/[^\w-]/g,'')+'"><rect width="'+N+'" height="'+N+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}
// Kanvas QR (dipakai untuk PNG dan stiker). size = perkiraan lebar piksel.
function qrCanvas(text,size){const q=qrModel(text),n=q.getModuleCount(),m=4,sc=Math.max(2,Math.round((size||240)/(n+m*2))),c=document.createElement('canvas');
 c.width=c.height=(n+m*2)*sc;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))g.fillRect((k+m)*sc,(r+m)*sc,sc,sc);return c}
// Gambar stiker siap cetak: QR + kode + nama barang + lokasi. Mengembalikan data URL PNG.
function stickerUrl(code,name,loc){const W=620,H=250,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,W,H);g.strokeStyle='#222';g.lineWidth=4;g.strokeRect(5,5,W-10,H-10);
 g.drawImage(qrCanvas(code,230),10,10,230,230);
 const fit=(t,mx)=>{t=String(t||'');while(t.length>1&&g.measureText(t).width>mx)t=t.slice(0,-2)+'…';return t},X=256,MW=W-X-16;
 g.fillStyle='#111';g.font='bold 17px sans-serif';g.fillText('DBR – Daftar Barang Ruangan',X,44);
 g.font='bold 27px monospace';g.fillText(code,X,92);
 g.font='bold 19px sans-serif';g.fillText(fit(name,MW),X,132);
 g.font='15px sans-serif';g.fillStyle='#333';
 const words=String(loc||'').split(' '),lines=[''];words.forEach(w=>{const t=(lines[lines.length-1]+' '+w).trim();if(g.measureText(t).width>MW&&lines[lines.length-1])lines.push(w);else lines[lines.length-1]=t});
 lines.slice(0,2).forEach((l,i)=>g.fillText(fit(l,MW),X,160+i*20));
 g.font='13px sans-serif';g.fillStyle='#666';g.fillText('Pindai QR di chatbot SiUMPER (/Lacak)',X,226);
 return c.toDataURL('image/png')}
// Membaca QR dari gambar (data URL / object URL). Mengembalikan teks QR, atau null jika tidak terbaca.
function qrDecode(src){return new Promise(res=>{const im=new Image();im.onload=()=>{
 const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
 for(const mx of [1000,1600,600]){const k=Math.min(1,mx/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k));
  cv.width=w;cv.height=h;cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(im,0,0,w,h);
  const r=jsQR(cx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'attemptBoth'});if(r&&r.data)return res(r.data)}
 res(null)};im.onerror=()=>res(null);im.src=src})}
