// ACE × NSDM Company Lab 1.0 — no API calls. Run with Node 18+.
const CompanyLab = (() => {
  const sources = [
    ['MyBroadband Insights','Q1 2026 national download averages, 21 April','https://mybroadband.co.za/news/cellular/642309-best-mobile-network-in-south-africa-3.html'],
    ['MyBroadband Insights','Q2 2026 national download averages, 16 July','https://mybroadband.co.za/news/cellular/658405-best-mobile-network-in-south-africa-4.html'],
    ['Netflix','Recommended stable connection speeds','https://help.netflix.com/en/node/306'],
    ['Netflix','High setting, HD and UHD hourly upper bounds','https://help.netflix.com/en/node/87'],
    ['Prime Video','Rent and Buy Prime Video Titles, rental window','https://www.primevideo.com/help?csTools=982&nodeId=G4HUP5EWXFZDHGFC'],
    ['Google Cloud','Vision API, Label Detection, standard USD tier','https://cloud.google.com/vision/pricing'],
    ['Takealot','TakealotMORE monthly plans after trial','https://www.takealot.com/takealotmore'],
    ['Naspers','Integrated annual report 2026, Takealot group financial performance','https://www.naspers.com/~/media/Files/N/Naspers-Corp-V2/results-reports-and-events-archive/latest-results/fy-2026/naspers-integrated-annual-report-2026.pdf#page=38']
  ];
  const facts = [
    [0,'MTN','Q1 2026','download_Mbps',83.01],[0,'Vodacom','Q1 2026','download_Mbps',70.69],[0,'Telkom','Q1 2026','download_Mbps',51.55],
    [1,'MTN','Q2 2026','download_Mbps',91.11],[1,'Vodacom','Q2 2026','download_Mbps',71.13],[1,'Telkom','Q2 2026','download_Mbps',52.56],
    [2,'Netflix','FHD','recommended_Mbps',5],[2,'Netflix','UHD','recommended_Mbps',15],
    [3,'Netflix','HD','max_GB_per_hour',3],[3,'Netflix','UHD','max_GB_per_hour',7],
    [4,'Prime Video','rental','library_days',30],[4,'Prime Video','after play','minimum_hours',48],
    [5,'Google Cloud','monthly','free_units',1000],[5,'Google Cloud','paid tier','USD_per_1000',1.5],[5,'Google Cloud','tier ceiling','units',5000000],
    [6,'Takealot','Standard','ZAR_month',39],[6,'Takealot','Premium','ZAR_month',99],
    [7,'Naspers / Takealot group','FY25','revenue_USDm',872],[7,'Naspers / Takealot group','FY25','aEBIT_USDm',-13],
    [7,'Naspers / Takealot group','FY26','revenue_USDm',1044],[7,'Naspers / Takealot group','FY26','aEBIT_USDm',11]
  ].map(([s,entity,scope,metric,value],i)=>({id:'F'+(i+1),entity,scope,metric,value,source:sources[s][0],locator:sources[s][1],url:sources[s][2],snapshot:'2026-12-20'}));
  const f=i=>facts[i-1].value, round=x=>+x.toFixed(6);
  const grid=(...axes)=>axes.reduce((rows,a)=>rows.flatMap(r=>a.map(v=>[...r,v])),[[]]);
  const networks=facts.slice(0,6);
  function stream(network,retained_pct,hours,cap_GB,bias_pct,check_cost){
    const {entity,scope,value,id}=networks[network];
    const rate=value*retained_pct/100, observed=rate*(1+bias_pct/100);
    const choose=x=>x>=f(8)&&cap_GB>=hours*f(10)?'UHD':x>=f(7)&&cap_GB>=hours*f(9)?'FHD':'Defer';
    const baseline=choose(value), checked=choose(observed), feasible=choose(rate);
    const score=q=>q==='Defer'?0:q==='UHD'?(feasible==='UHD'?2:-4):feasible==='Defer'?-4:1;
    const ceiling=score(checked)-score(baseline);
    return {entity,scope,source_id:id,mean_Mbps:value,retained_pct,hours,cap_GB,bias_pct,check_cost,scenario_Mbps:round(rate),probe_Mbps:round(observed),baseline,checked,feasible,baseline_points:score(baseline),checked_net_points:round(score(checked)-check_cost),break_even_points:ceiling,skip_probe:baseline==="Defer"?1:0,selective_net_gain_points:baseline==="Defer"?0:round(ceiling-check_cost),net_gain_points:round(ceiling-check_cost)};
  }
  function prime(start_day,finish_hours,title_hours){
    const inside=start_day<f(11)&&start_day*24+finish_hours<f(11)*24;
    const basic=inside&&finish_hours<f(12);
    const action=basic?'Within minimum':'Check title';
    const verified=inside&&finish_hours<title_hours?'Fits stated scenario':'Check terms';
    return {start_day,finish_hours,title_hours,baseline:action,after_title_lookup:verified,additional_supported_plan:!basic&&verified==='Fits stated scenario'?1:0};
  }
  function vision(images,review_pct,error_reduction_pp,review_USD,loss_USD){
    if(images>f(15))throw Error('Outside modelled tier');
    const api=Math.max(0,images-f(13))*f(14)/1000, reviewed=images*review_pct/100;
    const benefit=reviewed*error_reduction_pp/100*loss_USD, cost=reviewed*review_USD;
    return {images,review_pct,error_reduction_pp,review_USD,loss_USD,API_USD:round(api),reviews:reviewed,with_review_USD:round(api+cost),expected_avoided_loss_USD:round(benefit),break_even_pp:round(100*review_USD/loss_USD),net_gain_USD:round(benefit-cost)};
  }
  function member(orders,eligible,extra_ZAR){
    const delta=f(17)-f(16),gain=eligible*extra_ZAR-delta;
    return {orders,eligible,extra_ZAR,fee_gap_ZAR:delta,naive_gain_ZAR:orders*extra_ZAR-delta,net_gain_ZAR:gain,first_profitable_count:Math.floor(delta/extra_ZAR)+1};
  }
  function capital(year,programme_bps,benefit_bps){
    const revenue=f(year===26?20:18),profit=f(year===26?21:19),delta=revenue*(benefit_bps-programme_bps)/10000;
    return {year:'FY'+year,programme_bps,benefit_bps,revenue_USDm:revenue,aEBIT_USDm:profit,margin_bps:round(10000*profit/revenue),increment_USDm:round(delta),scenario_aEBIT_USDm:round(profit+delta)};
  }
  function sweep(){
    return {
      stream:grid([0,1,2,3,4,5],[5,10,15,20,25,30,50,100],[1,2],[3,6,7,14],[-30,0,30],[0.25]).map(r=>stream(...r)),
      prime:grid([0,10,27,29,30],[24,47,48,60,72],[48,72]).map(r=>prime(...r)),
      vision:grid([1000,10000,100000],[5,10,20],[0,1,2,4,8],[0.2,0.4],[10,20]).map(r=>vision(...r)),
      member:grid([2,4,6,8],[0,1,2,3,4,5,6,7,8],[10,20,30]).filter(([a,b])=>a>=b).map(r=>member(...r)),
      capital:grid([25,26],[25,50,100,150,200],[0,50,100,150,200]).map(r=>capital(...r))
    };
  }
  function summary(rows){
    const fields={stream:'net_gain_points',prime:'additional_supported_plan',vision:'net_gain_USD',member:'net_gain_ZAR',capital:'increment_USDm'};
    return Object.entries(rows).map(([study,a])=>{
      const metric=fields[study], pos=a.filter(r=>r[metric]>0).length,neg=a.filter(r=>r[metric]<0).length;
      return {study,metric,scenarios:a.length,positive:pos,zero:a.length-pos-neg,negative:neg};
    });
  }
  function csv(rows){
    const fields=Object.keys(rows[0]);
    return [fields.join(','),...rows.map(r=>fields.map(k=>typeof r[k]==='number'?r[k]:'"'+String(r[k]).replaceAll('"','""')+'"').join(','))].join('\n')+'\n';
  }
  return {sources,facts,stream,prime,vision,member,capital,sweep,summary,csv};
})();
if(typeof module!=='undefined' && require.main===module){
  const fs=require('node:fs'), rows=CompanyLab.sweep(),summary=CompanyLab.summary(rows);
  for(const [name,a] of Object.entries({facts:CompanyLab.facts,...rows,summary}))fs.writeFileSync(name+'.csv',CompanyLab.csv(a));
  console.table(summary);
}
