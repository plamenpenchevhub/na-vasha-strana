/* Екран: рисува формата и резултата. Screen code; the rules are in rules.js. */
{
const $=i=>document.getElementById(i);
const I={heat:'M4 7v12M9 7v12M14 7v12M19 7v12M3 9h18M3 17h18M9 4q-1-1 0-2M14 4q-1-1 0-2',kids:'M12 3a4 4 0 100 8 4 4 0 000-8zM5 21v-3a5 5 0 015-5h4a5 5 0 015 5v3',tax:'M6 2h9l4 4v16H6zM9 17l6-7M9.500 10.500h.01M14.500 16.500h.01',birth:'M3 11h18a9 7 0 01-18 0zM12 11V3a9 8 0 019 8M8 21h.01M17 21h.01M3 11L1 6',school:'M5 21V10a7 7 0 0114 0v11zM9 4V2h6v2M8 21v-6h8v6M9 10h6',dis:'M10 3h.01M10 7v6h6l3 6M10 9h5M8 11a5 5 0 106 7',poor:'M8 2v5M16 2v5M5 7h14v4a7 7 0 01-14 0zM12 18v4',vul:'M9 18h6M10 21h4M12 3a6 6 0 00-4 10q1 1 1 2h6q0-1 1-2a6 6 0 00-4-10z',check:'M2 6h20v12H2zM12 9a3 3 0 100 6 3 3 0 000-6M5 9h.01M19 15h.01',dkid:'M12 20S3 14 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 14 12 20 12 20z',baby:'M8 8h8v13H8zM9 8V5h6v3M12 5V2M8 13h3M8 17h3',work:'M3 8h18v12H3zM9 8V4h6v4M3 13h18',dev:'M2 12h5l2-6 4 12 3-8 1 2h5',aid:'M3 12h4l3-3h4l-2 3h5l4-3M3 19h11l7-7M12 2v4M10 4h4'};
I.preg=I.birth;I.unins=I.baby;
const ico=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
// лица: според възрастта и връзката
const FACE=x=>{const n=num(x.age),k=x.rel==='child',o=n>=60,b=k&&n<2,h=o?'#d9d2d6':{self:'#5a2a1a',spouse:'#2d0818',child:'#a3501f',other:'#7a3557'}[x.rel],c={self:'#ad1140',spouse:'#4b1a3a',child:'#e2553f',other:'#b5536a'}[x.rel],r=b?13:k?14:15;
 return `<svg viewBox="0 0 64 64" aria-hidden="true"><clipPath id="c"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#c)"><path d="M0 0h64v64H0z" fill="#ffc933"/><path d="M8 66q0-20 24-20t24 20z" fill="${c}"/><circle cx="32" cy="30" r="${r}" fill="#f2b48c"/>${b?`<path d="M30 17q4-8 6-2" stroke="${h}" stroke-width="3" fill="none"/>`:`<path d="M${30-r} 31q-2-${r+5} ${r+2}-${r+5}t${r+2} ${r+5}q-6-11-${r+2}-11t-${r+2} 11z" fill="${h}"/>`}<path d="M26 31h.01M38 31h.01" stroke="#2d0818" stroke-width="3.500" stroke-linecap="round"/><path d="M27 37q5 4 10 0" stroke="#2d0818" stroke-width="2" fill="none" stroke-linecap="round"/>${o?'<path d="M21 31a5 5 0 1010 0 5 5 0 10-10 0M33 31a5 5 0 1010 0 5 5 0 10-10 0M31 31h2" stroke="#4b1a3a" stroke-width="1.800" fill="none"/>':''}</g></svg>`};
const now=()=>day(new Date());
const HOT={check:20261223,tax:20261231};
let last=null;
function draw(){
 const T=now(),r=last=check(S,T),c=$('cards'),J=$('jump');
 $('acts').hidden=!r;$('out').hidden=$('pr').hidden=$('sh').hidden=true;$('msg').textContent='';
 const bb=S.f.preg||S.p.some(x=>x.rel==='child'&&num(x.age)<1),u=$('unins');if(u)u.closest('label').hidden=!bb;
 if(!r){const m=S.p.filter(x=>isNaN(num(x.age))||x.rel!=='child'&&isNaN(num(x.pen))&&isNaN(num(x.inc))).length;
  $('sum').textContent='Попълнете възраст и доход'+(S.p.length>1?' за всеки ('+m+' остават)':'')+'. Ако някой няма доход, напишете 0. Прозорците ще светнат за всичко, което може да ви се полага.';
  $('wins').innerHTML=['heat','kids','tax','school','dis','poor','vul','birth'].map(k=>`<span>${ico(k)}</span>`).join('');c.innerHTML='';$('no').hidden=true;J.textContent='Виж резултата';return}
 const w={yes:0,maybe:1,no:2},L=r.filter(x=>x.st!=='no').sort((a,b)=>w[a.st]-w[b.st]),no=r.filter(x=>x.st==='no');
 $('sum').textContent=L.length?(L.length===1?'Едно нещо си струва да проверите.':L.length+' неща си струва да проверите.')+' Докоснете прозорец, за да отидете на него.':'По тези данни не открихме нещо от списъка. Питайте и в дирекцията, защото тук не са всички помощи.';
 J.textContent='Виж резултата ('+L.length+')';
 $('wins').innerHTML=L.map(x=>`<button type="button" class="${x.st}" data-go="${x.id}" aria-label="${x.t}">${ico(x.id)}</button>`).join('')+no.map(x=>`<span title="${x.t}">${ico(x.id)}</span>`).join('');
 c.innerHTML=L.map(x=>`<article class="r ${x.st}" id="r-${x.id}" tabindex="-1"><div class="ic">${ico(x.id)}</div><div><p class="tag">${x.st==='yes'?'Вероятно ви се полага':'Възможно е, проверете'}</p><h3>${x.t}</h3><p class="num">${x.amt}</p><p class="dl${HOT[x.id]>=T?' hot':''}">Срок: ${x.dl}</p><p>${x.todo}</p><details><summary>Защо и при какви условия</summary><ul>${x.why.map(y=>`<li>${y}</li>`).join('')}</ul><p class="s">Източник: <a href="${SRC[x.src][1]}">${SRC[x.src][0]}</a></p></details></div></article>`).join('');
 $('no').hidden=!no.length;$('nol').innerHTML=no.map(x=>`<li><b>${x.t}.</b> ${x.why[0]}</li>`).join('');
}
$('wins').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){const t=$('r-'+b.dataset.go);t.scrollIntoView();t.focus({preventScroll:true})}});
function people(){
 const SUB={self:'Вие',spouse:'Съпруг или съпруга',child:'Дете',other:'Друг близък'},NOTE={self:'или човекът, за когото проверявате',child:'до 18 г., или до 20 г., ако учи в училище'};
 $('people').innerHTML=S.p.map((x,i)=>{const k=x.rel==='child',money=`<label>${k?'Наследствена пенсия':'Пенсия'} на месец<span class="eu"><input id="pen${i}" data-i="${i}" data-k="pen" inputmode="decimal" maxlength="9" value="${esc(x.pen)}"></span></label><label>Други доходи на месец<span class="eu"><input id="inc${i}" data-i="${i}" data-k="inc" inputmode="decimal" maxlength="9" value="${esc(x.inc)}"></span></label>`;
 return `<fieldset class="p"><div class="top"><span id="av${i}">${FACE(x)}</span><div><h3>${SUB[x.rel]}</h3>${NOTE[x.rel]?`<p class="s">${NOTE[x.rel]}</p>`:''}</div>${i?`<button type="button" data-del="${i}" aria-label="Махни: ${SUB[x.rel]}">Махни</button>`:''}</div><div class="g">
<label>Възраст${k?' (0 за бебе)':''}<input id="age${i}" data-i="${i}" data-k="age" inputmode="numeric" maxlength="3" value="${esc(x.age)}"></label>
<label>Увреждане по ТЕЛК<select id="dis${i}" data-i="${i}" data-k="dis">${[[0,'Няма'],[50,'50 до 70,99%'],[71,'71 до 90%'],[91,'Над 90%']].map(d=>`<option value="${d[0]}"${+x.dis===d[0]?' selected':''}>${d[1]}</option>`).join('')}</select></label>${k?'':money}</div>${k?`<details${x.pen||x.inc?' open':''}><summary>Детето има пенсия или доход</summary><div class="g">${money}</div></details>`:i?'':'<p class="s" style="margin-top:.6rem">Други доходи са заплата, наем, обезщетения. Пишете средното за последните 6 месеца.</p>'}</fieldset>`}).join('');
 document.querySelector('[data-add=spouse]').hidden=S.p.some(x=>x.rel==='spouse');
}
const boxes=(id,a,ic)=>$(id).innerHTML=a.map(([k,t])=>`<label class="c">${ic?ico(k):''}<span>${t}</span><input type="checkbox" id="${k}" data-f="${k}"${S.f[k]?' checked':''}></label>`).join('');
function all(){people();boxes('facts',FACTS,1);boxes('blocks',BLOCKS);$('bld').value=S.bld;$('obs').hidden=!!S.f.heat;draw()}
const EX=[()=>({p:[{rel:'self',age:'74',dis:0,pen:'460',inc:'0'}],f:{},bld:'400'}),()=>({p:[{rel:'self',age:'36',dis:0,pen:'',inc:'900'},{rel:'spouse',age:'38',dis:0,pen:'',inc:'700'},{rel:'child',age:'9',dis:0,pen:'',inc:''},{rel:'child',age:'2',dis:0,pen:'',inc:''}],f:{work:true},bld:'400'}),fresh];

$('form').addEventListener('input',e=>{const t=e.target,d=t.dataset;if(d.k){S.p[d.i][d.k]=t.value;if(d.k==='age')$('av'+d.i).innerHTML=FACE(S.p[d.i])}else if(d.f){S.f[d.f]=t.checked;$('obs').hidden=!!S.f.heat}else if(t.id==='bld')S.bld=t.value;draw()});
$('form').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.add){S.p.push({rel:d.add,age:'',dis:0,pen:'',inc:''});all();$('age'+(S.p.length-1)).focus()}
 else if(d.del){S.p.splice(+d.del,1);all();$('age0').focus()}
 else if(d.ex){S=EX[d.ex]();all();$('exnote').textContent=d.ex==='2'?'':'Показан е измислен пример. Натиснете „Изчисти“, за да въведете своите данни.'}
 else if(b.id==='jump')$('res').scrollIntoView()});
$('big').onclick=()=>{const on=document.documentElement.classList.toggle('big');$('big').setAttribute('aria-pressed',on);$('big').textContent=on?'Нормален текст':'По-едър текст'};

const give=async(t,ok)=>{$('out').value=t;$('paper').textContent=t;$('out').hidden=$('pr').hidden=false;$('sh').hidden=!navigator.share;try{await navigator.clipboard.writeText(t);$('msg').textContent=ok}catch{$('out').focus();$('out').select();$('msg').textContent='Маркирайте текста долу и го копирайте.'}};
const live=()=>last.filter(x=>x.st!=='no');
$('pr').onclick=()=>print();
$('sh').onclick=()=>navigator.share({text:$('out').value}).catch(()=>{});
$('form').onsubmit=e=>e.preventDefault();
$('cs').onclick=()=>give('ПОЛАГА ЛИ МИ СЕ? Ориентировъчен резултат\n\n'+(live().map(x=>`• ${x.t}: ${x.amt}\n  ${x.st==='yes'?'Вероятно се полага':'Възможно е, проверете'}. Срок: ${x.dl}\n  ${x.todo}`).join('\n\n')||'Нищо от списъка.')+'\n\nРешава дирекция „Социално подпомагане“ или НАП.','Копирано. Поставете го във Viber, имейл или документ.');
$('cl').onclick=()=>{const a=live().filter(x=>!['tax','check'].includes(x.id)&&!(x.id==='heat'&&S.f.heat)&&!(x.id==='vul'&&(S.f.heat||S.f.aid)));
 give(`ДО ДИРЕКТОРА\nНА ДИРЕКЦИЯ „СОЦИАЛНО ПОДПОМАГАНЕ“\nгр. ........................\n\nМОЛБА ЗА СЪДЕЙСТВИЕ\n\nот ........................................................ (три имена)\nнастоящ адрес: ........................................................\nтелефон: ........................\n\nУважаеми госпожо/господин директор,\n\nМоля да ме уведомите писмено имам ли право на следното, какви документи са нужни и в какъв срок се подават:\n\n${a.map((x,i)=>`${i+1}. ${x.t}`).join('\n')||'1. ........................'}\n\nМоля да получа и образците на заявления-декларации за всяко от тях.\n\nДата: ................                    Подпис: ................`,'Копирано. Това е молба за информация. Самата помощ се иска с образеца на АСП.')};

const old=now()>=20270701,up=D.filter(d=>d[0]>=now()).slice(0,4),mid=new Date();mid.setHours(0,0,0,0);
$('dates').innerHTML=up.map(d=>{const [n,m]=d[1].split(' '),y=Math.floor(d[0]/1e4),q=Math.round((new Date(y,Math.floor(d[0]/100)%100-1,d[0]%100)-mid)/864e5),h=q<=14&&d[0]!==20270101;
 return `<li class="${h?'hot':''}"><span class="m">${m} ${y}</span><span class="num">${n}</span><span class="left">${q===0?'днес':q===1?'утре':'след '+q+' дни'}</span><span class="t">${d[2]}</span></li>`}).join('');
if(old||!up.length)$('dates').insertAdjacentHTML('beforebegin','<p style="margin-top:.8rem;font-weight:700">Числата тук са за зима 2026/2027 и може да са остарели. Проверете в АСП.</p>');
$('src').innerHTML=Object.values(SRC).map(s=>`<li><a href="${s[1]}">${s[0]}</a></li>`).join('');
$('checked').textContent=CHECKED;
// началната страница отваря формата с добавено дете: #dete, #bebe
const kid={'#dete':'','#bebe':'0'}[location.hash];
if(kid!==undefined)S.p.push({rel:'child',age:kid,dis:0,pen:'',inc:''});
all();
if(kid!==undefined)document.querySelector('main').scrollIntoView();
}
