import importlib.util
import pathlib
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('runner_iam', pathlib.Path(__file__).resolve().parents[2] / 'scripts/release/runner-iam.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class RunnerIamTest(unittest.TestCase):
    def test_default_inert(self):
        import subprocess
        result = subprocess.run(['python3', str(pathlib.Path(m.__file__))], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0)
        self.assertIn('"mutations": 0', result.stdout)

    def test_wif_drift_no_writes(self):
        calls = []
        def request(*args):
            calls.append(args)
            return 200, {'state': 'DISABLED'}
        with self.assertRaisesRegex(ValueError, 'WIF_DRIFT'):
            m.create_resources(request, '/unused', {'state': 'ACTIVE'})
        self.assertEqual(len(calls), 1)

    def test_all_absence_before_first_write(self):
        calls = []
        def request(path, method='GET', body=None):
            if path == 'permissions:queryTestablePermissions':
                return 200, {'permissions': [{'name': name} for values in m.ROLES.values() for name in values]}
            calls.append(method)
            return (200, {}) if len(calls) in [1, 5] else (404, {})
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError, 'RESOURCE_NOT_EXPLICITLY_ABSENT'):
                m.create_resources(request, directory, {})
        self.assertNotIn('POST', calls)

    def test_disabled_active_wif_denied_before_absence(self):
        calls = []
        def request(*args):
            calls.append(args)
            return 200, {'state': 'ACTIVE', 'disabled': True}
        with self.assertRaisesRegex(ValueError, 'WIF_DRIFT'):
            m.create_resources(request, '/unused', {'state': 'ACTIVE'})
        self.assertEqual(len(calls), 1)

    def test_unknown_write_retains_intent(self):
        calls = []
        def request(path, method='GET', body=None):
            if path == 'permissions:queryTestablePermissions':
                return 200, {'permissions': [{'name': name} for values in m.ROLES.values() for name in values]}
            calls.append(method)
            return (200, {}) if len(calls) == 1 else (503, {}) if method == 'POST' else (404, {})
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError, 'CREATE_UNKNOWN'):
                m.create_resources(request, directory, {})
            self.assertEqual(calls.count('POST'), 1)
            self.assertEqual(len(list(pathlib.Path(directory).glob('*.intent.json'))), 1)

    def test_unsupported_permission_denies_resource_checks(self):
        calls = []
        def request(path, method='GET', body=None):
            calls.append(path)
            return (200, {}) if len(calls) == 1 else (200, {'permissions': [{'name': 'datastore.entities.get', 'customRolesSupportLevel': 'NOT_SUPPORTED'}]})
        with self.assertRaisesRegex(ValueError, 'PERMISSION_SUPPORT_NOT_VERIFIED'):
            m.create_resources(request, '/unused', {})
        self.assertEqual(calls, ['projects/295420145391/locations/global/workloadIdentityPools/satsuniccode-production/providers/github', 'permissions:queryTestablePermissions'])

    def test_permission_order_is_not_scope_change(self):
        expected = {'includedPermissions': ['a', 'b'], 'stage': 'GA'}
        self.assertTrue(m.matches({'includedPermissions': ['b', 'a'], 'stage': 'GA'}, expected))
        self.assertFalse(m.matches({'includedPermissions': ['b', 'a', 'c'], 'stage': 'GA'}, expected))
        self.assertFalse(m.matches({'includedPermissions': ['b', 'a'], 'stage': 'GA', 'deleted': True}, expected))

    def test_unknown_absent_intent_never_retries(self):
        calls = []
        def request(path, method='GET', body=None):
            calls.append(method)
            if path == 'permissions:queryTestablePermissions':
                return 200, {'permissions': [{'name': name} for values in m.ROLES.values() for name in values]}
            return (200, {}) if len(calls) == 1 else (404, {})
        with tempfile.TemporaryDirectory() as directory:
            intent = pathlib.Path(directory) / 'sa-release-runner-runtime.intent.json'
            m.ingest.write_receipt(intent, {'status': 'INTENT_RECONCILE_BEFORE_RETRY', 'resource': 'irrelevant'})
            with self.assertRaisesRegex(ValueError, 'EXISTING_INTENT_UNRESOLVED'):
                m.create_resources(request, directory, {})
        self.assertEqual(calls.count('POST'), 1)  # Read-only permission query only.

    def test_verified_resume_skips_all_create_calls(self):
        objects = {}
        mutations = []
        def request(path, method='GET', body=None):
            if path.endswith('/providers/github'):
                return 200, {}
            if path == 'permissions:queryTestablePermissions':
                return 200, {'permissions': [{'name': name} for values in m.ROLES.values() for name in values]}
            if method == 'GET':
                return (200, objects[path]) if path in objects else (404, {})
            mutations.append(path)
            if 'accountId' in body:
                email = body['accountId'] + '@satsuniccode.iam.gserviceaccount.com'
                objects[path + '/' + email] = {'email': email}
            else:
                name = path + '/' + body['roleId']
                objects[name] = {**body['role'], 'name': name, 'includedPermissions': list(reversed(body['role']['includedPermissions']))}
            return 200, {}
        with tempfile.TemporaryDirectory() as directory:
            m.create_resources(request, directory, {})
            self.assertEqual(len(mutations), 5)
            m.create_resources(request, directory, {})
            self.assertEqual(len(mutations), 5)

    def test_private_journal_symlink_denied(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            m.ingest.write_receipt(root / 'real', {})
            (root / 'link').symlink_to(root / 'real')
            with self.assertRaises(OSError):
                m.private_journal(root / 'link')

    def test_private_journal_mode_denied(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            m.ingest.write_receipt(root / 'real', {})
            (root / 'real').chmod(0o644)
            with self.assertRaisesRegex(ValueError, 'PRIVATE_JOURNAL_REQUIRED'):
                m.private_journal(root / 'real')


if __name__ == '__main__':
    unittest.main()
