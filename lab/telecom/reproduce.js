'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{defs,defaults,run}=require('./model.js');
const csv=x=>'"'+String(x===null?'':x).replaceAll('"','""')+'"';
let stats=[];
for(const d of defs){
 const base=defaults(d), rows=[];
 // Three levels (low/default/high) for every input individually, plus all pairs
 // of deviations; duplicates removed. This is a sensitivity design, not a probability sample.
 const cases=new Map(),add=x=>cases.set(JSON.stringify(x),x);add(base);
 const variants=d.fields.map(f=>[f[3],f[4]].filter(v=>v!==f[2]));
 d.fields.forEach((f,i)=>variants[i].forEach(a=>{add({...base,[f[0]]:a});d.fields.slice(i+1).forEach((g,k)=>variants[i+k+1].forEach(b=>add({...base,[f[0]]:a,[g[0]]:b})))}));
 for(const x of cases.values()){const y=run(d.id,x);for(const [,v] of y.metrics)assert(v===null||Number.isFinite(v));rows.push([...Object.values(x),y.decision,...y.metrics.map(m=>m[1])])}
 const header=[...Object.keys(base),'decision',...run(d.id,base).metrics.map(m=>m[0]+' ('+m[2]+')')];
 fs.writeFileSync(path.join(__dirname,d.id+'.csv'),[header,...rows].map(r=>r.map(csv).join(',')).join('\n')+'\n');
 stats.push({id:d.id,count:rows.length,baseline:run(d.id,base)});
}
const at=(id,patch)=>run(id,{...defaults(defs.find(d=>d.id===id)),...patch});
assert.equal(at('ran',{}).metrics[0][1],15);assert.equal(at('ran',{}).metrics[2][1],0);assert.equal(at('ran',{capacity:10}).metrics[0][1],0);
assert.equal(at('energy',{}).metrics[1][1],25);assert.match(at('energy',{qos:-1}).decision,/Reject/);
assert.match(at('offer',{consent:0}).decision,/Escalate/);assert.match(at('offer',{shown:30}).decision,/Block/);
assert.match(at('fraud',{consent:0}).decision,/Block/);assert.match(at('fraud',{cap:0}).decision,/capacity/);assert.equal(at('fraud',{avail:0}).metrics[2][1],10000);
assert.match(at('edge',{}).decision,/Edge/);assert.match(at('edge',{edgeOK:50,cloudOK:50}).decision,/neither/);
assert.equal(at('change',{}).metrics[2][1],-2);assert.match(at('change',{rollback:0}).decision,/Block/);
assert.equal(at('attach',{}).metrics[2][1],3000);
fs.writeFileSync(path.join(__dirname,'results.js'),'window.TELECOM_RESULTS='+JSON.stringify(stats)+';\n');
console.log(stats.map(x=>x.id+': '+x.count).join(', '), 'total',stats.reduce((s,x)=>s+x.count,0),'· assertions passed');
