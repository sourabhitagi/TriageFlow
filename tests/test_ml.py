"""Tests for Sourabh's ML side. Run: python -m unittest tests.test_ml -v"""
import unittest

from ml.src.engine import triage
from ml.src.preprocess import tokenize


class PreprocessTests(unittest.TestCase):
    def test_tokenize_removes_stopwords_and_stems(self):
        tokens = tokenize("The app crashes when users are logging in")
        self.assertIn("crash", tokens)
        self.assertNotIn("the", tokens)
        self.assertNotIn("when", tokens)


class TriageTests(unittest.TestCase):
    def test_payment_bug_is_critical_and_routed_to_payments(self):
        r = triage(
            "Checkout payment fails after entering card details",
            "Customers entering card details at checkout see payment failed "
            "and the transaction stays pending. Money deducted for some "
            "users and nobody can complete the purchase.")
        self.assertEqual(r["module"], "Payment")
        self.assertIn(r["severity"], ("Critical", "High"))
        self.assertEqual(r["team"], "Payments Team")

    def test_login_crash_detected_as_duplicate(self):
        r = triage(
            "App crashes on login after entering correct password",
            "Entering correct password and clicking login crashes the app "
            "and returns to home screen. Cannot login.")
        self.assertEqual(r["module"], "Authentication")
        self.assertTrue(r["duplicate"]["is_duplicate"])
        self.assertEqual(r["duplicate"]["of"], "BUG-101")

    def test_ui_layout_bug_is_low_severity(self):
        r = triage(
            "Submit button overlaps text on mobile screen",
            "On small mobile screens the submit button overlaps form text. "
            "Layout alignment looks broken but form works.")
        self.assertEqual(r["module"], "User Interface")
        self.assertIn(r["severity"], ("Low", "Medium"))
        self.assertEqual(r["team"], "Web Team")

    def test_notification_bug(self):
        r = triage(
            "Order confirmation email not sent",
            "Customers do not receive the email notification after placing "
            "an order. SMS alert also missing.")
        self.assertEqual(r["module"], "Notifications")

    def test_database_bug(self):
        r = triage(
            "Saved records missing from database",
            "Records saved in the form disappear from the database table "
            "after sync. Data is lost.")
        self.assertEqual(r["module"], "Database")

    def test_assignment_picks_least_loaded_expert(self):
        devs = [
            {"name": "Busy Dev", "team": "Payments Team",
             "expertise": ["Payment"], "open_bugs": 9},
            {"name": "Free Dev", "team": "Payments Team",
             "expertise": ["Payment"], "open_bugs": 1},
        ]
        r = triage("Refund not credited to wallet",
                   "Refund amount not received after order cancellation.",
                   developers=devs)
        self.assertEqual(r["assigned_to"], "Free Dev")

    def test_ml_probabilities_sum_to_one(self):
        r = triage("OTP not received",
                   "OTP SMS does not arrive during login verification.")
        total = sum(r["ml"]["module_probabilities"].values())
        self.assertAlmostEqual(total, 1.0, delta=0.02)


if __name__ == "__main__":
    unittest.main()
