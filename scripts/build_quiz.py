#!/usr/bin/env python3
"""Build a self-contained handwriting quiz page from a JSON spec.

    python build_quiz.py spec.json -o fractions-quiz.html
    cat spec.json | python build_quiz.py - -o quiz.html

The page inlines the pen engine and styles, so it works as a chat artifact
(which can't load outside scripts), as a downloaded file, or opened locally.
See references/quiz-spec.md for the spec format.
"""

import argparse
import html
import json
import random
import re
import sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"
TYPES = {"open", "choice", "short"}
INPUTS = {"pen", "keyboard", "both"}
PAPERS = {"ruled", "grid", "blank"}
SPACES = {"small", "medium", "large"}


class SpecError(ValueError):
    pass


ACTIVITIES = ("steps", "findMistake", "compareSolutions", "keyIdeas", "teach", "writeQuestion", "draw")


def is_lang(tag):
    """A BCP 47 language tag such as "es", "en-GB" or "zh-Hant" (as the server accepts)."""
    return isinstance(tag, str) and len(tag) <= 35 and re.fullmatch(r"[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,8})*", tag) is not None


def validate(spec):
    if not isinstance(spec, dict):
        raise SpecError("The spec must be a JSON object.")
    if not isinstance(spec.get("title"), str) or not spec["title"].strip():
        raise SpecError('"title" is required.')
    if spec.get("aiTutor", "auto") not in (True, False, "auto"):
        raise SpecError('"aiTutor" must be true, false or "auto".')
    for key in ("pretest", "hideScore", "askConfidence", "revealAnswers", "readAloud", "easyReading", "eInk"):
        if key in spec and not isinstance(spec[key], bool):
            raise SpecError(f'"{key}" must be true or false.')
    if "checklist" in spec:
        items = spec["checklist"]
        if not isinstance(items, list) or not 2 <= len(items) <= 6 or not all(isinstance(k, str) and k.strip() for k in items):
            raise SpecError('"checklist" must be a list of 2 to 6 short criteria.')
    if "lang" in spec and not is_lang(spec["lang"]):
        raise SpecError('"lang" must be a language tag such as "es" or "en-GB".')
    if "aiModel" in spec and not (isinstance(spec["aiModel"], str) and spec["aiModel"].strip()):
        raise SpecError('"aiModel" must be a model name.')
    if "feedbackLang" in spec and not is_lang(spec["feedbackLang"]):
        raise SpecError('"feedbackLang" must be a language tag such as "cs" or "en-GB".')
    if "agentName" in spec and not (isinstance(spec["agentName"], str) and 0 < len(spec["agentName"].strip()) <= 30):
        raise SpecError('"agentName" must be a short name such as "Codex" or "ChatGPT".')
    if "labels" in spec:
        check_labels(spec["labels"])
        if "lang" not in spec:
            raise SpecError('"labels" needs "lang", the quiz\'s own language: with labels the page is marked as the student\'s language, and the questions would be too.')
    questions = spec.get("questions")
    if not isinstance(questions, list) or not questions:
        raise SpecError('"questions" must be a non-empty list.')
    ids = set()
    for n, q in enumerate(questions, 1):
        where = f"Question {n}"
        if not isinstance(q, dict) or not isinstance(q.get("prompt"), str) or not q["prompt"].strip():
            raise SpecError(f'{where}: "prompt" is required.')
        qtype = q.setdefault("type", "open")
        if qtype not in TYPES:
            raise SpecError(f'{where}: "type" must be one of {sorted(TYPES)}.')
        qid = q.get("id", f"q{n}")
        # A string: the page looks grades up by id as text, so 1 and "1" would clash or go ungraded.
        if not isinstance(qid, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,32}", qid) or qid in ids:
            raise SpecError(f'{where}: "id" must be unique and use letters, digits, - or _.')
        ids.add(qid)
        for key, allowed in (("input", INPUTS), ("paper", PAPERS), ("space", SPACES)):
            if key in q and q[key] not in allowed:
                raise SpecError(f'{where}: "{key}" must be one of {sorted(allowed)}.')
        if "points" in q and not (isinstance(q["points"], (int, float)) and not isinstance(q["points"], bool) and q["points"] >= 0):
            raise SpecError(f'{where}: "points" must be a non-negative number.')
        if qtype == "choice":
            options = q.get("options")
            if not isinstance(options, list) or len(options) < 2 or len(options) > 10:
                raise SpecError(f'{where}: a choice question needs 2 to 10 "options".')
            if not all(isinstance(o, (str, int, float)) and not isinstance(o, bool) and str(o).strip() for o in options):
                raise SpecError(f'{where}: each option must be text (or a number).')
            if "answer" in q:
                keys = q["answer"] if isinstance(q["answer"], list) else [q["answer"]]
                if not keys or not all(isinstance(k, int) and not isinstance(k, bool) and 0 <= k < len(options) for k in keys):
                    raise SpecError(f'{where}: "answer" must be option index(es), counting from 0.')
        if "shuffle" in q and not isinstance(q["shuffle"], bool):
            raise SpecError(f'{where}: "shuffle" must be true or false.')
        if "askWhy" in q and (not isinstance(q["askWhy"], bool) or (q["askWhy"] and qtype != "choice")):
            raise SpecError(f'{where}: "askWhy" is true or false, and only for "choice" questions.')
        if "optionMisconceptions" in q:
            labels = q["optionMisconceptions"]
            if qtype != "choice" or not isinstance(labels, list) or len(labels) != len(q["options"]):
                raise SpecError(f'{where}: "optionMisconceptions" needs a "choice" question and one entry per option.')
            if not all(m is None or (isinstance(m, str) and m.strip() and len(m) <= 120) for m in labels) or not any(labels):
                raise SpecError(f'{where}: each "optionMisconceptions" entry is a short label (up to 120 characters) or null, and at least one is a label.')
        # Each of these brings its own layout and grading, so a question has at most one.
        activities = [k for k in ACTIVITIES if q.get(k) not in (None, False)]
        if len(activities) > 1:
            raise SpecError(f'{where}: use one of {", ".join(ACTIVITIES)} per question (this one has {" and ".join(activities)}). Split it into separate questions.')
        if "say" in q and not (isinstance(q["say"], str) and q["say"].strip()):
            raise SpecError(f'{where}: "say" must be a non-empty string.')
        if "sayLang" in q and not is_lang(q["sayLang"]):
            raise SpecError(f'{where}: "sayLang" must be a language tag such as "en-GB" or "fr".')
        if q.get("drawOnFigure"):
            if not q.get("figureSvg"):
                raise SpecError(f'{where}: "drawOnFigure" needs a "figureSvg" to draw on.')
            if qtype != "open" or q.get("input") == "keyboard" or "steps" in q:
                raise SpecError(f'{where}: "drawOnFigure" works with handwritten "open" questions (not steps or keyboard).')
        if "steps" in q:
            steps = q["steps"]
            if qtype != "open":
                raise SpecError(f'{where}: "steps" only works with "open" questions.')
            if not isinstance(steps, list) or not 2 <= len(steps) <= 12:
                raise SpecError(f'{where}: "steps" must be a list of 2 to 12 steps.')
            if not all(s is None or (isinstance(s, str) and s.strip()) for s in steps):
                raise SpecError(f'{where}: each step is a string (shown) or null (the student writes it).')
            explain = q.get("explainSteps")
            if explain is not None and (
                not isinstance(explain, list)
                or not 1 <= len(explain) <= 6
                or not all(isinstance(k, int) and not isinstance(k, bool) and 1 <= k <= len(steps) and steps[k - 1] is not None for k in explain)
            ):
                raise SpecError(f'{where}: "explainSteps" lists shown steps by number (from 1), up to 6 of them.')
            if None not in steps and not explain:
                raise SpecError(f'{where}: "steps" needs at least one null step for the student to write, or "explainSteps".')
        elif "explainSteps" in q:
            raise SpecError(f'{where}: "explainSteps" goes with a worked example ("steps").')
        if "compareSolutions" in q:
            sols = q["compareSolutions"]
            if qtype != "open" or q.get("drawOnFigure"):
                raise SpecError(f'{where}: "compareSolutions" is for "open" questions (not "drawOnFigure").')
            def good(sol):
                steps = sol.get("steps") if isinstance(sol, dict) else None
                name = sol.get("name") if isinstance(sol, dict) else None
                return (
                    isinstance(steps, list) and 1 <= len(steps) <= 12
                    and all(isinstance(s, str) and s.strip() and len(s) <= 1000 for s in steps)
                    and (name is None or (isinstance(name, str) and name.strip() and len(name) <= 40))
                )
            if not isinstance(sols, list) or len(sols) != 2 or not all(good(s) for s in sols):
                raise SpecError(f'{where}: "compareSolutions" must be two solutions, each {{"steps": [...]}} (1 to 12 steps) with an optional "name".')
        if "findMistake" in q:
            fm = q["findMistake"]
            if qtype != "open" or q.get("drawOnFigure"):
                raise SpecError(f'{where}: "findMistake" is for "open" questions (not "drawOnFigure").')
            fsteps = fm.get("steps") if isinstance(fm, dict) else None
            if not isinstance(fsteps, list) or not 2 <= len(fsteps) <= 12 or not all(isinstance(s, str) and s.strip() and len(s) <= 1000 for s in fsteps):
                raise SpecError(f'{where}: "findMistake" needs "steps": a list of 2 to 12 steps, each up to 1000 characters.')
            wrong = fm.get("wrongStep")
            if not (isinstance(wrong, int) and not isinstance(wrong, bool) and 1 <= wrong <= len(fsteps)):
                raise SpecError(f'{where}: "findMistake" needs "wrongStep": the number of the wrong step, from 1 to {len(fsteps)}.')
        if "writeQuestion" in q and (not isinstance(q["writeQuestion"], bool) or (q["writeQuestion"] and qtype != "open")):
            raise SpecError(f'{where}: "writeQuestion" is true or false, and only for "open" questions.')
        if "teach" in q and (not isinstance(q["teach"], bool) or (q["teach"] and qtype != "open")):
            raise SpecError(f'{where}: "teach" is true or false, and only for "open" questions.')
        if "draw" in q and (
            not isinstance(q["draw"], bool) or (q["draw"] and (qtype != "open" or q.get("input") == "keyboard" or q.get("drawOnFigure")))
        ):
            raise SpecError(f'{where}: "draw" is true or false, for handwritten "open" questions on a blank page (to draw on a figure, use "drawOnFigure").')
        if "rubric" in q:
            crit = q["rubric"]
            if qtype != "open" or "keyIdeas" in q:
                raise SpecError(f'{where}: "rubric" is for "open" questions (not brain dumps).')
            if not isinstance(crit, list) or not 2 <= len(crit) <= 6 or not all(isinstance(c, str) and c.strip() and len(c) <= 160 for c in crit):
                raise SpecError(f'{where}: "rubric" must be a list of 2 to 6 criteria, each up to 160 characters.')
        if "keyIdeas" in q:
            ideas = q["keyIdeas"]
            if qtype != "open":
                raise SpecError(f'{where}: "keyIdeas" only works with "open" questions.')
            if not isinstance(ideas, list) or not 2 <= len(ideas) <= 12 or not all(isinstance(k, str) and k.strip() for k in ideas):
                raise SpecError(f'{where}: "keyIdeas" must be a list of 2 to 12 key ideas.')
        if qtype == "short" and "accept" in q and not (isinstance(q["accept"], list) and all(isinstance(a, (str, int, float)) and not isinstance(a, bool) for a in q["accept"])):
            raise SpecError(f'{where}: "accept" must be a list of alternative answers.')
        if qtype == "short" and "answer" in q and not (isinstance(q["answer"], (str, int, float)) and not isinstance(q["answer"], bool) and str(q["answer"]).strip()):
            raise SpecError(f'{where}: a short question\'s "answer" is the expected text (or number).')
    return spec


def script_json(data):
    """JSON that is safe inside a <script> element."""
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    return text.replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def page_spec(spec):
    """What goes into the page: answer keys only when the student may see them."""
    if spec.get("revealAnswers"):
        return spec
    hidden = {"answer", "accept", "keyIdeas", "optionMisconceptions"}

    def shown(q):
        out = {k: v for k, v in q.items() if k not in hidden}
        if "keyIdeas" in q:
            out["recall"] = True  # a brain dump: the page's grader lists the key ideas itself
        if "findMistake" in q:
            out["findMistake"] = {"steps": q["findMistake"]["steps"]}  # the page's grader finds the mistake itself
        return out

    return {**spec, "questions": [shown(q) for q in spec["questions"]]}


def answer_key(spec):
    lines = []
    for n, q in enumerate(spec["questions"], 1):
        if "keyIdeas" in q:
            lines.append(f"  Q{n} key ideas: " + "; ".join(q["keyIdeas"]))
        if "findMistake" in q:
            lines.append(f"  Q{n} the mistake is in step {q['findMistake']['wrongStep']}")
        if "optionMisconceptions" in q:
            built = [f"{'ABCDEFGHIJ'[k]}) {m}" for k, m in enumerate(q["optionMisconceptions"]) if m]
            lines.append(f"  Q{n} options built on misconceptions: " + "; ".join(built))
        if "answer" not in q:
            continue
        answer = q["answer"]
        if q["type"] == "choice":
            keys = answer if isinstance(answer, list) else [answer]
            answer = ", ".join(f"{'ABCDEFGHIJ'[k]}) {q['options'][k]}" for k in keys)
        lines.append(f"  Q{n}: {answer}")
    return lines


# Options that only make sense in their written order: "all (of) the above", "both of these",
# or naming other options by letter ("Both A and B", "A, B and C"). Same rule as src/model.ts.
ORDER_WORDS = re.compile(r"\b(?:all|none|both|neither) of\b|\b(?:all|none|any) (?:of )?the above\b", re.I)
ORDER_LETTERS = re.compile(r"\b(?:[Bb]oth|[Nn]either|[Oo]nly|[Ee]ither)\s+\(?[A-J]\b|\(?\b[A-J]\)?\s*(?:,\s*\(?[A-J]\)?\s*)*(?:and|&|or|nor)\s*\(?[A-J]\b")


def order_bound(option):
    text = str(option)  # numbers are fine as options
    return bool(ORDER_WORDS.search(text) or ORDER_LETTERS.search(text))


def shuffle_options(spec, rng):
    """Put choice options in a random order, keeping answer keys and labels aligned.

    Question writers, people and language models alike, put the right answer in
    predictable places, and students learn them.
    """
    for q in spec["questions"]:
        if q["type"] != "choice" or q.get("shuffle") is False or any(order_bound(o) for o in q["options"]):
            continue
        order = list(range(len(q["options"])))
        rng.shuffle(order)
        new_place = {old: new for new, old in enumerate(order)}
        q["options"] = [q["options"][k] for k in order]
        if "answer" in q:
            q["answer"] = sorted(new_place[k] for k in q["answer"]) if isinstance(q["answer"], list) else new_place[q["answer"]]
        if "optionMisconceptions" in q:
            q["optionMisconceptions"] = [q["optionMisconceptions"][k] for k in order]


def check_labels(labels):
    """The page's own words in the student's language: known keys, and only the placeholders the English has."""
    words = json.loads((ASSETS / "quiz-words.json").read_text(encoding="utf-8"))
    if not isinstance(labels, dict) or not labels:
        raise SpecError("\"labels\" must be an object of the page's words in the student's language, such as {\"handIn\": \"Odevzdat\"}.")
    for key, text in labels.items():
        if key not in words:
            raise SpecError(f'"labels": no word "{key}". The keys are: {", ".join(words)}.')
        if not (isinstance(text, str) and 0 < len(text.strip()) <= 300):
            raise SpecError(f'"labels"."{key}" must be text, at most 300 characters.')
        extra = set(re.findall(r"\{(\w+)\}", text)) - set(re.findall(r"\{(\w+)\}", words[key]))
        if extra:
            name = sorted(extra)[0]
            raise SpecError(f'"labels"."{key}": {{{name}}} is never filled in here. The English is "{words[key]}".')


def build(spec, rng=None):
    validate(spec)
    shuffle_options(spec, rng or random.Random())
    css = (ASSETS / "quiz.css").read_text(encoding="utf-8")
    runtime = (ASSETS / "quiz-runtime.js").read_text(encoding="utf-8")
    title = html.escape(spec["title"])
    # The page's own words are English, or in the student's language (feedbackLang) where "labels" gives them;
    # the quiz's text is marked with its "lang" as it's drawn.
    page_lang = (spec.get("feedbackLang") or spec.get("lang") or "en") if spec.get("labels") else "en"
    return (
        "<!doctype html>\n"
        f'<html lang="{html.escape(page_lang)}">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"<title>{title}</title>\n<style>\n{css}</style>\n</head>\n<body>\n"
        '<main id="quiz"></main>\n'
        f'<script type="application/json" id="quiz-data">{script_json(page_spec(spec))}</script>\n'
        f"<script>\n{runtime}</script>\n</body>\n</html>\n"
    )


def main():
    # A Windows console's code page garbles most languages' letters in the summary and key, or fails on them.
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("spec", help="quiz spec JSON file, or - for stdin")
    parser.add_argument("-o", "--output", help="output HTML file (default: <title>.html)")
    parser.add_argument("--seed", type=int, help="seed for the option order, to build the same page again")
    args = parser.parse_args()

    raw = sys.stdin.read() if args.spec == "-" else Path(args.spec).read_text(encoding="utf-8")
    try:
        spec = json.loads(raw)
        page = build(spec, random.Random(args.seed) if args.seed is not None else None)
    except (json.JSONDecodeError, SpecError) as err:
        sys.exit(f"Invalid quiz spec: {err}")

    # A title in another script (e.g. "Дроби") leaves no letters to name the file after.
    out = Path(args.output or (re.sub(r"[^a-z0-9]+", "-", spec["title"].lower()).strip("-") or "quiz") + ".html")
    out.write_text(page, encoding="utf-8")
    kinds = {}
    for q in spec["questions"]:
        if q["type"] == "choice" and q.get("askWhy"):
            kind = "choice + why"
        elif q["type"] != "open":
            kind = q["type"]
        elif "steps" in q:
            kind = "worked example"
        elif q.get("drawOnFigure"):
            kind = "draw on figure"
        elif "keyIdeas" in q:
            kind = "brain dump"
        elif q.get("teach"):
            kind = "teach it"
        elif q.get("draw"):
            kind = "draw it"
        elif q.get("writeQuestion"):
            kind = "write a question"
        elif "findMistake" in q:
            kind = "find the mistake"
        elif "compareSolutions" in q:
            kind = "compare"
        else:
            kind = f"open/{q.get('input', 'pen')}"
        if "say" in q:
            kind += " (dictated)"
        kinds[kind] = kinds.get(kind, 0) + 1
    summary = ", ".join(f"{n} {k}" for k, n in kinds.items())
    print(f"Wrote {out} ({len(page) / 1024:.0f} KB): {len(spec['questions'])} question{'' if len(spec['questions']) == 1 else 's'} ({summary})")
    # Kept beside the page as well, for a session that picks the grading up later (the options were shuffled).
    key_file = out.with_name(out.stem + ".key.txt")
    key = answer_key(spec)
    if key and not spec.get("revealAnswers"):
        key_file.write_text("\n".join(key) + "\n", encoding="utf-8")
        print(f"Answer key (kept out of the page, and saved in {key_file}; use it when grading):")
        print("\n".join(key))
    elif key_file.exists():
        key_file.unlink()  # the key of an earlier quiz under this name


if __name__ == "__main__":
    main()
