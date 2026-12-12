"""Exercise the same validation used by serve_quiz.py reply."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from serve_quiz import reply_problems


class LocalGrades(unittest.TestCase):
    def problems(self, **fields):
        expects = {"kind": "grade", "questions": [{"id": "q1", "images": ["ink"]}]}
        return reply_problems(expects, {"questions": [{"id": "q1", **fields}]})

    def test_uncertain(self):
        self.assertEqual(self.problems(readAs="47", readUnsure=True), [])
        self.assertEqual(self.problems(readAs="4[?]"), [])
        self.assertTrue(self.problems(readUnsure=True))
        self.assertTrue(self.problems(readAs="4[?]", verdict="banana"))
        self.assertTrue(self.problems(readAs="4[?]", verdict=None))

    def test_certain(self):
        self.assertTrue(self.problems(readAs="47"))
        self.assertTrue(self.problems(readAs="4[?]", readUnsure=False))
        self.assertEqual(self.problems(readAs="47", verdict="correct"), [])


if __name__ == "__main__":
    unittest.main()
