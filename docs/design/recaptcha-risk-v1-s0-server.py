"""Manual, loopback-only S0 probe; no business writes or credential persistence."""
import datetime,hashlib,json,secrets,subprocess,time,urllib.error,urllib.parse,urllib.request
from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
LEDGER=Path('/private/tmp/recaptcha-risk-v1-s0-ledger.json')
NONCE=secrets.token_urlsafe(32)
START=time.monotonic()
LIMIT=40
RESERVATIONS=0
PENDING=None
LAST_TOKEN=None
LAST_TOKEN_AT=0
HEADERS={}
KEY=None
POLICY_KEY=None
APPCHECK_KEY=None
FIREBASE_CONFIG=None
EVENTS=[]
def request_json(url,body=None):
 req=urllib.request.Request(url,headers={**HEADERS,'Content-Type':'application/json'},data=json.dumps(body).encode() if body is not None else None)
 with urllib.request.urlopen(req,timeout=20) as r:return json.load(r)
def checkpoint(kind,status,details=None):
 EVENTS.append({'at_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'kind':kind,'status':status,**(details or {})})
 LEDGER.write_text(json.dumps({'project':'satsuniccode','limit':LIMIT,'reservations':RESERVATIONS,'events':EVENTS},indent=2))
 LEDGER.chmod(0o600)
def usage_guard(weight=1):
 now=datetime.datetime.now(datetime.timezone.utc)
 total=0
 for project in ['satsuniccode','satsunicgo']:
  params={'filter':'metric.type="serviceruntime.googleapis.com/api/request_count" AND resource.labels.service="recaptchaenterprise.googleapis.com"','interval.startTime':now.replace(day=1,hour=0,minute=0,second=0,microsecond=0).isoformat().replace('+00:00','Z'),'interval.endTime':now.isoformat().replace('+00:00','Z'),'view':'FULL','pageSize':'1000'}
  m=request_json('https://monitoring.googleapis.com/v3/projects/'+project+'/timeSeries?'+urllib.parse.urlencode(params))
  if m.get('nextPageToken') or not m.get('timeSeries'):raise ValueError('Chưa xác minh được hạn mức dùng chung. Chưa gọi assessment.')
  for series in m['timeSeries']:
   for point in series.get('points',[]):
    if 'int64Value' not in point.get('value',{}):raise ValueError('Số liệu hạn mức chưa đầy đủ. Chưa gọi assessment.')
    total+=int(point['value']['int64Value'])
 if total+RESERVATIONS+weight>1000:raise ValueError('Phiên test tạm dừng để giữ khoảng dự phòng miễn phí.')
 checkpoint('usage-readback','ADMITTED',{'observed_all_api_requests':total,'telemetry_not_billing_cap':True})
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def reply(self,status,data,html=False):
  body=data.encode() if html else json.dumps(data,ensure_ascii=False).encode()
  self.send_response(status)
  self.send_header('Content-Type','text/html; charset=utf-8' if html else 'application/json; charset=utf-8')
  self.send_header('Cache-Control','no-store')
  self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('Referrer-Policy','strict-origin-when-cross-origin')
  self.send_header('Content-Length',str(len(body)))
  self.end_headers();self.wfile.write(body)
 def allowed_host(self):return self.headers.get('Host') in ['localhost:4399','127.0.0.1:4399']
 def do_GET(self):
  if not self.allowed_host():return self.reply(403,{'message':'Không đúng địa chỉ kiểm thử.'})
  if self.path=='/':return self.reply(200,(ROOT/'docs/design/recaptcha-risk-v1-s0.html').read_text().replace('__S0_NONCE__',NONCE),True)
  if self.path in ['/policy/no-challenge','/policy/force-challenge','/policy/appcheck-first']:
   if not POLICY_KEY:return self.reply(503,{'message':'Chưa có policy key đã xác minh.'})
   force=self.path.endswith('/force-challenge')
   html=(ROOT/'docs/design/recaptcha-risk-v1-s0-policy.html').read_text()
   for k,v in {'__S0_NONCE__':NONCE,'__S0_KIND__':'policy-force' if force else 'policy-no','__S0_POLICY_KEY__':POLICY_KEY,'__S0_ACTION__':'s0_force_challenge' if force else 's0_no_challenge','__S0_MODE_LABEL__':'bắt challenge cho bộ test' if force else 'không challenge cho bộ test'}.items():html=html.replace(k,v)
   html=html.replace('__S0_POLICY_SCRIPT__','' if self.path.endswith('/appcheck-first') else '<script src="https://www.google.com/recaptcha/enterprise.js?render='+POLICY_KEY+'&hl=vi" async defer></script>')
   html=html.replace('__S0_POLICY_KEY_FOR_LOADER__',POLICY_KEY)
   return self.reply(200,html,True)
  if self.path=='/appcheck-config':return self.reply(200,{'firebase':FIREBASE_CONFIG,'siteKey':APPCHECK_KEY})
  if self.path=='/appcheck.js':
   body=Path('/private/tmp/recaptcha-risk-v1-s0-appcheck-bundle.js').read_bytes()
   self.send_response(200);self.send_header('Content-Type','application/javascript');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body);return
  if self.path=='/config':return self.reply(200,{'scoreKey':KEY,'project':'satsuniccode'})
  return self.reply(404,{'message':'Không có trang này.'})
 def do_POST(self):
  global RESERVATIONS,PENDING,LAST_TOKEN,LAST_TOKEN_AT
  if not self.allowed_host() or self.headers.get('Origin') not in ['http://localhost:4399','http://127.0.0.1:4399'] or not secrets.compare_digest(self.headers.get('X-S0-Nonce',''),NONCE):return self.reply(403,{'message':'Không đúng phiên kiểm thử.'})
  if time.monotonic()-START>1200:return self.reply(403,{'message':'Phiên kiểm thử đã hết hạn. Không tự mở phiên mới.'})
  try:
   size=int(self.headers.get('Content-Length','0'))
   if not 0<size<=16384:raise ValueError('Dữ liệu kiểm thử không hợp lệ.')
   d=json.loads(self.rfile.read(size))
   if not isinstance(d,dict) or d.get('kind') not in ['score','wrong-action','replay','policy-no','policy-force','appcheck']:raise ValueError('Thao tác kiểm thử không hợp lệ.')
   kind=d['kind']
   if self.path=='/reserve':
    if set(d)!={'kind'}:raise ValueError('Dữ liệu đặt chỗ không hợp lệ.')
    # Failed/abandoned/uncertain calls consume reservations; no refunds or auto retries.
    weight=4 if kind=='appcheck' else 1
    if RESERVATIONS+weight>LIMIT:raise ValueError('Đã đạt giới hạn 40 lần kiểm thử.')
    usage_guard(weight);RESERVATIONS+=weight;PENDING=(kind,time.monotonic())
    checkpoint(kind,'RESERVED')
    return self.reply(200,{'reserved':True})
   if self.path=='/appcheck-result':
    if kind!='appcheck' or set(d)!={'kind','token'} or not PENDING or PENDING[0]!=kind or time.monotonic()-PENDING[1]>120:raise ValueError('App Check chưa có lượt test hợp lệ.')
    PENDING=None
    tok=d.get('token')
    if not isinstance(tok,str) or not 10<=len(tok)<=12000:raise ValueError('Chưa có App Check token hợp lệ.')
    verified=subprocess.run([str(ROOT/'node_modules/.bin/node'),str(ROOT/'docs/design/recaptcha-risk-v1-s0-verifier.cjs')],input=tok,capture_output=True,text=True,timeout=20)
    safe=json.loads(verified.stdout or '{}')
    if verified.returncode or not safe.get('signatureVerified') or not safe.get('appIdMatches'):raise ValueError('App Check token chưa được xác minh server-side.')
    checkpoint('appcheck','SERVER_VERIFIED',safe)
    return self.reply(200,{**safe,'reservationsUsed':RESERVATIONS,'businessWrites':0})
   if self.path!='/assessment':return self.reply(404,{'message':'Không có thao tác này.'})
   if not PENDING or PENDING[0]!=kind or time.monotonic()-PENDING[1]>120:raise ValueError('Lần đặt chỗ không còn hiệu lực. Không tự gọi lại.')
   PENDING=None
   if set(d)-{'kind','token'}:raise ValueError('Có dữ liệu kiểm thử chưa được phép.')
   token=LAST_TOKEN if kind=='replay' else d.get('token')
   if kind=='replay' and time.monotonic()-LAST_TOKEN_AT>110:raise ValueError('Token kiểm thử đã quá cũ để kiểm tra replay.')
   if not isinstance(token,str) or not 10<=len(token)<=12000:raise ValueError('Chưa có token hợp lệ để kiểm thử.')
   expected={'wrong-action':'s0_expected_other','policy-no':'s0_no_challenge','policy-force':'s0_force_challenge'}.get(kind,'s0_score')
   site_key=POLICY_KEY if kind.startswith('policy-') else KEY
   response=request_json('https://recaptchaenterprise.googleapis.com/v1/projects/satsuniccode/assessments',{'event':{'token':token,'siteKey':site_key,'expectedAction':expected}})
   props=response.get('tokenProperties',{})
   valid=props.get('valid') is True
   action_match=props.get('action')==expected
   host_match=props.get('hostname') in ['localhost','127.0.0.1']
   challenge=response.get('riskAnalysis',{}).get('challenge')
   accepted=valid and action_match and host_match and (not kind.startswith('policy-') or challenge in ['PASSED','NOCAPTCHA'])
   if kind=='score' and accepted:LAST_TOKEN=token;LAST_TOKEN_AT=time.monotonic()
   if kind=='replay':LAST_TOKEN=None;LAST_TOKEN_AT=0
   safe={'providerValid':valid,'expectedActionMatches':action_match,'hostnameAllowed':host_match,'acceptedByProbe':accepted,'invalidReason':props.get('invalidReason','INVALID_REASON_UNSPECIFIED'),'score':response.get('riskAnalysis',{}).get('score'),'challenge':response.get('riskAnalysis',{}).get('challenge'),'canReplay':bool(LAST_TOKEN),'reservationsUsed':RESERVATIONS,'businessWrites':0}
   checkpoint(kind,'RECEIVED',{k:v for k,v in safe.items() if k!='canReplay'})
   return self.reply(200,safe)
  except urllib.error.HTTPError as e:
   e.close()
   checkpoint('provider','HTTP_ERROR',{'http_status':e.code});return self.reply(503,{'message':'Google chưa trả kết quả dùng được. Không tự gọi lại.','httpStatus':e.code})
  except (ValueError,TimeoutError,OSError,subprocess.TimeoutExpired) as e:
   checkpoint('probe','STOPPED');return self.reply(400,{'message':str(e) if isinstance(e,ValueError) else 'Kết nối chưa hoàn tất. Không tự gọi lại.'})
if __name__=='__main__':
 # Resuming a stopped process preserves spent reservations rather than resetting budget.
 if LEDGER.exists():
  old=json.loads(LEDGER.read_text());RESERVATIONS=int(old['reservations']);EVENTS=old['events']
 p=subprocess.run(['gcloud','auth','print-access-token','--quiet'],capture_output=True,text=True,timeout=30)
 if p.returncode:raise SystemExit('AUTH_UNAVAILABLE')
 HEADERS={'Authorization':'Bearer '+p.stdout.strip(),'x-goog-user-project':'satsuniccode'}
 keys=request_json('https://recaptchaenterprise.googleapis.com/v1/projects/satsuniccode/keys?pageSize=100')
 candidates=[x for x in keys.get('keys',[]) if x.get('displayName')=='satscode-recaptcha-risk-v1-s0-action-score']
 if keys.get('nextPageToken') or len(candidates)!=1:raise SystemExit('KEY_NOT_VERIFIED')
 key=candidates[0];settings=key.get('webSettings',{})
 if settings.get('integrationType')!='SCORE' or settings.get('allowAllDomains') or set(settings.get('allowedDomains',[]))!={'localhost','127.0.0.1'} or key.get('testingOptions'):raise SystemExit('KEY_SCOPE_NOT_VERIFIED')
 KEY=key['name'].rsplit('/',1)[1]
 policies=[x for x in keys.get('keys',[]) if x.get('displayName')=='satscode-recaptcha-risk-v1-s0-policy']
 if len(policies)==1:
  policy=policies[0];ps=policy.get('webSettings',{})
  if ps.get('integrationType')=='POLICY_BASED_CHALLENGE' and not ps.get('allowAllDomains') and set(ps.get('allowedDomains',[]))=={'localhost','127.0.0.1'} and not policy.get('testingOptions'):POLICY_KEY=policy['name'].rsplit('/',1)[1]
 appkeys=[x for x in keys.get('keys',[]) if x.get('displayName')=='satscode-recaptcha-risk-v1-s0-appcheck-score']
 if len(appkeys)!=1:raise SystemExit('APPCHECK_KEY_NOT_VERIFIED')
 APPCHECK_KEY=appkeys[0]['name'].rsplit('/',1)[1]
 aid='1:295420145391:web:3c6214c32e10c00acab51a'
 registered=request_json('https://firebaseappcheck.googleapis.com/v1/projects/295420145391/apps/'+urllib.parse.quote(aid,safe='')+'/recaptchaEnterpriseConfig')
 if registered.get('siteKey')!=APPCHECK_KEY:raise SystemExit('APPCHECK_REGISTRATION_NOT_VERIFIED')
 FIREBASE_CONFIG=request_json('https://firebase.googleapis.com/v1beta1/projects/satsuniccode/webApps/'+urllib.parse.quote(aid,safe='')+'/config')
 if FIREBASE_CONFIG.get('projectId')!='satsuniccode' or FIREBASE_CONFIG.get('appId')!=aid:raise SystemExit('WEB_CONFIG_NOT_VERIFIED')
 usage_guard()
 checkpoint('startup','READY',{'key_metadata_sha256':hashlib.sha256(json.dumps(key,sort_keys=True).encode()).hexdigest()})
 print('S0 score probe ready: http://127.0.0.1:4399 ; max40 reservations; no business writes',flush=True)
 HTTPServer(('127.0.0.1',4399),Handler).serve_forever()
