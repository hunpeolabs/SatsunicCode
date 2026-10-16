"""Regression tests for explicit approval with documented degraded intelligence."""
import tempfile
import unittest
from pathlib import Path
from validate_implementation_approval import validate_record

class ApprovalTests(unittest.TestCase):
    def check_record(self, status="READY", extra="", approval="APPROVED"):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "approval.md"
            path.write_text(f"Plan ID/version: C2-v1\nRepository intelligence gate status: {status}\nApproval status: {approval}\nApprover: human\nApproval timestamp or task reference: user task\nApproved paths:\n- `apps/web/src/studio/**`\n{extra}")
            return validate_record(path)[0]
    def test_ready_retains_existing_contract(self):
        self.assertEqual(self.check_record(), [])
    def test_degraded_requires_evidence_and_disclosure(self):
        self.assertEqual(len(self.check_record("DEGRADED")), 2)
        self.assertEqual(self.check_record("DEGRADED", "Degraded evidence: source.md\nIntelligence limitation: stale index\n"), [])
    def test_blocked_and_unknown_remain_denied(self):
        for status in ("BLOCKED", "UNKNOWN", ""):
            self.assertTrue(self.check_record(status))
    def test_degraded_never_bypasses_human_approval(self):
        self.assertTrue(self.check_record("DEGRADED", "Degraded evidence: source.md\nIntelligence limitation: stale index\n", "PENDING"))
    def test_placeholder_evidence_is_not_accepted(self):
        self.assertTrue(self.check_record("DEGRADED", "Degraded evidence: TODO\nIntelligence limitation: stale index\n"))

if __name__ == "__main__":
    unittest.main()
