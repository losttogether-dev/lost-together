"use strict";
const $=id=>document.getElementById(id);
const msg=t=>{$('msg').textContent=t||''};
let pc,dc,open=false,started=false,solo=false,isHost=false,codeH='',codeG='';

/* ---- kod paketleme: SDP -> kisa metin ---- */
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pack(t){const s=new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'));return b64(new Uint8Array(await new Response(s).arrayBuffer()))}
async function unpack(t){const s=new Blob([unb64(t.trim())]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(s).text()}
function qr(el,t){el.textContent='';try{new QRCode(el,{text:t,width:400,height:400,correctLevel:QRCode.CorrectLevel.L})}catch(e){el.textContent='QR çok uzun. Kodu kopyalayıp gönder.'}}
function copy(t){navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>msg('Kopyalandı.'),()=>msg('Kopyalanamadı.'))}

/* ---- WebRTC ---- */
function mkpc(){
  pc=new RTCPeerConnection({iceServers:$('stun').checked?[{urls:'stun:stun.l.google.com:19302'}]:[]});
  pc.onconnectionstatechange=()=>{const s=pc.connectionState;
    if(s==='disconnected'||s==='failed'||s==='closed')setOpen(false);
    else if(s==='connected'&&dc&&dc.readyState==='open')setOpen(true)};
}
const gathered=()=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')r()};setTimeout(r,4000)});
function setupDC(ch){dc=ch;ch.onopen=()=>setOpen(true);ch.onclose=()=>setOpen(false);
  ch.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(x){return}
    if(Array.isArray(d.p)&&d.p.length===4&&d.p.every(Number.isFinite)){rem.tx=d.p[0];rem.ty=d.p[1];rem.tz=d.p[2];rem.tyaw=d.p[3]}
    if(Number.isFinite(d.ping))send({pong:d.ping});
    if(Number.isFinite(d.pong))$('rtt').textContent=(Date.now()-d.pong)+' ms'};
  if(ch.readyState==='open')setOpen(true)}
function send(o){if(dc&&dc.readyState==='open'){try{dc.send(JSON.stringify(o))}catch(e){}}}
function setOpen(v){open=v;$('st').textContent=started&&!solo?(v?'bağlı':'bağlantı yok'):'';upd();if(v&&!started)startGame()}
function upd(){$('pause').hidden=!(started&&!solo&&!open)}

async function hostStart(){
  isHost=true;$('s0').hidden=true;$('sh').hidden=false;msg('Davet hazırlanıyor…');
  try{mkpc();setupDC(pc.createDataChannel('g',{ordered:false,maxRetransmits:0}));
    await pc.setLocalDescription(await pc.createOffer());await gathered();
    codeH=await pack(pc.localDescription.sdp);qr($('qh'),codeH);msg('Davet hazır.')}
  catch(e){msg('Davet hazırlanamadı. Sayfayı yenile.')}
}
async function hostConnect(){
  try{const sdp=await unpack($('ta1').value);await pc.setRemoteDescription({type:'answer',sdp});msg('Bağlanıyor…')}
  catch(e){msg('Yanıt kodu geçersiz. Tekrar dene.')}
}
async function guestAnswer(){
  try{
    const sdp=await unpack($('ta2').value);msg('Yanıt hazırlanıyor…');
    mkpc();pc.ondatachannel=e=>setupDC(e.channel);
    await pc.setRemoteDescription({type:'offer',sdp});
    await pc.setLocalDescription(await pc.createAnswer());await gathered();
    codeG=await pack(pc.localDescription.sdp);$('ga').hidden=false;qr($('qg'),codeG);msg('Yanıt hazır. Host’a göster ya da gönder.');
  }catch(e){msg('Davet kodu geçersiz. Tekrar dene.')}
}

/* ---- QR okuyucu ---- */
async function scan(cb){
  try{
    const v=$('vid'),st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    v.srcObject=st;await v.play();$('scan').hidden=false;let on=true;
    const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
    const stop=()=>{on=false;st.getTracks().forEach(t=>t.stop());$('scan').hidden=true};
    $('scx').onclick=stop;
    (function tick(){if(!on)return;
      if(v.videoWidth){const k=Math.min(1,960/v.videoWidth);cv.width=v.videoWidth*k;cv.height=v.videoHeight*k;
        cx.drawImage(v,0,0,cv.width,cv.height);const im=cx.getImageData(0,0,cv.width,cv.height),r=jsQR(im.data,im.width,im.height);
        if(r&&r.data){stop();cb(r.data);return}}
      setTimeout(tick,150)})();
  }catch(e){msg('Kamera açılamadı. Kodu yapıştır.')}
}

/* ---- menu ---- */
$('bh').onclick=hostStart;
$('bg').onclick=()=>{$('s0').hidden=true;$('sg').hidden=false};
$('bs').onclick=()=>{solo=true;startGame()};
$('ch').onclick=()=>copy(codeH);$('cg').onclick=()=>copy(codeG);
$('go1').onclick=hostConnect;$('go2').onclick=guestAnswer;
$('sc1').onclick=()=>scan(t=>{$('ta1').value=t;hostConnect()});
$('sc2').onclick=()=>scan(t=>{$('ta2').value=t;guestAnswer()});
$('rl').onclick=()=>location.reload();

/* ---- oyun ---- */
let R,S,C,av,gameOn=false,last=0,sendT=0;
const me={x:0,y:0,z:9,vy:0,yaw:0,pit:0};
const rem={x:0,y:0,z:9,yaw:0,tx:0,ty:0,tz:9,tyaw:0};
const PIL=[[-5,-4],[5,-4],[-5,3],[5,3],[0,-9]];
const J={id:null,ox:0,oy:0,x:0,y:0},LK={id:null,x:0,y:0};

function initGL(){
  R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false});R.setPixelRatio(.5);
  S=new THREE.Scene();S.background=new THREE.Color(0x0e1110);S.fog=new THREE.Fog(0x0e1110,2,20);
  C=new THREE.PerspectiveCamera(70,1,.1,60);C.rotation.order='YXZ';
  S.add(new THREE.HemisphereLight(0xaab8aa,0x161a16,.75));
  const L=new THREE.PointLight(0xdfffe0,.8,24);L.position.set(0,3.6,0);S.add(L);
  const M=c=>new THREE.MeshLambertMaterial({color:c});
  const add=(g,c,x,y,z)=>{const m=new THREE.Mesh(g,M(c));m.position.set(x,y,z);S.add(m);return m};
  add(new THREE.PlaneGeometry(24,24),0x2a312c,0,0,0).rotation.x=-Math.PI/2;
  add(new THREE.PlaneGeometry(24,24),0x3b423c,0,4,0).rotation.x=Math.PI/2;
  add(new THREE.BoxGeometry(24,4,.4),0x4a524a,0,2,-12);add(new THREE.BoxGeometry(24,4,.4),0x4a524a,0,2,12);
  add(new THREE.BoxGeometry(.4,4,24),0x454d45,-12,2,0);add(new THREE.BoxGeometry(.4,4,24),0x454d45,12,2,0);
  PIL.forEach(p=>add(new THREE.CylinderGeometry(.6,.6,4,8),0x5a635a,p[0],2,p[1]));
  add(new THREE.BoxGeometry(2.4,.5,.8),0x3a2f26,0,.25,-2);add(new THREE.BoxGeometry(.8,.8,.8),0x353d36,-8,.4,-8);add(new THREE.BoxGeometry(1,.5,1),0x353d36,8,.25,6);
  [[0,0],[-6,-6],[6,-6],[-6,6],[6,6]].forEach(p=>{const m=new THREE.Mesh(new THREE.BoxGeometry(2,.1,1),new THREE.MeshBasicMaterial({color:0xe6f5d8}));m.position.set(p[0],3.93,p[1]);S.add(m)});
  av=new THREE.Group();const mt=M(0x4a534b);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,1.2,7),mt);b.position.y=.9;
  const h=new THREE.Mesh(new THREE.SphereGeometry(.2,7,5),mt);h.position.y=1.7;av.add(b,h);S.add(av);av.visible=!solo;
  onresize();
}
function onresize(){if(!R)return;R.setSize(innerWidth,innerHeight,false);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();$('rot').hidden=!(gameOn&&innerHeight>innerWidth)}
addEventListener('resize',onresize);

function wake(){try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(e){}}
function startGame(){
  started=true;gameOn=true;$('menu').hidden=true;$('hud').hidden=false;$('jump').hidden=false;
  me.x=solo?0:(isHost?-.7:.7);rem.x=rem.tx=-me.x;
  $('st').textContent=solo?'tek başına':'bağlı';
  initGL();upd();wake();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
  setInterval(()=>send({ping:Date.now()}),2000);
  requestAnimationFrame(loop);
}

/* ---- dokunmatik kontrol ---- */
const paused=()=>started&&!solo&&!open;
addEventListener('touchstart',e=>{if(!gameOn)return;
  for(const t of e.changedTouches){if(t.target.tagName==='BUTTON')continue;
    if(t.clientX<innerWidth/2&&J.id===null){J.id=t.identifier;J.ox=t.clientX;J.oy=t.clientY;J.x=J.y=0;
      const j=$('joy');j.hidden=false;j.style.left=(t.clientX-52)+'px';j.style.top=(t.clientY-52)+'px';$('knob').style.transform='none'}
    else if(t.clientX>=innerWidth/2&&LK.id===null){LK.id=t.identifier;LK.x=t.clientX;LK.y=t.clientY}}
  e.preventDefault()},{passive:false});
addEventListener('touchmove',e=>{if(!gameOn)return;
  for(const t of e.changedTouches){
    if(t.identifier===J.id){let dx=t.clientX-J.ox,dy=t.clientY-J.oy;const l=Math.hypot(dx,dy),m=48;if(l>m){dx*=m/l;dy*=m/l}
      J.x=dx/m;J.y=dy/m;$('knob').style.transform='translate('+dx+'px,'+dy+'px)'}
    else if(t.identifier===LK.id){me.yaw-=(t.clientX-LK.x)*.005;me.pit=Math.max(-1.2,Math.min(1.2,me.pit-(t.clientY-LK.y)*.005));LK.x=t.clientX;LK.y=t.clientY}}
  e.preventDefault()},{passive:false});
const tend=e=>{for(const t of e.changedTouches){
  if(t.identifier===J.id){J.id=null;J.x=J.y=0;$('joy').hidden=true}
  if(t.identifier===LK.id)LK.id=null}};
addEventListener('touchend',tend);addEventListener('touchcancel',tend);
$('jump').addEventListener('touchstart',e=>{e.preventDefault();if(me.y<=0&&!paused())me.vy=4.6},{passive:false});

function loop(t){
  requestAnimationFrame(loop);
  const dt=Math.min((t-last)/1000,.1);last=t;
  if(!paused()){
    const f=-J.y,r=J.x,sp=2.3*dt,sy=Math.sin(me.yaw),cy=Math.cos(me.yaw);
    me.x+=(-sy*f+cy*r)*sp;me.z+=(-cy*f-sy*r)*sp;
    me.x=Math.max(-11.4,Math.min(11.4,me.x));me.z=Math.max(-11.4,Math.min(11.4,me.z));
    for(const p of PIL){const dx=me.x-p[0],dz=me.z-p[1],d=Math.hypot(dx,dz);if(d<.9&&d>0){me.x=p[0]+dx/d*.9;me.z=p[1]+dz/d*.9}}
    me.vy-=12*dt;me.y+=me.vy*dt;if(me.y<0){me.y=0;me.vy=0}
    sendT+=dt;if(sendT>.05){sendT=0;send({p:[me.x,me.y,me.z,me.yaw].map(n=>+n.toFixed(2))})}
  }
  const k=Math.min(1,dt*12);rem.x+=(rem.tx-rem.x)*k;rem.y+=(rem.ty-rem.y)*k;rem.z+=(rem.tz-rem.z)*k;rem.yaw+=(rem.tyaw-rem.yaw)*k;
  av.position.set(rem.x,rem.y,rem.z);av.rotation.y=rem.yaw;
  C.position.set(me.x,me.y+1.6,me.z);C.rotation.set(me.pit,me.yaw,0);
  R.render(S,C);
}
