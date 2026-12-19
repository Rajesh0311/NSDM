"""Python 3.10+. Run beside benchmark.csv. Standard library only."""
import csv
from pathlib import Path

def evaluate(rows, labels, correct=.8, spoil=.05, price=2, ordinary=20, governance=100):
    """Review whole predicted classes, without seeing the reference at routing time."""
    n = errors = before = risk = introduced = 0
    for row in rows:
        actual, predicted = row['reference'], row['prediction']
        count = int(row['count'])
        loss = count * (governance if actual == 'ambiguous_governance' else ordinary)
        if actual != predicted:
            before += loss
        if predicted not in labels:
            continue
        n += count
        if actual != predicted:
            errors += count
            risk += loss
        else:
            introduced += spoil * loss
    saved = correct * risk - introduced
    return dict(reviewed=n, errors_reached=errors, initial_loss=before,
                expected_loss=before-saved+price*n, net_saving=saved-price*n,
                break_even_price=saved/n if n else None)

if __name__ == '__main__':
    with Path(__file__).with_name('benchmark.csv').open() as f:
        rows = list(csv.DictReader(f))
    assert sum(int(x['count']) for x in rows) == 60
    assert evaluate(rows, {'supported'})['net_saving'] == 108
    labels = sorted({x['prediction'] for x in rows})
    for group in [set()] + [{x} for x in labels] + [set(labels)]:
        print(', '.join(sorted(group)) or 'none', evaluate(rows, group))
