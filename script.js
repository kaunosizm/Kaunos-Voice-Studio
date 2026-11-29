const $=id=>document.getElementById(id);
const app={ctx:null,beat:null,vocal:null,beatName:"",vocalName:"",rendered:null,preview:null,profile:"balanced",busy:false};
const AudioCtx=window.AudioContext||window.webkitAudioContext;
function setStatus(text,pct){$("statusText").textContent=text;$("progressPct").textContent=pct+"%";$("progressBar").style.width=pct+"%"}
function fmtTime(s){return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0")}
function db(v){return 20*Math.log10(Math.max(v,1e-8))}
function analyze(buffer){let sum=0,peak=0,count=0;for(let ch=0;ch<buffer.numberOfChannels;ch++){const d=buffer.getChannelData(ch);const stride=Math.max(1,Math.floor(d.length/180000));for(let i=0;i<d.length;i+=stride){const x=d[i];sum+=x*x;peak=Math.max(peak,Math.abs(x));count++}}return{rms:Math.sqrt(sum/Math.max(1,count)),peak,db:db(Math.sqrt(sum/Math.max(1,count)))}}
async function decodeFile(file){if(!app.ctx)app.ctx=new AudioCtx();return app.ctx.decodeAudioData(await file.arrayBuffer())}
function updateReady(){$("mixBtn").disabled=!(app.beat&&app.vocal)||app.busy}
async function loadFile(kind,file){if(!file)return;try{$(kind+"Name").textContent="Yükleniyor…";const buffer=await decodeFile(file);app[kind]=buffer;app[kind+"Name"]=file.name;$(kind+"Name").textContent=file.name;$(kind+"Meta").textContent=fmtTime(buffer.duration)+" · "+buffer.sampleRate+" Hz · "+(buffer.numberOfChannels===1?"Mono":"Stereo");app.rendered=null;$("resultPanel").hidden=true;$("previewBtn").disabled=true;$("stopBtn").disabled=true;updateReady()}catch(e){$(kind+"Name").textContent="Dosya açılamadı";$(kind+"Meta").textContent=e.message;app[kind]=null;updateReady()}}
$("beatFile").addEventListener("change",e=>loadFile("beat",e.target.files[0]));$("vocalFile").addEventListener("change",e=>loadFile("vocal",e.target.files[0]));
document.querySelectorAll(".profile").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".profile").forEach(x=>x.classList.remove("active"));b.classList.add("active");app.profile=b.dataset.profile}));
function makeChain(ctx,source,type,profile){let node=source;
 const hp=ctx.createBiquadFilter();hp.type="highpass";hp.frequency.value=type==="vocal"?(profile==="warm"?65:profile==="rap"?105:85):28;hp.Q.value=.707;node.connect(hp);node=hp;
 const low=ctx.createBiquadFilter();low.type="lowshelf";low.frequency.value=130;low.gain.value=type==="beat"?(profile==="rap"?-.8:profile==="warm"?-.2:-.5):-.8;node.connect(low);node=low;
 const presence=ctx.createBiquadFilter();presence.type="peaking";presence.frequency.value=type==="vocal"?(profile==="warm"?2600:profile==="rap"?4200:3400):350;presence.Q.value=1;presence.gain.value=type==="vocal"?(profile==="rap"?2.0:profile==="warm"?-.2:1.1):-.6;node.connect(presence);node=presence;
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=type==="vocal"?-23:-17;comp.knee.value=type==="vocal"?22:18;comp.ratio.value=type==="vocal"?(profile==="rap"?4.2:3.2):2.0;comp.attack.value=.006;comp.release.value=.16;node.connect(comp);node=comp;
 const gain=ctx.createGain();gain.gain.value=1;node.connect(gain);return gain}
function createWav24(buffer){const channels=2,rate=buffer.sampleRate,frames=buffer.length,bytes=3,out=new ArrayBuffer(44+frames*channels*bytes),v=new DataView(out),write=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};write(0,"RIFF");v.setUint32(4,out.byteLength-8,true);write(8,"WAVE");write(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*bytes,true);v.setUint16(32,channels*bytes,true);v.setUint16(34,24,true);write(36,"data");v.setUint32(40,frames*channels*bytes,true);let o=44;for(let i=0;i<frames;i++)for(let ch=0;ch<channels;ch++){let x=Math.max(-1,Math.min(1,buffer.getChannelData(ch)[i]));let n=Math.round(x*8388607);if(n<0)n+=16777216;v.setUint8(o,n&255);v.setUint8(o+1,(n>>8)&255);v.setUint8(o+2,(n>>16)&255);o+=3}return new Blob([out],{type:"audio/wav"})}
async function autoMix(){if(app.busy||!app.beat||!app.vocal)return;app.busy=true;updateReady();$("progressPanel").hidden=false;$("resultPanel").hidden=true;try{
 setStatus("Beat ve vokal analiz ediliyor…",10);await new Promise(r=>setTimeout(r,30));
 const beatStats=analyze(app.beat),vocalStats=analyze(app.vocal),profile=app.profile;
 const desiredRatio=profile==="rap"?.92:profile==="warm"?.68:.78;
 let vocalGain=Math.max(.22,Math.min(3.2,(beatStats.rms*desiredRatio)/Math.max(vocalStats.rms,.0001)));
 const peakGuard=Math.max(.25,Math.min(1,0.82/Math.max(beatStats.peak,vocalStats.peak*vocalGain,.001)));
 vocalGain*=peakGuard;const beatGain=peakGuard;
 setStatus("Vokal ve beat dengeleniyor…",32);
 const rate=48000,duration=Math.max(app.beat.duration,app.vocal.duration),frames=Math.ceil(duration*rate);
 if(frames>rate*60*12)throw new Error("Bu sürüm en fazla 12 dakikalık dosyaları işleyebilir.");
 const off=new OfflineAudioContext(2,frames,rate);
 const masterComp=off.createDynamicsCompressor();masterComp.threshold.value=-8;masterComp.knee.value=4;masterComp.ratio.value=4;masterComp.attack.value=.003;masterComp.release.value=.12;masterComp.connect(off.destination);
 const beat=off.createBufferSource();beat.buffer=app.beat;const beatChain=makeChain(off,beat,"beat",profile);const bg=off.createGain();bg.gain.value=beatGain;beatChain.connect(bg);bg.connect(masterComp);beat.start(0);
 const vocal=off.createBufferSource();vocal.buffer=app.vocal;const vocalChain=makeChain(off,vocal,"vocal",profile);const vg=off.createGain();vg.gain.value=vocalGain;vocalChain.connect(vg);vg.connect(masterComp);vocal.start(0);
 setStatus("Master bus işleniyor…",62);
 const rendered=await off.startRendering();
 setStatus("Son seviye ve WAV hazırlanıyor…",88);
 let peak=0;for(let ch=0;ch<rendered.numberOfChannels;ch++){const d=rendered.getChannelData(ch);for(let i=0;i<d.length;i++)peak=Math.max(peak,Math.abs(d[i]))}
 const target=Math.pow(10,-1/20),norm=peak>target?target/peak:Math.min(1.35,target/Math.max(peak,.00001));
 for(let ch=0;ch<rendered.numberOfChannels;ch++){const d=rendered.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]*=norm}
 app.rendered=rendered;app.mixBlob=createWav24(rendered);app.mixUrl=URL.createObjectURL(app.mixBlob);
 let finalPeak=0;for(let ch=0;ch<rendered.numberOfChannels;ch++){const d=rendered.getChannelData(ch);for(let i=0;i<d.length;i++)finalPeak=Math.max(finalPeak,Math.abs(d[i]))}
 $("beatLevel").textContent=db(beatStats.rms).toFixed(1)+" dBFS";$("vocalLevel").textContent=db(vocalStats.rms).toFixed(1)+" dBFS";$("peakLevel").textContent=db(finalPeak).toFixed(1)+" dBFS";$("duration").textContent=fmtTime(duration);
 $("resultPanel").hidden=false;$("previewBtn").disabled=false;$("downloadBtn").disabled=false;setStatus("Mix & master tamamlandı.",100);
 }catch(e){setStatus("İşlem başarısız: "+e.message,0);alert("Mix işlemi tamamlanamadı: "+e.message)}finally{app.busy=false;updateReady()}}
$("mixBtn").addEventListener("click",autoMix);
function stopPreview(){if(app.preview){try{app.preview.stop()}catch(e){}app.preview=null} $("previewBtn").textContent="▶ Önizle";$("stopBtn").disabled=true}
$("previewBtn").addEventListener("click",async()=>{if(!app.rendered)return;stopPreview();if(!app.ctx)app.ctx=new AudioCtx();await app.ctx.resume();const src=app.ctx.createBufferSource();src.buffer=app.rendered;src.connect(app.ctx.destination);src.onended=()=>{app.preview=null;$("previewBtn").textContent="▶ Önizle";$("stopBtn").disabled=true};app.preview=src;src.start();$("previewBtn").textContent="♫ Çalıyor";$("stopBtn").disabled=false});
$("stopBtn").addEventListener("click",stopPreview);
$("downloadBtn").addEventListener("click",()=>{if(!app.mixBlob)return;const url=URL.createObjectURL(app.mixBlob),a=document.createElement("a");a.href=url;a.download="kaunos-mix-master.wav";a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)});
window.addEventListener("error",e=>{if($("statusText"))setStatus("Hata: "+e.message,0)});
