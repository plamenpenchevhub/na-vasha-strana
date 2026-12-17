/* Екран. Сметките са в rules.js. Screen code; the maths is in rules.js. */
{
const $=i=>document.getElementById(i);
const eur=(n,d=0)=>n.toFixed(d).replace('.',',')+' €';
const num=n=>String(+n.toFixed(2)).replace('.',',');
const I={rad:'M4 6v12M8 6v12M12 6v12M16 6v12M20 6v12M3 8h18M3 16h18',ac:'M3 5h18v7H3zM6 9h12M7 15q1 2 0 4M12 15q1 2 0 4M17 15q1 2 0 4',acc:'M4 4h16v13H4zM4 9h16M4 13h16M7 17v3M17 17v3',boil:'M8 3h8a3 3 0 013 3v12a3 3 0 01-3 3H8a3 3 0 01-3-3V6a3 3 0 013-3zM12 9v6M10 12h4',fridge:'M6 2h12v20H6zM6 9h12M9 5v2M9 12v3',freez:'M6 3h12v18H6zM12 7v10M8 9l8 6M16 9l-8 6',oven:'M3 4h18v16H3zM3 8h18M7 12h10v5H7zM7 6h.01M11 6h.01',hob:'M3 4h18v16H3zM9 9a2.5 2.5 0 100 .01M15 15a2.5 2.5 0 100 .01M15 9h.01M9 15h.01',kettle:'M7 8h9l2 12H5zM8 8q1-4 3.500-4T15 8M16 11h2a2 2 0 010 4h-1',dish:'M4 3h16v18H4zM4 8h16M8 5.500h.01M12 12v6M9 14h6',wm:'M4 2h16v20H4zM4 6h16M12 10a4 4 0 100 8 4 4 0 100-8M7 4h.01',dry:'M4 2h16v20H4zM4 6h16M12 10a4 4 0 100 8 4 4 0 100-8M10 14q1-2 2 0t2 0',tv:'M3 5h18v12H3zM8 21h8M12 17v4',pc:'M4 4h16v11H4zM2 19h20M9 15v4M15 15v4',light:'M9 18h6M10 21h4M12 3a6 6 0 00-4 10q1 1 1 2h6q0-1 1-2a6 6 0 00-4-10z'};
const ico=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
let S=JSON.parse(JSON.stringify(EXAMPLE));

function card(a){
 const s=S.on[a.id],on=!!s;let c='';
 if(on){
  const v=+(s.v??(a.u==='h'?4:3)),step=a.step||(a.u==='h'?1:1);
  if(a.opts.length>1)c+=`<label class="f">Вид<select data-a="${a.id}" data-k="o" id="o-${a.id}">${a.opts.map((o,i)=>`<option value="${i}"${(s.o??a.o)==i?' selected':''}>${o[1]}</option>`).join('')}</select></label>`;
  if(a.u!=='d')c+=`<label class="f">Колко<span class="rng"><input type="range" data-a="${a.id}" data-k="v" id="v-${a.id}" min="${a.u==='h'?step:1}" max="${a.max}" step="${step}" value="${v}"><output>${num(v)} ${UNIT[a.u]}</output></span></label>`;
  if(a.n==='shift')c+=`<label class="chk"><input type="checkbox" data-a="${a.id}" data-k="night" id="n-${a.id}"${s.night?' checked':''}> Пускам го нощем, след 22:00</label>`;
 }
 return `<div class="app${on?' on':''}" id="c-${a.id}"><button type="button" class="tg" data-t="${a.id}" aria-pressed="${on}">${ico(a.id)}<span>${a.t}</span><b class="cost" id="e-${a.id}"></b></button>${on?`<div class="set">${c}</div>`:''}</div>`;
}
function cards(){$('apps').innerHTML=GROUPS.map(([g,t])=>`<h3>${t}</h3><div class="grid">${APPS.filter(a=>a.g===g).map(card).join('')}</div>`).join('')}
function draw(){
 const R=calc(S),sv=savings(S,R).slice(0,3),max=R.rows[0]?.eur||1;
 const [i,c]=R.eur.toFixed(2).split('.');
 $('meter').innerHTML=[...i.padStart(3,'0')].map(x=>`<span>${x}</span>`).join('')+`<span class="ct">${c[0]}</span><span class="ct">${c[1]}</span>`;
 $('meter').setAttribute('aria-label',`Около ${eur(R.eur)} на месец`);
 $('mini').textContent=`Около ${eur(R.eur)} на месец · виж разбивката`;$('kwh').textContent=`около ${Math.round(R.kwh)} kWh на месец`;
 for(const r of R.rows){const e=$('e-'+r.id);if(e)e.textContent=eur(r.eur)}
 $('bars').innerHTML=R.rows.length?R.rows.map(r=>`<li><span class="lb">${r.t}</span><span class="bar"><i style="width:${Math.max(2,r.eur/max*100)}%"></i></span><b>${eur(r.eur)}</b></li>`).join(''):'<li>Изберете уредите, които имате.</li>';
 const tot=sv.reduce((t,x)=>t+x.eur,0);
 $('stot').textContent=sv.length?`до ${eur(tot)} на месец, или около ${eur(tot*12)} на година`:'';
 $('save').innerHTML=sv.length?sv.map((x,n)=>`<li><span class="n">${n+1}</span><div><b>${x.t}</b><p>${x.how}</p></div><strong>${eur(x.eur)}</strong></li>`).join(''):'<li><div><p>Не виждаме лесно спестяване при тези уреди. Проверете дали не сте пропуснали нещо, което работи дълго.</p></div></li>';
 const H=heatCompare(S,R),hm=Math.max(...H.list.map(x=>x[1]));
 $('hnote').textContent=R.rows.some(r=>r.a.cop)?`Толкова топлина, колкото дават вашите уреди сега: около ${Math.round(H.heat)} kWh на месец.`:'Една стая, която иска около 10 kWh топлина на ден.';
 $('heat').innerHTML=H.list.map(([t,v])=>`<li><span class="lb">${t}</span><span class="bar"><i style="width:${v/hm*100}%"></i></span><b>${eur(v)}</b></li>`).join('');
 const b=parseFloat(String(S.bill).replace(',','.')),bm=$('bmsg');
 if(!(b>0))bm.textContent='';
 else{const r=b/R.eur;bm.textContent=r>1.3?`Сметката ви е с ${eur(b-R.eur)} над нашата. Може да има уред, който не сте отбелязали, стар уред, който харчи повече, или грешка в отчитането. Сравнете показанието на електромера с това в сметката.`:r<.7?'Сметката ви е по-малка от нашата. Вероятно ползвате уредите по-малко, отколкото сте отбелязали. Намалете часовете, за да видите по-точно къде отиват парите.':'Сметката ви е близо до нашата, значи картината по-горе е реалистична.'}
}
$('apps').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const id=b.dataset.t;if(S.on[id])delete S.on[id];else S.on[id]={};cards();draw();$('c-'+id).querySelector('.tg').focus()});
$('apps').addEventListener('input',e=>{const t=e.target,d=t.dataset;if(!d.a)return;const s=S.on[d.a];
 if(d.k==='night')s.night=t.checked;else s[d.k]=+t.value;
 if(d.k==='v'){const a=APPS.find(x=>x.id===d.a);t.nextElementSibling.textContent=num(+t.value)+' '+UNIT[a.u]}draw()});
$('co').innerHTML=Object.entries(CO).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
$('co').oninput=e=>{S.co=e.target.value;draw()};$('bill').oninput=e=>{S.bill=e.target.value;draw()};
$('ex').onclick=()=>{S=JSON.parse(JSON.stringify(EXAMPLE));all();$('note').hidden=false};
$('clr').onclick=()=>{S={co:S.co,bill:'',on:{}};all();$('note').hidden=true};
function all(){$('co').value=S.co;$('bill').value=S.bill||'';cards();draw()}
$('prices').textContent=`Цената на тока е с ДДС и мрежовите такси: ${Object.values(CO).map(v=>v[0].split(' (')[0]+' '+v[1].toFixed(4).replace('.',',')+' € дневна и '+v[2].toFixed(4).replace('.',',')+' € нощна').join('; ')} за kWh. Проверени на ${CHECKED}`;
$('src').innerHTML=SRC.map(s=>`<li><a href="${s[1]}">${s[0]}</a></li>`).join('');
const H=window.claude?.hot;H?.snapshot?.(()=>S);
const go=d=>{if(d&&d.on)S=d;all()};H?.ready?H.ready(go):go(H?.data);
}
