"""Run with Python 3.10+ in an empty folder. Regenerates the synthetic teaching data.
No API, account, package installation or connection to production systems.
"""
from pathlib import Path
import argparse
import csv
import random

def save(root, name, rows):
    with (root / (name + '.csv')).open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

def workload():
    rng = random.Random(191226)
    rows = []
    for i in range(120):
        # The three slices are deliberately different. Scores are uncalibrated.
        group = ['routine', 'uncertain', 'shift'][i % 3]
        score = rng.randint(52, 99)
        valid = int(i % 13 != 0)
        supported = int(i % 17 != 0)
        latency = rng.randint(65, 260)
        truth = int(rng.random() < .4)
        chance = min(.99, max(.05, score/100 + [.10, -.04, -.24][i%3]))
        auto = truth if rng.random() < chance else 1-truth
        human = truth if rng.random() < [.97, .90, .78][i%3] else 1-truth
        rows.append(dict(case=f'Q{i+1:03}', group=group, authorised=valid, evidence=supported,
                         score=score, automatic=auto, reviewer=human, base_seconds=latency,
                         review_seconds=rng.randint(210, 850), truth=truth))
    return rows

def replay(rows, threshold=80, slots=30, deadline=850, review_price=2, loss=20, hold=4):
    reports = []
    for mode in ['direct','selective','review']:
        counts = dict(correct=0, wrong=0, blocked=0, capacity=0, late=0)
        used = 0
        for r in rows:
            if not (r['authorised'] and r['evidence']):
                counts['blocked'] += 1
                continue
            review = mode=='review' or (mode=='selective' and r['score'] < threshold)
            if review and used >= slots:
                counts['capacity'] += 1
                continue
            used += int(review)
            duration = r['base_seconds'] + (r['review_seconds'] if review else 0)
            if duration > deadline:
                counts['late'] += 1
                continue
            decision = r['reviewer'] if review else r['automatic']
            counts['correct' if decision==r['truth'] else 'wrong'] += 1
        assert sum(counts.values()) == len(rows) and used <= slots
        # Every row incurred screening and proposal cost before action permission.
        spend = len(rows) + used * review_price
        total = spend + counts['wrong']*loss + (counts['capacity']+counts['late'])*hold
        reports.append(dict(policy=mode, threshold=threshold, slots=slots, deadline_seconds=deadline,
                            reviewed=used, **counts, spend=spend, total_loss=total,
                            cost_per_correct=round(spend/counts['correct'],6) if counts['correct'] else 'NA'))
    return reports

def controls():
    # No commands or external writes. Validate an absolute temperature for a fictional record.
    configs = [
        ('base', '20','C','absolute','S1',1,1,1,1,'record'),
        ('same-quantity','293.15','K','absolute','S1',1,1,1,1,'record'),
        ('zero','0','C','absolute','S1',1,1,1,1,'record'),
        ('blank','','C','absolute','S1',1,1,1,1,'missing'),
        ('wrong-type','false','C','absolute','S1',1,1,1,1,'invalid'),
        ('no-unit','20','','absolute','S1',1,1,1,1,'unit'),
        ('difference','20','C','delta','S1',1,1,1,1,'quantity'),
        ('no-source','20','C','absolute','',1,1,1,1,'source'),
        ('conflict','20','C','absolute','S1',0,1,1,1,'conflict'),
        ('no-permission','20','C','absolute','S1',1,0,1,1,'permission'),
        ('suspended','20','C','absolute','S1',1,1,0,1,'containment'),
        ('exhausted','20','C','absolute','S1',1,1,1,0,'budget'),
        ('impossible','-1','K','absolute','S1',1,1,1,1,'invalid')]
    keys='case value unit quantity source consistent permitted writes budget expected'.split()
    return [dict(zip(keys, row)) for row in configs]

def generate(root):
    root.mkdir(parents=True,exist_ok=True)
    rows=workload()
    save(root,'decisions',rows)
    save(root,'controls',controls())
    save(root,'baseline',replay(rows))
    save(root,'sweep',[replay(rows,t,k)[1] for k in (0,15,30,60,120) for t in range(50,101,5)])
    # Re-order exactly the same population. Reference labels never determine access.
    order_runs = []
    for trial in range(200):
        cases = rows[:]
        random.Random(47000 + trial).shuffle(cases)
        orders = [('arrival', cases), ('low-score', sorted(cases,key=lambda x:x['score'])),
                  ('shift-first', sorted(cases,key=lambda x:x['group']!='shift'))]
        for rule, ordered in orders:
            report = replay(ordered)[1]
            completed = report['wrong'] + report['correct']
            order_runs.append(dict(seed=47000+trial, order=rule, completed=completed,
                                   meets_floor=int(completed>=60), **report))
    save(root,'order',order_runs)
    trace=[]
    for i in range(200):
        fail=i%10==0
        # Fixed demonstration offset 3, representing a uniform start from 0 to 9 over successful blocks.
        trace.append(dict(case=f'T{i+1:03}',failed=int(fail),inclusion=1 if fail else .1,
                          retained=int(fail or (i//10==3 or i//10==13))))
    save(root,'telemetry',trace)
    assert sum(r['retained'] for r in trace)==38
    assert sum(r['retained']/r['inclusion'] for r in trace)==200
    assert replay(rows,0)[1]['total_loss']==replay(rows)[0]['total_loss']
    assert replay(rows,100)[1]['total_loss']==replay(rows)[2]['total_loss']
    assert all(x['correct']==0 for x in replay(rows,deadline=0))
    print('Generated six datasets. Teaching controls passed.')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('destination',type=Path)
    generate(parser.parse_args().destination)
