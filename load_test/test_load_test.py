"""Run with: python -m unittest test_load_test (no server or database is contacted)."""
import unittest

from load_test import BASE_URL, check_safe_to_run

LOCAL = {"DATABASE_URL": "sqlite:///db.sqlite3", "LOAD_TEST_EMAIL": "local@example.com", "LOAD_TEST_PASSWORD": "unused"}


class SafeToRunTests(unittest.TestCase):
    def test_runs_against_a_local_server_and_database(self):
        check_safe_to_run(BASE_URL, LOCAL)

    def test_refuses_a_remote_server(self):
        with self.assertRaises(SystemExit):
            check_safe_to_run("https://example.onrender.com/api", LOCAL)

    def test_refuses_a_remote_database(self):
        with self.assertRaises(SystemExit) as caught:
            check_safe_to_run(BASE_URL, {**LOCAL, "DATABASE_URL": "postgresql://user:hidden@db.example.supabase.co/postgres"})
        self.assertNotIn("hidden", str(caught.exception))

    def test_refuses_without_a_login(self):
        with self.assertRaises(SystemExit):
            check_safe_to_run(BASE_URL, {**LOCAL, "LOAD_TEST_PASSWORD": ""})


if __name__ == "__main__":
    unittest.main()
