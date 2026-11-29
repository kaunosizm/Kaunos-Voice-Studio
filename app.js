const $ = id => document.getElementById(id);
let recorder=null,stream=null,chunks=[],originalBlob=null,originalUrl=null,processedBlob=null,processedUrl=null,audioContext=null,analyser=null,raf=0,startedAt=0,lastBuffer=null,analysis=null;
const AudioCtx=window.AudioContext||window.webkitAudioContext;
const bars=$("bars");
for(let i=0;i<64;i++){const b=document.createElement("i");b.className="bar";b.style.height="3px";bars.appendChild(b)}
const noteNames=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const scales={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10]};
function fmt(ms){const t=ms/1000;return String(Math.floor(t/60)).padStart(2,"0")+":"+String(Math.floor(t%60)).padStart(2,"0")+"."+Math.floor(t%1*10)}
function setMic(t,ok=false){$("micState").textContent=t;$("micState").style.color=ok?"#b9c9a9":"var(--muted)"}
function setTakeReady(){["downloadWavBtn","downloadMp3Btn","deleteBtn","cleanBtn","analyzeBtn","effectsBtn"].forEach(id=>$(id).disabled=false)}
async function startRecording(){
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error("Mikrofon API desteklenmiyor");
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false,sampleRate:48000}});
  const mime=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(x=>MediaRecorder.isTypeSupported(x));
  recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);chunks=[];
  recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};recorder.onstop=finishRecording;recorder.start(250);
  audioContext=new AudioCtx();await audioContext.resume();const src=audioContext.createMediaStreamSource(stream);analyser=audioContext.createAnalyser();analyser.fftSize=128;src.connect(analyser);
  startedAt=performance.now();tick();$("recordBtn").classList.add("recording");$("recordBtn").querySelector("b").textContent="Kayıt yapılıyor";$("recordBtn").disabled=true;$("stopBtn").disabled=false;setMic("Mikrofon aktif",true);$("recordHint").textContent="Kayıt devam ediyor…";$("takeStatus").textContent="Kayıt sürüyor";
 }catch(e){setMic("Mikrofon açılamadı");$("recordHint").textContent="Mikrofon izni ver ve sayfayı HTTPS üzerinden aç. ("+e.message+")"}
}
function tick(){if(!recorder||recorder.state!=="recording")return;$("timer").textContent=fmt(performance.now()-startedAt);drawMeter();raf=requestAnimationFrame(tick)}
function drawMeter(){if(!analyser)return;const d=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(d);let sum=0;for(let i=0;i<bars.children.length;i++){const v=d[i]||0;sum+=v;bars.children[i].style.height=(3+v/255*42)+"px";bars.children[i].style.opacity=(.35+v/255*.65).toFixed(2)}const avg=sum/bars.children.length,db=avg?20*Math.log10(avg/255):-Infinity;$("levelText").textContent=Number.isFinite(db)?db.toFixed(0)+" dB":"— dB"}
function stopRecording(){if(recorder?.state==="recording"){recorder.stop();cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());audioContext?.close();recorder=null}}
async function finishRecording(){
 originalBlob=new Blob(chunks,{type:chunks[0]?.type||"audio/webm"});revokeProcessed();if(originalUrl)URL.revokeObjectURL(originalUrl);originalUrl=URL.createObjectURL(originalBlob);lastBuffer=null;analysis=null;
 $("player").src=originalUrl;$("takeStatus").textContent="Kayıt hazır";setTakeReady();$("originalBtn").disabled=true;$("dryBtn").disabled=true;$("applyTuneBtn").disabled=true;
 $("recordBtn").classList.remove("recording");$("recordBtn").querySelector("b").textContent="Yeni kayıt";$("recordBtn").disabled=false;$("stopBtn").disabled=true;setMic("Kayıt tamamlandı",true);$("recordHint").textContent="Kaydın hazır. Temizlik, AutoTune veya efekt uygulayabilirsin.";
 $("cleanStatus").textContent="Orijinal kayıt korundu.";$("effectsStatus").textContent="Efektler orijinal kayda değil, yeni kopyaya uygulanır.";
}
async function decodeOriginal(){if(!originalBlob)throw new Error("Önce kayıt al");const ctx=new AudioCtx();try{return await ctx.decodeAudioData(await originalBlob.arrayBuffer())}finally{await ctx.close()}}
function encodeWav(buffer,targetRate=48000){
 const ch=buffer.numberOfChannels,ratio=buffer.sampleRate/targetRate,len=Math.max(1,Math.floor(buffer.length/ratio)),data=new Float32Array(len*ch);
 for(let c=0;c<ch;c++){const src=buffer.getChannelData(c);for(let i=0;i<len;i++){const p=i*ratio,j=Math.floor(p),f=p-j;data[i*ch+c]=(src[j]||0)*(1-f)+(src[Math.min(j+1,src.length-1)]||0)*f}}
 const ab=new ArrayBuffer(44+data.length*2),v=new DataView(ab),str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 str(0,"RIFF");v.setUint32(4,ab.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,targetRate,true);v.setUint32(28,targetRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,data.length*2,true);
 let o=44;for(const x of data){const s=Math.max(-1,Math.min(1,x));v.setInt16(o,s<0?s*32768:s*32767,true);o+=2}return new Blob([ab],{type:"audio/wav"})
}
function setProcessed(buffer,label){const blob=encodeWav(buffer,48000);revokeProcessed();processedBlob=blob;processedUrl=URL.createObjectURL(blob);$("player").src=processedUrl;$("originalBtn").disabled=false;$("dryBtn").disabled=false;$("processedBtn").disabled=false;$("downloadWavBtn").disabled=false;$("downloadMp3Btn").disabled=false;$("takeStatus").textContent=label;return blob}
function revokeProcessed(){if(processedUrl)URL.revokeObjectURL(processedUrl);processedUrl=null;processedBlob=null}
function downloadBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
async function downloadWav(){if(!originalBlob)return;try{if(processedBlob)downloadBlob(processedBlob,"kaunos-vocal-processed.wav");else downloadBlob(encodeWav(await decodeOriginal()),"kaunos-vocal-48khz.wav")}catch(e){alert("WAV hazırlanamadı: "+e.message)}}
async function downloadMp3(){
 if(!originalBlob)return;
 try{
  $("downloadMp3Btn").disabled=true;$("downloadMp3Btn").textContent="Hazırlanıyor…";
  if(!window.lamejs)throw new Error("MP3 kodlayıcısı yüklenemedi. İnternet bağlantını kontrol et.");
  const b=processedBlob?await decodeBlob(processedBlob):await decodeOriginal(),ch=Math.min(2,b.numberOfChannels),rate=b.sampleRate;
  const left=toInt16(b.getChannelData(0));let mp3;
  if(ch===2){const right=toInt16(b.getChannelData(1)),enc=new lamejs.Mp3Encoder(2,rate,192),parts=[];for(let i=0;i<left.length;i+=1152){const x=enc.encodeBuffer(left.subarray(i,i+1152),right.subarray(i,i+1152));if(x.length)parts.push(new Uint8Array(x))}const end=enc.flush();if(end.length)parts.push(new Uint8Array(end));mp3=new Blob(parts,{type:"audio/mpeg"})}
  else{const enc=new lamejs.Mp3Encoder(1,rate,192),parts=[];for(let i=0;i<left.length;i+=1152){const x=enc.encodeBuffer(left.subarray(i,i+1152));if(x.length)parts.push(new Uint8Array(x))}const end=enc.flush();if(end.length)parts.push(new Uint8Array(end));mp3=new Blob(parts,{type:"audio/mpeg"})}
  downloadBlob(mp3,"kaunos-vocal-192kbps.mp3");
 }catch(e){alert(e.message)}finally{$("downloadMp3Btn").disabled=false;$("downloadMp3Btn").textContent="MP3 indir"}
}
function toInt16(float){const out=new Int16Array(float.length);for(let i=0;i<float.length;i++){const x=Math.max(-1,Math.min(1,float[i]));out[i]=x<0?x*32768:x*32767}return out}
async function decodeBlob(blob){const c=new AudioCtx();try{return await c.decodeAudioData(await blob.arrayBuffer())}finally{await c.close()}}
function playProcessed(){if(processedUrl){$("player").src=processedUrl;$("takeStatus").textContent="İşlenmiş kayıt";}}
function originalPlayback(){if(originalUrl){$("player").src=originalUrl;$("takeStatus").textContent="Orijinal kayıt";$("cleanStatus").textContent="Orijinal kayıt dinleniyor."}}
function deleteTake(){if(recorder?.state==="recording")stopRecording();originalBlob=null;lastBuffer=null;analysis=null;if(originalUrl)URL.revokeObjectURL(originalUrl);originalUrl=null;revokeProcessed();$("player").removeAttribute("src");$("player").load();$("takeStatus").textContent="Kayıt yok";["downloadWavBtn","downloadMp3Btn","deleteBtn","cleanBtn","originalBtn","analyzeBtn","applyTuneBtn","effectsBtn","dryBtn","processedBtn"].forEach(id=>$(id).disabled=true);$("analysisResult").textContent="Kayıt aldıktan sonra ton analizi yapabilirsin.";$("cleanStatus").textContent="Önce kayıt al.";$("timer").textContent="00:00.0"}
function estimateNoiseAndGate(input,strength){
 const ch=input.numberOfChannels,n=input.length,rate=input.sampleRate,block=Math.max(256,Math.floor(rate*.015)),frames=Math.ceil(n/block),mono=new Float32Array(frames),rms=[];
 for(let f=0;f<frames;f++){let sum=0,count=0;for(let c=0;c<ch;c++){const d=input.getChannelData(c);for(let i=f*block;i<Math.min(n,(f+1)*block);i++){sum+=d[i]*d[i];count++}}mono[f]=Math.sqrt(sum/Math.max(1,count));rms.push(mono[f])}
 const sorted=[...rms].sort((a,b)=>a-b),noise=sorted[Math.floor((strength===1?.12:.2)*sorted.length)]||.0005,threshold=Math.max(.0012,Math.min(.025,noise*(strength===1?1.65:strength===2?2.15:2.7)));
 const out=new AudioBuffer({numberOfChannels:ch,length:n,sampleRate:rate});
 for(let c=0;c<ch;c++){const src=input.getChannelData(c),dst=out.getChannelData(c);let gain=1;for(let f=0;f<frames;f++){const r=mono[f],target=r<threshold?(strength===3?.025:strength===2?.07:.18):1,alpha=target<gain?.16:.055;gain+=(target-gain)*alpha;for(let i=f*block;i<Math.min(n,(f+1)*block);i++)dst[i]=src[i]*gain}}
 return out;
}
async function runOffline(input,opts){
 const rate=input.sampleRate,n=input.length,ch=input.numberOfChannels,Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)throw new Error("Bu tarayıcı çevrimdışı ses efektlerini desteklemiyor.");
 const extra=Math.ceil(rate*(opts.delay||0)*.45)+Math.ceil(rate*.25),ctx=new Offline(ch,n+extra,rate),src=ctx.createBufferSource();src.buffer=input;
 let node=src;
 if(opts.hp){const hp=ctx.createBiquadFilter();hp.type="highpass";hp.frequency.value=opts.hp;node.connect(hp);node=hp}
 if(opts.presence!==undefined){const eq=ctx.createBiquadFilter();eq.type="peaking";eq.frequency.value=3200;eq.Q.value=.8;eq.gain.value=(opts.presence-50)/12;node.connect(eq);node=eq}
 if(opts.compressor>0){const comp=ctx.createDynamicsCompressor();comp.threshold.value=-36+opts.compressor*.18;comp.knee.value=18;comp.ratio.value=1+opts.compressor/18;comp.attack.value=.006;comp.release.value=.16;node.connect(comp);node=comp}
 const dry=ctx.createGain();dry.gain.value=1-(opts.reverb||0)*.0035-(opts.delay||0)*.002;node.connect(dry);dry.connect(ctx.destination);
 if(opts.delay>0){const delay=ctx.createDelay(.6);delay.delayTime.value=.18;const fb=ctx.createGain();fb.gain.value=Math.min(.42,opts.delay/250);const wet=ctx.createGain();wet.gain.value=opts.delay/100*.38;node.connect(delay);delay.connect(fb);fb.connect(delay);delay.connect(wet);wet.connect(ctx.destination)}
 if(opts.reverb>0){const len=Math.floor(rate*1.8),imp=ctx.createBuffer(2,len,rate);for(let c=0;c<2;c++){const d=imp.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}const conv=ctx.createConvolver();conv.buffer=imp;const wet=ctx.createGain();wet.gain.value=opts.reverb/100*.32;node.connect(conv);conv.connect(wet);wet.connect(ctx.destination)}
 src.start();return await ctx.startRendering()
}
async function cleanVocal(){if(!originalBlob)return;const btn=$("cleanBtn");btn.disabled=true;$("cleanStatus").textContent="Gürültü seviyesi ölçülüyor ve vokal işleniyor…";try{const input=await decodeOriginal(),strength=+$("cleanStrength").value,gated=estimateNoiseAndGate(input,strength);const result=await runOffline(gated,{hp:strength===1?65:strength===2?85:105,compressor:22,presence:50});setProcessed(result,"Temizlenmiş kopya");$("cleanStatus").textContent="Temizlik tamamlandı. Orijinal dosya saklandı; sessiz aralıklardaki dip ses azaltıldı."}catch(e){$("cleanStatus").textContent="Temizleme hatası: "+e.message}finally{btn.disabled=false}}
function detectPitch(data,rate){
 const size=2048,minLag=Math.floor(rate/1000),maxLag=Math.min(Math.floor(rate/65),Math.floor(size/2)-1);let best=0,bestCorr=0;
 for(let lag=minLag;lag<=maxLag;lag++){let corr=0,energy=0;for(let i=0;i<size-lag;i+=2){corr+=data[i]*data[i+lag];energy+=data[i]*data[i]}corr/=Math.max(1,energy);if(corr>bestCorr){bestCorr=corr;best=lag}}
 if(!best||bestCorr<.58)return null;return {hz:rate/best,confidence:bestCorr}
}
function allowedNotes(root,scale){const base=noteNames.indexOf(root),arr=scales[scale];return arr.map(x=>(base+x)%12)}
function nearestMidi(midi,allowed){let best=midi,dist=99;for(let k=Math.round(midi)-12;k<=Math.round(midi)+12;k++){if(allowed.includes(((k%12)+12)%12)){const d=Math.abs(k-midi);if(d<dist){dist=d;best=k}}}return best}
async function analyzeTune(){
 if(!originalBlob)return;$("analyzeBtn").disabled=true;$("analysisResult").textContent="Ton analiz ediliyor…";
 try{const b=await decodeOriginal(),d=b.getChannelData(0),rate=b.sampleRate,step=1024,win=2048,hist=Array(12).fill(0),pitches=[];
 for(let pos=0;pos+win<d.length;pos+=step){const frame=new Float32Array(win);let energy=0;for(let i=0;i<win;i++){const x=d[pos+i];frame[i]=x;energy+=x*x}if(energy/win<.00002)continue;const p=detectPitch(frame,rate);if(p){const midi=69+12*Math.log2(p.hz/440);hist[((Math.round(midi)%12)+12)%12]+=p.confidence;pitches.push({pos,midi,hz:p.hz})}}
 if(!pitches.length)throw new Error("Yeterli net vokal perdesi bulunamadı. Daha temiz ve tek sesli kayıt dene.");
 const rootIdx=hist.indexOf(Math.max(...hist)),suggestedScale=scoreScale(hist,rootIdx),root=noteNames[rootIdx];analysis={pitches,root,suggestedScale};if($("tuneMode").value==="auto"){$("keySelect").value=root;$("scaleSelect").value=suggestedScale}
 $("analysisResult").textContent="Tahmini ton: "+root+" "+(suggestedScale==="minor"?"Minör":"Majör")+"\nPerde takibi: "+pitches.length+" kare analiz edildi.\nBu tahmin tek sesli vokalde daha iyi sonuç verir; akor/müzikli altyapıda şaşabilir.";
 $("applyTuneBtn").disabled=!$("tuneEnabled").checked;
 }catch(e){$("analysisResult").textContent="Analiz yapılamadı: "+e.message;$("applyTuneBtn").disabled=true}finally{$("analyzeBtn").disabled=false}
}
function scoreScale(hist,root){let major=0,minor=0;for(const x of scales.major)major+=hist[(root+x)%12];for(const x of scales.minor)minor+=hist[(root+x)%12];return minor>=major?"minor":"major"}
function pitchCorrectBuffer(input){
 if(!analysis?.pitches?.length)throw new Error("Önce ton analizi yap.");const rate=input.sampleRate,n=input.length,ch=input.numberOfChannels,root=$("keySelect").value,scale=$("scaleSelect").value,allowed=allowedNotes(root,scale),amount=+$("amount").value/100,hard=$("tuneStyle").value==="hard",frame=2048,hop=1024,out=new AudioCtx().createBuffer(ch,n,rate),pitchByPos=analysis.pitches;
 for(let c=0;c<ch;c++){const src=input.getChannelData(c),dst=out.getChannelData(c),weight=new Float32Array(n),sum=new Float32Array(n);
  for(let pos=0;pos+frame<n;pos+=hop){const found=detectPitch(src.subarray(pos,pos+frame),rate);if(!found){for(let i=0;i<frame;i++){const ix=pos+i;if(ix<n){sum[ix]+=src[ix];weight[ix]++}}continue}
   const midi=69+12*Math.log2(found.hz/440),target=nearestMidi(midi,allowed),diff=(target-midi)*amount*(hard?1:.72),ratio=Math.pow(2,diff/12),shifted=new Float32Array(frame);
   for(let i=0;i<frame;i++){const samplePos=i/ratio;const j=Math.floor(samplePos),f=samplePos-j;shifted[i]=(src[pos+Math.min(frame-1,j)]||0)*(1-f)+(src[pos+Math.min(frame-1,j+1)]||0)*f}
   const ramp=Math.min(256,hop/2);for(let i=0;i<frame;i++){const ix=pos+i;if(ix>=n)break;let w=1;if(i<ramp)w=i/ramp;else if(i>frame-ramp)w=(frame-i)/ramp;sum[ix]+=shifted[i]*w;weight[ix]+=w}
  }
  for(let i=0;i<n;i++)dst[i]=weight[i]>.001?sum[i]/weight[i]:src[i];
 }
 return out
}
async function applyTune(){if(!originalBlob)return;const btn=$("applyTuneBtn");btn.disabled=true;$("analysisResult").textContent="Perde düzeltme uygulanıyor…";try{const b=await decodeOriginal(),tuned=pitchCorrectBuffer(b);setProcessed(tuned,"AutoTune uygulanmış");$("analysisResult").textContent="Perde düzeltme uygulandı ("+$("tuneStyle").selectedOptions[0].text+"). Dinleyip orijinalle karşılaştır. Bu temel monofonik algoritmadır; çok sesli kayıt ve yoğun altyapıda kusursuz çalışmayabilir."}catch(e){$("analysisResult").textContent="AutoTune uygulanamadı: "+e.message}finally{btn.disabled=false}}
async function applyEffects(){if(!originalBlob)return;const btn=$("effectsBtn");btn.disabled=true;$("effectsStatus").textContent="Efekt zinciri uygulanıyor…";try{const b=await decodeOriginal(),result=await runOffline(b,{hp:45,compressor:+$("compAmount").value,reverb:+$("reverbAmount").value,delay:+$("delayAmount").value,presence:+$("presenceAmount").value});setProcessed(result,"Efektli vokal");$("effectsStatus").textContent="Efektler uygulandı. Kuru vokale dönerek karşılaştırabilirsin."}catch(e){$("effectsStatus").textContent="Efekt hatası: "+e.message}finally{btn.disabled=false}}
function bindRange(id,out,suffix="%"){const el=$(id);el.addEventListener("input",()=>$(out).textContent=el.value+suffix)}
$("recordBtn").addEventListener("click",startRecording);$("stopBtn").addEventListener("click",stopRecording);$("downloadWavBtn").addEventListener("click",downloadWav);$("downloadMp3Btn").addEventListener("click",downloadMp3);$("deleteBtn").addEventListener("click",deleteTake);$("cleanBtn").addEventListener("click",cleanVocal);$("originalBtn").addEventListener("click",originalPlayback);$("dryBtn").addEventListener("click",originalPlayback);$("processedBtn").addEventListener("click",playProcessed);$("analyzeBtn").addEventListener("click",analyzeTune);$("applyTuneBtn").addEventListener("click",applyTune);$("effectsBtn").addEventListener("click",applyEffects);
$("cleanStrength").addEventListener("input",e=>$("cleanStrengthOut").textContent=["","Hafif","Orta","Güçlü"][e.target.value]);bindRange("amount","amountOut");bindRange("compAmount","compOut");bindRange("reverbAmount","reverbOut");bindRange("delayAmount","delayOut");bindRange("presenceAmount","presenceOut");
$("tuneEnabled").addEventListener("change",e=>{$("analyzeBtn").disabled=!originalBlob;$("applyTuneBtn").disabled=!e.target.checked||!analysis;$("analysisResult").textContent=e.target.checked?"AutoTune açık. Önce ton analizi yap.":"AutoTune kapalı."});
$("tuneMode").addEventListener("change",e=>{const manual=e.target.value==="manual";$("keySelect").disabled=!manual;$("scaleSelect").disabled=!manual});$("tuneMode").dispatchEvent(new Event("change"));
if(!navigator.mediaDevices?.getUserMedia){$("recordBtn").disabled=true;$("recordHint").textContent="Bu tarayıcı mikrofon kaydını desteklemiyor. Güncel Chrome veya Safari kullan."}
