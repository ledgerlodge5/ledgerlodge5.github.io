const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY=864e5,URL_PAGE='https://ledgerlodge5.github.io/savings-challenge-calculator-2027/';
const parse=s=>{if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return NaN;const [y,m,d]=s.split('-').map(Number),t=Date.UTC(y,m-1,d);return iso(t)===s?t:NaN};
const iso=t=>new Date(t).toISOString().slice(0,10);
const usd=n=>'$'+n.toLocaleString('en-US');
// Every deposit date from start to end, both included.
function dates(start,end,freq){
  const a=parse(start),b=parse(end),out=[];
  if(!(a<=b))return out;
  if(freq==='week'||freq==='2week'){for(let t=a;t<=b;t+=(freq==='week'?7:14)*DAY)out.push(t);return out}
  const s=new Date(a),y=s.getUTCFullYear(),m=s.getUTCMonth(),d=s.getUTCDate();
  for(let i=0;;i++){
    if(freq==='month'){const last=new Date(Date.UTC(y,m+i+1,0)).getUTCDate(),t=Date.UTC(y,m+i,Math.min(d,last));if(t>b)return out;out.push(t)}
    else{if(Date.UTC(y,m+i,1)>b)return out;for(const k of[1,15]){const t=Date.UTC(y,m+i,k);if(t>=a&&t<=b)out.push(t)}}
  }
}
// Whole-dollar deposits, at least $1 each, that add up to the goal exactly.
function amounts(goal,n,style){
  const extra=goal-n,w=Array.from({length:n},(_,i)=>style==='same'||n===1?1:i),sum=w.reduce((x,y)=>x+y,0);
  const raw=w.map(x=>extra*x/sum),out=raw.map(Math.floor);
  let left=extra-out.reduce((x,y)=>x+y,0);
  raw.map((x,i)=>[x-out[i],i]).sort((x,y)=>y[0]-x[0]||y[1]-x[1]).slice(0,left).forEach(([,i])=>out[i]++);
  const v=out.map(x=>x+1).sort((x,y)=>x-y);
  if(style==='fall'||style==='same')v.reverse();
  if(style==='mix'){let r=2027;for(let i=n-1;i>0;i--){r=(r*48271)%2147483647;const j=r%(i+1);[v[i],v[j]]=[v[j],v[i]]}}
  return v;
}
function plan(o){
  const goal=Number(o.goal),a=parse(o.start),b=parse(o.end);
  if(!Number.isInteger(goal)||goal<1||goal>1e6)return{error:'Enter a goal in whole dollars, up to $1,000,000.'};
  if(!a||!b)return{error:'Pick a first deposit date and a finish date.'};
  if(b<a)return{error:'The finish date has to come after the first deposit.'};
  if(b-a>1830*DAY)return{error:'Pick a finish date within 5 years of the first deposit.'};
  const d=dates(o.start,o.end,o.freq);
  if(!d.length)return{error:'No deposit fits between these two dates. Pick a later finish date.'};
  if(goal<d.length)return{error:`That is ${d.length} deposits, so the goal has to be at least ${usd(d.length)}. Raise the goal or save less often.`};
  const v=amounts(goal,d.length,o.style),months=[];
  d.forEach((t,i)=>{const x=new Date(t),k=iso(t).slice(0,7);let m=months[months.length-1];
    if(!m||m.key!==k)months.push(m={key:k,name:MON[x.getUTCMonth()],year:x.getUTCFullYear(),total:0,items:[]});
    m.total+=v[i];m.items.push({t,n:i+1,amount:v[i]})});
  const max=Math.max(...v),top=months.reduce((x,m)=>m.total>x.total?m:x);
  return{goal,d,v,months,max,maxAt:d[v.indexOf(max)],top};
}
function calendar(p,stamp){
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LedgerLodge//Savings challenge//EN'],c=s=>s.replace(/-/g,''),esc=s=>s.replace(/,/g,'\\,');
  p.d.forEach((t,i)=>L.push('BEGIN:VEVENT',`UID:savings-${p.goal}-${c(iso(t))}@ledgerlodge`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${c(iso(t))}`,`DTEND;VALUE=DATE:${c(iso(t+DAY))}`,
    esc(`SUMMARY:Save ${usd(p.v[i])} (deposit ${i+1} of ${p.d.length})`),'TRANSP:TRANSPARENT','URL:'+URL_PAGE,'END:VEVENT'));
  return L.concat('END:VCALENDAR','').join('\r\n');
}
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id),F=['goal','start','end','freq','style'];
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const day=(t,y)=>new Date(t).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',...(y?{year:'numeric'}:{})});
  const now=new Date(),today=iso(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
  if(today>'2027-01-01'){$('start').value=today;if(today>'2027-11-26')$('end').value=iso(parse(today)+357*DAY)}
  const q=new URLSearchParams(location.hash.slice(1));
  F.forEach(k=>{if(q.has(k)){const old=$(k).value;$(k).value=q.get(k);if(!$(k).value)$(k).value=old}});
  let cur=null;
  const read=()=>Object.fromEntries(F.map(k=>[k,$(k).value.trim().replace(k==='goal'?/[$,\s]/g:/^$/,'')]));
  const run=()=>{
    const o=read(),p=plan(o);cur=p.error?null:p;$('err').textContent=p.error||'';$('out').hidden=!!p.error;
    const two=o.freq==='2week'||o.freq==='half';$('forpay').hidden=!two;$('fortrack').hidden=two;
    if(p.error)return;
    const n=p.d.length,yr=p.months[0].year!==p.months[p.months.length-1].year,mn=m=>m.name+(yr?' '+m.year:'');
    $('first').textContent=usd(p.v[0]);
    $('sum').textContent=`on ${day(p.d[0],1)}, then ${n-1} more ${n===2?'deposit':'deposits'}. You reach ${usd(p.goal)} on ${day(p.d[n-1],1)}.`;
    $('peak').textContent=`Your heaviest month is ${mn(p.top)}: ${usd(p.top.total)}.`;
    $('cmp').replaceChildren(...[['rise','Small to big'],['fall','Big to small'],['same','Same amount'],['mix','Mixed up']].map(([k,name])=>{
      const x=plan({...o,style:k}),r=el('tr',k===o.style?'on':''),b=el('button','pick',name),c=el('td');b.type='button';b.setAttribute('aria-pressed',k===o.style);
      b.onclick=()=>{$('style').value=k;run();$('cmp').querySelector('[aria-pressed=true]').focus()};c.append(b);
      r.append(c,el('td','',usd(x.v[0])),el('td','',usd(x.max)),el('td','',`${usd(x.top.total)} in ${x.top.name.slice(0,3)}`));return r}));
    $('ptitle').textContent=`My savings plan: ${usd(p.goal)} by ${day(p.d[n-1],1)}`;
    $('plan').replaceChildren(...p.months.map(m=>{const s=el('section','mo'),h=el('h3');h.append(el('span','',mn(m)),el('span','',usd(m.total)));s.append(h);
      m.items.forEach(i=>{const r=el('div','dep');r.append(el('i'),el('span','',day(i.t)),el('b','',usd(i.amount)));s.append(r)});return s}));
  };
  const save=(text,name)=>{const u=URL.createObjectURL(new Blob([text],{type:'text/calendar'})),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)};
  $('ics').onclick=()=>cur&&save(calendar(cur,new Date().toISOString().replace(/[-:]|\.\d+/g,'')),'my-savings-challenge.ics');
  $('print').onclick=()=>window.print();
  $('copy').onclick=async()=>{const u=URL_PAGE+'#'+new URLSearchParams(read());try{await navigator.clipboard.writeText(u);$('copied').textContent='Link copied. Anyone who opens it sees this plan.'}catch(e){$('copied').textContent=u}};
  document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{$('goal').value=b.dataset.goal;run()});
  F.forEach(k=>$(k).addEventListener('input',run));run();
}
if(typeof module!=='undefined')module.exports={dates,amounts,plan,calendar,parse,iso};
