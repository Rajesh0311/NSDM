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
