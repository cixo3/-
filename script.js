"use strict";
const $ = id => document.getElementById(id);
const canvas = $("art"), ctx = canvas.getContext("2d");
const audio = $("audio-player"), yt = $("youtube-player");
const themes = {
 dusk:{bg:"#382547",accent:"#d77a75",text:"#fff3df",overlay:15},
 cream:{bg:"#f3e5d0",accent:"#bd8a64",text:"#342418",overlay:0},
 blue:{bg:"#09172e",accent:"#416aa0",text:"#e4f0ff",overlay:10},
 green:{bg:"#132e27",accent:"#78a488",text:"#e8f2dd",overlay:13}
};
const sizes={"16:9":[1920,1080],"1:1":[1080,1080],"9:16":[1080,1920]};
const fontMap={serif:'Georgia, "Times New Roman", serif',sans:'Arial, "Noto Sans KR", sans-serif',mono:'"Courier New", monospace'};
let tracks=[],activeId=null,background=null,theme="dusk",ratio="16:9",customBackground=false,idCounter=0,job=null,toastTimer;
const controls=["title","subtitle","layout","font","font-size","text-color","align","bg-color","overlay","zoom"];
const fmt = t => Number.isFinite(t)&&t>=0 ? [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,"0")).join(":") : "—";
const trackById=id=>tracks.find(t=>t.id===id);
const total=()=>tracks.filter(t=>t.type==="audio").reduce((n,t)=>n+(t.duration||0),0);
function notify(message){const node=$("toast");node.textContent=message;node.classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("visible"),3500);}
function fitText(text,max){text=String(text||"");if(ctx.measureText(text).width<=max)return text;const chars=Array.from(text);while(chars.length&&ctx.measureText(chars.join("")+"…").width>max)chars.pop();return chars.join("")+"…";}
function draw(playing=null,elapsed=null,duration=null){
 const w=canvas.width,h=canvas.height,s=Math.min(w,h),pad=s*.09,usable=w-pad*2;
 const selected=themes[theme], color=$("text-color").value, bg=$("bg-color").value;
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 if(background){
  const scale=Math.max(w/background.naturalWidth,h/background.naturalHeight)*Number($("zoom").value)/100;
  const bw=background.naturalWidth*scale,bh=background.naturalHeight*scale;
  ctx.drawImage(background,(w-bw)/2,(h-bh)/2,bw,bh);
 }else{
  if(!customBackground){
   const glow=ctx.createRadialGradient(w*.86,h*.15,0,w*.86,h*.15,Math.max(w,h)*.9);
   glow.addColorStop(0,selected.accent);glow.addColorStop(1,bg);ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
   ctx.save();ctx.globalAlpha=.17;ctx.strokeStyle=color;ctx.lineWidth=1.8;
   for(let i=0;i<17;i++){ctx.beginPath();ctx.ellipse(w*.9,h*.96,s*(.19+i*.055),s*(.15+i*.05),-.5,0,Math.PI*2);ctx.stroke();}ctx.restore();
  }
 }
 ctx.fillStyle="rgba(0,0,0,"+(Number($("overlay").value)/100)+")";ctx.fillRect(0,0,w,h);
 const layout=$("layout").value, align=$("align").value,font=fontMap[$("font").value];
 const x=align==="center"?w/2:align==="right"?w-pad:pad;
 ctx.fillStyle=color;ctx.textBaseline="alphabetic";ctx.textAlign=align;
 ctx.globalAlpha=.88;ctx.font="500 "+Math.round(s*.021)+"px Arial, sans-serif";ctx.fillText("P L A Y L I S T",x,pad+s*.025);ctx.globalAlpha=1;
 const title= $("title").value.trim()||"Untitled playlist";
 let titleSize=s*(w/h<.8?.09:.115)*Number($("font-size").value)/100;
 ctx.font="600 "+titleSize+"px "+font;
 while(ctx.measureText(title).width>usable&&titleSize>s*.033){titleSize*=.95;ctx.font="600 "+titleSize+"px "+font;}
 const titleY= layout==="cover"?h*.47:pad+s*.16;
 ctx.fillText(fitText(title,usable),x,titleY);
 ctx.font="400 "+Math.round(s*.028)+"px Arial, sans-serif";ctx.globalAlpha=.85;
 ctx.fillText(fitText($("subtitle").value,usable),x,titleY+s*.06);ctx.globalAlpha=1;
 ctx.lineWidth=Math.max(1,s*.0015);ctx.strokeStyle=color;ctx.globalAlpha=.45;
 const lineY=titleY+s*.095;ctx.beginPath();ctx.moveTo(pad,lineY);ctx.lineTo(w-pad,lineY);ctx.stroke();ctx.globalAlpha=1;
 if(layout==="list"){
  const top=lineY+s*.025, bottom=h-pad-s*.035;
  const maxRows=Math.max(1,Math.floor((bottom-top)/(s*.043)));
  const visible=tracks.slice(0,maxRows);
  const omitted=tracks.length>maxRows; if(omitted&&visible.length>1)visible.pop();
  const items=visible.length+(omitted?1:0),row=Math.min(s*.078,(bottom-top)/Math.max(1,items));
  const listStart=align==="center"?pad+usable*.075:pad;
  const listEnd=align==="center"?w-pad-usable*.075:w-pad;
  const listWidth=listEnd-listStart;
  ctx.textAlign="left";
  for(let i=0;i<visible.length;i++){
   const t=visible[i], y=top+row*(i+.72);
   ctx.font="400 "+Math.min(s*.023,row*.43)+"px Arial,sans-serif";ctx.globalAlpha=.65;
   ctx.fillText(String(i+1).padStart(2,"0"),listStart,y);ctx.globalAlpha=1;
   ctx.font="500 "+Math.min(s*.03,row*.51)+"px "+font;
   ctx.fillText(fitText(t.title||"Untitled",listWidth*.57),listStart+s*.052,y);
   ctx.font="400 "+Math.min(s*.021,row*.38)+"px Arial,sans-serif";ctx.globalAlpha=.8;
   ctx.fillText(fitText(t.artist||"",listWidth*.22),listStart+listWidth*.67,y);
   ctx.textAlign="right";ctx.fillText(t.type==="youtube"?"YT":fmt(t.duration),listEnd,y);ctx.textAlign="left";ctx.globalAlpha=1;
  }
  if(omitted){ctx.font="400 "+Math.min(s*.023,row*.42)+"px Arial,sans-serif";ctx.fillText("+ "+(tracks.length-visible.length)+" more",listStart,top+row*(visible.length+.72));}
  if(!tracks.length){ctx.font="400 "+s*.025+"px Arial,sans-serif";ctx.globalAlpha=.65;ctx.fillText("Add your first track",pad,top+s*.055);ctx.globalAlpha=1;}
 }else if(layout==="playing"){
  const t=playing||trackById(activeId)||tracks[0],y=Math.max(lineY+s*.14,h*.53);
  ctx.textAlign=align;ctx.font="400 "+s*.025+"px Arial,sans-serif";ctx.globalAlpha=.7;ctx.fillText("N O W  P L A Y I N G",x,y-s*.065);ctx.globalAlpha=1;
  ctx.font="600 "+s*.061+"px "+font;ctx.fillText(fitText(t?.title||"Your first track",usable),x,y);
  ctx.font="400 "+s*.032+"px Arial,sans-serif";ctx.fillText(fitText(t?.artist||"",usable),x,y+s*.055);
  const d=duration??t?.duration??0, e=elapsed??(t?.id===activeId&&t?.type==="audio"?audio.currentTime:0),by=y+s*.115;
  ctx.fillStyle=color;ctx.globalAlpha=.28;ctx.fillRect(pad,by,usable,s*.006);ctx.globalAlpha=1;ctx.fillRect(pad,by,usable*(d>0?Math.min(1,Math.max(0,e/d)):0),s*.006);
  ctx.font="400 "+s*.022+"px Arial,sans-serif";ctx.textAlign="left";ctx.fillText(fmt(e),pad,by+s*.045);ctx.textAlign="right";ctx.fillText(fmt(d),w-pad,by+s*.045);
 }
 ctx.textAlign="left";ctx.font="400 "+s*.018+"px Arial, sans-serif";ctx.globalAlpha=.8;
 ctx.fillText(tracks.length+" TRACKS",pad,h-pad*.54);
 ctx.textAlign="right";ctx.fillText("moodlist.",w-pad,h-pad*.54);ctx.globalAlpha=1;
}
function redraw(){if(!job)draw();}
function setRatio(next){ratio=next;[canvas.width,canvas.height]=sizes[ratio];$("dimensions").textContent=canvas.width+" × "+canvas.height;document.querySelectorAll("[data-ratio]").forEach(b=>{b.classList.toggle("selected",b.dataset.ratio===ratio);b.setAttribute("aria-pressed",String(b.dataset.ratio===ratio));});redraw();}
function setTheme(next){theme=next;customBackground=false;const t=themes[next];$("bg-color").value=t.bg;$("text-color").value=t.text;$("overlay").value=t.overlay;document.querySelectorAll("[data-theme]").forEach(b=>b.classList.toggle("selected",b.dataset.theme===next));rangeLabels();redraw();}
function rangeLabels(){for(const id of ["font-size","overlay","zoom"])$(id+"-label").textContent=$(id).value+"%";}
controls.forEach(id=>$(id).addEventListener("input",()=>{if(id==="bg-color")customBackground=true;rangeLabels();redraw();}));
$("ratio-buttons").addEventListener("click",e=>{const b=e.target.closest("[data-ratio]");if(b)setRatio(b.dataset.ratio);});
$("themes").addEventListener("click",e=>{const b=e.target.closest("[data-theme]");if(b)setTheme(b.dataset.theme);});
$("image-input").addEventListener("change",e=>{
 const file=e.target.files[0]; if(!file)return;
 const url=URL.createObjectURL(file),img=new Image();
 img.onload=()=>{background=img;URL.revokeObjectURL(url);redraw();notify("배경 이미지를 적용했어요.");};
 img.onerror=()=>{URL.revokeObjectURL(url);notify("이 이미지를 열 수 없어요.");};img.src=url;e.target.value="";
});
$("remove-image").onclick=()=>{background=null;redraw();};
function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function iconButton(text,label,action){const b=make("button","icon-btn",text);b.type="button";b.title=label;b.setAttribute("aria-label",label);b.onclick=action;return b;}
function updateList(){
 $("track-count").textContent=tracks.length+"곡";$("total-time").textContent=fmt(total());
 $("prev").disabled=tracks.length===0;$("play-next").disabled=tracks.length===0;
 const list=$("track-list");list.replaceChildren();
 if(!tracks.length){const empty=make("div","empty");empty.append(make("span","music","♫"),document.createTextNode("아직 추가된 곡이 없어요."),make("br"),document.createTextNode("오디오 또는 링크를 추가해 보세요."));list.append(empty);}
 tracks.forEach((t,i)=>{
  const row=make("div","track"+(t.id===activeId?" active":""));
  const head=make("div","track-head"); const play=make("button","track-play",t.id===activeId?"♫":"▶");play.title="곡 재생";play.setAttribute("aria-label",t.title+" 재생");play.onclick=()=>playTrack(t.id,true);
  const meta=make("div","track-meta",String(i+1).padStart(2,"0")+" · "+(t.type==="youtube"?"YouTube":fmt(t.duration)));
  const actions=make("div","track-actions");
  const up=iconButton("↑","위로 이동",()=>move(i,-1)),down=iconButton("↓","아래로 이동",()=>move(i,1));up.disabled=i===0;down.disabled=i===tracks.length-1;
  actions.append(up,down,iconButton("×","곡 삭제",()=>removeTrack(t.id)));head.append(play,meta,actions);
  const name=make("input"),artist=make("input");name.value=t.title;artist.value=t.artist;name.placeholder="곡 제목";artist.placeholder="아티스트";name.maxLength=160;artist.maxLength=120;name.setAttribute("aria-label","곡 "+(i+1)+" 제목");artist.setAttribute("aria-label","곡 "+(i+1)+" 아티스트");
  name.oninput=()=>{t.title=name.value;updatePlayerTitle();redraw();};artist.oninput=()=>{t.artist=artist.value;updatePlayerTitle();redraw();};
  row.append(head,name,artist);list.append(row);
 });
 redraw();
}
function move(i,delta){const j=i+delta;if(j<0||j>=tracks.length)return;[tracks[i],tracks[j]]=[tracks[j],tracks[i]];updateList();}
function removeTrack(id){const t=trackById(id);if(!t)return;if(activeId===id){stopPlayback();activeId=null;updatePlayerTitle();}tracks=tracks.filter(t=>t.id!==id);if(t.url)URL.revokeObjectURL(t.url);updateList();}
function stopPlayback(){audio.pause();audio.removeAttribute("src");audio.load();audio.hidden=true;yt.replaceChildren();}
function updatePlayerTitle(){const t=trackById(activeId);$("player-title").textContent=t?(t.title||"Untitled")+(t.artist?" · "+t.artist:""):"재생할 곡을 선택하세요.";}
function playTrack(id,autoplay=false){
 const t=trackById(id);if(!t)return;stopPlayback();activeId=id;updatePlayerTitle();
 if(t.type==="audio"){audio.src=t.url;audio.hidden=false;if(autoplay)audio.play().catch(()=>notify("재생 버튼을 눌러 주세요."));}
 else{const frame=make("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+t.videoId+"?autoplay="+(autoplay?"1":"0")+"&rel=0";frame.title="YouTube: "+t.title;frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";yt.append(frame);const link=make("a","button","YouTube에서 열기");link.href="https://www.youtube.com/watch?v="+t.videoId;link.target="_blank";link.rel="noopener noreferrer";yt.append(link);}
 updateList();
}
function step(delta){if(!tracks.length)return;const i=tracks.findIndex(t=>t.id===activeId);const j=i<0?0:i+delta;if(j<0||j>=tracks.length){notify("목록의 끝이에요.");return;}playTrack(tracks[j].id,true);}
$("prev").onclick=()=>step(-1);$("play-next").onclick=()=>step(1);audio.addEventListener("ended",()=>{const i=tracks.findIndex(t=>t.id===activeId);if(i<tracks.length-1)step(1);});audio.addEventListener("timeupdate",redraw);
$("audio-input").addEventListener("change",e=>{
 const files=Array.from(e.target.files);e.target.value="";
 for(const file of files){
  const t={id:++idCounter,type:"audio",title:file.name.replace(/\.[^.]+$/,""),artist:"",file,url:URL.createObjectURL(file),duration:NaN};
  tracks.push(t);const probe=new Audio();probe.preload="metadata";probe.onloadedmetadata=()=>{t.duration=probe.duration;probe.removeAttribute("src");probe.load();if(trackById(t.id)){$("total-time").textContent=fmt(total());const row=$("track-list").children[tracks.indexOf(t)];if(row)row.querySelector(".track-meta").textContent=String(tracks.indexOf(t)+1).padStart(2,"0")+" · "+fmt(t.duration);redraw();}};probe.onerror=()=>{notify(file.name+" : 오디오 형식을 확인해 주세요.");};probe.src=t.url;
 }
 updateList();if(files.length)notify(files.length+"곡을 추가했어요.");
});
function videoIdFromUrl(value){
 let u;try{u=new URL(value);}catch{return null;}
 if(!["https:","http:"].includes(u.protocol))return null;
 const host=u.hostname.toLowerCase();let id=null;
 if(host==="youtu.be")id=u.pathname.split("/")[1];
 else if(["youtube.com","www.youtube.com","m.youtube.com","music.youtube.com","www.youtube-nocookie.com","youtube-nocookie.com"].includes(host)){
  id=u.searchParams.get("v");if(!id&&/^\/(embed|shorts|live)\//.test(u.pathname))id=u.pathname.split("/")[2];
 }
 return id&&/^[\w-]{11}$/.test(id)?id:null;
}
$("youtube-open").onclick=()=>{$("youtube-error").textContent="";$("youtube-dialog").showModal();};
$("youtube-form").onsubmit=e=>{e.preventDefault();const id=videoIdFromUrl($("youtube-url").value);if(!id){$("youtube-error").textContent="개별 YouTube 영상 링크를 확인해 주세요.";return;}tracks.push({id:++idCounter,type:"youtube",videoId:id,title:$("youtube-title").value.trim()||"YouTube 영상",artist:$("youtube-artist").value.trim(),duration:NaN});e.target.reset();$("youtube-dialog").close();updateList();notify("YouTube 링크를 추가했어요.");};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{if(!job)$(b.dataset.close).close();});
function filename(ext){const name=$("title").value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_").slice(0,100)||"playlist";return name+"."+ext;}
function download(blob,ext){const url=URL.createObjectURL(blob),a=make("a");a.href=url;a.download=filename(ext);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function imageExport(type,ext){draw();canvas.toBlob(blob=>{if(blob){download(blob,ext);notify(ext.toUpperCase()+" 이미지 저장을 시작했어요.");}else $("export-error").textContent="이미지를 저장하지 못했어요.";},type,.95);}
$("png").onclick=()=>imageExport("image/png","png");$("jpg").onclick=()=>imageExport("image/jpeg","jpg");
function videoFormat(){if(!window.MediaRecorder||!MediaRecorder.isTypeSupported)return null;return ["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm","video/mp4;codecs=avc1.42001f,mp4a.40.2","video/mp4"].find(m=>MediaRecorder.isTypeSupported(m))||null;}
function updateExport(){const local=tracks.filter(t=>t.type==="audio"),excluded=tracks.length-local.length,mime=videoFormat();$("export-info").textContent=local.length+"곡 · "+fmt(total())+(excluded?" · YouTube "+excluded+"곡 제외":"")+(mime?" · "+(mime.includes("mp4")?"MP4":"WebM"):" · 브라우저 미지원");$("video").disabled=!local.length||!mime||!canvas.captureStream||!(window.AudioContext||window.webkitAudioContext);}
$("export-open").onclick=()=>{$("export-error").textContent="";updateExport();$("export-dialog").showModal();};
$("export-dialog").addEventListener("cancel",e=>{if(job)e.preventDefault();});
function setLocked(on){
 document.querySelectorAll("#export-dialog button:not(#cancel)").forEach(b=>b.disabled=on);
 $("recording-ui").hidden=!on;
 if(!on)updateExport();
}
$("cancel").onclick=()=>{if(job){job.cancelled=true;if(job.stop)job.stop();$("record-label").textContent="취소하는 중…";}};
$("video").onclick=async()=>{
 if(job)return;
 const local=tracks.filter(t=>t.type==="audio"),mime=videoFormat();if(!local.length||!mime)return;
 const current=job={cancelled:false,stop:null};let ac,stream,recorder,dest,frame=0,timer=0,sources=[];
 setLocked(true);$("export-error").textContent="";$("progress").value=0;$("record-label").textContent="오디오 파일을 준비하는 중…";
 stopPlayback();activeId=null;updatePlayerTitle();updateList();
 try{
  ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();
  const decoded=[];let duration=0;
  for(const t of local){
   if(current.cancelled)return;
   $("record-label").textContent="오디오 준비: "+t.title;
   let buffer;try{buffer=await ac.decodeAudioData(await t.file.arrayBuffer());}catch{throw new Error("오디오를 읽을 수 없어요: "+t.title);}
   decoded.push({t,buffer,start:duration});duration+=buffer.duration;
  }
  if(current.cancelled)return;if(!duration)throw new Error("재생할 오디오가 없어요.");
  if(duration>3600)throw new Error("한 번에 최대 60분까지 저장할 수 있어요.");
  dest=ac.createMediaStreamDestination();draw(decoded[0].t,0,decoded[0].buffer.duration);
  stream=canvas.captureStream(30);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000,audioBitsPerSecond:192000});
  const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const recorded=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||mime}));recorder.onerror=e=>reject(e.error||new Error("영상 녹화에 실패했어요."));});
  current.stop=()=>{sources.forEach(s=>{try{s.stop();}catch{}});if(recorder.state!=="inactive")recorder.stop();};
  recorder.start(1000);const start=ac.currentTime+.16;
  for(const item of decoded){const source=ac.createBufferSource();source.buffer=item.buffer;source.connect(dest);sources.push(source);source.start(start+item.start);}
  const tick=()=>{
   const e=Math.max(0,ac.currentTime-start);
   const item=decoded.findLast(d=>d.start<=e)||decoded[0];draw(item.t,e-item.start,item.buffer.duration);
   $("progress").value=Math.min(100,e/duration*100);$("record-label").textContent=fmt(Math.min(e,duration))+" / "+fmt(duration)+" · 창을 열어 둬 주세요.";
   if(!current.cancelled&&e<duration+.12)frame=requestAnimationFrame(tick);
  };
  tick(); timer=setInterval(()=>{if(ac.currentTime>=start+duration+.12&&recorder.state!=="inactive")recorder.stop();},120);
  const blob=await recorded;if(!current.cancelled){if(!blob.size)throw new Error("저장된 영상이 비어 있어요.");download(blob,(blob.type.includes("mp4")?"mp4":"webm"));notify("동영상 저장을 시작했어요.");}
 }catch(e){if(!current.cancelled)$("export-error").textContent=e.message||"저장에 실패했어요. 다른 브라우저를 사용해 보세요.";}
 finally{cancelAnimationFrame(frame);clearInterval(timer);sources.forEach(s=>{try{s.stop();}catch{}});if(recorder&&recorder.state!=="inactive")recorder.stop();stream?.getTracks().forEach(t=>t.stop());if(ac)await ac.close().catch(()=>{});job=null;setLocked(false);updateList();}
};
rangeLabels();setRatio("16:9");updateList();
