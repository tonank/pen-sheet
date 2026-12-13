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
                expects = {"kind": "grade"} if correction else {"kind": "grade", "acceptsUnscored": True}
                request.write_text(json.dumps({"id": index, "expects": expects}))
                if correction:
                    request.with_suffix(".md").write_text(
                        "In JSON set readUnsure to true on that question and omit its verdict, points and marks.\n"
                        "The student says you misread their handwriting in this field."
                    )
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

            def png_bytes(tag):
                return b"\x89PNG\r\n\x1a\n" + tag.encode()

            def submit(text, verdict, ink="first", **extra):
                expects = {"kind": "grade", "acceptsUnscored": True, "questions": [{"id": "q1", "images": ["q1"]}], **extra}
                png = base64.b64encode(png_bytes(ink)).decode()
                rid = inbox.add([{"type": "text", "text": text}, {"type": "image", "source": {"data": png}}], expects=expects)
                grade = {"id": "q1", "verdict": verdict}
                (directory / f"request-{rid}.reply.txt").write_text(json.dumps({"questions": [grade]}))
                return rid, inbox.requests[rid]["historyId"]

            first_rid, first = submit("first answer", "incorrect", "first-no-fig")
            # An unlinked backup (corrects="") with different ink must keep its own image and leave history intact.
            other_rid, _ = submit("unrelated backup recheck", "partial", "different-backup", corrects="")
            self.assertEqual(Path(inbox.requests[other_rid]["images"][0]).read_bytes(), png_bytes("different-backup"))
            self.assertIsNone(inbox.requests[other_rid].get("correctsRequest"))
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "incorrect")
            # An unlinked backup whose submitted image actually matches the sole attempt updates that attempt.
            sole_rid, _ = submit("sole legacy recheck", "partial", "first-no-fig", corrects="")
            self.assertIsNone(inbox.requests[sole_rid].get("correctsRequest"))
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "partial")

            second_rid, second = submit("second answer", "correct", "second")
            self.assertNotEqual(first, second)
            self.assertEqual(submit("first answer", "incorrect", "first-no-fig")[1], first)
            # With an explicit historyId, even when the tablet sends a re-rendered PNG (e.g. figure loaded late
            # or substituted ink), the server reuses the original saved PNG from `first`.
            recheck_rid, _ = submit("you misread their handwriting", "correct", "first-with-fig", corrects=first)
            self.assertEqual(Path(inbox.requests[recheck_rid]["images"][0]).read_bytes(), png_bytes("first-no-fig"))
            self.assertEqual(inbox.requests[recheck_rid].get("correctsRequest"), first_rid)
            quiz = graded_quizzes(Path(folder))[0]
            self.assertEqual(quiz["first"]["q1"]["verdict"], "correct")
            self.assertEqual(quiz["later_right"], {"q1"})
            submit("you misread their handwriting", "incorrect", "first-no-fig", corrects="f" * 32)
            self.assertEqual(graded_quizzes(Path(folder))[0], quiz)
            # Once multiple attempts exist, a pre-upgrade backup without a historyId must not guess by PNG bytes.
            submit("ambiguous legacy review", "incorrect", "second", corrects="")
            self.assertEqual(graded_quizzes(Path(folder))[0], quiz)
            # Tampering with a saved correction image on disk so it no longer matches the target must be ignored.
            tampered_rid, _ = submit("tampered work", "incorrect", "second", corrects=second)
            Path(inbox.requests[tampered_rid]["images"][0]).write_bytes(png_bytes("different"))
            self.assertEqual(graded_quizzes(Path(folder))[0], quiz)

    def test_swapped_prompt_images_cannot_bind_correction(self):
        with tempfile.TemporaryDirectory() as folder:
            page = Path(folder) / "sheet.html"
            page.write_text("quiz")
            directory = Path(folder) / "sheet.inbox"
            directory.mkdir()
            inbox = Inbox(directory, page, None)

            def b64(tag):
                return base64.b64encode(b"\x89PNG\r\n\x1a\n" + tag.encode()).decode()

            two_q = {
                "kind": "grade",
                "acceptsUnscored": True,
                "questions": [{"id": "q1", "images": ["q1"]}, {"id": "q2", "images": ["q2"]}],
            }
            # 1) Misaligned original: expects says [q1, q2] while prompt swaps Image 1 under q2 and Image 2 under q1.
            misaligned_rid = inbox.add([
                {"type": "text", "text": '## Field "q2"\nHandwriting image "q2":'},
                {"type": "image", "source": {"data": b64("q2-ink")}},
                {"type": "text", "text": '## Field "q1"\nHandwriting image "q1":'},
                {"type": "image", "source": {"data": b64("q1-ink")}},
            ], expects=two_q)
            (directory / f"request-{misaligned_rid}.reply.txt").write_text(json.dumps({
                "questions": [{"id": "q1", "verdict": "incorrect"}, {"id": "q2", "verdict": "correct"}],
            }))
            misaligned_hid = inbox.requests[misaligned_rid]["historyId"]
            single_q1 = {"kind": "grade", "acceptsUnscored": True, "questions": [{"id": "q1", "images": ["q1"]}]}
            bad_single = inbox.add([
                {"type": "text", "text": '## Field "q1"\nHandwriting image "q1":'},
                {"type": "image", "source": {"data": b64("q1-ink")}},
            ], expects={**single_q1, "corrects": misaligned_hid})
            (directory / f"request-{bad_single}.reply.txt").write_text(json.dumps({
                "questions": [{"id": "q1", "verdict": "correct"}],
            }))
            self.assertIsNone(inbox.requests[bad_single].get("correctsRequest"))
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "incorrect")

            # 2) Aligned original with unmatched guillemets in field labels: must still align and bind.
            aligned_rid = inbox.add([
                {"type": "text", "text": '## Field "q1" (Write the opening quotation mark «)\nHandwriting image "q1":'},
                {"type": "image", "source": {"data": b64("q1-aligned")}},
                {"type": "text", "text": '## Field "q2" (Write the closing quotation mark »)\nHandwriting image "q2":'},
                {"type": "image", "source": {"data": b64("q2-aligned")}},
            ], expects=two_q)
            (directory / f"request-{aligned_rid}.reply.txt").write_text(json.dumps({
                "questions": [{"id": "q1", "verdict": "incorrect"}, {"id": "q2", "verdict": "correct"}],
            }))
            aligned_hid = inbox.requests[aligned_rid]["historyId"]
            # Multi-question correction scope is still rejected even against an aligned original.
            bad_multi = inbox.add([
                {"type": "text", "text": '## Field "q1"\nHandwriting image "q1":'},
                {"type": "image", "source": {"data": b64("q1-aligned")}},
                {"type": "text", "text": '## Field "q2"\nHandwriting image "q2":'},
                {"type": "image", "source": {"data": b64("q2-aligned")}},
            ], expects={**two_q, "corrects": aligned_hid})
            (directory / f"request-{bad_multi}.reply.txt").write_text(json.dumps({
                "questions": [{"id": "q1", "verdict": "correct"}, {"id": "q2", "verdict": "correct"}],
            }))
            self.assertIsNone(inbox.requests[bad_multi].get("correctsRequest"))
            self.assertEqual(graded_quizzes(Path(folder))[0]["later_right"], {"q2"})
            # Single-question correction against the aligned original binds, reuses q1-aligned, and updates later_right.
            good_single = inbox.add([
                {"type": "text", "text": '## Field "q1" (Write the opening quotation mark «)\nHandwriting image "q1":'},
                {"type": "image", "source": {"data": b64("q1-re-rendered")}},
            ], expects={**single_q1, "corrects": aligned_hid})
            (directory / f"request-{good_single}.reply.txt").write_text(json.dumps({
                "questions": [{"id": "q1", "verdict": "correct"}],
            }))
            self.assertEqual(inbox.requests[good_single].get("correctsRequest"), aligned_rid)
            self.assertEqual(Path(inbox.requests[good_single]["images"][0]).read_bytes(), b"\x89PNG\r\n\x1a\nq1-aligned")
            self.assertEqual(graded_quizzes(Path(folder))[0]["later_right"], {"q1", "q2"})

    def test_legacy_restored_first_review_still_updates_first_try(self):
        with tempfile.TemporaryDirectory() as folder:
            inbox = Path(folder) / "sheet.inbox"
            inbox.mkdir()
            for index, ink, verdict, misread in (
                (1, b"\x89PNG\r\n\x1a\nfirst", "incorrect", False),
                (2, b"\x89PNG\r\n\x1a\nsecond", "correct", False),
                (3, b"\x89PNG\r\n\x1a\nfirst", "correct", True),
            ):
                img = inbox / f"request-{index}-image-1.png"
                img.write_bytes(ink)
                req = inbox / f"request-{index}.json"
                req.write_text(json.dumps({
                    "id": index,
                    "created": 100 * index,
                    "images": [str(img)],
                    "expects": {"kind": "grade", "questions": [{"id": "q1", "images": ["q1"]}]},
                }))
                prompt = "The student says you misread their handwriting in this field.\n" if misread else ""
                req.with_suffix(".md").write_text(f'{prompt}## Field "q1"\n[Image 1: {img.name}]')
                req.with_suffix(".reply.txt").write_text(json.dumps({"questions": [{"id": "q1", "verdict": verdict}]}))
            quiz = graded_quizzes(Path(folder))[0]
            self.assertEqual(quiz["first"]["q1"]["verdict"], "correct")
            self.assertEqual(quiz["later_right"], {"q1"})

    def test_quoted_or_current_untargeted_text_is_not_a_correction(self):
        with tempfile.TemporaryDirectory() as folder:
            inbox = Path(folder) / "sheet.inbox"
            inbox.mkdir()
            for index in (1, 2, 3):
                request = inbox / f"request-{index}.json"
                expects = {"kind": "grade"} if index == 2 else {"kind": "grade", "acceptsUnscored": True}
                request.write_text(json.dumps({"id": index, "expects": expects}))
                grade = {"verdict": "incorrect"} if index == 1 else {"readUnsure": True}
                request.with_suffix(".reply.txt").write_text(json.dumps({"questions": [{"id": "q1", **grade}]}))
                text = (
                    'Typed: «The student says you misread their handwriting in this field.»'
                    if index == 2 else
                    'The student says you misread their handwriting in this field.'
                )
                request.with_suffix(".md").write_text(text, encoding="utf-8")
            self.assertEqual(graded_quizzes(Path(folder))[0]["first"]["q1"]["verdict"], "incorrect")

    def test_certain(self):
        self.assertTrue(self.problems(readAs="47"))
        self.assertTrue(self.problems(readAs="4[?]", readUnsure=False))
        self.assertEqual(self.problems(readAs="47", verdict="correct"), [])


if __name__ == "__main__":
    unittest.main()
