# Quiz spec reference

`scripts/build_quiz.py` turns this JSON into the quiz page. Only `title` and each question's `prompt` are required.

## Contents
- Top level
- Question fields
- Text and math formatting
- Figures
- The page's own words (`labels`)
- Examples (math working, young learner, language practice)

## Top level

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | Shown as the heading and on the answer sheet. |
| `instructions` | string | Shown above the questions. Keep it to one or two sentences. |
| `askConfidence` | bool | Adds "How sure are you? Guessing / Unsure / Sure" to each question. Confident mistakes are the ones feedback corrects best, so turn this on for practice quizzes. |
| `pretest` | bool | A warm-up before the topic is taught. The page says wrong answers are expected, hides points and the score, and the in-page grader gives the correct answer for every question. Trying first improves learning from the lesson that follows. |
| `checklist` | list | 2 to 6 success criteria the student ticks before handing in, e.g. `["I showed my working", "I wrote the units"]`. The ticks go to Claude with the answers (and on the answer sheet); say where the student's check didn't match their work. |
| `readAloud` | bool | Default on: a 🔊 button reads each question and its options aloud (math in words), so young or struggling readers aren't held back by the reading. Set `false` when reading is what you're testing. Where the device has no voice for the language, the buttons are hidden rather than read in another accent. |
| `easyReading` | bool | Wider letter, word and line spacing from the start, for a student with dyslexia or who finds dense text hard. The page always has an *Aa Easier reading* button, and the student's own choice is remembered across quizzes. |
| `eInk` | bool | For an e-ink screen (Boox, reMarkable, Kindle Scribe, Supernote): only black on white, no animations or smooth scrolling, darker paper lines, and no pen preview, since all of those leave ghosts. The browsers on these tablets rarely say they're e-ink, so set it when you know. The page always has a *◐ E-ink screen* button, and the student's own choice is remembered across quizzes. |
| `hideScore` | bool | Comments only: the in-page grading shows verdicts and comments but no points or score. Students read feedback more closely and stay more motivated without a score next to it, low achievers most of all. Good for practice; leave it off when they want a mark. |
| `revealAnswers` | bool | After hand-in, auto-checks `choice`/`short` questions that have an `answer`, and shows model answers for `open` ones. Use it for self-study when the student wants to check themselves. A typed `short` answer must match `answer` or an `accept` form but for spacing and punctuation: accents count, and capitals count in a German quiz (`lang` `de`), where every noun has one. One that's right but for those is told to check them. When it's off (Claude grades), `answer`/`accept` are left out of the page, so peeking at the source gives nothing away, and the builder prints them as an answer key. |
| `aiTutor` | bool or `"auto"` | In a Claude artifact the page calls Claude itself: it grades on hand-in, hints on the student's work, draws red-pen marks and re-checks misreads. `"auto"` (default) turns it on when the page detects an artifact; `true` forces it (set it when you deliver an artifact); `false` keeps the paste flow only. Without an answer key in the page, the in-page grader works out the answers itself. |
| `aiModel` | string | Model for in-page calls. Use the one your artifact instructions name, if any. |
| `agentName` | string | What the page calls you ("Ask Codex for a hint", "paste it into the chat with ChatGPT"). Default "Claude". `serve_quiz.py --agent` overrides it. |
| `feedbackLang` | string | The language for comments and hints when it isn't the quiz's: in a German quiz for a Czech student, `"lang": "de", "feedbackLang": "cs"`. Example sentences and `correctAnswer` stay in the quiz's language, and read-aloud follows each. Without it, feedback is in `lang`. |
| `lang` | string | The quiz's language, e.g. `"es"`. Its text and answer boxes are marked with it (screen readers, the stylus handwriting-to-text keyboard), read-aloud uses a voice for it, and Claude grades and hints in it. The page's own buttons stay English. |
| `labels` | object | The page's own words in the student's language, when that isn't English: see *The page's own words* below. |

## Question fields

| Field | Applies to | Notes |
| --- | --- | --- |
| `prompt` | all | The question. Supports the formatting below. |
| `type` | all | `open` (default): free answer, handwritten and/or typed. `choice`: tap to choose. `short`: a one-line typed answer, e.g. a word or a number. |
| `id` | all | Optional stable id, as text (letters, digits, `-`, `_`): default `q1`, `q2`, … |
| `points` | all | Default 1. |
| `hint` | all | Revealed on tap. |
| `figureSvg` | all | Inline SVG drawing shown under the prompt (see Figures). |
| `drawOnFigure` | open | The student draws on `figureSvg` itself instead of on separate paper: the figure is the paper, and the answer image shows both. Pen input only. |
| `say` | all | Dictation: read aloud (🔊 Listen / 🐢 Slowly) and never shown. Put the instruction in `prompt`. If the device has no voice for the language, the page says so and the student can ask someone to read it, or tap to see the words. Served, `wait` tells you what the parent should install. |
| `sayLang` | all | Accent for `say`, e.g. `"en-GB"`, `"fr"`. Defaults to `lang`. |
| `explainSteps` | open, with `steps` | Numbers of shown steps (from 1) the student explains: the page puts "💬 Why does this step work? Write the rule:" and a small writing space under each. With it, `steps` needs no null, so a fully worked example can come first. |
| (one per question) | open | `steps`, `findMistake`, `compareSolutions`, `keyIdeas`, `teach`, `writeQuestion` and `draw` each bring their own layout and grading, so a question has at most one of them. |
| `compareSolutions` | open | Two worked solutions of the same problem side by side: `[{"name": "Ana", "steps": [...]}, {"name": "Ben", "steps": [...]}]` (`name` optional). Put what to compare in the prompt. The student writes their comparison below. |
| `findMistake` | open | Find the mistake: `{ "steps": [...], "wrongStep": 2 }`, another student's worked solution with one wrong step (counting from 1). The page shows the steps; the student says which one is wrong, why, and writes it correctly. `wrongStep` stays out of the page (unless `revealAnswers`) and is printed with the answer key; without it the page's Claude finds the mistake itself. Not with `drawOnFigure`. |
| `shuffle` | choice | Default on: the builder puts the options in a random order (and remaps `answer` and `optionMisconceptions`), since question writers put the right answer in predictable places. Options like "all of the above" or "A and B" keep their order. Set `false` to keep yours, e.g. for a scale. `--seed N` rebuilds the same order. |
| `askWhy` | choice | Two-tier: after picking, the student writes (or types) why in a small space under the options. The grader judges both: a right answer for a wrong reason is partial at most. |
| `optionMisconceptions` | choice | One entry per option: the misconception that wrong option is built on, or `null`, e.g. `[null, "adds the denominators", "multiplies instead"]`. Kept out of the page unless `revealAnswers` and printed with the answer key: grading a pasted sheet, use them to name the misconception; the in-page grader sees them only with `revealAnswers`. |
| `rubric` | open | 2 to 6 criteria for a full answer, shown to the student before they answer, e.g. `["Names the formula", "Shows the substitution", "Gives the units"]`. The grader ticks the ones met and gives points in proportion. Not with `keyIdeas`. |
| `writeQuestion` | open | The student makes up a test question about the topic and answers it; the grader judges whether it targets an important idea and answers it back. |
| `draw` | open, pen | Learn by drawing: the student draws their own picture or diagram of what the prompt describes, on a big blank page (the page says "Draw it", to label the parts and use arrows). List what the drawing should show in `rubric`: told what to include, drawers learn more. The grader judges accuracy, not neatness. Not with `drawOnFigure` (that one gives a figure to draw on) or `input: "keyboard"`. |
| `teach` | open | A teaching question: the page asks the student to explain it to a classmate who missed the lesson, with an example and a common mistake to avoid. The grader judges it as a lesson and asks back one question a confused classmate might ask. |
| `keyIdeas` | open | A brain dump ("Write down everything you remember about …"): 2 to 12 key ideas a full answer covers. Kept out of the page and printed with the answer key (unless `revealAnswers`). The page gets a big blank page for it, and the in-page grader ticks the ideas the student got (listing its own if these aren't in the page). |
| `steps` | open | A worked example: a list where a string is a step shown to the student and `null` is a step they write by hand, e.g. `["$3x + 5 = 20$", "$3x = 15$", null]`. Needs at least one `null`, unless `explainSteps` is set. |
| `input` | open | `pen` (default) = writing canvas; `keyboard` = text box; `both`. |
| `paper` | open | `ruled` (default) for words, `grid` for math and working, `blank` for drawing. |
| `space` | open | `small` (about 6 ruled lines), `medium` (default, about 11), `large` (about 18, a page of working). The student can always add more. |
| `options` | choice | 2–10 strings. |
| `multiple` | choice | Allow several answers. |
| `answer` | choice, short, open | choice: option index or list of indexes, counting from 0. short: the expected text (with `revealAnswers`, matching ignores spacing and punctuation; accents count, and capitals in a German quiz). open: a model answer shown after hand-in when `revealAnswers` is on. |
| `accept` | short | Other accepted spellings or forms, e.g. `["0.5", ".5", "1/2"]`, or an answer without its accents where that's fine. |

## Text and math formatting

Prompts, options, hints and answers support `**bold**`, `*italic*`, `` `code` ``, line breaks, `$inline math$` and `$$display math$$`. For a literal dollar sign (prices), write `\$`, which is `"\\$"` inside JSON: `"A ticket costs \\$12."`.

The page renders math itself because artifacts can't load KaTeX. It covers school math: `\frac{a}{b}`, `x^2`, `x^{n+1}`, `a_1`, `\sqrt{x}`, `\text{cm}`, and symbols such as `\times \div \cdot \pm \le \ge \ne \approx \pi \theta \alpha \infty \degree \angle \to \sum \int`. It doesn't do matrices, `\begin{...}` environments or other heavy layout. For those, describe the structure in words or draw it as a figure.

## Figures

`figureSvg` takes a complete `<svg xmlns="http://www.w3.org/2000/svg" viewBox="...">…</svg>` string. It's shown as an image, so scripts in it never run. Keep it simple and labelled: shapes, number lines, axes, a triangle with side lengths. Use a `viewBox` and no fixed width, so it scales on the tablet.

With `drawOnFigure`, leave room in the figure for the student's work (labels, points, the missing side), and keep strokes thin and light, so their ink stands out (black with `eInk`, where light greys wash out). A wide figure (e.g. `viewBox="0 0 400 160"` for a number line) leaves more room to write than a tall one.

## The page's own words (`labels`)

The page's buttons and messages are in English. For a student who reads another language better (a Czech student in a German quiz, say), give `labels` with any of the words below in their language, the one in `feedbackLang`. You write them, as you write the feedback; any you leave out stay English. Keep each `{placeholder}` the English has (the builder refuses one it doesn't have), and pick forms that fit any number, such as an abbreviation for points. Keep the toolbar's words short (`pen`, `eraser`, `space`, `clear`, `fingerDraws`, `fingerScrolls`): they share a row, and on a phone long ones take half the screen. With `labels`, the page is marked as being in the student's language, so `lang` is needed too (the builder asks for it): the quiz's own text is marked with that. Spoken feedback (*Read it to me*) keeps its few English words.

```json
"labels": {
  "question": "Otázka {n} z {total}",
  "points": "{points} b.",
  "showHint": "Ukázat nápovědu",
  "askHint": "🙋 Nevíš si rady? Nápověda od: {who}",
  "handIn": "Odevzdat",
  "saveCopy": "Uložit PDF",
  "copyPreparing": "Připravuji PDF…",
  "copyNote": "Uloženo jedno PDF ({file}) se všemi otázkami, odpověďmi i instrukcemi ke kontrole. Můžeš ho nahrát do libovolného AI chatu nebo si ho nechat jako zálohu. Tím práci neodevzdáš.",
  "copyFailed": "PDF se nepodařilo vytvořit. Odpovědi jsou stále tady. Zkus to znovu nebo práci před zavřením odevzdej.",
  "doneGraded": "Hotovo? Odevzdej a {who} ti práci hned zkontroluje.",
  "reading": "{who} čte tvoje odpovědi…",
  "correct": "✓ Správně",
  "partial": "◐ Částečně",
  "incorrect": "✗ Ještě ne",
  "blank": "– Bez odpovědi",
  "readAs": "Tvoje odpověď, jak jsem ji přečetl: ",
  "notWhatIWrote": "Napsal(a) jsem něco jiného",
  "explainFix": "✍️ Vysvětli opravu"
}
```

| Key | English |
| --- | --- |
| `question` | Question {n} of {total} |
| `points` | {points} points |
| `done` | ✓ Done |
| `showHint` | Show hint |
| `askHint` | 🙋 Stuck? Ask {who} for a hint |
| `askHintAgain` | 🙋 Still stuck? Another hint |
| `hintCopyFailed` | Your work could not be prepared for a hint. Your answers are still here. Try again. |
| `readQuestion` | 🔊 Read the question |
| `moreSpace` | + More space |
| `undo` | Undo |
| `redo` | Redo |
| `clear` | Clear |
| `clearAsk` | Erase this whole answer? |
| `howSure` | How sure are you? |
| `guess` | 🤔 Guessing |
| `unsure` | 😐 Unsure |
| `sure` | 😀 Sure |
| `crossTip` | Sure one is wrong? Tap ✕ to cross it out. |
| `stylus` | Stylus detected: the pen writes, fingers scroll. |
| `checkWork` | Before you hand in, check your work: |
| `doneGraded` | Done? Hand in and {who} checks your answers right here. |
| `donePaste` | Done? Hand in to get feedback from {who}. |
| `handIn` | Hand in |
| `handInFailed` | Your work could not be prepared for hand-in. Your answers are still here: keep working or try handing in again. |
| `saveCopy` | Save PDF |
| `copyPreparing` | Making your PDF… |
| `copyNote` | Saved one PDF ({file}) with all questions, your answers, and checking instructions. Upload it to any AI chat or keep it outside this browser. This does not hand in your work. |
| `copyFailed` | The PDF could not be made. Your answers are still here. Try again or hand in before closing. |
| `blankAsk` | {n} question(s) are blank. Hand in anyway? |
| `keepWorking` | ← Keep working |
| `reading` | {who} is reading your answers… |
| `gradingPrepareFailed` | Your handwriting could not be prepared for grading. Your work is still here. Try again, or use the answer sheet below. |
| `away` | {who} isn't answering right now. Your work is safe: leave this page open. Ask whoever made this quiz to tell {who} “check the quiz”. |
| `correct` | ✓ Correct |
| `partial` | ◐ Partly right |
| `incorrect` | ✗ Not yet |
| `blank` | – Not answered |
| `readAs` | I read your answer as:  |
| `readUnsure` | Your writing was hard to read here. Please check: I read it as  |
| `noReading` | {who} didn't say what it read here.  |
| `notWhatIWrote` | That's not what I wrote |
| `whatDidYouWrite` | What did you write? |
| `checkAgain` | Check again |
| `lookingAgain` | {who} is looking again… |
| `recheckFailed` | Your correction could not be checked. Your text is still here: edit it or try again. |
| `explainFix` | ✍️ Explain the fix |
| `explainPrompt` | In your own words: what went wrong, and why does the right answer work? |
| `checkExplanation` | Check my explanation |
| `explainChecking` | {who} is reading your explanation… |
| `explainFailed` | Your explanation could not be checked. Your writing is still here: edit it or try again. Keep this page open to keep this draft. |
| `cancel` | Cancel |
| `feedbackFirst` | Your feedback is under each answer above. Read it first; your score comes after ({n} of {total} read). |
| `showScore` | Show my score anyway |
| `retryOne` | ↻ Try the one you missed again |
| `retryMany` | ↻ Try the {n} you missed again |
| `savedHere` | ✓ Saved in this browser |
| `savedWithQuiz` | ✓ Saved with this quiz |
| `unsaved` | ⚠ This page can't keep your work here: hand in before you close it. |
| `pen` | ✎ Pen |
| `eraser` | ⌫ Eraser |
| `space` | ↕ Space |
| `clearTitle` | Clear this answer |
| `fingerDraws` | ☝ Finger draws |
| `fingerScrolls` | ☝ Finger scrolls |
| `scribbled` | Scribbled out {n} stroke(s). Undo brings them back. |
| `straightened` | Straightened! Keep holding to move the line's end, then lift. |
| `easierReading` | Aa Easier reading |
| `eInkScreen` | ◐ E-ink screen |
| `loading` | Loading your saved work… |
| `typeOrWrite` | Type your answer, or write on it with your stylus |
| `typeOptional` | Optional: type (part of) your answer |
| `yourAnswer` | Your answer |
| `listen` | 🔊 Listen |
| `slowly` | 🐢 Slowly |
| `selectAll` | Select all that apply. |
| `crossOutTitle` | Cross it out: it's wrong |
| `haveAGo` | Have a go first: write what you know, or a first step, even if you're not sure. Hints help much more with your own work to look at.\n\nAsk for a hint anyway? |
| `warmUp` | 🧪 Warm-up: have a go first |
| `warmUpWhy` | You haven't learned this yet, and that's the point: trying first helps the lesson stick. Guesses and wrong answers are fine, and there's no score. |
| `warmUpDone` | Warm-up done |
| `handedIn` | Handed in |
| `pasteInstead` | Or paste the answer sheet into the chat |
| `tryAgain` | Try again |
| `yourFeedback` | Your feedback |
| `readAll` | You've read the feedback on every answer. |
| `seeScore` | See my score |
| `firstTry` | First try: {score} / {total} |
| `allRightNow` | 🎉 Every question right now. Well done for sticking with it! |
| `lastTry` | Last try's feedback |
| `answer` | Answer:  |
| `nextTime` | 👉 Next time:  |
| `readItToMe` | 🔊 Read it to me |
| `rubricAnswer` | Your answer has {n} of the {total} things a full answer has: |
| `rubricDrawing` | Your drawing shows {n} of the {total} things it should: |
| `criterionMet` | Done |
| `notYet` | Not yet |
| `remembered` | You remembered {n} of {total} key ideas: |
| `ideaRemembered` | Remembered |
| `recallLater` | Later today, try writing the ones without a tick from memory: recalling them makes them stick far better than rereading. |
| `explainWhy` | Putting the mistake in your own words is one of the best ways to make the fix stick. |
| `explainStarter` | Try: “My mistake was … The right way is … because …” |
| `orTypeIt` | Or type it here |
| `explainFirst` | Write or type your explanation first. |
| `yourExplanation` | ✍️ Your explanation |
| `explainAgain` | ✍️ Explain it again |
| `explainAnother` | ✍️ Explain another way |
| `howItWent` | How sure you were vs. how it went |
| `sureMissOne` | You felt sure about one answer that wasn't right: that's the best one to look at again. |
| `sureMissMany` | You felt sure about {n} answers that weren't right: those are the best ones to look at again. |
| `compareWith` | Compare with: |
| `notQuite` | ✗ Not quite. Answer: |
| `almostCapitals` | ✗ Almost: check the capital letters. Answer: |
| `almostAccents` | ✗ Almost: check the accents. Answer: |
| `almostBoth` | ✗ Almost: check the capital letters and the accents. Answer: |

## Examples

### Math with working (grid paper)

```json
{
  "title": "Adding fractions",
  "instructions": "Show your working with the pen. Scribble over a mistake to erase it.",
  "askConfidence": true,
  "questions": [
    { "prompt": "Compute $\\frac{1}{2} + \\frac{1}{3}$.", "paper": "grid", "points": 2 },
    { "prompt": "Which is bigger: $\\frac{3}{4}$ or $\\frac{5}{8}$? Explain how you know.", "paper": "grid" },
    { "prompt": "Which fraction equals $\\frac{2}{4}$?", "type": "choice", "options": ["$\\frac{1}{4}$", "$\\frac{1}{2}$", "$\\frac{4}{2}$"] },
    { "prompt": "Shade $\\frac{3}{8}$ of a rectangle and label it.", "paper": "blank", "space": "large", "hint": "Split the rectangle into 8 equal parts first." }
  ]
}
```

### Drawing on a figure

```json
{
  "title": "Fractions on the number line",
  "questions": [
    {
      "prompt": "Mark $\\frac{3}{4}$ on the number line and label it.",
      "drawOnFigure": true,
      "figureSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 140\"><line x1=\"20\" y1=\"70\" x2=\"380\" y2=\"70\" stroke=\"#334155\" stroke-width=\"3\"/><line x1=\"20\" y1=\"58\" x2=\"20\" y2=\"82\" stroke=\"#334155\" stroke-width=\"3\"/><line x1=\"380\" y1=\"58\" x2=\"380\" y2=\"82\" stroke=\"#334155\" stroke-width=\"3\"/><text x=\"20\" y=\"108\" font-size=\"18\" text-anchor=\"middle\">0</text><text x=\"380\" y=\"108\" font-size=\"18\" text-anchor=\"middle\">1</text></svg>"
    }
  ]
}
```

### Worked examples that fade

Each question gives less of the solution, so the student takes over step by step.

```json
{
  "title": "Solving two-step equations",
  "aiTutor": true,
  "questions": [
    { "prompt": "Finish the solution of $3x + 5 = 20$.", "paper": "grid", "steps": ["$3x + 5 = 20$", "$3x = 20 - 5 = 15$", null] },
    { "prompt": "Finish the solution of $4x - 3 = 13$.", "paper": "grid", "steps": ["$4x - 3 = 13$", null, null] },
    { "prompt": "Solve $5x + 2 = 27$. Show each step.", "paper": "grid", "space": "small" }
  ]
}
```

### Young learner: spelling by hand

```json
{
  "title": "Spelling practice: animals",
  "lang": "en-GB",
  "instructions": "Write each word neatly with your pen.",
  "questions": [
    { "prompt": "Listen and write the word you hear.", "say": "giraffe", "space": "small" },
    { "prompt": "Write the word for this animal: 🐘", "space": "small" },
    { "prompt": "Write **giraffe** three times.", "space": "medium" },
    { "prompt": "Which word is spelled correctly?", "type": "choice", "options": ["elefant", "elephant", "elephent"], "answer": 1 }
  ]
}
```

### Language practice with self-check

```json
{
  "title": "Spanish: present tense",
  "lang": "es",
  "revealAnswers": true,
  "questions": [
    { "prompt": "yo ___ (hablar)", "type": "short", "answer": "hablo" },
    { "prompt": "nosotros ___ (comer)", "type": "short", "answer": "comemos" },
    { "prompt": "Write two sentences about your morning routine.", "input": "both", "answer": "e.g. *Me levanto a las siete. Desayuno pan con tomate.*" }
  ]
}
```
