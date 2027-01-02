import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#stage');
const video = document.querySelector('#camera-video');
const message = document.querySelector('#preview-message');
const statusText = document.querySelector('#status-text');
const statusDot = document.querySelector('#status-dot');
const liveBadge = document.querySelector('#live-badge');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x08090d);
scene.fog = new THREE.FogExp2(0x08090d, 0.025);
// Primary broadcast composition: long-lens view from deep in the crowd.
 // Narrow field of view gives the compressed, distant festival-camera look.
const camera = new THREE.PerspectiveCamera(20, 16 / 9, 0.1, 180);
camera.position.set(0, 8.4, 42);
camera.lookAt(0, 3.7, -5.2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

scene.add(new THREE.AmbientLight(0x6d2630, 1.15));
const redLight = new THREE.PointLight(0xff172c, 190, 38, 2); redLight.position.set(-7, 8, 1); scene.add(redLight);
const warmLight = new THREE.PointLight(0xff6b35, 150, 35, 2); warmLight.position.set(7, 7, -3); scene.add(warmLight);
const whiteLight = new THREE.SpotLight(0xffe2d1, 220, 45, Math.PI / 5, .5, 1.2); whiteLight.position.set(0, 13, 7); whiteLight.target.position.set(0, 2, -4); scene.add(whiteLight, whiteLight.target);

function box(w,h,d,x,y,z,color,rough=.75,metal=.25) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal}));
  m.position.set(x,y,z); scene.add(m); return m;
}
function beam(x1,y1,z1,x2,y2,z2,color,opacity=.22) {
  const a = new THREE.Vector3(x1,y1,z1), b = new THREE.Vector3(x2,y2,z2);
  const dir = new THREE.Vector3().subVectors(b,a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.035, .48, dir.length(), 12, 1, true), new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
  mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()); scene.add(mesh); return mesh;
}

// Industrial container stage and steel truss.
const dark = 0x17191d, steel = 0x30343a;
box(25, .45, 13, 0, -.2, -4, 0x090a0c);
for (let side of [-1,1]) {
  box(5.2, 4.8, 3.8, side*9.2, 2.4, -6.5, dark);
  for(let i=0;i<4;i++) box(.055,4.6,.06,side*9.2-2+i*1.35,2.4,-4.52,0x55545a);
  for(let y=1;y<4;y++) box(5.1,.045,.06,side*9.2,y,-4.5,0x55545a);
  box(.22,8,.22,side*6.4,4,-5.5,steel); box(.22,8,.22,side*12,4,-5.5,steel);
}
for(let y of [0,7.8]) box(24,.22,.22,0,y,-5.5,steel);
for(let x=-12;x<12;x+=2) box(.12,.12,2,x,7.8,-5.5,0x62636a);

// Central LED wall and its frame.
box(9.2,6.2,.35,0,5,-7.1,0x2b1118,.35,.5);
box(8.65,5.65,.12,0,5,-6.86,0x160b10,.25,.2);
// Animated LED content: a high-contrast EXODUS visual rather than a flat colour.
const ledCanvas = document.createElement('canvas');
ledCanvas.width = 1024; ledCanvas.height = 640;
const ledCtx = ledCanvas.getContext('2d');
const ledTexture = new THREE.CanvasTexture(ledCanvas);
ledTexture.colorSpace = THREE.SRGBColorSpace;
const led = new THREE.Mesh(new THREE.PlaneGeometry(8.45,5.45), new THREE.MeshBasicMaterial({map:ledTexture}));
led.position.set(0,5,-6.77); scene.add(led);
let stageLogo=null,stageLogoUrl=null;
let customVisualTexture=null, customVisualUrl=null, customVisualActive=false, visualAnalyser=null, visualAudioContext=null, visualSource=null, visualAudioData=null, visualEnergy=0, lastVisualSample=0, visualBrightness=0, visualBrightnessTarget=0;
const customVisualVideo=document.createElement('video');
customVisualVideo.loop=true; customVisualVideo.muted=true; customVisualVideo.playsInline=true; customVisualVideo.preload='auto';
customVisualVideo.addEventListener('ended',()=>{if($('visual-loop')?.checked){customVisualVideo.currentTime=0;customVisualVideo.play().catch(()=>{});}});
const ledGlow = new THREE.PointLight(0xff321f, 85, 18); ledGlow.position.set(0,5,-4.8); scene.add(ledGlow);

// Narrow side LED columns add scale without distracting from the central screen.
const sideScreens = [];
for (const x of [-5.35,5.35]) {
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.05,4.8), new THREE.MeshBasicMaterial({color:0x9c101d}));
  panel.position.set(x,4.9,-6.72); scene.add(panel); sideScreens.push(panel);
}

for(let x=-5;x<=5;x+=.5){ box(.035,6.5,.05,x,4.8,-6.5, x%1===0?0x9b2529:0x373036); }
for(let x of [-6.1,6.1]) box(.3,8,.3,x,4,-5.5,0x090a0d);

// DJ booth, monitors and deck silhouettes.
box(7.4,1.15,1.25,0,1.1,-2.9,0x101114,.35,.65);
box(7.1,.13,.08,0,1.2,-2.22,0xff3b20,.3,.4);
for(let x of [-2.5,-.85,.85,2.5]) {
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(.57,.57,.12,48),new THREE.MeshStandardMaterial({color:0x08090b,metalness:.75,roughness:.3}));
  deck.rotation.x=Math.PI/2; deck.position.set(x,1.85,-2.8); scene.add(deck);
}
box(1.1,.22,.75,0,1.75,-2.8,0x26272a,.35,.8);

// Crowd: varied dark silhouettes in staggered rows, foreground kept as a dark frame.
const crowd = new THREE.Group(); scene.add(crowd);
const crowdMat = new THREE.MeshStandardMaterial({color:0x090a0c,roughness:1});
for(let row=0;row<8;row++) {
  const z=1.5+row*1.05, count=17+row*3;
  for(let i=0;i<count;i++) {
    const x=(i-(count-1)/2)*(.63+row*.035)+(Math.random()-.5)*.18;
    const h=.95+Math.random()*.55, r=.18+Math.random()*.07;
    const person=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(r,h*.48,3,6),crowdMat); body.position.y=h*.48+.25; person.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(r*.72,8,6),crowdMat); head.position.y=h+.28; person.add(head);
    if(Math.random()>.73) {
      const arm=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,.95,6),crowdMat);
      arm.position.set((Math.random()>.5?1:-1)*.35,h+.65,0); arm.rotation.z=(Math.random()>.5?-.5:.5); person.add(arm);
    }
    person.position.set(x,0,z); crowd.add(person);
  }
}

const laserGroup = new THREE.Group(); scene.add(laserGroup);
for(let i=0;i<14;i++) {
  const x=-11+i*1.7;
  laserGroup.add(beam(x,8.2,-5.2,(Math.random()-.5)*13,0.5,12,i%2?0xff273c:0xff9a54,.16));
}
const spotBeams=[];
for(let i=0;i<6;i++) spotBeams.push(beam(-10+i*4,8,-5,(-8+i*3.2),.2,12,0xff273c,.1));

// Low-cost smoke plumes built from translucent sprites, kept modest for older GPUs.
const smokeGroup = new THREE.Group(); scene.add(smokeGroup);
const smokePuffs = [];
const smokeMaterial = new THREE.MeshBasicMaterial({color:0xaaa0a0,transparent:true,opacity:.11,depthWrite:false});
for (let plume=0; plume<6; plume++) {
  for (let i=0; i<9; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1,8,6),smokeMaterial.clone());
    puff.position.set((plume-2.5)*3.5+(Math.random()-.5)*.8, .5+i*.43, -3.7+(Math.random()-.5)*.5);
    puff.scale.set(.45+Math.random()*.4,.55+Math.random()*.55,.35);
    smokeGroup.add(puff); smokePuffs.push({mesh:puff,baseY:puff.position.y,phase:Math.random()*Math.PI*2});
  }
}

// Live camera plane with chroma-key shader.
const videoTexture = new THREE.VideoTexture(video);
videoTexture.colorSpace = THREE.SRGBColorSpace;
const keyMaterial = new THREE.ShaderMaterial({
  uniforms:{
    uVideo:{value:videoTexture},
    uEnabled:{value:1},
    uThreshold:{value:.32},
    uSoftness:{value:.12},
    uSpill:{value:.35}
  },
  vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D uVideo; uniform float uEnabled; uniform float uThreshold; uniform float uSoftness; uniform float uSpill; varying vec2 vUv;
  void main(){
    vec4 sampleColor=texture2D(uVideo,vUv);
    vec3 color=sampleColor.rgb;
    // Chroma key uses green-channel dominance, with a soft transition to retain hair and motion edges.
    float greenDominance=color.g-max(color.r,color.b);
    float keyAmount=smoothstep(uThreshold,uThreshold+max(uSoftness,0.005),greenDominance)*uEnabled;
    // Desaturate green contamination around partially keyed edges to reduce the green halo.
    float spillAmount=clamp((greenDominance-uThreshold*0.35)*uSpill,0.0,0.8)*uEnabled;
    color.g=mix(color.g,min(color.g,max(color.r,color.b)*1.04),spillAmount);
    float alpha=1.0-keyAmount;
    if(alpha<0.015) discard;
    gl_FragColor=vec4(color,alpha);
  }`,
  transparent:true,
  depthWrite:false,
  side:THREE.DoubleSide
});
const djPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.9,4.8),keyMaterial);
djPlane.position.set(0,3.25,-2.05); scene.add(djPlane);
const cameraFrameDefaults={x:0,y:3.25,width:1,height:1};
function updateCameraFrame(){
  const width=Number($('camera-width').value)/100,height=Number($('camera-height').value)/100;
  const x=Number($('camera-x').value),y=Number($('camera-y').value);
  djPlane.scale.set(width,height,1);djPlane.position.x=x;djPlane.position.y=y;
  $('camera-width-value').textContent=Math.round(width*100)+'%';
  $('camera-height-value').textContent=Math.round(height*100)+'%';
  $('camera-x-value').textContent=x.toFixed(1);$('camera-y-value').textContent=y.toFixed(1);
}
['camera-width','camera-height','camera-x','camera-y'].forEach(id=>$(id).addEventListener('input',updateCameraFrame));
$('camera-reset').addEventListener('click',()=>{
  $('camera-width').value=100;$('camera-height').value=100;$('camera-x').value=0;$('camera-y').value=3.3;updateCameraFrame();
});


let stream=null, audioStream=null, audioContext=null, analyser=null, audioData=null, energy=0, fileAudioContext=null, fileAnalyser=null, fileAudioSource=null, fileAudioData=null, fileEnergy=0, fileAudioUrl=null, live=false;
const $=id=>document.getElementById(id);
async function refreshDevices(){
  try {
    const devices=await navigator.mediaDevices.enumerateDevices();
    const cameraSelect=$('camera-select'), audioSelect=$('audio-select');
    const selectedCamera=cameraSelect.value, selectedAudio=audioSelect.value;
    const cams=devices.filter(d=>d.kind==='videoinput');
    const inputs=devices.filter(d=>d.kind==='audioinput');
    cameraSelect.innerHTML='<option value="">Default camera</option>'+cams.map((d,i)=>`<option value="${d.deviceId}">${d.label||'Camera '+(i+1)}</option>`).join('');
    audioSelect.innerHTML='<option value="">Default audio input</option>'+inputs.map((d,i)=>`<option value="${d.deviceId}">${d.label||'Audio input '+(i+1)}</option>`).join('');
    if(cams.some(d=>d.deviceId===selectedCamera)) cameraSelect.value=selectedCamera;
    else if(cams.length===1) cameraSelect.value=cams[0].deviceId;
    if(inputs.some(d=>d.deviceId===selectedAudio)) audioSelect.value=selectedAudio;
  } catch(e){ console.warn('Could not enumerate media devices',e); }
}
async function connectCamera(){
  try {
    if(stream) stream.getTracks().forEach(t=>t.stop());
    const id=$('camera-select').value;
    stream=await navigator.mediaDevices.getUserMedia({video:{deviceId:id?{exact:id}:undefined,width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30,max:30}},audio:false});
    video.srcObject=stream; await video.play(); message.classList.add('hidden'); statusText.textContent='CAMERA CONNECTED'; statusDot.classList.add('on'); await refreshDevices();
  } catch(e){ message.textContent='CAMERA ACCESS FAILED — CHECK WINDOWS CAMERA PERMISSIONS'; statusText.textContent='CAMERA UNAVAILABLE'; statusDot.classList.remove('on'); console.error('Camera connection failed:',e); }
}
async function connectAudio(){
  try {
    if(audioStream) audioStream.getTracks().forEach(t=>t.stop());
    if(audioContext && audioContext.state!=='closed') await audioContext.close();
    const deviceId=$('audio-select').value;
    audioStream=await navigator.mediaDevices.getUserMedia({audio:{
      deviceId:deviceId?{exact:deviceId}:undefined,
      echoCancellation:false,noiseSuppression:false,autoGainControl:false
    },video:false});
    audioContext=new AudioContext(); await audioContext.resume();
    analyser=audioContext.createAnalyser(); analyser.fftSize=2048; analyser.smoothingTimeConstant=.68;
    audioContext.createMediaStreamSource(audioStream).connect(analyser);
    audioData=new Uint8Array(analyser.frequencyBinCount);
    $('audio-status').textContent='Audio input connected — use a DJ output/line input for best results.';
    $('start-audio').textContent='MUSIC CONNECTED';
    await refreshDevices();
  } catch(e){
    $('audio-status').textContent='Audio input unavailable — check Windows permissions or choose another input.';
    $('start-audio').textContent='CONNECT MUSIC';
    console.error('Audio connection failed:',e);
  }
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);
$('start-camera').addEventListener('click',connectCamera);
$('camera-select').addEventListener('change',connectCamera);
$('start-audio').addEventListener('click',connectAudio);
// Local playlist player for home testing and audio-reactive stage playback.
const testAudio=$('test-audio');
let playlist=[],currentTrack=-1;
function formatAudioTime(value){if(!Number.isFinite(value))return '0:00';const n=Math.max(0,Math.floor(value));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function renderPlaylist(){
  const list=$('playlist-list');list.innerHTML='';
  playlist.forEach((track,index)=>{
    const row=document.createElement('div');row.className='playlist-track'+(index===currentTrack?' active':'');
    const play=document.createElement('button');play.type='button';play.className='track-name';play.textContent=(index+1)+'. '+track.name;play.title=track.name;play.addEventListener('click',()=>loadPlaylistTrack(index,true));
    const remove=document.createElement('button');remove.type='button';remove.className='track-remove';remove.textContent='×';remove.title='Remove track';remove.addEventListener('click',()=>removePlaylistTrack(index));
    row.append(play,remove);list.append(row);
  });
  $('playlist-count').textContent=playlist.length+' TRACK'+(playlist.length===1?'':'S');
}
function updateFileAudioButtons(){
  $('file-play').textContent=testAudio.paused?'PLAY':'PAUSE';
  $('file-audio-status').textContent=currentTrack>=0?'Now loaded: '+playlist[currentTrack].name:'Import tracks to build your playlist';
  $('file-prev').disabled=currentTrack<=0;$('file-next').disabled=currentTrack<0||currentTrack>=playlist.length-1;
}
function loadPlaylistTrack(index,autoplay=false){
  if(index<0||index>=playlist.length)return;
  const wasPlaying=!testAudio.paused;currentTrack=index;testAudio.pause();testAudio.src=playlist[index].url;testAudio.loop=$('file-loop').checked;testAudio.load();
  $('file-seek').value=0;$('file-seek').max=0;$('file-time').textContent='0:00 / 0:00';renderPlaylist();updateFileAudioButtons();
  testAudio.onloadedmetadata=async()=>{
    $('file-seek').max=Number.isFinite(testAudio.duration)?testAudio.duration:0;
    $('file-time').textContent='0:00 / '+formatAudioTime(testAudio.duration);
    if(autoplay||wasPlaying){try{if(fileAudioContext?.state==='suspended')await fileAudioContext.resume();await testAudio.play();}catch(err){$('file-audio-status').textContent='Playback failed: '+err.message;}}
  };
}
$('file-audio-input').addEventListener('change',e=>{
  const files=Array.from(e.target.files||[]);
  const audioFiles=files.filter(file=>file.type.startsWith('audio/')||/\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(file.name));
  if(!audioFiles.length){$('file-audio-status').textContent='Please choose supported audio files.';return;}
  audioFiles.forEach(file=>playlist.push({name:file.name,url:URL.createObjectURL(file)}));
  if(!fileAudioContext){
    fileAudioContext=new AudioContext();fileAnalyser=fileAudioContext.createAnalyser();fileAnalyser.fftSize=2048;fileAnalyser.smoothingTimeConstant=.68;
    fileAudioSource=fileAudioContext.createMediaElementSource(testAudio);fileAudioSource.connect(fileAnalyser);fileAnalyser.connect(fileAudioContext.destination);
    fileAudioData=new Uint8Array(fileAnalyser.frequencyBinCount);
  }
  if(currentTrack<0)loadPlaylistTrack(0,false);else{renderPlaylist();updateFileAudioButtons();}
  $('file-audio-status').textContent=audioFiles.length+' track'+(audioFiles.length===1?'':'s')+' added to playlist.';e.target.value='';
});
$('file-play').addEventListener('click',async()=>{
  if(currentTrack<0){$('file-audio-status').textContent='Import an audio file first.';return;}
  try{if(fileAudioContext?.state==='suspended')await fileAudioContext.resume();if(testAudio.paused)await testAudio.play();else testAudio.pause();updateFileAudioButtons();}catch(err){$('file-audio-status').textContent='Playback failed: '+err.message;}
});
$('file-stop').addEventListener('click',()=>{testAudio.pause();testAudio.currentTime=0;updateFileAudioButtons();});
$('file-prev').addEventListener('click',()=>loadPlaylistTrack(Math.max(0,currentTrack-1),true));
$('file-next').addEventListener('click',()=>loadPlaylistTrack(Math.min(playlist.length-1,currentTrack+1),true));
$('file-loop').addEventListener('change',e=>testAudio.loop=e.target.checked);
$('file-volume').addEventListener('input',e=>{testAudio.volume=Number(e.target.value)/100;$('file-volume-value').textContent=e.target.value+'%';});
$('file-seek').addEventListener('input',e=>{if(Number.isFinite(testAudio.duration))testAudio.currentTime=Number(e.target.value);});
testAudio.addEventListener('timeupdate',()=>{$('file-seek').value=testAudio.currentTime||0;$('file-time').textContent=formatAudioTime(testAudio.currentTime)+' / '+formatAudioTime(testAudio.duration);});
testAudio.addEventListener('ended',()=>{if(!$('file-loop').checked&&currentTrack<playlist.length-1)loadPlaylistTrack(currentTrack+1,true);else updateFileAudioButtons();});
testAudio.addEventListener('pause',updateFileAudioButtons);testAudio.addEventListener('play',updateFileAudioButtons);
function removePlaylistTrack(index){
  const wasCurrent=index===currentTrack;URL.revokeObjectURL(playlist[index].url);playlist.splice(index,1);
  if(!playlist.length){testAudio.pause();testAudio.removeAttribute('src');testAudio.load();currentTrack=-1;}
  else if(wasCurrent){testAudio.pause();currentTrack=-1;loadPlaylistTrack(Math.min(index,playlist.length-1),false);}
  else if(index<currentTrack)currentTrack--;
  renderPlaylist();updateFileAudioButtons();
}
$('file-clear').addEventListener('click',()=>{
  testAudio.pause();testAudio.removeAttribute('src');testAudio.load();playlist.forEach(track=>URL.revokeObjectURL(track.url));playlist=[];currentTrack=-1;
  $('file-audio-input').value='';$('file-seek').value=0;$('file-seek').max=0;$('file-time').textContent='0:00 / 0:00';renderPlaylist();updateFileAudioButtons();
});
renderPlaylist();updateFileAudioButtons();

$('key-enabled').addEventListener('change',e=>keyMaterial.uniforms.uEnabled.value=e.target.checked?1:0);
$('key-strength').addEventListener('input',e=>{keyMaterial.uniforms.uThreshold.value=+e.target.value;$('key-value').textContent=e.target.value});
$('key-softness')?.addEventListener('input',e=>{keyMaterial.uniforms.uSoftness.value=+e.target.value;$('softness-value').textContent=e.target.value});
$('spill-strength').addEventListener('input',e=>{keyMaterial.uniforms.uSpill.value=+e.target.value;$('spill-value').textContent=e.target.value});
$('light-intensity').addEventListener('input',e=>{$('light-value').textContent=e.target.value+'%';redLight.intensity=+e.target.value*2.1;warmLight.intensity=+e.target.value*1.6});
$('go-live').addEventListener('click',()=>{live=!live;liveBadge.style.display=live?'block':'none';$('go-live').textContent=live?'END LIVE':'GO LIVE';statusText.textContent=live?'ON AIR':'STANDBY';statusDot.classList.toggle('on',live)});
$('fullscreen').addEventListener('click',()=>document.querySelector('#stage-frame').requestFullscreen?.());
$('crowd-enabled').addEventListener('change',e=>crowd.visible=e.target.checked);
$('crowd-density').addEventListener('input',e=>{const v=+e.target.value/100;$('crowd-density-value').textContent=e.target.value+'%';crowd.scale.x=v;crowd.scale.z=v;});
$('crowd-motion').addEventListener('input',e=>$('crowd-motion-value').textContent=e.target.value+'%');
$('smoke-enabled').addEventListener('change',e=>smokeGroup.visible=e.target.checked);
$('lasers-enabled').addEventListener('change',e=>{laserGroup.visible=e.target.checked;spotBeams.forEach(b=>b.visible=e.target.checked);});
$('strobes-enabled').addEventListener('change',e=>whiteLight.intensity=e.target.checked?520:220);
$('stage-preset').addEventListener('change',e=>{
  const presets={industrial:[0xff172c,0xff6b35],warehouse:[0xb90d25,0x5d1020],inferno:[0xff3b12,0xffa13b]};
  const [red,warm]=presets[e.target.value]||presets.industrial;
  redLight.color.setHex(red);warmLight.color.setHex(warm);
  ledGlow.color.setHex(warm);scene.fog.color.setHex(e.target.value==='inferno'?0x160906:0x08090d);
});
$('visual-file').addEventListener('change',async e=>{
  const file=e.target.files?.[0]; if(!file)return;
  if(!file.type.startsWith('video/')){$('visual-status').textContent='Please choose a video file.';return;}
  if(customVisualUrl)URL.revokeObjectURL(customVisualUrl);
  customVisualUrl=URL.createObjectURL(file);
  customVisualVideo.pause(); customVisualVideo.src=customVisualUrl;
  customVisualVideo.loop=$('visual-loop').checked;
  customVisualVideo.muted=!$('visual-audio').checked;
  try{
    await new Promise((resolve,reject)=>{
      customVisualVideo.onloadeddata=resolve;
      customVisualVideo.onerror=()=>reject(new Error('This video format could not be played.'));
      customVisualVideo.load();
    });
    await customVisualVideo.play();
    // A media element can only be wrapped by createMediaElementSource once.
    // Keep the source alive when users replace visuals and switch audio on/off.
    if(!visualAudioContext){
      visualAudioContext=new AudioContext();
      visualAnalyser=visualAudioContext.createAnalyser();
      visualAnalyser.fftSize=512;
      visualAnalyser.smoothingTimeConstant=.72;
      visualSource=visualAudioContext.createMediaElementSource(customVisualVideo);
      visualSource.connect(visualAnalyser);
      visualSource.connect(visualAudioContext.destination);
      visualAudioData=new Uint8Array(visualAnalyser.frequencyBinCount);
    }
    if(visualAudioContext.state==='suspended') await visualAudioContext.resume();
    if(customVisualTexture)customVisualTexture.dispose();
    customVisualTexture=new THREE.VideoTexture(customVisualVideo);
    customVisualTexture.colorSpace=THREE.SRGBColorSpace;
    led.material.map=customVisualTexture; led.material.color.setHex(0xffffff); led.material.needsUpdate=true;
    sideScreens.forEach(panel=>{panel.material.map=customVisualTexture;panel.material.color.setHex(0xffffff);panel.material.needsUpdate=true;});
    customVisualActive=true;
    $('visual-status').textContent='Playing: '+file.name;
  }catch(err){$('visual-status').textContent=err.message||'Could not play this video.';console.error(err);}
});
$('visual-loop').addEventListener('change',e=>{customVisualVideo.loop=e.target.checked;});
$('visual-audio').addEventListener('change',e=>{customVisualVideo.muted=!e.target.checked;if(visualAudioContext && visualAudioContext.state==='suspended')visualAudioContext.resume().catch(()=>{});});
$('sync-sensitivity').addEventListener('input',e=>$('sync-sensitivity-value').textContent=e.target.value+'%');
$('visual-clear').addEventListener('click',()=>{
  customVisualVideo.pause();customVisualVideo.removeAttribute('src');customVisualVideo.load();
  if(customVisualUrl)URL.revokeObjectURL(customVisualUrl);customVisualUrl=null;
  if(customVisualTexture){customVisualTexture.dispose();customVisualTexture=null;}
  customVisualActive=false;led.material.map=ledTexture;led.material.needsUpdate=true;
  sideScreens.forEach(panel=>{panel.material.map=null;panel.material.color.setHex(0x9c101d);panel.material.needsUpdate=true;});
  $('visual-file').value='';$('visual-status').textContent='Using built-in EXODUS visuals';
});
$('logo-file').addEventListener('change',e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)){$('logo-status').textContent='Choose a PNG, JPG, WebP or SVG image.';return;}
  const nextUrl=URL.createObjectURL(file),image=new Image();
  image.onload=()=>{if(stageLogoUrl)URL.revokeObjectURL(stageLogoUrl);stageLogo=image;stageLogoUrl=nextUrl;$('logo-status').textContent='Loaded: '+file.name;};
  image.onerror=()=>{URL.revokeObjectURL(nextUrl);$('logo-status').textContent='Could not load this logo image.';};
  image.src=nextUrl;
});
$('logo-clear').addEventListener('click',()=>{if(stageLogoUrl)URL.revokeObjectURL(stageLogoUrl);stageLogo=null;stageLogoUrl=null;$('logo-file').value='';$('logo-status').textContent='Using EXODUS branding';});
refreshDevices();
// Split the incoming spectrum into musical bands. These values drive different
// stage systems instead of making every effect respond to one volume number.
function bandLevel(data, sampleRate, fftSize, lowHz, highHz){
  if(!data?.length)return 0;
  const hzPerBin=sampleRate/fftSize;
  const first=Math.max(1,Math.floor(lowHz/hzPerBin));
  const last=Math.min(data.length-1,Math.ceil(highHz/hzPerBin));
  let total=0,count=0;
  for(let i=first;i<=last;i++){total+=data[i];count++;}
  return count?total/count/255:0;
}
let liveBands={sub:0,bass:0,mids:0,highs:0},testBands={sub:0,bass:0,mids:0,highs:0};
let previousBass=0,kickHit=0;
function analyseBands(analyserNode,data){
  if(!analyserNode||!data)return {sub:0,bass:0,mids:0,highs:0,energy:0};
  analyserNode.getByteFrequencyData(data);
  const rate=analyserNode.context.sampleRate,size=analyserNode.fftSize;
  const sub=bandLevel(data,rate,size,25,60);
  const bass=bandLevel(data,rate,size,60,250);
  const mids=bandLevel(data,rate,size,250,2500);
  const highs=bandLevel(data,rate,size,2500,10000);
  return {sub,bass,mids,highs,energy:sub*.25+bass*.4+mids*.23+highs*.12};
}
function animate(t){
  requestAnimationFrame(animate);
  liveBands=analyseBands(analyser,audioData);
  testBands=analyseBands(fileAnalyser,fileAudioData);
  energy=liveBands.energy;fileEnergy=testBands.energy;
  const liveInputActive=!!(analyser&&audioStream?.getAudioTracks().some(track=>track.readyState==='live'&&track.enabled));
  const activeBands=liveInputActive?liveBands:(testAudio&&!testAudio.paused?testBands:{sub:0,bass:0,mids:0,highs:0});
  const activeInputLevel=liveInputActive?energy:(testAudio&&!testAudio.paused?fileEnergy:0);
  const bassRise=Math.max(0,activeBands.bass-previousBass);
  kickHit=Math.max(kickHit*.78,Math.min(1,bassRise*5.5));
  previousBass=activeBands.bass;
  $('audio-meter').style.width=Math.round(activeInputLevel*100)+'%';
  let videoReactive=0;
  if(customVisualActive && $('sync-video').checked && customVisualVideo.readyState>=2 && t-lastVisualSample>90){
    lastVisualSample=t;
    try{
      const sampleCanvas=animate.sampleCanvas||(animate.sampleCanvas=document.createElement('canvas'));
      sampleCanvas.width=32; sampleCanvas.height=18;
      const sampleCtx=sampleCanvas.getContext('2d',{willReadFrequently:true});
      sampleCtx.drawImage(customVisualVideo,0,0,32,18);
      const pixels=sampleCtx.getImageData(0,0,32,18).data; let total=0;
      for(let i=0;i<pixels.length;i+=4) total+=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
      visualBrightnessTarget=total/(pixels.length/4);
    }catch(_){visualBrightnessTarget=visualBrightness;}
  }
  visualBrightness+=(visualBrightnessTarget-visualBrightness)*.18;
  if(visualAnalyser && customVisualActive){visualAnalyser.getByteFrequencyData(visualAudioData);let total=0;for(let i=0;i<visualAudioData.length;i++)total+=visualAudioData[i];visualEnergy=(total/visualAudioData.length)/255;}
  const sensitivity=Number($('sync-sensitivity').value)/75;
  const musicSync=$('sync-music').checked?(liveInputActive?energy:(!testAudio.paused?fileEnergy:0)):0;
  const visualSync=$('sync-video').checked&&customVisualActive?Math.max(visualEnergy,Math.max(0,visualBrightness-.35)*.8):0;
  const reactive=$('reactive').checked?Math.max(musicSync,visualSync)*sensitivity:0;
  $('sync-status').textContent=liveInputActive&&$('sync-music').checked?'LIVE AUDIO INPUT — REAL-TIME ANALYSIS':!liveInputActive&&!testAudio.paused&&$('sync-music').checked?'TEST TRACK ANALYSIS ACTIVE':customVisualActive&&$('sync-video').checked?'Visual analysis active':'Waiting for enabled sync source';
  const pulse=1+reactive*2.6;
  redLight.intensity=Number($('light-intensity').value)*2.1*pulse*(1+activeBands.sub*.65);
  warmLight.intensity=Number($('light-intensity').value)*1.45*(1+reactive+activeBands.mids*.35);
  ledGlow.intensity=45+reactive*130+activeBands.bass*150+activeBands.highs*45;
  // Draw built-in LED artwork only when a user video is not loaded.
  const beat = .5 + .5 * Math.sin(t * .006);
  const ctx = ledCtx;
  if(!customVisualActive){
  ctx.fillStyle = '#090609'; ctx.fillRect(0,0,1024,640);
  const glow = 0.35 + reactive * 1.8 + beat * .25;
  const gradient = ctx.createRadialGradient(512,320,20,512,320,520);
  gradient.addColorStop(0, `rgba(255,35,24,${Math.min(.95,glow)})`);
  gradient.addColorStop(.55, 'rgba(91,5,18,.72)');
  gradient.addColorStop(1, '#050507');
  ctx.fillStyle = gradient; ctx.fillRect(0,0,1024,640);
  ctx.save(); ctx.translate(512,320);
  ctx.strokeStyle = 'rgba(255,105,65,.72)'; ctx.lineWidth = 3 + reactive * 5;
  for(let ring=0;ring<7;ring++) {
    ctx.beginPath();
    const radius = 65 + ring * 42 + beat * 14 + reactive * 35;
    ctx.ellipse(0,0,radius*1.35,radius*.72,0,0,Math.PI*2); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#fff1e9'; ctx.textAlign = 'center'; ctx.font = '900 104px Arial';
  if(stageLogo){
    const maxW=680,maxH=250,ratio=Math.min(maxW/stageLogo.width,maxH/stageLogo.height);
    const logoW=stageLogo.width*ratio,logoH=stageLogo.height*ratio;
    ctx.save();ctx.shadowColor='rgba(255,65,35,.75)';ctx.shadowBlur=28;
    ctx.drawImage(stageLogo,512-logoW/2,315-logoH/2,logoW,logoH);ctx.restore();
  }else{ctx.fillText('EXODUS',512,350);}
  ctx.fillStyle = '#ff5738'; ctx.font = 'bold 24px Arial'; ctx.letterSpacing = '12px';
  ctx.fillText('LIVE • INDUSTRIAL STAGE',512,405);
  ledTexture.needsUpdate = true;
  }
  if(!customVisualActive) sideScreens.forEach((panel,i)=>panel.material.color.setHSL(.98,.9,.18 + reactive*.3 + beat*.08));
  const syncPulse=Math.min(2.2,reactive*1.25+kickHit*1.1);
  laserGroup.rotation.y=Math.sin(t*(.00016+syncPulse*.00055))*(.12+syncPulse*.16);
  laserGroup.rotation.x=Math.sin(t*(.00012+syncPulse*.0004))*(.025+syncPulse*.07);
  spotBeams.forEach((b,i)=>{b.rotation.z=Math.sin(t*(.00028+syncPulse*.0007)+i*1.3)*(.08+syncPulse*.18+activeBands.mids*.05);});
  // Kick transients trigger short, punchy white flashes; high frequencies add sharper accents.
  if($('strobes-enabled').checked) whiteLight.intensity=220+kickHit*720+activeBands.highs*160;
  else whiteLight.intensity=220+reactive*180+kickHit*260;
  const motion=Number($('crowd-motion').value)/75;
  crowd.children.forEach((p,i)=>{p.position.y=Math.max(0,Math.sin(t*.004*motion+i*1.7)*.055*motion+reactive*.12*motion);});
  smokePuffs.forEach(({mesh,baseY,phase})=>{mesh.position.y=baseY+((t*.00055+phase)%1)*1.8;mesh.position.x+=Math.sin(t*.0004+phase)*.0015;mesh.material.opacity=$('smoke-enabled').checked?.1:0;});
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
