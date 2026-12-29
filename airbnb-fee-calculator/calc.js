function calc(v){
  const gross=v.rate*v.nights+v.clean;
  const side=p=>{const fee=gross*p/100;return{gross,fee,payout:gross-fee,cost:v.cost,keep:gross-fee-v.cost}};
  const factor=(100-v.old)/(100-v.fee);
  return{old:side(v.old),now:side(v.fee),factor,rate:v.rate*factor,clean:v.clean*factor};
}
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id),ids=['rate','nights','clean','cost','fee','old'];
  const m=n=>(n<0?'-$':'$')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const run=()=>{
    const v={};ids.forEach(i=>v[i]=Math.max(0,parseFloat($(i).value)||0));
    v.fee=Math.min(v.fee,50);v.old=Math.min(v.old,50);
    const r=calc(v);
    $('keep').textContent=m(r.now.keep);$('keep').className='big'+(r.now.keep<0?' neg':'');
    [['1',r.old],['2',r.now]].forEach(([n,s])=>{$('g'+n).textContent=m(s.gross);$('f'+n).textContent=m(-s.fee);$('p'+n).textContent=m(s.payout);$('c'+n).textContent=m(-s.cost);$('k'+n).textContent=m(s.keep)});
    $('match').textContent=r.factor>1?`To get the same payout as before, charge ${m(r.rate)} a night and a ${m(r.clean)} cleaning fee (+${((r.factor-1)*100).toFixed(1)}%).`:'Your fee did not go up, so your current prices already match your old payout.';
  };
  ids.forEach(i=>$(i).addEventListener('input',run));run();
}
if(typeof module!=='undefined')module.exports={calc};
