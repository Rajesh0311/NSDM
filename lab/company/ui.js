(() => {
  const m=CompanyLab, el=id=>document.getElementById('co-'+id);
  const num=x=>Number(x.toFixed(3)).toLocaleString('en-ZA',{maximumFractionDigits:3});
  const list=(label,values,initial)=>({label,values,initial});
  const cases={
    stream:{
      title:'Is a live speed check worth the delay?',
      fact:'MyBroadband Insights measured national averages across mobile networks. Netflix recommends stable speeds of 5 Mbps for FHD and 15 Mbps for UHD. We use its high-setting HD and UHD ceilings of 3 and 7 GB/hour as conservative allowances.',
      prompt:'An independent viewing assistant chooses UHD, FHD or defer. Try 20% of the reported rate, then make the probe overestimate speed by 30%.',
      fields:[list('Network and measurement period',m.facts.slice(0,6).map(x=>x.entity+' · '+x.scope+' · '+x.value+' Mbps'),4),list('Session speed as % of national mean',[5,10,15,20,25,30,50,100],20),list('Viewing time · hours',[1,2],1),list('Data available · GB',[3,6,7,14],7),list('Probe error · %',[-30,0,30],0),list('Check cost · points',[0,0.25,0.5,1,2,5,6],0.25)],
      facts:[1,2,3,4,5,6,7,8,9,10],missing:'Session speed is unknown. Request a fresh measurement before promising a resolution. If the data allowance already rules out both modes, defer without a probe.',
      method:'Multiply the quarterly mean by the session percentage. Apply the probe error only to the checked policy. Both choose the highest mode that meets the speed and budget limits. Score both against simulated session speed. Feasible UHD earns 2, feasible FHD 1, defer 0 and a failed choice −4. Subtract the fee once. A speed guide cannot predict buffering. The two policies are NSDM rules, separate from Netflix Auto.',
      test:'Measure consented session throughput, buffering, data use and the cost of a probe. Compare with the player’s existing adaptive policy at equal viewing budgets.',
      render:r=>[r.net_gain_points>0?'Check adds value':r.net_gain_points<0?'Check loses value':'Break-even','Mean only → '+r.baseline+' · With probe → '+r.checked,'Scenario allows '+r.feasible+'. Net change '+num(r.net_gain_points)+' points.','The gross gain is '+r.break_even_points+' points. '+(r.break_even_points<0?'Even a free check hurts here.':r.skip_probe?'Skip the check. The data limit already decides.':'The check must cost less than the gross gain to help.'),[['Session · Mbps',r.scenario_Mbps],['Probe · Mbps',r.probe_Mbps]]]
    },
    prime:{
      title:'Can an assistant promise enough time to finish?',
      fact:'Prime Video describes a 30-day rental library period and at least 48 hours after playback starts. Some titles allow longer.',
      prompt:'A viewer needs 60 hours after pressing play. Compare a generic support answer with a title-specific lookup. The 72-hour title is hypothetical.',
      fields:[list('Elapsed days before first play',[0,10,27,29,30],10),list('Hours needed after first play',[24,47,48,60,72],60),list('Assumed title window · hours',[48,72],72)],
      facts:[11,12],missing:'The title window is unverified. Use only the minimum and ask for the actual rental expiry before promising an extension.',
      method:'We impose two conservative strict limits. Elapsed hours plus requested time must be below 720 and viewing time below the applicable window. At a boundary, seek confirmation. This does not assert how Prime enforces overlapping clocks or imply an actual denial.',
      test:'Check title-specific terms and timestamps for the relevant market. Measure incorrect promises and unnecessary escalations separately.',
      render:r=>[r.after_title_lookup,'Generic rule → '+r.baseline,'Title lookup supports '+r.additional_supported_plan+' additional plan in this scenario.','The earlier model boundary is '+Math.min(720-r.start_day*24,r.title_hours)+' hours from first play. Verify equality and expiry in the account.',[['Requested hours',r.finish_hours],['Model boundary · h',Math.min(720-r.start_day*24,r.title_hours)]]]
    },
    vision:{
      title:'Would a human check earn its cost?',
      fact:'Google Cloud Vision Label Detection lists the first 1,000 units per month free, then US$1.50 per 1,000 up to five million at standard pricing.',
      prompt:'A hypothetical catalogue team runs one label operation per image. It reviews a selected share. Change the assumed error reduction on reviewed images. Google supplies the tariff only.',
      fields:[list('Monthly images',[1000,10000,100000],10000),list('Share reviewed · %',[5,10,20],10),list('Error reduction · percentage points',[0,1,2,4,8],4),list('Review cost each · USD',[0.2,0.4],0.2),list('Loss per error · USD',[10,20],10)],
      facts:[13,14,15],missing:'The effect of review is unknown. Compare independently adjudicated samples before crediting avoided errors.',
      method:'The baseline uses the same API without review. The model assumes the free allowance is unused. Multiply the reviewed count by the absolute error reduction and loss per error. Subtract reviewer spend. API charges cancel in the difference. Storage, integration and delay are excluded.',
      test:'Blindly label a representative sample, then randomise review within risk groups. Track reviewer errors, delays and all costs.',
      render:r=>['US$'+num(r.net_gain_USD)+' incremental value','API alone US$'+num(r.API_USD)+' · With review US$'+num(r.with_review_USD),r.reviews+' reviews. Expected avoided loss US$'+num(r.expected_avoided_loss_USD)+'.','Review breaks even at a '+num(r.break_even_pp)+' percentage point reduction among reviewed images.',[['Review spend · USD',r.with_review_USD-r.API_USD],['Avoided loss · USD',r.expected_avoided_loss_USD]]]
    },
    member:{
      title:'Should a plan adviser suggest Premium?',
      fact:'TakealotMORE lists Standard at R39/month and Premium at R99/month after the trial. The monthly price difference is R60.',
      prompt:'Compare counting every order with checking which orders actually receive an additional benefit. The value per eligible order is your assumption.',
      fields:[list('Monthly orders',[2,4,6,8],6),list('Orders with extra benefit',[0,1,2,3,4,5,6,7,8],2),list('Extra value per eligible order · R',[10,20,30],20)],
      facts:[16,17],missing:'Eligibility has not been established. Verify the basket and benefits before recommending an upgrade.',
      method:'Count only the incremental benefit beyond Standard. Multiply eligible orders by value, then subtract the R60 premium. Break-even is a tie. All other differences are excluded. No delivery fee or entitlement is inferred.',
      test:'Check actual eligible orders and counterfactual delivery fees with permission. Include substitutions, refunds and unused benefits.',
      render:r=>[r.net_gain_ZAR>0?'Premium ahead':r.net_gain_ZAR<0?'Standard ahead':'Equal value','All-order estimate R'+r.naive_gain_ZAR+' · Checked estimate R'+r.net_gain_ZAR,'The eligibility check removes R'+(r.naive_gain_ZAR-r.net_gain_ZAR)+' of assumed benefits.','Premium first wins at '+r.first_profitable_count+' eligible orders at this value.',[['Fee gap · R',r.fee_gap_ZAR],['Extra value · R',r.eligible*r.extra_ZAR]]]
    },
    capital:{
      title:'How much room is there for an AI programme?',
      fact:'Naspers reports Takealot group revenue of US$872m and adjusted EBIT of −US$13m for FY25. In FY26 those figures were US$1,044m and US$11m.',
      prompt:'Stress the reported operating result with an imagined annual AI programme. Vary expense and independently realised benefit in basis points of revenue. One basis point is 0.01%.',
      fields:[list('Financial year',[25,26],26),list('Incremental expense · basis points',[25,50,100,150,200],150),list('Realised benefit · basis points',[0,50,100,150,200],0)],
      facts:[18,19,20,21],missing:'Benefit has no verified counterfactual. Model zero benefit as a downside case and withhold the investment conclusion.',
      method:'Add revenue × (benefit − expense) / 10,000 to reported adjusted EBIT. Assume all costs and benefits flow through the same period. Incremental break-even and positive group earnings are different tests. This static sensitivity exercise excludes capitalisation, tax and financing.',
      test:'Require a named intervention and verify realised incremental operating contribution versus matched units. Never attribute historical growth to this hypothetical programme.',
      render:r=>['US$'+num(r.scenario_aEBIT_USDm)+'m scenario adjusted EBIT','Reported US$'+r.aEBIT_USDm+'m · Change US$'+num(r.increment_USDm)+'m','Reported margin '+num(r.margin_bps)+' basis points.','To break even on the programme, benefit must match '+r.programme_bps+' bp. For group adjusted EBIT above zero, benefit must exceed '+num(r.programme_bps-r.margin_bps)+' bp.',[['Programme cost · USD m',r.revenue_USDm*r.programme_bps/10000],['Benefit · USD m',r.revenue_USDm*r.benefit_bps/10000]]]
    }
  };
  let key,run;
  const links=[...document.querySelectorAll('.co-tabs a')];
  function calculate(){
    const c=cases[key],fields=[...el('inputs').querySelectorAll('select')];
    if(key==='member'){
      for(const opt of fields[1].options)opt.disabled=+opt.value>+fields[0].value;
      if(+fields[1].value>+fields[0].value)fields[1].value=fields[0].value;
    }
    const args=fields.map(s=>+s.value), r=m[key](...args), [title,base,gain,flip,bars]=c.render(r);
    const missing=el('missing').checked;
    const max=Math.max(1,...bars.map(b=>b[1]));
    el('result').innerHTML=missing?'<small>EVIDENCE MISSING</small><h3>Withhold the recommendation</h3><p>'+c.missing+'</p>':
      '<small>SIMULATED OUTCOME</small><h3>'+title+'</h3><p>'+base+'</p><p>'+gain+'</p>'+
      bars.map(([name,value])=>'<p>'+name+' · '+num(value)+'</p><div class="co-scale"><i style="width:'+100*value/max+'%"></i></div>').join('')+'<hr><p>'+flip+'</p>';
    el('hold').textContent=missing?'The export records a hold and omits the unsupported result.':'Remove the decisive fact to see what the adviser can still justify.';
    run={version:'1.0',study:key,scope:'Independent simulation',public_inputs:m.facts.filter(x=>c.facts.includes(+x.id.slice(1))),assumptions:missing?null:Object.fromEntries(fields.map((s,i)=>[c.fields[i].label,s.selectedOptions[0].text])),result:missing?null:r,decision:missing?'Hold':title,reason:missing?c.missing:flip,method:c.method,next_evidence:c.test};
  }
  function open(){
    key=Object.hasOwn(cases,location.hash.slice(1))?location.hash.slice(1):'stream';
    const c=cases[key];
    links.forEach(a=>{if(a.hash==='#'+key)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
    el('case').hidden=false;
    el('intro').innerHTML='<h3>'+c.title+'</h3><p><b>Published inputs.</b> '+c.fact+'</p><p>'+c.prompt+'</p>';
    el('inputs').innerHTML=c.fields.map(({label,values,initial},i)=>'<label>'+label+'<select>'+values.map((v,j)=>{const val=key==='stream'&&i===0?j:v;return '<option value="'+val+'" '+(val===initial?'selected':'')+'>'+(key==='capital'&&i===0?'FY':'')+v+'</option>'}).join('')+'</select></label>').join('');
    el('method').innerHTML='<p>'+c.method+'</p><p><b>What would verify it?</b> '+c.test+'</p><a href="#data">Check the sources and assumptions ↓</a>';
    el('rows').href='/lab/company/'+key+'.csv';
    el('missing').checked=false;
    calculate();
  }
  function navigate(){
    if(Object.hasOwn(cases,location.hash.slice(1))){open();el('case').scrollIntoView({block:'start'})}
  }
  el('inputs').onchange=el('missing').onchange=calculate;
  el('reset').onclick=open;
  el('save').onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(run,null,2)],{type:'application/json'}));
    a.download='NSDM-'+key+'-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  links.forEach(a=>a.onclick=()=>{if(location.hash===a.hash)el('case').scrollIntoView()});
  addEventListener('hashchange',navigate);
  open();if(Object.hasOwn(cases,location.hash.slice(1)))navigate();
})();
