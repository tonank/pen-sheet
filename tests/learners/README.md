# Trying a worksheet with simulated learners

Run `bun install` and `bun run build` first. The runner needs Chrome and
uses the same `CHROME_PATH` setting as the regression suite.

## Pick a mode

```sh
node tests/learners/run.mjs
node tests/learners/run.mjs --interactive --profile teen
node tests/learners/run.mjs --live --provider openai --profile primary --topic "sharing equally"
```

The default run makes no model calls. Four scripted cases check that the
browser can submit an answer and the report catches a false positive, a
false negative, an ambiguous question and a missed typing control.

Interactive mode prints a prompt and any local image paths. Provide the
prompt and images to your chosen model and paste one compact JSON reply
per turn. Use a fresh conversation for each role to keep the key private.
The worksheet grader expects a JSON object with a `questions` array.

Live mode makes five potentially billable calls per profile, 20 for all
four. Choose `openai`, `anthropic` or `gemini` and set the matching
`OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` in the environment.
Use `--model` to override the server default and `--reviewer` for a different
vision model at the same provider. Only use synthetic topics. The provider
receives generated content, worksheet screenshots and the answer image.

## What the run measures

| Profile | Assumed knowledge |
| --- | --- |
| `early` | Age 7, short sentences and addition or subtraction up to 20 |
| `primary` | Age 11, multiplication, division and simple fractions |
| `teen` | Age 15, percentages and linear equations |
| `adult` | Returning learner using budgets and rates, rusty algebra |

Omit `--profile` to try all four. Each gets a new one-question maths
worksheet with an integer answer. The author supplies the question and a
private key. A reviewer and a learner each read the full-screen screenshot
without seeing the key. The learner also identifies the typing control.
The driver uses the actual typing and hand-in controls, helping if the
learner missed the control. The grader gets the worksheet's real request.
A final turn compares the initial and graded screens and rates ease from
1 (stuck) to 5 (easy).

Find screenshots and `report.json` in the printed directory under
`tests/regression/out/learners/`. Compare the expected answer, learner
attempt, grade and comments for each flagged case. A grading mismatch
requires a clear question and agreement between reviewer and key.
Disputed keys, unclear wording, unscored work and learner complaints stay
separate. Findings are review leads. A model can share the author's
mistake, and simulated feedback cannot establish what real children find
easy. The driver types answers, so this test does not measure pen latency
or handwriting accuracy.

Invalid model replies and browser failures make the command fail. In live
and interactive modes a completed run can report concerns and still exit
successfully. Fixture mode also fails if it misses the seeded problems.
