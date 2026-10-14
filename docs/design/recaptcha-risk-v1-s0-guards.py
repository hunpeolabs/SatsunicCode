"""Local-only guard checks. Stub provider I/O; never touch the live S0 ledger."""
import importlib.util,json,tempfile,threading,unittest,urllib.request,urllib.error
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
from pathlib import Path
from http.server import HTTPServer
spec=importlib.util.spec_from_file_location('probe',Path(__file__).with_name('recaptcha-risk-v1-s0-server.py'))
probe=importlib.util.module_from_spec(spec);spec.loader.exec_module(probe)
class GuardTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.tmp=tempfile.TemporaryDirectory(prefix='recaptcha-s0-guards-')
  probe.LEDGER=Path(cls.tmp.name)/'fixture-ledger.json'
  cls.server=HTTPServer(('127.0.0.1',0),probe.Handler)
  cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
  cls.url='http://127.0.0.1:'+str(cls.server.server_port)
 @classmethod
 def tearDownClass(cls):cls.server.shutdown();cls.thread.join();cls.server.server_close();cls.tmp.cleanup()
 def setUp(self):
  probe.RESERVATIONS=0;probe.PENDING=None;probe.EVENTS=[];self.google_calls=0
  probe.usage_guard=lambda *args:None
  def forbidden(*args,**kwargs):self.google_calls+=1;raise TimeoutError()
  probe.request_json=forbidden
 def post(self,path,data,origin='http://127.0.0.1:4399',nonce=None,host='127.0.0.1:4399'):
  req=urllib.request.Request(self.url+path,data=json.dumps(data).encode(),headers={'Host':host,'Origin':origin,'X-S0-Nonce':probe.NONCE if nonce is None else nonce,'Content-Type':'application/json'})
  try:
   with urllib.request.urlopen(req,timeout=3) as r:return r.status,json.load(r)
  except urllib.error.HTTPError as e:
   with e:return e.code,json.load(e)
 def test_foreign_origin_denied_before_google(self):
  self.assertEqual(self.post('/reserve',{'kind':'score'},origin='https://example.com')[0],403);self.assertEqual(self.google_calls,0);self.assertEqual(probe.RESERVATIONS,0)
 def test_wrong_nonce_denied_before_google(self):
  self.assertEqual(self.post('/reserve',{'kind':'score'},nonce='wrong')[0],403);self.assertEqual(self.google_calls,0)
 def test_foreign_host_denied(self):
  self.assertEqual(self.post('/reserve',{'kind':'score'},host='attacker.invalid:4399')[0],403);self.assertEqual(probe.RESERVATIONS,0)
 def test_unknown_action_denied(self):
  self.assertEqual(self.post('/reserve',{'kind':'unknown'})[0],400);self.assertEqual(self.google_calls,0)
 def test_appcheck_weight_cannot_exceed_remaining_budget(self):
  probe.RESERVATIONS=39
  self.assertEqual(self.post('/reserve',{'kind':'appcheck'})[0],400);self.assertEqual(probe.RESERVATIONS,39);self.assertEqual(self.google_calls,0)
 def test_missing_allowance_stops_reservation(self):
  def unavailable(*args):raise ValueError('Missing usage evidence')
  probe.usage_guard=unavailable
  self.assertEqual(self.post('/reserve',{'kind':'score'})[0],400);self.assertEqual(probe.RESERVATIONS,0);self.assertEqual(self.google_calls,0)
 def test_usage_guard_counts_full_appcheck_weight(self):
  series={'timeSeries':[{'points':[{'value':{'int64Value':'498'}}]}]}
  real_spec=importlib.util.spec_from_file_location('guard_source',Path(__file__).with_name('recaptcha-risk-v1-s0-server.py'))
  real=importlib.util.module_from_spec(real_spec);real_spec.loader.exec_module(real)
  real.RESERVATIONS=1
  real.request_json=lambda *args,**kwargs:series
  real.checkpoint=lambda *args,**kwargs:None
  real.usage_guard(1)
  with self.assertRaises(ValueError):real.usage_guard(4)
 def test_uncertain_provider_call_stays_spent_without_retry(self):
  self.assertEqual(self.post('/reserve',{'kind':'score'})[0],200)
  self.assertEqual(self.post('/assessment',{'kind':'score','token':'fixture-token-with-no-secret-value'})[0],400)
  self.assertEqual(probe.RESERVATIONS,1);self.assertEqual(self.google_calls,1)
  self.assertEqual(self.post('/assessment',{'kind':'score','token':'fixture-token-with-no-secret-value'})[0],400);self.assertEqual(self.google_calls,1)
 def test_verifier_timeout_stays_spent_without_retry(self):
  self.assertEqual(self.post('/reserve',{'kind':'appcheck'})[0],200)
  with patch.object(probe.subprocess,'run',side_effect=probe.subprocess.TimeoutExpired('fixture',20)) as run:
   status,_=self.post('/appcheck-result',{'kind':'appcheck','token':'fixture-appcheck-token-not-a-secret'})
   self.assertEqual(status,400);self.assertEqual(run.call_count,1)
  self.assertEqual(probe.RESERVATIONS,4);self.assertEqual(self.google_calls,0)
 def test_concurrent_last_slot_only_reserves_once(self):
  probe.RESERVATIONS=39
  with ThreadPoolExecutor(max_workers=2) as ex:statuses=list(ex.map(lambda _:self.post('/reserve',{'kind':'score'})[0],range(2)))
  self.assertCountEqual(statuses,[200,400]);self.assertEqual(probe.RESERVATIONS,40)
if __name__=='__main__':unittest.main(verbosity=2)
