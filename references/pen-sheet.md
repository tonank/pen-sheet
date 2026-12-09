# pen-sheet

Turn any topic into a **real handwritten learning sheet** — tuned for **Onyx Boox / e-ink tablets**, **iPad + Apple Pencil**, **Surface**, and desktop browsers, with **educational AI coaching** instead of sterile multiple-choice boxes.

Writing by hand reveals *how* a learner thinks. `pen-sheet` gives you three zero-dependency Web Components (`<pen-toolbar>`, `<pen-input>`, `<pen-submit>`) that handle pressure ink, palm rejection, scribble-to-erase, draw-on-SVG diagrams, native PDF/Notes export + re-upload, red-pen markup, and live Socratic coaching.

## 1. Design worksheets that genuinely teach

Before writing HTML, design prompts where **handwriting pays off**:
- **Show working & proofs** (`paper="grid"` or `"blank"`, `height="420"`–`600`): math derivations, algorithm traces, chemical equations, free-body diagrams.
- **Draw directly on a figure**: place an inline `<svg viewBox="...">` inside `<pen-input>` — students plot curves, label anatomy, trace trees/heaps, or fill in DP tables directly on the diagram.
- **High-leverage learning formats**:
  - *Find the mistake*: show a flawed solution built on a common misconception; ask the student to circle the wrong step, explain why it fails, and fix it.
  - *Faded worked examples*: show steps 1–2 and leave step 3 blank before giving a full problem.
  - *Compare two methods*: put two solutions side by side and ask when each wins.
  - *Teach a classmate*: "Explain *why* this works to someone who missed class."
  - *Brain dump*: a big blank canvas to write everything recalled from memory before reviewing.
- **Keep answer keys out of the HTML** — the source is visible to the student.

## 2. Write the worksheet HTML

```html
<!doctype html>
<html lang="en" class="hwq-eink">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Algorithms & Recurrences Practice</title>
</head>
<body>
  <pen-toolbar></pen-toolbar>
  <h1>Algorithms & Recurrences Practice</h1>

  <h2>1. Trace Merge Sort on [7, 2, 9, 4]</h2>
  <p>Draw the split-and-merge tree and state the time complexity.</p>
  <pen-input name="q1" label="Merge Sort trace" paper="grid" height="440"></pen-input>

  <h2>2. Fill in the DP table</h2>
  <p>Coins {1, 3, 4}: write the minimum coins for each target sum.</p>
  <pen-input name="q2" label="Coin Change DP table">
    <svg viewBox="0 0 640 160" xmlns="http://www.w3.org/2000/svg">
      <!-- Clean black-on-white diagram/table SVG -->
    </svg>
  </pen-input>

  <pen-submit>Hand in for coaching</pen-submit>
  <script src="https://cdn.jsdelivr.net/gh/tonank/pen-sheet@main/dist/pen-sheet.js"></script>
</body>
</html>
```

### Component attributes

- **`<pen-header>`** (optional zero-boilerplate exam cover strip):
  - Automatically renders the title (`title="..."` or `<title>`), `subtitle="..."`, live metadata chips (`3 questions`, `10 pts`, `⏱ 15 min`, plus `🔒 Exam mode` when `exam` is active), a **`↔ Full width`** expand toggle (`Alt+W`, or add `wide` on `<pen-header>` / `class="pen-wide"` on `<html>` to start full-width by default), a **`Full screen`** toggle (one question at a time for zero e-ink scroll ghosting), and an optional `student-name` input (persisted across reloads, automatically stamped into exported PDFs and Markdown Study Notes, never treated as a graded question). Also applies clean, low-specificity editorial page typography so you don't even need a `<style>` block.
- **`<pen-reference title="Formula Sheet">...</pen-reference>`** (optional exam reference / formula drawer):
  - Keeps formulas, theorems, constants, or grammar tables tucked inside a crisp slide-over drawer accessible on **every question (including Full screen)** via a `📐` button in `<pen-header>`, `⚙`, or `Alt+R`. Supports raw HTML or Markdown + `$math$`.
- **`<pen-toolbar>`**:
  - Compact horizontal top toolbar (docked into the top bar in full-screen task mode so writing boxes keep 100% of the page width) with live **Question Navigator** (`2/6` progress bar, total points, **proportional time budgets** like `4p · ~10m` when `timer` and `points` are set, flag & verdict indicators, and 1-tap `Next flagged / unanswered / to review →` jump), whisper-quiet top exam progress hairline, live **Exam Timer pill** (when `timer="N"` is set, auto-starts gently on the first pen stroke!), Pen (with live active ink color dot) / Eraser / Undo / Redo, and compact sectioned `⚙` menu (Writing: ink colors, nib sizes, paper switcher including **Ruled / Grid / Dots / Blank**, **`↕ Make room`** to drag existing handwriting downward and insert a missed step, **📝 Scratchpad**, Clear; Display: E-ink, Dark mode with semantic verdict accents, **Full screen**, **Aa Easy read**, Full width, Finger-scroll; Exam & Share: Timer, Download PDF, Copy for AI, **💾 Save work (PDF) / 📂 Open saved work**, **🖍 Teacher review** with click-to-place red-pen stamps + optional margin notes + clickable rubric checkboxes + student `.pen.json` loader, Grader setup).
  - `timer`: optional exam countdown in minutes (e.g. `<pen-toolbar timer="30">` pre-loads a 30:00 countdown that starts automatically on first writing; omit for an optional count-up stopwatch). Elapsed time (overall and per-question) is automatically captured on hand-in and shown in the post-exam scorecard and Study Notes.
  - `typing`: optional boolean attribute that opens the sheet with the typing tool picked, for students without a stylus (`<pen-toolbar typing>`). Everyone can switch tools either way.
  - `exam`: optional boolean attribute (on `<pen-toolbar>` or `<pen-submit>`) enabling formal **Exam Mode** — displays a `🔒 Exam mode` cover chip and automatically hides offline hints, self-check solutions, live AI nudges, Copy-for-AI, and Teacher review while keeping stylus tools, timer, `<pen-reference>` formula sheets, and Full screen active.
- **`<pen-input>`**:
  - `name` (required): stable id used for autosave, PDF box tagging, and grading.
  - `label`: human-readable title shown in the Question Navigator, Answer Sheets, Study Notes, and sent to the grader.
  - `points`: optional point weight (e.g. `points="4"` displays a crisp `4 pts` pill, sums into total exam points, renders `[4 pts]` + `Score: ___ / N` in exported PDFs, and scores earned points in the post-exam review bar).
  - `rubric`: optional grading criteria separated by `|` or `;` (e.g. `rubric="State base case | Prove inductive step | Conclude"`). Shown upfront as **interactive self-checkable checklist chips** (`☐` → `☑`) above the pad so students verify their own steps before handing in; student ticks are sent to the AI coach, and graded results tick (`✓`) met criteria!
  - `hint`: optional progressive hint hidden inside a collapsed **💡 Need a hint?** disclosure below the pad (supports Markdown + `$math$`, works 100% offline, hidden in print). Omit on closed-book exams.
  - `solution`: optional offline self-check model solution (use **ONLY** on self-study practice sheets, never on closed-book graded exams!). Renders a collapsed **📖 Check my answer** disclosure with `✓ Got it / ◐ Almost / ✗ Review again` self-rating chips that feed directly into the offline Self-Check Summary strip, Question Navigator, Study Notes, and `⚡ Practice weak spots` — 100% offline with zero API key.
  - `say` / `say-lang`: optional dictation phrase read aloud via **🔊 Listen** (Web Speech API, never shown in text — ideal for language listening & spelling drills).
  - `confidence`: boolean attribute (or set `confidence` on `<pen-submit>` to enable on all pads) adding quiet `Guess / Unsure / Sure` calibration chips below the pad. Sent to the grader to highlight **confident mistakes** (the highest-value learning moments) and surfaced in the post-exam review bar.
  - `placeholder`: optional custom empty-canvas prompt (defaults to `"Write here…"`).
  - `paper`: `"ruled"` (default), `"grid"`, `"dots"` (bullet/dot grid for math, notes, and sketches), or `"blank"`.
  - `height`: paper height in units (width is always `1000`; `360`–`550` is comfortable and auto-grows as you write near the bottom).
  - An inline `<svg viewBox="...">` inside `<pen-input>` becomes the drawable diagram background.
  - `problem`: a problem printed at the top of the writing space, so the student works directly under it as on a paper worksheet. It is part of the handwriting image the tutor grades, and it prints in Download PDF. On a narrow pad (a phone, a Boox, a half-width window) the paper starts just below the pad's corner buttons when they would cover the printed problem, so a long problem never runs under them. Plain text, no `$math$`: write `x^2`, `x^(n+1)`, `a_1`, `sqrt(16)`, `<=`, `>=`, `!=` and the pad prints `x²`, `xⁿ⁺¹`, `a₁`, `√(16)`, `≤`, `≥`, `≠`. An exponent of up to 4 digits, a subscript of up to 3 digits, or a single `n`, `x` or `i` prints raised or lowered. Anything longer, such as `v_init`, stays as typed.
  - `problem-layout`: how `problem` is printed. `"text"` (default) wraps it on the ruled lines. `"column"` stacks `347 + 285`, `502 − 178`, `27 × 34` or `12.5 + 3.75 + 8` with digits and decimal points in grid columns, a carry row and a rule. `"division"` draws the long-division bracket for `852 ÷ 4`. `"fraction"` stacks `3/4 + 1/6 =` or `2 1/3 − 5/6 =` over fraction bars, with whole numbers and signs level with the bars. A closing `= ?` prints as `=`. Input that is not number, sign, number (such as `3/4 + x`) prints as text. Use `paper="grid"` with column and division layouts.
  - `vary`: random values for this question, rolled once per attempt. Entries are separated by `;`: a range `a=2..9`, a stepped range `p=5..50 by 5`, a pick `who=Mia|Leo|Ana`, a value from earlier ones `c=a*b+3`, and a rule every roll keeps, such as `a != b`. Write `{a}`, `{a*b}` or `{round(a/b, 2)}` in the task text and in `problem`, `label`, `hint`, `solution`, `say`, `placeholder` and `rubric`. The values stay the same across reloads and in saved work. **`🧹 Fresh retake`** rolls new ones, and **`↻ Retry missed`** keeps them. Braces that name no `vary` value, such as `$rac{1}{2}$`, stay as written. Functions: `abs`, `round`, `floor`, `ceil`, `sqrt`, `min`, `max`, `gcd`, `lcm`.
  - Built-in corner actions: **`⚑` Flag for review** (persisted across reloads, surfaced in the Question Navigator, readiness pill, pre-submit exam guard, and post-exam `⚑ Flagged` filter), **`📌` Pin task**, **`⤢ Full screen`** task pane (opens that question on a full-width desk. The top bar has **`← All questions`**, live points and timer, `Hide prompt`, and `‹ Prev / Next ›`. The bottom bar has a numbered jump strip where filled numbers are answered. E-ink page-turn buttons (`Page Down` / `Page Up`), the arrow keys and a sideways finger swipe on the pad move between questions. The pad fills the screen, so a question needs no scrolling. `Esc` and the Android Back gesture return to all questions, and a reload reopens the same question), and **`+` More room**.
- **`<pen-submit>`**:
  - Built-in **pre-submit exam guard**: if questions are unanswered or flagged, tapping Hand in opens a calm inline warning (`Jump to #N` or `Hand in anyway`) instead of locking the sheet prematurely.
  - Built-in **post-exam review & spaced-repetition hub**: visual mastery score bar & percentage (`7.5 / 10 pts · 75%`), **per-question time spent** (`⏱ 3:12`), **attempt progression** across retries (`📈 60% → 90% (+30%)`), confident-mistake calibration alert, clickable question heat-map (`#1 ✓ #2 ◐ #3 ✗`), `All / Needs work / ⚑ Flagged` filters, **`👁 Hide/Show marks`** toggle, **`▶ Replay`** stroke-by-stroke handwriting playback on reviewed pads (hidden on e-ink & print), two-tier action hub (**`↻ Retry missed (N)`**, **`← Change my answers`**, **`🧹 Fresh retake`**, **`⚡ Practice weak spots`** + secondary export strip **`📝 Copy study notes`**, **`⬇ Save report (.md)`**, **`📤 Save graded work (PDF)`**, **`🖨 Print / Save review`**), per-question **`💭 My takeaway`** reflection notes, and interactive follow-up tutor chat.
  - `mode`: `"coach"` (**default** — open educational coaching with rich Markdown, custom badges, collapsible `nudge` & `solution`, and follow-up tutor chat), `"free"` (pure narrative Markdown teacher letter), or `"strict"` (classic 4-verdict `correct | partial | incorrect | blank` scoring).
  - `prompt`: optional per-worksheet pedagogy or rubric instructions (e.g. `prompt="Use Socratic hints first; never reveal the final formula unless the student is completely stuck."`).
  - `endpoint`: optional HTTPS grading server URL (or `<meta name="pen-endpoint">`).
  - `agent`: optional tutor display name (`"Coach"`, `"Prof. Ada"`, etc.).
- **Typing and doodled symbols** (the **Aa** and **∑** buttons in each writing box's corner bar, beside flag, pin and full screen):
  - **Aa** is for students without a stylus. A tap on the paper opens a typing box in place, and the words appear in a hand-lettered face on the ruled lines, in the ink colour, as if written. Tapping typed words edits them, the eraser and scratch-out remove them, and Undo, Make room, Replay, saving, the PDF and the grader's image all treat them as ink.
  - **LaTeX while typing.** What is typed as LaTeX becomes its characters once a space, a new line or punctuation follows, and one Ctrl+Z puts the LaTeX back:
    - `\sum_{i=1}^{n} i` → ∑ᵢ₌₁ⁿ i, `x^{n+1}` → xⁿ⁺¹, `e^{-x}` → e⁻ˣ, `a_{ij}` → aᵢⱼ, `2^10` → 2¹⁰.
    - `\frac{1}{2}` → ½, `\frac{n}{2}` → ⁿ⁄₂, `\sqrt{x+1}` → √(x+1), `\sqrt[3]{8}` → ∛8.
    - `\mathbb{R}` → ℝ (also `\mathcal`, `\mathfrak`, `\mathbf`, `\mathit`, `\mathsf`, `\mathtt`), `\vec{v}` → v⃗ (also `\hat`, `\bar`, `\dot`, `\tilde`, `\overline` and more), `\text{…}` and `\sin`, `\lim`, `\log` as words.
    - Every LaTeX symbol name: Greek, operators, relations, arrows, logic and sets, such as `\forall`, `\Rightarrow`, `\subseteq`, `\nabla`, `\otimes`; and ASCII spellings `->` → →, `<=` → ≤, `!=` → ≠, `+-` → ±.
    - A word with an underscore, such as head_ptr, stays as typed, and unknown commands stay as typed. Text cannot stack limits above and below ∑, so they sit beside it. Unicode has no lowered b, c, d, f, g, q, w, y or z: such a script stays readable as `_{…}`.
  - **∑** turns a doodled symbol into text when the pen pauses. It knows about 280 symbols of maths, logic and notes: Greek, big operators, relations, arrows, logic and sets, ℕ ℤ ℚ ℝ ℂ, brackets, and doodles such as ✓ ★ ♥ ☺ ⚡ ☀ ♪ ⚠. It works offline, from the device's own fonts. The best match replaces the ink, and a bar under it offers five more and **✎ Ink** to keep the handwriting. Look-alikes (∩ ⋂, ○ ●, Δ △) share a place, the usual one first. A choice the student picks teaches it their hand (kept in that browser). With an AI tutor connected, **✨ Read as text** reads a whole formula written in one go and keeps its LaTeX. **While typing, ∑ opens a square to draw one symbol, which is typed at the caret.**
  - **⧉ Copy** (in the corner bar once something is typed) copies the typed text and symbols as Unicode in reading order. **Copy LaTeX** gives the same as LaTeX (`\sum_{i=1}^{n}`, `\frac{1}{2}`, `\mathbb{R}^{n}`).
  - The grader receives typed words as text alongside the image, so they are read exactly.
- **E-ink & Dark mode**: add `class="hwq-eink"` on `<html>` for e-ink tablets (Onyx Boox, reMarkable, Supernote). Users can also toggle E-ink, Dark mode, Finger-scroll, Download PDF, Copy for AI, and Grader Setup from the top `⚙` menu.

## 2b. Worksheet Design Blueprints (pick the right structure for the user's goal)

| Goal | Attributes & Structure to Use |
|---|---|
| **Exam Simulation / Midterm Prep** | `<pen-toolbar timer="30" exam>`, `<pen-header student-name>`, explicit `points="..."` on every `<pen-input>` (summing to a clean 10, 20, or 100), concise `rubric="..."` criteria on multi-step proofs/derivations, **no** `hint` or `solution` attributes, `<pen-submit mode="coach">` or `mode="strict"`. |
| **Guided Practice / Homework** | Omit `timer`, use `paper="dots"` or `"grid"`, add progressive `hint="..."` on tricky questions (never give away the final number — nudge the first step), include `rubric="..."` for worked solutions, mix a faded worked example + a "Find the mistake" problem + a transfer problem. |
| **Offline Self-Study Drill** | Include `solution="..."` (Markdown + `$math$`) on each `<pen-input>` so learners self-rate (`✓ Got it / ◐ Almost / ✗ Review again`) and get an offline Self-Check Summary + `⚡ Practice weak spots` prompt with zero API key. |
| **Visual / Diagram Worksheet** | Embed clean inline `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H">` inside `<pen-input>`: pure `#000`/`#333` strokes (≥ 2px), legible `font-size >= 16`, generous whitespace for handwriting, and **never** draw the answer inside the SVG. |
| **Fluency Drill / Fresh Practice** | Add `vary="a=12..99; b=12..99"` and print the problem in the pad with `problem="{a} + {b}" problem-layout="column" paper="grid"`. Every Fresh retake gives new numbers. Put the answer in `solution="{a+b}"` for offline self-checks. For word problems, vary names and amounts and keep the answer whole with a derived value or a rule: `vary="n=3..9; p=2..6; who=Mia|Leo; n*p < 50"`. |
| **Exercise with Lettered Parts** | For a list like "a) (2a + 3b + c) + (a + 4b + 5c)  b) …", consider one `<section>` with the shared instruction in its `<h2>`, then one `<pen-input>` per part with the part printed in it: `<pen-input name="q6a" label="6 a)" problem="a) (2a + 3b + c) + (a + 4b + 5c)" points="1" paper="grid" height="200"></pen-input>`. The student works right under each part instead of going back and forth to copy it from the question text. The printed part survives the eraser and Clear, and each part gets its own points, verdict, hint and full-screen page (which still shows the section's `<h2>`). `problem` is plain text: `x^2`, `sqrt(81)`, `:` or `/` for division. Keep one box when the parts share one figure or build one derivation. |
| **Language Learning Drill** | Set `<html lang="de" data-feedback-lang="en">` (or student's native language) so prompts stay in the target language while coaching explains grammar/accents/capitals in the learner's home language; use `paper="ruled"` and optional `say="..."` dictation. |

### Authoring Quality Checklist (avoid common pitfalls)
- **Single-backslash LaTeX in HTML attributes:** write `hint="Use $\frac{d}{dx} \ln(u)$"` — never double-escape `\\frac` inside raw HTML attributes.
- **Keep closed-book sheets spoiler-free:** never include `solution` or answer keys in HTML when creating a graded exam; use `exam` on `<pen-toolbar>` / `<pen-submit>`.
- **Always include `xmlns="http://www.w3.org/2000/svg"` and `viewBox`** on inline `<svg>` diagrams so PDF & PNG exports render identically across Safari, Chrome, and Boox.

## 2c. Authoring Checklist & Anti-Patterns (ship world-class sheets on the first try)

- **Match paper to the thinking:** `paper="grid"` for algebra/tables/code traces, `paper="dots"` for geometry/sketches/trees, `paper="ruled"` for essays & language drills, `paper="blank"` for free-form diagrams/proofs.
- **Keep diagrams clean & spoiler-free:** inline `<svg viewBox="...">` must use crisp high-contrast strokes (`#000` / `#333`, `stroke-width >= 2`), readable labels (`font-size >= 16`), generous writing margins, and **never** draw the answer inside the SVG.
- **Never wrap `<pen-input>` inside `<label>`** — put each question in a `<section>` with an `<h2>`, optional `<p>`, and `<pen-input name="q1" label="...">` so Full-Screen Task Pane (`⤢ Full screen`), double-click heading expand, and print page-breaks work cleanly.
- **Keep text responsive on tablets:** if you add custom `<style>`, use `rem`/`em` (never tiny fixed `px` like `13px`) so automatic tablet scaling (`@media (pointer: coarse)`) and the `⚙` **Text size (`A− / A+`)** control scale your headings, prompts, and math smoothly.
- **Closed-book vs. self-study:** On graded/mock exams, add `exam` on `<pen-submit>` and omit `hint`/`solution`; on self-study practice sheets, add progressive `hint="..."` and offline `solution="..."` self-checks.

## 3. Pedagogical freedom & educational grading

By default (`mode="coach"`), **`pen-sheet` does not trap the AI in a rigid 4-verdict box**:
- **Always transcribe handwriting verbatim first** (`readAs`, mistakes included, `[?]` if illegible) — never silently fix student errors while reading.
- **Choose the assessment style that teaches best**: Socratic guiding questions, misconception refutation, step-by-step walkthroughs, mastery badges (`"Solid intuition — 1 edge case"`), numeric scores, or comments-only.
- **Rich Markdown + Math**: headings, bullet/numbered steps, fenced code blocks, tables, blockquotes, `$math$`, and `$$display math$$` render natively with zero external dependencies.
- **Progressive disclosure**: return `nudge` (shown collapsed as **💡 Hint / guiding question**) and `solution` (shown collapsed as **📖 Worked solution**) so students think before peeking.
- **Interactive follow-up loop**: after feedback appears, students can ask follow-up questions or test a verbal fix directly under the feedback card.
- **Free-form Markdown fallback**: if the model replies in plain Markdown prose (no JSON), `pen-sheet` renders it cleanly as a teacher coaching letter instead of erroring.
- **Auto-batching (>4 images)**: multi-question sheets (5+ handwritten boxes or 5+ uploaded PNG pages) automatically transcribe in chunks of 4 on image-capped hosts like Claude Artifacts, then grade in one cohesive call.

### Flexible JSON shape (optional — plain Markdown also works)

```json
{
  "questions": [
    {
      "id": "q1",
      "readAs": "split [7,2],[9,4] -> [2,7],[4,9] -> [2,4,7,9]; O(n^2)",
      "badge": "Great trace — check complexity",
      "verdict": "partial",
      "feedback": "Your split-and-merge tree is **completely accurate**! Every merge step preserves sorted order.\n\nFor the complexity, count how many **levels** the tree has when you halve $n$ each time, and how much work happens across each level.",
      "nudge": "If $n = 8$, how many times can you divide by 2 before reaching size 1? Now multiply that by the $O(n)$ merge work per level.",
      "solution": "There are $\\log_2 n$ levels and $O(n)$ work per level, giving $O(n \\log n)$ total time.",
      "nextTime": "Draw a quick level-by-level work table (level count × work per level) for divide-and-conquer recurrences.",
      "marks": [
        { "image": "q1", "kind": "tick", "x": 0.12, "y": 0.15, "w": 0.55, "h": 0.50, "note": "Clean tree!" },
        { "image": "q1", "kind": "circle", "x": 0.68, "y": 0.72, "w": 0.24, "h": 0.18, "note": "Recheck bound" }
      ]
    }
  ],
  "summary": "You clearly understand the mechanics of Merge Sort. Focus next on linking **recursion tree depth** to the $\\log n$ factor."
}
```

## 4. Works across every AI platform & workflow

| Platform / Workflow | How to deliver & grade |
|---|---|
| **Claude Artifacts** | Inline the runtime (`npx pen-sheet inline sheet.html -o artifact.html` or `python scripts/inline_pen.py`) and publish with `capabilities: {sample: {images: true}, downloads: true}` (see below). Grades in-page on the viewer's own Claude account, with >4-image auto-batching. |
| **Any AI chat, no key (ChatGPT, Gemini, Grok, Claude)** | **⚙ → 💾 Save work (PDF)**, then attach the PDF to the chat and ask it to grade the work. The PDF ends with a *For the checker* page (see below), so nothing else needs pasting. **📋 Copy for AI** gives the answer-sheet image and the same grading prompt to paste instead. Both work inside a claude.ai artifact. See `examples/chatgpt-instructions.md` for a ready-to-paste Custom GPT / Project prompt. |
| **ChatGPT / Gemini / Grok with the student's own key** | Open the standalone HTML file directly or host it (GitHub Pages). Tap **⚙ → 🤖 Grader setup** and pick OpenAI (ChatGPT), Google Gemini, xAI (Grok), Anthropic (Claude), or any OpenAI-compatible service (OpenRouter, Mistral, DeepSeek, a local Ollama or LM Studio). Grading and follow-up chat run in the page with no server. The key stays in that browser. The page uses the provider's newest model unless a model is named. This route does not work inside a claude.ai artifact, which has no network. |
| **Coding Agent (Claude Code / Codex)** | Run `npx pen-sheet serve sheet.html --mode agent` (optionally expose over HTTPS via `tailscale funnel 8765`), then grade with `npx pen-sheet wait` and `npx pen-sheet reply`. |
| **Native PDF / Notes Round-Trip** | Tap **📄 Download PDF** to export an A4 worksheet PDF, write in Boox NeoReader/Notes, GoodNotes, or reMarkable, then tap **📎 Upload PDF / PNG** to grade it right back on the page. |
| **Hosted HTTPS Endpoint** | Set `<pen-submit endpoint="https://your-grader.workers.dev/grade">` (see `examples/cloudflare-worker.js`). |

### Delivering a quiz

A quiz reaches students who use different AIs, so hand over two things:

- **The claude.ai link** (when you published with the Artifact tool). Students signed in to Claude hand in on the page and get feedback there.
- **The standalone HTML file** from `npx pen-sheet inline`. Anyone can open it in a browser, connect their own ChatGPT, Gemini or Grok key in Grader setup, or save their work as one PDF for any AI chat.

Say in one line each who should use which. When a hand-in can't reach a grader (no Claude account, permission declined, usage limit), the page offers **💾 Save work (PDF)** and **📝 Copy grading prompt**, so every student can still get feedback. In `exam` mode, Copy for AI stays hidden while the exam runs, and these two options still appear when a hand-in can't be graded.

### Publishing to claude.ai (Artifact tool)

A page published with the Artifact tool cannot call the Claude API or download a file itself. It reaches Claude only through the artifact's `sample` capability, which runs on the account of whoever opens the page, and saves files only through its `downloads` capability. Without them, hand-in, hints, follow-up questions and every save fail for everyone the quiz is shared with.

- On every first publish, pass `capabilities: {sample: {images: true}, downloads: true}` to the Artifact tool. `images: true` lets the page send the handwriting.
- On a republish, omit `capabilities` to keep what the artifact already declares. To fix a quiz published without it, republish it once with the declaration and the current runtime.
- The first hand-in asks the viewer to allow the page to use Claude. A viewer who declines sees a message that says to reload and choose Allow.
- The viewer must be signed in to Claude, and the use counts toward their own plan.
- `sample` takes images but not PDFs. On claude.ai, students upload photos of their pages instead of PDF files.
- Each save asks the viewer to confirm the file.

### Saved work is one PDF

**⚙ → 💾 Save work (PDF)** saves a single file to send. It shows each question with the student's handwriting where they wrote it and their typed answers. A graded copy (**📤 Save graded work (PDF)**) adds each verdict and comment under its answer. The saved work is embedded inside the PDF as `pen-sheet-work.json`.

Whoever checks it has two ways:

- Open the quiz and choose **⚙ → 📂 Open saved work** (or **📂 Open student's work** in Teacher review) with the PDF. The page restores the handwriting, typed answers, grades and red-pen marks, ready to hand in or review.
- Attach the PDF to a chat with ChatGPT, Gemini, Grok, Claude or another AI and ask it to grade the work.

The last page, **For the checker**, tells any AI or teacher how to check the work. It holds the author's `prompt` instructions, the grading mode, each question's points and criteria, the student's typed answers and confidence, and a reply format: a table of what it read, verdicts and points, then feedback per question and a total. Every page also carries an invisible text layer, so a chat that only extracts a PDF's text still gets the questions and typed answers. **📄 Download PDF** (the blank sheet to write on in a notes app) ends with the same page.

Open saved work also accepts the older `.pen.json` files.
