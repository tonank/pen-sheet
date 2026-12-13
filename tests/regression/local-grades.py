"""Exercise the same validation used by serve_quiz.py reply."""
import base64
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
            def submit(index, questions, correction=False):
                request = inbox / f"request-{index}.json"
                request.write_text(json.dumps({"id": index, "expects": {"kind": "grade", "acceptsUnscored": True}}))
                if correction:
                    request.with_suffix(".md").write_text("The student says you misread their handwriting in this field.")
                request.with_suffix(".reply.txt").write_text(json.dumps({"questions": questions}))
                return graded_quizzes(Path(folder))

            pending = {"id": "q1", "readUnsure": True, "readAs": "47"}
            self.assertEqual(submit(1, [pending]), [])
            first = submit(2, [pending, {"id": "q2", "verdict": "incorrect"}])[0]
            self.assertEqual(list(first["first"]), ["q2"])
            graded = submit(3, [{"id": "q1", "verdict": "correct"}, {"id": "q2", "verdict": "correct"}])[0]
            self.assertEqual(graded["first"]["q1"]["verdict"], "correct")
            self.assertEqual(graded["later_right"], {"q2"})
            # Withdrawing q1's only score leaves q2's first and later tries intact.
            withdrawn = submit(4, [pending], correction=True)[0]
            self.assertEqual(list(withdrawn["first"]), ["q2"])
            self.assertEqual(withdrawn["later_right"], {"q2"})
            # A correction to q2's second try must preserve its first mistake.
            retry = submit(5, [{"id": "q2", "readAs": "[?]"}], correction=True)[0]
            self.assertEqual(retry["first"]["q2"]["verdict"], "incorrect")
            self.assertEqual(retry["later_right"], set())
            self.assertEqual(submit(6, [{"id": "q1", "verdict": "incorrect"}], correction=True)[0]["first"]["q1"]["verdict"], "incorrect")
            self.assertEqual(submit(7, [pending], correction=True)[0]["first"], retry["first"])
            self.assertEqual(submit(8, [pending], correction=True)[0]["first"], retry["first"])
            self.assertEqual(submit(9, [{"id": "q1", "verdict": "correct"}])[0]["first"]["q1"]["verdict"], "correct")
            submit(10, [{"id": "q3", "verdict": "incorrect"}])
            retracted = submit(11, [{**pending, "id": "q3"}], correction=True)[0]
            self.assertNotIn("q3", retracted["first"])

    def test_uncertain(self):
        self.assertEqual(self.problems(readAs="47", readUnsure=True), [])
        self.assertEqual(self.problems(readAs="4[?]"), [])
        self.assertTrue(self.problems(readUnsure=True))
        self.assertTrue(self.problems(readAs="4[?]", verdict="banana"))
        self.assertTrue(self.problems(readAs="4[?]", verdict=None))

    def test_correction_keeps_original_date(self):
        with tempfile.TemporaryDirectory() as folder:
            inbox = Path(folder) / "sheet.inbox"
            inbox.mkdir()
            for index in (1, 2):
                request = inbox / f"request-{index}.json"
                request.write_text(json.dumps({"id": index, "created": 86400 * index, "expects": {"kind": "grade"}}))
                if index == 2:
                    request.with_suffix(".md").write_text("The student says you misread their handwriting.")
                grade = {"id": "q1", "verdict": "correct" if index == 2 else "incorrect"}
                request.with_suffix(".reply.txt").write_text(json.dumps({"questions": [grade]}))
            quiz = graded_quizzes(Path(folder))[0]
            self.assertEqual(quiz["at"], 86400)
            self.assertEqual(quiz["first"]["q1"]["verdict"], "correct")

    def test_history_after_server_rollback(self):
        with tempfile.TemporaryDirectory() as folder:
            inbox = Path(folder) / "sheet.inbox"
            inbox.mkdir()
            request = inbox / "request-1.json"
            request.write_text(json.dumps({"id": 1, "expects": {"kind": "grade"}}))
            grade = {"id": "q1", "readUnsure": True, "verdict": "incorrect"}
            request.with_suffix(".reply.txt").write_text(json.dumps({"questions": [grade]}))
            # Old generated quizzes still count supplied verdicts.
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"], grade)
            request.with_suffix(".md").write_text("In JSON set readUnsure to true on that question and omit its verdict, points and marks.")
            self.assertEqual(graded_quizzes(Path(folder)), [])

    def test_restored_review_targets_original_request(self):
        with tempfile.TemporaryDirectory() as folder:
            page = Path(folder) / "sheet.html"
            page.write_text("quiz")
            directory = Path(folder) / "sheet.inbox"
            directory.mkdir()
            inbox = Inbox(directory, page, None)

            def submit(text, verdict, ink="first", **extra):
                expects = {"kind": "grade", "acceptsUnscored": True, "questions": [{"id": "q1", "images": ["q1"]}], **extra}
                png = base64.b64encode(b"\x89PNG\r\n\x1a\n" + ink.encode()).decode()
                rid = inbox.add([{"type": "text", "text": text}, {"type": "image", "source": {"data": png}}], expects=expects)
                grade = {"id": "q1", "verdict": verdict}
                (directory / f"request-{rid}.reply.txt").write_text(json.dumps({"questions": [grade]}))
                return inbox.requests[rid]["historyId"]

            first = submit("first answer", "incorrect")
            second = submit("second answer", "correct", "second")
            self.assertNotEqual(first, second)
            self.assertEqual(submit("first answer", "incorrect"), first)
            submit("you misread their handwriting", "correct", corrects=first)
            quiz = graded_quizzes(Path(folder))[0]
            self.assertEqual(quiz["first"]["q1"]["verdict"], "correct")
            self.assertEqual(quiz["later_right"], {"q1"})
            submit("you misread their handwriting", "incorrect", corrects="f" * 32)
            self.assertEqual(graded_quizzes(Path(folder))[0], quiz)
            submit("changed work", "incorrect", "different", corrects=second)
            self.assertEqual(graded_quizzes(Path(folder))[0], quiz)
            submit("restored legacy review", "incorrect", corrects="")
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "incorrect")
            submit("another copy", "correct")
            submit("ambiguous legacy review", "correct", corrects="")
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "incorrect")

    def test_quoted_text_is_not_a_correction(self):
        with tempfile.TemporaryDirectory() as folder:
            inbox = Path(folder) / "sheet.inbox"
            inbox.mkdir()
            for index in (1, 2):
                request = inbox / f"request-{index}.json"
                request.write_text(json.dumps({"id": index, "expects": {"kind": "grade", "acceptsUnscored": True}}))
                grade = {"verdict": "incorrect"} if index == 1 else {"readUnsure": True}
                request.with_suffix(".reply.txt").write_text(json.dumps({"questions": [{"id": "q1", **grade}]}))
                request.with_suffix(".md").write_text('Typed: «The student says you misread their handwriting in this field.»', encoding="utf-8")
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "incorrect")

    def test_certain(self):
        self.assertTrue(self.problems(readAs="47"))
        self.assertTrue(self.problems(readAs="4[?]", readUnsure=False))
        self.assertEqual(self.problems(readAs="47", verdict="correct"), [])


if __name__ == "__main__":
    unittest.main()
