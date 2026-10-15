import importlib.util
import pathlib
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('bindings', pathlib.Path(__file__).resolve().parents[2] / 'scripts/release/runner-iam-bindings.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class BindingsTest(unittest.TestCase):
    def test_merge_preserves_existing_condition_audit_and_etag(self):
        original = {'etag': 'test', 'version': 3, 'auditConfigs': [{'service': 'allServices'}], 'bindings': [{'role': 'roles/viewer', 'members': ['user:fake@example.test'], 'condition': {'expression': 'false'}}]}
        result = m.merge(original, {'roles/test': [m.RUNTIME]})
        self.assertEqual(result['bindings'][0], original['bindings'][0])
        self.assertEqual(result['auditConfigs'], original['auditConfigs'])
        self.assertEqual(result['etag'], original['etag'])
        self.assertEqual(len(original['bindings']), 1)

    def test_member_union_and_idempotence(self):
        original = {'etag': 'test', 'bindings': [{'role': 'roles/test', 'members': ['serviceAccount:fake@example.test']}]}
        updated = m.merge(original, {'roles/test': [m.RUNTIME]})
        self.assertEqual(len(updated['bindings'][0]['members']), 2)
        self.assertEqual(m.normalized(m.merge(updated, {'roles/test': [m.RUNTIME]})), m.normalized(updated))

    def test_missing_etag_denied(self):
        with self.assertRaisesRegex(ValueError, 'IAM_ETAG_REQUIRED'):
            m.merge({}, {'roles/test': [m.RUNTIME]})

    def test_ambiguous_binding_denied(self):
        with self.assertRaisesRegex(ValueError, 'AMBIGUOUS_IAM_BINDING'):
            m.merge({'etag': 'test', 'bindings': [{'role': 'roles/test'}, {'role': 'roles/test'}]}, {'roles/test': [m.RUNTIME]})

    def test_all_exact_targets_then_unknown_set_stops_no_retry(self):
        writes = []
        def request(host, path, method='GET', body=None):
            if path.endswith('/providers/github'):
                return 200, {}
            if '/roles/' in path:
                name = path.split('/')[-1]
                return 200, {'name': path, 'stage': 'GA', 'includedPermissions': m.iam.ROLES[name]}
            if path.endswith(':getIamPolicy') or ':getIamPolicy?' in path:
                return 200, {'etag': 'test', 'bindings': []}
            if path.endswith(':setIamPolicy'):
                writes.append(path)
                return 409, {}
            if '/serviceAccounts/' in path:
                return 200, {'email': path.split('/')[-1]}
            return 200, {'name': path}
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError, 'IAM_OUTCOME_UNKNOWN'):
                m.apply(request, directory, {})
            self.assertEqual(len(writes), 1)
            with self.assertRaisesRegex(ValueError, 'IAM_OUTCOME_UNKNOWN'):
                m.apply(request, directory, {})
            self.assertEqual(len(writes), 1)

    def test_account_policy_uses_post_empty_body_query_options(self):
        calls = []
        def request(*args):
            calls.append(args)
            return 200, {'etag': 'test'}
        m.get_policy(request, 'iam.googleapis.com', m.TARGETS[2][1], 'POST')
        self.assertEqual(calls[0][2], 'POST')
        self.assertIsNone(calls[0][3])
        self.assertTrue(calls[0][1].endswith('?options.requestedPolicyVersion=3'))


if __name__ == '__main__':
    unittest.main()
