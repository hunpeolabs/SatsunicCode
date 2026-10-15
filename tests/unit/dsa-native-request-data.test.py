"""Data-only native PUBLIC180 transport validation; no browser or learner execution."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest
root=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('owned_native_request',root/'functions/runner/native/request.py')
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
programs=json.loads((root/'functions/src/execution/native-public-programs.json').read_text())['programs']
def request(program=programs[0],language='javascript'):
    source='OWNED INERT DATA'
    return {'format':'feedcode-native-public-input-v1','requestId':'00000000-0000-4000-8000-000000000001','language':language,
      'source':source,'sourceHash':hashlib.sha256(source.encode()).hexdigest(),'programHash':hashlib.sha256(module.canonical(program)).hexdigest(),'program':program}
class InputTests(unittest.TestCase):
    def test_all_registered_programs_in_both_languages(self):
        self.assertEqual(len(programs),90)
        for program in programs:
            for language in ('javascript','typescript'):
                value=request(program,language)
                self.assertEqual(module.decode_public_request(module.canonical(value),programs),value)
    def test_source_program_hash_language_caller_expected_rejected(self):
        base=request()
        for patch in ({'source':'changed'},{'sourceHash':'b'*64},{'programHash':'b'*64},{'language':'python'},{'expected':[]}):
            with self.assertRaises(module.NativeRequestFailure):module.decode_public_request(module.canonical({**base,**patch}),programs)
    def test_typed_program_mismatch_false_is_not_ordinal_zero(self):
        value=copy.deepcopy(request());value['program']['ordinal']=False
        value['programHash']=hashlib.sha256(module.canonical(value['program'])).hexdigest()
        with self.assertRaises(module.NativeRequestFailure):module.decode_public_request(module.canonical(value),programs)
    def test_duplicate_keys_nonfinite_trailing_and_bad_utf8_rejected(self):
        for raw in (b'{"format":1,"format":1}',b'\xff',module.canonical(request())+b'[]',b'{"x":NaN}'):
            with self.assertRaises(module.NativeRequestFailure):module.decode_public_request(raw,programs)
    def test_forged_witness_and_unknown_case_rejected(self):
        for patch in ({'witness':{}},{'caseId':'dsa-999-v1/public/0'}):
            value=request({**programs[0],**patch})
            with self.assertRaises(module.NativeRequestFailure):module.decode_public_request(module.canonical(value),programs)
    def test_large_and_lone_surrogate_source_rejected(self):
        value=request();value['source']='x'*100001
        with self.assertRaises(module.NativeRequestFailure):module.decode_public_request(module.canonical(value),programs)
        value=request();value['source']='\ud800'
        raw=json.dumps(value).encode()
        with self.assertRaises(module.NativeRequestFailure):module.decode_public_request(raw,programs)
if __name__=='__main__':unittest.main()
