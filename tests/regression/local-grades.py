"""Exercise the same validation used by serve_quiz.py reply."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from serve_quiz import Inbox, clean_expects, graded_quizzes, reply_problems


class LocalGrades(unittest.TestCase):
    def problems(self, **fields):
        expects = clean_expects({"kind": "grade", "acceptsUnscored": True, "questions": [{"id": "q1", "images": ["ink"]}]})
        return reply_problems(expects, {"questions": [{"id": "q1", **fields}]})

    def test_generated_quiz_requires_verdict(self):
        expects = {"kind": "grade", "questions": [{"id": "q1", "images": ["ink"]}]}
        for flag in ({}, {"acceptsUnscored": False}, {"acceptsUnscored": "true"}):
            grade = {"id": "q1", "readAs": "47", "readUnsure": True}
            self.assertTrue(reply_problems(clean_expects({**expects, **flag}), {"questions": [grade]}))

    def test_request_reuse_respects_client_capability(self):
        with tempfile.TemporaryDirectory() as folder:
            page = Path(folder) / "quiz.html"
            page.write_text("quiz")
            inbox = Inbox(Path(folder), page, None)
            content = [{"type": "text", "text": "Grade q1"}]
            old = {"kind": "grade", "questions": [{"id": "q1"}]}
            new = {**old, "acceptsUnscored": True}
            current = inbox.add(content, reuse=True, expects=new)
            self.assertEqual(inbox.add(content, reuse=True, expects=new), current)
            self.assertNotEqual(inbox.add(content, reuse=True, expects=old), current)

    def test_first_assessed_reply(self):
        with tempfile.TemporaryDirectory() as folder:
            inbox = Path(folder) / "sheet.inbox"
            inbox.mkdir()
            def submit(index, questions):
                request = inbox / f"request-{index}.json"
                request.write_text(json.dumps({"id": index, "expects": {"kind": "grade"}}))
                request.with_suffix(".reply.txt").write_text(json.dumps({"questions": questions}))
                return graded_quizzes(Path(folder))

            pending = {"id": "q1", "readUnsure": True, "readAs": "47"}
            self.assertEqual(submit(1, [pending]), [])
            first = submit(2, [pending, {"id": "q2", "verdict": "incorrect"}])[0]
            self.assertEqual(list(first["first"]), ["q2"])
            graded = submit(3, [{"id": "q1", "verdict": "correct"}, {"id": "q2", "verdict": "correct"}])[0]
            self.assertEqual(graded["first"]["q1"]["verdict"], "correct")
            self.assertEqual(graded["later_right"], {"q2"})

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
