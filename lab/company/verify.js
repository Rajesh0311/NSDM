const assert=require('node:assert/strict'),fs=require('node:fs');
function rows(name){
  const [header,...data]=fs.readFileSync(name+'.csv','utf8').trim().split('\n');
  return data.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[header.split(',')[i],v.startsWith('"')?v.slice(1,-1):Number(v)])));
}
const counts={stream:1152,prime:50,vision:180,member:72,capital:50};
const all=rows('summary');assert.equal(all.length,5);
for(const [name,n] of Object.entries(counts)){
  const a=rows(name),s=all.find(x=>x.study===name);
  assert.equal(a.length,n);assert.equal(new Set(a.map(x=>JSON.stringify(x))).size,n);
  assert.equal(a.filter(x=>x[s.metric]>0).length,s.positive);
  assert.equal(a.filter(x=>x[s.metric]<0).length,s.negative);
  assert.equal(a.filter(x=>x[s.metric]===0).length,s.zero);
}
const a=rows('stream'),sum=k=>a.reduce((v,r)=>v+r[k],0);
assert.equal(sum('net_gain_points'),825);assert.equal(sum('selective_net_gain_points'),861);assert.equal(sum('skip_probe'),144);
assert.equal(a.filter(x=>x.break_even_points<0).length,43);
assert.equal(a.filter(x=>x.break_even_points===0).length,853);
assert.equal(a.filter(x=>x.break_even_points>0).length,256);
for(const r of a){
  const score=q=>q==='Defer'?0:q==='UHD'?(r.scenario_Mbps>=15&&r.cap_GB>=7*r.hours?2:-4):(r.scenario_Mbps>=5&&r.cap_GB>=3*r.hours?1:-4);
  assert.equal(r.net_gain_points,score(r.checked)-score(r.baseline)-0.25);
  if(r.skip_probe)assert.equal(r.checked,r.baseline);
}
for(const r of rows('member'))assert.equal(r.net_gain_ZAR,r.eligible*r.extra_ZAR-60);
for(const r of rows('capital'))assert(Math.abs(r.scenario_aEBIT_USDm-r.aEBIT_USDm-r.revenue_USDm*(r.benefit_bps-r.programme_bps)/10000)<1e-6);
for(const r of rows('vision')){
  assert.equal(r.API_USD,(r.images-1000)*.0015);
  assert(Math.abs(r.net_gain_USD-r.reviews*(r.loss_USD*r.error_reduction_pp/100-r.review_USD))<1e-6);
}
for(const r of rows('prime'))assert.equal(r.additional_supported_plan,Number(r.finish_hours>=48&&r.finish_hours<r.title_hours&&r.start_day*24+r.finish_hours<720));
console.log('All 1,504 grid rows and summary checks passed.');
