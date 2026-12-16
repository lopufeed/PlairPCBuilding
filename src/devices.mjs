import {t} from './locale.mjs';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {softBox} from './soft-box.mjs';
import {makeMemorySlot} from './memory-slot.mjs';
import {makeCpuSocket} from './cpu-socket.mjs';
import {makeCpuCooler} from './cpu-cooler.mjs';
import {makeGraphicsCard} from './graphics-card.mjs';
import {makeM2Ssd} from './m2-ssd.mjs';
import {makeBootIndicators} from './pc-boot.mjs';
import {makePowerCable} from './power-cable.mjs';
// Original Three.js assembly models inspired by Anatomy's instrument vocabulary.
function kit(softEdges=false){
 const root=new T.Group(),modules={},names={},parts=[],motions=[];let count=0;
 const palette={steel:[0xaab9c4,.86,.27],bright:[0xe0e8eb,.86,.22],dark:[0x293844,.75,.4],teal:[0x366b70,.55,.36],copper:[0xbe8052,.8,.3],brass:[0xc4a16a,.8,.3],black:[0x111a20,.15,.54],ivory:[0xd1cbb5,.25,.4],red:[0xb65042,.4,.35],blue:[0x4b8b9a,.5,.3]};
 const mats=Object.fromEntries(Object.entries(palette).map(([k,[color,metalness,roughness]])=>[k,new T.MeshStandardMaterial({color,metalness,roughness})]));
 const material=m=>typeof m==='string'?mats[m]:m;
 function mesh(g,geo,m='steel',p=[0,0,0]){const o=new T.Mesh(geo,material(m));o.position.set(...p);o.castShadow=true;o.receiveShadow=true;g.add(o);parts.push(o);count++;return o;}
 function box(g,p,s,m='steel'){return mesh(g,softEdges?softBox(...s):new T.BoxGeometry(...s),m,p);}
 function cyl(g,p,r,h,m='steel',axis='y',rt=r,n=40){const o=mesh(g,new T.CylinderGeometry(rt,r,h,n),m,p);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o;}
 function torus(g,p,r,t=.04,m='steel',axis='y'){const o=mesh(g,new T.TorusGeometry(r,t,8,56),m,p);if(axis==='y')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o;}
 function rod(g,a,b,r=.05,m='steel'){const a1=new T.Vector3(...a),b1=new T.Vector3(...b);const o=cyl(g,a1.clone().add(b1).multiplyScalar(.5).toArray(),r,a1.distanceTo(b1),m);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b1.sub(a1).normalize());return o;}
 function pipe(g,points,r=.06,m='copper'){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),40,r,10,false),m);}
 function bolts(g,p,r,n=12,axis='y'){for(let i=0;i<n;i++){const a=i*2*Math.PI/n;const q=axis==='y'?[p[0]+r*Math.cos(a),p[1],p[2]+r*Math.sin(a)]:axis==='z'?[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a),p[2]]:[p[0],p[1]+r*Math.cos(a),p[2]+r*Math.sin(a)];cyl(g,q,.055,.065,'bright',axis,.055,6);}}
 function part(id,name){const module=new T.Group(),inner=new T.Group();module.add(inner);root.add(module);modules[id]=module;names[id]=name;return inner;}
 function group(parent,p=[0,0,0]){const g=new T.Group();g.position.set(...p);parent.add(g);return g;}
 function base(w=7,d=4){const g=new T.Group();root.add(g);box(g,[0,.12,0],[w,.24,d],'dark');for(const x of [-w/2+.35,w/2-.35])for(const z of [-d/2+.35,d/2-.35]){cyl(g,[x,.02,z],.18,.16,'black');cyl(g,[x,.28,z],.075,.08,'bright','y',.075,6);}return g;}
 function finish(camera){return{root,modules,names,rotors:[],hot:[],parts,mats,count,camera,update:(time,power)=>motions.forEach(fn=>fn(time,power))};}
 return{root,modules,names,mats,parts,motions,mesh,box,cyl,torus,rod,pipe,bolts,part,group,base,finish};
}
function waves(){
 const k=kit(),{box,cyl,torus,rod,pipe,part,group}=k;k.base(7,5);
 let g=part('legs','Опоры резервуара');for(const x of [-2.65,2.65])for(const z of [-1.8,1.8]){rod(g,[x,.3,z],[x,1.5,z],.11);cyl(g,[x,.4,z],.2,.15,'brass');}
 g=part('tank','Рама резервуара');for(const x of [-2.7,2.7])box(g,[x,1.5,0],[.16,.45,3.8],'teal');for(const z of [-1.85,1.85])box(g,[0,1.5,z],[5.55,.45,.16],'teal');box(g,[0,1.3,0],[5.4,.08,3.65],'bright');for(let i=0;i<22;i++){box(g,[-2.5+i*.24,1.74,1.85],[.025,.015,i%5===0?.14:.07],'bright');}for(const x of [-2.7,2.7])for(const z of [-1.7,0,1.7])cyl(g,[x,1.75,z],.05,.06,'brass','y',.05,6);
 g=part('water','Прозрачная ванна');const waterMat=new T.MeshStandardMaterial({color:0x3f98a6,metalness:.55,roughness:.16,transparent:true,opacity:.78,side:T.DoubleSide});const water=k.mesh(g,new T.PlaneGeometry(5.25,3.5,60,40),waterMat,[0,1.5,0]);water.rotation.x=-Math.PI/2;for(const x of [-2.6,2.6])box(g,[x,1.48,0],[.04,.26,3.5],'blue');for(const z of [-1.73,1.73])box(g,[0,1.48,z],[5.2,.26,.04],'blue');const original=water.geometry.attributes.position.array.slice();
 g=part('bridge','Мост генератора');for(const x of [-2.7,2.7])box(g,[x,2,-.9],[.15,1,.23],'dark');box(g,[0,2.45,-.9],[5.6,.16,.3],'steel');
 g=part('motor','Эксцентриковый привод');cyl(g,[0,2.75,-.9],.3,.85,'teal','x');for(let i=0;i<10;i++)torus(g,[-.35+i*.075,2.75,-.9],.31,.025,'dark','x');cyl(g,[.55,2.75,-.9],.22,.1,'brass','x');
 g=part('dippers','Волнообразующие штоки');const dips=group(g);rod(dips,[-.85,2.15,-.85],[.85,2.15,-.85],.06);for(const x of [-.75,.75]){rod(dips,[x,2.15,-.85],[x,1.48,-.85],.045);cyl(dips,[x,1.48,-.85],.15,.08,'dark');}
 g=part('lamp-post','Стойка подсветки');rod(g,[2.9,.3,-1.8],[2.9,4.2,-1.8],.09);rod(g,[2.9,4.2,-1.8],[0,4.2,-.5],.09);cyl(g,[2.9,.45,-1.8],.25,.3,'teal');
 g=part('lamp','Осветитель');cyl(g,[0,3.97,-.5],.54,.35,'dark','y',.35);const lampMat=new T.MeshStandardMaterial({color:0xf2e4bd,emissive:0xffd89c,emissiveIntensity:0});cyl(g,[0,3.78,-.5],.48,.03,lampMat);
 g=part('control','Блок частоты');box(g,[2.3,.65,1.9],[1.1,.65,.65],'teal');cyl(g,[2.1,.65,2.25],.15,.08,'brass','z');pipe(g,[[2.6,.7,1.8],[3,.8,1],[3,1.9,-.9],[.3,2.5,-.9]],.035,'black');
 k.motions.push((t,p)=>{dips.position.y=Math.sin(t*3)*.04*p;lampMat.emissiveIntensity=p*2;const a=water.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=original[i*3],y=original[i*3+1];const r1=Math.hypot(x-.75,y-.85),r2=Math.hypot(x+.75,y-.85);a.setZ(i,p*.028*(Math.sin(r1*9-t*3)+Math.sin(r2*9-t*3)));}a.needsUpdate=true;water.geometry.computeVertexNormals();});return k.finish({target:[0,2,0],span:8,distance:18});
}
function computer(){
 const k=kit(true),{box,cyl,pipe,part}=k;
 const casePlastic=new T.MeshStandardMaterial({color:0xcfc7b3,roughness:.69});
 casePlastic.userData.keepFinish=true;
 const brushedSteel=new T.MeshStandardMaterial({color:0xabbac3,metalness:.56,roughness:.41});
 brushedSteel.userData.keepFinish=true;
 let g=part('chassis',t('Шасси компьютера','PC chassis'));const chassis=g;
 k.mesh(g,new RoundedBoxGeometry(4.43,.30,3.04,2,.07),'dark',[0,.24,-.08]);
 k.mesh(g,new RoundedBoxGeometry(4.36,.27,.25,2,.06),casePlastic,[0,.36,1.31]);
 for(const x of [-1.76,1.76])for(const z of [-1.15,1.03]){
  cyl(g,[x,.063,z],.21,.112,'black','y',.24,16);
 }
 box(g,[0,.55,-.1],[4.4,.35,3],casePlastic);
 for(const x of [-2.145,2.145])box(g,[x,1.17,-.1],[.11,.90,3],casePlastic);
 box(g,[0,1.17,-1.55],[4.18,.90,.10],'dark');
 const fascia=k.group(g);
 fascia.name='case-front';
 k.mesh(fascia,new RoundedBoxGeometry(4.21,.90,.129,1,.04),casePlastic,[0,1.17,1.345]);
 box(fascia,[-1.11,1.23,1.413],[1.56,.23,.018],'dark');
 box(fascia,[-1.18,1.25,1.425],[1.22,.041,.012],'steel');
 for(let i=0;i<11;i++)box(fascia,[.52+i*.125,1.17,1.416],[.053,.39,.018],'dark');

 g=part('board',t('Системная плата','Motherboard'));const board=g;box(g,[0,.79,-.35],[3.6,.09,2.2],'teal');for(let i=0;i<18;i++){const x=-1.5+(i%6)*.55,z=-1+(i/6|0)*.65;if(x<-1.2||(x>=0&&z<-.2)||(Math.abs(x+.53)<.7&&Math.abs(z+.38)<.77)||(z>.25&&x<.7))continue;box(g,[x,.87,z],[.32,.08,.28],'black');for(let j=0;j<4;j++)box(g,[x-.17+j*.1,.87,z+.18],[.025,.04,.1],'brass');}
 for(const x of [-1.69,1.69])for(const z of [-1.34,.62]){
  cyl(board,[x,.841,z],.063,.012,'brass','y',.063,12);
  cyl(board,[x,.851,z],.031,.01,'dark','y',.031,10);
 }
 for(let i=0;i<4;i++)box(board,[1.36,.839,-1.34+i*.046],[i===0?.34:.21,.006,.018],'ivory');
 const cpu=makeCpuSocket(k,board,part('cpu',t('Процессор','Processor')));
 const cooler=makeCpuCooler(k,board,part('cooler',t('Кулер','CPU cooler')),cpu.chipCenter);
 const memory=makeMemorySlot(k,board,part('ram',t('Оперативная память','RAM')));
 const gpu=makeGraphicsCard(k,board,part('gpu',t('Видеокарта','Graphics card')));
 g=part('power',t('Блок питания','Power supply'));box(g,[1.25,1.05,.55],[1.15,.65,.85],brushedSteel);for(let i=0;i<9;i++)box(g,[.8+i*.11,1.39,.55],[.025,.012,.65],'dark');
 box(g,[1.25,1.05,.979],[1.04,.52,.028],'dark');
 box(g,[1.25,1.05,.996],[.43,.31,.022],'brass');
 for(const x of [.83,1.67])for(const y of [.88,1.22])cyl(g,[x,y,1],.032,.022,'bright','z');
 const powerCable=makePowerCable(k,board,g,part('powerCable',t('Кабель питания платы','Motherboard power cable')));
 const ssd=makeM2Ssd(k,board,part('ssd',t('SSD M.2','M.2 SSD')));
 g=part('lid',t('Крышка корпуса','Case cover'));
 k.mesh(g,new RoundedBoxGeometry(4.43,.15,3.04,2,.055),casePlastic,[0,1.695,-.08]);
 for(const side of [-1,1]){
  for(let i=0;i<10;i++)box(g,[side*1.65,1.772,-.99+i*.138],[.55,.008,.058],'dark');
  for(const z of [-1.36,1.20])cyl(g,[side*1.98,1.772,z],.05,.012,'steel','y',.05,10);
 }
 g=part('stand',t('Подставка монитора','Monitor stand'));
 k.mesh(g,new RoundedBoxGeometry(2,.12,1.30,2,.05),'ivory',[0,1.83,-.60]);
 cyl(g,[0,2.02,-.56],.40,.26,'dark','y',.34);
 g=part('crt',t('Кинескоп','Picture tube'));
 const enamel=new T.MeshStandardMaterial({color:0x556080,roughness:.65});
 k.mesh(g,new RoundedBoxGeometry(3.2,2.2,1.24,2,.16),enamel,[0,3,-.48]);
 k.mesh(g,new RoundedBoxGeometry(3.18,2.18,.16,2,.075),'dark',[0,3,.18]);
 k.mesh(g,new RoundedBoxGeometry(2.94,1.96,.055,1,.025),'steel',[0,3,.24]);
 k.mesh(g,new RoundedBoxGeometry(2.83,1.85,.04,1,.018),'black',[0,3,.25]);
 cyl(g,[0,3,-1.35],.4,.8,'steel','z',.18);
 for(const side of [-1,1]){
  for(let i=0;i<6;i++)box(g,[side*1.6,3.23+i*.105,-.53],[.018,.052,.65],'dark');
  for(const y of [2.02,3.98])cyl(g,[side*1.52,y,.261],.037,.012,'brass','z');
 }
 for(let i=0;i<9;i++)box(g,[-.72+i*.18,4.102,-.49],[.085,.014,.61],'dark');
 g=part('bezel',t('Рамка экрана','Screen bezel'));for(const x of [-1.7,1.7])box(g,[x,3,.36],[.28,2.55,.35],'ivory');for(const y of [1.82,4.18])box(g,[0,y,.36],[3.6,.22,.35],'ivory');for(let i=0;i<7;i++)box(g,[1.69,2.12+i*.12,.54],[.17,.025,.02],'dark');
 const boot=makeBootIndicators(k,chassis,part('display',t('Экран','Screen')));
 for(const id of ['crt','bezel','display'])k.modules[id].children[0].position.y+=.25;
 g=part('keyboard',t('Клавиатура','Keyboard'));
 box(g,[0,.139,2.06],[3.6,.25,1.1],'ivory');
 box(g,[0,.266,2.06],[3.33,.025,.97],'dark');
 for(let r=0;r<4;r++)for(let c=0;c<13;c++){
  if(r===3&&c>3&&c<10)continue;
  const space=r===3&&c===3;
  const cap=r===0&&c===0?'red':c===12&&r===2?'blue':(c===0||c===12||r===3&&!space)?'steel':'ivory';
  box(g,[((space?6:c)-6)*.25,.324,1.715+r*.23],[space?1.725:.225,.115,.195],cap);
 }
 pipe(g,[[1.78,.148,1.69],[2.09,.12,1.65],[2.37,.17,1.44],[2.39,.51,.84],[2.16,.54,.79]],.025,'black');
 k.motions.push(t=>{cooler.turnFan(t);gpu.turnFan(t);});return {...k.finish({target:[0,2,0],span:7,distance:17}),memory,cpu,cooler,gpu,powerCable,ssd,boot};
}
function arcade(){
 const k=kit(),{box,cyl,pipe,part,group}=k;k.base(4.8,4.2);
 k.mats.teal.color.setHex(0x148780);k.mats.teal.metalness=.08;k.mats.teal.roughness=.66;
 k.mats.ivory.color.setHex(0xf4d6a0);k.mats.ivory.metalness=.05;
 k.mats.red.color.setHex(0xd42e24);k.mats.red.metalness=.06;
 const rounded=(g,p,s,r,mat)=>k.mesh(g,new RoundedBoxGeometry(...s,2,r),mat,p);
 let g=part('floor','Нижнее шасси');rounded(g,[0,.55,0],[3.2,.5,2.8],.12,'dark');for(const x of [-1.3,1.3])cyl(g,[x,.35,.9],.15,.2,'black');
 const profile=[[-1.42,.4],[1.48,.4],[1.48,2.72],[1.82,2.94],[1.82,3.15],[.96,3.42],[.46,4.91],[1.1,5.42],[1.67,5.56],[1.67,6.12],[-1.42,6.12]];
 const side=new T.Shape(profile.map(([z,y])=>new T.Vector2(z,y)));
 for(const [id,name,x] of [['left','Левая боковина',-1.6],['right','Правая боковина',1.6]]){
  g=part(id,name);
  const panel=k.mesh(g,new T.ExtrudeGeometry(side,{depth:.13,bevelSize:.045,bevelThickness:.045,bevelSegments:2,steps:1}),'teal',[x+.065,0,0]);panel.rotation.y=-Math.PI/2;
  for(let i=1;i<profile.length-1;i++){const [z,y]=profile[i],[z2,y2]=profile[i+1];k.rod(g,[x,y,z],[x,y2,z2],.062,'ivory');}
  for(const [z,y] of [[1.14,.77],[-1.14,.77],[-1.14,5.78],[.93,5.63]])cyl(g,[x+Math.sign(x)*.097,y,z],.05,.036,'bright','x');
 }
 g=part('back','Задняя панель');box(g,[0,3.1,-1.38],[3.1,5.25,.13],'dark');for(let i=0;i<12;i++)box(g,[-1.1+i*.2,4,-1.47],[.08,.8,.02],'black');
 g=part('logic','Игровая плата');box(g,[0,1.3,-.9],[2.4,1.3,.08],'teal');for(let i=0;i<12;i++)box(g,[-.9+(i%4)*.6,.9+(i/4|0)*.35,-.82],[.4,.2,.08],'black');pipe(g,[[-1,1.3,-.8],[-1.3,2,-.5],[-1.3,3.5,0]],.05,'copper');
 g=part('crt','Монитор');rounded(g,[0,4.1,-.25],[2.9,2,1.4],.17,'dark');cyl(g,[0,4,-1],.35,.4,'steel','z');for(const x of [-1.32,1.32])for(const y of [3.31,4.89])cyl(g,[x,y,.46],.064,.06,'bright','z');
 const darkGlass=new T.MeshStandardMaterial({color:0x254652,emissive:0x35718f,emissiveIntensity:0,roughness:.27});
 g=part('screen','Стекло экрана');rounded(g,[0,4.1,.48],[2.52,1.65,.14],.065,darkGlass);const pixels=group(g);const ball=box(pixels,[0,4.1,.575],[.12,.12,.025],'ivory');const bat1=box(pixels,[-1.1,4,.575],[.08,.4,.025],'bright'),bat2=box(pixels,[1.1,4,.575],[.08,.4,.025],'bright');for(let i=0;i<9;i++)box(pixels,[0,3.4+i*.17,.575],[.025,.08,.015],'teal');
 g=part('deck','Панель управления');rounded(g,[0,2.95,1.15],[3.14,.25,1.42],.105,'ivory');rounded(g,[0,3.085,1.15],[2.94,.075,1.23],.032,'teal');for(const x of [-1.39,1.39])cyl(g,[x,3.13,1.6],.048,.025,'bright');
 g=part('joystick','Джойстик');cyl(g,[-.7,3.12,1.15],.25,.08,'black');cyl(g,[-.7,3.35,1.15],.055,.45,'bright');k.mesh(g,new T.SphereGeometry(.16,20,12),'red',[-.7,3.6,1.15]);
 g=part('buttons','Кнопочный блок');for(let i=0;i<4;i++){const x=.3+(i%2)*.5,z=.9+(i/2|0)*.5;cyl(g,[x,3.13,z],.17,.08,'black');cyl(g,[x,3.20,z],.135,.08,i%2?'brass':'red');}
 g=part('coin','Монетоприёмник');box(g,[0,1.7,1.43],[2.3,1.9,.14],'teal');box(g,[.4,1.9,1.54],[.45,.65,.12],'dark');box(g,[.4,2.02,1.62],[.24,.04,.03],'black');cyl(g,[.4,1.73,1.64],.09,.04,'red','z');
 g=part('speaker','Акустический модуль');box(g,[0,5.25,.5],[2.8,.4,.3],'dark');for(const x of [-.85,.85]){cyl(g,[x,5.25,.68],.18,.04,'black','z');for(let j=0;j<5;j++)box(g,[x,5.12+j*.06,.72],[.3,.018,.02],'steel');}
 g=part('marquee','Световая панель');rounded(g,[0,5.9,1.65],[3.1,.56,.18],.08,'ivory');const marqueemat=new T.MeshStandardMaterial({color:0xb47228,emissive:0xffb84a,emissiveIntensity:0});rounded(g,[0,5.9,1.76],[2.86,.37,.09],.041,marqueemat);
 k.motions.push((t,p)=>{pixels.visible=p>.25;darkGlass.emissiveIntensity=p*.92;marqueemat.emissiveIntensity=p*1.38;ball.position.x=Math.sin(t*.65)*.9;ball.position.y=4.1+Math.sin(t*1.1)*.65;bat1.position.y=4.1+Math.sin(t*.7)*.55;bat2.position.y=4.1+Math.cos(t*.65)*.55;});return k.finish({target:[0,3.05,0],span:4.7,distance:12.5});
}
function hand(){
 const k=kit(),{box,cyl,torus,rod,pipe,part,group}=k;k.base(7,5);
 let g=part('pedestal','Опорная тумба');cyl(g,[0,.65,0],1.25,.7,'teal');k.bolts(g,[0,1.02,0],1.05,16);
 g=part('wrist','Поворотное запястье');cyl(g,[0,1.2,0],.72,.4,'dark');torus(g,[0,1.4,0],.72,.05,'brass');
 g=part('palm','Корпус ладони');box(g,[0,1.65,0],[2.4,.45,2.1],'steel');for(const x of [-1,1])for(const z of [-.8,.8])cyl(g,[x,1.9,z],.07,.07,'dark','y',.07,6);
 g=part('actuator','Гидропривод');cyl(g,[0,2.05,-.4],.24,1.5,'teal','x');cyl(g,[.9,2.05,-.4],.09,.45,'bright','x');for(const x of [-.6,.6])box(g,[x,1.88,-.4],[.15,.2,.6],'dark');
 g=part('manifold','Гидравлический коллектор');box(g,[0,1.8,-1.15],[1.8,.3,.3],'dark');for(let i=0;i<4;i++){cyl(g,[-.6+i*.4,2,-1.15],.09,.16,'brass');pipe(g,[[-.6+i*.4,2,-1.15],[-.6+i*.4,2.2,-.8],[-.6+i*.4,2.15,.3]],.028,'copper');}
 const fingers=[];
 for(let f=0;f<4;f++){
  const x=-.85+f*.57,z=.82;
  g=part('knuckle'+f,`Шарнир пальца ${f+1}`);cyl(g,[x,1.95,z],.19,.42,'dark','x');cyl(g,[x-.23,1.95,z],.11,.05,'brass','x');
  g=part('finger'+f,`Сегменты пальца ${f+1}`);const upper=group(g,[x,1.95,z]);box(upper,[0,.08,.48],[.32,.22,.9],'steel');cyl(upper,[0,.08,.94],.15,.38,'dark','x');const tip=group(upper,[0,.08,.94]);box(tip,[0,-.08,.34],[.29,.22,.65],'bright');box(tip,[0,-.2,.55],[.3,.12,.3],'black');rod(upper,[0,.22,.12],[0,.22,.75],.035,'brass');fingers.push([upper,tip]);
 }
 g=part('thumb','Большой палец');const thumb=group(g,[-1.2,1.75,-.2]);cyl(thumb,[0,0,0],.25,.3,'dark','x');box(thumb,[-.45,.05,.3],[.8,.25,.35],'steel');box(thumb,[-.8,.02,.55],[.35,.25,.6],'bright');
 g=part('cover','Защитная крышка ладони');box(g,[0,2.25,-.1],[1.8,.10,1.25],'teal');for(let i=0;i<7;i++)box(g,[-.65+i*.22,2.31,-.1],[.08,.012,.6],'dark');
 k.motions.push((t,p)=>{fingers.forEach(([a,b],i)=>{const flex=(.5+.5*Math.sin(t*.4-i*.16))*p;a.rotation.x=-flex*.65;b.rotation.x=-flex*.8;});thumb.rotation.y=Math.sin(t*.4)*.22*p;});return k.finish({target:[0,1.4,.5],span:7,distance:16});
}
function rocket(){
 const k=kit(),{box,cyl,torus,rod,pipe,part,group}=k;k.base(7,6);
 // A vertical full-flow rocket engine, assembled as 24 distinct subassemblies.
 let g=part('frame','Рама испытательного стенда');for(const x of [-2.5,2.5]){rod(g,[x,.3,-1],[x,7.3,-1],.16,'teal');rod(g,[x,.3,1.4],[x,6.8,-1],.11,'teal');}box(g,[0,7.3,-1],[5.3,.3,.4],'teal');
 g=part('gimbal','Карданная подвеска');torus(g,[0,6.75,0],.72,.13,'steel');rod(g,[-2.5,6.75,-1],[0,6.75,0],.13);rod(g,[2.5,6.75,-1],[0,6.75,0],.13);k.bolts(g,[0,6.85,0],.7,12);
 g=part('injector','Форсуночная головка');cyl(g,[0,5.65,0],.83,.3,'steel');k.bolts(g,[0,5.82,0],.73,20);for(let i=0;i<18;i++){const a=i*Math.PI/9;cyl(g,[.55*Math.cos(a),5.86,.55*Math.sin(a)],.065,.1,'brass');}
 g=part('chamber','Камера сгорания');cyl(g,[0,4.9,0],.61,1.2,'copper');for(let i=0;i<8;i++)torus(g,[0,4.4+i*.14,0],.62,.025,'dark');
 g=part('throat','Критическое сечение');k.mesh(g,new T.LatheGeometry([new T.Vector2(.62,4.3),new T.Vector2(.42,4.0),new T.Vector2(.38,3.75),new T.Vector2(.5,3.5)],64),'bright');
 g=part('bell','Расширяющаяся часть сопла');const profile=[[.5,3.5],[.62,3.2],[.85,2.85],[1.1,2.5],[1.34,2.2],[1.55,1.95],[1.72,1.7],[1.76,1.65],[1.70,1.65],[1.66,1.75],[1.49,2],[1.28,2.25],[1.04,2.55],[.79,2.9],[.56,3.25],[.44,3.5]];k.mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),80),'steel');
 g=part('lip','Выходной обод');torus(g,[0,1.68,0],1.74,.08,'bright');k.bolts(g,[0,1.67,0],1.75,32);
 for(let sector=0;sector<4;sector++){
  g=part('cooling'+sector,`Охлаждающие каналы ${sector+1}`);
  for(let i=0;i<8;i++){const a=(sector*8+i)*Math.PI/16;pipe(g,[[.63*Math.cos(a),4.4,.63*Math.sin(a)],[.44*Math.cos(a),3.8,.44*Math.sin(a)],[.87*Math.cos(a),2.85,.87*Math.sin(a)],[1.75*Math.cos(a),1.7,1.75*Math.sin(a)]],.018,'copper');}
 }
 for(let i=0;i<2;i++){
  const x=i?-1.2:1.2;
  g=part('pump'+i,i?'Метановый насос':'Кислородный насос');cyl(g,[x,6,0],.45,.85,'dark','y');torus(g,[x,6.45,0],.46,.07,'bright');k.bolts(g,[x,6.52,0],.4,12);for(let j=0;j<8;j++)torus(g,[x,5.7+j*.08,0],.45,.025,'steel');
  g=part('preburner'+i,i?'Метановый газогенератор':'Кислородный газогенератор');cyl(g,[x,5.1,-.7],.25,.9,'copper');torus(g,[x,5.55,-.7],.29,.05,'dark');
  g=part('valve'+i,i?'Клапан метана':'Клапан кислорода');box(g,[x*1.45,5.75,.4],[.45,.55,.45],'steel');cyl(g,[x*1.45,6.15,.4],.18,.3,'dark');
  g=part('feed'+i,i?'Метановая магистраль':'Кислородная магистраль');pipe(g,[[x*1.45,5.75,.4],[x*1.7,6.4,.5],[x*1.5,6.8,0],[x,6.5,0]],.13,'bright');
  g=part('gas'+i,i?'Газовод метана':'Газовод кислорода');pipe(g,[[x,5.1,-.7],[x*.6,4.9,-1],[x*.4,5.45,-.7],[x*.3,5.65,0]],.10,'copper');
 }
 g=part('manifold','Коллектор охлаждения');torus(g,[0,2.2,0],1.36,.08,'dark');pipe(g,[[1.36,2.2,0],[1.65,3,.2],[1.7,4.3,.5],[1.2,5.7,.4]],.075,'bright');
 g=part('controller','Блок управления');box(g,[-2,4.4,.6],[.65,1.0,.45],'teal');for(let i=0;i<6;i++)box(g,[-2.34,4.05+i*.14,.6],[.05,.05,.5],'dark');
 g=part('harness','Жгут датчиков');for(let i=0;i<3;i++)pipe(g,[[-2,4.3+i*.15,.85],[-1.4,4.6+i*.15,1],[0,4.5+i*.15,.65],[.9,5.3+i*.15,.5]],.025,'black');
 const flame=new T.Group();k.root.add(flame);const flameMat=new T.MeshStandardMaterial({color:0xa7d5ff,emissive:0x63a6ff,emissiveIntensity:2,transparent:true,opacity:0,depthWrite:false});const plume=k.mesh(flame,new T.CylinderGeometry(1.25,.4,1.35,40,1,true),flameMat,[0,.95,0]);plume.castShadow=false;flame.userData.effect=true;
 k.motions.push((t,p)=>{flame.visible=p>.02;flameMat.opacity=p*.42;plume.scale.x=plume.scale.z=1+Math.sin(t*7)*.025*p;});flame.visible=false;
 return k.finish({target:[0,3.8,0],span:8,distance:24});
}
export function makeDevice(id){const builders={waves,computer,arcade,hand,rocket};if(!builders[id])throw new Error('Unknown device '+id);return builders[id]();}
