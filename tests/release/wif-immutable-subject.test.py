import copy
import importlib.util
import pathlib
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('wif', ROOT / 'scripts/release/wif-immutable-subject.py')
wif = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wif)


def synthetic_inputs():
    # Unit data only: operational load_approved remains untouched and fail-closed.
    condition = " && ".join([
        "assertion.repository_id=='1403508327'",
        "assertion.repository_owner_id=='32831453'",
        "assertion.ref=='refs/heads/main'",
        "assertion.job_workflow_ref=='phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main'",
        f"assertion.sub=='{wif.OLD_SUBJECT}'",
    ])
    old = {'name': wif.PROVIDER, 'state': 'ACTIVE', 'disabled': False,
           'oidc': {'issuerUri': 'https://token.actions.githubusercontent.com'},
           'attributeMapping': {'google.subject': 'assertion.sub'},
           'attributeCondition': condition}
    return old, condition.replace(wif.OLD_SUBJECT, wif.NEW_SUBJECT)


class UpdateTests(unittest.TestCase):
    def scenario(self, fault=None):
        old, condition = synthetic_inputs()
        calls = []
        state = copy.deepcopy(old)
        operation = {'name': wif.PROVIDER + '/operations/test_1', 'done': True}
        def request(host, path, method='GET', body=None):
            calls.append((host, path, method, body))
            self.assertEqual(host, 'iam.googleapis.com')
            if method == 'PATCH':
                self.assertEqual(path, wif.PROVIDER + '?updateMask=attributeCondition')
                self.assertEqual(body, {'name': wif.PROVIDER, 'attributeCondition': condition})
                state['attributeCondition'] = condition
                if fault == 'patch':
                    return 500, {}
                if fault == 'post':
                    state['disabled'] = True
                if fault == 'operation':
                    return 200, {'name': 'https://evil.example/operation'}
                if fault == 'timeout':
                    return 200, {'name': operation['name']}
                return 200, operation
            if '/operations/' in path:
                return 200, {'name': operation['name']}
            value = copy.deepcopy(state)
            if fault == 'pre':
                value['attributeCondition'] += ' || true'
            return 200, value
        policies_calls = []
        def policies():
            policies_calls.append(1)
            return {'policy': 'changed' if fault == 'iam' and len(policies_calls) > 2 else 'same'}
        with tempfile.TemporaryDirectory() as tmp:
            journal = pathlib.Path(tmp)
            if fault == 'intent':
                (journal / 'mutation.intent.json').write_text('{}')
            if fault:
                with self.assertRaises(ValueError):
                    wif.apply(request, policies, journal, old, condition, sleep=lambda _: None)
            else:
                result = wif.apply(request, policies, journal, old, condition, sleep=lambda _: None)
                self.assertTrue(result['bindingsUnchanged'])
                self.assertEqual(result['provider']['attributeCondition'], condition)
                with self.assertRaisesRegex(ValueError, 'EXISTING_INTENT'):
                    wif.apply(request, policies, journal, old, condition)
        mutations = [c for c in calls if c[2] == 'PATCH']
        self.assertEqual(len(mutations), 0 if fault in ('pre', 'intent') else 1)
        self.assertLessEqual(len(calls), 10)

    def test_success_and_retry_refusal(self): self.scenario()
    def test_prestate_drift(self): self.scenario('pre')
    def test_existing_intent(self): self.scenario('intent')
    def test_uncertain_patch(self): self.scenario('patch')
    def test_invalid_operation(self): self.scenario('operation')
    def test_bounded_timeout(self): self.scenario('timeout')
    def test_poststate_drift(self): self.scenario('post')
    def test_iam_drift(self): self.scenario('iam')

    def test_exact_predicate_claims(self):
        _, condition = synthetic_inputs()
        clauses = dict(part.strip().removeprefix('assertion.').split('==') for part in condition.split(' && '))
        expected = {key: value.strip("'") for key, value in clauses.items()}
        self.assertEqual(len(expected), 5)
        valid = dict(expected)
        accepts = lambda claims: all(claims.get(k) == v for k, v in expected.items())
        self.assertTrue(accepts(valid))
        for key in expected:
            invalid = dict(valid); invalid[key] += '-wrong'
            self.assertFalse(accepts(invalid))
        for subject in [wif.OLD_SUBJECT, wif.NEW_SUBJECT.replace('@32831453', '@1'), wif.NEW_SUBJECT.replace('@1403508327', '@1'), wif.NEW_SUBJECT.replace(':production', ':preview')]:
            self.assertFalse(accepts({**valid, 'sub': subject}))
        old, _ = synthetic_inputs()
        self.assertEqual(old['oidc']['issuerUri'], 'https://token.actions.githubusercontent.com')
        self.assertEqual(condition, old['attributeCondition'].replace(wif.OLD_SUBJECT, wif.NEW_SUBJECT))


if __name__ == '__main__': unittest.main()
