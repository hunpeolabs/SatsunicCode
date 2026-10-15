"""Source-owned private inputs only; expected values never forwarded. No browser/learner execution."""
import copy,hashlib,importlib.util,json
from pathlib import Path
import unittest
root=Path(__file__).resolve().parents[2]
s=importlib.util.spec_from_file_location('owned_private_request',root/'functions/runner/native/request.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
programs=json.loads((root/'functions/src/execution/native-private-programs.generated.json').read_text())['programs']
banks=json.loads((root/'functions/src/execution/native-private-banks.generated.json').read_text())['banks']
def request(bank=banks[0]):
    source='OWNED INERT DATA'
    return {'format':'feedcode-native-private-input-v1','requestId':'00000000-0000-4000-8000-000000000001','language':'javascript','source':source,
      'sourceHash':hashlib.sha256(source.encode()).hexdigest(),'binding':bank['binding'],'programHash':bank['programHash'],
      'cases':[{'caseId':c['caseId'],'scenario':c['scenario']} for c in bank['cases']]}
class PrivateTests(unittest.TestCase):
    def test_all30private_banks_and377cases(self):
        self.assertEqual(len(banks),30);self.assertEqual(sum(len(b['cases']) for b in banks),377)
        for bank in banks:
            for language in ('javascript','typescript'):
                value=request(bank);value['language']=language
                parsed=m.decode_private_request(m.canonical(value),programs)
                self.assertEqual(parsed['binding'],bank['binding']);self.assertNotIn('expected',parsed)
                self.assertTrue(all(set(c)=={'caseId','scenario'} for c in parsed['cases']))
    def test_caller_driver_expected_wrong_binding_and_source_hash_rejected(self):
        for patch in ({'driverFactory':'caller replacement'},{'expected':[]},{'programHash':'0'*64},{'sourceHash':'0'*64},{'language':'python'}):
            with self.assertRaises(m.NativeRequestFailure):m.decode_private_request(m.canonical({**request(),**patch}),programs)
    def test_missing_reordered_extra_case_and_nonfinite_values_rejected(self):
        for cases in ([],[{'caseId':'case-0002','scenario':{}}],[{'caseId':'case-0001','scenario':{},'expected':[]}],[{'caseId':'case-0001','scenario':1.5}]):
            value=request();value['cases']=cases
            with self.assertRaises(m.NativeRequestFailure):m.decode_private_request(m.canonical(value),programs)
    def test_registry_driver_hash_tamper_rejected(self):
        changed=copy.deepcopy(programs);changed[0]['driverFactory']='changed source'
        with self.assertRaises(m.NativeRequestFailure):m.decode_private_request(m.canonical(request()),changed)
if __name__=='__main__':unittest.main()
