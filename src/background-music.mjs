export function setupBackgroundMusic(app,audio,toggle){
 let shouldAutostart=true;
 audio.volume=.24;
 const update=()=>toggle.setAttribute('aria-pressed',String(!audio.paused));
 const play=()=>{audio.play().catch(update);};
 audio.addEventListener('play',update);
 audio.addEventListener('pause',update);
 audio.addEventListener('error',update);

 toggle.addEventListener('click',()=>{
  shouldAutostart=false;
  if(audio.paused)play();
  else audio.pause();
 });
 app.addEventListener('click',event=>{
  if(!shouldAutostart||!event.target.closest('button'))return;
  shouldAutostart=false;
  play();
 });
}
