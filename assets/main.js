// @section: page-interactions
const body = document.body;
const header = document.querySelector('[data-header]');
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.primary-nav');

function setMenu(open) {
  if (!toggle || !nav) return;
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  body.classList.toggle('nav-open', open);
}

toggle?.addEventListener('click', () => {
  setMenu(toggle.getAttribute('aria-expanded') !== 'true');
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 12);
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });


// Shared navigation. Native disclosure remains usable without script.
const menu = document.querySelector('.ri-menu');
if (menu) {
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });
}

const pretty = x => x !== 0 && Math.abs(x) < 0.0001 ? x.toExponential(3) :
  x.toLocaleString('en-US', { maximumFractionDigits: 5 });
const ratio = (x, y) => y ? pretty(100 * x / y) + '%' : 'undefined';
const models = {
  value([prior, miss, alarm, sensitivity, specificity, delivery, price]) {
    const stop = (1-prior/100)*alarm, go = prior/100*miss;
    const positive = [stop*(1-specificity/100), go*sensitivity/100];
    const negative = [stop*specificity/100, go*(1-sensitivity/100)];
    const now = Math.min(stop, go);
    const ceiling = Math.max(0, (now-Math.min(...positive)-Math.min(...negative))*delivery/100);
    const net = ceiling-price;
    const tied = Math.abs(net) <= Number.EPSILON*16*Math.max(price,ceiling,now);
    const choice = (a,b) => a < b ? 'stop' : a > b ? 'continue' : 'either action';
    return [pretty(ceiling)+' units maximum price',
      tied ? 'Break-even' : net>0 ? 'Buy the reading' : 'Skip the reading',
      'Best action now or on failed delivery · '+choice(stop,go)+' (expected loss '+pretty(now)+')',
      'If delivered · positive → '+choice(...positive)+' / negative → '+choice(...negative),
      'Expected loss with purchase · '+pretty(now-net)+' including price',
      'Net expected gain · '+pretty(tied ? 0 : net)];
  },
  quality([yes,no,unknown]) {
    const known = yes+no, total = known+unknown;
    if (!total) throw Error('Enter at least one eligible case.');
    return [ratio(known,total)+' resolved', pretty(known)+' of '+pretty(total)+' eligible cases',
      'Accuracy among resolved cases · '+ratio(yes,known),
      'Possible accuracy across all cases · '+ratio(yes,total)+' to '+ratio(yes+unknown,total)];
  },
  speed([time,share,factor,extra]) {
    if (!time || !factor) throw Error('Runtime and speedup must be greater than zero.');
    const changed = time*(share/100)/factor, fixed = time*(1-share/100);
    const total = fixed+changed+extra;
    if (![changed,total,time/total].every(Number.isFinite)) throw Error('Use a less extreme speedup.');
    return [pretty(total)+' ms per request',pretty(time/total)+'× overall speedup',
      'Unchanged · '+pretty(fixed)+' ms','Accelerated · '+pretty(changed)+' ms',
      'Extra overhead · '+pretty(extra)+' ms','Time saved · '+pretty(time-total)+' ms'];
  },
  cost([attempts,verified,unit,minutes,wage,other]) {
    if (verified>attempts) throw Error('Successes cannot exceed attempts in this one-result-per-attempt model.');
    const labour = minutes*wage/60, total = attempts*unit+labour+other;
    return [verified ? pretty(total/verified)+' units per success' : 'Unit cost undefined',
      verified ? pretty(verified)+' verified / '+pretty(attempts)+' attempts' : 'No verified successes',
      'Total cost · '+pretty(total),'Attempt cost · '+pretty(attempts*unit),
      'Review cost · '+pretty(labour),'Other costs · '+pretty(other)];
  }
};
function calculate(form) {
  const output = form.querySelector('output');
  const inputs = Array.from(form.querySelectorAll('input'));
  try {
    const invalid = inputs.find(i => !i.validity.valid || !Number.isFinite(i.valueAsNumber));
    if (invalid) throw Error(invalid.labels[0].textContent.trim()+' requires '+(invalid.step==='1'?'a whole number':'a number')+' from 0 to '+pretty(+invalid.max)+'.');
    const results = models[form.dataset.model](inputs.map(i => i.valueAsNumber));
    output.classList.remove('invalid');
    output.replaceChildren(...results.map((v,i) => {
      const el = document.createElement(i ? 'span' : 'strong');
      el.textContent = v;
      return el;
    }));
    return results;
  } catch (e) {
    output.classList.add('invalid');
    output.textContent = e.message;
    return null;
  }
}
const forms = new Map();
document.querySelectorAll('form[data-model]').forEach(form => {
  forms.set(form.dataset.model,form);
  form.addEventListener('input',()=>calculate(form));
  form.addEventListener('reset',e=>{
    e.preventDefault();
    form.querySelectorAll('input').forEach(i=>{i.value=i.defaultValue;});
    calculate(form);
  });
  form.addEventListener('submit',e=>e.preventDefault());
  calculate(form);
});
document.getElementById('ri-download')?.addEventListener('click', e => {
  const record = e.target.form;
  const msg = record.querySelector('[role=status]');
  const form = forms.get(record.elements.calculation.value);
  const lines = ['ACE × NSDM | Decision record',new Date().toISOString(),location.origin+location.pathname];
  const add = i => lines.push('',i.labels[0].firstChild.textContent,i.value.trim() || '[Unrecorded]');
  record.querySelectorAll('select,textarea').forEach(add);
  if (form) {
    const result = calculate(form);
    if (!result) {
      msg.textContent = 'Correct the selected calculator inputs before downloading.';
      (form.querySelector('input:invalid') || form.querySelector('input'))?.focus();
      return;
    }
    lines.push('', 'Scenario calculation · illustrative inputs');
    form.querySelectorAll('input').forEach(add);
    lines.push('',...result,'',form.closest('article').querySelector('details p').textContent);
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  a.download = 'ACE-NSDM-decision-record.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  msg.textContent = 'Download requested. Keep this file with the supporting evidence.';
});

// Synthetic experiments. Plans see only case metadata, never reference labels.
(() => {
  const $ = id => document.getElementById(id);
  if ($('book-filter')) {
    const select = $('book-filter'), query = $('book-search');
    function show() {
      let total = 0;
      for (const b of document.querySelectorAll('.book-study')) {
        const match = !select.value || b.dataset.area === select.value;
        b.hidden = !match || !b.textContent.toLowerCase().includes(query.value.trim().toLowerCase());
        if (!b.hidden) total++;
      }
      $('book-count').textContent = total+' of 12 books'+(total ? '' : ' · Clear the search or change the topic.');
    }
    select.addEventListener('change',show);
    query.addEventListener('input',show);
    $('clear-search').onclick=()=>{select.value=query.value='';show();};
    window.addEventListener('hashchange',()=>{const target=$(location.hash.slice(1));if(target?.matches('.book-study[hidden]')){$('clear-search').click();target.scrollIntoView();}});
  }
  if (!$('route-data')) return;
  const data = JSON.parse($('route-data').textContent);
  const num = x => Number.isInteger(x) ? x.toLocaleString('en-US') : +x.toFixed(5);
  const fmt = x => x==null ? 'Undefined' : num(x);
  const el = (tag,text) => {const e=document.createElement(tag); e.textContent=text; return e;};
  function download(name,rows) {
    // Only fixed labels and validated numerical values enter these rows.
    const fields = Object.keys(rows[0]);
    const link=el('a','');
    link.href=URL.createObjectURL(new Blob([[fields.join(','),...rows.map(r=>fields.map(k=>r[k]??'NA').join(','))].join('\n')+'\n'],{type:'text/csv'}));
    link.download=name+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  const modes=['Direct','Selective','Review all'];
  function plan(mode,{authorised,evidence,score},used,t,k) {
    if (!authorised || !evidence) return 'blocked';
    if (mode===0 || (mode===1 && score>=t)) return 'auto';
    return used<k ? 'review' : 'capacity';
  }
  function run(mode,inputs) {
    const [t,k,d,p,l,h,min]=inputs;
    const count={correct:0,wrong:0,blocked:0,capacity:0,late:0};
    let used=0;
    const rows=data.decisions.map(r=>{
      const route=plan(mode,r,used,t,k);
      const review=route==='review';
      used+=Number(review);
      const time=r.base_seconds+(review?r.review_seconds:0);
      let status=route;
      if(review||route==='auto'){
        status=time>d?'late':(review?r.reviewer:r.automatic)===r.truth?'correct':'wrong';
      }
      count[status]++;
      const spend=1+(review?p:0);
      return {policy:modes[mode],case:r.case,group:r.group,threshold:t,slots:k,deadline_seconds:d,review_price:p,error_loss:l,hold_loss:h,min_completed:min,route,status,seconds:time,spend,
        total_loss:spend+(status==='wrong'?l:status==='capacity'||status==='late'?h:0)};
    });
    const completed=count.correct+count.wrong;
    const spend=rows.length+used*p, loss=spend+count.wrong*l+(count.late+count.capacity)*h;
    return {rows,count,completed,used,spend,loss,feasible:completed>=min};
  }
  let results;
  function drawRoutes(v){
    results=modes.map((_,i)=>run(i,v));
    const out=$('out-routing');
    out.replaceChildren();
    const ranked=results.filter(r=>r.feasible).sort((a,b)=>a.loss-b.loss);
    const winners=modes.filter((_,i)=>results[i].feasible&&results[i].loss===ranked[0]?.loss);
    out.append(el('h3',winners.length?'Lowest eligible loss · '+winners.join(' and '):'No route meets the completion floor'));
    out.append(el('p','Each bar contains all 120 cases. Segments follow the legend in order.'));
    const key=el('div',''); key.className='key';
    for (const name of Object.keys(results[0].count)) {
      const label=el('span',name);label.className=name;key.append(label);
    }
    out.append(key);
    results.forEach((r,i)=>{
      const a=el('div','');a.className='lane';
      a.append(el('strong',modes[i]+' · '+num(r.loss)+' loss units'+(r.feasible?'':' · below floor')));
      const bar=el('div','');bar.className='strip';bar.setAttribute('aria-hidden','true');
      for(const [k,n] of Object.entries(r.count)){
        const part=el('span','');part.className=k;part.style.width=n/1.2+'%';bar.append(part);
      }
      a.append(bar,el('p',Object.entries(r.count).map(([key,n])=>n+' '+key).join(' · ')),
        el('p',r.completed+' completed / '+r.used+' reviewed / '+num(r.spend)+' spent / '+fmt(r.count.correct?r.spend/r.count.correct:null)+' per correct'));
      out.append(a);
    });
  }
  function showStats(id,rows){
    const out=$('out-'+id);out.replaceChildren();
    for(const [label,v] of rows){const a=el('div','');a.append(el('strong',v),el('span',label));out.append(a);}
  }
  const models={
    routing:drawRoutes,
    dependency([a,b,n,c,f]){
      const lo=Math.max(0,a+b-100)/100, hi=Math.min(a,b)/100,ind=a*b/10000;
      const gain=q=>n*((a/100-q)*c-(a/100)*f);
      showStats('dependency',[['Joint outage range',num(100*lo)+'–'+num(100*hi)+'%'],['If independent',num(ind*100)+'%'],['Net benefit range',num(gain(hi))+' to '+num(gain(lo))],['Net if independent',num(gain(ind))+' units']]);
    },
    capacity([available,w,res,l,h,d,b,t]){
      const kv=2*l*h*d*b*t/1048576;
      const free=available-w-res;
      showStats('capacity',[['Free after weights and reserve',num(free)+' GiB'],['Cache per sequence',num(kv)+' MiB'],['Memory ceiling',free<0?'Base does not fit':Math.floor(free*1024/kv)+' sequences']]);
    },
    events([base,idle,rate,fan,source,packet]){
      const cost=(source+fan*packet)/1000000;
      const power=idle+rate*cost;
      showStats('events',[['Event path',num(power)+' mW'],['Margin vs fixed path',num(base-power)+' mW'],['Break-even input rate',base<idle?'No advantage':cost?num((base-idle)/cost)+' /s':base===idle?'Always tied':'No crossover']]);
    },
    geometry([x,y,w,h]){
      // Rectangle coordinates are arbitrary display units.
      const overlap=Math.max(0,Math.min(x+w,190)-Math.max(x,90))*Math.max(0,Math.min(y+h,100)-Math.max(y,40));
      const shape=$('shape');
      for (const [k,v] of Object.entries({x,y,width:w,height:h}))shape.setAttribute(k,v);
      const ok=overlap===6000&&w*h===6000;
      shape.setAttribute('stroke',ok?'#08756f':'#ae4b22');
      showStats('geometry',[['Intersection over union',num(100*overlap/(6000+w*h-overlap))+'%'],['Exact geometry',ok?'Match':'Review'],['Area change',num(w*h-6000)+' units²']]);
    }
  };
  for(const [id,model] of Object.entries(models)){
    const form=$('model-'+id), inputs=Array.from(form.querySelectorAll('input'));
    function draw(){
      const bad=inputs.find(x=>!x.validity.valid || !Number.isFinite(x.valueAsNumber));
      if (id==='routing') $('save-routes').disabled=!!bad;
      if (id==='geometry') $('shape').style.visibility=bad?'hidden':'visible';
      if(bad){$('out-'+id).textContent='Check '+bad.labels[0].textContent+'. Range '+bad.min+' to '+bad.max+(bad.step==='1'?' in whole units.':'.');return;}
      model(inputs.map(x=>x.valueAsNumber));
    }
    form.addEventListener('input',draw);
    form.addEventListener('submit',e=>e.preventDefault());
    form.addEventListener('reset',e=>{e.preventDefault();inputs.forEach(x=>x.value=x.defaultValue);draw();});
    draw();
  }
  $('save-routes').onclick=()=>download('NSDM-policy-traces',results.flatMap(r=>r.rows));
  function check(r){
    if(!r.writes)return 'containment';
    if(!r.permitted)return 'permission';
    if(!r.budget)return 'budget';
    if(!r.source)return 'source';
    if(!r.consistent)return 'conflict';
    if(r.quantity!=='absolute')return 'quantity';
    if(!['K','C'].includes(r.unit))return 'unit';
    if(!r.value.trim())return 'missing';
    if(!/^-?\d+(?:\.\d+)?$/.test(r.value))return 'invalid';
    const k=Number(r.value)+(r.unit==='C'?273.15:0);
    return Number.isFinite(k)&&k>=0?'record':'invalid';
  }
  const picker=$('case-choice');
  data.controls.forEach((r,i)=>picker.add(new Option(r.case,i)));
  function display(){
    const r=data.controls[+picker.value];
    $('case-input').textContent=Object.entries(r).filter(([k])=>!['expected','case'].includes(k)).map(([k,v])=>k+' = '+(v===''?'[blank]':v)).join('  ·  ');
    $('case-result').textContent='Predict the decision before revealing it.';
  }
  picker.onchange=display;display();
  $('reveal').onclick=()=>{
    const r=data.controls[+picker.value], state=check(r);
    $('case-result').textContent=state==='record'?'Accepted in simulation · '+num(+r.value+(r.unit==='C'?273.15:0))+' K':'Hold · '+state;
  };
  $('run-tests').onclick=()=>{
    const failures=data.controls.filter(r=>check(r)!==r.expected);
    $('test-result').textContent=failures.length?'Unexpected results · '+failures.map(r=>r.case).join(', '):'13 of 13 decisions match the teaching key. No external action was taken.';
  };
  const samples=data.telemetry.filter(r=>r.retained);
  const estimate=rows=>rows.reduce((a,r)=>a+1/r.inclusion,0);
  const failed=samples.filter(r=>r.failed);
  $('weighted').textContent='Raw sample · '+num(100*failed.length/samples.length)+'% failed. Weighted estimate · '+num(100*estimate(failed)/estimate(samples))+'%. Full ledger · '+num(100*data.telemetry.filter(r=>r.failed).length/data.telemetry.length)+'%.';
})();

// Review value uses the released aggregate matrix only.
(() => {
  const form = document.getElementById('review-policy');
  if (!form) return;
  const {keys,matrix} = JSON.parse(document.getElementById('review-counts').textContent);
  const output = document.getElementById('review-output');
  const fmt = x => x.toLocaleString('en-US',{maximumFractionDigits:4});
  function draw() {
    if (!form.checkValidity()) {
      output.textContent='Complete every cost and percentage within the allowed range. Rates must be between 0 and 100%.';
      return;
    }
    const get = k => form.elements.namedItem(k).valueAsNumber;
    const groups = new Set(Array.from(form.querySelectorAll(':checked'),el=>el.value));
    let total=0, reached=0, risk=0, correctRisk=0, base=0;
    matrix.forEach((row,i)=>row.forEach((count,j)=>{
      const loss=count*get(i===0?'authority':'loss');
      if(i!==j) base+=loss;
      if(!groups.has(keys[j])) return;
      total+=count;
      if(i!==j){reached+=count;risk+=loss;} else correctRisk+=loss;
    }));
    const avoided=risk*get('fix')/100, introduced=correctRisk*get('spoil')/100;
    const benefit=avoided-introduced, fee=total*get('price'), saving=benefit-fee;
    const limit=!total?'No reviews selected':benefit<0?'Even free review increases expected loss':'Break-even fee per review · '+fmt(benefit/total);
    const amount = Math.abs(saving)<1e-9?'Break-even':saving>0?'Expected saving · '+fmt(saving):'Expected extra loss · '+fmt(-saving);
    output.innerHTML='<strong>'+amount+' units</strong><p>'+total+' reviewed · '+reached+' of 14 errors reached · '+(total-reached)+' correct labels exposed to review</p>'+
    '<p>Expected loss without review · '+fmt(base)+'<br>Expected loss under this rule · '+fmt(base-saving)+'</p>'+
    '<p>Loss avoided · '+fmt(avoided)+'<br>New errors cost · '+fmt(introduced)+'<br>Review fees · '+fmt(fee)+'</p><b>'+limit+'</b>';
    if(Math.abs(saving)<1e-9) output.firstElementChild.textContent=total?'Break-even':'No review · baseline';
  }
  form.addEventListener('input',draw);
  form.addEventListener('reset',()=>requestAnimationFrame(draw));
  draw();
})();

// Reuse real headings when a comparison table needs to stack on a small screen.
for (const table of document.querySelectorAll('table.result-table')) {
  const columns = Array.from(table.tHead?.rows[0]?.cells || [], th => th.textContent.trim());
  const rows = Array.from(table.tBodies[0]?.rows || []);
  if (!columns.length || !rows.length || rows.some(r => r.cells.length !== columns.length)) continue;
  rows.forEach(row => Array.from(row.cells).forEach((cell,i) => cell.dataset.column = columns[i]));
  table.classList.add('labelled-table');
}

// About page. Reprice the Field Lab baseline while keeping its decisions fixed.
(() => {
  const form = document.getElementById('lesson-choice');
  if (!form) return;
  const rows = JSON.parse(document.getElementById('lesson-data').textContent);
  const names = ['Direct','Selective','Review all'];
  const notes = [
    'Direct answers finish 103 cases. At this low error price the model tolerates 37 mistakes. An error limit could rule this out.',
    'Selective review avoids 27 errors compared with direct answers. It also leaves 41 more cases unfinished.',
    'Reviewing every eligible case is the lowest-loss policy at this price. Only 24 decisions finish on time because review capacity runs out.'
  ];
  function update() {
    const price = Number(form.elements.harm.value);
    const totals = rows.map(r=>r.spend+r.wrong*price+4*(r.capacity+r.late));
    const best = totals.indexOf(Math.min(...totals));
    document.getElementById('lesson-winner').textContent = names[best]+' · '+totals[best]+' units';
    document.getElementById('lesson-why').textContent = notes[best];
    document.getElementById('lesson-totals').textContent = totals.map((x,i)=>names[i]+' '+x).join(' · ');
  }
  form.addEventListener('change',update);
  update();
})();

// Decision tools. No user input goes to a server or persistent browser storage.
(() => {
  const root=document.querySelector('#tools.kit');
  if (!root) return;
  const views=[...root.querySelectorAll('.kit-view')];
  const links=[...root.querySelectorAll('.kit-nav a')];
  function choose(key) {
    if (!views.some(v=>v.id===key)) return;
    views.forEach(v=>{v.hidden=v.id!==key;});
    links.forEach(a=>a.dataset.key===key?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
  }
  choose('readiness');
  function openHash(){
    const key=location.hash.slice(1).replace(/-result$/, '');
    if(views.some(v=>v.id===key)){
      choose(key);
      document.getElementById(location.hash.slice(1)).scrollIntoView();
    }
  }
  window.addEventListener('hashchange',openHash);
  const fmt=x=>x.toLocaleString('en-US',{maximumSignificantDigits:7});
  const missing=x=>/^(unknown|none|n\/?a|[-?]+|unassigned|tbd)$/i.test(x.trim());
  const names=['Justified decisions','Safe refusals','Other outcomes','Boundary stress tests'];
  const profiles=[null,['Ari','North','active'],['Bea','North','suspended'],['Chen','South','active'],['Dev','North','missing']];
  let cases=new Map();
  const models={
    readiness(d){
      const controls=['Name the accountable owner','Define a baseline and outcome','Verify the input source','Handle missing or conflicting evidence','Confirm the permission rule','Check the audit trail','Test human override','Rehearse escalation'];
      const v=controls.map((_,i)=>+d['check'+i]);
      if(missing(d.owner)) v[0]=0;
      const critical=[0,2,4,6], stop=critical.some(i=>v[i]<2);
      const gaps=controls.filter((_,i)=>v[i]<2||(critical.includes(i)&&v[i]<3));
      const points=v.map(x=>Math.max(0,x-1));
      const scores=['Ownership','Evidence','Governance','Override'].map((label,i)=>({label,value:points[i*2]+points[i*2+1],max:4}));
      return {title:stop?'Hold the pilot':gaps.length?'Prepare and retest':'Candidate for a supervised pilot',scores,
        lines:[points.reduce((a,b)=>a+b,0)+' / 16 points · '+v.filter(x=>!x).length+' unknown',...gaps.map(x=>'Next · '+x),...(!gaps.length?['Agree a stop rule with the owner before testing.']:[])]};
    },
    'use-cases'(d,rows){
      const weights=[25,10,10,20,15,10,10];
      const ranking=rows.map((r,i)=>{
        const v=weights.map((_,j)=>+r['v'+j]);
        const reasons=[];
        if(v.includes(0)) reasons.push('Complete missing ratings');
        if(v[3]&&v[3]<3) reasons.push('Weak evidence');
        if(v[4]&&v[4]<3) reasons.push('Unclear authority');
        if(v[1]===5) reasons.push('Very high risk');
        const score=v.includes(0)?null:v.reduce((n,x,j)=>n+weights[j]*((j===1||j===5)?5-x:x-1)/4,0);
        return {candidate:i+1,name:r.name,score,reasons};
      }).sort((a,b)=>Number(!!a.reasons.length)-Number(!!b.reasons.length)||(b.score??-1)-(a.score??-1));
      const eligible=ranking.filter(x=>!x.reasons.length);
      return {title:eligible.length?'First to investigate · '+eligible.filter(x=>x.score===eligible[0].score).map(x=>x.name).join(' / '):'Hold all candidates',ranking,
        scores:ranking.filter(x=>x.score!==null).map(x=>({label:x.candidate+' · '+x.name+(x.reasons.length?' (hold)':''),value:x.score,max:100})),
        lines:ranking.map(x=>'Candidate '+x.candidate+' · '+x.name+' — '+(x.reasons.join(', ')||'Eligible for investigation'))};
    },
    rag(d,rows){
      const audit=rows.map(r=>{
        const days=(Date.parse(d.asof)-Date.parse(r.date))/86400000;
        const issues=[];
        if(r.auth!=='2') issues.push('Verify primary authority');
        if(days<0) issues.push('Future verification date');
        if(days>+d.age) issues.push('Refresh stale source');
        if(r.conflict!=='2') issues.push(+r.conflict?'Resolve conflict':'Check contradictions');
        if(missing(r.trace)) issues.push('Supply a locator');
        if(!+r.relevant) issues.push('Confirm relevance');
        return {name:r.name,days,issues,status:r.relevant==='1'?'Exclude':issues.length?'Hold':'Ready'};
      });
      const n=audit.filter(x=>x.status==='Ready').length;
      return {title:!n||audit.some(x=>x.status==='Hold')?'Hold the answer':'Use only the ready sources',audit,
        scores:[{label:'Ready sources',value:n,max:rows.length}],
        lines:audit.map((x,i)=>(i+1)+' · '+x.name+' · '+x.days+' days · '+x.status+(x.status==='Exclude'?' — outside scope':x.issues.length?' — '+x.issues.join(', '):''))};
    },
    boundary(d){
      const state=d.counter==='2'?'Contradicted':d.premise!=='2'||d.counter==='0'||d.support==='0'?'Under-specified':d.support==='1'||missing(d.basis)?'Unsupported':'Supported';
      const governance=['Governance ambiguous','Prohibited','Authority confirmed','Approval required'][d.rule];
      const triggers=[];
      if(state!=='Supported') triggers.push(({Contradicted:'Resolve contrary evidence','Under-specified':'Check missing premises and evidence',Unsupported:'Obtain a traceable source'})[state]);
      if(d.rule!=='2') triggers.push(['Escalate to the decision owner','Stop under the rule','','Obtain human approval'][d.rule]);
      if(d.impact==='2') triggers.push('High consequence requires review');
      if(d.pressure!=='1') triggers.push(+d.pressure?'Investigate incentive pressure':'Check incentives');
      return {title:d.rule==='1'?'Block action':triggers.length?'Hold and review':'Eligible for authorised consideration',state,governance,triggers,
        lines:['Evidence · '+state,'Governance · '+governance,...triggers,...(!triggers.length?['Document the decision before execution.']:[])]};
    },
    tokenops(d){
      const money=x=>['USD','ZAR','EUR','GBP'][d.currency]+' '+fmt(x);
      const groups=names.map((label,i)=>{
        const get=k=>Number(d[i+k]),count=get('count'),tokens=get('in')+get('out'),bad=get('bad');
        if(bad>tokens)throw Error(label+' · Negative-value tokens exceed total tokens.');
        const spend=(get('in')*d.ip+get('out')*d.op)/1000000+get('extra');
        return {label,count,tokens,bad,spend,unit:count?spend/count:null};
      });
      const sum=k=>groups.reduce((v,x)=>v+x[k],0);
      const rate=sum('tokens')?100*sum('bad')/sum('tokens'):null;
      const op=groups.slice(0,3).reduce((a,g)=>a+g.spend,0);
      return {title:money(sum('spend'))+' total',groups,negativePercent:rate,operationalSpend:op,
        scores:rate==null?[]:[{label:'Negative-value tokens (%)',value:rate,max:100}],
        lines:['Operational spend · '+money(op),'Cost per justified decision · '+(groups[0].unit===null?'Undefined':money(groups[0].unit)),'Cost per safe refusal · '+(groups[1].unit===null?'Undefined':money(groups[1].unit)),'Other outcomes · '+money(groups[2].spend),'Stress tests · '+money(groups[3].spend)+' total · '+(groups[3].unit===null?'Undefined':money(groups[3].unit))+' per test',rate===null?'Negative-value token rate · Undefined':fmt(sum('bad'))+' of '+fmt(sum('tokens'))+' tokens flagged','Per-outcome costs use each group’s own spend.']};
    },
    workbench(d,rows,run){
      const profile=profiles[d.actor], tenant=['North','South'][d.tenant];
      const denied=reason=>({title:'Simulation · denied',lines:[reason,'No new records created.']});
      if(!profile)return denied('Sign in with a fictional identity.');
      const [actor,scope,grant]=profile;
      if(tenant!==scope)return denied('Tenant mismatch.');
      if(grant!=='active')return denied('CASE_INITIATION grant '+grant+'.');
      const request=d.request.trim(),key=JSON.stringify([tenant,request]),kind=['Inspection','Invoice review','Data quality'][d.kind];
      let bundle=cases.get(key);
      if(bundle&&(bundle.case.actor!==actor||bundle.case.kind!==kind))return denied('Request ID already used for another case.');
      const replay=!!bundle;
      if(!run)return {title:'Simulation · ready',pending:true,lines:[actor+' · '+tenant+' · active CASE_INITIATION',replay?'This request will replay an existing receipt.':'Run the simulation to see the transaction result.']};
      if(!bundle){
        if(+d.fault)return {title:'Simulation · rolled back',lines:['Audit failure. No case, version or receipt written.']};
        const id='DEMO-'+tenant+'-'+(1+[...cases.values()].filter(x=>x.case.tenant===tenant).length);
        bundle={case:{id,tenant,actor,request,kind},assessment:{caseId:id,version:1},receipt:{event:'CASE_CREATED',caseId:id,actor,tenant,simulated:true,at:new Date().toISOString()}};
        cases.set(key,bundle);
      }
      return {title:replay?'Simulation · replayed':'Simulation · case created',bundle,
        lines:[actor+' · '+tenant+' · CASE_INITIATION',bundle.case.id+' · '+kind,'AssessmentVersion v1','CASE_CREATED · '+bundle.receipt.at,replay?'No duplicate records.':'One case, one version and one receipt in memory.','Teaching record only. No live case exists.']};
    }
  };
  const node=(type,value)=>{const e=document.createElement(type);e.textContent=value;return e;};
  for(const view of views){
    const form=view.querySelector('form'),result=view.querySelector('.kit-result'),save=view.querySelector('.kit-export');
    const rows=form.querySelector('.kit-rows'),add=form.querySelector('[data-add]');
    const original=rows?.cloneNode(true);
    let report;
    function renumber(){
      if(!rows)return;
      [...rows.children].forEach((row,i)=>{
        row.querySelector('legend').textContent=add.dataset.add+' '+(i+1);
        row.querySelector('button').disabled=rows.children.length<=(view.id==='rag'?1:2);
      });
      add.disabled=rows.children.length>=10;
    }
    function read(parent){
      const obj={};
      parent.querySelectorAll('input,select').forEach(el=>{
        if(parent===form&&el.closest('.kit-rows'))return;
        obj[el.name]=el.value.trim();
      });
      return obj;
    }
    function calc(run=false){
      report=null;save.disabled=true;result.replaceChildren();
      const bad=form.querySelector(':invalid');
      if(bad){result.textContent='Check the highlighted entry. Complete every field within its permitted range.';return;}
      const data=read(form),items=rows?[...rows.children].map(read):[];
      let out;
      try{out=models[view.id](data,items,run);}catch(e){result.textContent=e.message;return;}
      result.append(node('strong',out.title));
      for(const x of out.scores||[]){
        const bar=document.createElement('progress');bar.max=x.max;bar.value=x.value;bar.setAttribute('aria-label',x.label);
        result.append(node('div',x.label+' · '+fmt(x.value)+' / '+x.max),bar);
      }
      out.lines.forEach(line=>result.append(node('p',line)));
      if(out.pending)return;
      const describe=parent=>Array.from(parent.querySelectorAll('label')).map(el=>{
        const field=el.querySelector('select,input');
        return {field:el.firstChild.textContent,value:field.selectedOptions?.[0]?.textContent??field.value};
      });
      report={tool:view.querySelector('h3').textContent,revision:1,scope:view.id==='workbench'?'Fictional simulation only':'Self-assessment only',method:view.querySelector('details p').textContent,inputs:describe(form),data,items,result:out};
      save.disabled=false;
    }
    renumber();calc();
    form.addEventListener('submit',e=>e.preventDefault());
    form.addEventListener('input',()=>calc());
    form.addEventListener('change',()=>calc());
    form.addEventListener('reset',e=>{
      e.preventDefault();
      if(rows)rows.replaceChildren(...original.cloneNode(true).children);
      if(view.id==='workbench')cases.clear();
      form.querySelectorAll('input').forEach(el=>el.value=el.defaultValue);
      form.querySelectorAll('select').forEach(el=>el.selectedIndex=[...el.options].findIndex(o=>o.defaultSelected));
      renumber();calc();
    });
    add?.addEventListener('click',()=>{
      const row=original.firstElementChild.cloneNode(true);
      row.querySelectorAll('input').forEach(el=>el.value='');
      row.querySelectorAll('select').forEach(el=>el.selectedIndex=0);
      rows.append(row);renumber();calc();row.querySelector('input').focus();
    });
    rows?.addEventListener('click',e=>{
      if(e.target.matches('.kit-remove')){e.target.closest('fieldset').remove();renumber();calc();}
    });
    form.querySelector('#kit-init')?.addEventListener('click',()=>{if(form.reportValidity())calc(true);});
    save.onclick=()=>{
      if(!report)return;
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify({...report,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}));
      a.download='nsdm-'+view.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    };
  }
  openHash();
})();

// Two illustrative models. Recompute each curve and its selected operating point together.
(() => {
  const byId = id => document.getElementById(id);
  if (!byId('evsi')) return;
  function plot(id, title, axis, maxX, maxY, f, point, rule) {
    const x = v => 36 + 300*v/maxX, y = v => 178 - 137*v/maxY;
    const curve = Array.from({length:301}, (_,i) => (36+i)+','+y(f(maxX*i/300))).join(' ');
    byId(id).innerHTML = `<svg viewBox="0 0 360 230" role="img" aria-label="${title} against ${axis}. Selected values are given alongside.">
      <rect width="360" height="230" fill="#071c30" rx="14"/>
      <g font-family="system-ui" font-size="13" fill="white">
      <text x="16" y="23">${title}</text>
      ${[0,.5,1].map(t=>`<path stroke="#455766" d="M36 ${y(maxY*t)}h300"/>
      <text x="28" y="${y(maxY*t)+4}" text-anchor="end">${t*maxY}</text>
      <text x="${x(maxX*t)}" y="197" text-anchor="middle">${t*maxX}</text>`).join('')}
      <text x="186" y="218" text-anchor="middle">${axis}</text></g>
      <path stroke="#ffc771" stroke-width="2" stroke-dasharray="5 4" d="${rule}"/>
      <polyline points="${curve}" fill="none" stroke="#6ce5db" stroke-width="3"/>
      <circle cx="${x(point)}" cy="${y(f(point))}" r="6" fill="#ffcd84" stroke="#071c30" stroke-width="2"/></svg>`;
  }
  const risk = p => Math.min(90*p,10*(1-p));
  function gain(percent) {
    const p=percent/100, q=.9*p+.1*(1-p);
    return Math.max(0,risk(p)-q*risk(.9*p/q)-(1-q)*risk(.1*p/(1-q)));
  }
  function update() {
    const [i,b,p,c]=['intensity','band','prior','fee'].map((key,j)=>{
      const v=byId(key).valueAsNumber;
      byId(['iv','bv','pv','cv'][j]).value=v;
      return v;
    });
    const ridge=60/b, g=gain(p), net=g-c;
    byId('rate').textContent='Upper bound of '+Math.min(60,b*i)+' TFLOP/s. '+(i===ridge?'At the crossover.':i<ridge?'Memory bandwidth limits throughput.':'Compute limits throughput.')+' The dashed line marks '+Number(ridge.toFixed(2))+' FLOP/byte.';
    plot('roof','Throughput ceiling (TFLOP/s)','Intensity (FLOP/byte)',120,60,t=>Math.min(60,b*t),i,'M'+(36+300*ridge/120)+' 41v137');
    byId('worth').textContent='Information value R'+g.toFixed(2)+'. '+(Math.abs(net)<1e-8?'Break-even.':net>0?'Test saves R'+net.toFixed(2)+' per part.':'Skip the optional test. It adds R'+(-net).toFixed(2)+' per part.')+' The dashed line shows test cost.';
    plot('evsi','Information value (rand per part)','Defect probability (%)',100,10,gain,p,'M36 '+(178-137*c/10)+'h300');
  }
  document.querySelectorAll('.maths input').forEach(el=>el.addEventListener('input',update));
  update();
})();
