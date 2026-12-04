"""Refresh public coding totals. Failed platforms retain their dated snapshot."""
import sys,json,urllib.request,ssl,re
from html import unescape
from pathlib import Path
from datetime import date
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parents[1]
CTX=ssl.create_default_context(cafile='/etc/ssl/cert.pem') if Path('/etc/ssl/cert.pem').exists() else ssl.create_default_context()
URLS={'leetcode':'https://leetcode.com/u/Shivanshu_19/','codeforces':'https://codeforces.com/profile/shivanshu_19','gfg':'https://www.geeksforgeeks.org/profile/shivanshu19?tab=activity','bruteforce':'https://bruteforce.pwioi.com/profile/shivanshu_19'}
def get(url,data=None):
 h={'User-Agent':'Mozilla/5.0 (compatible; ShivAndShu-PublicProfile/1.0)'}
 if data is not None:h['Content-Type']='application/json'
 req=urllib.request.Request(url,headers=h,data=json.dumps(data).encode() if data is not None else None)
 with urllib.request.urlopen(req,context=CTX,timeout=25) as r:return r.read().decode()
def normalized(raw):
 s=unescape(raw)
 for _ in range(5):s=s.replace('\\"','"')
 return s
def extract_number(s,key):
 m=re.search('"'+re.escape(key)+'"\\s*:\\s*(\\d+)',s)
 if not m:raise ValueError('Public stat not found: '+key)
 return int(m.group(1))
def fetch(key):
 if key=='leetcode':
  d=json.loads(get('https://leetcode.com/graphql/',{'query':'query { matchedUser(username: "Shivanshu_19") { username submitStatsGlobal { acSubmissionNum { difficulty count } } } }'}))['data']['matchedUser']
  if d['username'].lower()!='shivanshu_19':raise ValueError('Profile identity mismatch')
  counts={r['difficulty']:r['count'] for r in d['submitStatsGlobal']['acSubmissionNum']}
  return {'solved':counts['All'],'breakdown':{k.lower():counts[k] for k in ['Easy','Medium','Hard']},'source':'https://leetcode.com/graphql/'}
 if key=='codeforces':
  d=json.loads(get('https://codeforces.com/api/user.status?handle=shivanshu_19'))
  if d['status']!='OK':raise ValueError('Codeforces did not return OK')
  subs=d['result'];solved={}
  for r in subs:
   if r.get('verdict')=='OK':
    problem=r['problem'];solved[(problem.get('contestId'),problem['index'])]=problem
  distribution={}
  for problem in solved.values():
   rating=str(problem.get('rating','unrated'));distribution[rating]=distribution.get(rating,0)+1
  return {'solved':len(solved),'submissions':len(subs),'rating_distribution':distribution,'source':'https://codeforces.com/api/user.status?handle=shivanshu_19'}
 s=normalized(get(URLS[key]))
 if ('shivanshu19' if key=='gfg' else 'shivanshu_19') not in s.lower():raise ValueError('Public profile identity not found')
 if key=='gfg':
  n=s.index('"total_problems_solved"');region=s[max(0,n-120):n+100]
  return {'solved':extract_number(region,'total_problems_solved'),'score':extract_number(region,'score'),'source':URLS[key]}
 m=re.search(r'"codingStats"\s*:\s*',s)
 if not m:raise ValueError('BruteForce public codingStats not found')
 d,_=json.JSONDecoder().raw_decode(s[m.end():])
 return {'solved':d['totalSolved'],'breakdown':{k:d[k]['solved'] for k in ['easy','medium','hard']},'source':URLS[key]}
path=ROOT/'assets/data/profiles.json'
data=json.loads(path.read_text()) if path.exists() else {'platforms':{}}
def refresh(key):
 try:
  value=fetch(key);value.update(as_of=date.today().isoformat(),profile=URLS[key]);return key,value
 except Exception as ex:
  print(key+': kept existing snapshot ('+type(ex).__name__+')');return key,data['platforms'].get(key)
with ThreadPoolExecutor(max_workers=4) as pool:
 for key,value in pool.map(refresh,URLS):
  if value:data['platforms'][key]=value
try:
 req=urllib.request.Request('https://api.github.com/users/shivanshushukla2602-hash',headers={'User-Agent':'ShivAndShu-Portfolio'})
 with urllib.request.urlopen(req,context=CTX,timeout=20) as res:user=json.load(res)
 data['github']={'public_repositories':user['public_repos'],'followers':user['followers'],'as_of':date.today().isoformat()}
except Exception as ex:print('GitHub: '+type(ex).__name__)
path.write_text(json.dumps(data,indent=2)+'\n')
print(json.dumps(data))
