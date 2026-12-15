import boxOpen from '../sfx/box-open.wav';
import latchClick from '../sfx/latch-click.wav';
import partsRustle from '../sfx/parts-rustle.wav';

let audio;
let click;
const samples={boxOpen,latchClick,partsRustle};
const buffers=new Map();
const loading=new Map();

export function prepareLatchSound(activate=true){
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!Audio)return;
 try{
  if(!audio){
   audio=new Audio();
   click=audio.createBuffer(1,Math.ceil(audio.sampleRate*.038),audio.sampleRate);
   const waveform=click.getChannelData(0);
   for(let i=0;i<waveform.length;i++){
    const time=i/audio.sampleRate;
    waveform[i]=((Math.random()*2-1)*.55+Math.sin(2*Math.PI*880*time)*.45)*Math.exp(-time*155);
   }
   for(const [name,bytes] of Object.entries(samples)){
    const pending=audio.decodeAudioData(bytes.slice().buffer).then(buffer=>{
     buffers.set(name,buffer);return buffer;
    }).catch(()=>null);
    loading.set(name,pending);
   }
  }
  if(activate&&audio.state==='suspended')audio.resume().catch(()=>{});
 }catch{}
}

export function playLatchClick(pitch,gain=1){
 const recorded=buffers.get('latchClick');
 playBuffer(recorded||click,pitch,gain*(recorded ? .24 : .32));
}

function playBuffer(buffer,pitch,level){
 if(audio?.state!=='running'||!buffer)return;
 const source=audio.createBufferSource();
 const gain=audio.createGain();
 source.buffer=buffer;source.playbackRate.value=pitch;gain.gain.value=level;
 source.connect(gain);gain.connect(audio.destination);
 source.onended=()=>{source.disconnect();gain.disconnect();};
 source.start();
}
export function playUnboxingSound(name){
 const buffer=buffers.get(name);
 const level=name==='boxOpen' ? .29 : .20;
 if(buffer&&audio?.state==='running'){playBuffer(buffer,1,level);return;}
 const start=performance.now();
 const ready=audio?.state==='suspended'?audio.resume().catch(()=>{}):null;
 Promise.all([loading.get(name),ready]).then(([decoded])=>{
  if(performance.now()-start<500)playBuffer(decoded,1,level);
 });
}

function tone(hz,level,length,type='sine',delay=0){
 if(audio?.state!=='running')return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
 osc.type=type;osc.frequency.value=hz;
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.006);
 gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+length+.01);
 osc.onended=()=>{osc.disconnect();gain.disconnect()};
}
export function padSound(){
 prepareLatchSound();tone(523,.05,.115,'triangle');tone(784,.044,.18,'triangle',.085);
}
export function rainTapSound(){
 prepareLatchSound();tone(920,.042,.11);tone(730,.032,.15,'sine',.108);tone(585,.022,.17,'sine',.23);
}
export function bootBeep(){tone(987,.064,.26,'square');tone(1974,.019,.19)}
export function seatSound(id,pitch){
 playLatchClick(pitch,.86);
 if(['power','gpu','lid','ssd'].includes(id)){
  tone(364,.083,.15);tone(1182,.034,.21,'sine',.009);
 }else if(id==='powerCable')playBuffer(buffers.get('partsRustle'),1.85,.075);
 else tone(['crt','board','stand'].includes(id)?114:226,.084,.085,'triangle');
}
let rain;
export function rainLevel(quiet){
 if(!audio)return;
 if(!rain){
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
  const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buffer.getChannelData(0);
  let brown=0;
  for(let i=0;i<data.length;i++){
   const n=Math.random()*2-1;
   brown=.975*brown+.025*n;
   data[i]=brown+n*.17;
  }
  rain=audio.createGain();rain.gain.value=0;
  source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=3400;
  source.connect(filter).connect(rain).connect(audio.destination);source.start();
 }
 rain.gain.setTargetAtTime(document.hidden?0:quiet ? .108 : .038,audio.currentTime,.37);
}
