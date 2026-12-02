// Alur percakapan bot: /start, /cek, /reservasi, /lacak (pindai QR stiker DBR).
// ---------- FLOWS ----------
// Tanggal sebelum hari ini tidak boleh dicek maupun direservasi (hari ini = hari-H boleh).
const isPast=d=>!!d&&dys(d).some(i=>i<isoNow());
const pastMsg=(d,what)=>'⚠️ '+B('Tidak bisa '+what)+'\n\nTanggal '+fmt(dys(d).find(i=>i<isoNow()))+' sudah lewat. '+(what.startsWith('mengecek')?'Pengecekan':'Reservasi')+' hanya bisa untuk hari ini atau tanggal setelahnya.';
const MENU=()=>bot('Selamat datang di layanan SiUMPER!\nGunakan:\n\n'+B('/Cek')+' untuk melihat ketersediaan ruangan dan barang,\n'+B('/Reservasi')+' untuk peminjaman ruangan dan barang,\n'+B('/Lacak')+' untuk melacak lokasi barang dengan memindai QR stiker DBR');
function start(){S={st:'idle'};setState('idle');MENU()}
function cek(){S.pre=null;S.preR=null;setState('idle');bot(B('Informasi ruangan dan barang')+'\n\n'+B('/Ruangan')+' - Untuk cek kesediaan ruangan\n'+B('/Barang')+' - Untuk cek kesediaan barang',[['/Ruangan',ruangan],['/Barang',barang]])}
function ruangan(){S.pre=null;S.preR=null;S.flow='cek';bot('Silahkan pilih gedung yang kamu mau cek.',BUILDINGS.map(b=>[b,()=>{S.bld=b;askRoom()}]))}
function askRoom(){setState('cekRoom','Isi form, atau ketik: Ruang 4 tanggal 12 Oktober 2026');roomCekForm(S.bld)}
function roomCekForm(bld){const rs=ROOMS.filter(r=>r.b===bld),cf=BFORM[bld]||[1,1],fls=flo(bld);
 const rOpts=fl=>rs.filter(r=>!cf[1]||r.f===fl).map(r=>'<option>'+r.r+'</option>').join('');
 const floorF=cf[1]?'<label>Lantai<select name="fl">'+fls.map(n=>'<option value="'+n+'">Lantai '+n+'</option>').join('')+'</select></label>':'';
 const roomF=cf[0]?'<label>Nama ruangan<select name="rm">'+rOpts(fls[0])+'</select></label>':'';
 const note=!cf[0]?'Isi tanggal penggunaan. Peminjaman berlaku untuk seluruh '+esc(bld)+'.':cf[1]?'Pilih lantai, nama ruangan, dan tanggal penggunaan.':'Isi nama ruangan dan tanggal penggunaan.';
 setTimeout(()=>{const b=add('bot form','<div class="sh-info">🏢 <b>'+esc(bld)+'</b><br>'+note+' Kami akan memberi informasi ketersediaannya.</div><form class="fm" autocomplete="off">'+floorF+roomF+'<div class="seg"><button type="button" data-m="1">Sehari</button><button type="button" data-m="2">Lebih dari sehari</button></div><div class="row"><label><span class="l1">Tanggal</span><input name="d1" type="date" min="'+isoNow()+'" required></label><label class="d2"><span>Tanggal selesai</span><input name="d2" type="date" min="'+isoNow()+'"></label></div><div class="sh-foot"><button class="go">Cek ketersediaan</button></div></form>'),f=b.querySelector('form');let m='1';const upd=()=>{f.querySelectorAll('.seg button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));f.querySelector('.d2').style.display=m==='2'?'':'none';f.elements.d2.required=m==='2';f.querySelector('.l1').textContent=m==='2'?'Tanggal mulai':'Tanggal'};f.querySelectorAll('.seg button').forEach(x=>x.onclick=()=>{m=x.dataset.m;upd()});upd();f.elements.d1.onchange=()=>{f.elements.d2.min=f.elements.d1.value||isoNow()};f.addEventListener('input',e=>e.target.setCustomValidity&&e.target.setCustomValidity(''));
  const curR=()=>cf[0]?rs.find(r=>r.r===f.elements.rm.value&&(!cf[1]||r.f===+f.elements.fl.value)):rs[0];
  if(cf[1])f.elements.fl.onchange=()=>{f.elements.rm.innerHTML=rOpts(+f.elements.fl.value)};
  f.onsubmit=e=>{e.preventDefault();const r=curR(),a=f.elements.d1.value,b2=m==='2'?f.elements.d2.value:'';
   if(b2&&b2<a){f.elements.d2.setCustomValidity('Tanggal selesai tidak boleh sebelum tanggal mulai');f.reportValidity();return}
   const d=mkDate(a,b2);if(d.days.length>14){f.elements.d2.setCustomValidity('Maksimal 14 hari');f.reportValidity();return}
   [...f.elements].forEach(x=>x.disabled=true);
   me((cf[0]?(cf[1]?'Lantai '+r.f+', ':'')+r.r+', ':'')+d.txt);cekRoomCore(r,d)}},350)}
function barang(){S.pre=null;S.preR=null;setState('cekItem','Isi form, atau ketik: Mic wireless, 2, Sabtu 12 september 2026');openForm('cek')}
function doCekRoom(t){const r=findRoom(t),d=parseDate(t);
 if(!r||!d)return bot('⚠️ Ruangan atau tanggal belum terbaca. Contoh: "Ruang 4 tanggal 12 September 2026". Pilih gedung dulu lewat /ruangan agar form muncul.');
 cekRoomCore(r,d)}
function cekRoomCore(r,d){setState('idle');if(isPast(d))return bot(pastMsg(d,'mengecek ketersediaan ruangan'),[['/Ruangan',ruangan]]);S.pre=null;const days=dys(d),multi=days.length>1;
 const per=days.map(i=>({i,w:roomWin(r,i)})),bad=per.filter(x=>!x.w),w=bad.length?null:winFor(r,days);
 S.preR=w?{room:r,date:d}:null;
 const ask='\n\nApakah kamu ingin melakukan peminjaman ruangan ini?\nSilakan gunakan /reservasi untuk melanjutkan proses peminjaman.';
 const head='✅ '+B('Informasi ruangan ditemukan')+'\n\n';
 if(w&&!multi)return bot(head+rlabel(r)+' tersedia pada:\n📅 '+d.txt+'\n⏰ Pukul '+wt(w)+(days.some(x=>dow(x)===0||dow(x)===6)?'\n(Akhir pekan: peminjaman tetap perlu persetujuan Staf UMPER.)':'')+'\n(Waktu peminjaman harus berada dalam jam tersebut.)'+ask,[['/Reservasi',reservasi]]);
 if(w){const same=per.every(x=>x.w[0]===per[0].w[0]&&x.w[1]===per[0].w[1]);
  return bot(head+rlabel(r)+' tersedia di '+B('seluruh tanggal')+' yang dipilih:\n📅 '+d.txt+'\n\n'+(same?'⏰ Setiap hari pukul '+wt(per[0].w):'Jam tersedia per hari:\n'+per.map(x=>'• '+dn(x.i)+': '+wt(x.w)).join('\n'))+'\n\n✔️ Jam yang bisa dipakai di semua hari: '+B(wt(w))+'\n(Peminjaman lebih dari sehari memakai jam mulai dan selesai yang sama setiap harinya, dan harus berada dalam jam tersebut.)'+ask,[['/Reservasi',reservasi]])}
 const ok=per.filter(x=>x.w);
 bot(head+rlabel(r)+' '+B('tidak tersedia')+(multi?' untuk seluruh tanggal yang dipilih':'')+'!\n'+(multi?'📅 '+d.txt+'\n\nKendala:\n':'(')+bad.map(x=>(multi?'• '+dn(x.i)+': ':'')+dayReason(r,x.i)).join('\n')+(multi?'':')')+(multi&&ok.length?'\n\nTanggal yang masih tersedia:\n'+ok.map(x=>'• '+dn(x.i)+': '+wt(x.w)).join('\n')+'\n(Coba pilih rentang tanggal lain, atau cek per tanggal.)':'')+'\n\nApakah kamu ingin melakukan pengecekan ruangan yang lain?\nSilakan gunakan /ruangan untuk memulai proses pengecekan ulang.',[['/Ruangan',ruangan]])}
function doCekItem(t){const k=findItem(t),d=parseDate(t);
 if(!k||!d)return bot('⚠️ Barang atau tanggal belum terbaca. Gunakan form, atau ketik mis. "Mic wireless, 2, Sabtu 12 september 2026". Barang tersedia: '+Object.values(STOCK).map(x=>x.n).join(', ')+'.');
 const q=+(t.replace(/\d{1,2}\s+\w+\s+\d{4}/,'').match(/,\s*(\d+)/)||[0,1])[1];cekItemCore(k,q,d)}
function cekItemCore(k,q,d){if(isPast(d)){S.pre=null;S.preR=null;setState('idle');return bot(pastMsg(d,'mengecek ketersediaan barang'),[['/Barang',barang]])}const free=freeR(k,d);S.preR=null;S.pre=free>=q?{item:k,qty:q,date:d}:null;setState('idle');
 if(free>=q)bot('✅ '+B('Informasi barang ditemukan')+'\n\nBarang yang kamu cari tersedia!\nNama Barang: '+STOCK[k].n+'\nJumlah Tersedia: '+free+' unit\nTanggal: '+d.txt+'\nKondisi: '+STOCK[k].cond+'\n\nApakah kamu ingin melakukan peminjaman barang ini?\nSilakan gunakan /reservasi untuk melanjutkan proses peminjaman.',[['/Reservasi',reservasi]]);
 else bot('✅ '+B('Informasi barang ditemukan')+'\n\nBarang yang kamu cari '+B('tidak tersedia')+'! (sisa '+free+' unit, diminta '+q+')\nTanggal: '+d.txt+'\n\nApakah kamu ingin melakukan peminjaman barang lain?\nSilakan gunakan /barang untuk cek kesediaan barang.',[['/Barang',barang]])}
function reservasi(){S.pre?resFormPre():S.preR?resFormPreR():resMenu()}
function resMenu(){setState('idle');S.inMenu=true;bot(B('Informasi ruangan dan barang')+'\n\n'+B('/Ruangan')+' - Untuk reservasi ruangan\n'+B('/Barang')+' - Untuk reservasi barang',[['/Ruangan',()=>resForm('room')],['/Barang',()=>resForm('item')]])}
function resFormPre(){S.inMenu=false;S.kind='item';setState('resText','Isi form, atau ketik sisa detail dalam satu pesan');openForm('res')}
function resFormPreR(){S.inMenu=false;S.kind='room';setState('resText','Isi form, atau ketik sisa detail dalam satu pesan');openForm('res')}
function resForm(kind){S.inMenu=false;S.kind=kind;setState('resText','Isi form, atau ketik semua detail dalam satu pesan');openForm('res')}
function parseRes(t){const d=parseDate(t),w=t.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/),n=t.match(/Nama\s+([A-Za-z ]+?)(?:,|\.|\s+NIM|\s+NIP|$)/i),id=t.match(/(NIM|NIP)\s*(\d+)/i),o=t.match(/\b(HIMA|BEM|UKM|DPM|HMJ)\s*\w*/i),k=t.match(/untuk\s+([^.\n]+?)(?:\s+(?:HIMA|BEM|UKM|DPM)|\.|\n|$)/i);
 const x={date:d,time:w?w[1].padStart(2,'0')+'.'+w[2]+'-'+w[3].padStart(2,'0')+'.'+w[4]:null,name:n&&n[1].trim(),id:id&&id[2],org:o&&o[0].trim(),need:k&&k[1].trim()};
 if(S.kind==='room'){x.room=findRoom(t)}else{x.item=findItem(t);x.qty=+((t.match(new RegExp(x.item?x.item+'\\s*,?\\s*(\\d+)':'$^','i'))||[0,1])[1])}
 return x}
function doRes(t){return checkRes(parseRes(t))}
function checkRes(x){const miss=[];if(S.pre&&S.kind==='item'){x.item=S.pre.item;x.qty=S.pre.qty;x.date=S.pre.date}if(S.preR&&S.kind==='room'){x.room=S.preR.room;x.date=S.preR.date}
 if(x.date&&isPast(x.date)){S.draft=null;return bot(pastMsg(x.date,'mengajukan reservasi'))}
 if(S.kind==='room'&&!x.room)miss.push('Gedung & Ruangan');if(S.kind==='item'&&!x.item)miss.push('Nama Barang (tersedia: '+Object.values(STOCK).map(s=>s.n).join(', ')+')');
 if(!x.date)miss.push('Tanggal (mis. 10 Oktober 2026)');if(!x.time)miss.push('Waktu (mis. 08.00-12.00)');if(!x.name)miss.push('Nama');if(!x.id)miss.push('NIM/NIP');if(!x.org)miss.push('Organisasi');
 if(miss.length)return bot('⚠️ Data belum lengkap. Mohon lengkapi:\n• '+miss.join('\n• ')+'\n\n'+(x.nlp?'Cukup balas data yang kurang saja.':'Kirim ulang detail peminjaman dalam satu pesan.'));
 if(S.kind==='room'&&x.room&&x.time){const tt=x.time.split('-').map(z=>z.replace('.',':')),ww=winFor(x.room,dys(x.date))||x.room.h,o=ww[0],c=ww[1];if(tmin(tt[0])<o*60||tmin(tt[1])>c*60)return bot('⚠️ '+B('Waktu yang dipilih tidak tersedia')+'\n\n'+x.room.r+' hanya tersedia pukul '+winTxt(x.room)+'.\nSilakan kirim ulang dengan waktu yang sesuai.')}confirmRes(x)}
function confirmRes(x){S.res=x;S.draft=null;setState('confirm','Tekan Kirim, Edit, atau Batal');
 const lines=S.kind==='room'?'Gedung: '+x.room.b.replace('Gedung ','')+'\nRuangan: '+x.room.r:'Barang: '+STOCK[x.item].n+'\nJumlah: '+x.qty;
 bot('🔍 '+B('Data Reservasi')+'\n\n'+lines+'\nTanggal: '+x.date.txt+'\nWaktu: '+x.time+'\nNama: '+x.name+'\nOrganisasi: '+x.org+'\n\nData sudah benar?',[['✅ Kirim',verify],['✏️ Edit',()=>{if(x.nlp)S.nlpEdit=true;openForm('res',x)}],['❌ Batal',cancelRes]])}
function cancelRes(){S.res=null;S.draft=null;S.nlpEdit=false;S.pre=null;S.preR=null;S.upCard=null;setState('idle');bot('❌ '+B('Reservasi dibatalkan')+'\n\nPengajuan tidak dikirim dan tidak ada data yang disimpan. Gunakan /reservasi untuk mengajukan lagi.',[['/Reservasi',reservasi],['/Cek',cek]])}
async function verify(){const x=S.res;S.pre=null;S.preR=null;
 if(isPast(x.date)){setState('idle');return bot(pastMsg(x.date,'mengajukan reservasi'))}
 const ok=S.kind==='room'?dys(x.date).every(i=>roomWin(x.room,i)):freeR(x.item,x.date)>=x.qty;
 if(!ok){setState('idle');return bot('🔍 '+B('Memverifikasi data...')+'\n\n✅ Data pemohon lengkap\n❌ '+(S.kind==='room'?'Ruangan':'Barang')+' tidak tersedia pada tanggal tersebut\n\nSilakan cek ketersediaan lain dengan /cek.',[['/Cek',cek]])}
 setState('spj','Unggah SPJ dan SIK pada kartu unggah, atau lewat tombol 📎');
 bot('🔍 '+B('Memverifikasi data...')+'\n\n✅ Data pemohon lengkap\n✅ '+(S.kind==='room'?'Ruangan':'Barang')+' tersedia\n\nSilakan unggah berkas berikut untuk proses verifikasi:\n📄 SPJ\n📄 SIK').then(uploadCard)}
function uploadCard(){
 const mk=(k,l)=>'<div class="up" data-k="'+k+'"><div class="ul">📄 '+l+'<span class="req">wajib</span></div><label class="pick"><input type="file" accept=".pdf,.doc,.docx,image/*" hidden><span class="pn">Pilih file…</span></label></div>';
 const el=add('bot form','<div class="sh-info">📎 <b>Unggah berkas</b><br>Unggah SPJ dan SIK untuk proses verifikasi.</div>'+mk('spj','SPJ')+mk('sik','SIK')+'<div class="sh-foot"><button class="go" disabled>Kirim berkas</button></div>');
 const ins={},go=el.querySelector('.go');
 el.querySelectorAll('.up').forEach(u=>{const i=u.querySelector('input'),pn=u.querySelector('.pn');ins[u.dataset.k]=i;i.onchange=()=>{const f=i.files[0];pn.textContent=f?f.name:'Pilih file…';u.classList.toggle('ok',!!f);go.disabled=!(ins.spj.files[0]&&ins.sik.files[0])}});
 go.onclick=()=>{const a=ins.spj.files[0],b=ins.sik.files[0];if(!a||!b)return;
  if(S.st!=='spj'){el.querySelectorAll('input,button').forEach(x=>x.disabled=true);return bot('Sesi reservasi sudah berakhir. Silakan mulai lagi dengan /reservasi.')}
  el.querySelectorAll('input,button').forEach(x=>x.disabled=true);me('📄 SPJ: '+a.name+'\n📄 SIK: '+b.name);S.upCard=null;doSPJ(a.name,b.name)};
 S.upCard={add(f){const k=!ins.spj.files[0]?'spj':!ins.sik.files[0]?'sik':null;if(!k)return null;const dt=new DataTransfer();dt.items.add(f);ins[k].files=dt.files;ins[k].dispatchEvent(new Event('change'));return k}}}
async function doSPJ(spjName,sikName){setState('wait','');
 const x=S.res,kind=S.kind,rec=resRecord(x,kind,spjName,sikName);resWrite(resRead().concat(rec));mineAdd(rec.id);
 await bot('📄 '+B('Verifikasi berkas')+'\n\nNo. Transaksi: '+rec.id+'\nBerkas diterima:\n📄 SPJ: '+esc(spjName)+'\n📄 SIK: '+esc(sikName)+'\n\nMemeriksa:\n✅ Identitas pemohon\n✅ Kesesuaian kegiatan\n✅ Kelengkapan dokumen SPJ dan SIK\n\nStatus: '+B('DIPROSES')+'\nMenunggu verifikasi Staf UMPER. Jawaban akan dikirim di sini setelah pengajuan diverifikasi di dashboard.');
 const iv=setInterval(()=>{const r=resRead().find(z=>z.id===rec.id);if(r&&r.status==='Diproses')return;clearInterval(iv);BOOK=bookRead();setState('idle');
  if(r&&r.status==='Disetujui'){add('day','Hari berikutnya');const where=kind==='room'?rl(x.room):STOCK[x.item].n+' x'+x.qty+'\nAmbil di: '+HOME[x.item];
   bot('✅ '+B('SPJ dan SIK valid')+'\n\nReservasi disetujui.\nNo. Transaksi: '+rec.id+'\nPeminjaman:\n'+where+'\nTanggal:\n'+x.date.txt+'\n\nStatus: '+B('DISETUJUI'),null,0)}
  else bot('❌ '+B('Reservasi tidak disetujui')+'\n\nNo. Transaksi: '+rec.id+(r&&r.alasan?'\nAlasan: '+esc(alasanTxt(r)):'')+'\n\nSilakan hubungi Admin UMPER atau ajukan ulang dengan /reservasi.',[['/Reservasi',reservasi]],0)},1000)}

// ---------- Lacak: pindai QR stiker DBR ----------
// Isi QR = kode stiker DBR (dibuat di dashboard, menu DBR > Rincian Barang). Kamera, foto QR, atau kode ketikan semuanya berakhir di found(code).
const QR_HINT='Pindai QR, unggah fotonya lewat 📎, atau ketik kode DBR di bawah QR';
let SCAN=null; // pemindai kamera yang sedang berjalan
function stopScan(){if(!SCAN)return;const s=SCAN;SCAN=null;cancelAnimationFrame(s.raf);if(s.stream)s.stream.getTracks().forEach(t=>t.stop());if(s.el)s.el.remove()}
function lacak(){stopScan();setState('qr',QR_HINT);
 setTimeout(()=>{const el=add('bot form qc','<div class="sh-info">🔎 <b>Pelacakan Barang</b><br>Pindai <b>QR</b> pada stiker DBR barang. Kami akan menunjukkan lokasi yang seharusnya.</div><div class="qacts"><button type="button" data-q="cam">📷 Pindai dengan kamera</button><button type="button" data-q="up">🖼️ Unggah foto QR</button><button type="button" data-q="demo">🧪 Coba QR contoh</button></div>');
  el.onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;if(S.st!=='qr')return bot('Sesi pelacakan sudah berakhir. Gunakan /lacak untuk mulai lagi.');
   ({cam:scanCam,up:()=>document.getElementById('file').click(),demo:qrDemo})[b.dataset.q]()}},350)}
async function scanCam(){stopScan();
 if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return bot('⚠️ Kamera tidak bisa dipakai di sini (browser butuh HTTPS atau localhost). Unggah foto QR lewat 📎, atau ketik kode di bawah QR.');
 const el=add('bot form qc','<div class="sh-info">📷 <b>Arahkan kamera ke QR stiker DBR</b></div><div class="cam"><video playsinline muted></video><i class="frame"></i></div><div class="sh-foot"><button type="button" class="go sec">Tutup kamera</button></div>'),sc={el,raf:0,stream:null};SCAN=sc;
 el.querySelector('.go').onclick=()=>{stopScan();bot('Kamera ditutup. Pilih cara lain, atau ketik kode DBR.')};
 let st;try{st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})}
 catch(e){if(SCAN===sc)stopScan();return bot('⚠️ '+(e&&e.name==='NotAllowedError'?'Izin kamera ditolak. Izinkan kamera di browser, atau unggah foto QR lewat 📎.':'Kamera tidak ditemukan atau sedang dipakai aplikasi lain. Unggah foto QR lewat 📎, atau ketik kode DBR.'))}
 if(SCAN!==sc){st.getTracks().forEach(t=>t.stop());return} // dibatalkan saat menunggu izin
 sc.stream=st;const v=el.querySelector('video');v.srcObject=st;try{await v.play()}catch(e){}
 const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});let last=0;
 const tick=t=>{if(SCAN!==sc)return;sc.raf=requestAnimationFrame(tick);if(t-last<120||v.readyState<2||!v.videoWidth)return;last=t;
  const w=Math.min(640,v.videoWidth),h=Math.round(v.videoHeight*w/v.videoWidth);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);
  const r=jsQR(cx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'});
  if(r&&r.data){stopScan();me('📷 Pindai QR (kamera)');gotQR(r.data)}};
 sc.raf=requestAnimationFrame(tick)}
async function readQR(src,via){me('📷 '+(via==='contoh'?'QR contoh':'Foto QR'));add('me','<img src="'+src+'" alt="foto QR">');gotQR(await qrDecode(src))}
function gotQR(raw){if(raw==null)return qrFail('baca');const code=parseDbr(raw);if(!code)return qrFail('bukan');
 bot('🔍 Membaca QR...\nKode terbaca: '+B(code),null,500).then(()=>found(code))}
function qrFail(why){setState('qr',QR_HINT);bot(why==='baca'?'❌ '+B('QR tidak terbaca')+'\n\nPastikan QR terlihat utuh, tidak buram, dan cukup terang, lalu coba lagi. Bisa juga ketik kode di bawah QR, mis. DBR-2026-1001.':'⚠️ QR terbaca, tetapi '+B('bukan stiker DBR')+' SiUMPER. Pindai QR pada stiker DBR barang.')}
function qrDemo(){if(!ITEMS.length)return bot('Belum ada barang di DBR. Tambahkan barang lewat dashboard.');const it=ITEMS[Math.floor(Math.random()*ITEMS.length)];readQR(stickerUrl(it.code,it.name,it.home),'contoh')}
function typedCode(t){const c=parseDbr(t);if(!c)return bot('⚠️ Kode tidak dikenali. Pindai QR pada stiker, atau ketik kode seperti DBR-2026-1001.');found(c)}
function found(code){code=String(code).toUpperCase().replace(/\s/g,'');const it=ITEMS.find(i=>i.code===code);
 if(!it){setState('qr',QR_HINT);return bot('❌ Kode '+B(code)+' tidak ada di data DBR. Periksa stikernya, atau pindai QR barang lain.')}
 S.item=it;setState('where','Ketik lokasi tempat barang ditemukan, mis. Ruang 4 Gedung C');bot('📦 '+B('Barang ditemukan')+'\n\nKode: '+it.code+'\nNama: '+it.name+(it.kode?'\nKode Barang: '+it.kode:'')+(it.roomNo?'\nKondisi: '+(it.ket||'belum diisi'):'')+'\n📍 Lokasi seharusnya: '+B(it.home)+'\n\nDi mana kamu menemukan barang ini sekarang?\nSilakan ketik lokasinya, mis. "'+(it.roomName||'Ruang 4 Gedung C')+'".')}
function lacakHasil(it,sesuai,where){setState('idle','');
 bot(sesuai?'✅ '+B('Lokasi sudah sesuai')+'\n\n'+it.name+' ('+it.code+') berada di lokasi yang benar:\n📍 '+B(it.home)+'\n\nGunakan /lacak untuk melacak barang lain.':'⚠️ '+B('Barang tidak pada tempatnya')+'\n\n'+it.name+' ('+it.code+') ditemukan di '+where+'.\nSeharusnya berada di:\n📍 '+B(it.home)+'\n\nMohon kembalikan ke lokasi tersebut.\n\nGunakan /lacak untuk melacak barang lain.',[['/Lacak',lacak]])}
function doWhere(t){const it=S.item;if(!it)return start();
 if(it.roomNo)return lacakHasil(it,dbrMatch(it,t),'"'+esc(t.trim())+'"');
 const home=ROOMS.find(r=>it.home===rl(r)||it.home===r.r),r=findRoom(t),q=t.toLowerCase();
 if(!r&&home){const hb=home.b.toLowerCase().replace('gedung ','').split(/[()]/).map(x=>x.trim()).filter(Boolean);
  if(hb.some(k=>q.includes(k)))return bot('📍 Gedungnya terbaca ('+home.b+'), tapi nama ruangannya belum disebut. Mohon ketik lokasi lengkap, mis. "'+home.r+' '+home.b+'".')}
 lacakHasil(it,!!(r&&r===home),r?(r.b===r.r?r.r:r.b+' - '+r.r):'"'+esc(t.trim())+'"')}

// ---------- Pengingat pengembalian + kabar pengembalian ----------
// Prototype: dicek berkala selama chat terbuka. Di Telegram asli ini dikirim bot dari backend (mis. penjadwal harian jam 08.00).
function remindTick(){const l=resRead(),mine=mineRead();let ch=false;const out=[];
 l.forEach(r=>{if(!mine.includes(r.id)||r.kind!=='item'||r.status!=='Disetujui')return;
  const what=r.itemNama+' ×'+r.qty,home=HOME[r.item]?' ke '+esc(HOME[r.item]):' ke Staf UMPER';
  if(r.returned){if(!r.retSeen){r.retSeen=1;ch=true;out.push('✅ '+B('Pengembalian tercatat')+'\n\n'+esc(what)+' ('+r.id+') sudah dicatat dikembalikan oleh Staf UMPER. Terima kasih!')}return}
  if(r.remind&&r.remind!==r.remindSeen){r.remindSeen=r.remind;ch=true;out.push('🔔 '+B('Pengingat dari Staf UMPER')+'\n\nMohon segera kembalikan '+esc(what)+' ('+r.id+')'+home+'.\nBatas pengembalian: '+fmt(lastD(r))+'.')}
  const st=lateDays(r)>0?'telat':lastD(r)===isoNow()?'hariH':lastD(r)===isoNow(1)?'h1':'';
  if(st&&!(r.reminded||[]).includes(st)){r.reminded=(r.reminded||[]).concat(st);ch=true;
   out.push(st==='h1'?'⏰ '+B('Pengingat pengembalian')+'\n\nBatas pengembalian '+esc(what)+' ('+r.id+') adalah '+B('besok')+' ('+fmt(lastD(r))+'). Jangan lupa dikembalikan'+home+'.'
    :st==='hariH'?'⏰ '+B('Pengingat pengembalian')+'\n\n'+B('Hari ini')+' batas pengembalian '+esc(what)+' ('+r.id+'). Silakan kembalikan'+home+'.'
    :'⚠️ '+B('Barang belum dikembalikan')+'\n\n'+esc(what)+' ('+r.id+') '+B('terlambat '+lateDays(r)+' hari')+'. Segera kembalikan'+home+'.')}});
 if(ch){resWrite(l);out.forEach(t=>bot(t))}}
