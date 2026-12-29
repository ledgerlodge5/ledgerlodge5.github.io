const NAMES=['January','February','March','April','May','June','July','August','September','October','November','December'];
function paydays(iso,year){
  const DAY=864e5,[y,m,d]=iso.split('-').map(Number),start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  let t=Date.UTC(y,m-1,d);
  t+=Math.ceil((start-t)/(14*DAY))*14*DAY;
  const out=NAMES.map(()=>[]);
  for(;t<end;t+=14*DAY){const x=new Date(t);out[x.getUTCMonth()].push(x.getUTCDate())}
  return out;
}
function calendar(p,year){
  const z=n=>String(n).padStart(2,'0'),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LedgerLodge//Paydays//EN'];
  p.forEach((ds,m)=>ds.forEach((d,i)=>{
    const s=`${year}${z(m+1)}${z(d)}`,e=new Date(Date.UTC(year,m,d+1)).toISOString().slice(0,10).replace(/-/g,'');
    L.push('BEGIN:VEVENT',`UID:payday-${s}@ledgerlodge`,`DTSTAMP:${year-1}1229T000000Z`,`DTSTART;VALUE=DATE:${s}`,`DTEND;VALUE=DATE:${e}`,
      'SUMMARY:'+(i===2?'Payday: third paycheck this month':'Payday'),'TRANSP:TRANSPARENT','URL:https://ledgerlodge5.github.io/three-paycheck-months-2027/','END:VEVENT')}));
  return L.concat('END:VCALENDAR','').join('\r\n');
}
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id);
  const run=()=>{
    const v=$('day').value;if(!/^\d{4}-\d\d-\d\d$/.test(v)||+v.slice(0,4)<2000)return;
    const p=paydays(v,2027),three=NAMES.filter((_,i)=>p[i].length===3);
    $('months').textContent=three.join(', ');
    $('count').textContent=p.flat().length+' paydays in 2027.';
    $('rows').replaceChildren(...p.map((d,i)=>{const r=document.createElement('tr'),a=document.createElement('td'),b=document.createElement('td');a.textContent=NAMES[i];b.textContent=d.join(', ');if(d.length===3){a.style.fontWeight=b.style.fontWeight='700';r.style.background='#F6F3EC'}r.append(a,b);return r}));
  };
  $('ics').addEventListener('click',()=>{
    const v=$('day').value;if(!/^\d{4}-\d\d-\d\d$/.test(v)||+v.slice(0,4)<2000)return;
    const u=URL.createObjectURL(new Blob([calendar(paydays(v,2027),2027)],{type:'text/calendar'})),a=document.createElement('a');
    a.href=u;a.download='my-2027-paydays.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)});
  $('day').addEventListener('input',run);run();
}
if(typeof module!=='undefined')module.exports={paydays,calendar,NAMES};
