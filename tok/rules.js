/* Цени, уреди и сметки. Сменят се само тук. Prices, appliances and the maths: edit here.
   Цените са с мрежови услуги и ДДС, по Решение № Ц-13 на КЕВР, в сила от 1 юли 2026 до 30 юни 2027 г. */
const CHECKED='18 декември 2026 г.';
const CO={eh:['Електрохолд (София и Западна България)',.15425,.09192],evn:['ЕВН (Пловдив и Югоизточна България)',.1546,.09226],ep:['Енерго-Про (Варна и Североизточна България)',.15512,.0928]};
const SRC=[['Цени с ДДС по доставчик, решение Ц-13 на КЕВР','https://selectra.bg/noshtna-tarifa'],['Енерго-Про: цени от 1 юли 2026 г.','https://www.energo-pro.bg/en/novini/kevr-utvrdi-novi-ceni-na-elektroenergiyata-ot-1-yuli-2026-g'],['БТА: жалбите за високи сметки идват от отопление с ток','https://www.bta.bg/en/news/1077071-electric-heating-drives-98-of-complaints-over-high-power-bills']];
const DAYS=30.4,WEEK=DAYS/7,COP=2.5,DEG=.06;
const GROUPS=[['heat','Отопление'],['water','Топла вода'],['kitchen','Кухня'],['wash','Пране и съдове'],['other','Друго']];
/* u: h = часа на ден (мощност × k), w = пъти седмично (kWh за път), d = kWh на ден.
   n: auto = часовете над 16 на ден са нощем, all = всичко нощем, third = 1/3 нощем, shift = човекът избира. */
const APPS=[
 {id:'rad',g:'heat',t:'Радиатор, духалка или конвектор',u:'h',opts:[[1,'1 kW'],[1.5,'1,5 kW'],[2,'2 kW'],[2.5,'2,5 kW']],o:2,k:.7,max:24,n:'auto',cop:1},
 {id:'ac',g:'heat',t:'Климатик за отопление',u:'h',opts:[[.5,'Малка стая'],[.8,'Средна стая'],[1.2,'Голяма стая']],o:1,k:1,max:24,n:'auto',cop:COP},
 {id:'acc',g:'heat',t:'Акумулираща печка',u:'h',opts:[[2,'2 kW'],[3,'3 kW'],[4,'4 kW']],o:1,k:1,max:8,n:'all',cop:1},
 {id:'boil',g:'water',t:'Бойлер',u:'h',opts:[[1.5,'1,5 kW'],[2,'2 kW'],[3,'3 kW']],o:1,k:1,max:12,step:.5,n:'shift'},
 {id:'fridge',g:'kitchen',t:'Хладилник',u:'d',opts:[[1,'Нов, до 10 години'],[1.8,'Стар, над 10 години']],o:0,n:'third'},
 {id:'freez',g:'kitchen',t:'Фризер',u:'d',opts:[[.9,'Нов'],[1.6,'Стар']],o:0,n:'third'},
 {id:'oven',g:'kitchen',t:'Фурна',u:'h',opts:[[2.2,'Обикновена']],o:0,k:.55,max:4,step:.25,n:0},
 {id:'hob',g:'kitchen',t:'Котлони',u:'h',opts:[[2,'Обикновени или стъклокерамика'],[1.6,'Индукционни']],o:0,k:.6,max:4,step:.25,n:0},
 {id:'kettle',g:'kitchen',t:'Електрическа кана',u:'w',opts:[[.1,'Една кана вода']],o:0,max:42,n:0},
 {id:'dish',g:'wash',t:'Съдомиялна',u:'w',opts:[[1,'Нормална програма'],[.75,'Еко програма']],o:0,max:14,n:'shift'},
 {id:'wm',g:'wash',t:'Пералня',u:'w',opts:[[.9,'На 40 градуса'],[1.6,'На 60 градуса']],o:0,max:14,n:'shift'},
 {id:'dry',g:'wash',t:'Сушилня',u:'w',opts:[[4,'Обикновена'],[1.6,'С термопомпа']],o:0,max:14,n:'shift'},
 {id:'tv',g:'other',t:'Телевизор',u:'h',opts:[[.1,'Обикновен']],o:0,k:1,max:24,n:'auto'},
 {id:'pc',g:'other',t:'Компютър',u:'h',opts:[[.15,'Настолен'],[.05,'Лаптоп']],o:0,k:1,max:24,n:'auto'},
 {id:'light',g:'other',t:'Осветление в целия дом',u:'h',opts:[[.06,'LED крушки'],[.36,'Стари крушки']],o:0,k:1,max:24,n:'auto'}];
const UNIT={h:'ч. на ден',w:'пъти седмично'};
// Примерно домакинство: 2-3 души в панелен апартамент, отопление с климатик
const EXAMPLE={co:'eh',bill:'',on:{ac:{v:8},boil:{v:3},fridge:{},oven:{v:.5},hob:{v:1},kettle:{v:14},wm:{v:3},tv:{v:5},light:{v:5}}};
const DEF={h:4,w:3};

const app=id=>APPS.find(a=>a.id===id);
function row(a,s,co){
 const opt=a.opts[s.o??a.o][0],v=+(s.v??DEF[a.u]??1);
 const day=a.u==='h'?opt*a.k*v:a.u==='w'?opt*v/7:opt;
 const ns=a.n==='all'?1:a.n==='third'?1/3:a.n==='shift'?(s.night?1:0):a.n==='auto'&&v>16?(v-16)/v:0;
 const [,d,n]=CO[co],kwh=day*DAYS;
 return {id:a.id,t:a.t,a,kwh,ns,eur:kwh*(d*(1-ns)+n*ns),heat:a.cop?kwh*a.cop:0};
}
function calc(S){
 const rows=Object.entries(S.on).map(([id,s])=>row(app(id),s,S.co)).sort((x,y)=>y.eur-x.eur);
 return {rows,eur:rows.reduce((t,r)=>t+r.eur,0),kwh:rows.reduce((t,r)=>t+r.kwh,0)};
}
function savings(S,R){
 const [,d,n]=CO[S.co],by=id=>R.rows.find(r=>r.id===id),o=[];
 const rad=by('rad');
 if(rad)o.push({id:'ac',t:'Отоплявайте с климатик вместо с радиатор',eur:rad.eur*(1-1/COP),how:'Климатикът дава същата топлина с около 2,5 пъти по-малко ток. При силен студ, под около −5 градуса, разликата намалява.'});
 const heat=R.rows.filter(r=>r.a.cop).reduce((t,r)=>t+r.eur,0);
 if(heat)o.push({id:'deg',t:'Намалете стайната температура с 1 градус',eur:heat*DEG,how:'Всеки градус по-малко спестява около 6% от тока за отопление. 20–21 градуса в дневната обикновено стигат.'});
 const sh=R.rows.filter(r=>r.a.n==='shift'&&!S.on[r.id].night);
 const b=sh.find(r=>r.id==='boil'),rest=sh.filter(r=>r.id!=='boil');
 if(b)o.push({id:'nb',t:'Сложете таймер и грейте бойлера нощем',eur:b.kwh*(d-n),how:'Нощната тарифа е от 22:00 до 6:00 през зимата и от 23:00 до 7:00 през лятото. Таймер за контакт струва няколко евро.'});
 if(rest.length)o.push({id:'nw',t:'Пускайте '+rest.map(r=>r.t.toLowerCase()).join(' и ')+' след 22:00',eur:rest.reduce((t,r)=>t+r.kwh,0)*(d-n),how:'Повечето машини имат отложен старт. Нощем токът е с около 40% по-евтин.'});
 const dry=by('dry');
 if(dry)o.push({id:'dry',t:'Сушете на простор, когато може',eur:dry.eur/2,how:'Ако сушите половината пране на простор, спестявате половината ток на сушилнята.'});
 const l=by('light');
 if(l&&l.a.opts[S.on.light.o??0][0]>.1)o.push({id:'led',t:'Сменете старите крушки с LED',eur:l.eur*(1-.06/.36),how:'LED крушката свети колкото старата с около 6 пъти по-малко ток.'});
 const f=by('fridge');
 if(f&&(S.on.fridge.o??0)===1)o.push({id:'fr',t:'Проверете гумата на стария хладилник',eur:f.eur*.15,how:'Ако вратата не прилепва, хладилникът работи повече. Сменете гумата или почистете решетката отзад.'});
 return o.filter(x=>x.eur>=.5).sort((x,y)=>y.eur-x.eur);
}
// Същата топлина по три начина, € на месец
function heatCompare(S,R){
 const [,d,n]=CO[S.co],h=R.rows.reduce((t,r)=>t+r.heat,0)||10*DAYS;
 return {heat:h,list:[['Радиатор или духалка',h*d],['Акумулираща печка (нощен ток)',h*n],['Климатик',h/COP*d]]};
}
if(typeof module!=='undefined')module.exports={CO,APPS,EXAMPLE,calc,savings,heatCompare,row};
