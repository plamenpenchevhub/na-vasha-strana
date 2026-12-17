/* Начална страница. Датите и денят на проверка идват от polaga/rules.js. Home page: dates come from polaga/rules.js. */
{
const $=i=>document.getElementById(i),mid=new Date();mid.setHours(0,0,0,0);
const now=mid.getFullYear()*1e4+(mid.getMonth()+1)*100+mid.getDate();
const MORE=[[20270101,'1 януари','Започва новото облекчение за разходи за деца, пазете боновете']];
const all=D.concat(MORE).filter(d=>d[0]>=now).sort((a,b)=>a[0]-b[0]).slice(0,6);
for(const d of all){
 const y=Math.floor(d[0]/1e4),q=Math.round((new Date(y,Math.floor(d[0]/100)%100-1,d[0]%100)-mid)/864e5),[n,m]=d[1].split(' ');
 const li=document.createElement('li');if(q<=14)li.className='hot';
 for(const [c,t] of [['m',m+' '+y],['num',n],['left',q===0?'днес':q===1?'утре':'след '+q+' дни'],['t',d[2]]]){const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}
 $('list').append(li);
}
if(!all.length)$('dates').hidden=true;
$('checked').textContent=CHECKED;
}
