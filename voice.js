import {loginUser,registerUser,resetPassword,logoutUser} from "./auth.js";
import {auth} from "./firebase-config.js";
import {inMemoryPersistence,setPersistence} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
const {Room,RoomEvent,Track}=window.LivekitClient;
import {screenCaptureOptions,switchScreen} from "./screen-share.js";

const el = id => document.getElementById(id);
const status = text => { el("status").textContent = text; };
let user;
const room = new Room();
let busy = false;
let allowed = false;
const media = new Map();
let watching=null;
let streamMuted=false;
let streamVolume=1;
function applyStreamVolume(){
  for(const [track,{screenAudio}] of media)if(screenAudio)track.setVolume(streamMuted?0:streamVolume);
}
el("mute-stream").onclick=()=>{
  streamMuted=!streamMuted;
  applyStreamVolume();
  render();
};
el("stream-volume").oninput=()=>{
  streamVolume=Number(el("stream-volume").value)/100;
  streamMuted=streamVolume===0;
  applyStreamVolume();
  render();
};
el("open-devices").onclick=()=>el("device-dialog").showModal();
el("close-devices").onclick=()=>el("device-dialog").close();
function isScreen(pub){return pub.source===Track.Source.ScreenShare || pub.source===Track.Source.ScreenShareAudio;}

let cameraAllowed = false;
const kinds = ["audioinput","audiooutput","videoinput"];
const prefs = {};
for (const key of [...kinds,"noise"]) {
  try { prefs[key] = localStorage.getItem("voice."+key); } catch {}
}
function save(key,value) {
  prefs[key]=value;
  try { localStorage.setItem("voice."+key,value); } catch {}
}
el("noise").checked = prefs.noise !== "off";
function micOptions() {
  return {deviceId:el("audioinput").value || undefined, noiseSuppression:el("noise").checked,echoCancellation:true,autoGainControl:true};
}
async function devices() {
  const list=await navigator.mediaDevices.enumerateDevices();
  for (const kind of kinds) {
    const select=el(kind);
    const options=list.filter(d=>d.kind===kind && d.deviceId && d.deviceId!=="default");
    select.replaceChildren(new Option("Padrão do sistema",""));
    options.forEach((d,i)=>select.add(new Option(d.label || "Dispositivo "+(i+1),d.deviceId)));
    select.value=options.some(d=>d.deviceId===prefs[kind]) ? prefs[kind] : "";
  }
  el("audiooutput").disabled=typeof HTMLMediaElement.prototype.setSinkId!=="function";
  if(el("audiooutput").disabled) el("device-status").textContent="Neste navegador, escolha a saída de áudio nas configurações do sistema.";
}
el("devices").onclick=async()=>{
  try {
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    stream.getTracks().forEach(t=>t.stop());
    if(cameraAllowed) {
      const camera=await navigator.mediaDevices.getUserMedia({video:true});
      camera.getTracks().forEach(t=>t.stop());
    }
    el("device-status").textContent="Dispositivos atualizados.";
  } catch { el("device-status").textContent="Confira a permissão de acesso aos dispositivos no navegador."; }
  await devices().catch(()=>{});
};
for (const kind of kinds) el(kind).onchange=async()=>{
  const value=el(kind).value;
  try {
    if(room.state==="connected") await room.switchActiveDevice(kind,value || "default");
    save(kind,value);
  } catch { el(kind).value=prefs[kind] || ""; el("device-status").textContent="Não foi possível trocar o dispositivo."; }
};
el("noise").onchange=async()=>{
  try {
    const mic=room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track;
    if(mic && room.localParticipant.isMicrophoneEnabled)await mic.restartTrack(micOptions());
    save("noise",el("noise").checked?"on":"off");
  } catch { el("noise").checked=prefs.noise!=="off";el("device-status").textContent="Não foi possível alterar a redução de ruído."; }
};
navigator.mediaDevices?.addEventListener("devicechange",()=>devices().catch(()=>{}));
function render() {
  const remoteScreen=!!watching && watching!==room.localParticipant.identity;
  el("mute-stream").hidden=!remoteScreen;
  el("stream-volume-control").hidden=!remoteScreen;
  el("stream-volume-value").textContent=(streamMuted?0:Math.round(streamVolume*100))+"%";
  el("mute-stream").textContent=streamMuted?"Ouvir transmissão":"Silenciar transmissão";
  el("mute-stream").setAttribute("aria-pressed",String(streamMuted));
  const connected = room.state === "connected";
  const local = room.localParticipant;
  for(const id of ['nick','code','create'])el(id).disabled=busy||room.state!=='disconnected';
  el("join").hidden=connected;
  el("share").hidden=!navigator.mediaDevices?.getDisplayMedia;
  el("logout").disabled=busy;
  el("join").disabled = busy || !allowed || room.state !== "disconnected";
  for (const id of ["mic","share","switch","leave"]) el(id).disabled = busy || !connected;
  el("camera").hidden = !cameraAllowed;
  el("camera-select").hidden = !cameraAllowed;
  el("camera").disabled = busy || !connected;
  el("camera").textContent = local.isCameraEnabled ? "Desligar webcam" : "Ativar webcam";
  el("mic").textContent = local.isMicrophoneEnabled ? "Silenciar" : "Ativar microfone";
  el("share").textContent = local.isScreenShareEnabled ? "Parar transmissão" : "Compartilhar tela";
  el("switch").hidden = !connected || !local.isScreenShareEnabled;
  el("listen").hidden = !connected || room.canPlaybackAudio;
  const people = connected ? [local,...room.remoteParticipants.values()] : [];
  el("people").replaceChildren();
  if(watching!==local.identity && !room.remoteParticipants.get(watching)?.isScreenShareEnabled)watching=null;
  if(watching===local.identity && !local.isScreenShareEnabled)watching=null;
  el("broadcasts").replaceChildren();
  const active = new Set();
  for (const person of people) {
    const entry = document.createElement("li");
    entry.classList.toggle("speaking",person.isSpeaking);
    entry.textContent = (person.name || "Jogador") + (person === local ? " (você)" : "") + (person.isMicrophoneEnabled ? "" : " · mudo");
    el("people").append(entry);
    if(person.isScreenShareEnabled){
      const button=document.createElement("button");
      button.className="broadcast";
      button.textContent=(person.name || "Jogador")+" · "+(watching===person.identity?"Parar de assistir":"Assistir");
      button.setAttribute("aria-pressed",String(watching===person.identity));
      button.onclick=()=>{watching=watching===person.identity?null:person.identity;render();};
      el("broadcasts").append(button);
    }
    for (const pub of person.trackPublications.values()) {
      if(person!==local)pub.setSubscribed(!isScreen(pub) || watching===person.identity);
      const track = pub.track;
      if (!track || (isScreen(pub) && watching!==person.identity) || (person === local && track.kind === Track.Kind.Audio)) continue;
      active.add(track);
      if (media.has(track)) {
        media.get(track).container.classList.toggle("speaking",pub.source===Track.Source.Camera && person.isSpeaking);
        continue;
      }
      const player = track.attach();
      player.autoplay = true;
      const screenAudio=pub.source===Track.Source.ScreenShareAudio;
      if(screenAudio)track.setVolume(streamMuted?0:streamVolume);
      let container = player;
      if (track.kind === Track.Kind.Video) {
        player.playsInline = true;
        player.controls = true;
        player.muted = true;
        container = document.createElement("figure");
        const caption = document.createElement("figcaption");
        caption.textContent = (pub.source === Track.Source.Camera ? "Webcam de " : "Tela de ") + (person.name || "jogador");
        container.classList.toggle("speaking",pub.source===Track.Source.Camera && person.isSpeaking);
        container.append(player,caption);
        el(pub.source===Track.Source.Camera ? "cameras" : "screen-stage").append(container);
      } else el("audio").append(player);
      media.set(track,{player,container,screenAudio});
    }
  }
  for (const [track,{player,container}] of media) {
    if (!active.has(track)) { track.detach(player); container.remove(); media.delete(track); }
  }
  el("empty").hidden = !!el("screen-stage").querySelector("video");
  el("streams").classList.toggle("watching",!!el("screen-stage").querySelector("video"));
}

for (const event of [RoomEvent.ActiveSpeakersChanged,RoomEvent.ParticipantConnected,RoomEvent.ParticipantDisconnected,RoomEvent.TrackSubscribed,
  RoomEvent.TrackPublished,RoomEvent.TrackUnpublished,RoomEvent.TrackUnsubscribed,RoomEvent.TrackMuted,RoomEvent.TrackUnmuted,RoomEvent.LocalTrackPublished,
  RoomEvent.LocalTrackUnpublished,RoomEvent.AudioPlaybackStatusChanged]) room.on(event,render);
room.on(RoomEvent.ParticipantPermissionsChanged,(_previous,participant)=>{
  if(participant!==room.localParticipant)return;
  // LiveKit protocol TrackSource.CAMERA = 1.
  cameraAllowed=participant.permissions?.canPublishSources?.includes(1) === true;
  if(!cameraAllowed && participant.isCameraEnabled)participant.setCameraEnabled(false).catch(()=>{});
  render();
});
room.on(RoomEvent.Reconnecting,()=>{status("Reconectando…");render();});
room.on(RoomEvent.Reconnected,()=>{status("Conectado");render();});
room.on(RoomEvent.Disconnected,()=>{status("Fora da chamada");render();});

function action(id, run) {
  el(id).onclick = async () => {
    if (busy) return;
    busy = true;
    render();
    try { await run(); }
    catch (e) { status(e.name === "NotAllowedError" ? "Permissão de captura recusada ou seleção cancelada." : e.message || "Falha na chamada."); }
    finally { busy = false; render(); }
  };
}
action("join",async()=>{
  if(!el("nick").value.trim()||!el("code").value.trim())throw new Error("Preencha seu apelido e o código da sala.");
  status("Entrando…");
  const data=await request({name:el("nick").value.trim(),code:el("code").value.trim()});
  cameraAllowed=data.camera===true;
  await room.connect(data.url,data.token,{autoSubscribe:false});
  if(el("audiooutput").value)await room.switchActiveDevice("audiooutput",el("audiooutput").value).catch(()=>{el("device-status").textContent="Usando a saída padrão do sistema.";});
  await room.startAudio();
  status("Conectado");
});
action("mic",()=>room.localParticipant.setMicrophoneEnabled(!room.localParticipant.isMicrophoneEnabled,micOptions()));
action("camera",()=>room.localParticipant.setCameraEnabled(!room.localParticipant.isCameraEnabled,{deviceId:el("videoinput").value || undefined}));
action("share",()=>room.localParticipant.setScreenShareEnabled(!room.localParticipant.isScreenShareEnabled,screenCaptureOptions));
action("switch",async()=>{const result=await switchScreen(room.localParticipant,{isActive:()=>room.state==="connected"});if(result.warning)status(result.warning);});
action("listen",()=>room.startAudio());
action("leave",()=>room.disconnect());
window.addEventListener("pagehide",()=>room.disconnect());

async function request(body){
  const response=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify(body)})
  const data=await response.json()
  if(!response.ok)throw new Error(data.error||'Falha ao acessar a sala.')
  return data
}
action('create',async()=>{
  if(el('code').value&&!confirm('Substituir o código neste campo por um novo? A sala anterior continuará disponível.'))return
  el('code').value=(await request({action:'create'})).code
  status('Código criado. Copie e envie aos amigos. Depois clique em Entrar na chamada.')
})
el('copy').onclick=async()=>{
  const code=el('code').value.trim()
  if(!code){status('Crie uma sala ou cole um código primeiro.');return}
  try{await navigator.clipboard.writeText(code);status('Código copiado.')}
  catch{el('code').select();status('Copie o código manualmente.')}
}
el('logout').onclick=async()=>{await room.disconnect();await logoutUser();location.replace('/voice.html')}
const feedback=el('feedback')
const form=el('login')
function lock(active){form.querySelectorAll('button').forEach(b=>b.disabled=active)}
function authMessage(code,mode){
  const messages={
    'auth/email-already-in-use':'Este e-mail já tem conta no InsertCoin. Clique em Entrar com a senha antiga ou em Esqueci minha senha.',
    'auth/invalid-email':'Confira o formato do e-mail.',
    'auth/weak-password':'Use uma senha com pelo menos 6 caracteres.',
    'auth/password-does-not-meet-requirements':'A senha não atende aos requisitos. Tente uma senha mais longa com maiúsculas, minúsculas, números e símbolos.',
    'auth/too-many-requests':'Muitas tentativas. Aguarde antes de tentar novamente.',
    'auth/network-request-failed':'Sem conexão com o serviço de contas. Verifique a rede e tente novamente.',
    'auth/operation-not-allowed':'O serviço de contas está com esta opção desativada. Avise o responsável pelo site.',
    'auth/user-disabled':'Conta desativada. Procure o responsável pelo site.'
  }
  if(['auth/invalid-credential','auth/wrong-password','auth/user-not-found'].includes(code))
    return 'Confira seu e-mail e sua senha ou clique em Esqueci minha senha.'
  if(messages[code])return messages[code]
  const label=mode==='signup'?'criar a conta':mode==='reset'?'enviar o e-mail':'entrar'
  return 'Não foi possível '+label+'. Código: '+(/^auth\/[a-z-]+$/.test(code)?code:'erro inesperado')
}
async function authenticate(mode){
  if(!el('email').reportValidity()||(mode!=='reset'&&!form.reportValidity()))return
  lock(true)
  feedback.textContent='Aguarde…'
  const email=el('email').value.trim()
  try{
    if(mode==='reset'){
      await resetPassword(email)
      feedback.textContent='Confira seu e-mail e a pasta de spam.'
      return
    }
    const result=await (mode==='signup'?registerUser:loginUser)(email,el('password').value)
    user=result.user
    // The recovery button has id="reset" and masks form.reset().
    el('password').value=''
    feedback.textContent=''
    allowed=true
    cameraAllowed=true
    el('gate').hidden=true
    document.querySelector('main').hidden=false
    devices().catch(()=>{})
    status('Cole o código ou crie uma sala. Microfone e câmera começam desligados.')
    render()
    el('nick').focus()
  }catch(e){
    feedback.textContent=authMessage(e.code,mode)
    if(e.code==='auth/email-already-in-use')form.querySelector('[type=submit]').focus()
  }finally{lock(false)}
}
form.onsubmit=e=>{e.preventDefault();authenticate('login')}
el('signup').onclick=()=>authenticate('signup')
el('reset').onclick=()=>authenticate('reset')
await setPersistence(auth,inMemoryPersistence)
feedback.textContent='Já usava o InsertCoin? Sua conta anterior continua válida. Use Entrar ou Esqueci minha senha.'
lock(false)
render()
