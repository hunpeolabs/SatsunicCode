"""Owned-data validation/framing only. No learner import, child spawn or code execution."""
import importlib.util
import base64
import hashlib
import json
from pathlib import Path
import struct
import unittest
from unittest import mock

SOURCE = Path(__file__).resolve().parents[2] / "functions/runner/supervisor.py"
spec = importlib.util.spec_from_file_location("feedcode_supervisor_data_only", SOURCE)
supervisor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(supervisor)


class SupervisorDataTests(unittest.TestCase):
    def payload(self, **change):
        data = {"format": "feedcode-json-input-v1", "language": "python", "source": "OWNED INERT DATA", "inputs": [{"values": [1, 2]}]}
        data.update(change)
        return json.dumps(data).encode()

    def test_input_only_schedule(self):
        language, source, inputs = supervisor.decode_request(self.payload())
        self.assertEqual(language, "python")
        self.assertEqual(source, "OWNED INERT DATA")
        self.assertEqual(inputs, (b'{"values":[1,2]}',))

    def test_forbids_expected_values_and_authority_fields(self):
        for name in ("expected", "verdict", "token", "requestId", "timeLimitMs", "command"):
            with self.assertRaises(supervisor.SupervisorFailure):
                supervisor.decode_request(self.payload(**{name: "not allowed"}))

    def test_rejects_unsupported_native_and_accepts_java_data_only(self):
        self.assertEqual(supervisor.decode_request(self.payload(language="java"))[0], "java")
        for language in ("js-semantics-v1", "shell", None):
            with self.assertRaises(supervisor.SupervisorFailure):
                supervisor.decode_request(self.payload(language=language))

    def test_rejects_duplicate_keys_nan_and_malformed_utf8(self):
        for raw in (b'{"format":1,"format":2}', b'{"value":NaN}', b'\xff', b'{} trailing'):
            with self.assertRaises(supervisor.SupervisorFailure):
                supervisor.decode_request(raw)

    def test_source_utf8_byte_limit(self):
        supervisor.decode_request(self.payload(source="a" * 100000))
        for source in ("", "a" * 100001, "\u00e9" * 50001, "\ud800"):
            with self.assertRaises(supervisor.SupervisorFailure):
                supervisor.decode_request(self.payload(source=source))

    def test_case_count_depth_and_input_limits(self):
        supervisor.decode_request(self.payload(inputs=[None] * 256))
        deep = None
        for _ in range(34):
            deep = [deep]
        for inputs in ([], [None] * 257, [deep], ["a" * 262144]):
            with self.assertRaises(supervisor.SupervisorFailure):
                supervisor.decode_request(self.payload(inputs=inputs))

    def test_frame_is_big_endian_and_retains_invalid_json_bytes(self):
        frame = supervisor.encode_frame([(0, b'\xff'), (255, b'')], b'opaque')
        self.assertEqual(frame[:8], b'DSAJ0001')
        self.assertEqual(struct.unpack('>HHI', frame[8:16]), (2, 0, 6))
        self.assertEqual(struct.unpack('>HHI', frame[16:24]), (0, 0, 1))
        self.assertEqual(frame[24], 255)
        self.assertEqual(struct.unpack('>HHI', frame[25:33]), (1, 255, 0))
        self.assertTrue(frame.endswith(b'opaque'))

    def test_exact_maximum_frame(self):
        frame = supervisor.encode_frame([(0, b'a' * 256)] * 256, b'')
        self.assertEqual(len(frame), 67600)

    def test_rejects_oversized_output_and_invalid_exit(self):
        for records, diagnostics in (([], b''), ([(0, b'a' * 65537)], b''), ([(0, b'')], b'a' * 4097), ([(256, b'')], b'')):
            with self.assertRaises(supervisor.SupervisorFailure):
                supervisor.encode_frame(records, diagnostics)

    def test_host_execution_guard(self):
        with mock.patch.object(supervisor.sys, 'platform', 'darwin'):
            with self.assertRaisesRegex(supervisor.SupervisorFailure, 'REMOTE_LINUX_IMAGE_REQUIRED'):
                supervisor.require_linux_root()

    def test_ascii_envelope_preserves_bytes_and_input_digest(self):
        frame = supervisor.encode_frame([(0, b'\xff')], b'')
        raw = self.payload()
        envelope = supervisor.encode_envelope(frame, raw)
        prefix, input_hash, frame_hash, encoded = envelope[:-1].split(b':')
        self.assertEqual(prefix, b'DSAB0001')
        self.assertEqual(input_hash.decode(), hashlib.sha256(raw).hexdigest())
        self.assertEqual(frame_hash.decode(), hashlib.sha256(frame).hexdigest())
        self.assertEqual(base64.b64decode(encoded, validate=True), frame)
        self.assertEqual(len(supervisor.encode_envelope(supervisor.encode_frame([(0,b'a'*256)]*256,b''),raw)),90276)
        with mock.patch.object(supervisor.sys, 'platform', 'linux'), mock.patch.object(supervisor.os, 'geteuid', return_value=65534):
            with self.assertRaisesRegex(supervisor.SupervisorFailure, 'REMOTE_LINUX_IMAGE_REQUIRED'):
                supervisor.require_linux_root()


if __name__ == '__main__':
    unittest.main()
