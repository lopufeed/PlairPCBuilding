import {t} from './locale.mjs';
export const assemblyTasks=[
 {id:'board',clue:t('Что соединяет процессор, память и накопитель?','What connects the CPU, memory and storage?'),hint:t('Самая большая плата с разъёмами','The largest board with lots of connectors')},
 {id:'cpu',clue:t('Какая деталь выполняет команды программ?','Which part runs program instructions?'),hint:t('Квадратный чип с треугольником в углу','A square chip with a triangle in one corner')},
 {id:'cooler',clue:t('Что отводит тепло от процессора?','What draws heat away from the CPU?'),hint:t('Вентилятор на ребристом радиаторе','A fan on a finned heatsink')},
 {id:'ram',clue:t('Где временно хранятся данные открытых программ?','Where do running programs keep temporary data?'),hint:t('Длинная планка с прорезью между контактами','A long stick with a notch between the contacts')},
 {id:'ssd',clue:t('Где хранятся файлы после выключения ПК?','Where do files stay when the PC is off?'),hint:t('Короткая плата с отверстием под винт','A short board with a screw hole')},
 {id:'power',clue:t('Что преобразует напряжение из розетки для деталей ПК?','What converts wall power for the PC components?'),hint:t('Металлическая коробка с прорезями','A metal box with vents')},
 {id:'powerCable',clue:t('Что соединяет блок питания с материнской платой?','What connects the power supply to the motherboard?'),hint:t('Пучок проводов со штекером','A bundle of wires with a plug')},
 {id:'gpu',clue:t('Какая плата обрабатывает графику?','Which card processes graphics?'),hint:t('Плата с вентилятором и портами','A board with a fan and video ports')},
 {id:'lid',clue:t('Что закрывает корпус сверху и защищает платы от пыли?','What covers the case to keep dust out?'),hint:t('Светлая панель с прорезями по краям','A light panel with vents along the edges')},
 {id:'stand',clue:t('Что удерживает монитор над корпусом?','What holds the monitor above the case?'),hint:t('Широкая опора с короткой ножкой','A wide base with a short stem')},
 {id:'crt',clue:t('Что направляет луч на экран старого монитора?','What directs a beam at the screen in a CRT monitor?'),hint:t('Синий блок с прорезями по бокам','A blue unit with vents on the sides')},
 {id:'bezel',clue:t('Что закрывает крепления по краям монитора?','What hides the fasteners around the screen?'),hint:t('Светлая рамка с пустой серединой','A light frame with an open center')},
 {id:'display',clue:t('Что светится под лучом кинескопа?','What lights up when the electron beam hits it?'),hint:t('Плоская тёмная панель','A flat, dark panel')},
 {id:'keyboard',clue:t('Чем вводят буквы и команды?','What do you use to enter letters and commands?'),hint:t('Длинный пробел и цветные клавиши','A long space bar and colorful keys')}
];

export function nextAssemblyTask(parts){
 return assemblyTasks.find(task=>parts.some(part=>part.id===task.id&&!part.installed));
}

const alternate=[
 t('На какой плате находятся сокет и слоты памяти?','Which board has the CPU socket and memory slots?'),
 t('Какой чип выполняет вычисления?','Which chip performs calculations?'),
 t('Что охлаждает процессор с помощью радиатора и вентилятора?','What cools the CPU with a heatsink and fan?'),
 t('Какая память теряет данные при отключении питания?','Which memory loses its data when the power goes off?'),
 t('На какой накопитель устанавливают систему?','Which drive holds the operating system?'),
 t('Что превращает переменный ток в постоянный для питания ПК?','What converts AC to DC for the PC?'),
 t('Через какой кабель плата получает питание?','Which cable powers the motherboard?'),
 t('Что строит кадры игры и передаёт их на монитор?','What renders game frames and sends them to the monitor?'),
 t('Чем накрыть шасси перед установкой монитора?','What goes over the chassis before the monitor?'),
 t('На что поставить кинескоп?','What supports the picture tube?'),
 t('В какой детали старого монитора возникает пучок электронов?','Which part of a CRT monitor produces an electron beam?'),
 t('Какая деталь обрамляет экран?','Which part frames the screen?'),
 t('На какой части монитора появляется изображение?','Where does the image appear on a monitor?'),
 t('Чем набирают текст?','What do you type on?')
];
const original=assemblyTasks.map(task=>task.clue);
let choices=null;
export function refreshQuestions(){
 const previous=choices;
 choices=assemblyTasks.map((task,i)=>{
  const change=previous?Math.random()<.7:Math.random()<.5;
  const variant=previous?previous[i]!==change:change;
  task.clue=variant?alternate[i]:original[i];
  return variant;
 });
}
