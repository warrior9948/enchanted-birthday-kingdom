
(() => {
"use strict";

const $ = (s, r=document) => r.querySelector(s);
const $$ = (s,r=document) => [...r.querySelectorAll(s)];

const DB_NAME="EnchantedBirthdayDB";
const STORE="media";
const CONFIG_KEY="enchantedBirthdayConfig";

const defaults={
 name:"Someone Wonderful",
 sender:"Someone who cares",
 date:"",
 age:"",
 opening:"Some moments are too beautiful to be ordinary.",
 greeting:"Today, the universe has another reason to celebrate.",
 cake:"May every wish find its way to you.",
 treasure:"You make the world brighter simply by being in it. Keep shining, always. ✨",
 final:"May your dreams shine brighter than the stars, and may every tomorrow be more beautiful than yesterday.",
 letter:"Today is a reminder of how wonderfully special you are. I hope this new chapter brings you laughter that lasts, dreams that grow, and moments you will want to keep forever. Never stop being the beautiful soul that you are. Happy birthday! ❤️",
 letterTo:"Dear friend,",
 balloons:[
  "You make ordinary days feel magical. ✨",
  "May your smile never run out of reasons. 💗",
  "You deserve all the lovely things life can offer.",
  "Keep dreaming bigger than the sky. 🌙",
  "A little reminder: you are appreciated.",
  "May today sparkle as much as you do! 🌷",
  "Here's to new adventures and beautiful memories.",
  "Your kindness makes a difference.",
  "May every candle bring a new hope.",
  "Stay wonderfully, unmistakably you. ❤️"
 ],
 jar:[
  "Remember the little things; they become the big things.",
  "Some memories deserve their own constellation.",
  "The best moments are the ones shared.",
  "May your next chapter be your favourite yet."
 ],
 wishes:[
  "May your hopes find their wings.",
  "May joy always know your address.",
  "May courage meet every dream.",
  "May the universe surprise you kindly."
 ],
 trackTitle:"A song for you",
 trackArtist:"Your chosen soundtrack",
 theme:"midnight",
 accent:"#d9a7ef",
 intensity:1,
 particles:true,
 soundEffects:true,
 musicEnabled:true,
 password:"magic123"
};

let config=loadConfig();
let photos=[];
let tracks=[];
let currentTrack=0;
let sceneIndex=0;
let slideTimer=null;
let unlocked=false;
let audioObjectUrls=[];

const sceneNames=$$(".scene").map(s=>s.dataset.title);

function loadConfig(){
 try{
  return {...defaults,...JSON.parse(localStorage.getItem(CONFIG_KEY)||"{}")};
 }catch{
  return {...defaults};
 }
}

function saveConfig(){
 localStorage.setItem(CONFIG_KEY,JSON.stringify(config));
 $("#save-status").textContent="Saved in this browser ✓";
 renderAll();
}

function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB_NAME,1);

  req.onupgradeneeded=()=>{
   if(!req.result.objectStoreNames.contains(STORE)){
    req.result.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});
   }
  };

  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}

async function db(action,data){
 const d=await openDB();

 return new Promise((resolve,reject)=>{
  const tx=d.transaction(STORE,action==="getAll"?"readonly":"readwrite");
  const st=tx.objectStore(STORE);

  let req;

  if(action==="add") req=st.add(data);
  if(action==="getAll") req=st.getAll();
  if(action==="delete") req=st.delete(data);
  if(action==="put") req=st.put(data);

  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}

async function loadMedia(){
 try{
  const all=await db("getAll");
  photos=all.filter(x=>x.kind==="photo");
  tracks=all.filter(x=>x.kind==="audio");
 }catch(e){
  console.warn("Local media storage unavailable",e);
 }

 renderGallery();
 renderManagers();
 renderBalloonField();
 renderJar();
 renderMusicTrack();
}

function lineArray(v){
 return Array.isArray(v)
  ?v
  :String(v||"").split("\n").map(x=>x.trim()).filter(Boolean);
}

function applyTheme(){
 document.documentElement.style.setProperty("--accent",config.accent||defaults.accent);
 document.body.dataset.theme=config.theme;

 const themes={
  midnight:["#100b20","#1d1232"],
  rose:["#1d1020","#3b1c36"],
  aurora:["#081b28","#173849"]
 };

 const t=themes[config.theme]||themes.midnight;

 document.body.style.background=
  `radial-gradient(ellipse at 50% 10%,${t[1]} 0%,${t[0]} 55%,#080713 100%)`;

 document.documentElement.style.setProperty("--particle-opacity",config.intensity);
}

function renderAll(){
 applyTheme();

 $("#opening-text").textContent=config.opening;
 $("#birthday-name").textContent=config.name;
 $("#birthday-greeting").textContent=config.greeting;
 $("#cake-message").textContent=config.cake;
 $("#final-message").textContent=config.final;
 $("#final-name").textContent=config.name;
 $("#letter-to").textContent=config.letterTo||"Dear friend,";
 $("#letter-body").textContent=config.letter;
 $("#letter-sender").textContent=config.sender;
 $("#track-title").textContent=config.trackTitle;
 $("#track-artist").textContent=config.trackArtist;

 renderGallery();
 renderBalloonField();
 renderJar();
 renderStarWishes();
}

function setScene(n){
 sceneIndex=Math.max(0,Math.min(10,n));

 $$(".scene").forEach((s,i)=>{
  s.classList.toggle("active",i===sceneIndex);
 });

 $("#scene-count").textContent=
  String(sceneIndex+1).padStart(2,"0")+" / 11";

 $("#scene-name").textContent=sceneNames[sceneIndex];

 $("#journey-progress").style.width=
  ((sceneIndex+1)/11*100)+"%";

 $("#prev-scene").disabled=sceneIndex===0;

 $("#next-scene").textContent=
  sceneIndex===10?"Back to start ↺":"Next →";

 $$(".nav-item").forEach((b,i)=>{
  b.classList.toggle("active",i===sceneIndex);
 });

 $("#journey-nav").classList.remove("open");

 window.scrollTo({top:0,behavior:"smooth"});

 if(sceneIndex===1) burst(80);
 if(sceneIndex===10) burst(150);
}

function burst(count=35){
 if(!config.particles)return;

 const c=$("#particles");
 const ctx=c.getContext("2d");

 const w=c.width=innerWidth*devicePixelRatio;
 const h=c.height=innerHeight*devicePixelRatio;

 c.style.width=innerWidth+"px";
 c.style.height=innerHeight+"px";

 const bits=Array.from({length:count},()=>({
  x:w*.5,
  y:h*.48,
  vx:(Math.random()-.5)*9,
  vy:(Math.random()-.8)*9,
  life:50+Math.random()*40,
  size:1+Math.random()*3,
  hue:Math.random()*60+275
 }));

 let frame=0;

 function draw(){
  ctx.clearRect(0,0,w,h);

  bits.forEach(p=>{
   p.x+=p.vx*devicePixelRatio;
   p.y+=p.vy*devicePixelRatio;
   p.vy+=.07*devicePixelRatio;
   p.life--;

   ctx.fillStyle=
    `hsla(${p.hue},85%,75%,${Math.max(0,p.life/80)})`;

   ctx.beginPath();
   ctx.arc(p.x,p.y,p.size*devicePixelRatio,0,Math.PI*2);
   ctx.fill();
  });

  if(++frame<90){
   requestAnimationFrame(draw);
  }else{
   ctx.clearRect(0,0,w,h);
  }
 }

 draw();
}

function makeNav(){
 sceneNames.forEach((n,i)=>{
  const b=document.createElement("button");

  b.className="nav-item";
  b.textContent=String(i+1).padStart(2,"0")+"  "+n;
  b.onclick=()=>setScene(i);

  $("#nav-items").append(b);
 });
}

function renderGallery(){
 const box=$("#memory-gallery");
 box.innerHTML="";

 if(!photos.length){
  box.innerHTML=
   '<div class="empty-memory">Your memory gallery is waiting for its first photograph.<br><small>Open ⚙ Customize → Photos to add your moments.</small></div>';
  return;
 }

 photos.forEach((p,i)=>{
  const card=document.createElement("article");
  card.className="polaroid";
  card.style.setProperty("--tilt",`${(i%3-1)*2}deg`);

  const img=document.createElement("img");
  img.src=URL.createObjectURL(p.blob);
  audioObjectUrls.push(img.src);
  img.alt=p.caption||"Birthday memory";

  const cap=document.createElement("p");
  cap.textContent=p.caption||"A lovely memory";

  const date=document.createElement("small");
  date.textContent=p.date||"";

  card.append(img,cap,date);

  card.onclick=()=>{
   const lb=$("#lightbox");
   $("#lightbox-image").src=img.src;
   $("#lightbox-caption").textContent=
    cap.textContent+(p.date?" · "+p.date:"");
   lb.classList.add("open");
  };

  box.append(card);
 });
}

async function renderManagers(){
 const pm=$("#photo-manager");
 const mm=$("#music-manager");

 if(!pm)return;

 pm.innerHTML="";

 photos.forEach(p=>{
  const item=document.createElement("div");
  item.className="manager-item";

  const im=document.createElement("img");
  im.src=URL.createObjectURL(p.blob);

  const cap=document.createElement("input");
  cap.value=p.caption||"";
  cap.placeholder="Caption";

  cap.onchange=async()=>{
   p.caption=cap.value;
   await db("put",p);
   renderGallery();
  };

  const date=document.createElement("input");
  date.type="date";
  date.value=p.date||"";

  date.onchange=async()=>{
   p.date=date.value;
   await db("put",p);
   renderGallery();
  };

  const del=document.createElement("button");
  del.textContent="×";

  del.onclick=async()=>{
   await db("delete",p.id);
   await loadMedia();
  };

  item.append(im,cap,date,del);
  pm.append(item);
 });

 mm.innerHTML="";

 tracks.forEach((t,i)=>{
  const item=document.createElement("div");
  item.className="manager-item";

  const label=document.createElement("span");
  label.textContent=t.name;
  label.style.flex="1";

  const title=document.createElement("input");
  title.value=t.title||t.name;
  title.placeholder="Track title";

  title.onchange=async()=>{
   t.title=title.value;
   await db("put",t);
   renderMusicTrack();
  };

  const del=document.createElement("button");
  del.textContent="×";

  del.onclick=async()=>{
   await db("delete",t.id);
   await loadMedia();
  };

  item.append(label,title,del);
  mm.append(item);
 });
}

function renderBalloonField(){
 const field=$("#balloon-field");
 if(!field)return;

 field.innerHTML="";

 lineArray(config.balloons).forEach((msg,i)=>{
  const b=document.createElement("button");

  b.className="balloon";

  b.style.setProperty(
   "--balloon",
   ["#dba8ee","#f2a7c9","#8dc9d8","#f2cc82","#b3a4ee"][i%5]
  );

  b.style.animationDelay=(i*.16)+"s";
  b.setAttribute("aria-label","Pop balloon "+(i+1));

  b.onclick=()=>{
   b.classList.add("popped");
   $("#balloon-message").textContent=msg;
   burst(28);
   setTimeout(()=>b.remove(),300);
  };

  field.append(b);
 });
}

function renderJar(){
 const box=$("#jar-stars");
 if(!box)return;

 box.innerHTML="";

 lineArray(config.jar).forEach((msg,i)=>{
  const b=document.createElement("button");

  b.className="jar-star";
  b.textContent="✦";
  b.style.animationDelay=(i*.2)+"s";
  b.setAttribute("aria-label","Reveal memory "+(i+1));

  b.onclick=()=>{
   $("#jar-message").textContent=msg;
   b.style.transform="translateY(-35px) scale(1.5)";
   burst(15);
  };

  box.append(b);
 });
}

function renderStarWishes(){
 const box=$("#shooting-stars");
 if(!box)return;

 box.innerHTML="";

 lineArray(config.wishes).forEach((w,i)=>{
  const b=document.createElement("button");

  b.className="shooting-star";
  b.textContent="✦";

  b.style.setProperty("--x",(5+(i*23)%75)+"%");
  b.style.setProperty("--y",(15+(i*31)%65)+"%");

  b.style.animationDelay=(-i*.7)+"s";

  b.onclick=()=>{
   $("#star-wish").textContent=w;
   burst(18);
  };

  box.append(b);
 });
}

function renderMusicTrack(){
 const t=tracks[currentTrack];

 if(t){
  $("#track-title").textContent=t.title||t.name;
  $("#track-artist").textContent=t.artist||config.trackArtist;

  const a=$("#audio-player");

  if(a.dataset.track!==String(t.id)){
   a.src=URL.createObjectURL(t.blob);
   a.dataset.track=String(t.id);
  }
 }else{
  $("#track-title").textContent=config.trackTitle;
  $("#track-artist").textContent=config.trackArtist;
 }
}

function formatTime(s){
 if(!isFinite(s))return"0:00";

 return Math.floor(s/60)+":"+
  String(Math.floor(s%60)).padStart(2,"0");
}

function playMusic(){
 if(!config.musicEnabled)return;

 const a=$("#audio-player");

 if(!a.src){
  $("#track-title").textContent="Add a song in Kingdom Studio";
  return;
 }

 a.play().then(()=>{
  $("#music-play").textContent="Ⅱ";
  $(".vinyl").classList.add("playing");
  $("#equalizer").classList.add("playing");
 }).catch(()=>{});
}

function pauseMusic(){
 const a=$("#audio-player");

 a.pause();
 $("#music-play").textContent="▶";
 $(".vinyl").classList.remove("playing");
 $("#equalizer").classList.remove("playing");
}

function bindAudio(){
 const a=$("#audio-player");

 $("#music-play").onclick=()=>{
  a.paused?playMusic():pauseMusic();
 };

 $("#music-next").onclick=()=>{
  if(!tracks.length)return;

  currentTrack=(currentTrack+1)%tracks.length;
  renderMusicTrack();
  playMusic();
 };

 $("#music-prev").onclick=()=>{
  if(!tracks.length)return;

  currentTrack=(currentTrack-1+tracks.length)%tracks.length;
  renderMusicTrack();
  playMusic();
 };

 $("#music-volume").oninput=e=>a.volume=+e.target.value;

 $("#music-progress").oninput=e=>{
  if(a.duration){
   a.currentTime=(+e.target.value/100)*a.duration;
  }
 };

 a.ontimeupdate=()=>{
  $("#music-progress").value=
   a.duration?a.currentTime/a.duration*100:0;

  $("#music-current").textContent=formatTime(a.currentTime);
  $("#music-duration").textContent=formatTime(a.duration);
 };

 a.onended=()=>{
  if(tracks.length>1){
   $("#music-next").click();
  }else{
   pauseMusic();
  }
 };
}

function bindDashboard(){
 const dash=$("#dashboard");

 function open(){
  dash.classList.add("open");
  $("#dashboard-password").value="";
  $("#dashboard-login").classList.remove("hidden");
  $("#dashboard-content").classList.add("hidden");
 }

 $("#dashboard-fab").onclick=open;
 $("#open-dashboard").onclick=open;

 $("#dashboard-close").onclick=()=>{
  dash.classList.remove("open");
 };

 $("#dashboard-login-btn").onclick=()=>{
  if($("#dashboard-password").value===config.password){
   unlocked=true;
   $("#dashboard-login").classList.add("hidden");
   $("#dashboard-content").classList.remove("hidden");
   populateDashboard();
   renderManagers();
  }else{
   alert("That password doesn't match. Try again.");
  }
 };

 $("#logout-dashboard").onclick=()=>{
  unlocked=false;
  $("#dashboard-content").classList.add("hidden");
  $("#dashboard-login").classList.remove("hidden");
 };

 $$(".tab").forEach(b=>{
  b.onclick=()=>{
   $$(".tab").forEach(x=>x.classList.toggle("active",x===b));

   $$(".tab-content").forEach(x=>
    x.classList.toggle("active",x.id==="tab-"+b.dataset.tab)
   );
  };
 });

 function populateDashboard(){
  $$("[data-config]").forEach(el=>{
   const v=config[el.dataset.config];

   if(el.type==="checkbox"){
    el.checked=!!v;
   }else{
    el.value=Array.isArray(v)?v.join("\n"):v??"";
   }
  });
 }

 $$("[data-config]").forEach(el=>{
  el.addEventListener("change",()=>{
   const k=el.dataset.config;

   config[k]=el.type==="checkbox"
    ?el.checked
    :el.type==="range"
     ?+el.value
     :el.value;

   if(["balloons","jar","wishes"].includes(k)){
    config[k]=lineArray(el.value);
   }

   renderAll();
  });
 });

 $("#new-password").onchange=e=>{
  if(e.target.value.trim()){
   config.password=e.target.value.trim();
  }
 };

 $("#save-config").onclick=$("#save-bottom").onclick=()=>{
  saveConfig();
 };

 $("#photo-upload").onchange=async e=>{
  for(const f of e.target.files){
   if(!f.type.startsWith("image/"))continue;

   await db("add",{
    kind:"photo",
    name:f.name,
    blob:f,
    caption:f.name.replace(/\.[^.]+$/,""),
    date:""
   });
  }

  e.target.value="";
  await loadMedia();
 };

 $("#audio-upload").onchange=async e=>{
  for(const f of e.target.files){
   if(!f.type.startsWith("audio/"))continue;

   await db("add",{
    kind:"audio",
    name:f.name,
    title:f.name.replace(/\.[^.]+$/,""),
    artist:"",
    blob:f
   });
  }

  e.target.value="";
  await loadMedia();
 };

 $("#export-config").onclick=()=>{
  const blob=new Blob(
   [JSON.stringify(config,null,2)],
   {type:"application/json"}
  );

  downloadBlob(blob,"birthday-kingdom-settings.json");
 };

 $("#import-config").onchange=async e=>{
  const f=e.target.files[0];
  if(!f)return;

  try{
   const imported=JSON.parse(await f.text());
   config={...defaults,...imported};

   saveConfig();
   populateDashboard();

   alert("Settings imported. Your local media remains unchanged.");
  }catch{
   alert("That file is not valid settings JSON.");
  }

  e.target.value="";
 };

 $("#reset-config").onclick=()=>{
  if(confirm("Reset all text and visual settings to defaults? Your uploaded media will remain.")){
   config={...defaults};
   saveConfig();
   populateDashboard();
  }
 };
}

function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");

 a.href=url;
 a.download=name;
 a.click();

 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function bindControls(){
 makeNav();
 bindDashboard();
 bindAudio();

 $("#nav-toggle").onclick=()=>{
  $("#journey-nav").classList.toggle("open");
 };

 $("#nav-close").onclick=()=>{
  $("#journey-nav").classList.remove("open");
 };

 $("#brand-home").onclick=e=>{
  e.preventDefault();
  setScene(0);
 };

 $("#next-scene").onclick=()=>{
  setScene(sceneIndex===10?0:sceneIndex+1);
 };

 $("#prev-scene").onclick=()=>{
  setScene(sceneIndex-1);
 };

 $("#skip-scene").onclick=()=>{
  if(sceneIndex===0){
   $("#flower").classList.add("bloomed");
   $("#bloom-continue").classList.add("ready");
   $("#seed-button").style.display="none";
  }else if(sceneIndex===2){
   $("#candles").classList.add("out");
  }else if(sceneIndex===8){
   $("#letter-paper").classList.add("show");
   $("#envelope").classList.add("open");
  }
 };

 $$(".next-scene").forEach(b=>{
  b.onclick=()=>setScene(sceneIndex+1);
 });

 $("#seed-button").onclick=()=>{
  $("#seed-button").style.display="none";
  $("#flower").classList.add("bloomed");
  $("#seed-hint").textContent="A little wonder has bloomed";

  setTimeout(()=>{
   $("#bloom-continue").classList.add("ready");
  },1800);

  burst(50);
 };

 $("#bloom-continue").onclick=()=>{
  setScene(1);
 };

 $("#blow-candles").onclick=()=>{
  $("#candles").classList.add("out");
  $("#cake-message").textContent=config.cake;
  burst(65);
 };

 $("#relight-candles").onclick=()=>{
  $("#candles").classList.remove("out");
 };

 $("#slideshow").onclick=()=>{
  if(slideTimer){
   clearInterval(slideTimer);
   slideTimer=null;
   $("#slideshow").textContent="▶ Start slideshow";
   return;
  }

  if(!photos.length)return;

  let i=0;
  $("#slideshow").textContent="Ⅱ Pause slideshow";

  slideTimer=setInterval(()=>{
   const cards=$$(".polaroid");

   if(cards.length){
    cards[i%cards.length].scrollIntoView({
     behavior:"smooth",
     block:"center"
    });

    cards[i%cards.length].click();
    i++;
   }
  },2200);
 };

 $("#treasure-chest").onclick=()=>{
  $("#treasure-chest").classList.toggle("open");
  $("#treasure-message").textContent=config.treasure;
  burst(70);
 };

 $("#envelope").onclick=()=>{
  $("#envelope").classList.add("open");
  $("#letter-paper").classList.add("show");
 };

 $("#letter-close").onclick=()=>{
  $("#letter-paper").classList.remove("show");
  $("#envelope").classList.remove("open");
 };

 $("#replay-all").onclick=()=>{
  pauseMusic();
  setScene(0);

  $("#seed-button").style.display="grid";
  $("#flower").classList.remove("bloomed");
  $("#bloom-continue").classList.remove("ready");
  $("#candles").classList.remove("out");
  $("#treasure-chest").classList.remove("open");
  $("#letter-paper").classList.remove("show");
  $("#envelope").classList.remove("open");
  $("#secret-message").classList.remove("show");
 };

 $("#revisit-memories").onclick=()=>{
  setScene(3);
 };

 $("#secret-unlock").onclick=()=>{
  $("#secret-message").classList.toggle("show");
 };

 $("#sound-toggle").onclick=e=>{
  const off=e.currentTarget.dataset.off==="1";

  e.currentTarget.dataset.off=off?"0":"1";
  e.currentTarget.textContent=off?"♫":"♪";

  if(!off)pauseMusic();
 };

 $("#lightbox-close").onclick=()=>{
  $("#lightbox").classList.remove("open");
 };

 $("#lightbox").onclick=e=>{
  if(e.target.id==="lightbox"){
   $("#lightbox").classList.remove("open");
  }
 };
}

function ambientParticles(){
 const c=$("#particles");
 const ctx=c.getContext("2d");

 let stars=[];

 function resize(){
  c.width=innerWidth*devicePixelRatio;
  c.height=innerHeight*devicePixelRatio;

  stars=Array.from({
   length:Math.min(75,Math.floor(innerWidth/12))
  },()=>({
   x:Math.random()*c.width,
   y:Math.random()*c.height,
   r:Math.random()*1.6+.3,
   a:Math.random(),
   d:Math.random()*.012+.002
  }));
 }

 function draw(){
  ctx.clearRect(0,0,c.width,c.height);

  if(config.particles){
   stars.forEach(s=>{
    s.a+=s.d;

    if(s.a>1||s.a<.15)s.d*=-1;

    ctx.beginPath();
    ctx.fillStyle=`rgba(255,226,180,${s.a*.65})`;
    ctx.arc(s.x,s.y,s.r*devicePixelRatio,0,Math.PI*2);
    ctx.fill();
   });
  }

  requestAnimationFrame(draw);
 }

 resize();
 addEventListener("resize",resize);
 draw();
}

function init(){
 bindControls();
 renderAll();
 ambientParticles();
 loadMedia();

 const loader=$("#loader");
 const bar=$("#load-progress");

 let n=0;

 const t=setInterval(()=>{
  n=Math.min(100,n+Math.random()*18);
  bar.style.width=n+"%";

  if(n>=100){
   clearInterval(t);
   setTimeout(()=>loader.classList.add("done"),350);
  }
 },100);

 setScene(0);

 if(config.date){
  const today=new Date();
  const d=new Date(config.date+"T00:00:00");

  if(d>today){
   const days=Math.ceil((d-today)/86400000);

   if(days<=30){
    setTimeout(()=>{
     const pop=document.createElement("div");

     pop.className="surprise-toast";
     pop.textContent=
      `Only ${days} day${days===1?"":"s"} until the celebration! ✨`;

     document.body.append(pop);

     setTimeout(()=>pop.remove(),4500);
    },3500);
   }
  }
 }
}

init();

})();
