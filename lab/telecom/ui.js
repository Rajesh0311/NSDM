'use strict';
document.addEventListener('DOMContentLoaded',()=>{
const C=window.TELECOM_CATALOG,M=window.TelecomModels,R=window.TELECOM_RESULTS;
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e},link=(text,href)=>{let a=el('a',text);a.href=href;return a}, option=(s,v)=>{let o=el('option',s);o.value=v;return o};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ');
const matches=(q,s)=>norm(q).trim().split(/\s+/).every(t=>norm(s).includes(t));
const casesFor=o=>C.evidence.filter(e=>e.operators.split(';').includes(o.name));
const regions=[...new Set(C.operators.map(o=>o.region))];regions.forEach(v=>$('tel-region').append(option(v,v)));
const topics=[...new Set([...C.resources,...C.evidence].flatMap(e=>e.topics.split(';')))].sort();topics.forEach(v=>$('tel-topic').append(option(v,v)));
function evidenceCard(e){let a=el('article',undefined,'tel-card');a.append(el('small',e.stage+' · '+e.date,'tel-tag'),el('h3',e.operators.replaceAll(';',' / ')),el('p',e.observation),el('p',e.limits,'tel-limit'),el('p',e.topics.replaceAll(';',' · '),'tel-topics'),link('Primary source ↗',e.url));return a}
function render(){
 const q=$('tel-query').value,region=$('tel-region').value,topic=$('tel-topic').value,stage=$('tel-stage').value;
 const filtered=C.operators.filter(o=>{const e=casesFor(o);return (!region||o.region===region)&&(!stage||(stage==='reviewed'?e.length:!e.length))&&(!topic||e.some(x=>x.topics.split(';').includes(topic)))&&matches(q,[o.name,o.aliases,o.region,...e.flatMap(x=>[x.stage,x.topics,x.observation])].join(' '))});
 $('tel-count').textContent=filtered.length+' of '+C.operators.length+' directory entries · '+filtered.filter(o=>casesFor(o).length).length+' with source-reviewed AI evidence';
 $('tel-directory').replaceChildren();
 const selectedEvidence=new Set();
 filtered.forEach(o=>{const es=casesFor(o);const d=el('article',undefined,'tel-operator');d.append(el('small',o.region,'tel-topics'),el('h3',o.name),el('p',o.aliases),el('span',es.length?es.map(e=>e.stage).join(' · '):'Watchlist · evidence pending',es.length?'tel-tag':'tel-muted'));if(es.length){let b=el('button','View evidence');b.type='button';b.addEventListener('click',()=>{$('tel-evidence').replaceChildren(...es.map(evidenceCard));$('tel-evidence-count').textContent=o.name+' · '+es.length+' source record(s)';$('operator-evidence').scrollIntoView({block:'start'})});d.append(b)}es.forEach(e=>selectedEvidence.add(e));$('tel-directory').append(d)});
 if(!filtered.length)$('tel-directory').append(el('p','No matching operator. Try an alias, region or a different topic.'));
 $('tel-evidence').replaceChildren(...[...selectedEvidence].map(evidenceCard));
 $('tel-evidence-count').textContent=selectedEvidence.size+' source records for the current operator filter';
 if(!selectedEvidence.size)$('tel-evidence').append(el('p','No reviewed case for this selection. Absence of evidence here is not evidence of absence.'));
}
['tel-query','tel-region','tel-topic','tel-stage'].forEach(id=>$(id).addEventListener('input',render));
$('tel-clear').addEventListener('click',()=>{['tel-query','tel-region','tel-topic','tel-stage'].forEach(i=>$(i).value='');render()});render();
function library(){const q=$('tel-library-query').value;let rr=C.resources.filter(r=>matches(q,Object.values(r).join(' ')));$('tel-library-count').textContent=rr.length+' / '+C.resources.length+' resources';$('tel-library').replaceChildren(...rr.map(r=>{let a=el('article',undefined,'tel-card');a.append(el('small',r.kind+' · '+r.date,'tel-tag'),el('h3',r.title),el('p',r.method),el('p',r.limits,'tel-limit'),el('p',r.topics.replaceAll(';',' · '),'tel-topics'),link('Read source ↗',r.url));return a}));if(!rr.length)$('tel-library').append(el('p','No matching resources.'))}
$('tel-library-query').addEventListener('input',library);library();
const max=Math.max(...C.traffic.map(r=>r.monthly_GB_per_mobile_broadband_subscription||0));const sorted=[...C.traffic].sort((a,b)=>(b.monthly_GB_per_mobile_broadband_subscription??-1)-(a.monthly_GB_per_mobile_broadband_subscription??-1));
sorted.forEach(r=>{let v=r.monthly_GB_per_mobile_broadband_subscription, row=el('div',undefined,'tel-bar-row'),bar=el('div',undefined,'tel-bar'),fill=el('i');fill.style.width=(v===null?0:v/max*100)+'%';if(['Africa','World'].includes(r.geography))fill.className='reference';bar.append(fill);row.append(el('span',r.geography),bar,el('strong',v===null?'N/A':String(v)));$('tel-traffic').append(row)});
let current=M.defs[0],values=M.defaults(current),out;
M.defs.forEach(d=>{let b=el('button',d.name);b.type='button';b.dataset.id=d.id;b.addEventListener('click',()=>select(d.id));$('tel-experiments').append(b)});
const number=v=>v===null?'Not attainable':new Intl.NumberFormat('en-ZA',{maximumFractionDigits:2}).format(v);
function update(){
 out=M.run(current.id,values);
 $('tel-result').replaceChildren(el('small','SYNTHETIC MODEL · '+current.pillar),el('h3',out.decision));
 let metrics=el('div',undefined,'tel-metrics');
 out.metrics.forEach(m=>{let a=el('div');a.append(el('span',m[0]),el('strong',number(m[1])+(m[1]===null?'':' '+m[2])));metrics.append(a)});
 $('tel-result').append(metrics,el('p','A candidate result is conditional on the inputs and measurement design. It does not authorize live action.'));
}
function select(id){current=M.defs.find(d=>d.id===id)||M.defs[0];values=M.defaults(current);
 for(let b of $('tel-experiments').children)b.setAttribute('aria-pressed',String(b.dataset.id===current.id));
 $('tel-lab-title').textContent=current.name;$('tel-question').textContent=current.question;$('tel-method').textContent=current.method;
 $('tel-scenario').href='/lab/telecom/'+current.id+'.csv';$('tel-scenario').textContent=R.find(r=>r.id===current.id).count+' sensitivity scenarios · CSV';
 $('tel-fields').replaceChildren();
 current.fields.forEach(f=>{const [key,label,val,min,max,step]=f;let l=el('label',label),i=el('input');i.type='number';i.min=min;i.max=max;i.step=step;i.value=val;i.required=true;i.addEventListener('input',()=>{if(i.validity.valid){values[key]=i.valueAsNumber;update()}else{$('tel-result').textContent='Enter a valid value within the stated range.';$('tel-save').disabled=true} if([...$('tel-fields').querySelectorAll('input')].every(x=>x.validity.valid)){$('tel-save').disabled=false;update()}else{$('tel-result').textContent='Enter valid values.';$('tel-save').disabled=true}});l.append(i,el('small',min+' to '+max+' · step '+step));$('tel-fields').append(l)});
 $('tel-save').disabled=false;update();
}
$('tel-reset').addEventListener('click',()=>select(current.id));
$('tel-save').addEventListener('click',()=>{let blob=new Blob([JSON.stringify({model:current.id,version:'1.0',synthetic:true,inputs:values,output:out},null,2)],{type:'application/json'});let a=link('','');a.href=URL.createObjectURL(blob);a.download='nsdm-telecom-'+current.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
select(M.defs[0].id);
});
