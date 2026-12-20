'use strict'
;(()=>{
const configs={
 verify:[[['error','Error per verifier (%)',10,1,40],['share','Shared error process (%)',80,0,100],['loss','Loss per error (R)',100,10,500],['fee','Second check (R)',3,0,20],['alarm','Adjudication (R)',5,0,50]],'R per case'],
 fleet:[[['load','Direct occupancy (%)',70,30,100],['delay','Delay (months)',1,0,6],['cover','Spare hours covered (%)',75,0,100],['late','Direct bills unpaid (%)',30,0,60]],'USD millions'],
 tail:[[['slow','Slow worker rate (%)',1,.1,10,.1],['workers','Workers per job',100,1,256],['common','Shared delay process (%)',50,0,100]],'Jobs affected (%)']
}
for(const [id,[fields,unit]] of Object.entries(configs)){
 const root=document.querySelector('#'+id+' .bench')
 root.innerHTML='<div>'+fields.map(([k,l,v,min,max,step])=>'<label>'+l+' <b></b><input type="range" min="'+min+'" max="'+max+'" value="'+v+'" step="'+(step||1)+'"></label>').join('')+'<button>Reset</button> <a href="/lab/coupling/'+id+'.csv">Grid CSV ↓</a></div><div class="board"><small>'+unit+'</small><h3 aria-live="polite"></h3><div class="bars"></div><p></p></div>'
 const inputs=[...root.querySelectorAll('input')]
 function draw(){
 const x=Object.fromEntries(inputs.map((el,i)=>{el.previousElementSibling.textContent=el.value;return [fields[i][0],+el.value]}))
 const r=study[id](x)
 let title,note,rows
 if(id==='verify'){
 const independent=study.verify({...x,share:0})
 title=Math.abs(r.net)<1e-8?'Break-even':r.net>0?'Second check pays':'Second check costs more'
 rows=[['Net if independent',independent.net],['Avoided losses',r.benefit],['Review and fee',-r.review-x.fee],['Net with sharing',r.net]]
 note='Per 1,000 cases, expect '+(r.joint*1000).toFixed(1)+' shared misses and '+(r.disagree*1000).toFixed(1)+' reviews. '+(r.break_even_fee<0?'Review alone costs more than the benefit.':'Maximum fee per check is R'+r.break_even_fee.toFixed(2)+'.')
 }else if(id==='fleet'){
 title=r.intact<0?'Already short':r.both>=0?'Both shocks covered':Math.min(r.no_support,r.late_only)>=0?'Only the pair breaks cover':'One shock is enough'
 rows=[['Baseline',r.intact/1e6],['Buyer exits',r.no_support/1e6],['Invoices delayed',r.late_only/1e6],['Both shocks',r.both/1e6]]
 note='Minimum opening cash to cover the combined year-end gap is $'+Math.max(0,-r.both).toLocaleString('en-US',{maximumFractionDigits:0})+'. Interim cash needs may be higher.'
 }else{
 title='One straggler or all workers?'
 rows=[['Any slow · independent',100*r.independent],['Any slow · mixture',100*r.shared],['All slow · mixture',100*r.all_late]]
 note='Over 10,000 jobs the expected count with every worker late is '+(r.all_late*10000).toFixed(2)+'. A displayed zero may reflect rounding.'
 }
 const scale=id==='tail'?100:Math.max(.001,...rows.map(a=>Math.abs(a[1])))
 root.querySelector('h3').textContent=title
 root.querySelector('.bars').innerHTML=rows.map(([l,v])=>'<div>'+l+'<strong>'+v.toFixed(id==='fleet'?3:2)+'</strong></div><div class="track '+(id==='tail'?'positive':'')+'"><i style="width:'+Math.abs(v)/scale*(id==='tail'?100:50)+'%;'+(v<0?'right:50%;background:#ffac83':'left:'+(id==='tail'?0:50)+'%')+'"></i></div>').join('')
 root.querySelector('p').textContent=note
 }
 root.oninput=draw;root.querySelector('button').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);draw()};draw()
}
})()
