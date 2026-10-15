import importlib.util
import pathlib
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('ingest', pathlib.Path(__file__).resolve().parents[2] / 'scripts/release/credential-ingest.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class IngestTest(unittest.TestCase):
    def test_crc_standard_vector(self):
        self.assertEqual(m.crc32c(b'123456789'), 0xe3069283)

    def test_existing_secret_denies_write(self):
        calls = []
        def request(*args):
            calls.append(args)
            return 200, {}
        with self.assertRaisesRegex(ValueError, 'SECRET_NOT_EXPLICITLY_ABSENT'):
            m.seed(request, b'opaque', '/unused')
        self.assertEqual(len(calls), 1)

    def test_unknown_create_never_adds_version(self):
        calls = []
        def request(*args):
            calls.append(args)
            return (404, {}) if len(calls) == 1 else (503, {})
        with tempfile.TemporaryDirectory() as directory:
            receipt = pathlib.Path(directory) / 'intent.json'
            with self.assertRaisesRegex(ValueError, 'CREATE_UNKNOWN'):
                m.seed(request, b'opaque', receipt)
            self.assertTrue(receipt.exists())
            self.assertEqual(len(calls), 2)

    def test_wrong_version_denies_readback(self):
        calls = []
        def request(*args):
            calls.append(args)
            return [(404, {}), (200, {'name': m.RESOURCE}), (200, {'name': m.RESOURCE + '/versions/2'})][len(calls) - 1]
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError, 'VERSION_UNKNOWN'):
                m.seed(request, b'opaque', pathlib.Path(directory) / 'intent.json')
            self.assertEqual(len(calls), 3)

    def test_unknown_add_version_never_accesses_payload(self):
        replies = [(404, {}), (200, {'name': m.RESOURCE}), (503, {})]
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError, 'VERSION_UNKNOWN'):
                m.seed(lambda *args: replies.pop(0), b'fake', pathlib.Path(directory) / 'intent.json')
            self.assertEqual(replies, [])

    def test_adc_timeout_is_sanitized(self):
        with patch.object(m.subprocess, 'run', side_effect=m.subprocess.TimeoutExpired('private', 30)):
            with self.assertRaisesRegex(ValueError, '^ADC_TIMEOUT_NO_MUTATION$'):
                m.client()

    def test_receipt_unsafe_parent_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            root.chmod(0o755)
            with self.assertRaisesRegex(ValueError, 'PRIVATE_PARENT_REQUIRED'):
                m.write_receipt(root / 'receipt', {})
            self.assertFalse((root / 'receipt').exists())

    def test_symlink_parent_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root / 'link').symlink_to(root, target_is_directory=True)
            with self.assertRaises(OSError):
                m.write_receipt(root / 'link' / 'receipt', {})

    def test_matching_payload_and_crc_verified(self):
        token = b'fake-test-only-token'
        replies = [(404, {}), (200, {'name': m.RESOURCE}), (200, {'name': m.RESOURCE + '/versions/1'}), (200, {'name': m.RESOURCE + '/versions/1', 'payload': {'data': m.base64.b64encode(token).decode(), 'dataCrc32c': str(m.crc32c(token))}})]
        with tempfile.TemporaryDirectory() as directory:
            receipt = pathlib.Path(directory) / 'intent.json'
            m.seed(lambda *args: replies.pop(0), token, receipt)
            self.assertTrue(pathlib.Path(str(receipt) + '.verified.json').exists())

    def test_symlink_token_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root / 'token').write_text('fake-test-only-token-more-than20')
            (root / 'token').chmod(0o600)
            (root / 'link').symlink_to(root / 'token')
            with self.assertRaises(OSError):
                m.private_read(root / 'link')


if __name__ == '__main__':
    unittest.main()
