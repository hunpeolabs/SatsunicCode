"""Owned CDP data tests only; never launches a browser or learner code."""
import importlib.util
from pathlib import Path
import unittest
source=Path(__file__).resolve().parents[2]/'functions/runner/native/cdp.py'
spec=importlib.util.spec_from_file_location('owned_native_cdp',source)
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class PacketTests(unittest.TestCase):
    def test_matching_private_session_result(self):
        self.assertEqual(module.PacketGuard().accept(b'{"id":1,"sessionId":"owned","result":{"value":42}}',1,'owned'),{'value':42})
    def test_console_notification_never_becomes_result(self):
        self.assertIsNone(module.PacketGuard().accept(b'{"method":"Runtime.consoleAPICalled","params":{"value":"ACCEPTED"}}',1,None))
    def test_foreign_replayed_or_boolean_id_rejected(self):
        for raw in [b'{"id":2,"result":{}}',b'{"id":true,"result":{}}',b'{"id":1,"sessionId":"foreign","result":{}}']:
            with self.assertRaises(module.CdpFailure):module.PacketGuard().accept(raw,1,'owned')
    def test_duplicate_keys_bad_utf8_nonfinite_error_rejected(self):
        for raw in [b'{"id":1,"id":1,"result":{}}',b'\xff',b'{"id":1,"result":{"x":NaN}}',b'{"id":1,"error":{}}']:
            with self.assertRaises(module.CdpFailure):module.PacketGuard().accept(raw,1,None)
    def test_packet_and_message_bounds(self):
        with self.assertRaises(module.CdpFailure):module.PacketGuard().accept(b'x'*(module.MAX_PACKET_BYTES+1),1,None)
        guard=module.PacketGuard();guard.messages=module.MAX_MESSAGES
        with self.assertRaises(module.CdpFailure):guard.accept(b'{"id":1,"result":{}}',1,None)
if __name__=='__main__':unittest.main()
