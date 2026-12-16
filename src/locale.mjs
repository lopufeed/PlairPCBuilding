export function languageFor(tag){
 return /^ru(?:[-_]|$)/i.test(tag)?'ru':'en';
}
export const language=languageFor(globalThis.navigator?.language||globalThis.navigator?.languages?.[0]);
export const t=(ru,en)=>language==='ru'?ru:en;

export function localizePage(){
 document.documentElement.lang=language;
 if(language==='ru')return;
 const find=selector=>document.querySelector(selector);
 document.title=find('h1').textContent='PC Assembly';
 find('meta[name="description"]').content='Build a PC in your browser';
 find('#assembly').textContent='Unpack';
 find('#next span').replaceChildren('Order a new',document.createElement('br'),' computer');
 find('#fallback p').textContent='This game needs a browser with 3D support';
 for(const [id,label] of Object.entries({
  viewport:'Workbench with parts around the case',
  'music-toggle':'Radio, toggle music',
  'part-info':'Assembly hint',
  modules:'Parts on the workbench'
 }))find('#'+id).setAttribute('aria-label',label);
}
