'use strict'
const $=s=>document.querySelector(s)
const titles=['Equity','Capacity','Customer','Debt','Supplier']
titles.forEach((label,i)=>{
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=()=>{
 document.querySelectorAll('#roles button').forEach(k=>k.setAttribute('aria-pressed',k===b))
 titles.forEach((_,j)=>$('#edge'+(j+1)).style.opacity=i===j?1:.22)
 $('#roleNote').replaceChildren($('#E'+(i+1)).querySelector('p').cloneNode(true))
 const a=document.createElement('a')
 a.href='#E'+(i+1);a.textContent='Read evidence E'+(i+1)+' ↓';$('#roleNote').append(a)
 }
 $('#roles').append(b)
})
$('#roles button').click()
const config={
gpu:{load:['Direct occupancy %',50,0,100,1],cover:['Spare hours covered %',75,0,100,5],price:['USD per GPU-hour',2,.5,6,.1],delay:['Months lost',3,0,12,1],rate:['Annual interest %',7.4,0,20,.1],power:['Site kW per GPU',1.2,.5,3,.1],tariff:['USD per kWh',.08,.02,.4,.01],debt:['Opening debt · USD m',30,5,60,1],late:['Direct bills unpaid at year end %',0,0,60,1]},
code:{jobs:['Tasks per month',1000,100,5000,100],input:['Input tokens per call',20000,1000,100000,1000],output:['Output tokens per call',2000,100,10000,100],cache:['Input cached %',50,0,100,5],calls:['Calls per task',5,1,30,1],mini:['GPT-5 mini pass %',80,0,100,1],large:['GPT-5.4 mini pass %',90,0,100,1],seatPass:['Copilot pass %',80,0,100,1],minutes:['Review min per task',5,0,60,1],wage:['Reviewer USD/h',30,0,150,1],seats:['Pro seats',5,1,50,1],extra:['Extra USD/month',300,0,3000,10]},
reach:{eligible:['Eligible %',1,0,10,.1],optin:['Opt in %',5,0,100,1],finish:['Complete %',25,0,100,1],budget:['Programme cost · ZAR',1000000,100000,5000000,100000],value:['Value per completion · ZAR',100,0,500,5]}}
const num=(v,n=2)=>v==null?'—':v.toLocaleString('en-US',{maximumFractionDigits:n})
function save(name,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function chart(name,rows,unit){
 const top=Math.max(.001,...rows.map(r=>Math.abs(r[1]||0)))
 const neg=rows.some(r=>r[1]<0),zero=neg?168:8,width=neg?159:320
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 336 '+(rows.length*54+76)+'" role="img" aria-label="'+unit+' '+rows.map(([k,v])=>k+' '+(v==null?'no passes':num(v,3))).join(', ')+'" font-family="Arial,sans-serif" fill="#effff9" font-size="13"><rect width="100%" height="100%" fill="#0b2631"/><text x="8" y="22" fill="#ffca83" font-weight="bold">'+unit+'</text>'+rows.map(([title,v],i)=>{
 const y=49+i*54,w=width*Math.abs(v||0)/top
 return '<text x="8" y="'+y+'">'+title+'</text><text text-anchor="end" x="328" y="'+y+'">'+(v==null?'No passes':num(v,name==='code'?3:0))+'</text><rect x="8" y="'+(y+9)+'" width="320" height="10" rx="4" fill="#203f4a"/><rect x="'+(v<0?zero-w:zero)+'" y="'+(y+9)+'" width="'+w+'" height="10" rx="3" fill="'+(v<0?'#ffa479':'#63dfcd')+'"/><path stroke="#eee" d="M'+zero+' '+(y+6)+'v16"/>'
 }).join('')+'<text x="8" y="'+(rows.length*54+54)+'" font-size="11">ACE × NSDM  /  Simulation v1  /  systems.html#'+name+'</text></svg>'
}
function matrix(x){
 let html='<div class="gridmap"><b>Delay</b>'
 for(let l=40;l<=100;l+=10)html+='<b>'+l+'%</b>'
 for(const delay of [0,1,2,3,4,5,6]){
 html+='<b>'+delay+'m</b>'
 for(let load=40;load<=100;load+=10){
 const r=systems.gpu({...x,load,delay}),k=r.without_USD>=0?'A':r.with_USD>=0?'B':'C'
 html+='<button type="button" class="'+k+'" aria-pressed="'+(x.delay===delay&&x.load===load)+'" data-pair="'+delay+','+load+'" aria-label="'+delay+' months lost, '+load+'% direct, '+r.status+'">'+k+'</button>'
 }}
 return html+'</div>'
}
for(const [name,fields] of Object.entries(config)){
 const root=$('#'+name+' .run')
 const keys=Object.keys(fields)
 root.innerHTML='<div class="labgrid"><div><div class="fields">'+keys.map(k=>{
 const [label,v,min,max,step]=fields[k]
 return '<div><label for="x-'+k+'">'+label+'</label><strong id="v-'+k+'"></strong><input type="range" id="x-'+k+'" value="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'"></div>'
 }).join('')+'</div><button class="reset">Reset assumptions</button></div><div class="panel"><small>SIMULATED OUTCOME</small><h3 aria-live="polite"></h3><div class="chart"></div><div class="detail"></div></div></div>'+(name==='gpu'?'<h3>Where does the operator depend on support?</h3><p>Columns show direct occupancy. Rows show months lost. Select a cell to apply both assumptions.</p><div class="surface"></div><p><b>A</b> Covers payments alone &nbsp; · &nbsp; <b>B</b> Needs support &nbsp; · &nbsp; <b>C</b> Falls short either way</p>':'')+'<p class="finding">'+({gpu:'467 of 4,480 cases need the spare-capacity buyer to avoid a shortfall. With a full year offline, even complete coverage of spare hours brings in nothing.',code:'A higher token price can still buy a cheaper pass. Set GPT-5 mini to 60% and GPT-5.4 mini to 90% with the other defaults. Then remove review time to reverse the comparison.',reach:'In 37 of 480 cases the wrong denominator makes a loss look viable. The default is one of those reversals.'})[name]+'</p><div class="exports"><button>Run · JSON</button><button>Chart · SVG</button><a href="/lab/systems/'+name+'.csv">All scenarios · CSV ↓</a></div>'
 const panel=root.querySelector('.panel'),inputs=keys.map(k=>$('#x-'+k))
 function draw(){
 const x=Object.fromEntries(keys.map((k,i)=>[k,+inputs[i].value]))
 keys.forEach(k=>$('#v-'+k).textContent=num(x[k]))
 const r=systems[name](x)
 let title,rows,unit,desc
 if(name==='gpu'){
 title=r.status
 rows=[['Direct receipts',r.direct_USD],['Conditional receipts',r.residual_USD],['Operating costs',-r.cost_USD],['Debt service',-r.service_USD],['Gap without support',r.without_USD],['Gap with support',r.with_USD]]
 unit='First-year cash flows · USD'
 const eligible=[]
 for(let load=0;load<=100;load++){
  if(systems.gpu({...x,load}).with_USD>=0)eligible.push(load)
 }
 const span=eligible.length===1?eligible[0]+'%':eligible[0]+'–'+eligible.at(-1)+'%'
 desc='Direct occupancy that covers payments with support (slider steps) · '+(!r.available_hours?'No hours available':eligible.length?span:'No viable slider setting')+'.'+(r.max_late_pct==null?'':'<br><br>Direct billings that can slip past year end · '+(r.max_late_pct<0?'Shortfall even if all pay':num(Math.min(100,r.max_late_pct))+'%')+'.')
 const target=root.querySelector('.surface'),id=document.activeElement?.dataset.pair
 target.innerHTML=matrix(x)
 if(id)target.querySelector('[data-pair="'+id+'"]').focus({preventScroll:true})
 }else if(name==='code'){
 rows=[['GPT-5 mini',r.mini_unit],['GPT-5.4 mini',r.large_unit],['Copilot Pro',r.seat_unit]]
 const valid=rows.filter(a=>a[1]!=null),best=Math.min(...valid.map(a=>a[1]))
 title=valid.length?'Lowest cost · '+valid.filter(a=>a[1]===best).map(a=>a[0]).join(' + '):'No accepted tasks'
 unit='Cost per accepted change · USD'
 desc='Monthly tool spend in chart order · $'+[r.mini_USD,r.large_USD,r.seat_USD].map(v=>num(v)).join(' / $')+'. Each route adds $'+num(r.review_USD)+' for review.<br><br>GPT-5.4 mini pass rate to tie GPT-5 mini · '+(r.large_tie_pct==null?'No baseline passes':num(r.large_tie_pct)+'%'+(r.large_tie_pct>100?' (infeasible)':''))
 }else{
 title=r.net_ZAR<0&&r.wrong_net_ZAR>=0?'Wrong base reverses the decision':r.net_ZAR>=0?'Value covers budget':'Value falls short'
 rows=[['Internet users',r.net_ZAR],['Connections • invalid base',r.wrong_net_ZAR]]
 unit='Value after programme cost · ZAR'
 desc=num(r.completions,0)+' expected completions (rounded). The invalid base adds '+num(r.excess,0)+' phantom completions.<br><br>Break-even value per completion · '+(r.unit_ZAR==null?'No completions':'R'+num(r.unit_ZAR))
 }
 panel.querySelector('h3').textContent=title
 const svg=chart(name,rows,unit)
 panel.querySelector('.chart').innerHTML=svg
 panel.querySelector('.detail').innerHTML=desc
 const btn=root.querySelectorAll('.exports button')
 btn[0].onclick=()=>save(name+'.json',JSON.stringify({simulation:true,version:1,snapshot:'2026-12-20',case:name,source:'https://neuro-symbolic-decisions.co.za/systems.html#'+name,evidence:{gpu:['E4 proxy only','E10 concentration illustration'],code:['E6','E7','E8'],reach:['E9']}[name],inputs:x,units:Object.fromEntries(keys.map(k=>[k,fields[k][0]])),outputs:r},null,2),'application/json')
 btn[1].onclick=()=>save(name+'.svg',svg,'image/svg+xml')
 }
 root.querySelector('.reset').onclick=()=>{inputs.forEach(i=>i.value=i.defaultValue);draw()}
 root.addEventListener('input',draw)
 root.addEventListener('click',e=>{if(e.target.dataset.pair){const [d,l]=e.target.dataset.pair.split(',');$('#x-delay').value=d;$('#x-load').value=l;draw()}})
 draw()
}
