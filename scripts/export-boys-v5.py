"""Read Power Rankings V5 from a CSV export on stdin. Write validated JSON to stdout."""
import csv
import json
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

current = json.loads((Path(__file__).resolve().parents[1] / 'basketball/boys-v5.json').read_text())
today = datetime.now(ZoneInfo('America/Denver')).date().isoformat()
table = list(csv.reader(sys.stdin))
if table[3][1:10] != ['State #','Logo','Team','Class','All GP','W','L','V5 rating','Class #']:
    raise ValueError('Expected full Power Rankings V5 tab with headers on row 4')
teams = {r[0]:r[2] for r in current['rows']}
counts = {}
rows = []
for row in table[4:150]:
    rank, _, name, cl, gp, w, l, rating, cr = row[1:10]
    counts[cl] = counts.get(cl,0)+1
    if teams.pop(name) != cl or int(rank)!=len(rows)+1 or int(cr)!=counts[cl]:
        raise ValueError('Team, rank or classification mismatch')
    if min(int(w),int(l))<0 or int(gp)!=int(w)+int(l):
        raise ValueError('Inconsistent record')
    if not -float('inf') < float(rating) < float('inf') or (rows and rows[-1][5]<float(rating)):
        raise ValueError('Invalid rating or sort order')
    rows.append([name,int(rank),cl,int(w),int(l),float(rating),int(cr)])
if teams or len(rows)!=146 or len(counts)!=6 or today<current['asOf']:
    raise ValueError('Incomplete or out-of-order release')
history = dict(current.get('history',{}))
if current['asOf'] < today:
    history[current['asOf']] = {r[0]:r[1] for r in current['rows']}
print(json.dumps(dict(model='V5',season='2026-27',asOf=today,rows=rows,history=history),separators=(',',':'),allow_nan=False))
