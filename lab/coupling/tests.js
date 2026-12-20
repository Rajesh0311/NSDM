'use strict'
const study=(()=>{
// Percentages are converted only at the input boundary. s is a mixture weight.
function verify({error,share,loss,fee,alarm}){
 const p=error/100,s=share/100,a=alarm
 // Both routes have marginal error p. A disagreement invokes perfect adjudication.
 const joint=p*(s+(1-s)*p),disagree=2*(p-joint)
 const avoid=p-joint,benefit=avoid*loss,review=disagree*a
 return {joint,disagree,benefit,review,break_even_fee:benefit-review,net:benefit-review-fee}
}
function fleet({load,delay,cover,late}){
 const h=1000*730*(12-delay),sold=h*load/100,base=sold*2-h*1.2*.08-1500000-8220000
 const support=(h-sold)*cover/100*1.6,deferred=sold*2*late/100
 return {intact:base+support,no_support:base,late_only:base+support-deferred,both:base-deferred}
}
function tail({slow,workers,common}){
 const p=slow/100,c=common/100,any=1-(1-p)**workers
 return {independent:any,shared:c*p+(1-c)*any,all_late:c*p+(1-c)*p**workers}
}
return {verify,fleet,tail}
})()
if(typeof module!=='undefined'){
 const assert=require('node:assert/strict'),fs=require('node:fs')
 const grids={
 verify:{error:[1,5,10,20,40],share:[0,20,40,60,80,100],loss:[20,100,500],fee:[0,1,3,10],alarm:[0,5,15,50]},
 fleet:{load:[30,50,60,70,80,90,100],delay:[0,1,2,3,4,5,6],cover:[0,25,50,75,100],late:[5,10,20,30]},
 tail:{slow:[.1,1,2,5,10],workers:[1,2,8,32,64,100,256],common:[0,25,50,75,100]}}
 for(const [k,g] of Object.entries(grids)){
 const rows=Object.entries(g).reduce((a,[i,vs])=>a.flatMap(r=>vs.map(v=>({...r,[i]:v}))),[{}]).map(x=>({...x,...study[k](x)}))
 if(k==='verify'){
 assert(rows.every(r=>Math.abs(r.joint+r.disagree/2-r.error/100)<1e-10))
 assert(rows.every(r=>r.share!==100||Math.abs(r.net+r.fee)<1e-10))
 console.log('Positive if independent, negative with sharing',rows.filter(r=>r.net< -1e-8&&study.verify({...r,share:0}).net>1e-8).length)
 }else if(k==='fleet'){
 assert(rows.every(r=>Math.abs(r.intact+r.both-r.no_support-r.late_only)<1e-6))
 console.log('Survive either shock alone but fail together',rows.filter(r=>r.no_support>=0&&r.late_only>=0&&r.both<0).length)
 }else assert(rows.every(r=>r.all_late<=r.shared+1e-12&&r.shared<=r.independent+1e-12))
 const csv=[Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).map(v=>Number(v.toPrecision(12))).join(','))].join('\n')+'\n'
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(k+'.csv','utf8'),csv)
 else fs.writeFileSync(k+'.csv',csv)
 console.log(k,rows.length)
 }
 assert.equal(Math.round(study.fleet({load:50,delay:3,cover:75,late:30}).late_only),-1809720)
 assert(Math.abs(study.verify({error:10,share:80,loss:100,fee:3,alarm:5}).net+1.38)<1e-8)
}
