const $ = id => document.getElementById(id);
let recorder, stream, chunks=[], audioBlob=null, audioUrl=null, cleanBlob=null, cleanUrl=null, audioContext, analyser, raf, startedAt=0;
const bars=$("bars");
for(let i=0;i<64;i++){const b=document.createElement("i");b.className="bar";b.style.height="3px";bars.appendChild(b)}
function fmt(ms){let t=ms/1000,m=Math.floor(t/60),s=Math.floor(t%60),d=Math.floor((t%1)*10);return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}.${d}`}
function setMic(text,ok=false){$("micState").textContent=text;$("micState").style.color=ok?"#b9c9a9":"var(--muted)"}
async function startRecording(){
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false,sampleRate:48000}});
  const mime=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":(MediaRecorder.isTypeSupported("audio/mp4")?"audio/mp4":"");
  recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);chunks=[];
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=finishRecording;recorder.start(200);
  audioContext=new (window.AudioContext||window.webkitAudioContext)();const src=audioContext.createMediaStreamSource(stream);analyser=audioContext.createAnalyser();analyser.fftSize=128;src.connect(analyser);
  startedAt=performance.now();tick();$("recordBtn").classList.add("recording");$("recordBtn").querySelector("b").textContent="Kayıt yapılıyor";$("recordBtn").disabled=true;$("stopBtn").disabled=false;setMic("Mikrofon aktif",true);$("recordHint").textContent="Kayıt devam ediyor…";$("takeStatus").textContent="Kayıt sürüyor";
 }catch(err){setMic("Mikrofon izni gerekli");$("recordHint").textContent="Mikrofon açılamadı. Tarayıcı izinlerini kontrol et ve siteyi HTTPS üzerinden aç."}
}
function tick(){if(!recorder||recorder.state!=="recording")return;$("timer").textContent=fmt(performance.now()-startedAt);drawMeter();raf=requestAnimationFrame(tick)}
function drawMeter(){if(!analyser)return;const data=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(data);const els=bars.children;let sum=0;for(let i=0;i<els.length;i++){let v=data[i]||0;sum+=v;els[i].style.height=(3+v/255*42)+"px";els[i].style.opacity=(.35+v/255*.65).toFixed(2)}const avg=sum/els.length;const db=avg?20*Math.log10(avg/255):-Infinity;$("levelText").textContent=Number.isFinite(db)?`${db.toFixed(0)} dB`:"— dB"}
function stopRecording(){if(recorder&&recorder.state==="recording"){recorder.stop();cancelAnimationFrame(raf);stream.getTracks().forEach(t=>t.stop());if(audioContext)audioContext.close();recorder=null}}
function finishRecording(){audioBlob=new Blob(chunks,{type:chunks[0]?.type||"audio/webm"});if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(audioBlob);cleanBlob=null;if(cleanUrl)URL.revokeObjectURL(cleanUrl);cleanUrl=null;$("player").src=audioUrl;$("takeStatus").textContent="Kayıt hazır";$("downloadBtn").disabled=false;$("deleteBtn").disabled=false;$("cleanBtn").disabled=false;$("originalBtn").disabled=true;$("analyzeBtn").disabled=false;$("recordBtn").classList.remove("recording");$("recordBtn").querySelector("b").textContent="Yeni kayıt";$("recordBtn").disabled=false;$("stopBtn").disabled=true;setMic("Kayıt tamamlandı",true);$("recordHint").textContent="Kaydın hazır. Dinleyebilir veya vokal temizleme uygulayabilirsin.";$("cleanStatus").textContent="Orijinal kayıt korundu. Temizleme ayrı bir kopya oluşturur."}
function encodeWav(buffer,targetRate=48000){const channels=buffer.numberOfChannels,srcRate=buffer.sampleRate,ratio=srcRate/targetRate,length=Math.floor(buffer.length/ratio),data=new Float32Array(length*channels);for(let c=0;c<channels;c++){const input=buffer.getChannelData(c);for(let i=0;i<length;i++){const pos=i*ratio,idx=Math.floor(pos),frac=pos-idx;data[i*channels+c]=(input[idx]||0)*(1-frac)+(input[Math.min(idx+1,input.length-1)]||0)*frac}}const bytes=44+data.length*2,ab=new ArrayBuffer(bytes),v=new DataView(ab);const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};str(0,"RIFF");v.setUint32(4,bytes-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,targetRate,true);v.setUint32(28,targetRate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,data.length*2,true);let off=44;for(let x of data){let s=Math.max(-1,Math.min(1,x));v.setInt16(off,s<0?s*32768:s*32767,true);off+=2}return new Blob([ab],{type:"audio/wav"})}
async function getDecodedTake(){const ctx=new (window.AudioContext||window.webkitAudioContext)();try{return await ctx.decodeAudioData(await audioBlob.arrayBuffer())}finally{ctx.close()}}
async function cleanVocal(){
 if(!audioBlob)return;$("cleanBtn").disabled=true;$("cleanStatus").textContent="Ses işleniyor…";
 try{
  const input=await getDecodedTake(),channels=input.numberOfChannels,rate=input.sampleRate,frames=input.length;
  const strength=Number($("cleanStrength").value),block=Math.max(1,Math.floor(rate*.012));
  const rmsBlocks=[];
  for(let start=0;start<frames;start+=block){let sum=0,count=0;for(let c=0;c<channels;c++){const d=input.getChannelData(c);for(let i=start;i<Math.min(start+block,frames);i++){sum+=d[i]*d[i];count++}}rmsBlocks.push(Math.sqrt(sum/Math.max(1,count)))}
  const sorted=[...rmsBlocks].sort((a,b)=>a-b),floor=sorted[Math.floor(sorted.length*.18)]||.001;
  const threshold=Math.max(.0018,Math.min(.018,floor*(strength===1?1.7:strength===2?2.3:3.0)));
  const cleaned=new (window.AudioContext||window.webkitAudioContext)({sampleRate:rate});
  const out=cleaned.createBuffer(channels,frames,rate);
  for(let c=0;c<channels;c++){
   const src=input.getChannelData(c),dst=out.getChannelData(c);let gain=1;
   for(let start=0,b=0;start<frames;start+=block,b++){
    const rms=rmsBlocks[b]||0;const target=rms<threshold?(strength===3?.025:strength===2?.08:.18):1;
    const step=target<gain?.42:.12;gain+=(target-gain)*step;
    for(let i=start;i<Math.min(start+block,frames);i++)dst[i]=src[i]*gain;
   }
  }
  const offline=new OfflineAudioContext(channels,frames,rate),source=offline.createBufferSource();source.buffer=out;
  const high=offline.createBiquadFilter();high.type="highpass";high.frequency.value= strength===1?65:strength===2?85:105;high.Q.value=.7;
  const low=offline.createBiquadFilter();low.type="lowpass";low.frequency.value=strength===3?14500:16500;
  const comp=offline.createDynamicsCompressor();comp.threshold.value=-27;comp.knee.value=20;comp.ratio.value=2.5;comp.attack.value=.008;comp.release.value=.16;
  source.connect(high);high.connect(low);low.connect(comp);comp.connect(offline.destination);source.start();
  const result=await offline.startRendering();cleanBlob=encodeWav(result,48000);if(cleanUrl)URL.revokeObjectURL(cleanUrl);cleanUrl=URL.createObjectURL(cleanBlob);$("player").src=cleanUrl;$("originalBtn").disabled=false;
  $("cleanStatus").textContent="Temizlenmiş kopya hazır. Dinle; istersen WAV olarak indir. Orijinal kayıt silinmedi.";
 }catch(err){$("cleanStatus").textContent="Temizleme başarısız oldu. Tarayıcıyı yenileyip tekrar dene."}
 finally{$("cleanBtn").disabled=false}
}
function downloadTake(){const blob=cleanBlob||audioBlob;if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=cleanBlob?"kaunos-vocal-cleaned-48khz.wav":"kaunos-vocal-48khz.wav";a.click();setTimeout(()=>URL.revokeObjectURL(url),2500)}
function showOriginal(){if(!audioUrl)return;$("player").src=audioUrl;$("cleanStatus").textContent="Orijinal kayıt dinleniyor. Temizlenmiş kopya hâlâ indirilebilir."}
function deleteTake(){audioBlob=null;cleanBlob=null;if(audioUrl)URL.revokeObjectURL(audioUrl);if(cleanUrl)URL.revokeObjectURL(cleanUrl);audioUrl=cleanUrl=null;$("player").removeAttribute("src");$("player").load();$("takeStatus").textContent="Kayıt yok";$("downloadBtn").disabled=true;$("deleteBtn").disabled=true;$("cleanBtn").disabled=true;$("originalBtn").disabled=true;$("analyzeBtn").disabled=true;$("analysisResult").textContent="AutoTune perde düzeltme motoru henüz eklenmedi.";$("cleanStatus").textContent="Önce kayıt al.";$("timer").textContent="00:00.0";$("bars").querySelectorAll(".bar").forEach(b=>b.style.height="3px")}
$("recordBtn").addEventListener("click",startRecording);$("stopBtn").addEventListener("click",stopRecording);$("downloadBtn").addEventListener("click",downloadTake);$("deleteBtn").addEventListener("click",deleteTake);$("cleanBtn").addEventListener("click",cleanVocal);$("originalBtn").addEventListener("click",showOriginal);
$("cleanStrength").addEventListener("input",e=>{$("cleanStrengthOut").textContent=["","Hafif","Orta","Güçlü"][e.target.value]});
$("amount").addEventListener("input",e=>$("amountOut").textContent=e.target.value+"%");
$("tuneMode").addEventListener("change",e=>{const manual=e.target.value==="manual";$("keySelect").disabled=!manual;$("scaleSelect").disabled=!manual});$("tuneMode").dispatchEvent(new Event("change"));
$("tuneEnabled").addEventListener("change",e=>{$("analysisResult").textContent=e.target.checked?"AutoTune seçildi. Perde düzeltme motoru sonraki sürümde bağlanacak.":"AutoTune kapalı."});
$("analyzeBtn").addEventListener("click",()=>{$("analysisResult").textContent="Kayıt algılandı. Gerçek nota tespiti ve perde düzeltme motoru henüz geliştirme aşamasında. Seçimler: "+$("tuneMode").selectedOptions[0].text+", "+$("keySelect").value+" "+$("scaleSelect").selectedOptions[0].text+", "+$("amount").value+"%."});
if(!navigator.mediaDevices?.getUserMedia){$("recordBtn").disabled=true;$("recordHint").textContent="Bu tarayıcı mikrofon kaydını desteklemiyor. Güncel Chrome veya Safari kullan."}