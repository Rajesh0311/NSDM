'use strict'
// Keep full precision through classification. Currency in USD unless indicated.
const systems=(()=>{
 const rates=[[.25,.025,2],[.75,.075,4.5]]
 function gpu({load,cover,price,delay,rate,power,tariff,debt,late=0}){
  const hours=1000*8760*(12-delay)/12
  const retail=hours*load/100, residual=(hours-retail)*cover/100
  const cost=hours*power*tariff+1500000
  const service=debt*1e6*(.2+rate/100)
  const received=price*retail*(1-late/100)
  const base=received-cost-service, support=residual*price*.8
  const gap=base+support, critical=price*hours*(1-late/100-.8*cover/100)
  return {available_hours:hours,invoiced_USD:price*retail,direct_USD:received,residual_USD:support,cost_USD:cost,service_USD:service,without_USD:base,with_USD:gap,max_late_pct:retail?100*(price*retail+support-cost-service)/(price*retail):null,min_load_pct:critical>0?100*(cost+service-price*hours*.8*cover/100)/critical:null,status:base>=0?'Covers payments without support':gap>=0?'Depends on support':'Shortfall even with support'}
 }
 function code({jobs,input,output,cache,calls,mini,large,minutes,wage,seats,extra,seatPass}){
  const review=jobs*minutes*wage/60
  const spend=rates.map(([i,c,o])=>jobs*calls*(input*(i+(c-i)*cache/100)+output*o)/1e6)
  spend.push(10*seats+extra)
  const unit=spend.map((v,i)=>[mini,large,seatPass][i]?(v+review)*100/jobs/[mini,large,seatPass][i]:null)
  return {mini_USD:spend[0],large_USD:spend[1],seat_USD:spend[2],review_USD:review,mini_unit:unit[0],large_unit:unit[1],seat_unit:unit[2],large_tie_pct:unit[0]===null?null:100*(spend[1]+review)/jobs/unit[0]}
 }
 function reach({eligible,optin,finish,budget,value}){
  const fraction=eligible*optin*finish/1e6
  const people=51.7e6*fraction,wrong=127e6*fraction
  return {completions:people,wrong_base:wrong,excess:wrong-people,unit_ZAR:people?budget/people:null,net_ZAR:people*value-budget,wrong_net_ZAR:wrong*value-budget}
 }
 return {gpu,code,reach,rates}
})()
if(typeof module!=='undefined'){
 module.exports=systems
 if(require.main===module){
 const fs=require('node:fs'), assert=require('node:assert/strict')
 const grids={
 gpu:{load:[30,50,60,70,80,90,100],cover:[0,25,50,75,100],price:[1.5,2,2.5,3],delay:[0,3,6,12],rate:[5,7.4,10,13],power:[1.2],tariff:[.08,.16],debt:[30],late:[0]},
 code:{jobs:[100,1000],input:[20000,80000],output:[2000],cache:[0,50,90],calls:[1,5,10],mini:[0,60,80,95],large:[75,90,100],minutes:[0,5,15],wage:[30],seats:[5],extra:[0,300],seatPass:[80]},
 reach:{eligible:[.1,1,5,10],optin:[1,5,10,25],finish:[0,10,25,50,90],budget:[500000,1000000],value:[50,100,500]}}
 for(const [name,grid] of Object.entries(grids)){
 const rows=Object.entries(grid).reduce((r,[key,arr])=>r.flatMap(x=>arr.map(v=>({...x,[key]:v}))),[{}])
 const out=rows.map(x=>({...x,...systems[name](x)}))
 const csv=[Object.keys(out[0]).join(','),...out.map(r=>Object.values(r).map(x=>typeof x==='number'?Number(x.toFixed(8)):x).join(','))].join('\n')+'\n'
 if(process.argv.includes('--check')) assert.equal(csv,fs.readFileSync(name+'.csv','utf8'))
 else fs.writeFileSync(name+'.csv',csv)
 if(name==='gpu'){
 assert(out.every(r=>r.with_USD>=r.without_USD && (r.cover&&r.load!==100||r.residual_USD===0)))
 assert(out.every(r=>r.delay!==12||r.min_load_pct===null&&r.with_USD<0))
 const preset={load:50,cover:75,price:2,delay:3,rate:7.4,power:1.2,tariff:.08,debt:30}
 assert.equal(Math.round(systems.gpu(preset).with_USD),161280)
 assert.equal(Math.round(systems.gpu({...preset,late:30}).with_USD),-1809720)
 assert(systems.gpu({...preset,delay:4}).with_USD<0)
 console.log('Dependent',out.filter(r=>r.without_USD<0&&r.with_USD>=0).length)
 } else if(name==='code'){
 assert(out.every(r=>r.mini===0?r.mini_unit===null:r.mini_unit>0))
 assert(out.every(r=>r.mini_USD<r.large_USD))
 }else{
 assert(out.every(r=>r.wrong_base>=r.completions))
 console.log('False positives',out.filter(r=>r.net_ZAR<0&&r.wrong_net_ZAR>=0).length)
 }
 console.log(name,out.length)
 }
 }
}
