"""NSDM · Synthetic arithmetic and decision checks. Run python3 silicon.py results.
Pass a new directory name. Uses standard Python, with assertions enabled.
Weights use base-3 digits 0, 1, 2 for -1, 0, +1 respectively.
The three action bits correspond to positive, negative and missing observations.
"""
from fractions import Fraction as F
from itertools import product
from pathlib import Path
import sys,csv,json,math
if not __debug__: raise RuntimeError("Run without optimisation to enable checks")
o=Path(sys.argv[1]);o.mkdir(exist_ok=False)
def save(name,rows):
 with (o/name).open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
def pack(w):
 if any(v not in (-1,0,1) for v in w): raise ValueError
 return bytes(sum((v+1)*3**j for j,v in enumerate(w[i:i+5])) for i in range(0,len(w),5))
def dot(b,x):
 if len(b)!=(len(x)+4)//5:raise ValueError
 y=0
 for i,k in enumerate(b):
  for v in x[5*i:5*i+5]:
   k,t=divmod(k,3)
   y+=(-v,0,v)[t]
  if k:raise ValueError
 return y
n=0
for w in product((-1,0,1),repeat=5):
 for x in product((-1,1),repeat=5):
  assert dot(pack(w),x)==sum(a*b for a,b in zip(w,x));n+=1
for l in range(34):
 w=([-1,0,1]*11)[:l];x=list(range(l))
 assert dot(pack(w),x)==sum(a*b for a,b in zip(w,x))
for b,x in [(bytes([243]),[1]*5),(bytes([3]),[1]),(b'',[1])]:
 try:dot(b,x)
 except ValueError:continue
 raise AssertionError
count=flips=tie=opp=0
for w in product(range(-4,5),repeat=3):
 q=tuple(round(F(v,4)) for v in w)
 for x in product((-1,1),repeat=3):
  a=sum(i*j for i,j in zip(w,x));b=dot(pack(q),x)
  count+=1;flips+=((a>0)!=(b>0));tie+=b==0;opp+=a*b<0
stats=dict(exact=n,tail_lengths=34,invalid_rejected=3,stress=count,changed=flips,quantized_zero=tie,strict_sign_reversal=opp)
print(stats);(o/'kernel.json').write_text(json.dumps(stats,indent=2))
p=F(1,5)
def score(k,f,code,c):
 g=(F(1,4)-p*f)/(1-p)
 assert p*f+(1-p)*g==F(1,4)
 buy=len(code)==3
 a=list(map(int,code if buy else code*3))
 hot=((1-f)*F(9,10),(1-f)/10,f);cool=((1-g)/5,(1-g)*F(4,5),g)
 miss=p*sum(t*(1-u) for t,u in zip(hot,a)) if k==3 else F(0)
 false=(1-p)*sum(t*u for t,u in zip(cool,a))+(p*sum(t*u for t,u in zip(hot,a)) if k==5 else 0)
 return miss,100*miss+20*false+c*buy
def oracle(k,f,code,c):
 m=F(0);l=F(c if len(code)==3 else 0)
 for prior,fail,pos,rise in [(p,f,F(9,10),10*(1-F(9,10)**6)),(1-p,F(5,16)-f/4,F(1,5),2*(1-F(1,2)**6))]:
  for j,t in enumerate([pos*(1-fail),(1-pos)*(1-fail),fail]):
   stop=int(code[j%len(code)])
   if rise>k and not stop:m+=prior*t;l+=100*prior*t
   if rise<=k and stop:l+=20*prior*t
 return m,l
rows=[]
for k,c in product([3,5],[8,12]):
 for code in ['0','1']+[''.join(x) for x in product('01',repeat=3)]:
  seq=[score(k,F(i,100),code,c) for i in range(5,46)]
  assert seq==[oracle(k,F(i,100),code,c) for i in range(5,46)]
  m,l=[max(z) for z in zip(*seq)]
  assert (m,l)==tuple(map(max,zip(seq[0],seq[-1])))
  rows.append(dict(limit=k,price=c,rule='act_'+code if len(code)==1 else 'buy_'+code,worst_miss=float(m),worst_loss=float(l),eligible=m<=F(1,50),loss_low=float(seq[0][1]),loss_high=float(seq[-1][1])))
 for capped in [False,True]:
  cand=[r for r in rows[-10:] if not capped or r['eligible']]
  print(k,c,capped,min(cand,key=lambda r:(r['worst_loss'],r['rule'])))
save('robust.csv',rows)
save('memory.csv',[dict(params_B=b,scheme=t,weight_GB=b*bits/8) for b in (2,7,30,70) for t,bits in [('fp16',16),('int4',4),('two_bit',2),('five_per_byte',1.6),('ideal',math.log2(3))]])
