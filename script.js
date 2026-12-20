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
const fontMap={serif:'Georgia, "Times New Roman", serif',sans:'Arial, "Noto Sans KR", sans-serif',mono:'"Courier New", monospace',rounded:'"Arial Rounded MT Bold", "Trebuchet MS", sans-serif',modern:'"Avenir Next", "Helvetica Neue", Arial, sans-serif',classic:'"Palatino Linotype", Palatino, Georgia, serif',display:'Impact, "Arial Black", sans-serif',hand:'"Comic Sans MS", "Bradley Hand", cursive',korean:'"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',kserif:'"AppleMyungjo", "Batang", "Noto Serif KR", serif',custom:'MoodlistCustom, sans-serif'};
let tracks=[],activeId=null,background=null,objectImage=null,customFontData=null,theme="cream",ratio="16:9",idCounter=0,job=null,toastTimer,viewer=false,ytPlayer=null,ytReady=false,ytTime=0,ytPlaying=false,playToken=0;
const controls=["title","subtitle","layout","font","font-size","text-color","align","bg-color","bg-accent","bg-mode","overlay","zoom","fade","fade-color","blur","object-color","object-accent","cd-mode","play-position","play-seconds"];
const fmt = t => Number.isFinite(t)&&t>=0 ? [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,"0")).join(":") : "—";
const trackById=id=>tracks.find(t=>t.id===id);
const total=()=>tracks.filter(t=>t.type==="audio").reduce((n,t)=>n+(t.duration||0),0);
function notify(message){const node=$("toast");node.textContent=message;node.classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("visible"),3500);}
function fitText(text,max){text=String(text||"");if(ctx.measureText(text).width<=max)return text;const chars=Array.from(text);while(chars.length&&ctx.measureText(chars.join("")+"…").width>max)chars.pop();return chars.join("")+"…";}
function rect(x,y,w,h,r,fill,stroke=null,lw=1){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function circle(x,y,r,fill,stroke=null,lw=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function imageCover(c,img,x,y,w,h,zoom=1){const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom;const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}
function picture(img,x,y,w,h,r=0){ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip();ctx.fillStyle="#a1a3a8";ctx.fillRect(x,y,w,h);if(img)imageCover(ctx,img,x,y,w,h);ctx.restore();}
function textLine(text,x,y,size,font,color,align="left",max=Infinity,weight=400){ctx.font=weight+" "+size+"px "+font;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(fitText(text,max),x,y);}
const dotCache=new Map();
function dotText(text,x,y,size,max,ink){
 const scale=Math.max(2,Math.round(size/10)),fw=Math.max(6,Math.floor(size/scale)),w=Math.max(1,Math.floor(max/scale)),h=fw+5,key=[text,fw,w].join("|");let mask=dotCache.get(key);
 if(!mask){const c=document.createElement("canvas");c.width=w;c.height=h;const d=c.getContext("2d");d.font="bold "+fw+"px Courier New, monospace";d.textBaseline="middle";let value=String(text||"");while(value.length&&d.measureText(value).width>w)value=value.slice(0,-1);d.fillStyle="#000";d.fillText(value,0,h/2);mask=d.getImageData(0,0,w,h).data;dotCache.set(key,mask);if(dotCache.size>100)dotCache.delete(dotCache.keys().next().value);}
 ctx.fillStyle=ink;for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){if(mask[(iy*w+ix)*4+3]>105)ctx.fillRect(x+ix*scale,y-h*scale/2+iy*scale,scale*.78,scale*.78);}
}
const bgLayer=document.createElement("canvas"),blurLayer=document.createElement("canvas");
let bgKey="",bgVersion=0;
function paintBackground(w,h){
 const mode=$("bg-mode").value,bg=$("bg-color").value,accent=$("bg-accent").value,fade=$("fade").value,fadeColor=$("fade-color").value,blur=$("blur").value,zoom=$("zoom").value,overlay=$("overlay").value;
 const key=[w,h,mode,bg,accent,fade,fadeColor,blur,zoom,overlay,bgVersion].join("|");
 if(key!==bgKey){
  bgKey=key;bgLayer.width=w;bgLayer.height=h;const b=bgLayer.getContext("2d");b.fillStyle=bg;b.fillRect(0,0,w,h);
  if(mode==="gradient"){const g=b.createLinearGradient(0,0,w,h*.28);g.addColorStop(0,bg);g.addColorStop(1,accent);b.fillStyle=g;b.fillRect(0,0,w,h);}
  if(mode==="image"&&background){b.save();b.beginPath();b.rect(0,0,w,h);b.clip();imageCover(b,background,0,0,w,h,Number(zoom)/100);b.restore();
   if(Number(blur)>0){blurLayer.width=w;blurLayer.height=h;const bc=blurLayer.getContext("2d");bc.filter="blur("+Math.round(Math.min(w,h)*.055*Number(blur)/100)+"px)";imageCover(bc,background,-30,-30,w+60,h+60,Number(zoom)/100);bc.filter="none";bc.globalCompositeOperation="destination-in";const mask=bc.createLinearGradient(0,0,w*.74,0);mask.addColorStop(0,"#000");mask.addColorStop(1,"transparent");bc.fillStyle=mask;bc.fillRect(0,0,w,h);b.drawImage(blurLayer,0,0);}
  }
  const f=b.createLinearGradient(0,0,w*.83,0);const v=Number(fade)/100;f.addColorStop(0,fadeColor+Math.round(v*255).toString(16).padStart(2,"0"));f.addColorStop(.48,fadeColor+Math.round(v*90).toString(16).padStart(2,"0"));f.addColorStop(1,fadeColor+"00");b.fillStyle=f;b.fillRect(0,0,w,h);b.fillStyle="rgba(0,0,0,"+Number(overlay)/100+")";b.fillRect(0,0,w,h);
 }
 ctx.drawImage(bgLayer,0,0);
}
function displayState(t,elapsed,duration){const d=duration??(Number.isFinite(t?.duration)?t.duration:0);let e=elapsed;if(e==null){if(t?.id===activeId&&((t.type==="audio"&&!audio.paused)||(t.type==="youtube"&&ytPlaying)))e=t.type==="audio"?audio.currentTime:ytTime;else e=$("play-seconds").value!==""?Number($("play-seconds").value):d*Number($("play-position").value)/100;}const p=d>0?Math.max(0,Math.min(1,e/d)):Number($("play-position").value)/100;return {d,e:Math.max(0,d>0?Math.min(e,d):e),p};}
function triangle(x,y,s,dir=1,color="#fff"){ctx.beginPath();ctx.moveTo(x-dir*s*.45,y-s*.54);ctx.lineTo(x+dir*s*.48,y);ctx.lineTo(x-dir*s*.45,y+s*.54);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function transport(x,y,s,color,playing){triangle(x-s*1.65,y,s*.55,-1,color);rect(x-s*1.98,y-s*.27,s*.09,s*.54,1,color);if(playing){rect(x-s*.22,y-s*.48,s*.15,s*.96,s*.03,color);rect(x+s*.08,y-s*.48,s*.15,s*.96,s*.03,color);}else triangle(x,y,s,1,color);triangle(x+s*1.65,y,s*.55,1,color);rect(x+s*1.9,y-s*.27,s*.09,s*.54,1,color);}
function drawObject(kind,box,t,state,spin,running){
 const {x,y,w,h}=box,base=$("object-color").value,accent=$("object-accent").value;const s=Math.min(w,h);
 if(kind==="cd"){
  const r=Math.min(w*.57,h*.46),cx=x+w*.43,cy=y+h*.5;
  ctx.save();ctx.shadowColor="#0004";ctx.shadowBlur=s*.055;ctx.shadowOffsetY=s*.028;circle(cx,cy,r,base);ctx.restore();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(spin);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
  if($("cd-mode").value==="gradient"){const g=ctx.createLinearGradient(-r,-r,r,r);g.addColorStop(0,base);g.addColorStop(.5,accent);g.addColorStop(1,base);circle(0,0,r,g);}else circle(0,0,r,base);
  if(objectImage)imageCover(ctx,objectImage,-r,-r,r*2,r*2);
  ctx.globalAlpha=.18;for(let i=1;i<12;i++)circle(0,0,r*(.3+i*.055),null,"#ffffff",r*.003);ctx.globalAlpha=1;
  const shine=ctx.createConicGradient?ctx.createConicGradient(0,0,0):null;
  if(shine){shine.addColorStop(0,"#ffffff00");shine.addColorStop(.16,"#ffffff5a");shine.addColorStop(.27,"#ffffff00");shine.addColorStop(.55,"#ffffff00");shine.addColorStop(.68,"#ffffff48");shine.addColorStop(.78,"#ffffff00");shine.addColorStop(1,"#ffffff00");circle(0,0,r,shine);}
  circle(0,0,r*.99,null,"#ffffff70",r*.009);ctx.restore();
  circle(cx,cy,r*.18,"#d9dde1", "#ffffff80",r*.008);circle(cx,cy,r*.105,"#434650");circle(cx,cy,r*.075,"#c3c8cc");
  return;
 }
 const bw=Math.min(w*.88,h*(kind==="mp3"?.62:.65)),bh=Math.min(h*.91,bw*(kind==="mp3"?1.62:1.49));const bx=x+(w-bw)/2,by=y+(h-bh)/2;
 ctx.save();ctx.shadowColor="#15202c45";ctx.shadowBlur=s*.05;ctx.shadowOffsetY=s*.022;rect(bx,by,bw,bh,bw*.085,base);ctx.restore();
 rect(bx+bw*.018,by+bh*.012,bw*.964,bh*.976,bw*.077,null,"#ffffff35",bw*.003);
 if(kind==="mp3"){
  const sx=bx+bw*.075,sy=by+bh*.072,sw=bw*.85,sh=bh*.43;
  rect(sx-bw*.018,sy-bw*.018,sw+bw*.036,sh+bw*.036,bw*.037,"#20252a");
  if(objectImage)picture(objectImage,sx,sy,sw,sh,bw*.028);else{
   rect(sx,sy,sw,sh,bw*.025,"#a7bba5");const ink="#263a35",pad=sw*.065,mono='"Courier New", monospace';
   textLine("NOW PLAYING",sx+pad,sy+sh*.16,sw*.055,mono,ink,"left",sw*.86,700);
   dotText(t?.title||"NO TRACK",sx+pad,sy+sh*.42,sw*.092,sw*.86,ink);
   dotText(t?.artist||"",sx+pad,sy+sh*.61,sw*.075,sw*.86,ink);
   rect(sx+pad,sy+sh*.83,sw*.87,sh*.025,1,"#51665a");rect(sx+pad,sy+sh*.83,sw*.87*state.p,sh*.025,1,ink);
  }
  const cx=bx+bw*.5,cy=by+bh*.755,r=bw*.32;circle(cx,cy,r,accent,"#ffffff60",bw*.004);circle(cx,cy,r*.39,base,"#0003",bw*.004);textLine("MENU",cx,cy-r*.69,r*.14,"Arial, sans-serif","#242a33","center",r,700);triangle(cx,cy+r*.64,r*.19,1,"#242a33");triangle(cx-r*.67,cy,r*.16,-1,"#242a33");triangle(cx+r*.67,cy,r*.16,1,"#242a33");rect(cx-r*.09,cy-r*.09,r*.18,r*.18,2,"#ffffff75");
 }else{
  const inner=bw*.077, ax=bx+inner,ay=by+bh*.055,aw=bw-inner*2;
  picture(objectImage||t?.cover,ax,ay,aw,aw,bw*.045);
  const f="#fff", muted="#e0e4eb";textLine(t?.title||"Select a track",ax,ay+aw+bh*.055,bw*.062,fontMap.sans,f,"left",aw,700);textLine(t?.artist||"",ax,ay+aw+bh*.105,bw*.045,fontMap.sans,muted,"left",aw);
  const barY=by+bh*.77;rect(ax,barY,aw,bw*.012,bw*.006,"#ffffff50");rect(ax,barY,aw*state.p,bw*.012,bw*.006,accent);circle(ax+aw*state.p,barY+bw*.006,bw*.017,f);
  textLine(fmt(state.e),ax,barY+bh*.036,bw*.041,fontMap.sans,muted);textLine(fmt(state.d||NaN),ax+aw,barY+bh*.036,bw*.041,fontMap.sans,muted,"right");
  transport(bx+bw/2,by+bh*.91,bw*.085,f,running);
 }
}
function draw(playing=null,elapsed=null,duration=null,animationTime=null){
 const w=canvas.width,h=canvas.height,s=Math.min(w,h),narrow=w/h<.8;
 paintBackground(w,h);
 const t=playing||trackById(activeId)||tracks[0],state=displayState(t,elapsed,duration),running=animationTime!==null||(!audio.hidden&&!audio.paused)||ytPlaying;
 const kind=$("layout").value, color=$("text-color").value,font=fontMap[$("font").value]||fontMap.sans;
 const obj={x:w*.022,y:h*.06,w:w*.37,h:h*.88};
 drawObject(kind,obj,t,state,(animationTime??state.e)*.74,running);
 const left=w*.425,right=w*.955,avail=right-left,top=h*(narrow?.13:.14),align=$("align").value,tx=align==="right"?right:align==="center"?(left+right)/2:left;
 let ts=Math.min(h*.095,avail*.14)*Number($("font-size").value)/100;const title=$("title").value.trim()||"Untitled playlist";
 ctx.font="700 "+ts+"px "+font;while(ctx.measureText(title).width>avail&&ts>s*.027){ts*=.94;ctx.font="700 "+ts+"px "+font;}
 textLine(title,tx,top,ts,font,color,align,avail,700);
 const sub=$("subtitle").value.trim();if(sub)textLine(sub,tx,top+ts*.86,Math.min(s*.027,avail*.055),font,color,align,avail);
 const y0=top+ts*.7+(sub?ts*.63:0)+h*.05,bottom=h*.91,rowMin=Math.max(s*.058,avail*.087),rowMax=Math.min(s*.115,avail*.147);
 const maxRows=Math.max(1,Math.floor((bottom-y0)/rowMin)),omitted=tracks.length>maxRows,visible=tracks.slice(0,Math.max(1,maxRows-(omitted&&maxRows>1?1:0))),rows=visible.length+(omitted?1:0);
 const row=Math.max(1,Math.min(rowMax,(bottom-y0)/Math.max(1,rows))),coverSize=row*.76;
 if(!tracks.length){textLine("곡을 추가해 주세요",left,y0+row*.5,Math.min(s*.035,avail*.055),font,color,"left",avail);}
 for(let i=0;i<visible.length;i++){
  const it=visible[i],cy=y0+row*(i+.5),titleX=left+coverSize+row*.20,ds=Math.min(row*.29,avail*.054),dt=Math.min(row*.36,avail*.063),durationW=Math.max(avail*.16,ds*3.4);
  if(t?.id===it.id && running){ctx.save();ctx.globalAlpha=.11;rect(left-row*.09,cy-row*.46,avail+row*.14,row*.92,row*.09,color);ctx.restore();}
  picture(it.cover,left,cy-coverSize/2,coverSize,coverSize,coverSize*.07);
  textLine(it.title||"Untitled",titleX,cy-row*.13,dt,font,color,"left",Math.max(1,right-durationW-titleX-row*.12),650);
  ctx.globalAlpha=.75;textLine(it.artist||"",titleX,cy+row*.21,ds,font,color,"left",Math.max(1,right-durationW-titleX-row*.12));ctx.globalAlpha=1;
  textLine(fmt(it.duration),right,cy,ds,font,color,"right",durationW);
 }
 if(omitted)textLine("+ "+(tracks.length-visible.length)+"곡",left,y0+row*(visible.length+.5),Math.min(row*.3,avail*.05),font,color,"left",avail);
}
function redraw(){if(!job)draw();}
function setRatio(next){if(!sizes[next])return;ratio=next;[canvas.width,canvas.height]=sizes[ratio];$("dimensions").textContent=canvas.width+" × "+canvas.height;document.querySelectorAll("[data-ratio]").forEach(b=>{b.classList.toggle("selected",b.dataset.ratio===ratio);b.setAttribute("aria-pressed",String(b.dataset.ratio===ratio));});redraw();}
function setTheme(next){theme=next;const t=themes[next];$("bg-color").value=t.bg;$("bg-accent").value=t.accent;$("bg-mode").value="gradient";$("text-color").value=t.text;$("overlay").value=t.overlay;document.querySelectorAll("[data-theme]").forEach(b=>b.classList.toggle("selected",b.dataset.theme===next));rangeLabels();redraw();}
function rangeLabels(){for(const id of ["font-size","overlay","zoom","fade","blur","play-position"])$(id+"-label").textContent=$(id).value+"%";$("cd-settings").hidden=$("layout").value!=="cd";$("player-settings").hidden=$("layout").value!=="player";}
controls.forEach(id=>$(id).addEventListener("input",()=>{rangeLabels();redraw();}));
$("ratio-buttons").addEventListener("click",e=>{const b=e.target.closest("[data-ratio]");if(b)setRatio(b.dataset.ratio);});
$("themes").addEventListener("click",e=>{const b=e.target.closest("[data-theme]");if(b)setTheme(b.dataset.theme);});
async function toImage(data){const img=new Image();if(!data.startsWith("data:")&&!data.startsWith("blob:"))img.crossOrigin="anonymous";img.src=data;await img.decode();const c=document.createElement("canvas");c.width=c.height=1;c.getContext("2d").drawImage(img,0,0,1,1);c.toDataURL();return img;}
async function fileImage(file,max=1600){const url=URL.createObjectURL(file);try{const img=await toImage(url),c=document.createElement("canvas"),k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));c.getContext("2d").drawImage(img,0,0,c.width,c.height);const data=c.toDataURL("image/webp",.88);return {img:await toImage(data),data};}finally{URL.revokeObjectURL(url);}}
let backgroundData=null,objectData=null;
for(const [id,isBg] of [["image-input",true],["object-input",false]])$(id).onchange=async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{const result=await fileImage(file,isBg?2000:1200);if(isBg){background=result.img;backgroundData=result.data;bgVersion++;$("bg-mode").value="image";}else{objectImage=result.img;objectData=result.data;}redraw();notify("이미지를 적용했어요.");}catch{notify("이미지를 읽지 못했어요.");}};
$("remove-image").onclick=()=>{background=null;backgroundData=null;bgVersion++;$("bg-mode").value="gradient";redraw();};$("remove-object").onclick=()=>{objectImage=null;objectData=null;redraw();};
function readData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});}
async function loadFont(data){const font=new FontFace("MoodlistCustom", "url("+data+")");await font.load();document.fonts.add(font);customFontData=data;$("font").value="custom";redraw();}
$("font-input").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>8e6)throw Error("글꼴은 8MB 이하만 지원합니다.");await loadFont(await readData(f));$("font-note").textContent=f.name;}catch(err){notify(err.message||"글꼴을 불러오지 못했어요.");}};
async function autoCover(t){if(t.type!=="youtube"||t.coverData)return;try{const im=await toImage("https://i.ytimg.com/vi/"+t.videoId+"/hqdefault.jpg");if(!t.coverData&&trackById(t.id)){t.cover=im;updateList();}}catch{/* CORS 차단 시 회색 */}}
function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function iconButton(text,label,action){const b=make("button","icon-btn",text);b.type="button";b.title=label;b.setAttribute("aria-label",label);b.onclick=action;return b;}
function updateList(){
 $("track-count").textContent=tracks.length+"곡";$("total-time").textContent=fmt(tracks.reduce((n,t)=>n+(t.duration||0),0));
 $("prev").disabled=tracks.length===0;$("play-next").disabled=tracks.length===0;
 const list=$("track-list");list.replaceChildren();
 if(!tracks.length){const empty=make("div","empty","아직 추가된 곡이 없어요.");list.append(empty);}
 tracks.forEach((t,i)=>{
  const row=make("div","track"+(t.id===activeId?" active":""));
  const head=make("div","track-head"),cover=make("img","track-art");cover.alt="";if(t.cover)cover.src=t.cover.src;else if(t.type==="youtube"&&!t.coverData){cover.src="https://i.ytimg.com/vi/"+t.videoId+"/hqdefault.jpg";cover.onerror=()=>{cover.onerror=null;cover.src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";};}else cover.src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const play=make("button","track-play",t.id===activeId?"♫":"▶");play.title="곡 재생";play.setAttribute("aria-label",t.title+" 재생");play.onclick=()=>playTrack(t.id,true);
  const meta=make("div","track-meta",String(i+1).padStart(2,"0")+" · "+fmt(t.duration)+(t.type==="youtube"?" · YT":""));
  if(viewer){const txt=make("div","track-meta");txt.append(make("div","track-name",t.title),make("div","track-sub",t.artist+" "+fmt(t.duration)));head.append(play,cover,txt);row.append(head);list.append(row);return;}
  const actions=make("div","track-actions");
  const up=iconButton("↑","위로 이동",()=>move(i,-1)),down=iconButton("↓","아래로 이동",()=>move(i,1));up.disabled=i===0;down.disabled=i===tracks.length-1;
  actions.append(up,down,iconButton("×","곡 삭제",()=>removeTrack(t.id)));head.append(play,meta,actions);
  const name=make("input"),artist=make("input");name.value=t.title;artist.value=t.artist;name.placeholder="곡 제목";artist.placeholder="아티스트";name.maxLength=160;artist.maxLength=120;name.setAttribute("aria-label","곡 "+(i+1)+" 제목");artist.setAttribute("aria-label","곡 "+(i+1)+" 아티스트");
  name.oninput=()=>{t.title=name.value;updatePlayerTitle();redraw();};artist.oninput=()=>{t.artist=artist.value;updatePlayerTitle();redraw();};
  const artRow=make("div","track-cover-row"),artInput=make("input");artInput.type="file";artInput.accept="image/*";artInput.hidden=true;const artButton=make("button","button","앨범 커버");artButton.onclick=()=>artInput.click();artInput.onchange=async()=>{const f=artInput.files[0];if(!f)return;try{const r=await fileImage(f,640);t.cover=r.img;t.coverData=r.data;updateList();}catch{notify("커버를 읽지 못했어요.");}};
  const clear=iconButton("×","앨범 커버 초기화",()=>{t.cover=null;t.coverData=null;updateList();autoCover(t);});
  artRow.append(cover,artButton,artInput,clear);row.append(head,name,artist,artRow);
  if(t.type==="youtube"){const l=make("label","track-duration","길이(초)");const d=make("input");d.type="number";d.min="0";d.max="86400";d.placeholder="자동";d.value=Number.isFinite(t.duration)?t.duration.toFixed(0):"";d.onchange=()=>{t.duration=d.value===""?NaN:Math.max(0,Math.min(86400,Number(d.value)));updateList();};l.append(d);row.append(l);}
  list.append(row);
 });
 redraw();
}
function move(i,delta){const j=i+delta;if(j<0||j>=tracks.length)return;[tracks[i],tracks[j]]=[tracks[j],tracks[i]];updateList();}
function removeTrack(id){const t=trackById(id);if(!t)return;if(activeId===id){stopPlayback();activeId=null;updatePlayerTitle();}tracks=tracks.filter(t=>t.id!==id);if(t.url)URL.revokeObjectURL(t.url);updateList();}
function stopPlayback(){playToken++;ytReady=false;ytPlaying=false;ytTime=0;if(ytPlayer){try{ytPlayer.destroy();}catch{}ytPlayer=null;}audio.pause();audio.removeAttribute("src");audio.load();audio.hidden=true;yt.replaceChildren();}
function updatePlayerTitle(){const t=trackById(activeId);$("player-title").textContent=t?(t.title||"Untitled")+(t.artist?" · "+t.artist:""):"재생할 곡을 선택하세요.";}
let apiPromise=null;
function getYT(){if(window.YT?.Player)return Promise.resolve();if(apiPromise)return apiPromise;apiPromise=new Promise((resolve,reject)=>{const script=make("script");script.src="https://www.youtube.com/iframe_api";window.onYouTubeIframeAPIReady=resolve;script.onerror=reject;document.head.append(script);setTimeout(()=>reject(Error("API timeout")),10000);}).catch(e=>{apiPromise=null;throw e;});return apiPromise;}
function updateYT(t){if(!ytReady||!ytPlayer||activeId!==t.id)return;try{const d=ytPlayer.getDuration();ytTime=ytPlayer.getCurrentTime()||0;if(d>0&&Math.abs((t.duration||0)-d)>.5){t.duration=d;updateList();}}catch{}}
function playTrack(id,autoplay=false){
 const t=trackById(id);if(!t)return;stopPlayback();activeId=id;const token=playToken;updatePlayerTitle();
 if(t.type==="audio"){audio.src=t.url;audio.hidden=false;if(autoplay)audio.play().catch(()=>notify("재생 버튼을 눌러 주세요."));}
 else{
  const frame=make("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+t.videoId+"?autoplay="+(autoplay?"1":"0")+"&rel=0&enablejsapi=1"+(location.protocol.startsWith("http")?"&origin="+encodeURIComponent(location.origin):"");frame.title="YouTube: "+t.title;frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";yt.append(frame);const link=make("a","button","YouTube에서 열기");link.href="https://www.youtube.com/watch?v="+t.videoId;link.target="_blank";link.rel="noopener noreferrer";yt.append(link);
  getYT().then(()=>{if(token!==playToken)return;ytPlayer=new YT.Player(frame,{events:{onReady:()=>{if(token!==playToken)return;ytReady=true;updateYT(t);},onStateChange:e=>{if(token!==playToken)return;ytPlaying=e.data===1;updateYT(t);if(e.data===0&&tracks.indexOf(t)<tracks.length-1)step(1);},onError:()=>notify("영상 재생이 제한되어 있을 수 있어요. YouTube에서 열어 주세요.")}});}).catch(()=>{if(token===playToken)notify("영상 길이 자동 확인이 제한됩니다. 직접 입력할 수 있어요.");});
 }
 updateList();
}
setInterval(()=>{if(ytReady&&ytPlayer){const t=trackById(activeId);if(t?.type==="youtube")updateYT(t);}},700);
let lastFrame=0;function animate(now){if(!job&&now-lastFrame>=42&&((!audio.hidden&&!audio.paused)||ytPlaying)){lastFrame=now;draw(null,ytPlaying?ytTime:null,null,ytPlaying?now/1000:audio.currentTime);}requestAnimationFrame(animate);}requestAnimationFrame(animate);
audio.addEventListener("pause",redraw);audio.addEventListener("play",redraw);
function step(delta){if(!tracks.length)return;const i=tracks.findIndex(t=>t.id===activeId);const j=i<0?0:i+delta;if(j<0||j>=tracks.length){notify("목록의 끝이에요.");return;}playTrack(tracks[j].id,true);}
$("prev").onclick=()=>step(-1);$("play-next").onclick=()=>step(1);audio.addEventListener("ended",()=>{const i=tracks.findIndex(t=>t.id===activeId);if(i<tracks.length-1)step(1);});audio.addEventListener("timeupdate",redraw);
$("audio-input").addEventListener("change",e=>{
 const files=Array.from(e.target.files);e.target.value="";
 for(const file of files){
  const t={id:++idCounter,type:"audio",title:file.name.replace(/\.[^.]+$/,""),artist:"",file,url:URL.createObjectURL(file),duration:NaN};
  tracks.push(t);const probe=new Audio();probe.preload="metadata";probe.onloadedmetadata=()=>{t.duration=probe.duration;probe.removeAttribute("src");probe.load();if(trackById(t.id)){$("total-time").textContent=fmt(tracks.reduce((n,x)=>n+(x.duration||0),0));const row=$("track-list").children[tracks.indexOf(t)];if(row)row.querySelector(".track-meta").textContent=String(tracks.indexOf(t)+1).padStart(2,"0")+" · "+fmt(t.duration);redraw();}};probe.onerror=()=>{notify(file.name+" : 오디오 형식을 확인해 주세요.");};probe.src=t.url;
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
$("youtube-form").onsubmit=e=>{e.preventDefault();const id=videoIdFromUrl($("youtube-url").value);if(!id){$("youtube-error").textContent="개별 YouTube 영상 링크를 확인해 주세요.";return;}const t={id:++idCounter,type:"youtube",videoId:id,title:$("youtube-title").value.trim()||"YouTube 영상",artist:$("youtube-artist").value.trim(),duration:$("youtube-duration").value===""?NaN:Number($("youtube-duration").value)};tracks.push(t);autoCover(t);e.target.reset();$("youtube-dialog").close();updateList();notify("YouTube 링크를 추가했어요.");};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{if(!job)$(b.dataset.close).close();});
function filename(ext){const name=$("title").value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_").slice(0,100)||"playlist";return name+"."+ext;}
function download(blob,ext){const url=URL.createObjectURL(blob),a=make("a");a.href=url;a.download=filename(ext);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function imageExport(type,ext){const t=trackById(activeId)||tracks[0],d=Number.isFinite(t?.duration)?t.duration:0,e=$("play-seconds").value!==""?Number($("play-seconds").value):d*Number($("play-position").value)/100;draw(t,e,d);canvas.toBlob(blob=>{if(blob){download(blob,ext);notify(ext.toUpperCase()+" 이미지 저장을 시작했어요.");}else $("export-error").textContent="이미지를 저장하지 못했어요.";},type,.95);}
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
   const item=decoded.findLast(d=>d.start<=e)||decoded[0];draw(item.t,e-item.start,item.buffer.duration,e);
   $("progress").value=Math.min(100,e/duration*100);$("record-label").textContent=fmt(Math.min(e,duration))+" / "+fmt(duration)+" · 창을 열어 둬 주세요.";
   if(!current.cancelled&&e<duration+.12)frame=requestAnimationFrame(tick);
  };
  tick(); timer=setInterval(()=>{if(ac.currentTime>=start+duration+.12&&recorder.state!=="inactive")recorder.stop();},120);
  const blob=await recorded;if(!current.cancelled){if(!blob.size)throw new Error("저장된 영상이 비어 있어요.");download(blob,(blob.type.includes("mp4")?"mp4":"webm"));notify("동영상 저장을 시작했어요.");}
 }catch(e){if(!current.cancelled)$("export-error").textContent=e.message||"저장에 실패했어요. 다른 브라우저를 사용해 보세요.";}
 finally{cancelAnimationFrame(frame);clearInterval(timer);sources.forEach(s=>{try{s.stop();}catch{}});if(recorder&&recorder.state!=="inactive")recorder.stop();stream?.getTracks().forEach(t=>t.stop());if(ac)await ac.close().catch(()=>{});job=null;setLocked(false);updateList();}
};

function getConfig(){return Object.fromEntries(controls.map(id=>[id,$(id).value]));}
function snapshot(){return {version:2,ratio,theme,settings:getConfig(),background:backgroundData,object:objectData,font:customFontData,tracks:tracks.map(t=>({type:t.type,title:t.title,artist:t.artist,duration:Number.isFinite(t.duration)?t.duration:null,videoId:t.videoId,cover:t.coverData||null}))};}
function getShareBase(){if(!location.protocol.startsWith("http"))throw Error("GitHub Pages에 배포한 사이트에서 공유 기능을 사용해 주세요.");const u=new URL(location.href);u.search="";u.hash="";return u;}
function encodeState(value){const bytes=new TextEncoder().encode(JSON.stringify(value));let bin="";for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function decodeState(encoded){let v=encoded.replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(v),c=>c.charCodeAt(0))));}
function showShare(url,message){$("share-output-wrap").hidden=false;$("share-output").value=url;$("share-message").textContent=message;}
$("share-open").onclick=()=>{$("share-message").textContent="";$("share-output-wrap").hidden=true;$("rights-check").checked=false;$("share-dialog").showModal();};
$("quick-share").onclick=()=>{try{if(!tracks.length)throw Error("먼저 곡을 추가해 주세요.");const u=getShareBase(),data=snapshot();if(tracks.some(t=>t.type==="audio"))throw Error("오디오 파일이 포함되어 있어요. 전체 공유를 사용하세요.");if(backgroundData||objectData||customFontData||tracks.some(t=>t.coverData))throw Error("직접 올린 파일이 포함되어 있어요. 전체 공유를 사용하세요.");u.hash="view="+encodeState(data);if(u.href.length>12000)throw Error("링크가 너무 길어요. 전체 공유를 사용하세요.");showShare(u.href,"링크를 복사하여 공유하세요.");}catch(e){$("share-message").textContent=e.message;}};
$("full-share").onclick=async()=>{const btn=$("full-share");try{
 if(!tracks.length)throw Error("먼저 곡을 추가해 주세요.");if(!$("rights-check").checked)throw Error("파일 공개 권한을 확인해 주세요.");const u=getShareBase();btn.disabled=true;const data=snapshot();
 for(let i=0;i<tracks.length;i++){const t=tracks[i];if(t.type==="audio"){if(!t.file)throw Error("원본 오디오를 읽을 수 없어요.");if(t.file.size>17e6)throw Error("GitHub 웹 업로드용 오디오 파일은 17MB 이하로 준비해 주세요.");data.tracks[i].audio=await readData(t.file);}}
 const blob=new Blob([JSON.stringify(data)],{type:"application/json"});if(blob.size>24e6)throw Error("공유 파일이 24MB를 초과해요. 곡 수나 파일 크기를 줄여 주세요.");
 const name="playlist-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8)+".json",link=make("a"),obj=URL.createObjectURL(blob);link.href=obj;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(obj),60000);u.searchParams.set("view",name);showShare(u.href,"다운로드된 "+name+" 파일을 GitHub 저장소의 루트에 업로드하고 배포가 끝나면 링크를 공유하세요.");
 }catch(e){$("share-message").textContent=e.message||"공유 파일 생성에 실패했어요.";}finally{btn.disabled=false;}};
$("share-copy").onclick=async()=>{try{await navigator.clipboard.writeText($("share-output").value);notify("주소를 복사했어요.");}catch{$("share-output").select();notify("선택된 주소를 직접 복사해 주세요.");}};
function safeData(data,kind){return typeof data==="string"&&data.length<34e6&&new RegExp("^data:"+kind,"i").test(data);}
async function restorePlaylist(d){
 if(!d||d.version!==2||!Array.isArray(d.tracks)||d.tracks.length>500||!d.settings||typeof d.settings!=="object")throw Error("지원하지 않는 공유 파일입니다.");
 viewer=true;document.body.classList.add("viewer");audio.setAttribute("controlslist","nodownload");$("preview-heading").textContent="공유 플레이리스트";$("preview-description").textContent="곡을 선택하여 재생하세요.";
 for(const id of controls){let v=d.settings[id];if(typeof v!=="string")continue;const el=$(id);if(el.tagName==="SELECT"&&!Array.from(el.options).some(o=>o.value===v))continue;el.value=v.slice(0,256);}
 if(sizes[d.ratio])setRatio(d.ratio);rangeLabels();
 if(safeData(d.background,"image/(webp|png|jpeg);base64,")){try{background=await toImage(d.background);backgroundData=d.background;bgVersion++;}catch{}}
 if(safeData(d.object,"image/(webp|png|jpeg);base64,")){try{objectImage=await toImage(d.object);objectData=d.object;}catch{}}
 if(safeData(d.font,"(?:font/[^,;]+|application/[^,;]+);base64,")&&/^data:[a-z0-9.\/+_-]+;base64,[a-z0-9+/=]+$/i.test(d.font)){try{const selected=$("font").value;await loadFont(d.font);$("font").value=selected;}catch{}}
 for(const item of d.tracks){if(!item||!["audio","youtube"].includes(item.type))continue;const t={id:++idCounter,type:item.type,title:String(item.title||"Untitled").slice(0,160),artist:String(item.artist||"").slice(0,120),duration:typeof item.duration==="number"&&item.duration>=0?item.duration:NaN};
  if(t.type==="youtube"){if(!/^[\w-]{11}$/.test(item.videoId||""))continue;t.videoId=item.videoId;}
  else{if(!safeData(item.audio,"(?:audio/[^,;]+|application/octet-stream);base64,"))continue;try{const res=await fetch(item.audio),blob=await res.blob();t.file=blob;t.url=URL.createObjectURL(blob);}catch{continue;}}
  if(safeData(item.cover,"image/(webp|png|jpeg);base64,")){try{t.cover=await toImage(item.cover);t.coverData=item.cover;}catch{}}
  tracks.push(t);if(!t.cover)autoCover(t);
 }
 updateList();document.title=($("title").value||"Playlist")+" — moodlist";
}
async function initShared(){const frag=location.hash.startsWith("#view=")?location.hash.slice(6):null;const file=new URLSearchParams(location.search).get("view");if(!frag&&!file)return;
 document.body.classList.add("viewer");viewer=true;$("preview-heading").textContent="플레이리스트 불러오는 중";
 try{if(frag){if(frag.length>12000)throw Error("공유 링크가 너무 길어요.");await restorePlaylist(decodeState(frag));}else{if(!/^playlist-[a-z0-9]+-[a-z0-9]+\.json$/.test(file))throw Error("공유 파일 이름을 확인해 주세요.");const res=await fetch("./"+file);if(!res.ok)throw Error("공유 파일을 찾지 못했어요. GitHub 배포가 끝났는지 확인해 주세요.");const raw=await res.text();if(raw.length>24e6)throw Error("공유 파일이 너무 커요.");await restorePlaylist(JSON.parse(raw));}}catch(e){$("preview-heading").textContent="플레이리스트를 불러올 수 없어요";$("preview-description").textContent=e.message;notify(e.message);}
}
rangeLabels();setRatio("16:9");updateList();initShared();
